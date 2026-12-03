import os
import re
from pathlib import Path
from uuid import uuid4
from PIL import Image, ImageOps

MAX_OUTPUT_SIZE = 1080
OUTPUT_FORMAT = "JPEG"
JPEG_QUALITY = 85


PHOTO_STORAGE_DIR = Path(
    os.getenv("PHOTO_STORAGE_DIR", "/data/photos")
)


def save_photo(image):
    """Process and save an image, then return its storage key."""
    image = ImageOps.exif_transpose(image)

    if image.mode != "RGB" or "transparency" in image.info:
        image = image.convert("RGBA")
        background = Image.new("RGBA", image.size, (255, 255, 255, 255))
        image = Image.alpha_composite(background, image)
        image = image.convert("RGB")

    image.thumbnail((MAX_OUTPUT_SIZE, MAX_OUTPUT_SIZE))
    image.info.clear()

    PHOTO_STORAGE_DIR.mkdir(parents=True, exist_ok=True)

    storage_key = f"{uuid4().hex}.jpg"
    path = PHOTO_STORAGE_DIR / storage_key

    with path.open("xb") as output:
        try:
            image.save(
                output,
                format=OUTPUT_FORMAT,
                quality=JPEG_QUALITY
            )
        except Exception:
            path.unlink(missing_ok=True)
            raise

    return storage_key

def _resolve_photo_path(storage_key):
    """Validate a storage key and resolve its path."""
    if not re.fullmatch(r"[0-9a-f]{32}\.jpg", storage_key):
        raise ValueError("Invalid storage key.")

    return PHOTO_STORAGE_DIR / storage_key


def get_photo_path(storage_key):
    """Return the path of an existing stored photo."""
    path = _resolve_photo_path(storage_key)

    if not path.is_file():
        return None

    return path


def delete_photo(storage_key):
    """Delete a stored image file."""
    path = _resolve_photo_path(storage_key)
    path.unlink(missing_ok=True)