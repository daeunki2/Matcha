import requests
from app.db.session import get_connection

PHOTON_BASE_URL = "https://photon.komoot.io"
SEARCH_LIMIT = 10
REQUEST_TIMEOUT = 5

ALLOWED_PLACE_TYPES = {
    "city",
    "town",
    "village",
    "suburb",
    "neighbourhood",
    "quarter"
}

# in case Photon doesn't work
class LocationServiceError(Exception):
    pass



#use external api for location..!
def search_locations(query):
    try:
        response = requests.get(
            f"{PHOTON_BASE_URL}/api/",
            params={
                "q": query,
                "limit": SEARCH_LIMIT,
                "layer": ["city", "district", "locality"]
            },
        headers={"User-Agent": "Matcha/1.0"},
        timeout=REQUEST_TIMEOUT
        )

        response.raise_for_status()
        data = response.json()

        locations = [
            format_location(feature)
            for feature in data["features"]
        ]

        unique_locations = {}

        for location in locations:
            label = location["label"]

            if label not in unique_locations:
                unique_locations[label] = location

        return list(unique_locations.values())

    except (requests.RequestException, KeyError, TypeError,
            ValueError, IndexError) as e:
        print(type(e).__name__, str(e), flush=True)

        raise LocationServiceError(
            "Location service is temporarily unavailable."
        ) from e


# take only what we need
def format_location(feature):
    properties = feature["properties"]
    coordinates = feature["geometry"]["coordinates"]

    parts = [
        properties.get("name"),
        properties.get("city"),
        properties.get("state"),
        properties.get("country")
    ]

    parts = [part for part in parts if part]
    parts = list(dict.fromkeys(parts))

    return {
        "label": ", ".join(parts),
        "latitude": coordinates[1],
        "longitude": coordinates[0]
    }
    
def is_valid_location(feature):
    properties = feature["properties"]

    if properties.get("osm_key") == "place":
        return properties.get("osm_value") in ALLOWED_PLACE_TYPES

    return (
        properties.get("osm_key") == "boundary"
        and properties.get("osm_value") == "administrative"
        and properties.get("type") in {"city", "district"}
    )

def reverse_geocode(latitude, longitude):
    try:
        response = requests.get(
            f"{PHOTON_BASE_URL}/reverse",
            params={
                "lat": latitude,
                "lon": longitude,
                "limit": SEARCH_LIMIT,
                "layer": ["city", "district", "locality"]
            },
            headers={"User-Agent": "Matcha/1.0"},
            timeout=REQUEST_TIMEOUT
        )

        response.raise_for_status()
        data = response.json()

        for feature in data["features"]:
            if is_valid_location(feature):
                return format_location(feature)

        return None

    except (requests.RequestException, KeyError, TypeError,
            ValueError, IndexError) as e:
        raise LocationServiceError(
            "Location service is temporarily unavailable."
        ) from e
        
def save_location(user_id, data):
    source = data["source"]

    if source == "gps":
        location = reverse_geocode(
            data["latitude"],
            data["longitude"]
        )

        if location is None:
            return None

    else:
        location = {
            "label": data["label"],
            "latitude": data["latitude"],
            "longitude": data["longitude"]
        }

    location["source"] = source

    store_location(user_id, location)

    return location

def store_location(user_id, location):
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO user_profiles (
                user_id,
                latitude,
                longitude,
                location_label,
                location_source
            )
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (user_id)
            DO UPDATE SET
                latitude = EXCLUDED.latitude,
                longitude = EXCLUDED.longitude,
                location_label = EXCLUDED.location_label,
                location_source = EXCLUDED.location_source,
                updated_at = NOW()
            """,
            (
                user_id,
                location["latitude"],
                location["longitude"],
                location["label"],
                location["source"]
            )
        )