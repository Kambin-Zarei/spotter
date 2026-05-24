from unittest.mock import patch, MagicMock
import json


def test_geocode_search_success(client):
    mock_data = [
        {"display_name": "Empire State Building", "lon": "-73.9857", "lat": "40.7484"}
    ]
    mock_urlopen = MagicMock()
    mock_urlopen.return_value.__enter__.return_value.read.return_value = json.dumps(
        mock_data
    ).encode()
    with patch("app.geocode.routes.urlopen", mock_urlopen):
        response = client.get("/api/geocode/search?q=Empire+State")
    assert response.status_code == 200
    results = response.get_json().get("results")
    assert len(results) == 1
    assert results[0]["display_name"] == "Empire State Building"


def test_geocode_search_success_empty_results(client):
    mock_urlopen = MagicMock()
    mock_urlopen.return_value.__enter__.return_value.read.return_value = json.dumps(
        []
    ).encode()
    with patch("app.geocode.routes.urlopen", mock_urlopen):
        response = client.get("/api/geocode/search?q=Empire+State")
    assert response.status_code == 200
    results = response.get_json().get("results")
    assert len(results) == 0


def test_geocode_search_fail_nominatim_error(client):
    mock_urlopen = MagicMock()
    mock_urlopen.side_effect = Exception("Nominatim error")
    with patch("app.geocode.routes.urlopen", mock_urlopen):
        response = client.get("/api/geocode/search?q=Empire+State")
    assert response.status_code == 200
    results = response.get_json().get("results")
    assert len(results) == 0


def test_geocode_search_fail_missing_q(client):
    response = client.get("/api/geocode/search")
    assert response.status_code == 422


def test_geocode_search_fail_empty_q(client):
    response = client.get("/api/geocode/search?q=")
    assert response.status_code == 422


def test_geocode_search_fail_limit_below_min(client):
    response = client.get("/api/geocode/search?q=Empire+State&limit=0")
    assert response.status_code == 422


def test_geocode_search_fail_limit_above_max(client):
    response = client.get("/api/geocode/search?q=Empire+State&limit=11")
    assert response.status_code == 422
