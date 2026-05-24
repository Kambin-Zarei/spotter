import os
from datetime import timedelta


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY")
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "SQLALCHEMY_DATABASE_URI", "postgresql://localhost/spotter_dev"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)
    JWT_TOKEN_LOCATION = ["headers", "cookies"]
    JWT_REFRESH_COOKIE_NAME = "refresh_token"
    JWT_COOKIE_SECURE = False
    JWT_COOKIE_CSRF_PROTECT = True
    REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
    CACHE_TYPE = "RedisCache"
    CACHE_REDIS_URL = REDIS_URL
    RATELIMIT_STORAGE_URI = REDIS_URL
    API_TITLE = "Spotter API"
    API_VERSION = "v1"
    OPENAPI_VERSION = "3.2.0"
    OPENAPI_URL_PREFIX = "/api/docs"
    OPENAPI_SWAGGER_UI_PATH = "/swagger-ui"
    OPENAPI_SWAGGER_UI_URL = "https://cdn.jsdelivr.net/npm/swagger-ui-dist/"
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS")


class DevConfig(Config):
    DEBUG = True
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    RATELIMIT_ENABLED = False
    CORS_ORIGINS = "http://localhost:5173"


class ProdConfig(Config):
    DEBUG = False
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    JWT_COOKIE_SECURE = True


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "SQLALCHEMY_DATABASE_URI", "postgresql://localhost/spotter_test"
    )
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    CACHE_TYPE = "SimpleCache"
    JWT_COOKIE_CSRF_PROTECT = False
    RATELIMIT_ENABLED = False
    CORS_ORIGINS = "*"


config = {
    "development": DevConfig,
    "production": ProdConfig,
    "testing": TestConfig,
}
