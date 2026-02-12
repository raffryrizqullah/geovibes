        // Initialize Socket.IO connection
        const socket = io('/sensor');

        // Data history for charts
        const maxDataPoints = 20;
        const tempHistory = [];
        const noiseHistory = [];
        const aqiHistory = [];

        // Socket event handlers
        socket.on('connect', function() {
            console.log('Connected to sensor stream');
            socket.emit('start_stream');
        });

        socket.on('sensor_data', function(data) {
            updateSensorValues(data);
            addToHistory(data);
            updateChart();
        });

        socket.on('stream_status', function(data) {
            console.log('Stream status:', data);
        });

        // Update displayed values
        function updateSensorValues(data) {
            // Temperature
            document.getElementById('temp-value').textContent = data.temperature;

            // Noise
            document.getElementById('noise-value').textContent = data.noise;
            const noiseStatus = data.noise > 85 ? 'High' : data.noise > 65 ? 'Moderate' : 'Low';
            document.getElementById('noise-status').textContent = noiseStatus;

            // AQI
            document.getElementById('aqi-value').textContent = data.aqi;
            let aqiStatus = 'Good';
            let aqiColor = '#13ec5b';
            if (data.aqi > 150) { aqiStatus = 'Unhealthy'; aqiColor = '#ef4444'; }
            else if (data.aqi > 100) { aqiStatus = 'Moderate'; aqiColor = '#f59e0b'; }
            else if (data.aqi > 50) { aqiStatus = 'Fair'; aqiColor = '#3b82f6'; }

            document.getElementById('aqi-status').textContent = aqiStatus;
            document.getElementById('aqi-circle').setAttribute('stroke', aqiColor);

            // Update chart tooltip
            document.getElementById('chart-timestamp').textContent = data.timestamp;
            document.getElementById('chart-temp-val').textContent = data.temperature;
            document.getElementById('chart-noise-val').textContent = data.noise;
            document.getElementById('chart-aqi-val').textContent = data.aqi;
        }

        function addToHistory(data) {
            tempHistory.push(data.temperature);
            noiseHistory.push(data.noise);
            aqiHistory.push(data.aqi);

            if (tempHistory.length > maxDataPoints) {
                tempHistory.shift();
                noiseHistory.shift();
                aqiHistory.shift();
            }
        }

        function updateChart() {
            // Simple chart update - in production would use a charting library
            // This is MVP visualization
        }

        // Cleanup on page unload
        window.addEventListener('beforeunload', function() {
            socket.emit('stop_stream');
        });
