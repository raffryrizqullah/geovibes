// ========================================
// SOCKET.IO CLIENT FOR REAL-TIME SENSOR DATA
// ========================================

let socket = null;
let chart = null;
let isStreaming = false;

// Data storage
const chartData = {
    labels: [],
    noise: [],
    temperature: [],
    aqi: []
};

// Statistics
const stats = {
    peakNoise: 0,
    tempSum: 0,
    maxAqi: 0,
    dataCount: 0
};

// Alert history
const alertHistory = [];
const MAX_ALERT_HISTORY = 5;

// ========================================
// SOCKET CONNECTION
// ========================================

function initSocket() {
    // Connect to SocketIO server
    socket = io('http://localhost:5000/sensor', {
        transports: ['websocket', 'polling']
    });

    // Connection event handlers
    socket.on('connect', function() {
        console.log('Connected to sensor stream');
        updateConnectionStatus(true);
        document.getElementById('loadingOverlay').classList.remove('show');
    });

    socket.on('disconnect', function() {
        console.log('Disconnected from sensor stream');
        updateConnectionStatus(false);
        isStreaming = false;
        updateButtonStates();
    });

    socket.on('connection_response', function(data) {
        console.log('Connection response:', data);
    });

    socket.on('stream_status', function(data) {
        console.log('Stream status:', data.message);
        if (data.status === 'started') {
            isStreaming = true;
        } else if (data.status === 'stopped') {
            isStreaming = false;
        }
        updateButtonStates();
    });

    // Main data handler
    socket.on('sensor_data', function(data) {
        console.log('Received sensor data:', data);
        updateSensorDisplay(data);
        updateChart(data);
        checkAlerts(data);
        updateStats(data);
    });

    socket.on('connect_error', function(error) {
        console.error('Connection error:', error);
        updateConnectionStatus(false);
    });
}

// ========================================
// CONTROL FUNCTIONS
// ========================================

function startStream() {
    if (socket && socket.connected) {
        socket.emit('start_stream');
        document.getElementById('btnStart').disabled = true;
        document.getElementById('btnStop').disabled = false;
    } else {
        alert('Not connected to server. Please refresh the page.');
    }
}

function stopStream() {
    if (socket && socket.connected) {
        socket.emit('stop_stream');
        document.getElementById('btnStart').disabled = false;
        document.getElementById('btnStop').disabled = true;
    }
}

function goBack() {
    window.location.href = '/dashboard';
}

function updateButtonStates() {
    document.getElementById('btnStart').disabled = isStreaming;
    document.getElementById('btnStop').disabled = !isStreaming;
}

function updateConnectionStatus(connected) {
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    if (connected) {
        statusDot.classList.remove('offline');
        statusDot.classList.add('online');
        statusText.textContent = 'Connected';
        statusText.style.color = '#00ff88';
    } else {
        statusDot.classList.remove('online');
        statusDot.classList.add('offline');
        statusText.textContent = 'Disconnected';
        statusText.style.color = '#ff4444';
    }
}

// ========================================
// DATA DISPLAY UPDATE
// ========================================

function updateSensorDisplay(data) {
    // Update timestamp
    document.getElementById('lastUpdate').textContent = data.timestamp;
    
    // Update Noise
    document.getElementById('noiseValue').textContent = data.noise.toFixed(1);
    updateSensorStatus('noise', data.noise, [
        { threshold: 85, status: 'danger', text: 'DANGER' },
        { threshold: 70, status: 'warning', text: 'HIGH' },
        { threshold: 0, status: 'safe', text: 'SAFE' }
    ]);
    
    // Update Temperature
    document.getElementById('tempValue').textContent = data.temperature.toFixed(1);
    updateSensorStatus('temp', data.temperature, [
        { threshold: 38, status: 'danger', text: 'HOT' },
        { threshold: 32, status: 'warning', text: 'WARM' },
        { threshold: 0, status: 'safe', text: 'NORMAL' }
    ]);
    
    // Update AQI
    document.getElementById('aqiValue').textContent = data.aqi;
    updateSensorStatus('aqi', data.aqi, [
        { threshold: 200, status: 'danger', text: 'UNHEALTHY' },
        { threshold: 100, status: 'warning', text: 'MODERATE' },
        { threshold: 50, status: 'safe', text: 'GOOD' }
    ]);
}

function updateSensorStatus(sensorType, value, thresholds) {
    const statusElement = document.getElementById(sensorType + 'Status');
    
    for (let threshold of thresholds) {
        if (value >= threshold.threshold) {
            statusElement.className = 'sensor-status status-' + threshold.status;
            statusElement.textContent = threshold.text;
            break;
        }
    }
}

