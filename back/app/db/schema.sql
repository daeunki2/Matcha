CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,

    auth_provider VARCHAR(20) NOT NULL DEFAULT 'local',
    provider_user_id VARCHAR(255),

    CONSTRAINT valid_auth_provider
        CHECK (auth_provider IN ('local', 'google', '42')),

    CONSTRAINT valid_auth_credentials
        CHECK (
            (auth_provider = 'local'
                AND password_hash IS NOT NULL
                AND provider_user_id IS NULL)
            OR
            (auth_provider IN ('google', '42')
                AND password_hash IS NULL
                AND provider_user_id IS NOT NULL)
        ),

    CONSTRAINT unique_provider_user
        UNIQUE (auth_provider, provider_user_id)
);

CREATE TABLE IF NOT EXISTS email_change_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    new_email VARCHAR(255) NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
);

CREATE TABLE email_verification_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
);

CREATE TABLE password_reset_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ
);

CREATE TABLE sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    refresh_token_hash TEXT UNIQUE
);


CREATE TABLE oauth_pending_signups (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    auth_provider VARCHAR(20) NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

----------------------------------------

CREATE TABLE user_profiles (
    user_id BIGINT PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,
    /*personal information*/
    gender VARCHAR(50),
    sexual_preference VARCHAR(50),
    bio TEXT,
    birth_date DATE,
    /*for backend*/
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    /*for location*/
    latitude DOUBLE PRECISION
        CHECK (latitude BETWEEN -90 AND 90),

    longitude DOUBLE PRECISION
        CHECK (longitude BETWEEN -180 AND 180),
    
    location_label TEXT,
    
    location_source TEXT
        CHECK (location_source IN ('gps', 'manual')),

    CONSTRAINT valid_location CHECK (
        (
            latitude IS NULL
            AND longitude IS NULL
            AND location_label IS NULL
            AND location_source IS NULL
        )
        OR
        (
            latitude IS NOT NULL
            AND longitude IS NOT NULL
            AND location_label IS NOT NULL
            AND location_source IS NOT NULL
        )
    )
);


CREATE TABLE interests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,

    CONSTRAINT valid_interest_name
        CHECK (
            LENGTH(TRIM(name)) > 0
            AND name = LOWER(TRIM(name))
            AND LEFT(name, 1) <> '#'
        )
);

CREATE TABLE user_interests (
    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    interest_id BIGINT NOT NULL
        REFERENCES interests(id),

    PRIMARY KEY (user_id, interest_id)
);

CREATE INDEX user_interests_interest_id_idx
    ON user_interests (interest_id);


CREATE TABLE user_photos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    storage_key TEXT NOT NULL UNIQUE,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_storage_key
        CHECK (LENGTH(TRIM(storage_key)) > 0)
);

CREATE INDEX user_photos_user_id_idx
    ON user_photos (user_id);

CREATE UNIQUE INDEX user_photos_one_primary_per_user_idx
    ON user_photos (user_id)
    WHERE is_primary = TRUE;

CREATE TABLE IF NOT EXISTS profile_visits (
    visitor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    visited_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (visitor_id, visited_id),
    CHECK (visitor_id <> visited_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_visits_visited_at
    ON profile_visits (visited_id, visited_at DESC);

CREATE TABLE IF NOT EXISTS user_likes (
    liker_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    liked_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (liker_id, liked_id),
    CHECK (liker_id <> liked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_likes_liked_at
    ON user_likes (liked_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_blocks (
    blocker_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    blocked_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (blocker_id, blocked_id),

    CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id
    ON user_blocks (blocked_id, blocker_id);

CREATE TABLE IF NOT EXISTS user_reports (
    reporter_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    reported_id BIGINT NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (reporter_id, reported_id),
    CHECK (reporter_id <> reported_id)
);

CREATE TABLE IF NOT EXISTS rate_limits (
    action VARCHAR(50) NOT NULL,
    identifier TEXT NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 1,
    expires_at TIMESTAMPTZ NOT NULL,

    PRIMARY KEY (action, identifier),
    CHECK (request_count > 0)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_expires_at
    ON rate_limits (expires_at);