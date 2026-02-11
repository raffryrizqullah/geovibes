#!/usr/bin/env python3
"""
Seed data dummy untuk Geo-Vibes Profile
Lokasi: Kampus UII (Universitas Islam Indonesia)
"""

import json
from datetime import datetime, timedelta
import random

# Data lokasi kampus UII
LOCATIONS = {
    "Department of Electrical Engineering": {
        "coords": [-7.6863852890805875, 110.4109645074009],
        "site_code": "DEE"
    },
    "Faculty of Civil Engineering and Planning": {
        "coords": [-7.68687942818354, 110.41290200011667],
        "site_code": "FCEP"
    },
    "Department of Pharmacy": {
        "coords": [-7.6875484388986886, 110.41283220890736],
        "site_code": "PHARM"
    },
    "Faculty of Law": {
        "coords": [-7.689049008483809, 110.41294321925585],
        "site_code": "LAW"
    },
    "Department of Communication Studies": {
        "coords": [-7.686788869426722, 110.41380672256287],
        "site_code": "COMM"
    },
    "Faculty of Islamic Studies": {
        "coords": [-7.688061313972613, 110.41499612236406],
        "site_code": "FIS"
    },
    "Faculty of Mathematics & Natural Sciences": {
        "coords": [-7.68775966310387, 110.41289437474192],
        "site_code": "FMNS"
    },
    "CILACS": {
        "coords": [-7.687308258451476, 110.41807890193067],
        "site_code": "CILACS"
    },
    "Campus UII Main Library": {
        "coords": [-7.688314396418259, 110.41534608491534],
        "site_code": "LIB"
    }
}

# Posisi/jabatan yang tersedia
POSITIONS = ["Security", "Cleaning Service", "Customer Service", "Lecturer", "Student Staff"]

