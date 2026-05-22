from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.extensions import db
from sqlalchemy import text
import pytest


@pytest.fixture
def app():
    app = create_app("testing")
    yield app


@pytest.fixture
def client(app, _db):
    return app.test_client()


@pytest.fixture
def _db(app):
    with app.app_context():
        db.create_all()
        db.session.commit()
        yield
        db.session.rollback()
        db.session.execute(text("DELETE FROM refresh_token"))
        db.session.execute(text("DELETE FROM events"))
        db.session.execute(text("DELETE FROM users"))
        db.session.commit()
