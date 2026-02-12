import json
import os
import pickle
import threading
from typing import List, Dict, Optional, Tuple

DATA_FILE = 'data/data.json'

# ========================================
# CACHE CONFIGURATION
# ========================================
_cache_lock = threading.Lock()
_data_cache_pickle = None
_last_mtime = 0

# ========================================
# FILE OPERATIONS
# ========================================

def load_data() -> List[Dict]:
    """
    Load data dari JSON file dengan caching.
    
    Returns:
        List[Dict]: Array of employee data
        Returns [] jika file tidak ada
    """
    global _data_cache_pickle, _last_mtime

    with _cache_lock:
        if not os.path.exists(DATA_FILE):
            _data_cache_pickle = None
            _last_mtime = 0
            return []

        try:
            current_mtime = os.path.getmtime(DATA_FILE)

            # Jika cache valid, kembalikan dari cache
            if _data_cache_pickle is not None and current_mtime <= _last_mtime:
                return pickle.loads(_data_cache_pickle)

            # Jika cache invalid atau belum ada, load dari disk
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                _data_cache_pickle = pickle.dumps(data)
                _last_mtime = current_mtime
                return data
        except json.JSONDecodeError:
            print(f"Error: {DATA_FILE} is not valid JSON")
            return []
        except Exception as e:
            print(f"Error loading data: {e}")
            return []


def save_data(data: List[Dict]) -> bool:
    """
    Save data ke JSON file dan update cache.
    
    Args:
        data: Array of employee data
    
    Returns:
        bool: True jika berhasil, False jika error
    """
    global _data_cache_pickle, _last_mtime, _profiles_cache, _profiles_cache_mtime

    try:
        with _cache_lock:
            with open(DATA_FILE, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=4, ensure_ascii=False)

            # Update cache setelah berhasil simpan ke disk
            _data_cache_pickle = pickle.dumps(data)
            _last_mtime = os.path.getmtime(DATA_FILE)
        
        # Clear processed profiles cache to ensure fresh data on next read
        # This is done outside the lock to avoid deadlock with _profiles_cache_lock
        with _profiles_cache_lock:
            _profiles_cache = None
            _profiles_cache_mtime = 0

        return True
    except Exception as e:
        print(f"Error saving data: {e}")
        return False


# ========================================
# QUERY OPERATIONS
# ========================================

def get_employee_by_id(emp_id: int) -> Optional[Dict]:
    """
    Get employee by ID.
    
    Args:
        emp_id: Employee ID
    
    Returns:
        Dict jika ditemukan, None jika tidak
    """
    data = load_data()
    for employee in data:
        if employee.get('id') == emp_id:
            return employee
    return None


def get_all_employees() -> List[Dict]:
    """
    Get all employees.
    
    Returns:
        List[Dict]: Array of all employees
    """
    return load_data()


def find_employee_by_name_site(name: str, site: str) -> Optional[Dict]:
    """
    Find employee by name and site combination.
    
    Args:
        name: Employee name
        site: Work site
    
    Returns:
        Dict jika ditemukan, None jika tidak
    """
    data = load_data()
    for employee in data:
        if (employee.get('name', '').lower() == name.lower() and 
            employee.get('site', '').lower() == site.lower()):
            return employee
    return None


# ========================================
# CRUD OPERATIONS
# ========================================

def add_employee(employee: Dict) -> Tuple[bool, str, Optional[int]]:
    """
    Add new employee to database.
    
    Args:
        employee: Employee data dict
    
    Returns:
        Tuple[bool, str, int]: (success, message, new_id)
    """
    # Validate first
    is_valid, error_msg = validate_employee_data(employee)
    if not is_valid:
        return False, error_msg, None
    
    data = load_data()
    
    # Auto-increment ID
    new_id = 1
    if data:
        new_id = max(emp.get('id', 0) for emp in data) + 1
    
    employee['id'] = new_id
    data.append(employee)
    
    if save_data(data):
        return True, "Employee added successfully", new_id
    else:
        return False, "Failed to save data", None


def update_employee_scores(emp_id: int, scores: Dict) -> Tuple[bool, str]:
    """
    Update employee scores.
    
    Args:
        emp_id: Employee ID
        scores: Dict dengan d1-d11
    
    Returns:
        Tuple[bool, str]: (success, message)
    """
    # Validate scores
    is_valid, error_msg = validate_scores(scores)
    if not is_valid:
        return False, error_msg
    
    data = load_data()
    found = False
    
    for employee in data:
        if employee.get('id') == emp_id:
            employee['scores'] = scores
            found = True
            break
    
    if not found:
        return False, f"Employee ID {emp_id} not found"
    
    if save_data(data):
        return True, "Scores updated successfully"
    else:
        return False, "Failed to save data"


def update_employee_env(emp_id: int, env: Dict) -> Tuple[bool, str]:
    """
    Update employee environment sensors.
    
    Args:
        emp_id: Employee ID
        env: Dict dengan noise, temp, pollution
    
    Returns:
        Tuple[bool, str]: (success, message)
    """
    # Validate env
    is_valid, error_msg = validate_env(env)
    if not is_valid:
        return False, error_msg
    
    data = load_data()
    found = False
    
    for employee in data:
        if employee.get('id') == emp_id:
            employee['env'] = env
            found = True
            break
    
    if not found:
        return False, f"Employee ID {emp_id} not found"
    
    if save_data(data):
        return True, "Environment data updated successfully"
    else:
        return False, "Failed to save data"


