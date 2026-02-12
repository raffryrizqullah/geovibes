import pytest
from app.core.logic import determine_pattern, check_hard_floor, assess_environmental_risk, calculate_overall_wellbeing

def test_determine_pattern():
    # A: E>2.5, R>3.0, K>2.5
    assert determine_pattern(2.6, 3.1, 2.6)['type'] == 'A'
    # B: E<=2.5, R>3.0, K>2.5
    assert determine_pattern(2.4, 3.1, 2.6)['type'] == 'B'
    # C: E>2.5, R<=3.0, K<=2.5
    assert determine_pattern(2.6, 2.9, 2.4)['type'] == 'C'
    # D: Others
    assert determine_pattern(2.4, 2.9, 2.4)['type'] == 'D'

def test_check_hard_floor():
    # R <= 2.0 -> urgent
    alerts = check_hard_floor(3.0, 2.0, 3.0)
    assert any(a['type'] == 'urgent' and a['pilar'] == 'R' for a in alerts)

    # R <= 3.0 -> warning
    alerts = check_hard_floor(3.0, 2.5, 3.0)
    assert any(a['type'] == 'warning' and a['pilar'] == 'R' for a in alerts)

    # E <= 2.5 -> warning
    alerts = check_hard_floor(2.5, 4.0, 3.0)
    assert any(a['type'] == 'warning' and a['pilar'] == 'E' for a in alerts)

    # K <= 2.5 -> warning
    alerts = check_hard_floor(3.0, 4.0, 2.5)
    assert any(a['type'] == 'warning' and a['pilar'] == 'K' for a in alerts)

def test_assess_environmental_risk():
    # noise > 85
    assert len(assess_environmental_risk({'noise': 86, 'temp': 30, 'pollution': 50})) == 1
    assert assess_environmental_risk({'noise': 86})[0]['category'] == 'noise'

    # temp > 38
    assert len(assess_environmental_risk({'noise': 50, 'temp': 39, 'pollution': 50})) == 1
    assert assess_environmental_risk({'temp': 39})[0]['category'] == 'temperature'

    # pollution > 100
    assert len(assess_environmental_risk({'noise': 50, 'temp': 30, 'pollution': 101})) == 1
    assert assess_environmental_risk({'pollution': 101})[0]['category'] == 'pollution'

    # None
    assert len(assess_environmental_risk({'noise': 85, 'temp': 38, 'pollution': 100})) == 0

def test_calculate_overall_wellbeing():
    # Excellent >= 4.0
    assert calculate_overall_wellbeing(4.0, 4.0, 4.0)['label'] == 'EXCELLENT'
    # Good >= 3.5
    assert calculate_overall_wellbeing(3.5, 3.5, 3.5)['label'] == 'GOOD'
    # Fair >= 2.5
    assert calculate_overall_wellbeing(2.5, 2.5, 2.5)['label'] == 'FAIR'
    # Poor < 2.5
    assert calculate_overall_wellbeing(2.4, 2.4, 2.4)['label'] == 'POOR'
from app.core.logic import determine_pattern

def test_determine_pattern_a():
    # A: E > 2.5, R > 3.0, K > 2.5
    result = determine_pattern(3.0, 4.0, 3.0)
    assert result['type'] == 'A'
    assert result['label'] == 'Optimal'
    assert result['color'] == '#2ECC71'

def test_determine_pattern_b():
    # B: E <= 2.5, R > 3.0, K > 2.5
    result = determine_pattern(2.0, 4.0, 3.0)
    assert result['type'] == 'B'
    assert result['label'] == 'Stable'
    assert result['color'] == '#3498DB'

def test_determine_pattern_c():
    # C: E > 2.5, R <= 3.0, K <= 2.5
    result = determine_pattern(3.0, 2.0, 2.0)
    assert result['type'] == 'C'
    assert result['label'] == 'Warning'
    assert result['color'] == '#F1C40F'

def test_determine_pattern_d_general():
    # D: Anything else
    # Case: Low E, Low R, Low K
    result = determine_pattern(2.0, 2.0, 2.0)
    assert result['type'] == 'D'
    assert result['label'] == 'Critical'
    assert result['color'] == '#E74C3C'

def test_determine_pattern_d_mixed_1():
    # Case: High E, Low R, High K
    result = determine_pattern(3.0, 2.0, 3.0)
    assert result['type'] == 'D'
    assert result['label'] == 'Critical'
    assert result['color'] == '#E74C3C'

def test_determine_pattern_d_mixed_2():
    # Case: High E, High R, Low K
    result = determine_pattern(3.0, 4.0, 2.0)
    assert result['type'] == 'D'

def test_determine_pattern_d_mixed_3():
    # Case: Low E, High R, Low K
    result = determine_pattern(2.0, 4.0, 2.0)
    assert result['type'] == 'D'

def test_determine_pattern_d_mixed_4():
    # Case: Low E, Low R, High K
    result = determine_pattern(2.0, 2.0, 3.0)
    assert result['type'] == 'D'

def test_determine_pattern_boundaries():
    # E boundary: 2.5
    # R boundary: 3.0
    # K boundary: 2.5

    # Exactly at thresholds (should be False for > condition)

    # E=2.5, R=3.1, K=2.6 -> not high_e, high_r, high_k -> Pattern B
    result = determine_pattern(2.5, 3.1, 2.6)
    assert result['type'] == 'B'

    # E=2.6, R=3.0, K=2.6 -> high_e, not high_r, high_k -> Pattern D
    result = determine_pattern(2.6, 3.0, 2.6)
    assert result['type'] == 'D'

    # E=2.6, R=3.1, K=2.5 -> high_e, high_r, not high_k -> Pattern D
    result = determine_pattern(2.6, 3.1, 2.5)
    assert result['type'] == 'D'

def test_determine_pattern_just_above_boundaries():
    # E=2.51, R=3.01, K=2.51 -> All high -> Pattern A
    result = determine_pattern(2.51, 3.01, 2.51)
    assert result['type'] == 'A'
