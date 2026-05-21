import os
import sys
import traceback

try:
    from app import create_app
    from app.config import config

    config_name = os.environ.get("FLASK_ENV", "development")
    app = create_app(config_name)
except Exception:
    print("STARTUP ERROR:", file=sys.stderr)
    traceback.print_exc()
    sys.exit(1)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080)
