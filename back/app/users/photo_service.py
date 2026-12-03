from app.db.session import get_connection
from app.users import photo_storage

MAX_PHOTOS = 5


def upload_user_photo(user_id, image):
    """Store a photo and register its metadata."""
    pass


def set_primary_photo(user_id, photo_id):
    """Set an existing photo as the primary photo."""
    pass


def delete_user_photo(user_id, photo_id):
    """Delete a photo owned by the user."""
    pass