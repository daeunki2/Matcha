PROFILE_COMPLETED_CONDITIONS = """
    NULLIF(TRIM(u.first_name), '') IS NOT NULL
    AND NULLIF(TRIM(u.last_name), '') IS NOT NULL
    AND p.gender IS NOT NULL
    AND p.sexual_preference IS NOT NULL
    AND NULLIF(TRIM(p.bio), '') IS NOT NULL
    AND p.birth_date IS NOT NULL
    AND p.latitude BETWEEN -90 AND 90
    AND p.longitude BETWEEN -180 AND 180
    AND (
        SELECT COUNT(*)
        FROM user_interests
        WHERE user_id = u.id
    ) >= 3
    AND EXISTS (
        SELECT 1
        FROM user_photos
        WHERE user_id = u.id
          AND is_primary = TRUE
    )
"""