// ========================================
// CHART FUNCTIONS
// ========================================

function initChart() {
    const ctx = document.getElementById('sensorChart').getContext('2d');
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [
                {
                    label: 'Noise (dB)',
                    data: chartData.noise,
                    borderColor: '#ff6b6b',
                    backgroundColor: 'rgba(255, 107, 107, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y'
                },
                {
                    label: 'Temperature (°C)',
                    data: chartData.temperature,
                    borderColor: '#ffa500',
                    backgroundColor: 'rgba(255, 165, 0, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y1'
                },
                {
                    label: 'AQI',
                    data: chartData.aqi,
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    yAxisID: 'y2'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#00d4ff',
                    bodyColor: '#e0e0e0',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    display: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#e0e0e0',
                        maxTicksLimit: 10
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Noise (dB)',
                        color: '#ff6b6b'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    ticks: {
                        color: '#ff6b6b'
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Temp (°C)',
                        color: '#ffa500'
                    },
                    grid: {
                        drawOnChartArea: false
                    },
                    ticks: {
                        color: '#ffa500'
                    }
                },
                y2: {
                    type: 'linear',
                    display: false,
                    position: 'right'
                }
            }
        }
    });
}

function updateChart(data) {
    const MAX_DATA_POINTS = 30; // Keep last 30 seconds
    
    // Add new data
    chartData.labels.push(data.timestamp);
    chartData.noise.push(data.noise);
    chartData.temperature.push(data.temperature);
    chartData.aqi.push(data.aqi);
    
    // Remove old data if exceeds max
    if (chartData.labels.length > MAX_DATA_POINTS) {
        chartData.labels.shift();
        chartData.noise.shift();
        chartData.temperature.shift();
        chartData.aqi.shift();
    }
    
    // Update chart
    chart.update('none'); // 'none' for fast updates without animation
}

// ========================================
// ALERT SYSTEM
// ========================================

function checkAlerts(data) {
    const alerts = [];
    
    // Check noise threshold
    if (data.noise >= 85) {
        alerts.push({
            type: 'noise',
            message: `High Noise Detected: ${data.noise.toFixed(1)} dB`,
            time: data.timestamp
        });
    }
    
    // Check temperature threshold
    if (data.temperature >= 38) {
        alerts.push({
            type: 'temperature',
            message: `High Temperature: ${data.temperature.toFixed(1)}°C`,
            time: data.timestamp
        });
    }
    
    // Check AQI threshold
    if (data.aqi >= 100) {
        alerts.push({
            type: 'aqi',
            message: `Poor Air Quality: AQI ${data.aqi}`,
            time: data.timestamp
        });
    }
    
    // Add alerts to history
    if (alerts.length > 0) {
        alerts.forEach(alert => {
            alertHistory.unshift(alert);
        });
        
        // Keep only recent alerts
        if (alertHistory.length > MAX_ALERT_HISTORY) {
            alertHistory.splice(MAX_ALERT_HISTORY);
        }
        
        displayAlerts();
    }
}

function displayAlerts() {
    const alertBanner = document.getElementById('alertBanner');
    const alertList = document.getElementById('alertList');
    
    if (alertHistory.length > 0) {
        alertBanner.classList.add('show');
        
        alertList.innerHTML = alertHistory.map(alert => `
            <li class="alert-item">
                <span class="alert-time">${alert.time}</span>
                <span>⚠️ ${alert.message}</span>
            </li>
        `).join('');
    } else {
        alertBanner.classList.remove('show');
    }
}

// ========================================
// STATISTICS
// ========================================

function updateStats(data) {
    stats.dataCount++;
    
    // Peak noise
    if (data.noise > stats.peakNoise) {
        stats.peakNoise = data.noise;
        document.getElementById('peakNoise').textContent = stats.peakNoise.toFixed(1);
    }
    
    // Average temperature
    stats.tempSum += data.temperature;
    const avgTemp = stats.tempSum / stats.dataCount;
    document.getElementById('avgTemp').textContent = avgTemp.toFixed(1);
    
    // Max AQI
    if (data.aqi > stats.maxAqi) {
        stats.maxAqi = data.aqi;
        document.getElementById('maxAqi').textContent = stats.maxAqi;
    }
    
    // Data points count
    document.getElementById('dataPoints').textContent = stats.dataCount;
}

// ========================================
// INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    // Show loading overlay
    document.getElementById('loadingOverlay').classList.add('show');
    
    // Initialize chart
    initChart();
    
    // Initialize socket connection
    initSocket();
    
    // Set initial button states
    updateButtonStates();
});

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
    if (socket && socket.connected) {
        socket.emit('stop_stream');
        socket.disconnect();
    }
});
