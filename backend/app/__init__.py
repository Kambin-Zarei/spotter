from app.config import config
from app.events.constants import STALE_EVENT_CLEANUP_INTERVAL_MINUTES
from app.extensions import bg_scheduler, db, jwt, cache, limiter
from app.auth import auth_bp, routes as auth_routes
from app.events import events_bp, routes as events_routes
from app.geocode import geocode_bp, routes as geocode_routes
from app.events.jobs import stale_events_cleanup
from flask import Flask
from flask_cors import CORS
from flask_migrate import Migrate
from flask_smorest import Api


def create_app(config_name):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    CORS(app, origins="*", supports_credentials=True)

    db.init_app(app)
    jwt.init_app(app)
    cache.init_app(app)
    limiter.init_app(app)
    if config_name != "testing":
        bg_scheduler.start()
        bg_scheduler.add_job(
            stale_events_cleanup,
            "interval",
            minutes=STALE_EVENT_CLEANUP_INTERVAL_MINUTES,
            args=[app],
        )

    api = Api(app)
    api.register_blueprint(auth_bp, url_prefix="/api/auth")
    api.register_blueprint(events_bp, url_prefix="/api/events")
    api.register_blueprint(geocode_bp, url_prefix="/api/geocode")

    Migrate(app, db)

    return app
