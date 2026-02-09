from flask import Flask, render_template, request, redirect, url_for, jsonify
import data_manager as dm
import random

app = Flask(__name__)

# ========================================
# HTML ROUTES
# ========================================

@app.route('/')
def index():
    return redirect(url_for('dashboard', role='supervisor'))

@app.route('/dashboard')
def dashboard():
    """Main SPA page - data will be loaded via AJAX"""
    role = request.args.get('role', 'supervisor')
    return render_template('dashboard.html', role=role)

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
            return redirect(url_for('dashboard', role='employee'))
        else:
            return f"Error: {message}", 400
        
    return render_template('form.html')

@app.route('/sensor', methods=['GET', 'POST'])
def sensor_sim():
    """Legacy route - masih bisa diakses langsung"""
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
    POST kuesioner submission via AJAX.
    
    Expected JSON: {
        'name': str,
        'role': str,
        'site': str,
        'd1_1': int, 'd1_2': int, ... 'd11_2': int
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

        # Random coords (simulasi geolocation)
        base_lat, base_long = -2.543, 115.678
        
        new_employee = {
            "name": form_data.get('name'),
            "role": form_data.get('role'),
            "site": form_data.get('site'),
            "coords": [
                base_lat + random.uniform(-0.01, 0.01), 
                base_long + random.uniform(-0.01, 0.01)
            ],
            "scores": final_scores,
            "env": {"noise": 50, "temp": 30, "pollution": 20}
        }
        
        success, message, emp_id = dm.add_employee(new_employee)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Data kuesioner berhasil disimpan!',
                'employee_id': emp_id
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


if __name__ == '__main__':
    app.run(debug=True, port=5000)