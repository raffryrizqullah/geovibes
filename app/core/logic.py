from .constants import (
    # Environmental Grade Thresholds
    TEMP_GRADE_A_MIN, TEMP_GRADE_A_MAX,
    TEMP_GRADE_B_MIN, TEMP_GRADE_B_MAX,
    TEMP_GRADE_C_MIN, TEMP_GRADE_C_MAX,
    TEMP_GRADE_D_MIN,
    NOISE_GRADE_A_MAX, NOISE_GRADE_B_MIN, NOISE_GRADE_B_MAX,
    NOISE_GRADE_C_MIN, NOISE_GRADE_C_MAX, NOISE_GRADE_D_MIN,
    AQI_GRADE_A_MAX, AQI_GRADE_B_MIN, AQI_GRADE_B_MAX,
    AQI_GRADE_C_MIN, AQI_GRADE_C_MAX, AQI_GRADE_D_MIN,
    GRADE_LABELS, GRADE_COLORS,
    SENSOR_GRADE_SCORES,
    # Legacy thresholds
    NOISE_THRESHOLD_DB,
    TEMP_THRESHOLD_CELSIUS,
    POLLUTION_THRESHOLD_AQI,
    # Psychological thresholds
    PILLAR_E_THRESHOLD,
    PILLAR_R_THRESHOLD,
    PILLAR_K_THRESHOLD,
    PILLAR_R_URGENT_THRESHOLD,
    # Wellbeing thresholds
    WELLBEING_EXCELLENT_THRESHOLD,
    WELLBEING_GOOD_THRESHOLD,
    WELLBEING_FAIR_THRESHOLD
)

# ========================================
# HELPER FUNCTIONS
# ========================================

def calculate_dimension_score(item1: int, item2: int) -> float:
    """
    Hitung skor 1 dimensi dari 2 item.
    
    Args:
        item1: Skor item pertama (1-5)
        item2: Skor item kedua (1-5)
    
    Returns:
        float: Rata-rata kedua item
    """
    if not (1 <= item1 <= 5 and 1 <= item2 <= 5):
        raise ValueError(f"Item scores must be between 1-5, got {item1}, {item2}")
    
    return (item1 + item2) / 2


def reverse_score(score: int) -> int:
    """
    Reverse scoring untuk dimensi negatif (D6).
    
    Args:
        score: Skor original (1-5)
    
    Returns:
        int: Skor reversed (6 - score)
    
    Example:
        5 → 1, 4 → 2, 3 → 3, 2 → 4, 1 → 5
    """
    if not (1 <= score <= 5):
        raise ValueError(f"Score must be between 1-5, got {score}")
    
    return 6 - score


# ========================================
# PILAR CALCULATIONS
# ========================================

def calculate_pilar_e(d1: float, d2: float, d3: float, d4: float) -> float:
    """
    Hitung Pilar E (Energi/Work Commitment).
    
    Formula: E = (D1 + D2 + D3 + D4) / 4
    
    Args:
        d1: Subjective Importance of Work
        d2: Work-related Ambition
        d3: Willingness to Work until Exhausted
        d4: Striving for Perfection
    
    Returns:
        float: Pilar E value (1-5), rounded to 2 decimals
    """
    pilar_e = (d1 + d2 + d3 + d4) / 4
    return round(pilar_e, 2)


def calculate_pilar_r(d5: float, d6_raw: float, d7: float, d8: float) -> float:
    """
    Hitung Pilar R (Resilience/Health).
    
    Formula: R = (D5 + (6-D6) + D7 + D8) / 4
    Note: D6 di-reverse karena dimensi negatif
    
    Args:
        d5: Distancing Ability
        d6_raw: Tendency to Resignation (akan di-reverse)
        d7: Proactive Problem-solving
        d8: Inner Calm and Balance
    
    Returns:
        float: Pilar R value (1-5), rounded to 2 decimals
    """
    d6_reversed = reverse_score(int(d6_raw))
    pilar_r = (d5 + d6_reversed + d7 + d8) / 4
    return round(pilar_r, 2)


