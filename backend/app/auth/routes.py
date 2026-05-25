from app.auth import auth_bp as bp
from app.extensions import cache, db, limiter
from app.models import RefreshToken, User
from app.schemas.auth import (
    AuthSuccessSchema,
    LoginSchema,
    MeResponseSchema,
    RegisterSchema,
)
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from datetime import datetime, timedelta, timezone
from flask import after_this_request, current_app, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    decode_token,
    jwt_required,
    get_jwt,
    get_jwt_identity,
    set_refresh_cookies,
    unset_refresh_cookies,
)
from flask_smorest import abort
from sqlalchemy.exc import IntegrityError

ROTATION_THRESHOLD = timedelta(seconds=30)
password_hasher = PasswordHasher()


def _create_and_store_refresh_token(user_id):
    refresh_token = create_refresh_token(identity=str(user_id))
    decoded = decode_token(refresh_token)
    expires_at = (
        datetime.now(timezone.utc) + current_app.config["JWT_REFRESH_TOKEN_EXPIRES"]
    )
    db.session.add(
        RefreshToken(user_id=user_id, jti=decoded["jti"], expires_at=expires_at)
    )
    return refresh_token


def _set_refresh_cookie(refresh_token):
    @after_this_request
    def set_cookie(response):
        set_refresh_cookies(response, refresh_token)
        return response


@bp.route("/register", methods=["POST"])
@bp.arguments(RegisterSchema)
@bp.response(201, AuthSuccessSchema)
@limiter.limit("5 per minute")
def register(register_data):
    hashed = password_hasher.hash(register_data["password"])
    try:
        user = User(email=register_data["email"], password_hash=hashed)
        db.session.add(user)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        abort(400, message="Email address already registered")

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"email": user.email, "role": user.role},
        fresh=True,
    )
    refresh_token = _create_and_store_refresh_token(user.id)
    db.session.commit()

    _set_refresh_cookie(refresh_token)
    return {"access_token": access_token}


@bp.route("/login", methods=["POST"])
@bp.arguments(LoginSchema)
@bp.response(200, AuthSuccessSchema)
@limiter.limit("10 per minute")
def login(login_data):
    user = db.session.execute(
        db.select(User).where(User.email == login_data["email"])
    ).scalar_one_or_none()
    if not user:
        abort(400, message="Invalid email/password")
    try:
        password_hasher.verify(user.password_hash, login_data["password"])
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        abort(400, message="Invalid email/password")

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"email": user.email, "role": user.role},
    )

    refresh_token = _create_and_store_refresh_token(user.id)
    db.session.commit()

    _set_refresh_cookie(refresh_token)
    return {"access_token": access_token}


@bp.route("/logout", methods=["DELETE"])
@bp.response(200, None)
@jwt_required()
def logout():
    claims = get_jwt()
    jti = claims["jti"]
    exp = claims["exp"]
    ttl = int(exp - datetime.now(timezone.utc).timestamp())
    cache.set(f"blocklist:{jti}", "true", timeout=max(ttl, 0))

    refresh_token_cookie = request.cookies.get("refresh_token")
    decoded = None
    if refresh_token_cookie:
        try:
            decoded = decode_token(refresh_token_cookie, allow_expired=True)
        except Exception:
            pass
        if decoded:
            token = db.session.execute(
                db.select(RefreshToken).where(RefreshToken.jti == decoded["jti"])
            ).scalar_one_or_none()
            if token:
                db.session.delete(token)
                db.session.commit()

    @after_this_request
    def unset_cookie(response):
        unset_refresh_cookies(response)
        return response

    return {}


@bp.route("/refresh", methods=["POST"])
@bp.response(200, AuthSuccessSchema)
@jwt_required(refresh=True)
def refresh():
    jti = get_jwt().get("jti")
    expired = db.session.execute(
        db.select(RefreshToken).where(RefreshToken.jti == jti)
    ).scalar_one_or_none()

    if not expired:
        abort(401)
    if not expired.user:
        db.session.delete(expired)
        db.session.commit()
        abort(401)

    new_access_token = create_access_token(
        identity=str(expired.user.id),
        additional_claims={
            "email": expired.user.email,
            "role": expired.user.role,
        },
    )

    age = datetime.now(timezone.utc) - expired.created_at
    if age > ROTATION_THRESHOLD:
        db.session.delete(expired)
        new_refresh_token = _create_and_store_refresh_token(expired.user.id)
        db.session.commit()
        _set_refresh_cookie(new_refresh_token)

    return {"access_token": new_access_token}


@bp.route("/me", methods=["GET"])
@bp.response(200, MeResponseSchema)
@jwt_required()
def me():
    user_id = get_jwt_identity()
    user = db.session.execute(
        db.select(User).where(User.id == int(user_id))
    ).scalar_one_or_none()
    if not user:
        abort(401)

    return {"id": user_id, "email": user.email, "role": user.role}
