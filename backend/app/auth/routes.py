from app.auth import auth_bp
from app.extensions import db, limiter
from app.models import User
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from flask import jsonify, request
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError

import re

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu$")
password_hasher = PasswordHasher()


@auth_bp.route("/register", methods=["POST"])
@limiter.limit("5 per minute")
def register():
    data = request.get_json()
    email = data.get("email")
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Must use a valid .edu email address"}), 400

    password = data.get("password")
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters long"}), 400

    hashed = password_hasher.hash(password)
    try:
        new_user = User(email=email, password_hash=hashed)
        db.session.add(new_user)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Email address already registered"}), 400

    return jsonify({"message": "Account created"}), 201


@auth_bp.route("/login", methods=["POST"])
@limiter.limit("10 per minute")
def login():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")
    user = db.session.execute(
        db.select(User).where(User.email == email)
    ).scalar_one_or_none()
    if not user:
        return jsonify({"error": "Invalid email/password"}), 400

    try:
        password_hasher.verify(user.password_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return jsonify({"error": "Invalid email/password"}), 400

    access_token = create_access_token(
        identity=str(user.id), additional_claims={"role": user.role}
    )
    return jsonify({"message": "Logged In", "access_token": access_token}), 200