def calculate_pilar_k(d9: float, d10: float, d11: float) -> float:
    """
    Hitung Pilar K (Kepuasan/Satisfaction).
    
    Formula: K = (D9 + D10 + D11) / 3
    
    Args:
        d9: Experience of Success at Work
        d10: Satisfaction with Life
        d11: Experience of Social Support
    
    Returns:
        float: Pilar K value (1-5), rounded to 2 decimals
    """
    pilar_k = (d9 + d10 + d11) / 3
    return round(pilar_k, 2)


def calculate_pilar_s(sensor_grade: str) -> float:
    """
    Hitung Pilar S (Sensor/Environment).
    
    Mapping Grade to Score:
    A (Ideal) = 5.0
    B (Aman) = 4.0
    C (Waspada) = 2.5
    D (Bahaya) = 1.0
    
    Args:
        sensor_grade: Grade from sensor ('A', 'B', 'C', 'D')
    
    Returns:
        float: Pilar S value (1-5)
    """
    return SENSOR_GRADE_SCORES.get(sensor_grade, 2.5)


def calculate_ovr(e: float, r: float, k: float, s: float) -> float:
    """
    Hitung OVR (Overall Rating) dari 4 pilar: E, R, K, S.
    
    Formula: OVR = (E + R + K + S) / 4
    
    Args:
        e: Pilar Energi (1-5)
        r: Pilar Resiliensi (1-5)
        k: Pilar Kepuasan (1-5)
        s: Pilar Sensor (1-5)
    
    Returns:
        float: OVR value (1-5), rounded to 2 decimals
    """
    ovr = (e + r + k + s) / 4
    return round(ovr, 2)


# ========================================
# PATTERN DETERMINATION
# ========================================

def determine_pattern(pilar_e: float, pilar_r: float, pilar_k: float, pilar_s: float) -> dict:
    """
    Tentukan pola ABCD berdasarkan 4 pilar ERKS (E, R, K, S).
    
    Threshold: Skor > 3 = Tinggi, Skor <= 3 = Rendah
    
    Patterns ERKS:
    - A: E-Tinggi, R-Tinggi, K-Tinggi, S-Tinggi → Optimal (Hijau)
    - B: Minimal 3 pilar Tinggi (termasuk R) → Stable (Biru)
    - C: Campuran (1-2 pilar Tinggi) → Warning (Kuning)
    - D: 0-1 pilar Tinggi → Critical (Merah)
    
    Args:
        pilar_e: Pilar Energi (1-5)
        pilar_r: Pilar Resilience (1-5)
        pilar_k: Pilar Kepuasan (1-5)
        pilar_s: Pilar Sensor (1-5)
    
    Returns:
        dict: {
            'type': 'A'|'B'|'C'|'D',
            'label': 'Optimal'|'Stable'|'Warning'|'Critical',
            'color': hex color
        }
    """
    THRESHOLD = 3.0
    
    high_e = pilar_e > THRESHOLD
    high_r = pilar_r > THRESHOLD
    high_k = pilar_k > THRESHOLD
    high_s = pilar_s > THRESHOLD
    
    # Count high pillars
    high_count = sum([high_e, high_r, high_k, high_s])
    
    # Pattern Colors aligned with Orange-Yellow Palette
    # A=Optimal (Green), B=Stable (Blue), C=Warning (Deep Saffron), D=Critical (Red)
    
    # Pattern A: All 4 pillars high
    if high_count == 4:
        return {
            'type': 'A',
            'label': 'Optimal',
            'color': '#2ECC71'
        }
    # Pattern B: 3 pillars high (must include R - Resilience is critical)
    elif high_count == 3 and high_r:
        return {
            'type': 'B',
            'label': 'Stable',
            'color': '#3498DB'
        }
    # Pattern C: 2 pillars high (mixed)
    elif high_count == 2:
        return {
            'type': 'C',
            'label': 'Warning',
            'color': '#ff9500'  # Deep Saffron from palette
        }
    # Pattern D: 0-1 pillar high (mostly low)
    else:
        return {
            'type': 'D',
            'label': 'Critical',
            'color': '#E74C3C'
        }


# ========================================
# RISK ASSESSMENT
# ========================================

