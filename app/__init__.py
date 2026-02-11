from flask import Flask
from .extensions import socketio

def create_app():
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'geovibes-secret-2026'

    # Initialize extensions
    socketio.init_app(app, cors_allowed_origins=["http://localhost:5000", "http://127.0.0.1:5000"])

    # Register blueprints
    from .auth import auth_bp
    from .main import main_bp
    from .api import api_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp)

    # Register events
    from .events import register_events
    register_events(socketio)

    return app
