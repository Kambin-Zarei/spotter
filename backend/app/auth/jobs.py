from app.extensions import db
from app.models import RefreshToken
from datetime import datetime, timezone
import logging

logger = logging.getLogger(__name__)


def stale_tokens_cleanup(app):
    with app.app_context():
        try:
            db.session.execute(
                db.delete(RefreshToken).where(
                    RefreshToken.expires_at < datetime.now(timezone.utc)
                )
            )
            db.session.commit()
        except Exception as e:
            logger.error("stale_tokens_cleanup failed: %s", e)
            db.session.rollback()
