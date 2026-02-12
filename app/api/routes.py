from flask import jsonify, request, url_for
from . import api_bp
from app.data import data_manager as dm
from app.core.sensor import sensor_simulator
from app.core.logic import process_employee_data
from app.extensions import socketio
from datetime import datetime
import random
import requests

@api_bp.route('/dashboard-data', methods=['GET'])
def api_dashboard_data():
    """
    GET processed dashboard data dengan E-R-K calculations.
    
    Query Params:
        pattern (str): Filter by pattern type (A, B, C, D, or all)
        site (str): Filter by site location
        search (str): Search by employee name (case-insensitive)
    
    Returns:
        JSON: {
            'success': True,
            'employees': [...],  # With pillars E-R-K (filtered)
            'risk_summary': {...},
            'filters': {...}  # Applied filters info
        }
    """
    try:
        # Get all processed profiles
        employees = dm.get_all_profiles()
        
        # Get filter params from query string
        pattern_filter = request.args.get('pattern', 'all').upper()
        site_filter = request.args.get('site', 'all')
        search_query = request.args.get('search', '').lower().strip()
        
        # Apply Pattern filter
        if pattern_filter != 'ALL' and pattern_filter in ['A', 'B', 'C', 'D']:
            employees = [emp for emp in employees if emp['pattern']['type'] == pattern_filter]
        
        # Apply Site filter
        if site_filter != 'all':
            employees = [emp for emp in employees if emp.get('site') == site_filter]
        
        # Apply Search filter (name contains query)
        if search_query:
            employees = [emp for emp in employees if search_query in emp.get('name', '').lower()]
        
        # Summary statistics (based on filtered results) - Optimized: single pass O(n)
        # Performance: combines 3 separate iterations into 1, reducing operations by ~66%
        total_employees = len(employees)
        critical_count = warning_count = risk_count = 0
        
        for emp in employees:
            pattern_type = emp['pattern']['type']
            if pattern_type == 'D':
                critical_count += 1
            elif pattern_type == 'C':
                warning_count += 1
            if emp['has_risk']:
                risk_count += 1
        
        return jsonify({
            'success': True,
            'employees': employees,
            'risk_summary': {
                'total': total_employees,
                'critical': critical_count,
                'warning': warning_count,
                'at_risk': risk_count
            },
            'filters': {
                'pattern': pattern_filter,
                'site': site_filter,
                'search': search_query
            }
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


@api_bp.route('/submit', methods=['POST'])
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
        from app.core.logic import calculate_sensor_grade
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
                'redirect_url': url_for('main.survey_complete')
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


@api_bp.route('/sensors', methods=['GET'])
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


@api_bp.route('/sensor/<int:user_id>', methods=['PUT'])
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


@api_bp.route('/employee/<int:emp_id>', methods=['GET'])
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

@api_bp.route('/geocode', methods=['POST'])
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


@api_bp.route('/work-locations/<int:user_id>', methods=['GET'])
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


@api_bp.route('/work-locations/<int:user_id>', methods=['POST'])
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
