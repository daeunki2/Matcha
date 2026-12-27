"""Entry point for the Flask backend application."""

from flask import Flask, jsonify, request
from flasgger import Swagger
from pathlib import Path
from werkzeug.exceptions import HTTPException
from flask import send_from_directory, render_template_string
from app.json_provider import MatchaJSONProvider, convert_keys, to_snake_case
from app.auth.router import auth_bp
import os
from app.auth.google_oauth import oauth
from app.auth.google_router import google_bp
from app.auth.oauth_router import oauth_bp
from app.auth.ft_router import ft_bp
from app.users.router import users_bp
from app.users.interest_router import interests_bp
from app.users.photo_router import photos_bp
from app.users.location_router import location_bp
from app.users.interaction_router import interaction_bp

app = Flask(__name__)
app.json = MatchaJSONProvider(app)
app.config["MAX_CONTENT_LENGTH"] = 6 * 1024 * 1024


@app.errorhandler(413)
def handle_payload_too_large(error):
    return jsonify({"message": "Request body is too large."}), 413


ALLOWED_ORIGINS = {
    origin.strip()
    for origin in os.environ.get("ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
}
if os.environ.get("APP_ENV", "production") == "development":
    ALLOWED_ORIGINS.update(
        {
            "http://localhost:8080",
            "http://127.0.0.1:8080",
            "http://localhost:5001",
            "http://127.0.0.1:5001",
        }
    )

@app.errorhandler(HTTPException)
def handle_http_exception(error):
    response = error.get_response()
    response.data = app.json.dumps({
        "message": error.description
    })
    response.content_type = "application/json"
    return response

@app.errorhandler(Exception)
def handle_unexpected_exception(error):
    if isinstance(error, HTTPException):
        return handle_http_exception(error)

    app.logger.exception("Unhandled server exception")

    return jsonify({"message": "Internal server error."}), 500


@app.before_request
def validate_origin():
    if request.method not in {"POST", "PUT", "PATCH", "DELETE"}:
        return None

    origin = request.headers.get("Origin")

    if origin not in ALLOWED_ORIGINS:
        return jsonify({"message": "Forbidden origin."}), 403

    return None


@app.before_request
def normalize_json_request():
    if not request.path.startswith("/api/"):
        return None

    if not request.is_json:
        return None

    data = request.get_json()

    try:
        normalized = convert_keys(data, to_snake_case)
    except ValueError as exc:
        return jsonify({"message": str(exc)}), 400

    if isinstance(data, dict):
        data.clear()
        data.update(normalized)

    elif isinstance(data, list):
        data[:] = normalized

    return None


app.secret_key = os.environ["SECRET_KEY"]
oauth.init_app(app)

DOCS_DIR = Path(__file__).resolve().parent.parent / "docs"


@app.get("/docs/spec/<path:filename>")
def openapi_spec(filename):
    return send_from_directory(DOCS_DIR, filename)


@app.get("/docs")
def swagger_ui():
    return render_template_string("""
    <!DOCTYPE html>
    <html>
    <head>
      <title>Matcha API</title>
      <link rel="stylesheet"
        href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css">
    </head>
    <body>
      <div id="swagger-ui"></div>
      <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
      <script>
        SwaggerUIBundle({
          url: "/docs/spec/openapi.yaml",
          dom_id: "#swagger-ui"
        });
      </script>
    </body>
    </html>
    """)


Swagger(app)

# Blue Print
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(google_bp, url_prefix="/api/auth")
app.register_blueprint(oauth_bp, url_prefix="/api/auth")
app.register_blueprint(ft_bp, url_prefix="/api/auth")
app.register_blueprint(users_bp, url_prefix="/api")
app.register_blueprint(interests_bp, url_prefix="/api")
app.register_blueprint(photos_bp, url_prefix="/api")
app.register_blueprint(location_bp, url_prefix="/api")
app.register_blueprint(interaction_bp, url_prefix="/api")


@app.get("/health")
def health():
    """Check whether the Flask server is running."""
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True)
