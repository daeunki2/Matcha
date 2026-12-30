from app.db.session import get_connection

VISIT_WEIGHT = 1
LIKE_WEIGHT = 5

# fame point = visit + 5 * like

FAME_RATING_SQL = f"""
    (
        (
            SELECT COUNT(*)
            FROM profile_visits
            WHERE visited_id = u.id
        ) * {VISIT_WEIGHT}
        +
        (
            SELECT COUNT(*)
            FROM user_likes
            WHERE liked_id = u.id
        ) * {LIKE_WEIGHT}
    )
"""


def get_fame_rating(user_id: int) -> int:
    """Calculate the user's fame rating."""
    with get_connection() as conn:
        row = conn.execute(
            f"""
            SELECT {FAME_RATING_SQL}
            FROM users AS u
            WHERE u.id = %s
            """,
            (user_id,)
        ).fetchone()

    return row[0] if row is not None else 0