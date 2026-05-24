from marshmallow import Schema, fields, validate


class GeocodeQuerySchema(Schema):
    q = fields.String(required=True, validate=validate.Length(min=1))
    limit = fields.Integer(load_default=4, validate=validate.Range(min=1, max=10))


class GeocodeItemSchema(Schema):
    display_name = fields.String()
    lon = fields.String()
    lat = fields.String()


class GeocodeResponseSchema(Schema):
    results = fields.List(fields.Nested(GeocodeItemSchema))