# Data dummy karyawan dengan variasi grade A/B/C/D
EMPLOYEES_DATA = [
    # Grade A (Optimal) - High E, R, K, S
    {
        "name": "Ahmad Fauzi",
        "role": "Security",
        "site": "Department of Electrical Engineering",
        "pattern": "A",
        "scores": {"d1": 4.5, "d2": 4.5, "d3": 4.5, "d4": 4.5, "d5": 4.5, "d6": 4.5, "d7": 4.5, "d8": 4.5, "d9": 4.5, "d10": 4.5, "d11": 4.5},
        "env": {"noise": 42, "temp": 24, "pollution": 35}
    },
    {
        "name": "Siti Rahmah",
        "role": "Customer Service",
        "site": "Faculty of Civil Engineering and Planning",
        "pattern": "A",
        "scores": {"d1": 4.0, "d2": 4.5, "d3": 4.0, "d4": 4.5, "d5": 4.0, "d6": 4.5, "d7": 4.0, "d8": 4.5, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 38, "temp": 23, "pollution": 30}
    },
    {
        "name": "Budi Santoso",
        "role": "Lecturer",
        "site": "Department of Pharmacy",
        "pattern": "A",
        "scores": {"d1": 4.5, "d2": 4.0, "d3": 4.5, "d4": 4.0, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.0, "d9": 4.5, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 40, "temp": 22, "pollution": 28}
    },
    
    # Grade B (Stable) - 3 pillars high, 1 low (typically E low)
    {
        "name": "Dewi Lestari",
        "role": "Cleaning Service",
        "site": "Faculty of Law",
        "pattern": "B",
        "scores": {"d1": 2.5, "d2": 2.0, "d3": 2.5, "d4": 2.0, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.5, "d9": 4.0, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 45, "temp": 25, "pollution": 32}
    },
    {
        "name": "Eko Prasetyo",
        "role": "Student Staff",
        "site": "Department of Communication Studies",
        "pattern": "B",
        "scores": {"d1": 2.0, "d2": 2.5, "d3": 2.5, "d4": 2.0, "d5": 4.0, "d6": 4.5, "d7": 4.0, "d8": 4.5, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 48, "temp": 24, "pollution": 38}
    },
    {
        "name": "Fitriani",
        "role": "Security",
        "site": "Faculty of Islamic Studies",
        "pattern": "B",
        "scores": {"d1": 2.5, "d2": 2.0, "d3": 2.0, "d4": 2.5, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.0, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 44, "temp": 23, "pollution": 36}
    },
    
    # Grade C (Warning) - Mixed (2 high, 2 low)
    {
        "name": "Gunawan",
        "role": "Cleaning Service",
        "site": "Faculty of Mathematics & Natural Sciences",
        "pattern": "C",
        "scores": {"d1": 4.5, "d2": 4.0, "d3": 4.5, "d4": 4.0, "d5": 2.0, "d6": 2.5, "d7": 2.0, "d8": 2.5, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 52, "temp": 27, "pollution": 45}
    },
    {
        "name": "Heni Susanti",
        "role": "Lecturer",
        "site": "CILACS",
        "pattern": "C",
        "scores": {"d1": 4.0, "d2": 4.5, "d3": 4.0, "d4": 2.5, "d5": 2.0, "d6": 2.5, "d7": 2.0, "d8": 2.5, "d9": 4.0, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 55, "temp": 26, "pollution": 48}
    },
    {
        "name": "Irfan Maulana",
        "role": "Student Staff",
        "site": "Campus UII Main Library",
        "pattern": "C",
        "scores": {"d1": 4.5, "d2": 2.5, "d3": 4.0, "d4": 4.5, "d5": 2.5, "d6": 2.0, "d7": 2.5, "d8": 2.0, "d9": 4.5, "d10": 4.0, "d11": 2.5},
        "env": {"noise": 50, "temp": 28, "pollution": 42}
    },
    
    # Grade D (Critical) - Low on most/all pillars
    {
        "name": "Joko Widodo",
        "role": "Security",
        "site": "Department of Electrical Engineering",
        "pattern": "D",
        "scores": {"d1": 2.0, "d2": 2.5, "d3": 2.0, "d4": 2.5, "d5": 2.0, "d6": 2.5, "d7": 2.0, "d8": 2.5, "d9": 2.0, "d10": 2.5, "d11": 2.0},
        "env": {"noise": 88, "temp": 32, "pollution": 110}
    },
    {
        "name": "Kartika Sari",
        "role": "Cleaning Service",
        "site": "Faculty of Law",
        "pattern": "D",
        "scores": {"d1": 1.5, "d2": 2.0, "d3": 1.5, "d4": 2.0, "d5": 2.5, "d6": 2.0, "d7": 2.5, "d8": 2.0, "d9": 1.5, "d10": 2.0, "d11": 1.5},
        "env": {"noise": 92, "temp": 35, "pollution": 125}
    },
    {
        "name": "Lukman Hakim",
        "role": "Lecturer",
        "site": "CILACS",
        "pattern": "D",
        "scores": {"d1": 2.0, "d2": 1.5, "d3": 2.0, "d4": 1.5, "d5": 2.0, "d6": 2.5, "d7": 2.0, "d8": 2.5, "d9": 2.0, "d10": 1.5, "d11": 2.0},
        "env": {"noise": 85, "temp": 31, "pollution": 95}
    },
    
    # Tambahan variasi
    {
        "name": "Maya Indah",
        "role": "Customer Service",
        "site": "Department of Pharmacy",
        "pattern": "A",
        "scores": {"d1": 4.5, "d2": 4.5, "d3": 4.0, "d4": 4.5, "d5": 4.0, "d6": 4.5, "d7": 4.5, "d8": 4.0, "d9": 4.5, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 41, "temp": 23, "pollution": 33}
    },
    {
        "name": "Nanda Kusuma",
        "role": "Student Staff",
        "site": "Faculty of Civil Engineering and Planning",
        "pattern": "B",
        "scores": {"d1": 2.5, "d2": 2.0, "d3": 2.5, "d4": 2.0, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.5, "d9": 4.0, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 46, "temp": 24, "pollution": 37}
    },
    {
        "name": "Oscar Putra",
        "role": "Security",
        "site": "Faculty of Mathematics & Natural Sciences",
        "pattern": "C",
        "scores": {"d1": 4.0, "d2": 4.5, "d3": 4.0, "d4": 2.5, "d5": 2.0, "d6": 2.5, "d7": 2.0, "d8": 2.5, "d9": 4.0, "d10": 2.5, "d11": 4.0},
        "env": {"noise": 53, "temp": 27, "pollution": 46}
    },
    {
        "name": "Putri Amelia",
        "role": "Cleaning Service",
        "site": "Faculty of Islamic Studies",
        "pattern": "D",
        "scores": {"d1": 2.0, "d2": 1.5, "d3": 2.0, "d4": 2.5, "d5": 2.0, "d6": 1.5, "d7": 2.0, "d8": 2.5, "d9": 2.0, "d10": 2.5, "d11": 2.0},
        "env": {"noise": 87, "temp": 33, "pollution": 115}
    },
    {
        "name": "Qori Andini",
        "role": "Lecturer",
        "site": "Campus UII Main Library",
        "pattern": "A",
        "scores": {"d1": 4.5, "d2": 4.0, "d3": 4.5, "d4": 4.0, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.0, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 39, "temp": 22, "pollution": 29}
    },
    {
        "name": "Rudi Hartono",
        "role": "Student Staff",
        "site": "Department of Communication Studies",
        "pattern": "B",
        "scores": {"d1": 2.0, "d2": 2.5, "d3": 2.0, "d4": 2.5, "d5": 4.5, "d6": 4.0, "d7": 4.5, "d8": 4.0, "d9": 4.5, "d10": 4.0, "d11": 4.5},
        "env": {"noise": 47, "temp": 25, "pollution": 34}
    },
    {
        "name": "Sari Dewi",
        "role": "Customer Service",
        "site": "Department of Electrical Engineering",
        "pattern": "C",
        "scores": {"d1": 4.0, "d2": 4.0, "d3": 2.5, "d4": 4.0, "d5": 2.5, "d6": 2.0, "d7": 2.5, "d8": 2.0, "d9": 4.0, "d10": 4.5, "d11": 4.0},
        "env": {"noise": 56, "temp": 28, "pollution": 50}
    }
]


