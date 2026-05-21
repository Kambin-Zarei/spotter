from apscheduler.schedulers.background import BackgroundScheduler
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_caching import Cache
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

db = SQLAlchemy()
jwt = JWTManager()
cache = Cache()
limiter = Limiter(
    key_func=get_remote_address, default_limits=["10000 per day", "1000 per hour"]
)
bg_scheduler = BackgroundScheduler(daemon=True)
