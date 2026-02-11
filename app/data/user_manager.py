import json

def load_users():
    """Load users from JSON file"""
    try:
        with open('data/users.json', 'r') as f:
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
