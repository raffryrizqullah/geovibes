import random
import math
from datetime import datetime

class SensorSimulator:
    def __init__(self):
        # Realistic office environment values
        self.temp_base = 25.0
        self.aqi_current = 45
        self.tick = 0
        self.is_running = False

    def get_noise(self):
        """Noise: Stable 35-55dB with small variation. Rare spike (2%)."""
        base_noise = random.uniform(38.0, 48.0)
        if random.random() < 0.02:  # 2% chance of spike
            spike = random.uniform(10.0, 20.0)
            return round(base_noise + spike, 1)
        else:
            variation = random.uniform(-3.0, 5.0)
            return round(base_noise + variation, 1)

    def get_temperature(self):
        """Temperature: Sine wave with small amplitude. Range 23-28°C."""
        self.tick += 0.05
        variation = math.sin(self.tick) * 1.5
        jitter = random.uniform(-0.1, 0.1)
        temp = self.temp_base + variation + jitter
        temp = max(23, min(28, temp))  # Clamp to 23-28°C
        return round(temp, 1)

    def get_aqi(self):
        """AQI: Random walk. Range 20-100 (Good to Moderate)."""
        change = random.randint(-5, 5)
        self.aqi_current += change
        self.aqi_current = max(20, min(100, self.aqi_current))  # Clamp to 20-100
        return self.aqi_current

    def get_all_readings(self):
        """Get all sensor readings at once"""
        return {
            'noise': self.get_noise(),
            'temperature': self.get_temperature(),
            'aqi': self.get_aqi(),
            'timestamp': datetime.now().strftime('%H:%M:%S')
        }

# Global sensor instance
sensor_simulator = SensorSimulator()
