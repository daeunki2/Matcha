DEFAULT_LIMIT = 20
MAX_LIMIT = 50
MAX_QUERY_LENGTH = 50
MAX_OFFSET = 2147483647


def validate_search_params(args):
    q = args.get("q", "").strip().lower()

    if len(q) > MAX_QUERY_LENGTH:
        raise ValueError("Search query is too long.")

    try:
        limit = int(args.get("limit", DEFAULT_LIMIT))
        offset = int(args.get("offset", 0))
    except ValueError:
        raise ValueError("Limit and offset must be integers.")

    if not 1 <= limit <= MAX_LIMIT:
        raise ValueError(
            f"Limit must be between 1 and {MAX_LIMIT}."
        )

    if not 0 <= offset <= MAX_OFFSET:
        raise ValueError(
            f"Offset must be between 0 and {MAX_OFFSET}."
        )

    return q, limit, offset

MIN_INTERESTS = 3
MAX_INTERESTS = 200
MAX_INTEREST_ID = 9223372036854775807

def validate_replace_interests(data):
    if not isinstance(data, dict):
        raise ValueError("Invalid request body.")

    interest_ids = data.get("interest_ids")

    if not isinstance(interest_ids, list):
        raise ValueError("Interest IDs must be a list.")

    if not MIN_INTERESTS <= len(interest_ids) <= MAX_INTERESTS:
        raise ValueError(
            f"You must select between {MIN_INTERESTS} "
            f"and {MAX_INTERESTS} interests."
        )

    for interest_id in interest_ids:
        if type(interest_id) is not int:
            raise ValueError("Interest IDs must be integers.")

        if not 1 <= interest_id <= MAX_INTEREST_ID:
            raise ValueError("Invalid interest ID.")

    if len(interest_ids) != len(set(interest_ids)):
        raise ValueError("Duplicate interest IDs are not allowed.")

    return interest_ids