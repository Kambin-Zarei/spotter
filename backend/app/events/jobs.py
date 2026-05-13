from app.extensions import db
from app.models import Event
from sqlalchemy import func


def stale_events_cleanup(app):
    with app.app_context():
        db.session.execute(
            db.delete(Event).where(
                Event.event_time
                + func.make_interval(0, 0, 0, 0, 0, Event.duration_minutes)
                < func.now()
            )
        )
        db.session.commit()