def check_hard_floor(pilar_e: float, pilar_r: float, pilar_k: float) -> list:
    """
    Check hard floor thresholds untuk psychological alerts.
    
    Rules:
    - R ≤ PILLAR_R_URGENT_THRESHOLD → URGENT
    - R ≤ PILLAR_R_THRESHOLD → WARNING
    - E ≤ PILLAR_E_THRESHOLD → WARNING
    - K ≤ PILLAR_K_THRESHOLD → WARNING
    
    Args:
        pilar_e: Pilar Energi
        pilar_r: Pilar Resilience
        pilar_k: Pilar Kepuasan
    
    Returns:
        list: Array of alerts
    """
    alerts = []
    
    # Critical threshold for R
    if pilar_r <= PILLAR_R_URGENT_THRESHOLD:
        alerts.append({
            'type': 'urgent',
            'pilar': 'R',
            'value': pilar_r,
            'message': f'CRITICAL: Low Resilience (R={pilar_r}) - Burnout Risk'
        })
    elif pilar_r <= PILLAR_R_THRESHOLD:
        alerts.append({
            'type': 'warning',
            'pilar': 'R',
            'value': pilar_r,
            'message': f'WARNING: Below threshold Resilience (R={pilar_r})'
        })
    
    # Warning threshold for E
    if pilar_e <= PILLAR_E_THRESHOLD:
        alerts.append({
            'type': 'warning',
            'pilar': 'E',
            'value': pilar_e,
            'message': f'WARNING: Low Energy/Commitment (E={pilar_e})'
        })
    
    # Warning threshold for K
    if pilar_k <= PILLAR_K_THRESHOLD:
        alerts.append({
            'type': 'warning',
            'pilar': 'K',
            'value': pilar_k,
            'message': f'WARNING: Low Satisfaction (K={pilar_k})'
        })
    
    return alerts


def assess_environmental_risk(env_data: dict) -> list:
    """
    Assess risiko lingkungan dari sensor data.
    
    Thresholds:
    - Noise > NOISE_THRESHOLD_DB dB → Warning
    - Temperature > TEMP_THRESHOLD_CELSIUS°C → Warning
    - Pollution > POLLUTION_THRESHOLD_AQI AQI → Warning
    
    Args:
        env_data: Dict with 'noise', 'temp', 'pollution'
    
    Returns:
        list: Array of environmental alerts
    """
    alerts = []
    
    if env_data.get('noise', 0) > NOISE_THRESHOLD_DB:
        alerts.append({
            'type': 'environmental',
            'category': 'noise',
            'value': env_data['noise'],
            'message': f"High Noise Level ({env_data['noise']} dB)"
        })
    
    if env_data.get('temp', 0) > TEMP_THRESHOLD_CELSIUS:
        alerts.append({
            'type': 'environmental',
            'category': 'temperature',
            'value': env_data['temp'],
            'message': f"Heat Stress Risk ({env_data['temp']}°C)"
        })
    
    if env_data.get('pollution', 0) > POLLUTION_THRESHOLD_AQI:
        alerts.append({
            'type': 'environmental',
            'category': 'pollution',
            'value': env_data['pollution'],
            'message': f"Poor Air Quality (AQI {env_data['pollution']})"
        })
    
    return alerts


# ========================================
# ENVIRONMENTAL GRADE CALCULATIONS
# ========================================

def calculate_sensor_grade(temp: float, noise: float, aqi: float) -> dict:
    """
    Calculate environmental grade based on sensor readings.
    
    Grade System:
    A (Ideal): Temp 18-22°C, Noise <60 dBA, AQI 0-50
    B (Safe): Temp 23-25°C, Noise 60-74 dBA, AQI 51-75
    C (Warning): Temp 26-29°C, Noise 75-84 dBA, AQI 76-99
    D (Danger): Temp ≥30°C, Noise ≥85 dBA, AQI ≥100
    
    The overall grade is the WORST grade among all three sensors.
    
    Args:
        temp: Temperature in °C
        noise: Noise level in dBA
        aqi: Air Quality Index
        
    Returns:
        dict: {
            'grade': 'A'|'B'|'C'|'D',
            'label': str,
            'color': str,
            'scores': {
                'temp': {'value': float, 'grade': str},
                'noise': {'value': float, 'grade': str},
                'aqi': {'value': float, 'grade': str}
            }
        }
    """
    # Calculate individual sensor grades
    temp_grade = _get_temp_grade(temp)
    noise_grade = _get_noise_grade(noise)
    aqi_grade = _get_aqi_grade(aqi)
    
    # Overall grade is the WORST (highest letter) among all sensors
    grades = [temp_grade, noise_grade, aqi_grade]
    overall_grade = max(grades)  # D > C > B > A
    
    return {
        'grade': overall_grade,
        'label': GRADE_LABELS.get(overall_grade, 'Unknown'),
        'color': GRADE_COLORS.get(overall_grade, '#999999'),
        'scores': {
            'temp': {'value': round(temp, 1), 'grade': temp_grade},
            'noise': {'value': round(noise, 1), 'grade': noise_grade},
            'aqi': {'value': round(aqi), 'grade': aqi_grade}
        }
    }


