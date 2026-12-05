from flask import Blueprint, jsonify, request, g

from app.auth.decorators import require_auth
from app.users import interest_schemas, interest_service


interests_bp = Blueprint("interests", __name__)


@interests_bp.get("/interests")
@require_auth
def get_interests():
    try:
        q, limit, offset = interest_schemas.validate_search_params(
            request.args
        )
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    result = interest_service.get_interests(q, limit, offset)

    return jsonify(result), 200

@interests_bp.put("/users/me/interests")
@require_auth
def replace_my_interests():
    data = request.get_json(silent=True)

    try:
        interest_ids = interest_schemas.validate_replace_interests(data)

        interests = interest_service.replace_user_interests(
            g.current_user["id"],
            interest_ids
        )
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    return jsonify({"interests": interests}), 200