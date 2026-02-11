from flask import Flask, render_template, request, redirect, url_for, jsonify, session, flash
import data_manager as dm
import random
import requests
from datetime import datetime
from flask_socketio import SocketIO, emit
import threading
import time
import math
import json
import os
from functools import wraps

app = Flask(__name__)
app.config['SECRET_KEY'] = 'geovibes-secret-2026'
socketio = SocketIO(app, cors_allowed_origins=["http://localhost:5000", "http://127.0.0.1:5000"])

# ========================================
# AUTHENTICATION SETUP
# ========================================

def load_users():
    """Load users from JSON file"""
    try:
        with open('users.json', 'r') as f:
            data = json.load(f)
            return data.get('users', [])
    except Exception as e:
        print(f"Error loading users: {e}")
        return []

def get_user_by_username(username):
    """Get user by username"""
    users = load_users()
    for user in users:
        if user['username'].lower() == username.lower():
            return user
    return None

def login_required(f):
    """Decorator to require login for a route"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            flash('Please log in to access this page.', 'warning')
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

def supervisor_required(f):
    """Decorator to require supervisor role"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            flash('Please log in to access this page.', 'warning')
            return redirect(url_for('login'))
        if session.get('role') != 'supervisor':
            flash('Access denied. Supervisor privileges required.', 'danger')
            return redirect(url_for('survey'))
        return f(*args, **kwargs)
    return decorated_function

# ========================================
# SENSOR SIMULATOR (Integrated from sensor_data.py)
# ========================================

class SensorSimulator:
    def __init__(self):
        # Realistic office environment values
        self.temp_base = 25.0
        self.aqi_current = 45
        self.tick = 0
        self.is_running = False

    def get_noise(self):
        """Noise: Stable 35-55dB with small variation. Rare spike (2%)."""
        base_noise = random.uniform(38.0, 48.0)
        if random.random() < 0.02:  # 2% chance of spike
            spike = random.uniform(10.0, 20.0)
            return round(base_noise + spike, 1)
        else:
            variation = random.uniform(-3.0, 5.0)
            return round(base_noise + variation, 1)

    def get_temperature(self):
        """Temperature: Sine wave with small amplitude. Range 23-28°C."""
        self.tick += 0.05
        variation = math.sin(self.tick) * 1.5
        jitter = random.uniform(-0.1, 0.1)
        temp = self.temp_base + variation + jitter
        temp = max(23, min(28, temp))  # Clamp to 23-28°C
        return round(temp, 1)

    def get_aqi(self):
        """AQI: Random walk. Range 20-100 (Good to Moderate)."""
        change = random.randint(-5, 5)
        self.aqi_current += change
        self.aqi_current = max(20, min(100, self.aqi_current))  # Clamp to 20-100
        return self.aqi_current

    def get_all_readings(self):
        """Get all sensor readings at once"""
        return {
            'noise': self.get_noise(),
            'temperature': self.get_temperature(),
            'aqi': self.get_aqi(),
            'timestamp': datetime.now().strftime('%H:%M:%S')
        }

# Global sensor instance
sensor_simulator = SensorSimulator()

# ========================================
# BACKGROUND THREAD FOR SENSOR STREAMING
# ========================================

def sensor_stream_thread():
    """Background thread to stream sensor data via WebSocket"""
    while sensor_simulator.is_running:
        data = sensor_simulator.get_all_readings()
        socketio.emit('sensor_data', data, namespace='/sensor')
        time.sleep(1)  # Update every second

stream_thread = None

# ========================================
# HTML ROUTES
# ========================================

@app.route('/')
def index():
    """Root route - redirect based on login status"""
    if 'user_id' in session:
        if session.get('role') == 'supervisor':
            return redirect(url_for('dashboard_supervisor'))
        else:
            return redirect(url_for('survey'))
    return redirect(url_for('login'))

@app.route('/login', methods=['GET', 'POST'])
def login():
    """Login page with authentication"""
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '')
        
        if not username or not password:
            flash('Please enter both username and password.', 'danger')
            return render_template('login.html')
        
        user = get_user_by_username(username)
        
        if user and user['password'] == password:
            # Login successful
            session['user_id'] = user['id']
            session['username'] = user['username']
            session['name'] = user['name']
            session['role'] = user['role']
            session['position'] = user['position']
            session['site'] = user['site']
            
            flash(f'Welcome, {user["name"]}!', 'success')
            
            # Redirect based on role
            if user['role'] == 'supervisor':
                return redirect(url_for('dashboard_supervisor'))
            else:
                return redirect(url_for('survey'))
        else:
            flash('Invalid username or password.', 'danger')
            return render_template('login.html')
    
    # If already logged in, redirect to appropriate page
    if 'user_id' in session:
        if session.get('role') == 'supervisor':
            return redirect(url_for('dashboard_supervisor'))
        else:
            return redirect(url_for('survey'))
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    """Logout and clear session"""
    session.clear()
    flash('You have been logged out.', 'info')
    return redirect(url_for('login'))

