import pytest
from logic import determine_pattern, check_hard_floor, assess_environmental_risk, calculate_overall_wellbeing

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
