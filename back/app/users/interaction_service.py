from app.db.session import get_connection
from werkzeug.exceptions import BadRequest, Forbidden, NotFound
from app.users.profile_policy import PROFILE_COMPLETED_CONDITIONS
from app.users.fame_service import FAME_RATING_SQL

def like_user(liker_id: int, liked_id: int) -> dict:
    from app.users import service as users_service
    if liker_id == liked_id:
        raise BadRequest("You cannot like yourself.")

    with get_connection() as conn:
        users = conn.execute(
            """
            SELECT id, is_verified
            FROM users
            WHERE id IN (%s, %s)
            ORDER BY id
            FOR UPDATE
            """,
            (liker_id, liked_id)
        ).fetchall()

        if len(users) != 2:
            raise NotFound("User not found.") # 404 
        if is_blocked_between(conn, liker_id, liked_id):
            raise Forbidden("You cannot interact with this user.") # 403

        target = next(user for user in users if user[0] == liked_id)

        if not target[1]:
            raise NotFound("Profile not found.")

        if not users_service.is_profile_completed(liked_id):
            raise NotFound("Profile not found.")
        
        has_photo = conn.execute(
            """
            SELECT EXISTS (
                SELECT 1
                FROM user_photos
                WHERE user_id = %s
                  AND is_primary = TRUE
            )
            """,
            (liker_id,)
        ).fetchone()[0]

        if not has_photo:
            raise Forbidden("A profile picture is required.")

        conn.execute(
            """
            INSERT INTO user_likes (liker_id, liked_id)
            VALUES (%s, %s)
            ON CONFLICT (liker_id, liked_id) DO NOTHING
            """,
            (liker_id, liked_id)
        )

        is_connected = conn.execute(
            """
            SELECT EXISTS (
                SELECT 1
                FROM user_likes
                WHERE liker_id = %s
                  AND liked_id = %s
            )
            """,
            (liked_id, liker_id)
        ).fetchone()[0]

    return {
        "is_liked": True,
        "is_connected": is_connected
    }
    
def unlike_user(liker_id: int, liked_id: int) -> dict:
    if liker_id == liked_id:
        raise BadRequest("You cannot unlike yourself.")

    with get_connection() as conn:
        users = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id IN (%s, %s)
            ORDER BY id
            FOR UPDATE
            """,
            (liker_id, liked_id)
        ).fetchall()

        if len(users) != 2:
            raise NotFound("User not found.")

        conn.execute(
            """
            DELETE FROM user_likes
            WHERE liker_id = %s
              AND liked_id = %s
            """,
            (liker_id, liked_id)
        )

    return {
        "is_liked": False,
        "is_connected": False
    }
    
def get_received_likes(user_id: int, limit: int = 20, offset: int = 0) -> dict:
    """Return a paginated list of received likes."""
    base_query = f"""
        FROM user_likes AS l
        JOIN users AS u ON u.id = l.liker_id
        JOIN user_profiles AS p ON p.user_id = u.id
        WHERE l.liked_id = %s
          AND u.is_verified = TRUE
          AND {PROFILE_COMPLETED_CONDITIONS}
          AND NOT EXISTS (
              SELECT 1
              FROM user_blocks AS b
              WHERE (b.blocker_id = l.liker_id
                     AND b.blocked_id = l.liked_id)
                 OR (b.blocker_id = l.liked_id
                     AND b.blocked_id = l.liker_id)
          )
    """

    with get_connection() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) {base_query}",
            (user_id,)
        ).fetchone()[0]

        rows = conn.execute(
            f"""
            SELECT
                u.id,
                u.username,
                u.first_name,
                u.last_name,
                l.created_at,
                (
                    SELECT id
                    FROM user_photos
                    WHERE user_id = u.id
                      AND is_primary = TRUE
                ),
                EXISTS (
                    SELECT 1
                    FROM user_likes
                    WHERE liker_id = l.liked_id
                      AND liked_id = l.liker_id
                ),
                {FAME_RATING_SQL}
            {base_query}
            ORDER BY l.created_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (user_id, limit, offset)
        ).fetchall()

    items = [
        {
            "id": row[0],
            "username": row[1],
            "first_name": row[2],
            "last_name": row[3],
            "created_at": row[4].isoformat(),
            "primary_photo_url": (
                f"/api/photos/{row[5]}" if row[5] is not None else None
            ),
            "is_liked": row[6],
            "is_connected": row[6],
            "fame_rating": row[7]
        }
        for row in rows
    ]

    return {
        "items": items,
        "pagination": {
            "limit": limit,
            "offset": offset,
            "total": total,
            "has_more": offset + len(items) < total
        }
    }

def block_user(current_user_id: int, target_user_id: int) -> None:
    if current_user_id == target_user_id:
        raise BadRequest("You cannot block yourself.")

    with get_connection() as conn:
        users = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id IN (%s, %s)
            ORDER BY id
            FOR UPDATE
            """,
            (current_user_id, target_user_id)
        ).fetchall()

        if len(users) != 2:
            raise NotFound("User not found.")

        conn.execute(
            """
            INSERT INTO user_blocks (blocker_id, blocked_id)
            VALUES (%s, %s)
            ON CONFLICT (blocker_id, blocked_id) DO NOTHING
            """,
            (current_user_id, target_user_id)
        )

def unblock_user(current_user_id: int, target_user_id: int) -> None:
    if current_user_id == target_user_id:
        raise BadRequest("You cannot unblock yourself.")

    with get_connection() as conn:
        users = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id IN (%s, %s)
            ORDER BY id
            FOR UPDATE
            """,
            (current_user_id, target_user_id)
        ).fetchall()

        if len(users) != 2:
            raise NotFound("User not found.")

        conn.execute(
            """
            DELETE FROM user_blocks
            WHERE blocker_id = %s
              AND blocked_id = %s
            """,
            (current_user_id, target_user_id)
        )

