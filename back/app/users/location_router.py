from flask import Blueprint, jsonify, request, g
from app.auth.decorators import require_auth
from app.users import location_service

location_bp = Blueprint("location", __name__)

MIN_QUERY_LENGTH = 2
MAX_QUERY_LENGTH = 100

MAX_LABEL_LENGTH = 255
ALLOWED_LOCATION_SOURCES = {"gps", "manual"}

#schema
def validate_location_query(query):
    if not isinstance(query, str):
        raise ValueError("Search query is required.")

    query = query.strip()

    if not MIN_QUERY_LENGTH <= len(query) <= MAX_QUERY_LENGTH:
        raise ValueError(
            f"Search query must be between "
            f"{MIN_QUERY_LENGTH} and {MAX_QUERY_LENGTH} characters."
        )

    return query

#manual validation
def validate_coordinate(value, minimum, maximum, name):
    if type(value) not in (int, float):
        raise ValueError(f"{name} must be a number.")

    if not minimum <= value <= maximum:
        raise ValueError(f"Invalid {name}.")

    return float(value)


def validate_location_data(data):
    if not isinstance(data, dict):
        raise ValueError("Invalid JSON object.")

    source = data.get("source")

    if not isinstance(source, str) or source not in ALLOWED_LOCATION_SOURCES:
        raise ValueError("Invalid location source.")

    latitude = validate_coordinate(
        data.get("latitude"), -90, 90, "latitude"
    )

    longitude = validate_coordinate(
        data.get("longitude"), -180, 180, "longitude"
    )

    validated_data = {
        "source": source,
        "latitude": latitude,
        "longitude": longitude
    }

    if source == "gps":
        if data.get("consent") is not True:
            raise ValueError("GPS consent is required.")

    else:
        label = data.get("label")

        if not isinstance(label, str):
            raise ValueError("Location label is required.")

        label = label.strip()

        if not 1 <= len(label) <= MAX_LABEL_LENGTH:
            raise ValueError("Invalid location label.")

        validated_data["label"] = label

    return validated_data


@location_bp.get("/locations/search")
@require_auth
def search_locations():
    try:
        query = validate_location_query(request.args.get("q"))
    except ValueError as e:
        return jsonify({"message": str(e)}), 400

    try:
        locations = location_service.search_locations(query)
    except location_service.LocationServiceError as e:
        return jsonify({"message": str(e)}), 503

    return jsonify({"items": locations}), 200

@location_bp.put("/users/me/location")
@require_auth
def update_my_location():
    try:
        data = validate_location_data(
            request.get_json(silent=True)
        )
    except ValueError as e:
        return jsonify({"message": str(e)}), 400

    try:
        location = location_service.save_location(
            g.current_user["id"], data
        )
    except location_service.LocationServiceError as e:
        return jsonify({"message": str(e)}), 503

    if location is None:
        return jsonify({
            "message": "No suitable location found."
        }), 422

    return jsonify(location), 200