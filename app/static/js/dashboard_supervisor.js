        // ========================================
        // FILTER STATE MANAGEMENT
        // ========================================
        let allEmployees = []; // Store all employees for client-side filtering
        let currentPatternFilter = 'all';

        // Initialize pattern filters
        function initPatternFilters() {
            const filterButtons = document.querySelectorAll('.pattern-filter');
            
            filterButtons.forEach(btn => {
                btn.addEventListener('click', () => {
                    // Update active state
                    filterButtons.forEach(b => {
                        b.classList.remove('active', 'bg-slate-800', 'text-white', 'dark:bg-white', 'dark:text-slate-900');
                        b.classList.add('bg-opacity-100');
                    });
                    
                    // Add active class to clicked button
                    btn.classList.add('active', 'bg-slate-800', 'text-white', 'dark:bg-white', 'dark:text-slate-900');
                    btn.classList.remove('bg-green-100', 'bg-blue-100', 'bg-yellow-100', 'bg-red-100');
                    
                    // Update filter and reload
                    currentPatternFilter = btn.dataset.pattern;
                    applyFilters();
                });
            });
        }

        // Apply filters to employee data
        function applyFilters() {
            if (!allEmployees || allEmployees.length === 0) return;
            
            let filtered = allEmployees;
            
            // Apply pattern filter
            if (currentPatternFilter !== 'all') {
                filtered = filtered.filter(emp => emp.pattern?.type === currentPatternFilter);
            }
            
            // Update summary and render
            updateERKSummary({ employees: filtered, risk_summary: calculateRiskSummary(filtered) });
            renderEmployeeList(filtered);
            updateERKMapMarkers(filtered);
        }

        // Calculate risk summary for filtered data
        function calculateRiskSummary(employees) {
            return {
                total: employees.length,
                critical: employees.filter(e => e.pattern?.type === 'D').length,
                warning: employees.filter(e => e.pattern?.type === 'C').length,
                at_risk: employees.filter(e => e.has_risk).length
            };
        }

        // ========================================
        // TAB SWITCHING
        // ========================================
        function switchTab(tabName) {
            // Hide all tabs
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });

            // Remove active from all nav items
            document.querySelectorAll('.nav-item').forEach(nav => {
                nav.classList.remove('active');
            });

            // Show selected tab
            document.getElementById('tab-' + tabName).classList.add('active');
            document.getElementById('nav-' + tabName).classList.add('active');

            // Update header title
            const titles = {
                'overview': { title: 'Overview', subtitle: 'Monitoring employee wellness & environment' },
                'sensor': { title: 'Live Sensor Monitoring', subtitle: 'Real-time environmental data from all sites' },
                'erk': { title: 'ERKS Detail', subtitle: 'Employee wellness scores and analytics' }
            };

            document.getElementById('page-title').textContent = titles[tabName].title;
            document.getElementById('page-subtitle').textContent = titles[tabName].subtitle;

            // Load data for specific tabs
            if (tabName === 'overview') {
                // Initialize map if not already done
                setTimeout(() => {
                    if (!wellnessMap) {
                        initMap();
                        // Reload employees to show markers
                        loadDashboardData();
                    } else {
                        wellnessMap.invalidateSize();
                    }
                }, 100);
            } else if (tabName === 'erk') {
                loadEmployeeData();
                // Initialize ERK wellness map - use longer timeout to ensure container is visible
                setTimeout(() => {
                    if (!erkWellnessMap) {
                        initERKWellnessMap();
                    } else {
                        // Force map refresh
                        erkWellnessMap.invalidateSize();
                        // Refresh data to ensure markers are current
                        loadERKMapData();
                    }
                }, 300);
            }
        }

        // ========================================
        // LEAFLET MAP SETUP
        // ========================================
        let wellnessMap = null;
        let mapMarkers = [];
        let erkWellnessMap = null;
        let erkMapMarkers = [];

        function initMap() {
            if (wellnessMap) return; // Already initialized

            // Initialize Leaflet map centered on Indonesia
            wellnessMap = L.map('wellness-map').setView([-2.5489, 117.8500], 5);

            // Add OpenStreetMap tile layer
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(wellnessMap);
        }

        function updateMapMarkers(employees) {
            if (!wellnessMap) {
                initMap();
            }

            // Clear existing markers
            mapMarkers.forEach(marker => wellnessMap.removeLayer(marker));
            mapMarkers = [];

            if (!employees || employees.length === 0) return;

            const bounds = L.latLngBounds();

            employees.forEach(emp => {
                const status = emp.pattern?.type || 'B';
                const colorClass = status === 'A' ? 'marker-optimal' :
                                  status === 'B' ? 'marker-stable' :
                                  status === 'C' ? 'marker-warning' : 'marker-critical';

                const color = status === 'A' ? '#2ECC71' :
                             status === 'B' ? '#3498DB' :
                             status === 'C' ? '#F1C40F' : '#E74C3C';

                // Get coordinates from employee data or use default
                const lat = emp.coords?.[0] || -2.5489 + (Math.random() - 0.5) * 4;
                const lng = emp.coords?.[1] || 117.8500 + (Math.random() - 0.5) * 8;

                // Create custom icon
                const customIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div class="wellness-marker ${colorClass}" style="width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); background-color: ${color};"></div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });

                // Create marker with tooltip (hover) instead of popup (click)
                const marker = L.marker([lat, lng], { icon: customIcon })
                    .addTo(wellnessMap)
                    .bindTooltip(`
                        <div style="min-width: 180px;">
                            <h3 style="font-weight: bold; margin-bottom: 2px; color: #1e293b; font-size: 14px;">${emp.name}</h3>
                            <p style="font-size: 11px; color: #64748b; margin-bottom: 4px;">${emp.role || 'Employee'} - ${emp.site || 'Unknown'}</p>
                            <div style="display: flex; gap: 4px; margin-top: 6px;">
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">E</div>
                                    <div style="font-weight: bold; color: #2563EB; font-size: 11px;">${(emp.pillars?.E || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">R</div>
                                    <div style="font-weight: bold; color: #9333EA; font-size: 11px;">${(emp.pillars?.R || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">K</div>
                                    <div style="font-weight: bold; color: #2ECC71; font-size: 11px;">${(emp.pillars?.K || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">S</div>
                                    <div style="font-weight: bold; color: #f97316; font-size: 11px;">${(emp.pillars?.S || 0).toFixed(1)}</div>
                                </div>
                            </div>
                            <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid #e2e8f0;">
                                <span style="font-size: 10px; padding: 1px 6px; border-radius: 8px; color: white; background-color: ${color};">
                                    ${status === 'A' ? 'Optimal' : status === 'B' ? 'Stable' : status === 'C' ? 'Warning' : 'Critical'}
                                </span>
                            </div>
                        </div>
                    `, {
                        permanent: false,
                        direction: 'top',
                        opacity: 1,
                        className: 'custom-map-tooltip'
                    });

                mapMarkers.push(marker);
                bounds.extend([lat, lng]);
            });

            // Fit map to bounds if we have markers
            if (mapMarkers.length > 0) {
                wellnessMap.fitBounds(bounds, { padding: [50, 50] });
            }
        }

        // ========================================
        // ERK WELLNESS MAP FUNCTIONS
        // ========================================
        let erkMarkerClusterGroup = null;

        function initERKWellnessMap() {
            if (erkWellnessMap) return; // Already initialized

            const mapContainer = document.getElementById('erk-wellness-map');
            if (!mapContainer) {
                console.error('ERK map container not found');
                return;
            }

            // Ensure container has dimensions before initializing
            mapContainer.style.height = '100%';
            mapContainer.style.width = '100%';

            // Initialize Leaflet map centered on Indonesia
            erkWellnessMap = L.map('erk-wellness-map', {
                center: [-2.5489, 117.8500],
                zoom: 5,
                zoomControl: true,
                attributionControl: true
            });

            // Add OpenStreetMap tile layer
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(erkWellnessMap);

            // Initialize marker clustering for ERK map
            initERKMarkerClustering();

            // Load initial data
            loadERKMapData();

            // Force a resize after initialization to ensure proper rendering
            setTimeout(() => {
                erkWellnessMap.invalidateSize();
            }, 100);
        }

        // Initialize marker clustering for ERK map
        function initERKMarkerClustering() {
            if (erkMarkerClusterGroup) return;
            
            erkMarkerClusterGroup = L.markerClusterGroup({
                chunkedLoading: true,
                spiderfyOnMaxZoom: true,
                showCoverageOnHover: true,
                zoomToBoundsOnClick: true,
                maxClusterRadius: 80,
                iconCreateFunction: function(cluster) {
                    const childCount = cluster.getChildCount();
                    let c = ' marker-cluster-';
                    if (childCount < 10) {
                        c += 'small';
                    } else if (childCount < 50) {
                        c += 'medium';
                    } else {
                        c += 'large';
                    }
                    return new L.DivIcon({
                        html: '<div><span>' + childCount + '</span></div>',
                        className: 'marker-cluster' + c,
                        iconSize: new L.Point(40, 40)
                    });
                }
            });
        }

        async function loadERKMapData() {
            try {
                const response = await fetch('/api/dashboard-data');
                const data = await response.json();

                if (data.success) {
                    updateERKMapMarkers(data.employees);
                    // Update overlay stats
                    const sites = new Set(data.employees.map(e => e.site).filter(Boolean));
                    document.getElementById('erk-map-sites').textContent = sites.size || 1;
                    document.getElementById('erk-map-markers').textContent = data.employees.length || 0;
                }
            } catch (error) {
                console.error('Failed to load ERK map data:', error);
            }
        }

        function updateERKMapMarkers(employees) {
            if (!erkWellnessMap) {
                initERKWellnessMap();
            }

            // Clear existing markers
            erkMapMarkers.forEach(marker => erkWellnessMap.removeLayer(marker));
            erkMapMarkers = [];
            
            // Clear clustering layer if exists
            if (erkMarkerClusterGroup) {
                erkMarkerClusterGroup.clearLayers();
            }

            if (!employees || employees.length === 0) return;

            const bounds = L.latLngBounds();

            employees.forEach(emp => {
                const status = emp.pattern?.type || 'B';
                const colorClass = status === 'A' ? 'marker-optimal' :
                                  status === 'B' ? 'marker-stable' :
                                  status === 'C' ? 'marker-warning' : 'marker-critical';

                const color = status === 'A' ? '#2ECC71' :
                             status === 'B' ? '#3498DB' :
                             status === 'C' ? '#F1C40F' : '#E74C3C';

                // Get coordinates from employee data
                const lat = emp.coords?.[0] || -2.5489 + (Math.random() - 0.5) * 4;
                const lng = emp.coords?.[1] || 117.8500 + (Math.random() - 0.5) * 8;

                // Create custom icon (same as main map)
                const customIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div class="wellness-marker ${colorClass}" style="width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); background-color: ${color};"></div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });

                // Create marker with tooltip (hover) instead of popup (click)
                const marker = L.marker([lat, lng], { icon: customIcon })
                    .bindTooltip(`
                        <div style="min-width: 180px;">
                            <h3 style="font-weight: bold; margin-bottom: 2px; color: #1e293b; font-size: 14px;">${emp.name}</h3>
                            <p style="font-size: 11px; color: #64748b; margin-bottom: 4px;">${emp.role || 'Employee'} - ${emp.site || 'Unknown'}</p>
                            <div style="display: flex; gap: 4px; margin-top: 6px;">
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">E</div>
                                    <div style="font-weight: bold; color: #2563EB; font-size: 11px;">${(emp.pillars?.E || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">R</div>
                                    <div style="font-weight: bold; color: #9333EA; font-size: 11px;">${(emp.pillars?.R || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">K</div>
                                    <div style="font-weight: bold; color: #2ECC71; font-size: 11px;">${(emp.pillars?.K || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 9px; color: #94a3b8;">S</div>
                                    <div style="font-weight: bold; color: #f97316; font-size: 11px;">${(emp.pillars?.S || 0).toFixed(1)}</div>
                                </div>
                            </div>
                            <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid #e2e8f0;">
                                <span style="font-size: 10px; padding: 1px 6px; border-radius: 8px; color: white; background-color: ${color};">
                                    ${status === 'A' ? 'Optimal' : status === 'B' ? 'Stable' : status === 'C' ? 'Warning' : 'Critical'}
                                </span>
                            </div>
                        </div>
                    `, {
                        permanent: false,
                        direction: 'top',
                        opacity: 1,
                        className: 'custom-map-tooltip'
                    });

                // Always use clustering (same as main map)
                if (erkMarkerClusterGroup) {
                    erkMarkerClusterGroup.addLayer(marker);
                } else {
                    marker.addTo(erkWellnessMap);
                }
                
                erkMapMarkers.push(marker);
                bounds.extend([lat, lng]);
            });

            // Always add cluster group to map
            if (erkMarkerClusterGroup) {
                erkWellnessMap.addLayer(erkMarkerClusterGroup);
            }

            // Fit map to bounds if we have markers
            if (erkMapMarkers.length > 0) {
                erkWellnessMap.fitBounds(bounds, { padding: [50, 50] });
            }
        }

        // ========================================
        // SENSOR GRADE HELPER FUNCTIONS
        // ========================================
        function getTempGrade(temp) {
            // A: >=18 AND <23 (18-22.99...)
            // B: >=23 AND <26 (23-25.99...)
            // C: >=26 AND <30 (26-29.99...)
            // D: <18 OR >=30
            if (temp >= 18 && temp < 23) return 'A';
            if (temp >= 23 && temp < 26) return 'B';
            if (temp >= 26 && temp < 30) return 'C';
            return 'D';
        }

        function getNoiseGrade(noise) {
            // A: <60
            // B: >=60 AND <75 (60-74.99...)
            // C: >=75 AND <85 (75-84.99...)
            // D: >=85
            if (noise < 60) return 'A';
            if (noise >= 60 && noise < 75) return 'B';
            if (noise >= 75 && noise < 85) return 'C';
            return 'D';
        }

        function getAQIGrade(aqi) {
            // A: <51 (0-50.99...)
            // B: >=51 AND <76 (51-75.99...)
            // C: >=76 AND <100 (76-99.99...)
            // D: >=100
            if (aqi < 51) return 'A';
            if (aqi >= 51 && aqi < 76) return 'B';
            if (aqi >= 76 && aqi < 100) return 'C';
            return 'D';
        }

        function getOverallSensorGrade(temp, noise, aqi) {
            const tempGrade = getTempGrade(temp);
            const noiseGrade = getNoiseGrade(noise);
            const aqiGrade = getAQIGrade(aqi);
            // Return worst grade (D > C > B > A)
            const grades = [tempGrade, noiseGrade, aqiGrade];
            if (grades.includes('D')) return 'D';
            if (grades.includes('C')) return 'C';
            if (grades.includes('B')) return 'B';
            return 'A';
        }

        function updateSensorGradeDisplay(grade) {
            const gradeConfig = {
                'A': { label: 'Ideal', color: '#2ECC71', icon: 'check_circle', bg: 'bg-green-50 dark:bg-green-900/20' },
                'B': { label: 'Aman', color: '#3498DB', icon: 'shield', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                'C': { label: 'Waspada', color: '#F1C40F', icon: 'warning', bg: 'bg-yellow-50 dark:bg-yellow-900/20' },
                'D': { label: 'Bahaya', color: '#E74C3C', icon: 'error', bg: 'bg-red-50 dark:bg-red-900/20' }
            };
            const config = gradeConfig[grade];

            const iconEl = document.getElementById('sensor-grade-icon');
            if (iconEl) {
                iconEl.className = `w-16 h-16 rounded-2xl ${config.bg} flex items-center justify-center shadow-inner`;
                iconEl.innerHTML = `<span class="material-symbols-outlined text-3xl" style="color: ${config.color}">${config.icon}</span>`;
            }

            const labelEl = document.getElementById('sensor-grade-label');
            if (labelEl) {
                labelEl.innerHTML = `Grade <span style="color: ${config.color}">${grade}</span> - ${config.label}`;
            }
        }

        function calculateAndDisplayAverageGrade(employees) {
            // Calculate average env values from all employees
            const avgTemp = employees.reduce((sum, emp) => sum + (emp.env?.temp || 25), 0) / employees.length;
            const avgNoise = employees.reduce((sum, emp) => sum + (emp.env?.noise || 50), 0) / employees.length;
            const avgAQI = employees.reduce((sum, emp) => sum + (emp.env?.pollution || 30), 0) / employees.length;

            // Calculate overall grade
            const overallGrade = getOverallSensorGrade(avgTemp, avgNoise, avgAQI);
            updateSensorGradeDisplay(overallGrade);

            // Also update individual sensor badges
            const tempGrade = getTempGrade(avgTemp);
            const noiseGrade = getNoiseGrade(avgNoise);
            const aqiGrade = getAQIGrade(avgAQI);

            const gradeConfig = {
                'A': { label: 'Ideal', color: 'bg-green-100 text-green-800' },
                'B': { label: 'Aman', color: 'bg-blue-100 text-blue-800' },
                'C': { label: 'Waspada', color: 'bg-yellow-100 text-yellow-800' },
                'D': { label: 'Bahaya', color: 'bg-red-100 text-red-800' }
            };

            // Update temperature badge
            const tempConfig = gradeConfig[tempGrade];
            const trendEl = document.getElementById('temp-trend');
            if (trendEl) {
                trendEl.textContent = tempConfig.label;
                trendEl.className = `text-xs font-medium px-2 py-1 rounded-full ${tempConfig.color}`;
            }

            // Update noise badge
            const noiseConfig = gradeConfig[noiseGrade];
            const noiseStatusEl = document.getElementById('noise-status');
            if (noiseStatusEl) {
                noiseStatusEl.textContent = noiseConfig.label;
                noiseStatusEl.className = `text-xs font-medium px-2 py-1 rounded-full ${noiseConfig.color}`;
            }

            // Update AQI badge
            const aqiConfig = gradeConfig[aqiGrade];
            const aqiBadge = document.getElementById('aqi-badge');
            if (aqiBadge) {
                const icon = aqiGrade === 'A' ? 'check_circle' : aqiGrade === 'D' ? 'warning' : 'info';
                aqiBadge.innerHTML = `<span class="material-symbols-outlined text-[14px]">${icon}</span> <span id="aqi-status">${aqiConfig.label}</span>`;
                aqiBadge.className = `text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 ${aqiConfig.color}`;
            }

            // Update sensor values display
            const tempVal = document.getElementById('temp-value');
            const noiseVal = document.getElementById('noise-value');
            const aqiVal = document.getElementById('aqi-value');

            if (tempVal) tempVal.textContent = avgTemp.toFixed(1);
            if (noiseVal) noiseVal.textContent = Math.round(avgNoise);
            if (aqiVal) aqiVal.textContent = Math.round(avgAQI);

            // Check for Grade D/C alerts from average data
            checkAndAddAlertsFromAverage(avgTemp, avgNoise, avgAQI);
        }

        function checkAndAddAlertsFromAverage(avgTemp, avgNoise, avgAQI) {
            const tbody = document.getElementById('sensor-alerts');
            if (!tbody) return;

            // Calculate grades
            const tempGrade = getTempGrade(avgTemp);
            const noiseGrade = getNoiseGrade(avgNoise);
            const aqiGrade = getAQIGrade(avgAQI);

            // Only add alerts for Grade D (Danger) - WARNING (Grade C) is ignored
            if (tempGrade === 'D' || noiseGrade === 'D' || aqiGrade === 'D') {

                let alertHTML = '';
                const timestamp = new Date().toLocaleTimeString();

                // Grade D alerts (Danger) only
                if (tempGrade === 'D') {
                    const reason = avgTemp < 18 ? 'Too Cold' : 'Too Hot';
                    alertHTML += `<tr><td class="px-4 py-2 text-xs">${timestamp}</td><td class="px-4 py-2"><span class="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded font-bold">DANGER</span></td><td class="px-4 py-2">Avg Temperature ${avgTemp.toFixed(1)}°C - ${reason} (Grade D)</td></tr>`;
                }
                if (noiseGrade === 'D') {
                    alertHTML += `<tr><td class="px-4 py-2 text-xs">${timestamp}</td><td class="px-4 py-2"><span class="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded font-bold">DANGER</span></td><td class="px-4 py-2">Avg Noise Level ${Math.round(avgNoise)}dB - Hazardous (Grade D)</td></tr>`;
                }
                if (aqiGrade === 'D') {
                    alertHTML += `<tr><td class="px-4 py-2 text-xs">${timestamp}</td><td class="px-4 py-2"><span class="bg-red-100 text-red-800 text-xs px-2 py-0.5 rounded font-bold">DANGER</span></td><td class="px-4 py-2">Avg Air Quality Index ${Math.round(avgAQI)} - Unhealthy (Grade D)</td></tr>`;
                }

                // Grade C (Warning) is NOT added to Recent System Alerts

                if (alertHTML) {
                    if (tbody.innerHTML.includes('Waiting')) {
                        tbody.innerHTML = alertHTML;
                    } else {
                        tbody.insertAdjacentHTML('afterbegin', alertHTML);
                        // Keep only last 10 alerts
                        while (tbody.children.length > 10) {
                            tbody.removeChild(tbody.lastChild);
                        }
                    }
                }
            }
        }

        // ========================================
        // OVERVIEW TAB - Load Dashboard Data
        // ========================================
        async function loadDashboardData() {
            try {
                const response = await fetch('/api/dashboard-data');
                const data = await response.json();

                if (data.success) {
                    updateOverviewStats(data);
                    updateMapMarkers(data.employees);
                    updateSignals(data.employees);
                }
            } catch (error) {
                console.error('Failed to load dashboard data:', error);
            }
        }

        function updateOverviewStats(data) {
            if (data.employees && data.employees.length > 0) {
                // Calculate averages (scale 1-5)
                const avgE = data.employees.reduce((sum, emp) => sum + (emp.pillars?.E || 0), 0) / data.employees.length;
                const avgR = data.employees.reduce((sum, emp) => sum + (emp.pillars?.R || 0), 0) / data.employees.length;
                const avgK = data.employees.reduce((sum, emp) => sum + (emp.pillars?.K || 0), 0) / data.employees.length;
                const avgS = data.employees.reduce((sum, emp) => sum + (emp.pillars?.S || 0), 0) / data.employees.length;

                // Display score (1-5 scale)
                document.getElementById('energi-score').textContent = avgE.toFixed(1);
                document.getElementById('resiliensi-score').textContent = avgR.toFixed(1);
                document.getElementById('kepuasan-score').textContent = avgK.toFixed(1);
                document.getElementById('sensor-score').textContent = avgS.toFixed(1);

                // Convert to percentage for bar (1-5 → 0-100%)
                const barE = ((avgE - 1) / 4) * 100;
                const barR = ((avgR - 1) / 4) * 100;
                const barK = ((avgK - 1) / 4) * 100;
                const barS = ((avgS - 1) / 4) * 100;

                document.getElementById('energi-bar').style.width = barE + '%';
                document.getElementById('resiliensi-bar').style.width = barR + '%';
                document.getElementById('kepuasan-bar').style.width = barK + '%';
                document.getElementById('sensor-bar').style.width = barS + '%';

                // Update sensor grade badge
                let sensorGradeLabel = 'C';
                if (avgS >= 4.5) sensorGradeLabel = 'A';
                else if (avgS >= 3.5) sensorGradeLabel = 'B';
                else if (avgS >= 2.0) sensorGradeLabel = 'C';
                else sensorGradeLabel = 'D';

                const gradeLabels = { 'A': 'Ideal', 'B': 'Aman', 'C': 'Waspada', 'D': 'Bahaya' };
                const gradeColors = { 'A': 'bg-green-100 text-green-800', 'B': 'bg-blue-100 text-blue-800', 'C': 'bg-yellow-100 text-yellow-800', 'D': 'bg-red-100 text-red-800' };

                document.getElementById('sensor-grade-text').textContent = gradeLabels[sensorGradeLabel];
                document.getElementById('sensor-badge').className = `mb-1.5 px-2 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${gradeColors[sensorGradeLabel]}`;

                // Calculate and display average sensor grade from all employees
                calculateAndDisplayAverageGrade(data.employees);
            }
        }

        // Signal Management
        let previousSignalIds = new Set();
        let soundEnabled = true;

        function toggleSound() {
            soundEnabled = !soundEnabled;
            const icon = document.getElementById('sound-icon');
            icon.textContent = soundEnabled ? 'volume_up' : 'volume_off';
            icon.parentElement.classList.toggle('text-slate-400', !soundEnabled);
            icon.parentElement.classList.toggle('text-primary', soundEnabled);
        }

        function playAlertSound(type) {
            if (!soundEnabled) return;

            // Create audio context for beep sound
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);

                if (type === 'critical') {
                    // Urgent beep pattern
                    oscillator.frequency.value = 800;
                    gainNode.gain.value = 0.3;
                    oscillator.start();
                    oscillator.stop(audioContext.currentTime + 0.2);

                    // Second beep
                    setTimeout(() => {
                        const osc2 = audioContext.createOscillator();
                        const gain2 = audioContext.createGain();
                        osc2.connect(gain2);
                        gain2.connect(audioContext.destination);
                        osc2.frequency.value = 800;
                        gain2.gain.value = 0.3;
                        osc2.start();
                        osc2.stop(audioContext.currentTime + 0.2);
                    }, 250);
                } else if (type === 'warning') {
                    // Softer warning beep
                    oscillator.frequency.value = 500;
                    gainNode.gain.value = 0.2;
                    oscillator.start();
                    oscillator.stop(audioContext.currentTime + 0.15);
                }
            } catch (e) {
                console.log('Audio not supported');
            }
        }

        function showToast(message, type = 'info') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');

            // Colors aligned with signal cards
            const styles = {
                critical: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
                warning: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800',
                info: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
                success: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
            };

            const iconColors = {
                critical: 'text-red-500',
                warning: 'text-orange-500',
                info: 'text-blue-500',
                success: 'text-green-500'
            };

            const icons = {
                critical: 'error',
                warning: 'warning',
                info: 'info',
                success: 'check_circle'
            };

            toast.className = `${styles[type]} border px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 transform translate-y-10 opacity-0 transition-all duration-300 pointer-events-auto`;
            toast.innerHTML = `
                <span class="material-symbols-outlined text-sm ${iconColors[type]}">${icons[type]}</span>
                <span class="text-sm font-medium">${message}</span>
            `;

            container.appendChild(toast);

            // Animate in
            requestAnimationFrame(() => {
                toast.classList.remove('translate-y-10', 'opacity-0');
            });

            // Remove after 4 seconds
            setTimeout(() => {
                toast.classList.add('translate-y-10', 'opacity-0');
                setTimeout(() => toast.remove(), 300);
            }, 4000);
        }

        function getRelativeTime(timestamp) {
            if (!timestamp) return 'Just now';

            const now = new Date();
            const past = new Date(timestamp);
            const diffMs = now - past;
            const diffMins = Math.floor(diffMs / 60000);
            const diffHours = Math.floor(diffMs / 3600000);
            const diffDays = Math.floor(diffMs / 86400000);

            if (diffMins < 1) return 'Just now';
            if (diffMins < 60) return `${diffMins}m ago`;
            if (diffHours < 24) return `${diffHours}h ago`;
            return `${diffDays}d ago`;
        }

        function updateSignals(employees) {
            const container = document.getElementById('signals-container');
            const loadingEl = document.getElementById('signals-loading');
            const countEl = document.getElementById('signal-count');

            if (loadingEl) loadingEl.remove();

            if (!employees || employees.length === 0) {
                container.innerHTML = '<div class="text-center py-4 text-slate-500 text-sm">No signals</div>';
                countEl.classList.add('hidden');
                return;
            }

            // Get current signal IDs
            const currentSignalIds = new Set();

            // Generate signals from employees with critical/warning status
            const criticalEmps = employees.filter(emp => emp.pattern?.type === 'D');
            const warningEmps = employees.filter(emp => emp.pattern?.type === 'C');

            // Check for new signals
            criticalEmps.forEach(emp => {
                const signalId = `critical-${emp.id}`;
                currentSignalIds.add(signalId);
                if (!previousSignalIds.has(signalId)) {
                    // New critical signal!
                    playAlertSound('critical');
                    showToast(`Critical: ${emp.name} needs attention!`, 'critical');
                }
            });

            warningEmps.forEach(emp => {
                const signalId = `warning-${emp.id}`;
                currentSignalIds.add(signalId);
                if (!previousSignalIds.has(signalId)) {
                    // New warning signal
                    playAlertSound('warning');
                    showToast(`Warning: ${emp.name} showing stress`, 'warning');
                }
            });

            // Update previous IDs
            previousSignalIds = currentSignalIds;

            // Update count badge
            const totalSignals = criticalEmps.length + warningEmps.length;
            if (totalSignals > 0) {
                countEl.textContent = totalSignals;
                countEl.classList.remove('hidden');
            } else {
                countEl.classList.add('hidden');
            }

            let signalsHTML = '';

            // Critical signals
            criticalEmps.slice(0, 5).forEach((emp, index) => {
                const isNew = !previousSignalIds.has(`critical-${emp.id}`);
                const pulseClass = isNew ? 'animate-pulse' : '';
                const timestamp = emp.submitted_at || new Date().toISOString();

                signalsHTML += `
                    <div class="signal-card ${pulseClass} p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden group" data-signal-id="critical-${emp.id}">
                        <div class="flex justify-between items-start mb-1">
                            <div class="flex items-center gap-1.5">
                                <span class="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                                <h4 class="text-[10px] font-semibold text-red-600 dark:text-red-400 uppercase tracking-wide">Critical</h4>
                            </div>
                            <span class="text-[10px] font-medium text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded-full signal-time" data-timestamp="${timestamp}">
                                ${getRelativeTime(timestamp)}
                            </span>
                        </div>
                        <p class="text-xs text-slate-800 dark:text-slate-200 leading-tight mb-0.5">
                            <strong>${emp.name}</strong>
                            <span class="text-slate-500 font-normal">· ${emp.role}</span>
                        </p>
                        <p class="text-[10px] text-slate-500 flex items-center gap-1 mb-1.5">
                            <span class="material-symbols-outlined text-[12px]">location_on</span>
                            ${emp.site}
                        </p>
                        <div class="flex gap-1.5">
                            <span class="text-[9px] text-red-600 bg-red-50 dark:bg-red-900/30 px-1.5 py-0.5 rounded">E ${emp.pillars?.E?.toFixed(1) || '-'}</span>
                            <span class="text-[9px] text-red-600 bg-red-50 dark:bg-red-900/30 px-1.5 py-0.5 rounded">S ${emp.pillars?.S?.toFixed(1) || '-'}</span>
                        </div>
                    </div>
                `;
            });

            // Warning signals
            warningEmps.slice(0, 3).forEach((emp, index) => {
                const isNew = !previousSignalIds.has(`warning-${emp.id}`);
                const pulseClass = isNew ? 'animate-pulse' : '';
                const timestamp = emp.submitted_at || new Date().toISOString();

                signalsHTML += `
                    <div class="signal-card ${pulseClass} p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden group" data-signal-id="warning-${emp.id}">
                        <div class="flex justify-between items-start mb-1">
                            <div class="flex items-center gap-1.5">
                                <span class="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
                                <h4 class="text-[10px] font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wide">Warning</h4>
                            </div>
                            <span class="text-[10px] font-medium text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded-full signal-time" data-timestamp="${timestamp}">
                                ${getRelativeTime(timestamp)}
                            </span>
                        </div>
                        <p class="text-xs text-slate-800 dark:text-slate-200 leading-tight mb-0.5">
                            <strong>${emp.name}</strong>
                            <span class="text-slate-500 font-normal">· ${emp.role}</span>
                        </p>
                        <p class="text-[10px] text-slate-500 flex items-center gap-1">
                            <span class="material-symbols-outlined text-[12px]">location_on</span>
                            ${emp.site}
                        </p>
                    </div>
                `;
            });

            if (signalsHTML === '') {
                signalsHTML = `
                    <div class="p-6 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-center">
                        <div class="flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500 mb-2">
                            <span class="material-symbols-outlined text-2xl">check_circle</span>
                        </div>
                        <p class="text-sm font-medium text-slate-600 dark:text-slate-400">All Systems Normal</p>
                        <p class="text-xs text-slate-400 dark:text-slate-500 mt-1">No alerts at this time</p>
                    </div>
                `;

                // Show success toast if previously had signals
                if (previousSignalIds.size > 0) {
                    showToast('All systems back to normal', 'success');
                }
            }

            container.innerHTML = signalsHTML;
        }

        // Update relative times every minute
        setInterval(() => {
            document.querySelectorAll('.signal-time').forEach(el => {
                const timestamp = el.getAttribute('data-timestamp');
                el.textContent = getRelativeTime(timestamp);
            });
        }, 60000);

        // ========================================
        // SENSOR TAB - WebSocket
        // ========================================
        const socket = io('/sensor');
        const sensorHistory = [];

        socket.on('connect', function() {
            console.log('Connected to sensor stream');
            socket.emit('start_stream');
        });

        function updateSensorValues(data) {
            // Temperature
            document.getElementById('temp-value').textContent = data.temperature;
            // Update temp trend badge
            const tempGrade = getTempGrade(data.temperature);
            const tempGradeConfig = {
                'A': { label: 'Ideal', color: 'bg-green-100 text-green-800' },
                'B': { label: 'Aman', color: 'bg-blue-100 text-blue-800' },
                'C': { label: 'Waspada', color: 'bg-yellow-100 text-yellow-800' },
                'D': { label: 'Bahaya', color: 'bg-red-100 text-red-800' }
            };
            const tempConfig = tempGradeConfig[tempGrade];
            const trendEl = document.getElementById('temp-trend');
            trendEl.textContent = tempConfig.label;
            trendEl.className = `text-xs font-medium px-2 py-1 rounded-full ${tempConfig.color}`;

            // Noise
            document.getElementById('noise-value').textContent = data.noise;
            const noiseGrade = getNoiseGrade(data.noise);
            const noiseConfig = tempGradeConfig[noiseGrade];
            const noiseStatusEl = document.getElementById('noise-status');
            noiseStatusEl.textContent = noiseConfig.label;
            noiseStatusEl.className = `text-xs font-medium px-2 py-1 rounded-full ${noiseConfig.color}`;

            // AQI
            document.getElementById('aqi-value').textContent = data.aqi;
            const aqiGrade = getAQIGrade(data.aqi);
            const aqiConfig = tempGradeConfig[aqiGrade];
            const aqiBadge = document.getElementById('aqi-badge');
            aqiBadge.innerHTML = `<span class="material-symbols-outlined text-[14px]">${aqiGrade === 'A' ? 'check_circle' : aqiGrade === 'D' ? 'warning' : 'info'}</span> <span id="aqi-status">${aqiConfig.label}</span>`;
            aqiBadge.className = `text-xs font-medium px-2 py-1 rounded-full flex items-center gap-1 ${aqiConfig.color}`;

            // Update AQI circle color
            const gradeColors = { 'A': '#2ECC71', 'B': '#3498DB', 'C': '#F1C40F', 'D': '#E74C3C' };
            let offset = 125.6 - (data.aqi / 200) * 125.6;
            if (offset < 0) offset = 0;
            document.getElementById('aqi-circle').setAttribute('stroke', gradeColors[aqiGrade]);
            document.getElementById('aqi-circle').setAttribute('stroke-dashoffset', offset);

            // Calculate and update overall sensor grade
            const overallGrade = getOverallSensorGrade(data.temperature, data.noise, data.aqi);
            updateSensorGradeDisplay(overallGrade);
        }

        function addSensorAlert(data) {
            const tbody = document.getElementById('sensor-alerts');

            // Calculate grades for each indicator
            const tempGrade = getTempGrade(data.temperature);
            const noiseGrade = getNoiseGrade(data.noise);
            const aqiGrade = getAQIGrade(data.aqi);

            // Only check for Grade D (Danger) alerts - WARNING (Grade C) is ignored
            let alertHTML = '';
            const timestamp = data.timestamp || new Date().toLocaleTimeString();

            if (tempGrade === 'D') {
                const reason = data.temperature < 18 ? 'Too Cold' : 'Too Hot';
                alertHTML += `<tr><td class="px-3 py-1.5 text-[10px]">${timestamp}</td><td class="px-3 py-1.5"><span class="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 rounded font-bold">DANGER</span></td><td class="px-3 py-1.5 text-[10px]">Temperature ${data.temperature}°C - ${reason} (Grade D)</td></tr>`;
            }
            if (noiseGrade === 'D') {
                alertHTML += `<tr><td class="px-3 py-1.5 text-[10px]">${timestamp}</td><td class="px-3 py-1.5"><span class="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 rounded font-bold">DANGER</span></td><td class="px-3 py-1.5 text-[10px]">Noise Level ${data.noise}dB - Hazardous (Grade D)</td></tr>`;
            }
            if (aqiGrade === 'D') {
                alertHTML += `<tr><td class="px-3 py-1.5 text-[10px]">${timestamp}</td><td class="px-3 py-1.5"><span class="bg-red-100 text-red-800 text-[10px] px-1.5 py-0.5 rounded font-bold">DANGER</span></td><td class="px-3 py-1.5 text-[10px]">Air Quality Index ${data.aqi} - Unhealthy (Grade D)</td></tr>`;
            }

            // Grade C (Warning) is NOT added to Recent System Alerts - only Grade D

            if (alertHTML && tbody.innerHTML.includes('Waiting')) {
                tbody.innerHTML = alertHTML;
            } else if (alertHTML) {
                tbody.insertAdjacentHTML('afterbegin', alertHTML);
                // Keep only last 10 alerts
                while (tbody.children.length > 10) {
                    tbody.removeChild(tbody.lastChild);
                }
            }
        }

        // ========================================
        // SENSOR CHART - Live Environmental Fluctuations (Chart.js)
        // ========================================
        let sensorChart = null;
        const maxDataPoints = 60;

        function initSensorChart() {
            const ctx = document.getElementById('sensorChart');
            if (!ctx) return;

            // Check for dark mode
            const isDark = document.documentElement.classList.contains('dark');
            const gridColor = isDark ? '#334155' : '#e2e8f0';
            const textColor = isDark ? '#94a3b8' : '#64748b';

            sensorChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [
                        {
                            label: 'Temperature',
                            data: [],
                            originalData: [], // Store original values for tooltip
                            borderColor: '#f97316',
                            backgroundColor: 'rgba(249, 115, 22, 0.1)',
                            yAxisID: 'y',
                            tension: 0.4,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            borderWidth: 2,
                            fill: true
                        },
                        {
                            label: 'Noise',
                            data: [],
                            originalData: [],
                            borderColor: '#3b82f6',
                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                            yAxisID: 'y',
                            tension: 0.4,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            borderWidth: 2,
                            fill: true
                        },
                        {
                            label: 'AQI',
                            data: [],
                            originalData: [],
                            borderColor: '#22c55e',
                            backgroundColor: 'rgba(34, 197, 94, 0.1)',
                            yAxisID: 'y',
                            tension: 0.4,
                            pointRadius: 0,
                            pointHoverRadius: 6,
                            borderWidth: 2,
                            fill: true
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: isDark ? '#1e293b' : '#ffffff',
                            titleColor: isDark ? '#f1f5f9' : '#1e293b',
                            bodyColor: isDark ? '#cbd5e1' : '#475569',
                            borderColor: isDark ? '#334155' : '#e2e8f0',
                            borderWidth: 1,
                            padding: 12,
                            cornerRadius: 8,
                            titleFont: { family: 'Inter', size: 13, weight: '600' },
                            bodyFont: { family: 'Inter', size: 12 },
                            displayColors: true,
                            boxPadding: 4,
                            callbacks: {
                                label: function(context) {
                                    let label = context.dataset.label || '';
                                    if (label) {
                                        label += ': ';
                                    }
                                    // Show original value from stored originalData
                                    const dataIndex = context.dataIndex;
                                    const originalValue = context.dataset.originalData[dataIndex];
                                    if (originalValue !== undefined) {
                                        if (context.dataset.label === 'Temperature') {
                                            label += originalValue.toFixed(1) + '°C';
                                        } else if (context.dataset.label === 'Noise') {
                                            label += Math.round(originalValue) + ' dB';
                                        } else {
                                            label += Math.round(originalValue);
                                        }
                                    }
                                    return label;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: {
                                color: gridColor,
                                drawBorder: false
                            },
                            ticks: {
                                color: textColor,
                                maxTicksLimit: 8,
                                maxRotation: 0
                            }
                        },
                        'y': {
                            type: 'linear',
                            display: true,
                            position: 'left',
                            min: 0,
                            max: 100,
                            grid: {
                                color: gridColor,
                                drawBorder: false
                            },
                            ticks: {
                                color: textColor,
                                maxTicksLimit: 6,
                                callback: function(value) {
                                    return value;
                                }
                            },
                            title: {
                                display: true,
                                text: '',
                                color: textColor,
                                font: {
                                    size: 11
                                }
                            }
                        }
                    },
                    animation: {
                        duration: 0
                    }
                }
            });
        }

        function updateChart(data) {
            if (!sensorChart) return;

            // Normalisasi nilai ke skala 0-100 untuk tampilan yang lebih rapi
            // Temp: 0-50°C → 0-100% (fokus pada range 20-35°C)
            // Noise: 30-120dB → 0-100%
            // AQI: 0-200 → 0-100%
            const normalizedTemp = Math.min(100, Math.max(0, (data.temperature / 50) * 100));
            const normalizedNoise = Math.min(100, Math.max(0, ((data.noise - 30) / 90) * 100));
            const normalizedAQI = Math.min(100, Math.max(0, (data.aqi / 200) * 100));

            // Add new data (normalized for display)
            sensorChart.data.labels.push(data.timestamp);
            sensorChart.data.datasets[0].data.push(normalizedTemp);
            sensorChart.data.datasets[1].data.push(normalizedNoise);
            sensorChart.data.datasets[2].data.push(normalizedAQI);

            // Store original values for tooltip
            sensorChart.data.datasets[0].originalData.push(data.temperature);
            sensorChart.data.datasets[1].originalData.push(data.noise);
            sensorChart.data.datasets[2].originalData.push(data.aqi);

            // Keep only last N points
            if (sensorChart.data.labels.length > maxDataPoints) {
                sensorChart.data.labels.shift();
                sensorChart.data.datasets[0].data.shift();
                sensorChart.data.datasets[1].data.shift();
                sensorChart.data.datasets[2].data.shift();
                sensorChart.data.datasets[0].originalData.shift();
                sensorChart.data.datasets[1].originalData.shift();
                sensorChart.data.datasets[2].originalData.shift();
            }

            sensorChart.update('none'); // Update without animation for smooth real-time feel
        }

        // Handle sensor data updates (values, alerts, chart, signal strength)
        socket.on('sensor_data', function(data) {
            updateSensorValues(data);
            addSensorAlert(data);
            updateChart(data);
        });

        // Handle new employee submission - trigger signal update
        socket.on('new_employee_submission', function(data) {
            console.log('New employee submission:', data);

            // Show toast notification
            const emp = data.employee;
            const patternType = emp.pattern?.type;

            if (patternType === 'D') {
                playAlertSound('critical');
                showToast(`New Critical: ${emp.name} at ${emp.site}`, 'critical');
            } else if (patternType === 'C') {
                playAlertSound('warning');
                showToast(`New Warning: ${emp.name} at ${emp.site}`, 'warning');
            } else {
                showToast(`New submission: ${emp.name}`, 'success');
            }

            // Refresh dashboard data
            loadDashboardData();
        });

        // ========================================
        // ERK TAB - Employee Data
        // ========================================
        async function loadEmployeeData() {
            // Keep skeletons visible until data loads, or restore them if container is empty
            const container = document.getElementById('erk-list');
            if (!container.querySelector('.skeleton')) {
                // Restore skeletons if needed (e.g. on manual refresh)
                // This part is handled by the initial HTML, but if we need to re-show them:
                // container.innerHTML = ... (skeleton HTML)
            }

            try {
                const response = await fetch('/api/dashboard-data');
                const data = await response.json();

                if (data.success) {
                    // Store all employees for filtering
                    allEmployees = data.employees || [];
                    
                    // Apply current filters
                    applyFilters();
                }
            } catch (error) {
                console.error('Failed to load employee data:', error);
                container.innerHTML = '<div class="col-span-full text-center py-8 text-critical">Failed to load data</div>';
            }
        }

        function updateERKSummary(data) {
            const employees = data.employees || [];
            const summary = data.risk_summary || {};

            document.getElementById('erk-total').textContent = summary.total || employees.length || 0;
            document.getElementById('erk-completed').textContent = employees.length || 0;
            document.getElementById('erk-attention').textContent = (summary.critical || 0) + (summary.warning || 0);

            if (employees.length > 0) {
                const avgScore = employees.reduce((sum, emp) => sum + (emp.ovr || 0), 0) / employees.length;
                document.getElementById('erk-avg').textContent = avgScore.toFixed(1);
            } else {
                document.getElementById('erk-avg').textContent = '0.0';
            }
        }

        function renderEmployeeList(employees) {
            const container = document.getElementById('erk-list');

            if (!employees || employees.length === 0) {
                container.innerHTML = '<div class="col-span-full text-center py-8 text-slate-500">No employee data available</div>';
                return;
            }

            container.innerHTML = employees.map(emp => createEmployeeCard(emp)).join('');

            // Add accordion behavior - close others when one opens
            const details = container.querySelectorAll('.erk-card');
            details.forEach(detail => {
                detail.addEventListener('toggle', function() {
                    if (this.open) {
                        details.forEach(other => {
                            if (other !== this && other.open) {
                                other.open = false;
                            }
                        });
                    }
                });
            });
        }

        function createEmployeeCard(emp) {
            const initials = emp.name ? emp.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
            const status = emp.pattern?.type || 'B';

            const statusConfig = {
                'A': { color: 'bg-green-500', text: 'text-green-600', label: 'Optimal', badge: 'bg-green-500 text-white' },
                'B': { color: 'bg-blue-500', text: 'text-blue-600', label: 'Stable', badge: 'bg-blue-500 text-white' },
                'C': { color: 'bg-yellow-500', text: 'text-yellow-600', label: 'Warning', badge: 'bg-orange-500 text-white' },
                'D': { color: 'bg-red-500', text: 'text-red-600', label: 'Critical', badge: 'bg-red-500 text-white' }
            };

            const config = statusConfig[status] || statusConfig['B'];
            const pillars = emp.pillars || { E: 0, R: 0, K: 0, S: 0 };
            const ovr = emp.ovr || 0;
            const rating = Math.round(ovr / 20);
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                stars += i <= rating ?
                    '<span class="material-symbols-outlined text-warning text-sm">star</span>' :
                    '<span class="material-symbols-outlined text-slate-300 text-sm">star</span>';
            }

            return `
                <details class="erk-card group bg-surface-light dark:bg-surface-dark rounded-lg border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden transition-all duration-300" data-emp-id="${emp.id || emp.name}">
                    <summary class="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div class="flex items-center gap-2 flex-1 min-w-0">
                            <div class="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold flex-shrink-0 text-xs">${initials}</div>
                            <div class="min-w-0 flex-1">
                                <h3 class="text-xs font-bold text-slate-900 dark:text-white truncate">${emp.name || 'Unknown'}</h3>
                                <p class="text-[10px] text-slate-500">${emp.role || 'Employee'}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-2 flex-shrink-0 ml-2">
                            <div class="flex flex-col items-end">
                                <span class="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-0.5">ERKS</span>
                                <div class="flex items-center gap-1">
                                    <span class="w-1.5 h-1.5 rounded-full ${config.color} ${status === 'D' ? 'animate-pulse' : ''}"></span>
                                    <span class="text-[10px] font-bold ${config.text}">${config.label}</span>
                                </div>
                            </div>
                            <div class="w-6 h-6 rounded-md ${config.badge} flex items-center justify-center font-bold text-[10px] shadow-md">${status}</div>
                            <span class="material-symbols-outlined text-slate-400 transform group-open:rotate-180 transition-transform text-base">expand_more</span>
                        </div>
                    </summary>
                    <div class="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                        <!-- Location & Stars -->
                        <div class="flex items-center justify-between mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                            <div class="flex items-center gap-1 text-slate-600 dark:text-slate-300 text-[10px]">
                                <span class="material-symbols-outlined text-xs text-slate-400">location_on</span>
                                <span class="truncate max-w-[100px]">${emp.site || 'Unknown'}</span>
                            </div>
                            <div class="flex items-center gap-0.5">${stars}</div>
                        </div>
                        <!-- Pillars - Horizontal Layout (ERKS) -->
                        <div class="grid grid-cols-4 gap-2">
                            <div class="flex flex-col items-center">
                                <h4 class="text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-0.5">
                                    <span class="material-symbols-outlined text-primary text-sm">bolt</span> E
                                </h4>
                                <div class="w-14 h-14 relative">
                                    <svg class="circular-chart text-primary w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#2563EB" stroke-dasharray="${(pillars.E / 5) * 100}, 100"></path>
                                        <text class="percentage" x="18" y="20.35" style="font-size: 0.5rem; font-weight: 600;">${pillars.E.toFixed(1)}</text>
                                    </svg>
                                </div>
                            </div>
                            <div class="flex flex-col items-center">
                                <h4 class="text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-0.5">
                                    <span class="material-symbols-outlined text-purple-600 text-sm">psychology</span> R
                                </h4>
                                <div class="w-14 h-14 relative">
                                    <svg class="circular-chart text-purple-600 w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#9333EA" stroke-dasharray="${(pillars.R / 5) * 100}, 100"></path>
                                        <text class="percentage" x="18" y="20.35" style="font-size: 0.5rem; font-weight: 600;">${pillars.R.toFixed(1)}</text>
                                    </svg>
                                </div>
                            </div>
                            <div class="flex flex-col items-center">
                                <h4 class="text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-0.5">
                                    <span class="material-symbols-outlined text-accent text-sm">sentiment_satisfied_alt</span> K
                                </h4>
                                <div class="w-14 h-14 relative">
                                    <svg class="circular-chart text-accent w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#2ECC71" stroke-dasharray="${(pillars.K / 5) * 100}, 100"></path>
                                        <text class="percentage" x="18" y="20.35" style="font-size: 0.5rem; font-weight: 600;">${pillars.K.toFixed(1)}</text>
                                    </svg>
                                </div>
                            </div>
                            <div class="flex flex-col items-center">
                                <h4 class="text-[10px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-0.5">
                                    <span class="material-symbols-outlined text-orange-500 text-sm">sensors</span> S
                                </h4>
                                <div class="w-14 h-14 relative">
                                    <svg class="circular-chart text-orange-500 w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#f97316" stroke-dasharray="${(pillars.S / 5) * 100}, 100"></path>
                                        <text class="percentage" x="18" y="20.35" style="font-size: 0.5rem; font-weight: 600;">${pillars.S.toFixed(1)}</text>
                                    </svg>
                                </div>
                            </div>
                        </div>
                    </div>
                </details>
            `;
        }

        // ========================================
        // INITIALIZATION
        // ========================================
        document.addEventListener('DOMContentLoaded', function() {
            // Initialize pattern filters
            initPatternFilters();
            
            // Initialize sensor chart
            initSensorChart();

            // Check for hash in URL and switch to appropriate tab
            const hash = window.location.hash.replace('#', '');
            if (hash && ['overview', 'sensor', 'erk'].includes(hash)) {
                switchTab(hash);
            } else {
                // Default: initialize map for overview
                setTimeout(() => {
                    initMap();
                    initMarkerClustering();
                    loadDashboardData();
                }, 100);
            }

            // Refresh data every 30 seconds
            setInterval(loadDashboardData, 30000);
        });

        // Cleanup
        window.addEventListener('beforeunload', function() {
            socket.emit('stop_stream');
        });


        // ========================================
        // ENHANCED MAP FEATURES
        // ========================================
        let markerClusterGroup = null;
        let isClusteringEnabled = true;

        // Initialize marker clustering
        function initMarkerClustering() {
            if (markerClusterGroup) return;
            
            markerClusterGroup = L.markerClusterGroup({
                chunkedLoading: true,
                spiderfyOnMaxZoom: true,
                showCoverageOnHover: true,
                zoomToBoundsOnClick: true,
                maxClusterRadius: 80,
                iconCreateFunction: function(cluster) {
                    const childCount = cluster.getChildCount();
                    let c = ' marker-cluster-';
                    if (childCount < 10) {
                        c += 'small';
                    } else if (childCount < 50) {
                        c += 'medium';
                    } else {
                        c += 'large';
                    }
                    return new L.DivIcon({
                        html: '<div><span>' + childCount + '</span></div>',
                        className: 'marker-cluster' + c,
                        iconSize: new L.Point(40, 40)
                    });
                }
            });
        }


        // Override updateMapMarkers to support clustering
        const originalUpdateMapMarkers = updateMapMarkers;
        updateMapMarkers = function(employees) {
            if (!wellnessMap) {
                initMap();
            }

            // Clear existing markers
            mapMarkers.forEach(marker => wellnessMap.removeLayer(marker));
            mapMarkers = [];
            
            // Clear clustering layer if exists
            if (markerClusterGroup) {
                markerClusterGroup.clearLayers();
            }

            if (!employees || employees.length === 0) return;

            const bounds = L.latLngBounds();

            employees.forEach(emp => {
                const status = emp.pattern?.type || 'B';
                const colorClass = status === 'A' ? 'marker-optimal' :
                                  status === 'B' ? 'marker-stable' :
                                  status === 'C' ? 'marker-warning' : 'marker-critical';

                const color = status === 'A' ? '#2ECC71' :
                             status === 'B' ? '#3498DB' :
                             status === 'C' ? '#F1C40F' : '#E74C3C';

                const lat = emp.coords?.[0] || -2.5489 + (Math.random() - 0.5) * 4;
                const lng = emp.coords?.[1] || 117.8500 + (Math.random() - 0.5) * 8;

                const customIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div class="wellness-marker ${colorClass}" style="width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); background-color: ${color};"></div>`,
                    iconSize: [20, 20],
                    iconAnchor: [10, 10]
                });

                const marker = L.marker([lat, lng], { icon: customIcon })
                    .bindPopup(`
                        <div style="min-width: 200px;">
                            <h3 style="font-weight: bold; margin-bottom: 5px; color: #1e293b;">${emp.name}</h3>
                            <p style="font-size: 12px; color: #64748b; margin-bottom: 5px;">${emp.role || 'Employee'} - ${emp.site || 'Unknown'}</p>
                            <div style="display: flex; gap: 8px; margin-top: 10px;">
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 10px; color: #94a3b8;">E</div>
                                    <div style="font-weight: bold; color: #2563EB; font-size: 12px;">${(emp.pillars?.E || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 10px; color: #94a3b8;">R</div>
                                    <div style="font-weight: bold; color: #9333EA; font-size: 12px;">${(emp.pillars?.R || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 10px; color: #94a3b8;">K</div>
                                    <div style="font-weight: bold; color: #2ECC71; font-size: 12px;">${(emp.pillars?.K || 0).toFixed(1)}</div>
                                </div>
                                <div style="text-align: center; flex: 1;">
                                    <div style="font-size: 10px; color: #94a3b8;">S</div>
                                    <div style="font-weight: bold; color: #f97316; font-size: 12px;">${(emp.pillars?.S || 0).toFixed(1)}</div>
                                </div>
                            </div>
                            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0;">
                                <span style="font-size: 11px; padding: 2px 8px; border-radius: 12px; color: white; background-color: ${color};">
                                    ${status === 'A' ? 'Optimal' : status === 'B' ? 'Stable' : status === 'C' ? 'Warning' : 'Critical'}
                                </span>
                            </div>
                        </div>
                    `);

                // Always use clustering
                if (markerClusterGroup) {
                    markerClusterGroup.addLayer(marker);
                } else {
                    marker.addTo(wellnessMap);
                }
                
                mapMarkers.push(marker);
                bounds.extend([lat, lng]);
            });

            // Always add cluster group to map
            if (markerClusterGroup) {
                wellnessMap.addLayer(markerClusterGroup);
            }

            // Fit map to bounds if we have markers
            if (mapMarkers.length > 0) {
                wellnessMap.fitBounds(bounds, { padding: [50, 50] });
            }
        };

        // ========================================
        // EXPORT & REPORTING FUNCTIONS
        // ========================================
        
        // Loading indicator management
        function showLoadingOverlay(message = 'Generating export...') {
            let overlay = document.getElementById('export-loading-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'export-loading-overlay';
                overlay.className = 'fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] transition-opacity duration-300';
                overlay.innerHTML = `
                    <div class="bg-white dark:bg-slate-800 rounded-xl shadow-2xl p-6 flex flex-col items-center gap-4 min-w-[200px]">
                        <div class="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <span id="export-loading-message" class="text-sm font-medium text-slate-700 dark:text-slate-200">${message}</span>
                    </div>
                `;
                document.body.appendChild(overlay);
            } else {
                document.getElementById('export-loading-message').textContent = message;
                overlay.classList.remove('opacity-0', 'pointer-events-none');
            }
        }

        function hideLoadingOverlay() {
            const overlay = document.getElementById('export-loading-overlay');
            if (overlay) {
                overlay.classList.add('opacity-0', 'pointer-events-none');
                setTimeout(() => overlay.remove(), 300);
            }
        }

        function toggleExportMenu() {
            const menu = document.getElementById('export-menu');
            menu.classList.toggle('hidden');
        }

        // Close export menu when clicking outside
        document.addEventListener('click', function(event) {
            const dropdown = document.getElementById('export-dropdown');
            const menu = document.getElementById('export-menu');
            if (dropdown && !dropdown.contains(event.target)) {
                menu?.classList.add('hidden');
            }
        });

        // Helper function to escape CSV values properly
        function escapeCSV(value) {
            if (value === null || value === undefined) return '';
            const str = String(value);
            // If value contains comma, quote, or newline, wrap in quotes and escape quotes
            if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
                return '"' + str.replace(/"/g, '""') + '"';
            }
            return str;
        }

        // Format date consistently
        function formatExportDate(dateString) {
            if (!dateString) return 'N/A';
            const date = new Date(dateString);
            if (isNaN(date.getTime())) return dateString;
            return date.toLocaleString('en-US', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            });
        }

        // Get filter information for export metadata
        function getFilterInfo() {
            const filters = [];
            if (currentPatternFilter && currentPatternFilter !== 'all') {
                const patternLabels = { 'A': 'Optimal', 'B': 'Stable', 'C': 'Warning', 'D': 'Critical' };
                filters.push(`Pattern: ${patternLabels[currentPatternFilter] || currentPatternFilter}`);
            }
            return filters.length > 0 ? filters.join(' | ') : 'None (All Data)';
        }

        // Generate filename with timestamp
        function generateFilename(baseName, extension) {
            const now = new Date();
            const timestamp = now.toISOString().slice(0, 19).replace(/[:T]/g, '-');
            return `${baseName}_${timestamp}.${extension}`;
        }

        // Calculate summary statistics
        function calculateExportStats(employees) {
            if (!employees || employees.length === 0) return null;
            
            const total = employees.length;
            const critical = employees.filter(e => e.pattern?.type === 'D').length;
            const warning = employees.filter(e => e.pattern?.type === 'C').length;
            const stable = employees.filter(e => e.pattern?.type === 'B').length;
            const optimal = employees.filter(e => e.pattern?.type === 'A').length;
            const atRisk = employees.filter(e => e.has_risk).length;
            
            const avgOVR = employees.reduce((sum, e) => sum + (e.ovr || 0), 0) / total;
            const avgE = employees.reduce((sum, e) => sum + (e.pillars?.E || 0), 0) / total;
            const avgR = employees.reduce((sum, e) => sum + (e.pillars?.R || 0), 0) / total;
            const avgK = employees.reduce((sum, e) => sum + (e.pillars?.K || 0), 0) / total;
            const avgS = employees.reduce((sum, e) => sum + (e.pillars?.S || 0), 0) / total;
            const avgTemp = employees.reduce((sum, e) => sum + (e.env?.temp || 25), 0) / total;
            const avgNoise = employees.reduce((sum, e) => sum + (e.env?.noise || 50), 0) / total;
            const avgAQI = employees.reduce((sum, e) => sum + (e.env?.pollution || 30), 0) / total;
            
            return {
                total, critical, warning, stable, optimal, atRisk,
                avgOVR, avgE, avgR, avgK, avgS, avgTemp, avgNoise, avgAQI
            };
        }

        async function exportToCSV() {
            // Validate data exists
            if (!allEmployees || allEmployees.length === 0) {
                showToast('No data available to export. Please ensure employee data is loaded.', 'warning');
                return;
            }

            showLoadingOverlay('Generating CSV export...');
            
            // Use setTimeout to allow UI to update before processing
            await new Promise(resolve => setTimeout(resolve, 100));

            try {
                const timestamp = new Date().toISOString();
                const stats = calculateExportStats(allEmployees);
                const filterInfo = getFilterInfo();

                // Metadata rows
                const metadata = [
                    ['Geo-Environmental Intelligence Employee Wellness Report'],
                    ['Generated:', formatExportDate(timestamp)],
                    ['Total Records:', allEmployees.length],
                    ['Applied Filters:', filterInfo],
                    [''] // Empty row before headers
                ];

                // Descriptive column headers
                const headers = [
                    'Employee ID',
                    'Full Name',
                    'Job Role',
                    'Site Location',
                    'Position',
                    'Energy Score (E)',
                    'Resilience Score (R)',
                    'Kepuasan Score (K)',
                    'Sensor Score (S)',
                    'Pattern Type',
                    'Pattern Description',
                    'OVR Score (1-5)',
                    'Well-being Percentage',
                    'Risk Status',
                    'Alert Count',
                    'Submission Date',
                    'Temperature (°C)',
                    'Noise Level (dB)',
                    'Air Quality Index'
                ];

                // Data rows with proper formatting
                const dataRows = allEmployees.map(emp => [
                    emp.id || '',
                    emp.name || 'Unknown',
                    emp.role || 'N/A',
                    emp.site || 'N/A',
                    emp.position || 'N/A',
                    (emp.pillars?.E || 0).toFixed(2),
                    (emp.pillars?.R || 0).toFixed(2),
                    (emp.pillars?.K || 0).toFixed(2),
                    (emp.pillars?.S || 0).toFixed(2),
                    emp.pattern?.type || 'N/A',
                    emp.pattern?.label || 'N/A',
                    (emp.ovr || 0).toFixed(2),
                    `${(emp.wellbeing?.percentage || 0).toFixed(1)}%`,
                    emp.has_risk ? 'At Risk' : 'Normal',
                    emp.alerts?.length || 0,
                    formatExportDate(emp.submitted_at),
                    (emp.env?.temp || 0).toFixed(1),
                    Math.round(emp.env?.noise || 0),
                    Math.round(emp.env?.pollution || 0)
                ]);

                // Summary statistics rows
                const summaryRows = [
                    [''],
                    ['Summary Statistics'],
                    ['Total Employees:', stats.total],
                    ['Optimal (A):', stats.optimal],
                    ['Stable (B):', stats.stable],
                    ['Warning (C):', stats.warning],
                    ['Critical (D):', stats.critical],
                    ['At Risk:', stats.atRisk],
                    [''],
                    ['Average OVR Score:', stats.avgOVR.toFixed(2)],
                    ['Average Energy (E):', stats.avgE.toFixed(2)],
                    ['Average Resilience (R):', stats.avgR.toFixed(2)],
                    ['Average Kepuasan (K):', stats.avgK.toFixed(2)],
                    ['Average Sensor (S):', stats.avgS.toFixed(2)],
                    [''],
                    ['Average Temperature:', stats.avgTemp.toFixed(1) + ' °C'],
                    ['Average Noise:', Math.round(stats.avgNoise) + ' dB'],
                    ['Average AQI:', Math.round(stats.avgAQI)]
                ];

                // Combine all rows
                const allRows = [...metadata, headers, ...dataRows, ...summaryRows];
                
                // Escape and join rows
                const csvContent = allRows.map(row => 
                    row.map(cell => escapeCSV(cell)).join(',')
                ).join('\r\n');

                // Add UTF-8 BOM for Excel compatibility
                const BOM = '\uFEFF';
                const finalContent = BOM + csvContent;

                downloadFile(finalContent, generateFilename('geovibes-wellness-report', 'csv'), 'text/csv;charset=utf-8');
                showToast(`CSV exported successfully: ${allEmployees.length} records`, 'success');
                toggleExportMenu();
            } catch (error) {
                console.error('CSV export error:', error);
                showToast('Failed to generate CSV export. Please try again.', 'critical');
            } finally {
                hideLoadingOverlay();
            }
        }

        async function exportToExcel() {
            // Validate data exists
            if (!allEmployees || allEmployees.length === 0) {
                showToast('No data available to export. Please ensure employee data is loaded.', 'warning');
                return;
            }

            // Check if SheetJS is available
            if (typeof XLSX === 'undefined') {
                showToast('Excel export library not loaded. Please refresh the page.', 'critical');
                return;
            }

            showLoadingOverlay('Generating Excel workbook...');
            
            await new Promise(resolve => setTimeout(resolve, 100));

            try {
                const timestamp = new Date();
                const stats = calculateExportStats(allEmployees);
                const filterInfo = getFilterInfo();

                // Create workbook
                const wb = XLSX.utils.book_new();
                wb.Props = {
                    Title: 'Geo-Environmental Intelligence Wellness Report',
                    Subject: 'Employee Wellness Data',
                    Author: 'Geo-Environmental Intelligence System',
                    CreatedDate: timestamp
                };

                // ========== DATA SHEET ==========
                const dataRows = allEmployees.map(emp => ({
                    'Employee ID': emp.id || '',
                    'Full Name': emp.name || 'Unknown',
                    'Job Role': emp.role || 'N/A',
                    'Site Location': emp.site || 'N/A',
                    'Position': emp.position || 'N/A',
                    'Energy Score (E)': Number((emp.pillars?.E || 0).toFixed(2)),
                    'Resilience Score (R)': Number((emp.pillars?.R || 0).toFixed(2)),
                    'Kepuasan Score (K)': Number((emp.pillars?.K || 0).toFixed(2)),
                    'Sensor Score (S)': Number((emp.pillars?.S || 0).toFixed(2)),
                    'Pattern Type': emp.pattern?.type || 'N/A',
                    'Pattern Description': emp.pattern?.label || 'N/A',
                    'OVR Score (1-5)': Number((emp.ovr || 0).toFixed(2)),
                    'Well-being %': Number((emp.wellbeing?.percentage || 0).toFixed(1)),
                    'Risk Status': emp.has_risk ? 'At Risk' : 'Normal',
                    'Alert Count': emp.alerts?.length || 0,
                    'Submission Date': emp.submitted_at ? new Date(emp.submitted_at) : null,
                    'Temperature (°C)': Number((emp.env?.temp || 0).toFixed(1)),
                    'Noise Level (dB)': Math.round(emp.env?.noise || 0),
                    'AQI': Math.round(emp.env?.pollution || 0)
                }));

                const wsData = XLSX.utils.json_to_sheet(dataRows);

                // Apply header styling
                const headerRange = XLSX.utils.decode_range(wsData['!ref']);
                const headerCells = ['A1', 'B1', 'C1', 'D1', 'E1', 'F1', 'G1', 'H1', 'I1', 'J1', 'K1', 'L1', 'M1', 'N1', 'O1', 'P1', 'Q1', 'R1', 'S1'];
                
                headerCells.forEach(cell => {
                    if (!wsData[cell]) wsData[cell] = {};
                    wsData[cell].s = {
                        font: { bold: true, color: { rgb: 'FFFFFF' } },
                        fill: { fgColor: { rgb: 'FF8800' } },
                        alignment: { horizontal: 'center', vertical: 'center' },
                        border: {
                            bottom: { style: 'thin', color: { rgb: '000000' } }
                        }
                    };
                });

                // Auto-size columns based on content
                const colWidths = [
                    { wch: 12 }, // Employee ID
                    { wch: 25 }, // Full Name
                    { wch: 18 }, // Job Role
                    { wch: 25 }, // Site Location
                    { wch: 18 }, // Position
                    { wch: 15 }, // Energy Score
                    { wch: 17 }, // Resilience Score
                    { wch: 17 }, // Kepuasan Score
                    { wch: 15 }, // Sensor Score
                    { wch: 12 }, // Pattern Type
                    { wch: 20 }, // Pattern Description
                    { wch: 14 }, // OVR Score
                    { wch: 14 }, // Well-being %
                    { wch: 12 }, // Risk Status
                    { wch: 12 }, // Alert Count
                    { wch: 20 }, // Submission Date
                    { wch: 16 }, // Temperature
                    { wch: 16 }, // Noise Level
                    { wch: 10 }  // AQI
                ];
                wsData['!cols'] = colWidths;

                // Freeze header row
                wsData['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2' };

                // Add filters to header row
                wsData['!autofilter'] = { ref: wsData['!ref'] };

                XLSX.utils.book_append_sheet(wb, wsData, 'Wellness Data');

                // ========== SUMMARY SHEET ==========
                const summaryData = [
                    { 'Metric': 'Report Generated', 'Value': formatExportDate(timestamp) },
                    { 'Metric': 'Total Employees', 'Value': stats.total },
                    { 'Metric': '', 'Value': '' },
                    { 'Metric': 'Status Distribution', 'Value': '' },
                    { 'Metric': '  Optimal (A)', 'Value': stats.optimal },
                    { 'Metric': '  Stable (B)', 'Value': stats.stable },
                    { 'Metric': '  Warning (C)', 'Value': stats.warning },
                    { 'Metric': '  Critical (D)', 'Value': stats.critical },
                    { 'Metric': '', 'Value': '' },
                    { 'Metric': 'Risk Analysis', 'Value': '' },
                    { 'Metric': '  At Risk Employees', 'Value': stats.atRisk },
                    { 'Metric': '', 'Value': '' },
                    { 'Metric': 'Average Scores', 'Value': '' },
                    { 'Metric': '  OVR Score', 'Value': stats.avgOVR.toFixed(2) },
                    { 'Metric': '  Energy (E)', 'Value': stats.avgE.toFixed(2) },
                    { 'Metric': '  Resilience (R)', 'Value': stats.avgR.toFixed(2) },
                    { 'Metric': '  Kepuasan (K)', 'Value': stats.avgK.toFixed(2) },
                    { 'Metric': '  Sensor (S)', 'Value': stats.avgS.toFixed(2) },
                    { 'Metric': '', 'Value': '' },
                    { 'Metric': 'Environmental Averages', 'Value': '' },
                    { 'Metric': '  Temperature', 'Value': stats.avgTemp.toFixed(1) + ' °C' },
                    { 'Metric': '  Noise Level', 'Value': Math.round(stats.avgNoise) + ' dB' },
                    { 'Metric': '  Air Quality Index', 'Value': Math.round(stats.avgAQI) },
                    { 'Metric': '', 'Value': '' },
                    { 'Metric': 'Applied Filters', 'Value': filterInfo }
                ];

                const wsSummary = XLSX.utils.json_to_sheet(summaryData);
                
                // Style summary sheet
                const summaryHeaders = ['A1', 'B1'];
                summaryHeaders.forEach(cell => {
                    if (!wsSummary[cell]) wsSummary[cell] = {};
                    wsSummary[cell].s = {
                        font: { bold: true, color: { rgb: 'FFFFFF' } },
                        fill: { fgColor: { rgb: '2563EB' } },
                        alignment: { horizontal: 'center' }
                    };
                });

                wsSummary['!cols'] = [{ wch: 30 }, { wch: 25 }];
                XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

                // Write file
                XLSX.writeFile(wb, generateFilename('geovibes-wellness-report', 'xlsx'));
                showToast(`Excel exported successfully: ${allEmployees.length} records`, 'success');
                toggleExportMenu();
            } catch (error) {
                console.error('Excel export error:', error);
                showToast('Failed to generate Excel export. Please try again.', 'critical');
            } finally {
                hideLoadingOverlay();
            }
        }

        async function exportToPDF() {
            // Validate data exists
            if (!allEmployees || allEmployees.length === 0) {
                showToast('No data available to export. Please ensure employee data is loaded.', 'warning');
                return;
            }

            // Check if jsPDF is available
            if (typeof window.jspdf === 'undefined') {
                showToast('PDF export library not loaded. Please refresh the page.', 'critical');
                return;
            }

            showLoadingOverlay('Generating PDF document...');
            
            await new Promise(resolve => setTimeout(resolve, 100));

            try {
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF({
                    orientation: 'landscape',
                    unit: 'mm',
                    format: 'a4',
                    compress: true
                });

                const timestamp = new Date();
                const stats = calculateExportStats(allEmployees);
                const filterInfo = getFilterInfo();
                const pageWidth = doc.internal.pageSize.width;
                const pageHeight = doc.internal.pageSize.height;
                const margin = 15;

                // Color scheme
                const colors = {
                    primary: [255, 136, 0],
                    primaryDark: [230, 120, 0],
                    secondary: [37, 99, 235],
                    textDark: [30, 41, 59],
                    textLight: [100, 116, 139],
                    white: [255, 255, 255],
                    lightGray: [241, 245, 249],
                    borderGray: [226, 232, 240],
                    success: [46, 204, 113],
                    warning: [241, 196, 15],
                    danger: [231, 76, 60]
                };

                let currentY = margin;

                // ========== HEADER SECTION ==========
                // Company logo placeholder (rectangle with border)
                doc.setDrawColor(...colors.primary);
                doc.setLineWidth(0.5);
                doc.roundedRect(margin, currentY, 25, 25, 3, 3);
                doc.setFontSize(8);
                doc.setTextColor(...colors.textLight);
                doc.text('LOGO', margin + 12.5, currentY + 14, { align: 'center' });

                // Title and subtitle
                doc.setFontSize(22);
                doc.setTextColor(...colors.primary);
                doc.setFont('helvetica', 'bold');
                doc.text('Geo-Environmental Intelligence Employee Wellness Report', margin + 32, currentY + 10);

                doc.setFontSize(10);
                doc.setTextColor(...colors.textLight);
                doc.setFont('helvetica', 'normal');
                doc.text('Comprehensive ERKS Analysis & Environmental Monitoring', margin + 32, currentY + 17);

                // Generation info on the right
                doc.setFontSize(9);
                doc.setTextColor(...colors.textDark);
                doc.text(`Generated: ${formatExportDate(timestamp)}`, pageWidth - margin, currentY + 6, { align: 'right' });
                doc.text(`Total Records: ${allEmployees.length}`, pageWidth - margin, currentY + 11, { align: 'right' });
                doc.text(`Filters: ${filterInfo}`, pageWidth - margin, currentY + 16, { align: 'right' });

                currentY += 32;

                // ========== SUMMARY STATISTICS SECTION ==========
                doc.setDrawColor(...colors.borderGray);
                doc.setFillColor(...colors.lightGray);
                doc.roundedRect(margin, currentY, pageWidth - 2 * margin, 35, 3, 3, 'FD');

                doc.setFontSize(12);
                doc.setTextColor(...colors.textDark);
                doc.setFont('helvetica', 'bold');
                doc.text('Summary Statistics', margin + 5, currentY + 8);

                // Stats grid
                const statsY = currentY + 18;
                const colWidth = (pageWidth - 2 * margin - 10) / 5;

                const statItems = [
                    { label: 'Total Employees', value: stats.total, color: colors.textDark },
                    { label: 'Optimal (A)', value: stats.optimal, color: colors.success },
                    { label: 'Stable (B)', value: stats.stable, color: colors.secondary },
                    { label: 'Warning (C)', value: stats.warning, color: colors.warning },
                    { label: 'Critical (D)', value: stats.critical, color: colors.danger }
                ];

                statItems.forEach((item, index) => {
                    const x = margin + 5 + index * colWidth;
                    doc.setFontSize(16);
                    doc.setTextColor(...item.color);
                    doc.setFont('helvetica', 'bold');
                    doc.text(String(item.value), x, statsY);
                    
                    doc.setFontSize(8);
                    doc.setTextColor(...colors.textLight);
                    doc.setFont('helvetica', 'normal');
                    doc.text(item.label, x, statsY + 5);
                });

                currentY += 42;

                // ========== AVERAGE SCORES SECTION ==========
                doc.setDrawColor(...colors.borderGray);
                doc.setFillColor(...colors.lightGray);
                doc.roundedRect(margin, currentY, pageWidth - 2 * margin, 25, 3, 3, 'FD');

                doc.setFontSize(10);
                doc.setTextColor(...colors.textDark);
                doc.setFont('helvetica', 'bold');
                doc.text('Average Scores', margin + 5, currentY + 7);

                const avgY = currentY + 16;
                const avgColWidth = (pageWidth - 2 * margin - 10) / 6;
                const avgItems = [
                    { label: 'OVR', value: stats.avgOVR.toFixed(2) },
                    { label: 'Energy (E)', value: stats.avgE.toFixed(2) },
                    { label: 'Resilience (R)', value: stats.avgR.toFixed(2) },
                    { label: 'Kepuasan (K)', value: stats.avgK.toFixed(2) },
                    { label: 'Sensor (S)', value: stats.avgS.toFixed(2) },
                    { label: 'At Risk', value: stats.atRisk }
                ];

                avgItems.forEach((item, index) => {
                    const x = margin + 5 + index * avgColWidth;
                    doc.setFontSize(11);
                    doc.setTextColor(...colors.primary);
                    doc.setFont('helvetica', 'bold');
                    doc.text(String(item.value), x, avgY);
                    
                    doc.setFontSize(7);
                    doc.setTextColor(...colors.textLight);
                    doc.setFont('helvetica', 'normal');
                    doc.text(item.label, x, avgY + 4);
                });

                currentY += 32;

                // ========== DATA TABLE ==========
                doc.setFontSize(11);
                doc.setTextColor(...colors.textDark);
                doc.setFont('helvetica', 'bold');
                doc.text('Employee Wellness Details', margin, currentY);
                currentY += 6;

                // Prepare table data
                const tableData = allEmployees.map(emp => [
                    emp.id || '',
                    emp.name || 'Unknown',
                    emp.role || 'N/A',
                    emp.site || 'N/A',
                    emp.pattern?.type || '-',
                    (emp.pillars?.E || 0).toFixed(1),
                    (emp.pillars?.R || 0).toFixed(1),
                    (emp.pillars?.K || 0).toFixed(1),
                    (emp.ovr || 0).toFixed(1),
                    emp.has_risk ? 'Yes' : 'No'
                ]);

                // Define column widths (total should fit page width)
                const tableHeaders = ['ID', 'Name', 'Role', 'Site', 'Pat', 'E', 'R', 'K', 'OVR', 'Risk'];
                const columnStyles = {
                    0: { cellWidth: 15, halign: 'center' },
                    1: { cellWidth: 40 },
                    2: { cellWidth: 30 },
                    3: { cellWidth: 45 },
                    4: { cellWidth: 12, halign: 'center' },
                    5: { cellWidth: 12, halign: 'center' },
                    6: { cellWidth: 12, halign: 'center' },
                    7: { cellWidth: 12, halign: 'center' },
                    8: { cellWidth: 15, halign: 'center' },
                    9: { cellWidth: 15, halign: 'center' }
                };

                // Pattern type color mapping
                const getPatternColor = (patternType) => {
                    switch (patternType) {
                        case 'A': return colors.success;
                        case 'B': return colors.secondary;
                        case 'C': return colors.warning;
                        case 'D': return colors.danger;
                        default: return colors.textLight;
                    }
                };

                // Create table with didDrawCell for alternating colors
                doc.autoTable({
                    head: [tableHeaders],
                    body: tableData,
                    startY: currentY,
                    margin: { left: margin, right: margin },
                    theme: 'grid',
                    headStyles: {
                        fillColor: colors.primary,
                        textColor: colors.white,
                        fontSize: 9,
                        fontStyle: 'bold',
                        halign: 'center',
                        valign: 'middle',
                        cellPadding: 3
                    },
                    bodyStyles: {
                        fontSize: 8,
                        cellPadding: 3,
                        valign: 'middle'
                    },
                    alternateRowStyles: {
                        fillColor: [250, 250, 250]
                    },
                    columnStyles: columnStyles,
                    didDrawCell: function(data) {
                        // Color code pattern type column
                        if (data.column.index === 4 && data.row.section === 'body') {
                            const patternType = data.cell.raw;
                            const color = getPatternColor(patternType);
                            doc.setFillColor(...color);
                            doc.setTextColor(255, 255, 255);
                            doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'F');
                            doc.text(patternType, data.cell.x + data.cell.width / 2, data.cell.y + data.cell.height / 2 + 1, { align: 'center' });
                        }
                        // Color code risk column
                        if (data.column.index === 9 && data.row.section === 'body') {
                            const hasRisk = data.cell.raw === 'Yes';
                            if (hasRisk) {
                                doc.setFillColor(...colors.danger);
                                doc.setTextColor(255, 255, 255);
                                doc.rect(data.cell.x, data.cell.y, data.cell.width, data.cell.height, 'F');
                                doc.text('Yes', data.cell.x + data.cell.width / 2, data.cell.y + data.cell.height / 2 + 1, { align: 'center' });
                            }
                        }
                    },
                    styles: {
                        lineColor: colors.borderGray,
                        lineWidth: 0.2
                    },
                    pageBreak: 'auto',
                    showHead: 'everyPage'
                });

                // ========== FOOTER ON ALL PAGES ==========
                const pageCount = doc.internal.getNumberOfPages();
                for (let i = 1; i <= pageCount; i++) {
                    doc.setPage(i);
                    
                    // Footer line
                    doc.setDrawColor(...colors.borderGray);
                    doc.setLineWidth(0.3);
                    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
                    
                    // Footer text
                    doc.setFontSize(8);
                    doc.setTextColor(...colors.textLight);
                    doc.setFont('helvetica', 'normal');
                    doc.text(`Geo-Environmental Intelligence © ${timestamp.getFullYear()} | Confidential Report`, margin, pageHeight - 7);
                    doc.text(`Page ${i} of ${pageCount} | Generated: ${formatExportDate(timestamp)}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
                }

                doc.save(generateFilename('geo-env-intelligence-wellness-report', 'pdf'));
                showToast(`PDF exported successfully: ${allEmployees.length} records, ${pageCount} page(s)`, 'success');
                toggleExportMenu();
            } catch (error) {
                console.error('PDF export error:', error);
                showToast('Failed to generate PDF export. Please try again.', 'critical');
            } finally {
                hideLoadingOverlay();
            }
        }

        function downloadFile(content, filename, contentType) {
            const blob = new Blob([content], { type: contentType });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }

        // ========================================
        // PWA - SERVICE WORKER & PUSH NOTIFICATIONS
        // ========================================
        
        // Register Service Worker
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', async () => {
                try {
                    const registration = await navigator.serviceWorker.register('/static/sw.js');
                    console.log('[PWA] Service Worker registered:', registration);
                    
                    // Request push notification permission
                    requestPushPermission(registration);
                    
                } catch (error) {
                    console.log('[PWA] Service Worker registration failed:', error);
                }
            });
        }

        // Request push notification permission
        async function requestPushPermission(registration) {
            if (!('Notification' in window)) {
                console.log('[PWA] Notifications not supported');
                return;
            }

            const permission = await Notification.requestPermission();
            if (permission === 'granted') {
                console.log('[PWA] Notification permission granted');
                subscribeToPushNotifications(registration);
            } else {
                console.log('[PWA] Notification permission denied');
            }
        }

        // Subscribe to push notifications
        async function subscribeToPushNotifications(registration) {
            try {
                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array('BEl62iTMgUfQqH8r2PXTjP4z-G5W8M2F1R1z8P3qQ6k') // Demo key
                });
                console.log('[PWA] Push subscription:', subscription);
            } catch (error) {
                console.log('[PWA] Push subscription failed:', error);
            }
        }

        // Helper function for VAPID key
        function urlBase64ToUint8Array(base64String) {
            const padding = '='.repeat((4 - base64String.length % 4) % 4);
            const base64 = (base64String + padding)
                .replace(/\-/g, '+')
                .replace(/_/g, '/');
            const rawData = window.atob(base64);
            const outputArray = new Uint8Array(rawData.length);
            for (let i = 0; i < rawData.length; ++i) {
                outputArray[i] = rawData.charCodeAt(i);
            }
            return outputArray;
        }

        // Send push notification (for critical alerts)
        function sendPushNotification(title, body) {
            if (Notification.permission === 'granted') {
                navigator.serviceWorker.ready.then(registration => {
                    registration.showNotification(title, {
                        body: body,
                        icon: '/static/icons/icon-192x192.png',
                        badge: '/static/icons/icon-72x72.png',
                        tag: 'wellness-alert',
                        requireInteraction: true,
                        actions: [
                            { action: 'open', title: 'View Dashboard' },
                            { action: 'dismiss', title: 'Dismiss' }
                        ]
                    });
                });
            }
        }

        // Override addSignal to include push notifications for critical alerts
        const originalAddSignal = addSignal;
        addSignal = function(signal) {
            originalAddSignal(signal);
            
            // Send push notification for critical alerts
            if (signal.severity === 'critical' || signal.type === 'CRITICAL') {
                sendPushNotification(
                    'Geo-Environmental Intelligence Critical Alert',
                    `${signal.employee}: ${signal.message}`
                );
            }
        };

        // ========================================
        // MOBILE MENU FUNCTIONS
        // ========================================
        function openMobileMenu() {
            const sidebar = document.getElementById('mobile-sidebar');
            const backdrop = document.getElementById('mobile-menu-backdrop');
            if (sidebar && backdrop) {
                sidebar.classList.remove('-translate-x-full');
                sidebar.classList.add('translate-x-0');
                backdrop.classList.remove('hidden');
                document.body.style.overflow = 'hidden';
            }
        }

        function closeMobileMenu() {
            const sidebar = document.getElementById('mobile-sidebar');
            const backdrop = document.getElementById('mobile-menu-backdrop');
            if (sidebar && backdrop) {
                sidebar.classList.add('-translate-x-full');
                sidebar.classList.remove('translate-x-0');
                backdrop.classList.add('hidden');
                document.body.style.overflow = '';
            }
        }

        // Close mobile menu when window is resized above mobile breakpoint
        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768) {
                closeMobileMenu();
            }
        });

        // Close mobile menu on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeMobileMenu();
            }
        });

        // Mobile-specific UI enhancements
        function initMobileUI() {
            // Add pull-to-refresh for mobile
            let touchStartY = 0;
            let touchEndY = 0;
            
            document.addEventListener('touchstart', e => {
                touchStartY = e.changedTouches[0].screenY;
            }, { passive: true });
            
            document.addEventListener('touchend', e => {
                touchEndY = e.changedTouches[0].screenY;
                handleSwipe();
            }, { passive: true });
            
            function handleSwipe() {
                const swipeThreshold = 100;
                const diff = touchEndY - touchStartY;
                
                // Pull down to refresh (when at top of page)
                if (diff > swipeThreshold && window.scrollY === 0) {
                    showToast('Refreshing data...', 'info');
                    loadDashboardData();
                }
            }
            
            // Add mobile-optimized bottom navigation
            if (window.innerWidth < 768) {
                addMobileNav();
            }
        }

        function addMobileNav() {
            const mobileNav = document.createElement('div');
            mobileNav.className = 'fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex justify-around items-center h-16 z-50 md:hidden';
            mobileNav.innerHTML = `
                <button onclick="switchTab('overview')" class="flex flex-col items-center gap-1 p-2 text-slate-600 dark:text-slate-400 hover:text-primary transition-colors">
                    <span class="material-symbols-outlined">dashboard</span>
                    <span class="text-xs">Overview</span>
                </button>
                <button onclick="switchTab('sensor')" class="flex flex-col items-center gap-1 p-2 text-slate-600 dark:text-slate-400 hover:text-primary transition-colors">
                    <span class="material-symbols-outlined">sensors</span>
                    <span class="text-xs">Sensors</span>
                </button>
                <button onclick="switchTab('erk')" class="flex flex-col items-center gap-1 p-2 text-slate-600 dark:text-slate-400 hover:text-primary transition-colors">
                    <span class="material-symbols-outlined">analytics</span>
                    <span class="text-xs">ERK</span>
                </button>
            `;
            document.body.appendChild(mobileNav);
            
            // Add padding to body for mobile nav
            document.body.style.paddingBottom = '64px';
        }

        // ========================================
        // ENHANCED INITIALIZATION
        // ========================================
        document.addEventListener('DOMContentLoaded', function() {
            // Initialize pattern filters
            initPatternFilters();
            
            // Initialize sensor chart
            initSensorChart();
            
            // Initialize mobile UI
            initMobileUI();

            // Auto-dismiss flash messages
            const flashMessages = document.querySelectorAll('.flash-message');
            if (flashMessages.length > 0) {
                setTimeout(() => {
                    flashMessages.forEach(msg => {
                        msg.classList.remove('opacity-100', 'translate-y-0');
                        msg.classList.add('opacity-0', '-translate-y-4');
                        setTimeout(() => msg.remove(), 500);
                    });
                }, 5000);
            }

            // Check for hash in URL and switch to appropriate tab
            const hash = window.location.hash.replace('#', '');
            if (hash && ['overview', 'sensor', 'erk'].includes(hash)) {
                switchTab(hash);
            } else {
                // Default: initialize map for overview
                setTimeout(() => {
                    initMap();
                    loadDashboardData();
                }, 100);
            }

            // Refresh data every 30 seconds
            setInterval(loadDashboardData, 30000);
        });

        // Handle online/offline events
        window.addEventListener('online', () => {
            showToast('Back online', 'success');
        });

        window.addEventListener('offline', () => {
            showToast('Offline mode - cached data available', 'warning');
        });

        // Cleanup
        window.addEventListener('beforeunload', function() {
            socket.emit('stop_stream');
        });
    