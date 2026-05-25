import logging
from app.extensions import cache, limiter
from app.geocode import geocode_bp as bp
from app.schemas import GeocodeQuerySchema, GeocodeResponseSchema
from urllib.parse import urlencode
from urllib.request import urlopen, Request
import json

logger = logging.getLogger(__name__)

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


@bp.route("/search", methods=["GET"])
@bp.arguments(GeocodeQuerySchema, location="query")
@bp.response(200, GeocodeResponseSchema)
@cache.cached(query_string=True)
@limiter.limit("30 per minute")
def search(query_data):
    params = urlencode(
        {
            "q": query_data["q"],
            "format": "json",
            "limit": query_data["limit"],
            "addressdetails": "1",
        }
    )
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
        logger.warning("Nominatim error: %s: %s", type(e).__name__, e)
        return {"results": []}

    results = [
        {
            "display_name": item["display_name"],
            "lon": item["lon"],
            "lat": item["lat"],
        }
        for item in data
        if "lon" in item and "lat" in item
    ]
    return {"results": results}