def _get_temp_grade(temp: float) -> str:
    """Get grade for temperature. Using < and >= to avoid gaps.
    
    A: >=18 AND <23 (18-22.99)
    B: >=23 AND <26 (23-25.99)
    C: >=26 AND <30 (26-29.99)
    D: <18 OR >=30
    """
    if temp >= TEMP_GRADE_A_MIN and temp < TEMP_GRADE_A_MAX:
        return 'A'
    elif temp >= TEMP_GRADE_B_MIN and temp < TEMP_GRADE_B_MAX:
        return 'B'
    elif temp >= TEMP_GRADE_C_MIN and temp < TEMP_GRADE_C_MAX:
        return 'C'
    else:
        return 'D'  # temp < 18 or temp >= 30


def _get_noise_grade(noise: float) -> str:
    """Get grade for noise level. Using < and >= to avoid gaps.
    
    A: <60
    B: >=60 AND <75 (60-74.99)
    C: >=75 AND <85 (75-84.99)
    D: >=85
    """
    if noise < NOISE_GRADE_A_MAX:
        return 'A'
    elif noise >= NOISE_GRADE_B_MIN and noise < NOISE_GRADE_B_MAX:
        return 'B'
    elif noise >= NOISE_GRADE_C_MIN and noise < NOISE_GRADE_C_MAX:
        return 'C'
    else:
        return 'D'  # noise >= 85


def _get_aqi_grade(aqi: float) -> str:
    """Get grade for AQI. Using < and >= to avoid gaps.
    
    A: <51 (0-50.99)
    B: >=51 AND <76 (51-75.99)
    C: >=76 AND <100 (76-99.99)
    D: >=100
    """
    if aqi < AQI_GRADE_A_MAX:
        return 'A'
    elif aqi >= AQI_GRADE_B_MIN and aqi < AQI_GRADE_B_MAX:
        return 'B'
    elif aqi >= AQI_GRADE_C_MIN and aqi < AQI_GRADE_C_MAX:
        return 'C'
    else:
        return 'D'  # aqi >= 100


def calculate_overall_wellbeing(e: float, r: float, k: float) -> dict:
    """
    Calculate overall well-being score dari E-R-K pillars.
    
    Args:
        e: Pilar Energi (1-5)
        r: Pilar Resilience (1-5)
        k: Pilar Kepuasan (1-5)
    
    Returns:
        dict: {'score': float, 'percentage': int, 'label': str, 'color': str}
    """
    # Average dari 3 pilar
    avg_score = (e + r + k) / 3
    percentage = int((avg_score / 5) * 100)
    
    # Determine label dan color
    if avg_score >= WELLBEING_EXCELLENT_THRESHOLD:
        label = 'EXCELLENT'
        color = '#2ECC71'
    elif avg_score >= WELLBEING_GOOD_THRESHOLD:
        label = 'GOOD'
        color = '#3498DB'
    elif avg_score >= WELLBEING_FAIR_THRESHOLD:
        label = 'FAIR'
        color = '#F1C40F'
    else:
        label = 'POOR'
        color = '#E74C3C'
    
    return {
        'score': round(avg_score, 2),
        'percentage': percentage,
        'label': label,
        'color': color
    }


