from app.auth.password_security import is_password_acceptable
import re

MAX_PASSWORD_LENGTH = 72 # zxcvbn max

def validate_registration(data):
    """Validate registration request data."""
    required_fields = (
        "username",
        "email",
        "password",
        "first_name",
        "last_name",
    )

    for field in required_fields:
        if field not in data:
            raise ValueError(f"Missing required field: {field}")

        value = data[field]

        if not isinstance(value, str):
            raise ValueError(f"{field} must be a string")

        if not value.strip():
            raise ValueError(f"{field} cannot be empty")
        
    validate_username(data["username"])
    validate_name(data["first_name"], "first_name")
    validate_name(data["last_name"], "last_name")
    validate_password(data["password"])
    validate_email_format(data["email"])
    return data


def validate_login(data):
    """Validate login request data."""
    username = data.get("username")
    password = data.get("password")


    if not isinstance(password, str) or not password:
        raise ValueError("Invalid password")
    if not isinstance(username, str) or not username.strip():
        raise ValueError("Invalid username")
    if len(username) > 50:
        raise ValueError("Invalid username")
    
    return {
        "username": username,
        "password": password,
    }



def validate_password(password):
    if not isinstance(password, str):
        raise ValueError("Password must be a string.")

    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters.")

    if len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError("Password must be at most 72 characters.")

    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must contain an uppercase letter.")

    if not re.search(r"[a-z]", password):
        raise ValueError("Password must contain a lowercase letter.")

    if not re.search(r"[0-9]", password):
        raise ValueError("Password must contain a number.")

    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        raise ValueError("Password must contain a special character.")

    if not is_password_acceptable(password):
        raise ValueError("Password is too weak.")
    
def validate_email_format(email):
    """Validate email address format."""
    if not isinstance(email, str):
        raise ValueError("Invalid email format")

    if len(email) > 255:
        raise ValueError("Email is too long")

    local, separator, domain = email.rpartition("@")

    if not separator or len(local) > 64:
        raise ValueError("Invalid email format")

    if not re.fullmatch(
        r"[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+"
        r"(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*",
        local,
    ):
        raise ValueError("Invalid email format")

    if not re.fullmatch(
        r"(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+"
        r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?",
        domain,
    ):
        raise ValueError("Invalid email format")



def validate_password_reset(data):
    token = data.get("token")
    password = data.get("password")

    if not isinstance(token, str) or not token:
        raise ValueError("INVALID_RESET_TOKEN")

    if not isinstance(password, str) or not password:
        raise ValueError("PASSWORD_REQUIRED")

    try:
        validate_password(password)
    except ValueError as error:
        raise ValueError("PASSWORD_INVALID") from error

    return {
        "token": token,
        "password": password,
    }
    
def validate_username(username):
    if not isinstance(username, str):
        raise ValueError("Username must be a string.")

    if not 1 <= len(username) <= 50:
        raise ValueError("Username must be between 1 and 50 characters.")

    if not re.fullmatch(r"[A-Za-z0-9_]+", username):
        raise ValueError(
            "Username can only contain letters, numbers, and underscores."
        )

def validate_name(name, field):
    if not isinstance(name, str):
        raise ValueError(f"{field} must be a string.")

    if not re.fullmatch(
        r"[a-zA-ZÀ-ÖØ-öø-ÿŒœŠšŽžŸ'-]{1,100}", name
    ):
        raise ValueError(f"Invalid {field}.")

    if not any(char.isalpha() for char in name):
        raise ValueError(f"Invalid {field}.")