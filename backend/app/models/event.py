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
    event_time = db.Column(db.DateTime, nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False)
    category = db.Column(db.String(100), nullable=False)
    user_id = db.Column(db.ForeignKey("users.id"))
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        shape = to_shape(self.coordinates)
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "coordinates": [shape.x, shape.y],
            "event_time": self.event_time.isoformat(),
            "duration_minutes": self.duration_minutes,
            "category": self.category,
            "user_id": self.user_id,
            "created_at": self.created_at.isoformat(),
        }