def calculate_overall_wellbeing_from_ovr(ovr: float) -> dict:
    """
    Calculate overall well-being score dari OVR (4 pillars: E-R-K-S).
    
    Args:
        ovr: Overall Rating (1-5)
    
    Returns:
        dict: {'score': float, 'percentage': int, 'label': str, 'color': str}
    """
    percentage = int((ovr / 5) * 100)
    
    # Determine label dan color - aligned with Orange-Yellow Palette
    if ovr >= WELLBEING_EXCELLENT_THRESHOLD:
        label = 'EXCELLENT'
        color = '#2ECC71'
    elif ovr >= WELLBEING_GOOD_THRESHOLD:
        label = 'GOOD'
        color = '#3498DB'
    elif ovr >= WELLBEING_FAIR_THRESHOLD:
        label = 'FAIR'
        color = '#ff9500'  # Deep Saffron from palette
    else:
        label = 'POOR'
        color = '#E74C3C'
    
    return {
        'score': round(ovr, 2),
        'percentage': percentage,
        'label': label,
        'color': color
    }


# ========================================
# MAIN PROCESSOR
# ========================================

def process_employee_data(employee: dict) -> dict:
    """
    Main processor untuk mengolah data employee mentah.
    
    Steps:
    1. Calculate D1-D11 dari scores
    2. Calculate Pilar E, R, K
    3. Determine pattern ABCD
    4. Check hard floor thresholds
    5. Assess environmental risks
    6. Return enriched data
    
    Args:
        employee: Raw employee data with 'scores' and 'env'
    
    Returns:
        dict: Enriched employee data with calculations
    """
    scores = employee.get('scores', {})
    env = employee.get('env', {})
    
    # Calculate dimensions (already averaged in data)
    dimensions = {
        'd1': scores.get('d1', 3),
        'd2': scores.get('d2', 3),
        'd3': scores.get('d3', 3),
        'd4': scores.get('d4', 3),
        'd5': scores.get('d5', 3),
        'd6': scores.get('d6', 3),
        'd7': scores.get('d7', 3),
        'd8': scores.get('d8', 3),
        'd9': scores.get('d9', 3),
        'd10': scores.get('d10', 3),
        'd11': scores.get('d11', 3),
    }
    
    # Calculate Pillars (E-R-K)
    pilar_e = calculate_pilar_e(
        dimensions['d1'],
        dimensions['d2'],
        dimensions['d3'],
        dimensions['d4']
    )
    
    pilar_r = calculate_pilar_r(
        dimensions['d5'],
        dimensions['d6'],
        dimensions['d7'],
        dimensions['d8']
    )
    
    pilar_k = calculate_pilar_k(
        dimensions['d9'],
        dimensions['d10'],
        dimensions['d11']
    )
    
    # Calculate Environmental Sensor Grade
    sensor_grade_data = calculate_sensor_grade(
        env.get('temp', 25),
        env.get('noise', 50),
        env.get('pollution', 30)
    )
    
    # Calculate Pilar S (Sensor) - 1-5 scale
    pilar_s = calculate_pilar_s(sensor_grade_data['grade'])
    
    # Determine Pattern ERKS (4 pillars)
    pattern = determine_pattern(pilar_e, pilar_r, pilar_k, pilar_s)
    
    # Calculate Overall Well-being
    wellbeing = calculate_overall_wellbeing(pilar_e, pilar_r, pilar_k)
    
    # Check Risks
    psych_alerts = check_hard_floor(pilar_e, pilar_r, pilar_k)
    env_alerts = assess_environmental_risk(env)
    all_alerts = psych_alerts + env_alerts
    
    # Calculate OVR (Overall Rating) from 4 pillars: E, R, K, S
    ovr = calculate_ovr(pilar_e, pilar_r, pilar_k, pilar_s)
    
    # Calculate Overall Well-being dengan OVR
    wellbeing = calculate_overall_wellbeing_from_ovr(ovr)
    
    # Build enriched result
    return {
        'id': employee.get('id'),
        'name': employee.get('name'),
        'role': employee.get('role'),
        'site': employee.get('site'),
        'coords': employee.get('coords', [0, 0]),
        'dimensions': dimensions,
        'pillars': {
            'E': pilar_e,
            'R': pilar_r,
            'K': pilar_k,
            'S': pilar_s
        },
        'ovr': ovr,
        'pattern': pattern,
        'wellbeing': wellbeing,
        'alerts': all_alerts,
        'has_risk': len(all_alerts) > 0,
        'env': env,
        'sensor_grade': sensor_grade_data,
        'submitted_at': employee.get('submitted_at')  # Timestamp saat submit
    }