from app.db.session import get_connection

def get_interests(q, limit, offset):
    escaped_q = (
        q.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
    )
    pattern = f"%{escaped_q}%"

    with get_connection() as conn:
        total = conn.execute(
            """
            SELECT COUNT(*)
            FROM interests
            WHERE name ILIKE %s
            """,
            (pattern,)
        ).fetchone()[0]

        rows = conn.execute(
            """
            SELECT id, name
            FROM interests
            WHERE name ILIKE %s
            ORDER BY name ASC, id ASC
            LIMIT %s OFFSET %s
            """,
            (pattern, limit, offset)
        ).fetchall()

    interests = [
        {"id": row[0], "name": row[1]}
        for row in rows
    ]

    return {
        "interests": interests,
        "pagination": {
            "limit": limit,
            "offset": offset,
            "total": total,
            "has_more": offset + len(interests) < total
        }
    }
    
def replace_user_interests(user_id, interest_ids):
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
            SELECT id, name
            FROM interests
            WHERE id = ANY(%s::bigint[])
            ORDER BY name ASC, id ASC
            """,
            (interest_ids,)
        ).fetchall()

        if len(rows) != len(interest_ids):
            raise ValueError("One or more interest IDs are invalid.")

        conn.execute(
            """
            DELETE FROM user_interests
            WHERE user_id = %s
            """,
            (user_id,)
        )

        conn.execute(
            """
            INSERT INTO user_interests (user_id, interest_id)
            SELECT %s, interest_id
            FROM UNNEST(%s::bigint[]) AS t(interest_id)
            """,
            (user_id, interest_ids)
        )

    return [
        {"id": row[0], "name": row[1]}
        for row in rows
    ]
    
def get_user_interests(user_id):
    """Return interests selected by the user."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT i.id, i.name
            FROM user_interests AS ui
            JOIN interests AS i
                ON ui.interest_id = i.id
            WHERE ui.user_id = %s
            ORDER BY i.name ASC, i.id ASC
            """,
            (user_id,)
        ).fetchall()

    return [
        {"id": row[0], "name": row[1]}
        for row in rows
    ]
    