@app.route('/survey')
@login_required
def survey():
    """Employee survey form page"""
    return render_template('survey.html', user=session)

@app.route('/survey/complete')
@login_required
def survey_complete():
    """Survey completion page with auto logout - show submitted data"""
    # Get data from query params (new submission) or fallback to session
    name = request.args.get('name', session.get('name', 'User'))
    role = request.args.get('role', session.get('position', session.get('role', 'Staff')))
    site = request.args.get('site', session.get('site', 'Unknown'))
    
    return render_template('survey_complete.html', 
                         name=name,
                         role=role,
                         site=site)

@app.route('/dashboard')
@login_required
def dashboard():
    """Main SPA page - data will be loaded via AJAX"""
    role = request.args.get('role', session.get('role', 'supervisor'))
    return render_template('dashboard.html', role=role, user=session)

@app.route('/dashboard/supervisor')
@supervisor_required
def dashboard_supervisor():
    """Supervisor dashboard with map and stats"""
    return render_template('dashboard_supervisor.html', user=session)

@app.route('/employees')
@supervisor_required
def employees():
    """Redirect to unified dashboard with ERK tab"""
    return redirect(url_for('dashboard_supervisor') + '#erk')

@app.route('/input', methods=['GET', 'POST'])
def input_kuesioner():
    """Legacy route - masih bisa diakses langsung"""
    if request.method == 'POST':
        # Process form submission
        final_scores = {}
        
        for i in range(1, 12):
            val_1 = request.form.get(f'd{i}_1')
            val_2 = request.form.get(f'd{i}_2')
            
            v1 = int(val_1) if val_1 else 3
            v2 = int(val_2) if val_2 else 3
            
            avg_dim = (v1 + v2) / 2
            final_scores[f'd{i}'] = avg_dim

        base_lat, base_long = -2.543, 115.678
        
        new_employee = {
            "name": request.form.get('name'),
            "role": request.form.get('role'),
            "site": request.form.get('site'),
            "coords": [
                base_lat + random.uniform(-0.01, 0.01), 
                base_long + random.uniform(-0.01, 0.01)
            ],
            "scores": final_scores,
            "env": {"noise": 50, "temp": 30, "pollution": 20}
        }
        
        success, message, emp_id = dm.add_employee(new_employee)
        
        if success:
            return redirect(url_for('survey_complete'))
        else:
            return f"Error: {message}", 400
        
    return redirect(url_for('survey'))

@app.route('/sensor', methods=['GET'])
@supervisor_required
def sensor_monitor():
    """Redirect to unified dashboard with sensor tab"""
    return redirect(url_for('dashboard_supervisor') + '#sensor')

@app.route('/sensor-legacy', methods=['GET', 'POST'])
def sensor_sim():
    """Legacy route - manual sensor simulator"""
    if request.method == 'POST':
        user_id = int(request.form.get('user_id'))
        env_data = {
            "noise": int(request.form.get('noise')),
            "temp": int(request.form.get('temp')),
            "pollution": int(request.form.get('pollution'))
        }
        
        success, message = dm.update_employee_env(user_id, env_data)
        
        if success:
            return redirect(url_for('sensor_sim'))
        else:
            return f"Error: {message}", 400
        
    users = dm.load_data()
    return render_template('sensor.html', users=users)


# ========================================
# API ROUTES (untuk AJAX SPA)
# ========================================

