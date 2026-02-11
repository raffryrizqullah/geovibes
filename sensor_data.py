import time
import random
import math
import datetime

class SensorSimulator:
    def __init__(self):
        # Inisialisasi nilai awal (realistis untuk office environment)
        self.temp_base = 25.0  # Suhu dasar (comfortable)
        self.aqi_current = 45  # AQI awal (Good)
        self.tick = 0          # Penanda waktu untuk gelombang sinus

    def get_noise(self):
        """
        Noise: Stabil di 35-55dB dengan variasi kecil.
        Spike sangat jarang (2%) dan tidak terlalu ekstrem untuk chart yang lebih rapi.
        """
        base_noise = random.uniform(38.0, 48.0) # Suara latar belakang normal
        
        # Logika Spike: 2% kemungkinan ada suara keras (sangat jarang)
        if random.random() < 0.02: 
            spike = random.uniform(10.0, 20.0) # Tambahan suara keras (moderate)
            return round(base_noise + spike, 1)
        else:
            # Variasi kecil saja untuk chart yang smooth
            variation = random.uniform(-3.0, 5.0)
            return round(base_noise + variation, 1)

    def get_temperature(self):
        """
        Suhu: Menggunakan Gelombang Sinus dengan amplitudo kecil agar chart terlihat smooth.
        Rentang 23-28°C (comfortable office temperature).
        """
        self.tick += 0.05  # Lebih lambat untuk perubahan yang lebih gradual
        # Pola gelombang sangat halus (amplitudo 1.5 derajat)
        variation = math.sin(self.tick) * 1.5
        jitter = random.uniform(-0.1, 0.1)   # Jitter sangat kecil
        
        # Clamp ke rentang 23-28°C
        temp = self.temp_base + variation + jitter
        temp = max(23, min(28, temp))
        
        return round(temp, 1)

    def get_aqi(self):
        """
        AQI: Random Walk dengan perubahan yang lebih halus.
        Rentang 20-80 (Good to Moderate) untuk simulasi yang realistis.
        """
        change = random.randint(-5, 5) # Perubahan lebih kecil dan seimbang
        self.aqi_current += change

        # Jaga agar AQI dalam rentang 20-100 (realistis untuk indoor office)
        self.aqi_current = max(20, min(100, self.aqi_current))
        
        return self.aqi_current

def main():
    sensor = SensorSimulator()
    
    print("Mulai Simulasi Data Real-time (Pola Realistis)...")
    print("---------------------------------------------------------------")
    print(f"{'Waktu':<10} | {'Noise (dB)':<12} | {'Temp (°C)':<12} | {'AQI':<5} | {'Status'}")
    print("---------------------------------------------------------------")

    try:
        while True:
            noise = sensor.get_noise()
            temp = sensor.get_temperature()
            aqi = sensor.get_aqi()
            
            curr_time = datetime.datetime.now().strftime("%H:%M:%S")

            # Tentukan status sederhana berdasarkan AQI
            status = "Normal"
            if aqi > 100: status = "BAHAYA"
            elif aqi > 50: status = "Waspada"

            # Visualisasi bar sederhana di terminal
            print(f"{curr_time:<10} | {noise:<12} | {temp:<12} | {aqi:<5} | {status}")
            
            # Jika ada lonjakan Noise, beri info tambahan
            if noise > 70:
                print(f"           >>> DETEKSI SUARA KERAS! ({noise} dB)")

            time.sleep(1) # Update setiap 1 detik

    except KeyboardInterrupt:
        print("\nBerhenti.")

if __name__ == "__main__":
    main()