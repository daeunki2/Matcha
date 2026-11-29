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