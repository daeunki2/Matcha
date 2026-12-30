from flask import Blueprint, jsonify, request, g, send_file
from app.auth.decorators import require_auth
from app.users import photo_schemas, photo_service
from werkzeug.exceptions import HTTPException

photos_bp = Blueprint("photos", __name__)

@photos_bp.post("/users/me/photos")
@require_auth
def upload_photo():
    file = request.files.get("photo")

    if file is None or not file.filename:
        return jsonify({"message": "Photo file is required."}), 400

    try:
        image = photo_schemas.validate_photo(file)
        photo = photo_service.upload_user_photo(
            g.current_user["id"],
            image
        )
    except HTTPException as exc:
        return jsonify({"message": exc.description}), exc.code
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    return jsonify(photo), 201


@photos_bp.patch("/users/me/photos/<int:photo_id>/primary")
@require_auth
def set_primary_photo(photo_id):
    try:
        photo = photo_service.set_primary_photo(
            g.current_user["id"],
            photo_id
        )
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    if photo is None:
        return jsonify({"message": "Photo not found."}), 404

    return jsonify(photo), 200


@photos_bp.delete("/users/me/photos/<int:photo_id>")
@require_auth
def delete_photo(photo_id):
    try:
        deleted = photo_service.delete_user_photo(
            g.current_user["id"],
            photo_id
        )
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    if not deleted:
        return jsonify({"message": "Photo not found."}), 404

    return "", 204

@photos_bp.get("/photos/<int:photo_id>")
@require_auth
def get_photo(photo_id):
    try:
        path = photo_service.get_photo_path(
            g.current_user["id"],
            photo_id
        )
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    if path is None:
        return jsonify({"message": "Photo not found."}), 404

    try:
        response = send_file(path, mimetype="image/jpeg")
    except FileNotFoundError:
        return jsonify({"message": "Photo not found."}), 404

    response.headers["Cache-Control"] = "private, no-store"

    return response

@photos_bp.get("/users/me/photos")
@require_auth
def get_my_photos():
    photos = photo_service.get_user_photos(
        g.current_user["id"]
    )

    return jsonify(photos), 200