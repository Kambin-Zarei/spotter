from app.events.constants import VALID_CATEGORIES
from datetime import datetime, timedelta, timezone
import copy
import pytest

event = {
    "title": "Trivia Night",
    "description": "",
    "location": "Empire State Building",
    "coordinates": [-73.9857, 40.7484],
    "event_time": (datetime.now(timezone.utc) + timedelta(hours=5)).isoformat(),
    "duration_minutes": 16,
    "category": "Social",
}


@pytest.fixture
def auth_headers(client):
    client.post(
        "/api/auth/register",
        json={"email": "test@school.edu", "password": "password123"},
    )
    response = client.post(
        "/api/auth/login", json={"email": "test@school.edu", "password": "password123"}
    )
    token = response.get_json().get("access_token")
    return {"Authorization": f"Bearer {token}"}


def test_create_event_success(client, auth_headers):
    response = client.post("/api/events/", json=event, headers=auth_headers)
    assert response.status_code == 201


def test_create_event_fail_unauthorized(client):
    response = client.post("/api/events/", json=event)
    assert response.status_code == 401


def test_create_event_fail_missing_title(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    del invalid_event["title"]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_create_event_fail_unspecified_coordinates(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    del invalid_event["coordinates"]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_create_event_fail_invalid_coordinates(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    invalid_event["coordinates"] = [-181, 90]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422

    invalid_event["coordinates"] = [180, -91]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_create_event_fail_unspecified_time(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    del invalid_event["event_time"]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_create_event_fail_time_too_soon(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    invalid_event["event_time"] = (
        datetime.now(timezone.utc) + timedelta(hours=1)
    ).isoformat()
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_create_event_fail_unspecified_category(client, auth_headers):
    invalid_event = copy.deepcopy(event)
    del invalid_event["category"]
    response = client.post("/api/events/", json=invalid_event, headers=auth_headers)
    assert response.status_code == 422


def test_get_event_success(client, auth_headers):
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    stored_event_id = client.get(f"/api/events/{event_id}").get_json().get("id")
    assert stored_event_id == event_id


def test_get_event_fail_invalid_id(client, auth_headers):
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    response = client.get(f"/api/events/{0}")
    assert response.status_code == 404


def test_delete_event_success(client, auth_headers):
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    response = client.delete(f"/api/events/{event_id}", headers=auth_headers)
    assert response.status_code == 204


def test_delete_event_fail_unauthorized(client, auth_headers):
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    response = client.delete(f"/api/events/{event_id}")
    assert response.status_code == 401


def test_delete_event_fail_forbidden(client, auth_headers):
    client.post(
        "/api/auth/register",
        json={"email": "userb@school.edu", "password": "passwordabc"},
    )
    response = client.post(
        "/api/auth/login", json={"email": "userb@school.edu", "password": "passwordabc"}
    )
    user_b_token = response.get_json().get("access_token")
    user_b_auth_headers = {"Authorization": f"Bearer {user_b_token}"}
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    response = client.delete(f"/api/events/{event_id}", headers=user_b_auth_headers)
    assert response.status_code == 403


def test_delete_event_fail_invalid_id(client, auth_headers):
    event_id = (
        client.post("/api/events/", json=event, headers=auth_headers)
        .get_json()
        .get("id")
    )
    response = client.delete(f"/api/events/{0}", headers=auth_headers)
    assert response.status_code == 404


def test_get_nearby_events_success(client, auth_headers):
    event_ids = []
    ref_lng, ref_lat = event.get("coordinates")
    for distance in [0, 500, 2000]:
        new_event = copy.deepcopy(event)
        new_event["coordinates"][1] = ref_lat + (distance / 111000)
        event_ids.append(
            client.post("/api/events/", json=new_event, headers=auth_headers)
            .get_json()
            .get("id")
        )
    nearby_events = (
        client.get(
            f"/api/events/nearby?longitude={ref_lng}&latitude={ref_lat}&radius_meters=1000"
        )
        .get_json()
        .get("events")
    )
    assert len(nearby_events) == 2
    for ev in nearby_events:
        assert ev.get("id") in event_ids


def test_get_nearby_events_success_none_found(client, auth_headers):
    nearby_events = (
        client.get("/api/events/nearby?longitude=0&latitude=0&radius_meters=1000000")
        .get_json()
        .get("events")
    )
    assert len(nearby_events) == 0


def test_get_nearby_events_success_filtered(client, auth_headers):
    ref_lng, ref_lat = event["coordinates"]
    events_by_category = dict()
    for category in VALID_CATEGORIES:
        new_event = copy.deepcopy(event)
        new_event["category"] = category
        events_by_category[category] = client.post(
            "/api/events/", json=new_event, headers=auth_headers
        ).get_json()
    for category in VALID_CATEGORIES:
        response = client.get(
            f"/api/events/nearby?longitude={ref_lng}&latitude={ref_lat}&radius_meters=0.1&category={category}"
        )
        assert response.status_code == 200
        events = response.get_json().get("events")
        assert len(events) == 1
        assert events[0].get("title") == events_by_category[category]["title"]


def test_get_nearby_events_fail_missing_params(client, auth_headers):
    response = client.get("/api/events/nearby?longitude=0&latitude=0")
    assert response.status_code == 422

    response = client.get("/api/events/nearby?longitude=0&radius_meters=1000000")
    assert response.status_code == 422

    response = client.get("/api/events/nearby?latitude=0&radius_meters=1000000")
    assert response.status_code == 422


def test_get_nearby_events_fail_invalid_radius(client, auth_headers):
    response = client.get("/api/events/nearby?longitude=0&latitude=0&radius_meters=0")
    assert response.status_code == 422
    response = client.get("/api/events/nearby?longitude=0&latitude=0&radius_meters=-1")
    assert response.status_code == 422


def test_get_nearby_events_fail_longitude_out_of_range(client, auth_headers):
    response = client.get(
        "/api/events/nearby?longitude=-181&latitude=0&radius_meters=1000000"
    )
    assert response.status_code == 422
    response = client.get(
        "/api/events/nearby?longitude=181&latitude=0&radius_meters=1000000"
    )
    assert response.status_code == 422


def test_get_nearby_events_fail_latitude_out_of_range(client):
    response = client.get(
        "/api/events/nearby?longitude=0&latitude=-91&radius_meters=1000000"
    )
    assert response.status_code == 422
    response = client.get(
        "/api/events/nearby?longitude=0&latitude=91&radius_meters=1000000"
    )
    assert response.status_code == 422


def test_get_my_events_success(client, auth_headers):
    client.post("/api/events/", json=event, headers=auth_headers)
    response = client.get("/api/events/my-events", headers=auth_headers)
    assert response.status_code == 200
    events = response.get_json()
    assert len(events) == 1
    assert events[0].get("title") == event["title"]


def test_get_my_events_success_no_events(client, auth_headers):
    response = client.get("/api/events/my-events", headers=auth_headers)
    assert response.status_code == 200
    assert len(response.get_json()) == 0


def test_get_my_events_fail_no_token(client):
    response = client.get("/api/events/my-events")
    assert response.status_code == 401


def test_get_my_events_only_returns_my_events(client, auth_headers):
    client.post("/api/events/", json=event, headers=auth_headers)
    access_token = (
        client.post(
            "/api/auth/register",
            json={"email": "test2@school.edu", "password": "password123"},
        )
        .get_json()
        .get("access_token")
    )
    response = client.get(
        "/api/events/my-events", headers={"Authorization": f"Bearer {access_token}"}
    )
    assert response.status_code == 200
    events = response.get_json()
    assert len(events) == 0
