from constants import (
    NOISE_THRESHOLD_DB,
    TEMP_THRESHOLD_CELSIUS,
    POLLUTION_THRESHOLD_AQI,
    PILLAR_E_THRESHOLD,
    PILLAR_R_THRESHOLD,
    PILLAR_K_THRESHOLD,
    PILLAR_R_URGENT_THRESHOLD,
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


# ========================================
# PATTERN DETERMINATION
# ========================================

def determine_pattern(pilar_e: float, pilar_r: float, pilar_k: float) -> dict:
    """
    Tentukan pola ABCD berdasarkan Hard Floor thresholds.
    
    Thresholds:
    - E > PILLAR_E_THRESHOLD
    - R > PILLAR_R_THRESHOLD
    - K > PILLAR_K_THRESHOLD
    
    Patterns:
    - A: E Tinggi, R Tinggi, K Tinggi → Optimal (Hijau)
    - B: E Rendah, R Tinggi, K Tinggi → Stable (Biru)
    - C: E Tinggi, R Rendah, K Rendah → Warning (Kuning)
    - D: Lainnya → Critical (Merah)
    
    Args:
        pilar_e: Pilar Energi value
        pilar_r: Pilar Resilience value
        pilar_k: Pilar Kepuasan value
    
    Returns:
        dict: {
            'type': 'A'|'B'|'C'|'D',
            'label': 'Optimal'|'Stable'|'Warning'|'Critical',
            'color': hex color
        }
    """
    high_e = pilar_e > PILLAR_E_THRESHOLD
    high_r = pilar_r > PILLAR_R_THRESHOLD
    high_k = pilar_k > PILLAR_K_THRESHOLD
    
    if high_e and high_r and high_k:
        return {
            'type': 'A',
            'label': 'Optimal',
            'color': '#2ECC71'
        }
    elif (not high_e) and high_r and high_k:
        return {
            'type': 'B',
            'label': 'Stable',
            'color': '#3498DB'
        }
    elif high_e and (not high_r) and (not high_k):
        return {
            'type': 'C',
            'label': 'Warning',
            'color': '#F1C40F'
        }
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
    
    # Calculate Pillars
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
    
    # Determine Pattern
    pattern = determine_pattern(pilar_e, pilar_r, pilar_k)
    
    # Calculate Overall Well-being
    wellbeing = calculate_overall_wellbeing(pilar_e, pilar_r, pilar_k)
    
    # Check Risks
    psych_alerts = check_hard_floor(pilar_e, pilar_r, pilar_k)
    env_alerts = assess_environmental_risk(env)
    all_alerts = psych_alerts + env_alerts
    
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
            'K': pilar_k
        },
        'pattern': pattern,
        'wellbeing': wellbeing,
        'alerts': all_alerts,
        'has_risk': len(all_alerts) > 0,
        'env': env
    }