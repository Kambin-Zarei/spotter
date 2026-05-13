from app.events import events_bp
from app.events.constants import MIN_EVENT_DURATION, MIN_EVENT_TIME_DELTA
from app.extensions import cache, db, limiter
from app.models import Event
from datetime import datetime, timezone
from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from geoalchemy2 import Geography, WKTElement
from geoalchemy2.functions import ST_DWithin
from sqlalchemy import cast, func


@events_bp.route("/", methods=["POST"])
@jwt_required()
def create_event():
    data = request.get_json()
    title = data.get("title")
    if title is None:
        return jsonify({"error": "must specify title"}), 400
    description = data.get("description")
    if description is None:
        description = ""

    coordinates = data.get("coordinates")
    error = validate_coordinates(coordinates)
    if error:
        return jsonify({"error": error}), 400
    lng, lat = coordinates
    event_time = data.get("event_time")
    if event_time is None:
        return jsonify({"error": "must specify event date/time"}), 400
    try:
        event_time = datetime.fromisoformat(event_time)
    except ValueError:
        return jsonify({"error": "invalid event time format"}), 400
    if event_time.tzinfo is None:
        event_time = event_time.replace(tzinfo=timezone.utc)
    if event_time < (datetime.now(timezone.utc) + MIN_EVENT_TIME_DELTA):
        return jsonify(
            {
                "error": "event must be scheduled at least 2 hours away from the current time"
            }
        ), 400
    duration_minutes = data.get("duration_minutes")
    if duration_minutes is None or duration_minutes < MIN_EVENT_DURATION:
        return jsonify({"error": "event must be held for at least 15 minutes"}), 400
    category = data.get("category")
    if category is None:
        return jsonify({"error": "must specify category"}), 400
    user_id = int(get_jwt_identity())
    event = Event(
        title=title,
        description=description,
        coordinates=WKTElement(f"POINT({lng} {lat})", srid=4326),
        event_time=event_time,
        duration_minutes=duration_minutes,
        category=category,
        user_id=user_id,
    )
    db.session.add(event)
    db.session.commit()
    return jsonify({"id": event.id, "message": "created event"}), 201


@events_bp.route("/<int:event_id>", methods=["GET"])
def get_event(event_id):
    event = db.session.execute(
        db.select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        return jsonify({"error": f"event {event_id} not found"}), 404
    return jsonify({"message": "obtained event", "event": event.to_dict()}), 200


@events_bp.route("/<int:event_id>", methods=["DELETE"])
@jwt_required()
def delete_event(event_id):
    event = db.session.execute(
        db.select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        return jsonify({"error": f"event {event_id} not found"}), 404
    user_id = int(get_jwt_identity())
    if event.user_id != user_id:
        return jsonify({"error": "unable to delete event"}), 403
    db.session.delete(event)
    db.session.commit()
    return jsonify({"message": "deleted event"}), 204


@events_bp.route("/nearby", methods=["GET"])
@cache.cached(query_string=True)
def get_nearby_events():
    try:
        lng = float(request.args.get("longitude"))
    except (TypeError, ValueError):
        return jsonify({"error": "longitude must be a number"}), 400
    try:
        lat = float(request.args.get("latitude"))
    except (TypeError, ValueError):
        return jsonify({"error": "latitude must be a number"}), 400

    error = validate_coordinates([lng, lat])

    if error:
        return jsonify({"error": error}), 400

    try:
        radius = float(request.args.get("radius_meters"))
    except (TypeError, ValueError):
        return jsonify({"error": "radius must be a number"}), 400
    if radius <= 0:
        return jsonify(
            {"error": "must specify non-zero, non-negative radius (in meters)"}
        ), 400

    point = WKTElement(f"POINT({lng} {lat})", srid=4326)
    nearby_events = (
        db.session.execute(
            db.select(Event).where(
                ST_DWithin(
                    cast(Event.coordinates, Geography), cast(point, Geography), radius
                ),
                Event.event_time
                + func.make_interval(0, 0, 0, 0, 0, Event.duration_minutes)
                > func.now(),
            )
        )
        .scalars()
        .all()
    )

    return jsonify(
        {
            "message": f"{len(nearby_events)} events found in a {radius:.2f} meter radius",
            "events": [e.to_dict() for e in nearby_events],
        }
    ), 200


def validate_coordinates(coordinates):
    if coordinates is None or len(coordinates) != 2:
        return "must specify coordinates in the form [longitude, latitude]"
    lng, lat = coordinates
    if lng is None:
        return "must specify longitude in range [-180, 180]"
    if lng < -180 or lng > 180:
        return f"longitude {lng} is not in range [-180, 180]"
    if lat is None:
        return "must specify latitude in range [-90, 90]"
    if lat < -90 or lat > 90:
        return f"latitude {lat} is not in range [-90, 90]"

    return None
