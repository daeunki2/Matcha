from flask import Blueprint, jsonify, request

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