def delete_employee(emp_id: int) -> Tuple[bool, str]:
    """
    Delete employee by ID.
    
    Args:
        emp_id: Employee ID
    
    Returns:
        Tuple[bool, str]: (success, message)
    """
    data = load_data()
    initial_count = len(data)
    
    data = [emp for emp in data if emp.get('id') != emp_id]
    
    if len(data) == initial_count:
        return False, f"Employee ID {emp_id} not found"
    
    if save_data(data):
        return True, "Employee deleted successfully"
    else:
        return False, "Failed to save data"


# ========================================
# VALIDATION FUNCTIONS
# ========================================

def validate_scores(scores: Dict) -> Tuple[bool, str]:
    """
    Validate scores data.
    
    Checks:
    - d1-d11 exist
    - All values 1-5
    - All numeric
    
    Args:
        scores: Dict dengan d1-d11
    
    Returns:
        Tuple[bool, str]: (is_valid, error_message)
    """
    required_dims = [f'd{i}' for i in range(1, 12)]
    
    for dim in required_dims:
        if dim not in scores:
            return False, f"Missing dimension: {dim}"
        
        try:
            value = float(scores[dim])
            if not (1 <= value <= 5):
                return False, f"{dim} must be between 1-5, got {value}"
        except (ValueError, TypeError):
            return False, f"{dim} must be numeric, got {scores[dim]}"
    
    return True, ""


def validate_env(env: Dict) -> Tuple[bool, str]:
    """
    Validate environment sensor data.
    
    Checks:
    - noise: 0-120 dB
    - temp: -10 to 50 °C
    - pollution: 0-500 AQI
    
    Args:
        env: Dict dengan noise, temp, pollution
    
    Returns:
        Tuple[bool, str]: (is_valid, error_message)
    """
    if 'noise' not in env:
        return False, "Missing 'noise' field"
    if 'temp' not in env:
        return False, "Missing 'temp' field"
    if 'pollution' not in env:
        return False, "Missing 'pollution' field"
    
    try:
        noise = int(env['noise'])
        if not (0 <= noise <= 120):
            return False, f"Noise must be 0-120 dB, got {noise}"
    except (ValueError, TypeError):
        return False, f"Noise must be numeric, got {env['noise']}"
    
    try:
        temp = int(env['temp'])
        if not (-10 <= temp <= 50):
            return False, f"Temperature must be -10 to 50°C, got {temp}"
    except (ValueError, TypeError):
        return False, f"Temperature must be numeric, got {env['temp']}"
    
    try:
        pollution = int(env['pollution'])
        if not (0 <= pollution <= 500):
            return False, f"Pollution must be 0-500 AQI, got {pollution}"
    except (ValueError, TypeError):
        return False, f"Pollution must be numeric, got {env['pollution']}"
    
    return True, ""


def validate_employee_data(employee: Dict) -> Tuple[bool, str]:
    """
    Validate complete employee data.
    
    Args:
        employee: Full employee dict
    
    Returns:
        Tuple[bool, str]: (is_valid, error_message)
    """
    required_fields = ['name', 'role', 'site', 'coords', 'scores', 'env']
    
    for field in required_fields:
        if field not in employee:
            return False, f"Missing required field: {field}"
    
    # Validate coords
    if not isinstance(employee['coords'], list) or len(employee['coords']) != 2:
        return False, "Coords must be [lat, lng] array"
    
    # Validate scores
    is_valid, error = validate_scores(employee['scores'])
    if not is_valid:
        return False, f"Invalid scores: {error}"
    
    # Validate env
    is_valid, error = validate_env(employee['env'])
    if not is_valid:
        return False, f"Invalid env: {error}"
    
    return True, ""


# ========================================
# PROCESSED DATA (Integration with logic.py)
# ========================================

# Cache for processed employee profiles (E-R-K calculated)
# This avoids re-processing all employees on every API call
_profiles_cache = None
_profiles_cache_mtime = 0
_profiles_cache_lock = threading.Lock()

def get_all_profiles() -> List[Dict]:
    """
    Get all employees dengan processed data (E-R-K calculated).
    Menggunakan logic.process_employee_data untuk enrichment.
    
    Uses caching to avoid re-processing when data hasn't changed.
    Cache is invalidated when the data file is modified.
    
    Performance: O(1) cache hit vs O(n) processing for n employees
    
    Returns:
        List[Dict]: Processed employee data
    """
    global _profiles_cache, _profiles_cache_mtime
    
    from app.core.logic import process_employee_data
    
    with _profiles_cache_lock:
        # Check if data file exists and get its modification time
        if not os.path.exists(DATA_FILE):
            _profiles_cache = None
            _profiles_cache_mtime = 0
            return []
        
        current_mtime = os.path.getmtime(DATA_FILE)
        
        # Return cached data if still valid (file hasn't changed)
        if _profiles_cache is not None and current_mtime <= _profiles_cache_mtime:
            return _profiles_cache
        
        # Cache miss: load raw data and process all employees
        raw_data = load_data()
        processed_data = [process_employee_data(emp) for emp in raw_data]
        
        # Update cache
        _profiles_cache = processed_data
        _profiles_cache_mtime = current_mtime
        
        return processed_data