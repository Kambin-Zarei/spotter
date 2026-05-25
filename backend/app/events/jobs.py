from app.extensions import db
from app.models import Event, RefreshToken
from datetime import datetime, timedelta, timezone
from sqlalchemy import func
import logging

logger = logging.getLogger(__name__)


def stale_events_cleanup(app):
    with app.app_context():
        try:
            cutoff = datetime.now(timezone.utc) - timedelta(days=365 * 5)
            db.session.execute(
                db.delete(Event).where(
                    Event.event_time
                    + func.make_interval(0, 0, 0, 0, 0, Event.duration_minutes)
                    < cutoff
                )
            )
            db.session.commit()
        except Exception as e:
            logger.error("stale_events_cleanup failed: %s", e)
            db.session.rollback()
