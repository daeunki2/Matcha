import re

from flask import has_request_context, request
from flask.json.provider import DefaultJSONProvider


def to_camel_case(key):
    first, *rest = key.split("_")
    return first + "".join(
        part[:1].upper() + part[1:] for part in rest
    )


def to_snake_case(key):
    key = re.sub(r"(.)([A-Z][a-z]+)", r"\1_\2", key)
    return re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", key).lower()


def convert_keys(data, converter):
    if isinstance(data, dict):
        result = {}

        for key, value in data.items():
            new_key = converter(key) if isinstance(key, str) else key

            if new_key in result:
                raise ValueError("Duplicate JSON key after conversion.")

            result[new_key] = convert_keys(value, converter)

        return result

    if isinstance(data, (list, tuple)):
        return [convert_keys(item, converter) for item in data]

    return data


class MatchaJSONProvider(DefaultJSONProvider):

    def response(self, *args, **kwargs):
        obj = self._prepare_response_obj(args, kwargs)

        if has_request_context() and request.path.startswith("/api/"):
            obj = convert_keys(obj, to_camel_case)

        return super().response(obj)