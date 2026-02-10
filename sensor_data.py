import time
import random
import math
import datetime

class SensorSimulator:
    def __init__(self):
        # Inisialisasi nilai awal
        self.temp_base = 26.0  # Suhu dasar
        self.aqi_current = 45  # AQI awal
        self.tick = 0          # Penanda waktu untuk gelombang sinus

    def get_noise(self):
        """
        Noise: Biasanya stabil di 30-50dB, tapi ada peluang 10% 
        terjadi lonjakan (spike) suara keras tiba-tiba.
        """
        base_noise = random.uniform(35.0, 45.0) # Suara latar belakang (AC, angin)
        
        # Logika Spike: 10% kemungkinan ada suara keras (klakson, teriakan)
        if random.random() < 0.10: 
            spike = random.uniform(20.0, 40.0) # Tambahan suara keras
            return round(base_noise + spike, 1)
        else:
            return round(base_noise, 1)

    def get_temperature(self):
        """
        Suhu: Menggunakan Gelombang Sinus (Sine Wave) agar naik turunnya halus.
        Ditambah sedikit 'jitter' (gangguan kecil) agar tidak terlalu sempurna.
        """
        self.tick += 0.1
        # Pola gelombang halus + variasi acak kecil
        variation = math.sin(self.tick) * 2  # Akan bergerak naik turun sejauh 2 derajat
        jitter = random.uniform(-0.2, 0.2)   # Variasi desimal kecil
        
        return round(self.temp_base + variation + jitter, 1)

    def get_aqi(self):
        """
        AQI: Random Walk. Nilai baru bergantung pada nilai sebelumnya.
        Tidak bisa berubah drastis dalam sekejap.
        """
        change = random.randint(-3, 5) # Cenderung naik sedikit (polusi numpuk)
        self.aqi_current += change

        # Jaga agar AQI tidak minus dan tidak lebih dari 500
        self.aqi_current = max(0, min(500, self.aqi_current))
        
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