from io import BytesIO
from PIL import Image
from werkzeug.exceptions import RequestEntityTooLarge, UnsupportedMediaType

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_IMAGE_WIDTH = 4096
MAX_IMAGE_HEIGHT = 4096

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_photo(file):
    """Validate the uploaded file and return a decoded image."""
    data = file.stream.read(MAX_FILE_SIZE + 1)

    if len(data) > MAX_FILE_SIZE:
        raise RequestEntityTooLarge("Photo file is too large.")

    if not data:
        raise ValueError("Photo file is empty.")

    try:
        with BytesIO(data) as buffer:
            with Image.open(buffer) as image:
                if image.format not in ALLOWED_FORMATS:
                    raise UnsupportedMediaType("Unsupported image format.")

                if (
                    image.width > MAX_IMAGE_WIDTH
                    or image.height > MAX_IMAGE_HEIGHT
                ):
                    raise ValueError("Image dimensions are too large.")

                if getattr(image, "is_animated", False):
                    raise ValueError("Animated images are not supported.")

                image.load()

                return image.copy()

    except (OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Invalid or corrupted image.") from exc