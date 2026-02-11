# ========================================
# ENVIRONMENTAL SENSOR GRADE THRESHOLDS
# ========================================
# Based on: A=Ideal, B=Safe, C=Warning, D=Danger

# Temperature (°C) - Using < and >= to avoid gaps
TEMP_GRADE_A_MIN = 18       # >= 18
TEMP_GRADE_A_MAX = 23       # < 23 (covers 18-22.99)
TEMP_GRADE_B_MIN = 23       # >= 23
TEMP_GRADE_B_MAX = 26       # < 26 (covers 23-25.99)
TEMP_GRADE_C_MIN = 26       # >= 26
TEMP_GRADE_C_MAX = 30       # < 30 (covers 26-29.99)
TEMP_GRADE_D_MIN = 30       # >= 30 OR < 18

# Noise (dBA) - Using < and >= to avoid gaps
NOISE_GRADE_A_MAX = 60      # < 60
NOISE_GRADE_B_MIN = 60      # >= 60
NOISE_GRADE_B_MAX = 75      # < 75 (covers 60-74.99)
NOISE_GRADE_C_MIN = 75      # >= 75
NOISE_GRADE_C_MAX = 85      # < 85 (covers 75-84.99)
NOISE_GRADE_D_MIN = 85      # >= 85

# Air Quality Index (AQI) - Using < and >= to avoid gaps
AQI_GRADE_A_MAX = 51        # < 51 (covers 0-50.99)
AQI_GRADE_B_MIN = 51        # >= 51
AQI_GRADE_B_MAX = 76        # < 76 (covers 51-75.99)
AQI_GRADE_C_MIN = 76        # >= 76
AQI_GRADE_C_MAX = 100       # < 100 (covers 76-99.99)
AQI_GRADE_D_MIN = 100       # >= 100

# Legacy thresholds (for backward compatibility)
NOISE_THRESHOLD_DB = 85
TEMP_THRESHOLD_CELSIUS = 30
POLLUTION_THRESHOLD_AQI = 100

# ========================================
# PSYCHOLOGICAL PILLAR THRESHOLDS
# ========================================
PILLAR_E_THRESHOLD = 2.5
PILLAR_R_THRESHOLD = 3.0
PILLAR_K_THRESHOLD = 2.5
PILLAR_R_URGENT_THRESHOLD = 2.0

# Overall Well-being Score Thresholds
WELLBEING_EXCELLENT_THRESHOLD = 4.0
WELLBEING_GOOD_THRESHOLD = 3.5
WELLBEING_FAIR_THRESHOLD = 2.5

# ========================================
# GRADE LABELS
# ========================================
GRADE_LABELS = {
    'A': 'Ideal',
    'B': 'Aman',
    'C': 'Waspada',
    'D': 'Bahaya'
}

# Grade Colors aligned with Orange-Yellow Palette
# A=Optimal (Green), B=Stable (Blue), C=Warning (Orange), D=Critical (Red)
GRADE_COLORS = {
    'A': '#2ECC71',   # Optimal - Green (unchanged)
    'B': '#3498DB',   # Stable - Blue (unchanged)
    'C': '#ff9500',   # Warning - Deep Saffron (from palette)
    'D': '#E74C3C'    # Critical - Red (unchanged)
}

# Sensor Grade to Score Mapping (1-5 scale for ERKS calculation)
# A=5 (Ideal), B=4 (Safe), C=3/2 (Warning), D=1 (Danger)
SENSOR_GRADE_SCORES = {
    'A': 5.0,
    'B': 4.0,
    'C': 2.5,  # Middle between 2 and 3 for Waspada
    'D': 1.0
}
