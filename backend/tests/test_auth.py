import pytest


def test_register_success(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "test123@school.edu", "password": "password123"},
    )
    assert response.status_code == 201


def test_register_fail_invalid_email(client):
    invalid_emails = ["test123", "test123@edu", "test123@school.com"]

    for email in invalid_emails:
        response = client.post(
            "/api/auth/register",
            json={"email": email, "password": "password"},
        )
        assert response.status_code == 422


def test_register_fail_password_length(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "test123@school.edu", "password": "passwor"},
    )
    assert response.status_code == 422


def test_register_fail_duplicate_email(client):
    client.post(
        "/api/auth/register",
        json={"email": "testemail@uni.edu", "password": "pass1234"},
    )
    response = client.post(
        "/api/auth/register",
        json={"email": "testemail@uni.edu", "password": "5678pass"},
    )
    assert response.status_code == 400


def test_login_success(client):
    client.post(
        "/api/auth/register",
        json={"email": "validemail@school.edu", "password": "validpassword123"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "validemail@school.edu", "password": "validpassword123"},
    )
    assert response.status_code == 200


def test_login_fail(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "validemail@school.edu", "password": "validpassword123"},
    )
    assert response.status_code == 400


def test_login_fail_wrong_password(client):
    client.post(
        "/api/auth/register",
        json={"email": "validemail@school.edu", "password": "validpassword123"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "validemail@school.edu", "password": "invalidpassword123"},
    )
    assert response.status_code == 400


def test_me_success(client):
    access_token = (
        client.post(
            "/api/auth/register",
            json={"email": "validemail@school.edu", "password": "validpasswod123"},
        )
        .get_json()
        .get("access_token")
    )
    headers = {"Authorization": f"Bearer {access_token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200


def test_me_fail_no_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_refresh_success(client):
    client.post(
        "/api/auth/register",
        json={"email": "validemail@school.edu", "password": "validpasswod123"},
    )
    response = client.post("/api/auth/refresh")
    assert response.status_code == 200
    assert response.get_json().get("access_token") is not None


def test_refresh_fail_no_cookie(client):
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
    assert response.get_json().get("access_token") is None


def test_logout_blocklists_access_token(client):
    access_token = (
        client.post(
            "/api/auth/register",
            json={"email": "validemail@school.edu", "password": "password123"},
        )
        .get_json()
        .get("access_token")
    )
    headers = {"Authorization": f"Bearer {access_token}"}
    client.delete("/api/auth/logout", headers=headers)
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401


def test_logout_cookie_revoked(client):
    access_token = (
        client.post(
            "/api/auth/register",
            json={"email": "validemail@school.edu", "password": "password123"},
        )
        .get_json()
        .get("access_token")
    )
    headers = {"Authorization": f"Bearer {access_token}"}
    client.delete("/api/auth/logout", headers=headers)
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
