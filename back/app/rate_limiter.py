import hashlib
import hmac
import os
import random
from flask import request
from werkzeug.exceptions import TooManyRequests

from app.db.session import get_connection


RATE_LIMITS = {
    "signup_ip": (10, 3600),
    "signup_email": (3, 3600),

    "login_ip": (30, 60),
    "login_username": (5, 60),

    "resend_ip": (20, 3600),
    "resend_email": (3, 3600),

    "forgot_password_ip": (20, 3600),
    "forgot_password_email": (3, 3600),

    "email_change_ip": (20, 3600),
    "email_change_user": (3, 3600),

    "reset_password_ip": (10, 60),
    "reset_password_token": (5, 60),
}


def hash_identifier(identifier):
    """Hash a rate limit identifier."""
    return hmac.new(
        os.environ["SECRET_KEY"].encode(),
        str(identifier).encode(),
        hashlib.sha256,
    ).hexdigest()


def check_rate_limit(action, identifier, limit, window_seconds):
    """Enforce a fixed-window rate limit."""
    identifier = hash_identifier(identifier)

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO rate_limits (
                    action,
                    identifier,
                    request_count,
                    expires_at
                )
                VALUES (
                    %s, %s, 1,
                    NOW() + %s * INTERVAL '1 second'
                )
                ON CONFLICT (action, identifier)
                DO UPDATE SET
                    request_count = CASE
                        WHEN rate_limits.expires_at <= NOW()
                        THEN 1
                        ELSE rate_limits.request_count + 1
                    END,
                    expires_at = CASE
                        WHEN rate_limits.expires_at <= NOW()
                        THEN EXCLUDED.expires_at
                        ELSE rate_limits.expires_at
                    END
                WHERE rate_limits.expires_at <= NOW()
                   OR rate_limits.request_count < %s
                RETURNING expires_at;
                """,
                (action, identifier, window_seconds, limit),
            )

            row = cur.fetchone()

            if row is not None:
                if random.randrange(100) == 0:
                    cleanup_expired_rate_limits(cur)

                return row[0]

            cur.execute(
                """
                SELECT GREATEST(
                    1,
                    CEIL(EXTRACT(
                        EPOCH FROM expires_at - clock_timestamp()
                    ))
                )::INTEGER
                FROM rate_limits
                WHERE action = %s AND identifier = %s;
                """,
                (action, identifier),
            )

            retry_after = cur.fetchone()[0]

    raise TooManyRequests(
        description="Too many requests. Please try again later.",
        retry_after=retry_after,
    )


def enforce_rate_limit(action, identifier):
    """Apply the configured rate limit policy."""
    limit, window_seconds = RATE_LIMITS[action]

    return check_rate_limit(
        action,
        identifier,
        limit,
        window_seconds,
    )


def enforce_ip_rate_limit(action):
    """Apply a rate limit based on the request IP."""
    return enforce_rate_limit(
        action,
        request.remote_addr or "unknown",
    )


def release_rate_limit(action, identifier, expires_at):
    """Release a reserved request in the same window."""
    identifier = hash_identifier(identifier)
    params = (action, identifier, expires_at)

    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT request_count
                FROM rate_limits
                WHERE action = %s
                  AND identifier = %s
                  AND expires_at = %s
                FOR UPDATE;
                """,
                params,
            )

            row = cur.fetchone()

            if row is None:
                return

            if row[0] == 1:
                cur.execute(
                    """
                    DELETE FROM rate_limits
                    WHERE action = %s
                      AND identifier = %s
                      AND expires_at = %s;
                    """,
                    params,
                )
            else:
                cur.execute(
                    """
                    UPDATE rate_limits
                    SET request_count = request_count - 1
                    WHERE action = %s
                      AND identifier = %s
                      AND expires_at = %s;
                    """,
                    params,
                )
                
def cleanup_expired_rate_limits(cur):
    """Delete expired rate limit records."""
    cur.execute(
        """
        DELETE FROM rate_limits
        WHERE (action, identifier) IN (
            SELECT action, identifier
            FROM rate_limits
            WHERE expires_at <= NOW()
            ORDER BY expires_at
            LIMIT 500
            FOR UPDATE SKIP LOCKED
        );
        """
    )