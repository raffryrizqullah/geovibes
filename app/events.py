import threading
import time
from .extensions import socketio
from .core.sensor import sensor_simulator

def sensor_stream_thread():
    """Background thread to stream sensor data via WebSocket"""
    while sensor_simulator.is_running:
        data = sensor_simulator.get_all_readings()
        socketio.emit('sensor_data', data, namespace='/sensor')
        time.sleep(1)  # Update every second

stream_thread = None

def register_events(socketio):
    @socketio.on('connect', namespace='/sensor')
    def sensor_connect():
        """Handle client connection"""
        print('Client connected to sensor stream')
        socketio.emit('connection_response', {'status': 'connected'}, namespace='/sensor')

    @socketio.on('disconnect', namespace='/sensor')
    def sensor_disconnect():
        """Handle client disconnection"""
        print('Client disconnected from sensor stream')

    @socketio.on('start_stream', namespace='/sensor')
    def start_sensor_stream():
        """Start streaming sensor data"""
        global stream_thread

        if not sensor_simulator.is_running:
            sensor_simulator.is_running = True
            stream_thread = threading.Thread(target=sensor_stream_thread, daemon=True)
            stream_thread.start()
            socketio.emit('stream_status', {'status': 'started', 'message': 'Sensor streaming started'}, namespace='/sensor')
            print('Sensor stream started')
        else:
            socketio.emit('stream_status', {'status': 'already_running', 'message': 'Stream already running'}, namespace='/sensor')

    @socketio.on('stop_stream', namespace='/sensor')
    def stop_sensor_stream():
        """Stop streaming sensor data"""
        sensor_simulator.is_running = False
        socketio.emit('stream_status', {'status': 'stopped', 'message': 'Sensor streaming stopped'}, namespace='/sensor')
        print('Sensor stream stopped')

    @socketio.on('get_current_reading', namespace='/sensor')
    def get_current_reading():
        """Get single current reading on demand"""
        data = sensor_simulator.get_all_readings()
        socketio.emit('sensor_data', data, namespace='/sensor')
