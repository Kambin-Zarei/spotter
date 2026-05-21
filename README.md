# Spotter

Campus event discovery app with geospatial search.

## Stack

- **Frontend:** React 19, Vite, TypeScript, Leaflet, CSS Modules
- **Backend:** Flask 3, Flask-Smorest, SQLAlchemy, PostGIS, Redis
- **Infra:** Docker Compose (PostGIS, Redis, Nginx)

## Quick Start

```bash
docker compose up --build
```

- Frontend: http://localhost
- Backend API: http://localhost:8080/api
- Swagger UI: http://localhost:8080/docs/swagger-ui

## Development

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
flask db upgrade
python run.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `FLASK_ENV` | `development` | `development`, `production`, or `testing` |
| `SQLALCHEMY_DATABASE_URI` | `postgresql://localhost/spotter_dev` | Postgres connection string |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection string |
| `JWT_SECRET_KEY` | `dev-secret-key-that-is-long-enough` | HMAC signing key for JWT |

## API

OpenAPI docs at `/docs/swagger-ui` when the backend is running.

## CI

GitHub Actions runs tests on push to `main` and all PR branches.
