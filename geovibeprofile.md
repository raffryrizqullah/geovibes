Berikut adalah rancangan item untuk Geo-Vibes Profile (GVP) yang dikembangkan dari 11 dimensi AVEM untuk diintegrasikan ke dalam Geo-Vibes Engine (GVE).

| No  | Dimensi GVP                         | Penjelasan Logika di Lapangan (Energi/Manufaktur)                           |
| :-- | :---------------------------------- | :-------------------------------------------------------------------------- |
| 1   | Subjective Importance of Work       | Seberapa besar makna lokasi kerja ini bagi identitas diri karyawan.         |
| 2   | Work-related Ambition               | Keinginan untuk naik level di site tersebut (misal: jadi Supervisor).       |
| 3   | Willingness to Work until Exhausted | Budaya "lembur" atau kerja keras di lapangan hingga fisik terkuras.         |
| 4   | Striving for Perfection             | Ketelitian pada SOP teknis, HSE, dan akurasi data koordinat.                |
| 5   | Distancing Ability                  | Kemampuan "meninggalkan" beban site saat sudah di mess atau rumah.          |
| 6   | Tendency to Resignation             | Respon saat alat rusak atau target produksi meleset (cepat menyerah/tidak). |
| 7   | Proactive Problem-solving           | Inisiatif memperbaiki keadaan tanpa menunggu perintah atasan.               |
| 8   | Inner Calm and Balance              | Ketangguhan mental saat menghadapi cuaca ekstrem atau tekanan vendor.       |
| 9   | Experience of Success at Work       | Perasaan bangga ketika proyek di site tersebut berhasil/selesai.            |
| 10  | Satisfaction with Life              | Kebahagiaan umum selama tinggal dan bekerja di lingkungan tersebut.         |
| 11  | Experience of Social Support        | Rasa persaudaraan dengan rekan satu tim di lokasi (Site Social Capital).    |

Setiap aspek diwakili oleh 2 item yang menghubungkan kondisi psikologis dengan konteks geospasial/lokasi kerja.

Item GVP

| No  | Dimensi GVP                         |                                                                                                            |                                                                                                            |
| :-- | :---------------------------------- | :--------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| 1   | Subjective Importance of Work       | Bagi saya, menjaga operasional di lokasi ini adalah prioritas utama dalam hidup saya.                      | Saya merasa peran saya di lokasi kerja ini memberikan kontribusi besar bagi masyarakat.                    |
| 2   | Work-related Ambition               | Saya bertekad untuk menjadi tenaga ahli paling kompeten di wilayah operasional ini.                        | Saya memiliki target karir yang jelas selama saya ditugaskan di unit ini.                                  |
| 3   | Willingness to Work until Exhausted | Saya seringkali mengabaikan rasa lelah demi memastikan target produksi di lapangan tercapai.               | Saya bersedia mencurahkan seluruh tenaga saya untuk mengatasi kendala teknis di lokasi ini.                |
| 4   | Striving for Perfection             | Saya sangat teliti memastikan setiap parameter teknis di lapangan sesuai dengan standar prosedur.          | Bagi saya, tidak boleh ada kesalahan sekecil apa pun dalam pelaporan data di unit kerja ini.               |
| 5   | Distancing Ability                  | Begitu saya keluar dari area kerja, saya bisa langsung melupakan urusan pekerjaan.                         | Saya tidak pernah membawa beban pikiran mengenai kendala di lapangan ke tempat tinggal.                    |
| 6   | Tendency to Resignation             | Jika terjadi kegagalan teknis di site, saya cenderung merasa tidak berdaya untuk memperbaikinya. (R)       | Saat situasi di lapangan memburuk, saya sering merasa ingin menyerah dan meninggalkan tanggung jawab. (R)  |
| 7   | Proactive Problem-solving           | Saya selalu mencari cara baru yang lebih efisien untuk menyelesaikan hambatan di lokasi kerja ini.         | Jika ada kerusakan alat atau kendala medan, saya segera bertindak mencari solusi tanpa menunggu instruksi. |
| 8   | Inner Calm and Balance              | Saya tetap mampu berpikir jernih meskipun situasi di lapangan sedang dalam kondisi darurat.                | Ketegangan pekerjaan di lokasi ini tidak sampai merusak keseimbangan emosi saya sehari-hari.               |
| 9   | Experience of Success at Work       | Saya merasa sangat berprestasi ketika berhasil mencapai target produksi di unit ini.                       | Bekerja di sektor industri ini memberikan kebanggaan besar atas keberhasilan saya.                         |
| 10  | Satisfaction with Life              | Secara keseluruhan, saya merasa kualitas hidup saya sangat baik selama bertugas di lingkungan ini.         | Fasilitas dan kondisi di sekitar lokasi kerja saat ini membuat hidup saya terasa bahagia.                  |
| 11  | Experience of Social Support        | Saya merasa rekan kerja di lingkungan kerja ini selalu siap membantu jika saya mengalami kesulitan teknis. | Hubungan sosial saya dengan komunitas di lingkungan kerja ini membuat saya merasa aman dan didukung.       |

