from flask import render_template, request, redirect, url_for, session, flash
from . import main_bp
from app.core.decorators import login_required, supervisor_required
import app.data.data_manager as dm
import random

@main_bp.route('/')
def index():
    """Root route - redirect based on login status"""
    if 'user_id' in session:
        if session.get('role') == 'supervisor':
            return redirect(url_for('main.dashboard_supervisor'))
        else:
            return redirect(url_for('main.survey'))
    return redirect(url_for('auth.login'))

@main_bp.route('/survey')
@login_required
def survey():
    """Employee survey form page"""
    return render_template('survey.html', user=session)

@main_bp.route('/survey/submit', methods=['POST'])
@login_required
def submit_survey():
    """Handle survey form submission with multi-step format (q1-q22)"""
    try:
        # Collect scores from q1 to q22
        final_scores = {}
        for dim in range(1, 12):  # 11 dimensions
            q1_val = request.form.get(f'q{(dim-1)*2 + 1}')
            q2_val = request.form.get(f'q{(dim-1)*2 + 2}')
            
            v1 = int(q1_val) if q1_val else 3
            v2 = int(q2_val) if q2_val else 3
            
            final_scores[f'd{dim}'] = (v1 + v2) / 2
        
        # Get location data
        lat = float(request.form.get('work_latitude', -6.2088))
        lng = float(request.form.get('work_longitude', 106.8456))
        
        # Create employee data
        new_employee = {
            "name": request.form.get('full_name'),
            "position": request.form.get('position'),
            "role": request.form.get('position'),  # backward compatibility
            "site": request.form.get('site_name'),
            "coords": [lat, lng],
            "scores": final_scores,
            "env": {"noise": 50, "temp": 30, "pollution": 20}
        }
        
        success, message, emp_id = dm.add_employee(new_employee)
        
        if success:
            flash('Survey berhasil dikirim!', 'success')
            return redirect(url_for('main.survey_complete', 
                                  name=new_employee['name'],
                                  role=new_employee['position'],
                                  site=new_employee['site']))
        else:
            flash(f'Error: {message}', 'danger')
            return redirect(url_for('main.survey'))
            
    except Exception as e:
        flash(f'Terjadi kesalahan: {str(e)}', 'danger')
        return redirect(url_for('main.survey'))

@main_bp.route('/survey/complete')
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

@main_bp.route('/dashboard')
@login_required
def dashboard():
    """Redirect to appropriate dashboard based on role"""
    if session.get('role') == 'supervisor':
        return redirect(url_for('main.dashboard_supervisor'))
    else:
        return redirect(url_for('main.survey'))

@main_bp.route('/dashboard/supervisor')
@supervisor_required
def dashboard_supervisor():
    """Supervisor dashboard with map and stats"""
    return render_template('dashboard_supervisor.html', user=session)

@main_bp.route('/employees')
@supervisor_required
def employees():
    """Redirect to unified dashboard with ERK tab"""
    return redirect(url_for('main.dashboard_supervisor') + '#erk')

@main_bp.route('/input', methods=['GET', 'POST'])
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
            return redirect(url_for('main.survey_complete'))
        else:
            return f"Error: {message}", 400

    return redirect(url_for('main.survey'))

@main_bp.route('/sensor', methods=['GET'])
@supervisor_required
def sensor_monitor():
    """Redirect to unified dashboard with sensor tab"""
    return redirect(url_for('main.dashboard_supervisor') + '#sensor')

@main_bp.route('/sensor-legacy', methods=['GET', 'POST'])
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
            return redirect(url_for('main.sensor_sim'))
        else:
            return f"Error: {message}", 400

    users = dm.load_data()
    return render_template('sensor.html', users=users)
