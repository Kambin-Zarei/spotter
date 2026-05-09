from flask import Flask
from app.config import config
from app.extensions import db, jwt, cache, limiter
from app.auth import auth_bp, routes as auth_routes
from app.events import events_bp, routes as events_routes


def create_app(config_name):
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    db.init_app(app)
    jwt.init_app(app)
    cache.init_app(app)
    limiter.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(events_bp)

    return app
