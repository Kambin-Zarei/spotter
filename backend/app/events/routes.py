from app.events import events_bp as bp
from app.extensions import cache, db, limiter
from app.models import Event, User
from app.schemas import (
    CreateEventSchema,
    EventResponseSchema,
    NearbyEventsResponseSchema,
    NearbyEventsQuerySchema,
)
from flask import request
from flask_jwt_extended import get_jwt_identity, jwt_required
from flask_smorest import abort
from geoalchemy2 import Geography, WKTElement
from geoalchemy2.functions import ST_DWithin
from sqlalchemy import cast, func
from timezonefinder import TimezoneFinder

tf = TimezoneFinder(in_memory=True)

NEARBY_KEYS_SET = "nearby:cache:keys"


def _track_nearby_key():
    try:
        client = getattr(cache.cache, "_client", None)
        if client is None:
            return
        backend_prefix = getattr(cache.cache, "key_prefix", "flask_cache_")
        client.sadd(NEARBY_KEYS_SET, f"{backend_prefix}nearby:{request.full_path}")
    except Exception:
        pass


def clear_nearby_cache():
    try:
        client = getattr(cache.cache, "_client", None)
        if client is None:
            return
        keys = client.smembers(NEARBY_KEYS_SET)
        if keys:
            client.delete(*keys)
            client.delete(NEARBY_KEYS_SET)
    except Exception:
        pass


@bp.route("/", methods=["POST"])
@bp.arguments(CreateEventSchema)
@bp.response(201, EventResponseSchema)
@jwt_required()
def create_event(event_data):
    user_id = int(get_jwt_identity())
    lng, lat = event_data["coordinates"]
    timezone = tf.timezone_at(lng=lng, lat=lat)
    event = Event(
        title=event_data["title"],
        description=event_data["description"],
        location=event_data["location"],
        room=event_data.get("room"),
        coordinates=WKTElement(f"POINT({lng} {lat})", srid=4326),
        event_time=event_data["event_time"],
        timezone=timezone,
        duration_minutes=event_data["duration_minutes"],
        category=event_data["category"],
        user_id=user_id,
    )
    db.session.add(event)
    db.session.commit()
    clear_nearby_cache()
    return event


@bp.route("/my-events", methods=["GET"])
@bp.response(200, EventResponseSchema(many=True))
@jwt_required()
def get_my_events():
    user_id = int(get_jwt_identity())
    if not db.session.get(User, user_id):
        abort(401, message="user not found")
    events = (
        db.session.execute(
            db.select(Event).where(Event.user_id == user_id).order_by(Event.event_time)
        )
        .scalars()
        .all()
    )
    return events


@bp.route("/<int:event_id>", methods=["GET"])
@bp.response(200, EventResponseSchema)
def get_event(event_id):
    event = db.session.execute(
        db.select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        abort(404, message=f"event {event_id} not found")
    return event


@bp.route("/<int:event_id>", methods=["DELETE"])
@bp.response(204)
@jwt_required()
def delete_event(event_id):
    event = db.session.execute(
        db.select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        abort(404, message=f"event {event_id} not found")
    user_id = int(get_jwt_identity())
    if event.user_id != user_id:
        abort(403, message="unable to delete event")
    db.session.delete(event)
    db.session.commit()
    clear_nearby_cache()
    return


@bp.route("/nearby", methods=["GET"])
@bp.arguments(NearbyEventsQuerySchema, location="query")
@bp.response(200, NearbyEventsResponseSchema)
@cache.cached(key_prefix="nearby:", query_string=True)
def get_nearby_events(query_data):
    point = WKTElement(
        f"POINT({query_data['longitude']} {query_data['latitude']})", srid=4326
    )
    filters = [
        ST_DWithin(
            cast(Event.coordinates, Geography),
            cast(point, Geography),
            query_data["radius_meters"],
        ),
        Event.event_time
        + func.make_interval(0, 0, 0, 0, 0, Event.duration_minutes)
        > func.now(),
    ]
    if query_data.get("category"):
        filters.append(Event.category == query_data["category"])
    nearby_events = (
        db.session.execute(
            db.select(Event).where(*filters)
        )
        .scalars()
        .all()
    )
    _track_nearby_key()
    return {
        "message": f"{len(nearby_events)} events found in a {query_data['radius_meters']:.2f} meter radius",
        "events": nearby_events,
    }
