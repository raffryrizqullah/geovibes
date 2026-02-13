# 🌍 Geo-Environmental Intelligence

> **Employee Well-being Monitoring Dashboard** with Geo-Spatial Visualization & Risk Detection

<div align="center">

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-2.0+-000000?style=for-the-badge&logo=flask&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)

</div>

---

## 📋 Tentang Project

**Geo-Environmental Intelligence** adalah dashboard monitoring kesejahteraan karyawan yang menggabungkan analisis psikologis dengan visualisasi geospasial. Sistem ini menggunakan **GVP (Geo-Vibes Pattern) Algorithm** untuk mendeteksi risiko burnout dan kondisi mental karyawan secara real-time.

### ✨ Fitur Utama

- 🗺️ **Geo-Spatial Map** - Visualisasi lokasi karyawan dengan color-coded markers
- 📊 **E-R-K Analysis** - 3 Pilar: Energi, Resilience, Kepuasan
- ⚠️ **Risk Detection** - Auto-detect critical & warning patterns
- 💎 **Glass-morphism UI** - Modern & elegant interface design
- 📱 **Responsive** - Mobile-friendly dashboard
- 🎯 **Pattern Classification** - A (Optimal), B (Stable), C (Warning), D (Critical)

---

## 🚀 Quick Start

### Prerequisites

```bash
Python 3.11+
pip (Python package manager)
```

### Installation

1. **Clone repository**

   ```bash
   git clone <repository-url>
   cd geovibes
   ```

2. **Install dependencies**

   ```bash
   pip install flask
   ```

3. **Run aplikasi**

   ```bash
   python app.py
   ```

4. **Buka browser**
   ```
   http://127.0.0.1:5000/dashboard
   ```

---

## 🛠️ Teknologi yang Digunakan

<table>
  <tr>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/python/python-original.svg" width="48" height="48" alt="Python" />
      <br><b>Python</b>
      <br><sub>Backend</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/flask/flask-original.svg" width="48" height="48" alt="Flask" />
      <br><b>Flask</b>
      <br><sub>Web Framework</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/javascript/javascript-original.svg" width="48" height="48" alt="JavaScript" />
      <br><b>JavaScript</b>
      <br><sub>Frontend Logic</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png" width="24" height="40" alt="Leaflet" />
      <br><b>Leaflet.js</b>
      <br><sub>Mapping</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/html5/html5-original.svg" width="48" height="48" alt="HTML5" />
      <br><b>HTML5</b>
      <br><sub>Structure</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/css3/css3-original.svg" width="48" height="48" alt="CSS3" />
      <br><b>CSS3</b>
      <br><sub>Styling</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/json/json-original.svg" width="48" height="48" alt="JSON" />
      <br><b>JSON</b>
      <br><sub>Data Storage</sub>
    </td>
    <td align="center" width="150">
      <img src="https://raw.githubusercontent.com/devicons/devicon/master/icons/git/git-original.svg" width="48" height="48" alt="Git" />
      <br><b>Git</b>
      <br><sub>Version Control</sub>
    </td>
  </tr>
</table>

---

## 📁 Struktur Project

```
geovibes/
├── app.py              # Flask application entry point
├── logic.py            # GVP algorithm & E-R-K calculations
├── data_manager.py     # Data handling & processing
├── data.json           # Employee data (15 Bandung employees)
├── static/
│   ├── style.css       # Glass-morphism styling
│   └── script.js       # Frontend logic & rendering
└── templates/
    ├── dashboard.html  # Main dashboard view
    ├── form.html       # Questionnaire form
    └── sensor.html     # Environmental sensor simulator
```

---

## 🎯 GVP Algorithm

**Geo-Environmental Pattern** menggunakan 11 dimensi untuk menganalisis kondisi karyawan:

### 🔋 Pilar E (Energi)

- D1: Kelelahan Fisik
- D2: Kualitas Tidur
- D3: Motivasi Kerja
- D4: Semangat Pagi

### 🛡️ Pilar R (Resilience)

- D5: Manajemen Stres
- D6: Tekanan Kerja (inverse)
- D7: Dukungan Sosial
- D8: Kepercayaan Diri

### 😊 Pilar K (Kepuasan)

- D9: Kepuasan Kerja
- D10: Work-Life Balance
- D11: Apresiasi

### 📊 Pattern Classification

| Pattern | Label    | Threshold       | Color     |
| ------- | -------- | --------------- | --------- |
| **A**   | Optimal  | All > threshold | 🟢 Green  |
| **B**   | Stable   | Mixed scores    | 🔵 Blue   |
| **C**   | Warning  | Some below      | 🟡 Yellow |
| **D**   | Critical | Critical low    | 🔴 Red    |

---

## 🌆 Data Context

**Location**: Bandung Region (9 Sites)  
**Employees**: 15 diverse workers  
**Industries**: Tech, Textile, Logistics, Food Processing, Furniture, Footwear, Bricks, Agriculture, Tourism

---

## 📸 Preview

Dashboard menampilkan:

- ✅ Real-time geo-spatial map dengan colored markers
- ✅ Employee cards dengan circular progress indicators
- ✅ Risk alerts dengan severity-based notifications
- ✅ Interactive form untuk data collection
- ✅ Environmental sensor simulator

---

## 🤝 Kontribusi

Project ini dikembangkan sebagai proof-of-concept untuk monitoring employee well-being dengan pendekatan geospasial.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

### 🌟 Built with ❤️ using Flask & Leaflet.js

**Geo-Environmental Intelligence** © 2026

![Status](https://img.shields.io/badge/Status-Active-success?style=flat-square)
![Maintenance](https://img.shields.io/badge/Maintained-Yes-green?style=flat-square)
![Made with Python](https://img.shields.io/badge/Made%20with-Python-1f425f.svg?style=flat-square)

</div>
