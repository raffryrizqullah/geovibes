        // Progress bar update
        document.querySelectorAll('input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', updateProgress);
        });

        // Initialize progress on page load
        document.addEventListener('DOMContentLoaded', function() {
            updateProgress();
        });

        function updateProgress() {
            const totalQuestions = 22; // 11 dimensions × 2 questions each
            const checked = document.querySelectorAll('input[type="radio"]:checked').length;
            const progress = Math.min((checked / totalQuestions) * 100, 100);

            document.getElementById('progress-bar').style.width = `${progress}%`;
            document.getElementById('progress-text').innerText = `${Math.round(progress)}%`;
        }

        // Geolocation
        let currentMode = 'gps';

        function toggleLocationMode(mode) {
            currentMode = mode;
            const gpsMode = document.getElementById('gps-mode');
            const manualMode = document.getElementById('manual-mode');
            const sourceInput = document.getElementById('work_source');

            if (mode === 'manual') {
                gpsMode.classList.add('hidden');
                manualMode.classList.remove('hidden');
                sourceInput.value = 'manual';
            } else {
                manualMode.classList.add('hidden');
                gpsMode.classList.remove('hidden');
                sourceInput.value = 'gps';
            }
        }

        function updateManualLocation() {
            const lat = document.getElementById('manual-latitude').value;
            const lng = document.getElementById('manual-longitude').value;
            const statusEl = document.getElementById('manual-status');

            if (!lat || !lng) {
                statusEl.textContent = 'Mohon isi latitude dan longitude.';
                statusEl.className = 'text-orange-500';
                return;
            }

            // Validate range
            const latNum = parseFloat(lat);
            const lngNum = parseFloat(lng);

            if (latNum < -90 || latNum > 90) {
                statusEl.textContent = 'Latitude harus antara -90 dan 90.';
                statusEl.className = 'text-red-500';
                return;
            }

            if (lngNum < -180 || lngNum > 180) {
                statusEl.textContent = 'Longitude harus antara -180 dan 180.';
                statusEl.className = 'text-red-500';
                return;
            }

            // Update hidden fields
            document.getElementById('work_latitude').value = latNum.toFixed(6);
            document.getElementById('work_longitude').value = lngNum.toFixed(6);
            document.getElementById('work_accuracy').value = '0';
            document.getElementById('work_address').value = `Manual: ${latNum.toFixed(6)}, ${lngNum.toFixed(6)}`;

            statusEl.textContent = `Koordinat tersimpan: ${latNum.toFixed(6)}, ${lngNum.toFixed(6)}`;
            statusEl.className = 'text-green-600 dark:text-green-400';
        }

        function getLocation() {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const lat = position.coords.latitude;
                        const lng = position.coords.longitude;
                        const accuracy = position.coords.accuracy;

                        document.getElementById('latitude-display').value = lat.toFixed(6);
                        document.getElementById('longitude-display').value = lng.toFixed(6);
                        document.getElementById('work_latitude').value = lat.toFixed(6);
                        document.getElementById('work_longitude').value = lng.toFixed(6);
                        document.getElementById('work_accuracy').value = Math.round(accuracy);

                        // Get address from coordinates
                        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
                            .then(response => response.json())
                            .then(data => {
                                document.getElementById('work_address').value = data.display_name || 'Unknown';
                            })
                            .catch(() => {
                                document.getElementById('work_address').value = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                            });
                    },
                    (error) => {
                        alert('Gagal mendapatkan lokasi: ' + error.message);
                    }
                );
            } else {
                alert('Browser Anda tidak mendukung geolocation.');
            }
        }

        // Update coordinates based on selected location
        function updateLocationCoordinates(locationValue) {
            if (!locationValue) return;

            const select = document.getElementById('lokasi');
            const option = select.options[select.selectedIndex];

            const lat = option.getAttribute('data-lat');
            const lng = option.getAttribute('data-lng');

            if (lat && lng) {
                // Update display
                document.getElementById('latitude-display').value = lat;
                document.getElementById('longitude-display').value = lng;

                // Update hidden inputs
                document.getElementById('work_latitude').value = lat;
                document.getElementById('work_longitude').value = lng;
                document.getElementById('work_address').value = locationValue;
                document.getElementById('work_source').value = 'dropdown';

                // Also update manual inputs if in manual mode
                document.getElementById('manual-latitude').value = lat;
                document.getElementById('manual-longitude').value = lng;

                // Visual feedback
                const locationCard = document.getElementById('gps-mode').parentElement;
                locationCard.classList.add('ring-2', 'ring-primary', 'ring-opacity-50');
                setTimeout(() => {
                    locationCard.classList.remove('ring-2', 'ring-primary', 'ring-opacity-50');
                }, 1000);
            }
        }

        // Form submission
        async function submitForm() {
            const form = document.getElementById('surveyForm');
            const formData = new FormData(form);

            // Validate coordinates before submit
            const lat = formData.get('work_latitude');
            const lng = formData.get('work_longitude');

            if (!lat || !lng || lat.trim() === '' || lng.trim() === '') {
                // Use default coordinates if empty
                formData.set('work_latitude', '-6.2088');
                formData.set('work_longitude', '106.8456');
                formData.set('work_source', 'default');
            }

            // Convert FormData to JSON object
            const data = {};
            formData.forEach((value, key) => {
                data[key] = value;
            });

            try {
                const response = await fetch(form.action, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                const result = await response.json();

                if (result.success) {
                    // Add submitted data to redirect URL as query params
                    const submittedName = encodeURIComponent(data.name || '');
                    const submittedRole = encodeURIComponent(data.role || '');
                    const submittedSite = encodeURIComponent(data.site || '');
                    const redirectUrl = `${result.redirect_url}?name=${submittedName}&role=${submittedRole}&site=${submittedSite}`;
                    window.location.href = redirectUrl;
                } else {
                    alert('Error: ' + result.message);
                }
            } catch (error) {
                alert('Terjadi kesalahan: ' + error.message);
            }
        }

        function saveDraft() {
            alert('Draft saved (MVP - functionality to be implemented)');
        }
