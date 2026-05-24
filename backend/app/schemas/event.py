from app.events.constants import (
    MIN_EVENT_DURATION,
    MIN_EVENT_TIME_DELTA,
    VALID_CATEGORIES,
)
from datetime import datetime, timezone
from geoalchemy2.shape import to_shape
from marshmallow import (
    fields,
    Schema,
    validate,
    validates,
    validates_schema,
    ValidationError,
)


class EventSchema(Schema):
    id = fields.Integer(dump_only=True)
    title = fields.String(
        required=True, error_messages={"required": "Title is required"}
    )
    description = fields.String(load_default="")
    location = fields.String(
        required=True, error_messages={"required": "Location is required"}
    )
    room = fields.String(load_default=None)
    event_time = fields.AwareDateTime(
        required=True,
        format="iso",
        error_messages={"required": "Event time is required"},
    )

    @validates("event_time")
    def validate_event_time(self, value, **kwargs):
        min_time = datetime.now(timezone.utc) + MIN_EVENT_TIME_DELTA
        if value < min_time:
            raise ValidationError("Event time must be at least 2 hours from now")

    duration_minutes = fields.Integer(
        required=True,
        error_messages={"required": "Duration is required"},
        validate=validate.Range(
            min=MIN_EVENT_DURATION, error="Duration must be at least 15 minutes"
        ),
    )
    category = fields.String(
        required=True,
        validate=validate.OneOf(
            VALID_CATEGORIES,
            error="Category must be one of: " + ", ".join(VALID_CATEGORIES),
        ),
    )
    user_id = fields.Integer(dump_only=True)
    created_at = fields.DateTime(dump_only=True)


class CreateEventSchema(EventSchema):
    coordinates = fields.List(
        fields.Float(),
        required=True,
        error_messages={"required": "Coordinates are required"},
    )

    @validates_schema
    def validate_coordinates(self, data, **kwargs):
        if data["coordinates"] is None or len(data["coordinates"]) != 2:
            raise ValidationError("must specify [longitude, latitude]")
        lng, lat = data["coordinates"]
        if lng < -180 or lng > 180:
            raise ValidationError(f"longitude {lng} is not in range [-180, 180]")
        if lat < -90 or lat > 90:
            raise ValidationError(f"latitude {lat} is not in range [-90, 90]")


class EventResponseSchema(EventSchema):
    coordinates = fields.Method("serialize_coordinates")
    timezone = fields.String(dump_only=True)

    def serialize_coordinates(self, obj):
        shape = to_shape(obj.coordinates)
        return [shape.x, shape.y]


class NearbyEventsQuerySchema(Schema):
    longitude = fields.Float(
        required=True,
        validate=validate.Range(
            min=-180, max=180, error="Longitude must be between -180 and 180"
        ),
    )
    latitude = fields.Float(
        required=True,
        validate=validate.Range(
            min=-90, max=90, error="Latitude must be between -90 and 90"
        ),
    )
    radius_meters = fields.Float(
        required=True,
        validate=validate.Range(
            min=0, min_inclusive=False, error="Radius must be greater than 0 meters"
        ),
    )
    category = fields.String(
        load_default=None,
        validate=validate.OneOf(
            VALID_CATEGORIES,
            error="Category must be one of: " + ", ".join(VALID_CATEGORIES),
        ),
    )


class NearbyEventsResponseSchema(Schema):
    message = fields.String()
    events = fields.List(fields.Nested(EventResponseSchema))
