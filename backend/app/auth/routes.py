from app.auth import auth_bp as bp
from app.extensions import db, limiter
from app.models import User
from app.schemas.auth import AuthSuccessSchema, LoginSchema, RegisterSchema
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from flask_jwt_extended import create_access_token
from flask_smorest import abort
from sqlalchemy.exc import IntegrityError

password_hasher = PasswordHasher()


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
    )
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
    return {"access_token": access_token}
