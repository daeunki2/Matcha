from flask import Blueprint, jsonify, request, g
from app.auth.decorators import require_auth
from app.users import photo_schemas, photo_service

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
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    return jsonify(photo), 201


@photos_bp.patch("/users/me/photos/<int:photo_id>/primary")
@require_auth
def set_primary_photo(photo_id):
    pass


@photos_bp.delete("/users/me/photos/<int:photo_id>")
@require_auth
def delete_photo(photo_id):
    pass