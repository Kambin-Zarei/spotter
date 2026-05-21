from app import create_app
from flask_migrate import upgrade
import os

app = create_app(os.environ.get("FLASK_ENV", "development"))
with app.app_context():
    upgrade()
