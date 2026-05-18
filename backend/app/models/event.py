from app.extensions import db
from datetime import datetime, timezone
from geoalchemy2 import Geometry
from geoalchemy2.shape import to_shape


class Event(db.Model):
    __tablename__ = "events"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    coordinates = db.Column(Geometry("POINT"), nullable=False)
    event_time = db.Column(db.DateTime(timezone=True), nullable=False)
    timezone = db.Column(db.String(50), nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)
    category = db.Column(db.String(100), nullable=False)
    user_id = db.Column(db.ForeignKey("users.id"))
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
