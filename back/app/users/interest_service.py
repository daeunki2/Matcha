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