def get_blocked_users(
    current_user_id: int, limit: int = 20, offset: int = 0
) -> dict:
    """Return a paginated list of blocked users."""
    base_query = """
        FROM user_blocks AS b
        JOIN users AS u ON u.id = b.blocked_id
        WHERE b.blocker_id = %s
    """

    with get_connection() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) {base_query}",
            (current_user_id,)
        ).fetchone()[0]

        rows = conn.execute(
            f"""
            SELECT u.id, u.username, b.created_at
            {base_query}
            ORDER BY b.created_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (current_user_id, limit, offset)
        ).fetchall()

    items = [
        {
            "id": row[0],
            "username": row[1],
            "created_at": row[2].isoformat()
        }
        for row in rows
    ]

    return {
        "items": items,
        "pagination": {
            "limit": limit,
            "offset": offset,
            "total": total,
            "has_more": offset + len(items) < total
        }
    }

def is_blocked_between(conn, user_id: int, target_user_id: int) -> bool:
    return conn.execute(
        """
        SELECT EXISTS (
            SELECT 1
            FROM user_blocks
            WHERE (blocker_id = %s AND blocked_id = %s)
               OR (blocker_id = %s AND blocked_id = %s)
        )
        """,
        (user_id, target_user_id, target_user_id, user_id)
    ).fetchone()[0]
    
    
def record_visit(conn, visitor_id: int, visited_id: int) -> None:
    if visitor_id == visited_id:
        return

    if is_blocked_between(conn, visitor_id, visited_id):
        raise Forbidden("You cannot interact with this user.")

    conn.execute(
        """
        INSERT INTO profile_visits (visitor_id, visited_id)
        VALUES (%s, %s)
        ON CONFLICT (visitor_id, visited_id)
        DO UPDATE SET visited_at = NOW()
        """,
        (visitor_id, visited_id)
    )
    
def get_visitors(user_id: int, limit: int = 20, offset: int = 0) -> dict:
    """Return a paginated list of profile visitors."""
    base_query = f"""
        FROM profile_visits AS v
        JOIN users AS u ON u.id = v.visitor_id
        JOIN user_profiles AS p ON p.user_id = u.id
        WHERE v.visited_id = %s
          AND u.is_verified = TRUE
          AND {PROFILE_COMPLETED_CONDITIONS}
          AND NOT EXISTS (
              SELECT 1
              FROM user_blocks AS b
              WHERE (b.blocker_id = v.visitor_id
                     AND b.blocked_id = v.visited_id)
                 OR (b.blocker_id = v.visited_id
                     AND b.blocked_id = v.visitor_id)
          )
    """

    with get_connection() as conn:
        total = conn.execute(
            f"SELECT COUNT(*) {base_query}",
            (user_id,)
        ).fetchone()[0]

        rows = conn.execute(
            f"""
            SELECT
                u.id,
                u.username,
                u.first_name,
                u.last_name,
                v.visited_at,
                (
                    SELECT id
                    FROM user_photos
                    WHERE user_id = u.id
                      AND is_primary = TRUE
                ),
                EXISTS (
                    SELECT 1
                    FROM user_likes
                    WHERE liker_id = v.visited_id
                      AND liked_id = v.visitor_id
                ),
                EXISTS (
                    SELECT 1
                    FROM user_likes
                    WHERE liker_id = v.visitor_id
                      AND liked_id = v.visited_id
                ),
                {FAME_RATING_SQL}
            {base_query}
            ORDER BY v.visited_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (user_id, limit, offset)
        ).fetchall()

    items = [
        {
            "id": row[0],
            "username": row[1],
            "first_name": row[2],
            "last_name": row[3],
            "visited_at": row[4].isoformat(),
            "primary_photo_url": (
                f"/api/photos/{row[5]}" if row[5] is not None else None
            ),
            "is_liked": row[6],
            "is_connected": row[6] and row[7],
            "fame_rating": row[8]
        }
        for row in rows
    ]

    return {
        "items": items,
        "pagination": {
            "limit": limit,
            "offset": offset,
            "total": total,
            "has_more": offset + len(items) < total
        }
    }

def report_user(reporter_id: int, reported_id: int) -> None:
    if reporter_id == reported_id:
        raise BadRequest("You cannot report yourself.")

    with get_connection() as conn:
        user = conn.execute(
            """
            SELECT id
            FROM users
            WHERE id = %s
            FOR KEY SHARE
            """,
            (reported_id,)
        ).fetchone()

        if user is None:
            raise NotFound("User not found.")

        conn.execute(
            """
            INSERT INTO user_reports (reporter_id, reported_id)
            VALUES (%s, %s)
            ON CONFLICT (reporter_id, reported_id) DO NOTHING
            """,
            (reporter_id, reported_id)
        )
        
def get_relationship(conn, viewer_id, target_id):
    """Return the relationship between two users."""
    is_liked, is_liked_by = conn.execute(
        """
        SELECT
            EXISTS (
                SELECT 1
                FROM user_likes
                WHERE liker_id = %s AND liked_id = %s
            ),
            EXISTS (
                SELECT 1
                FROM user_likes
                WHERE liker_id = %s AND liked_id = %s
            )
        """,
        (viewer_id, target_id, target_id, viewer_id)
    ).fetchone()

    return {
        "is_liked": is_liked,
        "is_connected": is_liked and is_liked_by
    }