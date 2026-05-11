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
        db.session.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
        db.create_all()
        yield db
        db.session.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
        db.session.execute(text("CREATE SCHEMA public"))
        db.session.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
        db.session.commit()
