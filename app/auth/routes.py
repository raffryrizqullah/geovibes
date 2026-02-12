from flask import render_template, request, redirect, url_for, session, flash
from . import auth_bp
from app.data.user_manager import get_user_by_username

@auth_bp.route('/login', methods=['GET', 'POST'])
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
                return redirect(url_for('main.dashboard_supervisor'))
            else:
                return redirect(url_for('main.survey'))
        else:
            flash('Invalid username or password.', 'danger')
            return render_template('login.html')

    # If already logged in, redirect to appropriate page
    if 'user_id' in session:
        if session.get('role') == 'supervisor':
            return redirect(url_for('main.dashboard_supervisor'))
        else:
            return redirect(url_for('main.survey'))

    return render_template('login.html')

@auth_bp.route('/logout')
def logout():
    """Logout and clear session"""
    session.clear()
    flash('You have been logged out.', 'info')
    return redirect(url_for('auth.login'))
