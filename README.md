# Spotter

> **Live Demo:** [https://spotter-app.up.railway.app](https://spotter-app.up.railway.app)

Campus event discovery app with geospatial search.


## Stack

- **Frontend:** React 19, Vite, TypeScript, Leaflet, CSS Modules
- **Backend:** Flask 3, Flask-Smorest, SQLAlchemy, PostGIS, Redis
- **Infra:** Docker Compose (PostGIS, Redis, Nginx)

## Features
- **Geospatial search** — browse events near a location with configurable radius
- **Category filtering** — filter events by type (academic, social, sports, etc.)
- **Interactive map** — Leaflet-based map with dark/light tile layer, custom zoom controls
- **Event management** — create and delete your own events
- **Calendar picker** — month/year navigation for event date selection
- **Auth** — .edu email registration, JWT access tokens, refresh token rotation
- **Dark mode** — theme toggle persisted across sessions
- **Responsive** — hamburger nav, mobile-friendly layouts

## Prerequisites

- Docker & Docker Compose
- Node.js 20+ (frontend dev)
- Python 3.12+ (backend dev)

## Testing

```bash
cd backend
pytest
```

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
| `FLASK_APP` | `run.py` | Flask entry point |
| `SECRET_KEY` | — | Flask session signing key |
| `JWT_SECRET_KEY` | — | HMAC signing key for JWT |
| `POSTGRES_PASSWORD` | — | Postgres password (Docker) |
| `REDIS_PASSWORD` | — | Redis password (Docker) |
| `CORS_ORIGINS` | — | Allowed frontend origin(s) |
| `BACKEND_HOST` | `app` | Nginx proxy target |
| `BACKEND_PORT` | `8080` | Nginx proxy target port |

## API

OpenAPI docs at `/api/docs/swagger-ui` when the backend is running.

## CI

GitHub Actions runs tests on push to `main` and all PR branches.
