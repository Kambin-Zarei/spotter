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