1\. Algoritma Ringkas GVE (Logic Flow)

Langkah A: Hitung Skor Mentah (Raw)

1. Dimensi: Rata-rata 2 item (ingat: Dimensi 6 di-reverse: 6 – skor mentah).
1. Pilar:
   - E = Avg(D1, D2, D3, D4)
   - R = Avg(D5, D6, D7, D8)
   - K = Avg(D9, D10, D11)

Langkah B: Cek Keamanan (Hard Floor):

`	`IF R <= 3 or E <= 2.5 or K <= 2.5 à Flag : Kritis (Pin Merah/D)

Langkah C: Penentuan Pola ABCD

Status Tinggi jika Skor > 3, Status Rendah jika Skor < 3.

| Kombinasi (E-R-K)        | Pola | Warna Pin |
| :----------------------- | :--- | :-------- |
| Tinggi - Tinggi - Tinggi | A    | Hijau     |
| Rendah - Tinggi - Tinggi | B    | Biru      |
| Tinggi - Rendah - Rendah | C    | Kuning    |
| Rendah - Rendah - Rendah | D    | Merah     |

2\. Draf Struktur Database (Tabel SQL/Spreadsheet)

Tabel: survey_responses

| Nama Kolom  | Tipe Data | Keterangan                                             |
| :---------- | :-------- | :----------------------------------------------------- |
| response_id | PK (Int)  | ID unik setiap pengisian.                              |
| user_id     | FK (Int)  | ID karyawan.                                           |
| timestamp   | DateTime  | Waktu pengisian.                                       |
| latitude    | Float     | Koordinat GPS saat mengisi.                            |
| longitude   | Float     | Koordinat GPS saat mengisi.                            |
| site_name   | String    | Nama lokasi (misal: "Pit Tambang A").                  |
| d1 s/d d11  | Float     | Skor rata-rata per dimensi (D1-D11).                   |
| pilar_e     | Float     | Hasil hitung Pilar Energi.                             |
| pilar_r     | Float     | Hasil hitung Pilar Resiliensi.                         |
| pilar_k     | Float     | Hasil hitung Pilar Kepuasan.                           |
| sten5_score | Int (1-5) | Hasil konversi empirik/persentil.                      |
| pola_gvp    | Char (1)  | Hasil akhir: A, B, C, atau D.                          |
| is_alert    | Boolean   | True jika Skor R kurang atau = 2 (Trigger Notifikasi). |
|             |           | Hasil pengukuran suhu                                  |
|             |           | Hasil pengukuran polusi                                |
|             |           | Hasil pengukuran kebisingan                            |

3\. Notifikasi Otomatis (Trigger Logic)

1. Urgent Alert (HSE): IF pilar_r <= 2.0 à _Bahaya! Risiko kecelakaan kerja tinggi di koordinat [Lat, Long]._
1. Management Alert (HR): IF pola_gvp == 'D' à _Deteksi Pola Distressed di Unit [Site\_Name]. Perlu evaluasi lingkungan._

