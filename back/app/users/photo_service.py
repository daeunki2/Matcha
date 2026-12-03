import logging

from app.db.session import get_connection
from app.users import photo_storage
from werkzeug.exceptions import Conflict

MAX_PHOTOS = 5
MAX_PHOTO_ID = 9223372036854775807

logger = logging.getLogger(__name__)


def upload_user_photo(user_id, image):
    """Store a photo and register its metadata."""
    storage_key = None

    try:
        with get_connection() as conn:
            user = conn.execute(
                """
                SELECT id
                FROM users
                WHERE id = %s
                FOR UPDATE
                """,
                (user_id,)
            ).fetchone()

            if user is None:
                raise ValueError("User not found.")

            rows = conn.execute(
                """
                SELECT position
                FROM user_photos
                WHERE user_id = %s
                ORDER BY position ASC
                """,
                (user_id,)
            ).fetchall()

            if len(rows) >= MAX_PHOTOS:
                raise Conflict("Maximum number of photos reached.")

            used_positions = {row[0] for row in rows}

            for position in range(1, MAX_PHOTOS + 1):
                if position not in used_positions:
                    break

            is_primary = not rows

            storage_key = photo_storage.save_photo(image)

            row = conn.execute(
                """
                INSERT INTO user_photos (
                    user_id,
                    storage_key,
                    position,
                    is_primary
                )
                VALUES (%s, %s, %s, %s)
                RETURNING id, position, is_primary, created_at
                """,
                (user_id, storage_key, position, is_primary)
            ).fetchone()

    except Exception:
        if storage_key is not None:
            try:
                photo_storage.delete_photo(storage_key)
            except Exception:
                logger.exception("Failed to clean up uploaded photo.")
        raise

    return {
        "id": row[0],
        "position": row[1],
        "is_primary": row[2],
        "created_at": row[3].isoformat(),
        "url": f"/api/photos/{row[0]}"
    }

def set_primary_photo(user_id, photo_id):
    """Set an existing photo as the primary photo."""
    if not 1 <= photo_id <= MAX_PHOTO_ID:
        raise ValueError("Invalid photo ID.")

    with get_connection() as conn:
        user = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id = %s
            FOR UPDATE
            """,
            (user_id,)
        ).fetchone()

        if user is None:
            raise ValueError("User not found.")

        photo = conn.execute(
            """
            SELECT id
            FROM user_photos
            WHERE id = %s AND user_id = %s
            """,
            (photo_id, user_id)
        ).fetchone()

        if photo is None:
            return None

        conn.execute(
            """
            UPDATE user_photos
            SET is_primary = FALSE
            WHERE user_id = %s AND is_primary = TRUE
            """,
            (user_id,)
        )

        row = conn.execute(
            """
            UPDATE user_photos
            SET is_primary = TRUE
            WHERE id = %s AND user_id = %s
            RETURNING id, position, is_primary, created_at
            """,
            (photo_id, user_id)
        ).fetchone()

    return {
        "id": row[0],
        "position": row[1],
        "is_primary": row[2],
        "created_at": row[3].isoformat(),
        "url": f"/api/photos/{row[0]}"
    }


def delete_user_photo(user_id, photo_id):
    """Delete a photo owned by the user."""
    if not 1 <= photo_id <= MAX_PHOTO_ID:
        raise ValueError("Invalid photo ID.")

    with get_connection() as conn:
        user = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id = %s
            FOR UPDATE
            """,
            (user_id,)
        ).fetchone()

        if user is None:
            raise ValueError("User not found.")

        row = conn.execute(
            """
            DELETE FROM user_photos
            WHERE id = %s AND user_id = %s
            RETURNING storage_key, is_primary
            """,
            (photo_id, user_id)
        ).fetchone()

        if row is None:
            return False

        storage_key, was_primary = row

        if was_primary:
            conn.execute(
                """
                UPDATE user_photos
                SET is_primary = TRUE
                WHERE id = (
                    SELECT id
                    FROM user_photos
                    WHERE user_id = %s
                    ORDER BY position ASC
                    LIMIT 1
                )
                """,
                (user_id,)
            )

    try:
        photo_storage.delete_photo(storage_key)
    except Exception:
        logger.exception("Failed to delete stored photo.")

    return True

def get_photo_path(user_id, photo_id):
    """Return the path of a photo accessible to the user."""
    if not 1 <= photo_id <= MAX_PHOTO_ID:
        raise ValueError("Invalid photo ID.")

    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT storage_key
            FROM user_photos
            WHERE id = %s AND user_id = %s
            """,
            (photo_id, user_id)
        ).fetchone()

    if row is None:
        return None

    return photo_storage.get_photo_path(row[0])