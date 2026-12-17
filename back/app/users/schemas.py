from datetime import date


def validate_profile_update(data):
    """Validate and normalize a partial profile update."""
    if not isinstance(data, dict) or not data:
        raise ValueError("Non-empty JSON object required.")

    allowed_fields = {"gender", "sexual_preference", "bio", "birth_date"}

    if set(data) - allowed_fields:
        raise ValueError("Unknown profile fields.")

    choices = {
        "gender": {"man", "woman", "other"},
        "sexual_preference": {"heterosexual", "homosexual", "bisexual"},
    }

    for field, allowed in choices.items():
        if field in data and data[field] is not None:
            if not isinstance(data[field], str) or data[field] not in allowed:
                raise ValueError(f"Invalid {field}.")

    if "bio" in data and data["bio"] is not None:
        bio = data["bio"]

        if not isinstance(bio, str):
            raise ValueError("Bio must be a string.")

        bio = bio.strip()

        if len(bio) > 250:
            raise ValueError("Bio must be 250 characters or fewer.")

        data["bio"] = bio or None

    if "birth_date" in data and data["birth_date"] is not None:
        try:
            birth_date = date.fromisoformat(data["birth_date"])
        except (TypeError, ValueError):
            raise ValueError("Invalid birth date.")

        today = date.today()
        age = today.year - birth_date.year - (
            (today.month, today.day) < (birth_date.month, birth_date.day)
        )

        if age < 18:
            raise ValueError("You must be at least 18 years old.")

        data["birth_date"] = birth_date

    return data
