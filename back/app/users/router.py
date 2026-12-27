from flask import Blueprint, jsonify, request, g
from app.auth import service as auth_service
from app.auth import email_service
from app.users import service as users_service
from app.users import schemas as users_schemas
from app.auth.decorators import require_auth, require_profile_completed
from app.auth import schemas
from psycopg.errors import UniqueViolation
from app.rate_limiter import (enforce_rate_limit,enforce_ip_rate_limit,release_rate_limit,)
users_bp = Blueprint("users", __name__)


@users_bp.route("/users/me/profile", methods=["GET"])
@require_auth
def get_my_profile():
    """Return the authenticated user's profile."""
    profile = users_service.get_my_profile(g.current_user["id"])

    return jsonify({"profile": profile}), 200


@users_bp.route("/users/me/profile", methods=["PATCH"])
@require_auth
def update_my_profile():
    """Validate the authenticated user's profile changes."""
    data = request.get_json(silent=True)

    try:
        data = users_schemas.validate_profile_update(data)
    except ValueError as error:
        return jsonify({"message": str(error)}), 400

    profile = users_service.save_my_profile(
        g.current_user["id"],
        data,
    )

    return jsonify({"profile": profile}), 200


@users_bp.route("/users/me", methods=["PATCH"])
@require_auth
def update_user_account():
    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not data:
        return jsonify({"message": "Non-empty JSON object required."}), 400
    
    allowed_fields = {"first_name", "last_name"}

    if set(data) - allowed_fields:
        return jsonify({"message": "Unknown account fields."}), 400

    for field in ("first_name", "last_name"):
        if field in data:
            try:
                schemas.validate_name(data[field], field)
            except ValueError as error:
                return jsonify({"message": str(error)}), 400
    
    user = users_service.update_user_account(
        g.current_user["id"],
        data,
    )

    return jsonify({"user": user}), 200

@users_bp.route("/users/me/email-change", methods=["POST"])
@require_auth
def request_email_change():
    """Request an email address change."""
    
    enforce_ip_rate_limit("email_change_ip")
    
    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not data:
        return jsonify({"message": "Non-empty JSON object required."}), 400

    if set(data) != {"new_email", "current_password"}:
        return jsonify({
            "message": "New email and current password are required."
        }), 400

    new_email = data["new_email"]
    current_password = data["current_password"]

    if not isinstance(current_password, str) or not current_password:
        return jsonify({"message": "Invalid password."}), 400

    try:
        schemas.validate_email_format(new_email)
    except ValueError:
        return jsonify({"message": "Invalid email address."}), 400

    enforce_rate_limit("email_change_user",g.current_user["id"],)


    try:
        result = users_service.request_email_change(
            g.current_user["id"],
            new_email,
            current_password,
        )
    except email_service.EmailDeliveryError:
        return jsonify({"message": "Email delivery failed."}), 503

    if result == "USER_NOT_FOUND":
        return jsonify({"message": "Authentication required."}), 401

    if result == "EMAIL_CHANGE_NOT_ALLOWED":
        return jsonify({"message": "Email change is not allowed."}), 403

    if result == "INVALID_PASSWORD":
        return jsonify({"message": "Incorrect current password."}), 403

    if result == "SAME_EMAIL":
        return jsonify({"message": "New email must be different."}), 400

    if result == "EMAIL_ALREADY_EXISTS":
        return jsonify({"message": "Email is already in use."}), 409

    if result == "SUCCESS":
        return jsonify({
            "message": "Please verify your new email address."
        }), 202

    return jsonify({"message": "Internal server error."}), 500


@users_bp.route("/users/me/email-change/verify", methods=["POST"])
@require_auth
def verify_email_change():
    """Verify a token and update the user's email address."""
    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not data:
        return jsonify({"message": "Non-empty JSON object required."}), 400

    if set(data) != {"token"}:
        return jsonify({"message": "Token is required."}), 400

    token = data["token"]

    if not isinstance(token, str) or not token.strip():
        return jsonify({"message": "Invalid token."}), 400

    try:
        result = users_service.verify_email_change(
            g.current_user["id"],
            token,
            g.current_session_id,
        )
    except UniqueViolation as error:
        if error.diag.constraint_name == "users_email_key":
            return jsonify({"message": "Email is already in use."}), 409
        return jsonify({"message": "Internal server error."}), 500

    if result == "USER_NOT_FOUND":
        return jsonify({"message": "Authentication required."}), 401

    if result == "EMAIL_CHANGE_NOT_ALLOWED":
        return jsonify({"message": "Email change is not allowed."}), 403

    if result == "INVALID_TOKEN":
        return jsonify({"message": "Invalid or expired token."}), 400

    if result == "SUCCESS":
        return jsonify({"message": "Email updated successfully."}), 200

    return jsonify({"message": "Internal server error."}), 500

@users_bp.route("/users/<int:user_id>/profile", methods=["GET"])
@require_auth
@require_profile_completed
def get_public_profile(user_id):
    """Return another user's public profile."""
    viewer_id = g.current_user["id"]

    profile = users_service.get_public_profile(viewer_id, user_id)

    if profile is None:
        return jsonify({"message": "Profile not found."}), 404

    return jsonify({"profile": profile}), 200