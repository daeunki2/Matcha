from flask import Flask
from werkzeug.exceptions import HTTPException
from app.auth.router import auth_bp


def create_app():
    app = Flask(__name__)

    @app.errorhandler(HTTPException)
    def handle_http_exception(error):
        response = error.get_response()
        response.data = app.json.dumps({
            "message": error.description
        })
        response.content_type = "application/json"
        return response

    app.register_blueprint(auth_bp, url_prefix="/api/auth")

    return app