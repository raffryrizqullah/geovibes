from app import create_app, socketio

app = create_app()

if __name__ == '__main__':
    # Use 0.0.0.0 to make it accessible from outside the container (e.g. host machine)
    # Use port 5000 as standard Flask port
    socketio.run(app, host='0.0.0.0', port=5000, debug=True, allow_unsafe_werkzeug=True)
