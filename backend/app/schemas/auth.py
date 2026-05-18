from marshmallow import Schema, fields, validate


class RegisterSchema(Schema):
    email = fields.String(
        required=True,
        validate=validate.Regexp(
            r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.edu$",
            error="Must be a valid .edu email address",
        ),
    )
    password = fields.String(
        required=True,
        validate=validate.Length(
            min=8, error="Password must be at least 8 characters"
        ),
    )


class LoginSchema(Schema):
    email = fields.String(required=True)
    password = fields.String(required=True)


class AuthSuccessSchema(Schema):
    access_token = fields.String()