@app.route('/api/dashboard-data', methods=['GET'])
def api_dashboard_data():
    """
    GET processed dashboard data dengan E-R-K calculations.
    
    Returns:
        JSON: {
            'success': True,
            'employees': [...],  # With pillars E-R-K
            'risk_summary': {...}
        }
    """
    try:
        employees = dm.get_all_profiles()
        
        # Summary statistics
        total_employees = len(employees)
        critical_count = sum(1 for emp in employees if emp['pattern']['type'] == 'D')
        warning_count = sum(1 for emp in employees if emp['pattern']['type'] == 'C')
        risk_count = sum(1 for emp in employees if emp['has_risk'])
        
        return jsonify({
            'success': True,
            'employees': employees,
            'risk_summary': {
                'total': total_employees,
                'critical': critical_count,
                'warning': warning_count,
                'at_risk': risk_count
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@app.route('/api/submit', methods=['POST'])
def api_submit_form():
    """
    POST kuesioner submission via AJAX with GPS location.
    
    Expected JSON: {
        'name': str,
        'role': str,
        'site': str,
        'd1_1': int, 'd1_2': int, ... 'd11_2': int,
        'work_latitude': float (optional),
        'work_longitude': float (optional),
        'work_address': str (optional),
        'work_accuracy': float (optional),
        'work_source': str (optional)
    }
    
    Returns:
        JSON: {
            'success': True,
            'message': str,
            'employee_id': int
        }
    """
    try:
        form_data = request.get_json()
        
        # Calculate dimension averages dari 22 items
        final_scores = {}
        for i in range(1, 12):
            v1 = form_data.get(f'd{i}_1', 3)
            v2 = form_data.get(f'd{i}_2', 3)
            avg_dim = (int(v1) + int(v2)) / 2
            final_scores[f'd{i}'] = avg_dim

        # Extract work location data (NEW)
        work_location = None
        lat = form_data.get('work_latitude', '').strip()
        lng = form_data.get('work_longitude', '').strip()
        
        if lat and lng:
            try:
                work_location = {
                    'latitude': float(lat),
                    'longitude': float(lng),
                    'address': form_data.get('work_address', 'Unknown'),
                    'accuracy': float(form_data.get('work_accuracy') or 0),
                    'captured_at': datetime.now().isoformat(),
                    'source': form_data.get('work_source', 'gps')
                }
            except (ValueError, TypeError) as e:
                # Invalid coordinates, will fallback to random
                print(f"Invalid coordinates: lat={lat}, lng={lng}, error={e}")
                work_location = None
        
        # Use work_location coords for map, fallback to random
        if work_location:
            coords = [work_location['latitude'], work_location['longitude']]
        else:
            # Fallback to random (existing behavior)
            base_lat, base_long = -2.543, 115.678
            coords = [
                base_lat + random.uniform(-0.01, 0.01), 
                base_long + random.uniform(-0.01, 0.01)
            ]
        
        # Get current sensor readings at submission time
        current_sensor = sensor_simulator.get_all_readings()
        
        # Calculate sensor grade at submission
        from logic import calculate_sensor_grade
        sensor_grade_data = calculate_sensor_grade(
            current_sensor['temperature'],
            current_sensor['noise'],
            current_sensor['aqi']
        )
        
        new_employee = {
            "name": form_data.get('name'),
            "role": form_data.get('role'),
            "site": form_data.get('site'),
            "coords": coords,
            "work_location": work_location,
            "saved_locations": [],
            "scores": final_scores,
            "env": {
                "noise": current_sensor['noise'],
                "temp": current_sensor['temperature'],
                "pollution": current_sensor['aqi']
            },
            "submitted_at": datetime.now().isoformat(),
            "sensor_at_submission": {
                "timestamp": current_sensor['timestamp'],
                "noise": current_sensor['noise'],
                "temp": current_sensor['temperature'],
                "aqi": current_sensor['aqi'],
                "grade": sensor_grade_data['grade'],
                "label": sensor_grade_data['label']
            }
        }
        
        success, message, emp_id = dm.add_employee(new_employee)
        
        if success:
            # Process employee data untuk broadcast ke supervisors
            from logic import process_employee_data
            processed_emp = process_employee_data({**new_employee, 'id': emp_id})
            
            # Broadcast new signal ke semua connected clients
            socketio.emit('new_employee_submission', {
                'employee': processed_emp,
                'timestamp': datetime.now().isoformat()
            }, namespace='/sensor')
            
            return jsonify({
                'success': True,
                'message': 'Data kuesioner berhasil disimpan!',
                'employee_id': emp_id,
                'redirect_url': url_for('survey_complete')
            })
        else:
            return jsonify({
                'success': False,
                'message': message
            }), 400
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error: {str(e)}'
        }), 500


@app.route('/api/sensors', methods=['GET'])
def api_get_sensors():
    """
    GET list employees untuk sensor dropdown.
    
    Returns:
        JSON: {
            'success': True,
            'users': [{id, name, site}, ...]
        }
    """
    try:
        users = dm.get_all_employees()
        
        # Simplified data untuk dropdown
        user_list = [
            {
                'id': user.get('id'),
                'name': user.get('name'),
                'site': user.get('site')
            }
            for user in users
        ]
        
        return jsonify({
            'success': True,
            'users': user_list
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@app.route('/api/sensor/<int:user_id>', methods=['PUT'])
def api_update_sensor(user_id):
    """
    PUT update sensor data untuk employee tertentu.
    
    Expected JSON: {
        'noise': int,
        'temp': int,
        'pollution': int
    }
    
    Returns:
        JSON: {
            'success': True,
            'message': str
        }
    """
    try:
        sensor_data = request.get_json()
        
        env_data = {
            "noise": int(sensor_data.get('noise', 50)),
            "temp": int(sensor_data.get('temp', 30)),
            "pollution": int(sensor_data.get('pollution', 20))
        }
        
        success, message = dm.update_employee_env(user_id, env_data)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Sensor data berhasil diupdate!'
            })
        else:
            return jsonify({
                'success': False,
                'message': message
            }), 400
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@app.route('/api/employee/<int:emp_id>', methods=['GET'])
def api_get_employee(emp_id):
    """
    GET single employee detail dengan E-R-K calculation.
    
    Returns:
        JSON: {
            'success': True,
            'employee': {...}
        }
    """
    try:
        from logic import process_employee_data
        
        employee = dm.get_employee_by_id(emp_id)
        
        if not employee:
            return jsonify({
                'success': False,
                'message': f'Employee ID {emp_id} not found'
            }), 404
        
        processed = process_employee_data(employee)
        
        return jsonify({
            'success': True,
            'employee': processed
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


# ========================================
# GPS LOCATION API ROUTES
# ========================================

@app.route('/api/geocode', methods=['POST'])
def api_reverse_geocode():
    """
    Reverse geocoding - convert lat/lng to address.
    Using OpenStreetMap Nominatim (free).
    
    Expected JSON: {
        'latitude': float,
        'longitude': float
    }
    
    Returns:
        JSON: {
            'success': True,
            'address': str,
            'full_data': dict
        }
    """
    try:
        data = request.get_json()
        lat = data.get('latitude')
        lng = data.get('longitude')
        
        if not lat or not lng:
            return jsonify({
                'success': False,
                'message': 'Latitude and longitude are required'
            }), 400
        
        # Call Nominatim API
        url = f"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lng}&format=json"
        headers = {'User-Agent': 'GeoVibes/1.0'}
        
        response = requests.get(url, headers=headers, timeout=10)
        result = response.json()
        
        address = result.get('display_name', 'Unknown location')
        
        return jsonify({
            'success': True,
            'address': address,
            'full_data': result
        })
        
    except requests.exceptions.Timeout:
        return jsonify({
            'success': False,
            'message': 'Geocoding request timeout'
        }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@app.route('/api/work-locations/<int:user_id>', methods=['GET'])
def api_get_work_locations(user_id):
    """
    GET saved work locations for user.
    
    Returns:
        JSON: {
            'success': True,
            'locations': [...]
        }
    """
    try:
        employee = dm.get_employee_by_id(user_id)
        if not employee:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        return jsonify({
            'success': True,
            'locations': employee.get('saved_locations', [])
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@app.route('/api/work-locations/<int:user_id>', methods=['POST'])
def api_save_work_location(user_id):
    """
    Save new work location for user.
    
    Expected JSON: {
        'name': str,
        'latitude': float,
        'longitude': float,
        'address': str,
        'is_favorite': bool (optional)
    }
    
    Returns:
        JSON: {
            'success': True,
            'message': str,
            'location': dict
        }
    """
    try:
        location_data = request.get_json()
        
        employee = dm.get_employee_by_id(user_id)
        if not employee:
            return jsonify({
                'success': False,
                'message': 'User not found'
            }), 404
        
        # Add to saved_locations array
        if 'saved_locations' not in employee:
            employee['saved_locations'] = []
        
        new_location = {
            'id': len(employee['saved_locations']) + 1,
            'name': location_data.get('name'),
            'latitude': location_data.get('latitude'),
            'longitude': location_data.get('longitude'),
            'address': location_data.get('address'),
            'is_favorite': location_data.get('is_favorite', False),
            'created_at': datetime.now().isoformat()
        }
        
        employee['saved_locations'].append(new_location)
        
        # Update employee data
        data = dm.load_data()
        for i, emp in enumerate(data):
            if emp.get('id') == user_id:
                data[i] = employee
                break
        
        dm.save_data(data)
        
        return jsonify({
            'success': True,
            'message': 'Location saved',
            'location': new_location
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


# ========================================
# SOCKETIO EVENT HANDLERS
# ========================================

@socketio.on('connect', namespace='/sensor')
def sensor_connect():
    """Handle client connection"""
    print('Client connected to sensor stream')
    emit('connection_response', {'status': 'connected'})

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
        emit('stream_status', {'status': 'started', 'message': 'Sensor streaming started'})
        print('Sensor stream started')
    else:
        emit('stream_status', {'status': 'already_running', 'message': 'Stream already running'})

@socketio.on('stop_stream', namespace='/sensor')
def stop_sensor_stream():
    """Stop streaming sensor data"""
    sensor_simulator.is_running = False
    emit('stream_status', {'status': 'stopped', 'message': 'Sensor streaming stopped'})
    print('Sensor stream stopped')

@socketio.on('get_current_reading', namespace='/sensor')
def get_current_reading():
    """Get single current reading on demand"""
    data = sensor_simulator.get_all_readings()
    emit('sensor_data', data)


if __name__ == '__main__':
    # Use SocketIO run instead of app.run
    socketio.run(app, debug=True, port=5000, allow_unsafe_werkzeug=True)