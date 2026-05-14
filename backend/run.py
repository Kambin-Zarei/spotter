from app import create_app
from app.extensions import db
from dotenv import load_dotenv
from sqlalchemy import text

load_dotenv("backend/.env")
app = create_app("development")


@app.cli.command("initdb")
def initdb():
    with app.app_context():
        db.session.execute(text("CREATE EXTENSION IF NOT EXISTS postgis"))
        db.session.commit()
        db.create_all()
        print("Initialized database")


if __name__ == "__main__":
    app.run(port=8080)
