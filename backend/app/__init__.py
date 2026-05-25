from app.config import config
from app.auth import auth_bp, routes as auth_routes
from app.events import events_bp, routes as events_routes
from app.auth.constants import STALE_TOKENS_CLEANUP_INTERVAL_HOURS
from app.events.constants import STALE_EVENT_CLEANUP_INTERVAL_MINUTES
from app.extensions import bg_scheduler, db, jwt, cache, limiter
from app.geocode import geocode_bp, routes as geocode_routes
from app.auth.jobs import stale_tokens_cleanup
from app.events.jobs import stale_events_cleanup
from flask import Flask, request
from flask_cors import CORS
from flask_migrate import Migrate
from flask_smorest import Api


def create_app(config_name):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    if config_name == "production":
        if not app.config.get("JWT_SECRET_KEY"):
            raise RuntimeError(
                "JWT_SECRET_KEY environment variable must be set in production"
            )
        if not app.config.get("SECRET_KEY"):
            raise RuntimeError(
                "SECRET_KEY environment variable must be set in production"
            )
        if not app.config.get("CORS_ORIGINS"):
            raise RuntimeError(
                "CORS_ORIGINS environment variable must be set in production"
            )

    CORS(app, origins=app.config["CORS_ORIGINS"], supports_credentials=True)

    db.init_app(app)
    jwt.init_app(app)
    cache.init_app(app)

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload):
        jti = jwt_payload["jti"]
        return cache.get(f"blocklist:{jti}") is not None

    limiter.init_app(app)
    if config_name != "testing":
        if not bg_scheduler.running:
            bg_scheduler.start()
            bg_scheduler.add_job(
                stale_tokens_cleanup,
                "interval",
                hours=STALE_TOKENS_CLEANUP_INTERVAL_HOURS,
                args=[app],
            )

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

    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if config_name == "production":
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000;includeSubDomains"
            )
        is_doc = request.path.startswith("/api/docs")
        script_src = (
            "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net;"
            if is_doc
            else "script-src 'self';"
        )
        response.headers["Content-Security-Policy"] = (
            "default-src 'self';"
            f"{script_src}"
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com; "
            "img-src 'self' data: https://unpkg.com https://tile.openstreetmap.org; "
            "connect-src 'self' https://nominatim.openstreetmap.org; "
            "font-src 'self' data:; "
            "frame-ancestors 'none'"
        )
        return response

    @app.route("/health")
    def health():
        return {"status": "ok"}, 200

    return app