def generate_seed_data():
    """Generate seed data JSON for data.json"""
    employees = []
    
    for i, emp_data in enumerate(EMPLOYEES_DATA, 1):
        location = LOCATIONS[emp_data["site"]]
        
        # Add small random offset to coords for visual separation
        lat_offset = random.uniform(-0.0005, 0.0005)
        lng_offset = random.uniform(-0.0005, 0.0005)
        coords = [
            location["coords"][0] + lat_offset,
            location["coords"][1] + lng_offset
        ]
        
        employee = {
            "id": i,
            "name": emp_data["name"],
            "role": emp_data["role"],
            "site": emp_data["site"],
            "coords": coords,
            "scores": emp_data["scores"],
            "env": emp_data["env"],
            "submitted_at": (datetime.now() - timedelta(days=random.randint(1, 30))).isoformat(),
            "sensor_at_submission": {
                "timestamp": "10:30:00",
                "noise": emp_data["env"]["noise"],
                "temp": emp_data["env"]["temp"],
                "aqi": emp_data["env"]["pollution"],
                "grade": get_sensor_grade(emp_data["env"]),
                "label": get_sensor_label(emp_data["env"])
            }
        }
        employees.append(employee)
    
    return employees


def get_sensor_grade(env):
    """Determine sensor grade based on env values"""
    # Simplified grading
    temp = env["temp"]
    noise = env["noise"]
    aqi = env["pollution"]
    
    # Count D grades
    d_count = 0
    if temp >= 30 or temp < 18:
        d_count += 1
    if noise >= 85:
        d_count += 1
    if aqi >= 100:
        d_count += 1
    
    if d_count >= 2:
        return "D"
    elif d_count == 1:
        return "C"
    elif temp >= 26 or noise >= 75 or aqi >= 76:
        return "C"
    elif temp >= 23 or noise >= 60 or aqi >= 51:
        return "B"
    else:
        return "A"


def get_sensor_label(env):
    """Get label for sensor grade"""
    grade = get_sensor_grade(env)
    labels = {"A": "Ideal", "B": "Aman", "C": "Waspada", "D": "Bahaya"}
    return labels.get(grade, "Unknown")


def main():
    """Generate and save seed data"""
    data = generate_seed_data()
    
    # Save to file
    with open('seed_data_output.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=4, ensure_ascii=False)
    
    print(f"Generated {len(data)} employee records")
    print(f"\nBreakdown by pattern:")
    
    # Count by pattern
    for pattern in ["A", "B", "C", "D"]:
        pattern_data = [e for e in EMPLOYEES_DATA if e["pattern"] == pattern]
        print(f"  Pattern {pattern}: {len(pattern_data)} employees")
    
    print(f"\nBreakdown by location:")
    for site in LOCATIONS.keys():
        site_count = len([e for e in EMPLOYEES_DATA if e["site"] == site])
        print(f"  {site}: {site_count} employees")
    
    print(f"\nData saved to: seed_data_output.json")


if __name__ == "__main__":
    main()
