#!/bin/sh
python migrate.py
exec gunicorn -w 4 -b 0.0.0.0:${PORT:-8080} run:app
