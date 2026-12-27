from flask import Blueprint, g, jsonify, request
from werkzeug.exceptions import BadRequest

from app.auth.decorators import require_auth, require_profile_completed
from app.users import interaction_service

interaction_bp = Blueprint("interaction", __name__)

def get_pagination_params() -> tuple[int, int]:
    try:
        limit = int(request.args.get("limit", 20))
        offset = int(request.args.get("offset", 0))
    except ValueError:
        raise BadRequest("Invalid pagination parameters.")

    if not 1 <= limit <= 100:
        raise BadRequest("Limit must be between 1 and 100.")

    if not 0 <= offset <= 2147483647:
        raise BadRequest("Offset must be between 0 and 2147483647.")

    return limit, offset

@interaction_bp.post("/users/<int:user_id>/likes")
@require_auth
@require_profile_completed
def create_like(user_id):
    current_user_id = g.current_user["id"]
    result = interaction_service.like_user(current_user_id, user_id)
    return jsonify(result), 200


@interaction_bp.delete("/users/<int:user_id>/likes")
@require_auth
@require_profile_completed
def delete_like(user_id):
    current_user_id = g.current_user["id"]
    result = interaction_service.unlike_user(current_user_id, user_id)
    return jsonify(result), 200


@interaction_bp.get("/users/me/likes/received")
@require_auth
@require_profile_completed
def get_received_likes():
    current_user_id = g.current_user["id"]
    limit, offset = get_pagination_params()

    result = interaction_service.get_received_likes(
        current_user_id, limit, offset
    )

    return jsonify(result), 200


@interaction_bp.post("/users/<int:user_id>/blocks")
@require_auth
@require_profile_completed
def create_block(user_id):
    current_user_id = g.current_user["id"]
    interaction_service.block_user(current_user_id, user_id)
    return "", 204


@interaction_bp.delete("/users/<int:user_id>/blocks")
@require_auth
@require_profile_completed
def delete_block(user_id):
    current_user_id = g.current_user["id"]
    interaction_service.unblock_user(current_user_id, user_id)
    return "", 204


@interaction_bp.get("/users/me/blocks")
@require_auth
@require_profile_completed
def get_blocked_users():
    current_user_id = g.current_user["id"]
    limit, offset = get_pagination_params()

    result = interaction_service.get_blocked_users(
        current_user_id, limit, offset
    )

    return jsonify(result), 200


@interaction_bp.get("/users/me/visitors")
@require_auth
@require_profile_completed
def get_visitors():
    current_user_id = g.current_user["id"]
    limit, offset = get_pagination_params()

    result = interaction_service.get_visitors(
        current_user_id, limit, offset
    )

    return jsonify(result), 200


@interaction_bp.post("/users/<int:user_id>/reports")
@require_auth
@require_profile_completed
def create_report(user_id):
    current_user_id = g.current_user["id"]
    interaction_service.report_user(current_user_id, user_id)
    return "", 204


# for just looking does not need profile_completed. 