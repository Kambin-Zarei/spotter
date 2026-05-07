from app.extensions import db
from datetime import datetime, timezone
from geoalchemy2 import Geometry


class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    coordinates = db.Column(Geometry("POINT"), nullable=False)
    datetime = db.Column(db.DateTime, nullable=False)
    category = db.Column(db.String(100), nullable=False)
    user_id = db.Column(db.ForeignKey("users.id"))
    created_at = db.Column(db.DateTime, default=datetime.now(timezone.utc))
