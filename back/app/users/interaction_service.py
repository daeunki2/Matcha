from app.db.session import get_connection
from werkzeug.exceptions import BadRequest, Forbidden, NotFound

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
    
def get_received_likes(  user_id: int, limit: int = 20, offset: int = 0) -> dict:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT u.id, u.username, l.created_at
            FROM user_likes AS l
            JOIN users AS u ON u.id = l.liker_id
            WHERE l.liked_id = %s
              AND NOT EXISTS (
                  SELECT 1
                  FROM user_blocks AS b
                  WHERE (b.blocker_id = l.liker_id
                         AND b.blocked_id = l.liked_id)
                     OR (b.blocker_id = l.liked_id
                         AND b.blocked_id = l.liker_id)
              )
            ORDER BY l.created_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (user_id, limit, offset)
        ).fetchall()

    items = []

    for row in rows:
        items.append({
            "id": row[0],
            "username": row[1],
            "created_at": row[2].isoformat()
        })

    return {"items": items}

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

def get_blocked_users(current_user_id: int, limit: int = 20, offset: int = 0) -> dict:
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT u.id, u.username, b.created_at
            FROM user_blocks AS b
            JOIN users AS u ON u.id = b.blocked_id
            WHERE b.blocker_id = %s
            ORDER BY b.created_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (current_user_id, limit, offset)
        ).fetchall()

    items = []

    for row in rows:
        items.append({
            "id": row[0],
            "username": row[1],
            "created_at": row[2].isoformat()
        })

    return {"items": items}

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
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT u.id, u.username, v.visited_at
            FROM profile_visits AS v
            JOIN users AS u ON u.id = v.visitor_id
            WHERE v.visited_id = %s
              AND NOT EXISTS (
                  SELECT 1
                  FROM user_blocks AS b
                  WHERE (b.blocker_id = v.visitor_id
                         AND b.blocked_id = v.visited_id)
                     OR (b.blocker_id = v.visited_id
                         AND b.blocked_id = v.visitor_id)
              )
            ORDER BY v.visited_at DESC, u.id DESC
            LIMIT %s OFFSET %s
            """,
            (user_id, limit, offset)
        ).fetchall()

    items = []

    for row in rows:
        items.append({
            "id": row[0],
            "username": row[1],
            "visited_at": row[2].isoformat()
        })

    return {"items": items}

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