Tips:

1. Gunakan View: Di SQL, buat _View_ agar kalkulasi pilar dan pola dilakukan otomatis oleh database, sehingga tinggal memanggil datanya ke dashboard.
1. Color Coding: Di frontend (Looker Studio/Leaflet JS), gunakan _Hex Code_ tetap:
   1. A: #2ECC71 (Hijau)
   1. B: #3498DB (Biru)
   1. C: #F1C40F (Kuning)
   1. D: #E74C3C (Merah)

Draf Query SQL: Kalkulasi Otomatis GVP

SQL

WITH RawCalculations AS (

`    `-- Langkah 1: Kalkulasi Skor Dimensi & Reverse Scoring D6

`    `SELECT

`        `response_id, user_id, timestamp, latitude, longitude, site_name,

`        `d1, d2, d3, d4, d5, d7, d8, d9, d10, d11,

`        `(6 - d6_raw) AS d6_reversed -- Reverse Scoring D6

`    `FROM survey_responses

),

PilarCalculations AS (

`    `-- Langkah 2: Hitung Rata-rata 3 Pilar (Energi, Resiliensi, Kepuasan)

`    `SELECT \*,

`        `((d1 + d2 + d3 + d4) / 4) AS pilar_e,

`        `((d5 + d6_reversed + d7 + d8) / 4) AS pilar_r,

`        `((d9 + d10 + d11) / 3) AS pilar_k

`    `FROM RawCalculations

),

StatusAssignment AS (

`    `-- Langkah 3: Tentukan Status TINGGI/RENDAH (Threshold Hybrid)

`    `-- Hard Floor: R <= 3.0, E & K <= 2.5

`    `SELECT \*,

`        `CASE WHEN pilar_e > 2.5 THEN 'T' ELSE 'R' END AS status_e,

`        `CASE WHEN pilar_r > 3.0 THEN 'T' ELSE 'R' END AS status_r,

`        `CASE WHEN pilar_k > 2.5 THEN 'T' ELSE 'R' END AS status_k

`    `FROM PilarCalculations

)

-- Langkah 4: Final Output - Penentuan Pola ABCD & Alert

SELECT \*,

`    `CASE

`        `WHEN status_e = 'T' AND status_r = 'T' AND status_k = 'T' THEN 'A'

`        `WHEN status_e = 'R' AND status_r = 'T' AND status_k = 'T' THEN 'B'

`        `WHEN status_e = 'T' AND status_r = 'R' AND status_k = 'R' THEN 'C'

`        `ELSE 'D'

`    `END AS pola_abcd,

`    `CASE WHEN pilar_r <= 2.0 THEN 1 ELSE 0 END AS is_urgent_alert

FROM StatusAssignment;

Penjelasan:

1. RawCalculations: Di sini kita menangani _reverse scoring_ untuk Dimensi 6. Rumus 6 - skor akan mengubah nilai 1 menjadi 5, dan seterusnya.
1. PilarCalculations: Sistem menjumlahkan dimensi ke dalam 3 pilar utama (E, R, K).
1. StatusAssignment: Di sinilah Hard Floor bekerja. Kita menggunakan nilai absolut (2.5 dan 3.0) sebagai pemutus apakah pilar tersebut "Lulus" (Tinggi) atau "Gagal" (Rendah).
1. is_urgent_alert: bisa menggunakan kolom ini di Dashboard. Jika nilainya 1, maka Pin di peta bisa dibuat berkedip atau memicu pengiriman pesan otomatis ke Telegram/WhatsApp pengawas.

Tips Implementasi Database

1. Gunakan "View": Simpan query ini sebagai SQL View (misal: v_gvp_analysis). Jadi, tidak perlu menulis query panjang setiap kali memanggil data ke peta; cukup SELECT \* FROM v_gvp_analysis.
1. Indexing: Pastikan kolom timestamp dan site_name memiliki _index_ agar proses filter data (misal: "Lihat data minggu lalu saja") berjalan sangat cepat meski data sudah ribuan.
