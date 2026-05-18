import sys
from app.geocode import geocode_bp as bp
from marshmallow import Schema, fields, validate
from urllib.parse import urlencode
from urllib.request import urlopen, Request
import json

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


class GeocodeQuerySchema(Schema):
    q = fields.String(required=True, validate=validate.Length(min=1))
    limit = fields.Integer(load_default=4, validate=validate.Range(min=1, max=10))


class GeocodeItemSchema(Schema):
    display_name = fields.String()
    lon = fields.String()
    lat = fields.String()


class GeocodeResponseSchema(Schema):
    results = fields.List(fields.Nested(GeocodeItemSchema))


@bp.route("/search", methods=["GET"])
@bp.arguments(GeocodeQuerySchema, location="query")
@bp.response(200, GeocodeResponseSchema)
def search(query_data):
    params = urlencode({
        "q": query_data["q"],
        "format": "json",
        "limit": query_data["limit"],
        "addressdetails": "1",
    })
    req = Request(
        f"{NOMINATIM_URL}?{params}",
        headers={
            "User-Agent": "Spotter/1.0",
            "Accept-Language": "en",
        },
    )
    try:
        with urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())
    except Exception as e:
        print(f"[geocode] Nominatim error: {type(e).__name__}: {e}", file=sys.stderr)
        return {"results": []}

    results = [
        {
            "display_name": item["display_name"],
            "lon": item["lon"],
            "lat": item["lat"],
        }
        for item in data
    ]
    return {"results": results}
