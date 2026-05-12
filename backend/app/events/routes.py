from app.events import events_bp
from app.extensions import db, limiter
from app.models import User, Event
from datetime import datetime, timezone, timedelta
from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from geoalchemy2 import WKTElement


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
    if coordinates is None or len(coordinates) != 2:
        return jsonify(
            {"error": "must specify coordinates in the form [longitude, latitude]"}
        ), 400
    lng, lat = coordinates  # longitude and latitude respectively
    if lng is None or lng < -180 or lng > 180:
        return jsonify({"error": f"longitude {lng} is not in range [-180, 180]"}), 400
    if lat is None or lat < -90 or lat > 90:
        return jsonify({"error": f"latitude {lat} is not in range [-90, 90]"}), 400
    event_time = data.get("event_time")
    if event_time is None:
        return jsonify({"error": "must specify event date/time"}), 400
    try:
        event_time = datetime.fromisoformat(event_time)
    except ValueError:
        return jsonify({"error": "invalid event time format"}), 400
    if event_time.tzinfo is None:
        event_time = event_time.replace(tzinfo=timezone.utc)
    if event_time < (datetime.now(timezone.utc) + timedelta(hours=2)):
        return jsonify(
            {
                "error": "event must be scheduled at least 2 hours away from the current time"
            }
        ), 400
    category = data.get("category")
    if category is None:
        return jsonify({"error": "must specify category"}), 400
    user_id = int(get_jwt_identity())
    event = Event(
        title=title,
        description=description,
        coordinates=WKTElement(f"POINT({lng} {lat})", srid=4326),
        event_time=event_time,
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
