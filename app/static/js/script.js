// ========================================
// FILTER STATE MANAGEMENT
// ========================================
const FILTER_STORAGE_KEY = 'geovibes_filters';

// Filter state
let filterState = {
    pattern: 'all',    // 'all' | 'A' | 'B' | 'C' | 'D'
    site: 'all',       // 'all' | 'Pit Alpha' | 'Quarry B' | 'Workshop Utama' | 'Office Pusat'
    search: ''         // string
};

// Debounce timer for search input
let searchDebounceTimer = null;

/**
 * Load filter state from localStorage
 */
function loadFilterState() {
    try {
        const saved = localStorage.getItem(FILTER_STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            filterState = { ...filterState, ...parsed };
        }
    } catch (e) {
        console.warn('Failed to load filter state:', e);
    }
}

/**
 * Save filter state to localStorage
 */
function saveFilterState() {
    try {
        localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filterState));
    } catch (e) {
        console.warn('Failed to save filter state:', e);
    }
}

/**
 * Update filter UI to match current state
 */
function updateFilterUI() {
    // Update pattern pills
    document.querySelectorAll('.filter-pill[data-filter="pattern"]').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.value === filterState.pattern);
    });
    
    // Update site select
    const siteSelect = document.getElementById('filter-site');
    if (siteSelect) {
        siteSelect.value = filterState.site;
    }
    
    // Update search input
    const searchInput = document.getElementById('filter-search');
    if (searchInput) {
        searchInput.value = filterState.search;
    }
    
    // Show/hide clear button
    const clearBtn = document.getElementById('clear-filters');
    if (clearBtn) {
        const hasActiveFilters = filterState.pattern !== 'all' || 
                                  filterState.site !== 'all' || 
                                  filterState.search !== '';
        clearBtn.style.display = hasActiveFilters ? 'inline-block' : 'none';
    }
}

/**
 * Build query string from filter state
 */
function buildQueryString() {
    const params = new URLSearchParams();
    
    if (filterState.pattern !== 'all') {
        params.append('pattern', filterState.pattern);
    }
    if (filterState.site !== 'all') {
        params.append('site', filterState.site);
    }
    if (filterState.search.trim()) {
        params.append('search', filterState.search.trim());
    }
    
    return params.toString() ? `?${params.toString()}` : '';
}

/**
 * Load dashboard data with applied filters
 */
async function loadDashboardDataWithFilters() {
    try {
        const queryString = buildQueryString();
        const response = await fetch(`/api/dashboard-data${queryString}`);
        const result = await response.json();
        
        if (result.success) {
            employeesData = result.employees;
            
            // Render components with filtered data
            renderRiskAlerts(result.employees);
            renderMap(result.employees);
            renderEmployeeCards(result.employees);
            
            // Update filter UI
            updateFilterUI();
        } else {
            showToast('❌ Error loading data: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
        showToast('❌ Network error', 'error');
    }
}

/**
 * Apply filter and reload data
 */
function applyFilter(filterType, value) {
    filterState[filterType] = value;
    saveFilterState();
    loadDashboardDataWithFilters();
}

/**
 * Clear all filters
 */
function clearAllFilters() {
    filterState = {
        pattern: 'all',
        site: 'all',
        search: ''
    };
    saveFilterState();
    updateFilterUI();
    loadDashboardDataWithFilters();
}

/**
 * Initialize filter event listeners
 */
function initFilters() {
    // Load saved state
    loadFilterState();
    
    // Pattern pills
    document.querySelectorAll('.filter-pill[data-filter="pattern"]').forEach(pill => {
        pill.addEventListener('click', () => {
            const value = pill.dataset.value;
            applyFilter('pattern', value);
        });
    });
    
    // Site select
    const siteSelect = document.getElementById('filter-site');
    if (siteSelect) {
        siteSelect.addEventListener('change', (e) => {
            applyFilter('site', e.target.value);
        });
    }
    
    // Search input with debounce
    const searchInput = document.getElementById('filter-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const value = e.target.value;
            
            // Debounce: wait 300ms after user stops typing
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(() => {
                applyFilter('search', value);
            }, 300);
        });
    }
    
    // Clear filters button
    const clearBtn = document.getElementById('clear-filters');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearAllFilters);
    }
    
    // Update UI to match loaded state
    updateFilterUI();
}

// ========================================
// GLOBAL VARIABLES & STATE
// ========================================
let map;
let currentView = 'dashboard';
let employeesData = [];

// ========================================
// VIEW NAVIGATION SYSTEM
// ========================================
function showView(viewName) {
    // Hide all sections
    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
        section.hidden = true;
    });
    
    // Show selected section
    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) {
        targetView.classList.add('active');
        targetView.hidden = false;
    }
    
    // Update nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
        tab.setAttribute('aria-selected', 'false');
    });

    const activeTab = document.getElementById(`tab-${viewName}`);
    if (activeTab) {
        activeTab.classList.add('active');
        activeTab.setAttribute('aria-selected', 'true');
    }
    
    currentView = viewName;
    
    // Load data jika diperlukan
    if (viewName === 'sensor') {
        loadSensorUsers();
    }
    
    // Re-render map jika kembali ke dashboard
    if (viewName === 'dashboard' && map) {
        setTimeout(() => map.invalidateSize(), 100);
    }
}

// ========================================
// TOAST NOTIFICATION SYSTEM
// ========================================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
        // Clear content after animation to prevent re-announcing old messages
        setTimeout(() => {
            toast.textContent = '';
        }, 300);
    }, 3000);
}

// ========================================
// UTILITY FUNCTIONS
// ========================================
function formatNumber(value, decimals = 1) {
    return Number(value).toFixed(decimals);
}

function getProgressColor(value, threshold, type) {
    if (type === 'E' || type === 'K') {
        return value > 2.5 ? '#2ECC71' : '#E74C3C';
    } else if (type === 'R') {
        return value > 3.0 ? '#2ECC71' : '#E74C3C';
    }
    return '#95A5A6';
}

function getThresholdText(value, threshold, type) {
    const passed = (type === 'R' && value > 3.0) || 
                   ((type === 'E' || type === 'K') && value > 2.5);
    
    if (passed) {
        return `<span class="threshold-ok">✓ Above threshold (${threshold})</span>`;
    } else {
        return `<span class="threshold-warning">⚠ Below threshold (${threshold})</span>`;
    }
}

// ========================================
// AJAX - LOAD DASHBOARD DATA
// ========================================
async function loadDashboardData() {
    // Use filtered version instead
    await loadDashboardDataWithFilters();
}

// ========================================
// RENDER FUNCTIONS
// ========================================

// 1. Render Risk Alerts - Notification Style
function renderRiskAlerts(employees) {
    const container = document.getElementById('alert-container');
    if (!container) return;
    
    const riskyEmployees = employees.filter(emp => emp.has_risk);
    
    // No risks detected
    if (riskyEmployees.length === 0) {
        container.innerHTML = `
            <div class="notifications-container">
                <div class="success-alert">
                    <div class="flex">
                        <div class="flex-shrink-0">
                            <svg class="success-svg" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
                            </svg>
                        </div>
                        <div class="error-prompt-container">
                            <p class="success-prompt-heading">✓ No Critical Risks</p>
                            <div class="error-prompt-wrap">
                                <p>All employees are within safe thresholds.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        return;
    }
    
    // Render alerts with severity
    const alertsHTML = riskyEmployees.map(emp => {
        // Determine severity
        const isCritical = emp.pattern.type === 'D' || 
                          emp.alerts.some(a => a.message.includes('≤ 2.0') || a.message.includes('Urgent'));
        
        const alertClass = isCritical ? 'error-alert' : 'warning-alert';
        const svgClass = isCritical ? 'error-svg' : 'warning-svg';
        const headingClass = isCritical ? 'error-prompt-heading' : 'warning-prompt-heading';
        const severity = isCritical ? 'Critical Risk' : 'Warning';
        
        // SVG icons
        const svgIcon = isCritical ? 
            `<path clip-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" fill-rule="evenodd"></path>` :
            `<path d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v4a1 1 0 102 0V7zm-1 8a1 1 0 100-2 1 1 0 000 2z"></path>`;
        
        return `
            <div class="${alertClass}">
                <div class="flex">
                    <div class="flex-shrink-0">
                        <svg class="${svgClass}" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                            ${svgIcon}
                        </svg>
                    </div>
                    <div class="error-prompt-container">
                        <p class="${headingClass}">${emp.name} - ${severity}</p>
                        <div class="error-prompt-wrap">
                            <p class="alert-site">${emp.site}</p>
                            <ul class="error-prompt-list">
                                ${emp.alerts.map(alert => `<li>${alert.message}</li>`).join('')}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = `<div class="notifications-container">${alertsHTML}</div>`;
}

// 2. Render Map with Colored Markers
function renderMap(employees) {
    if (!map) {
        map = L.map('map').setView([-2.543, 115.678], 14);
        
        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; OpenStreetMap &copy; CARTO',
            maxZoom: 19
        }).addTo(map);
    } else {
        // Clear existing markers
        map.eachLayer(layer => {
            if (layer instanceof L.CircleMarker) {
                map.removeLayer(layer);
            }
        });
    }
    
    if (employees.length === 0) return;
    
    employees.forEach(emp => {
        const circle = L.circleMarker(emp.coords, {
            color: emp.pattern.color,
            fillColor: emp.pattern.color,
            fillOpacity: 0.8,
            radius: 12,
            weight: 2
        }).addTo(map);
        
        const popupContent = `
            <div style="text-align:center;">
                <strong>${emp.name}</strong><br>
                <span style="font-size:0.8rem; color:#777;">${emp.site}</span><br>
                <b style="color:${emp.pattern.color}; font-size:1.2rem;">${emp.pattern.type} - ${emp.pattern.label}</b>
                <hr style="margin: 8px 0;">
                <div style="text-align:left; font-size:0.85rem;">
                    <div>E (Energi): <b>${emp.pillars.E}</b></div>
                    <div>R (Resilience): <b>${emp.pillars.R}</b></div>
                    <div>K (Kepuasan): <b>${emp.pillars.K}</b></div>
                </div>
            </div>
        `;
        circle.bindPopup(popupContent);
    });
    
    // Auto zoom
    const group = new L.featureGroup(employees.map(e => L.marker(e.coords)));
    map.fitBounds(group.getBounds().pad(0.2));
}

// 3. Render Employee Cards dengan Glass-morphism Layout
function renderEmployeeCards(employees) {
    const container = document.querySelector('.stats-grid');
    if (!container) return;
    
    container.innerHTML = employees.map(emp => {
        const ePercent = Math.round((emp.pillars.E / 5) * 100);
        const rPercent = Math.round((emp.pillars.R / 5) * 100);
        const kPercent = Math.round((emp.pillars.K / 5) * 100);
        const wbPercent = emp.wellbeing.percentage;
        
        return `
        <div class="compact-card" 

            onclick="viewEmployeeDetail(${emp.id})"
            data-emp-id="${emp.id}">
            <!-- Card Header -->
            <div class="compact-header">
                <div class="employee-info">
                    <h3 class="employee-name">${emp.name}</h3>
                    <span class="site-badge">${emp.site}</span>
                </div>
                <span class="pattern-badge" style="background-color: ${emp.pattern.color}">
                    ${emp.pattern.type}
                </span>
            </div>
            
            <!-- Metrics Grid 2x2 -->
            <div class="metrics-grid">
                <!-- Pilar E -->
                <div class="metric-box pilar-e">
                    <span class="metric-label">⚡ Energi</span>
                    <div class="circular-progress">
                        <svg width="70" height="70" viewBox="0 0 70 70">
                            <circle class="progress-bg" cx="35" cy="35" r="30"></circle>
                            <circle class="progress-bar" cx="35" cy="35" r="30" 
                                    style="stroke: #F39C12; stroke-dasharray: ${(ePercent/100) * 188.4}, 188.4"></circle>
                        </svg>
                        <div class="progress-text">
                            <span class="progress-value">${formatNumber(emp.pillars.E)}</span>
                            <span class="progress-percent">${ePercent}%</span>
                        </div>
                    </div>
                </div>
                
                <!-- Pilar R -->
                <div class="metric-box pilar-r">
                    <span class="metric-label">🛡️ Resilience</span>
                    <div class="circular-progress">
                        <svg width="70" height="70" viewBox="0 0 70 70">
                            <circle class="progress-bg" cx="35" cy="35" r="30"></circle>
                            <circle class="progress-bar" cx="35" cy="35" r="30" 
                                    style="stroke: #2ECC71; stroke-dasharray: ${(rPercent/100) * 188.4}, 188.4"></circle>
                        </svg>
                        <div class="progress-text">
                            <span class="progress-value">${formatNumber(emp.pillars.R)}</span>
                            <span class="progress-percent">${rPercent}%</span>
                        </div>
                    </div>
                </div>
                
                <!-- Pilar K -->
                <div class="metric-box pilar-k">
                    <span class="metric-label">😊 Kepuasan</span>
                    <div class="circular-progress">
                        <svg width="70" height="70" viewBox="0 0 70 70">
                            <circle class="progress-bg" cx="35" cy="35" r="30"></circle>
                            <circle class="progress-bar" cx="35" cy="35" r="30" 
                                    style="stroke: #9B59B6; stroke-dasharray: ${(kPercent/100) * 188.4}, 188.4"></circle>
                        </svg>
                        <div class="progress-text">
                            <span class="progress-value">${formatNumber(emp.pillars.K)}</span>
                            <span class="progress-percent">${kPercent}%</span>
                        </div>
                    </div>
                </div>
                
                <!-- Pattern Info -->
                <div class="metric-box pattern-box">
                    <span class="metric-label">Pattern</span>
                    <div class="pattern-display">
                        <div class="pattern-circle" style="background-color: ${emp.pattern.color}">
                            ${emp.pattern.type}
                        </div>
                        <span class="pattern-text">${emp.pattern.label}</span>
                    </div>
                </div>
            </div>
            
            <!-- Card Footer -->
            <div class="compact-footer">
                <div class="wellbeing-score">
                    <span class="wb-label">Overall Well-being</span>
                    <span class="wb-value" style="color: ${emp.wellbeing.color}">
                        ${emp.wellbeing.label} (${wbPercent}%)
                    </span>
                </div>
                <div class="risk-status ${emp.has_risk ? 'has-risk' : 'no-risk'}">
                    ${emp.has_risk ? 
                        `⚠️ ${emp.alerts.length} issue(s)` : 
                        '✓ No Risk'
                    }
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// View Employee Detail (untuk onclick handler)
function viewEmployeeDetail(empId) {
    console.log('Viewing employee detail:', empId);
    // Future: Open modal dengan full detail employee
    showToast(`Employee ID ${empId} details`, 'info');
}

// ========================================
// AJAX FUNCTIONS
// ========================================

// Form Submission (Kuesioner)
async function submitKuesioner(formData) {
    try {
        const response = await fetch('/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('✅ Data berhasil disimpan!', 'success');
            
            // Reset form
            document.getElementById('kuesionerForm').reset();
            
            // Refresh dashboard data
            setTimeout(() => {
                loadDashboardData();
                showView('dashboard');
            }, 1500);
        } else {
            showToast('❌ Error: ' + result.message, 'error');
        }
        
    } catch (error) {
        showToast('❌ Network error: ' + error.message, 'error');
    }
}

// Load Sensor Users
async function loadSensorUsers() {
    try {
        const response = await fetch('/api/sensors');
        const result = await response.json();
        
        if (result.success) {
            const select = document.getElementById('sensorUserId');
            select.innerHTML = '<option value="">-- Pilih Employee --</option>';
            
            result.users.forEach(user => {
                const option = document.createElement('option');
                option.value = user.id;
                option.textContent = `${user.name} (${user.site})`;
                select.appendChild(option);
            });
        }
        
    } catch (error) {
        console.error('Failed to load sensor users:', error);
    }
}

// Update Sensor Data
async function updateSensor(userId, sensorData) {
    try {
        const response = await fetch(`/api/sensor/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(sensorData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('✅ Sensor data berhasil diupdate!', 'success');
            
            // Refresh dashboard setelah 1 detik
            setTimeout(() => {
                loadDashboardData();
            }, 1500);
        } else {
            showToast('❌ Error: ' + result.message, 'error');
        }
        
    } catch (error) {
        showToast('❌ Network error: ' + error.message, 'error');
    }
}

// ========================================
// EVENT LISTENERS
// ========================================
document.addEventListener('DOMContentLoaded', function() {
    
    // 1. Initialize Filters (before loading data)
    initFilters();
    
    // 2. Load Dashboard Data (with filters applied)
    loadDashboardData();
    
    // 2. Form Submit Handler (Kuesioner)
    const kuesionerForm = document.getElementById('kuesionerForm');
    if (kuesionerForm) {
        kuesionerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Show loading
            document.getElementById('form-submit-text').style.display = 'none';
            document.getElementById('form-loading').style.display = 'inline';
            
            // Collect form data
            const formData = {};
            const formElements = new FormData(e.target);
            
            for (let [key, value] of formElements.entries()) {
                // Convert range values to numbers
                if (key.startsWith('d')) {
                    formData[key] = parseInt(value);
                } else {
                    formData[key] = value;
                }
            }
            
            await submitKuesioner(formData);
            
            // Hide loading
            document.getElementById('form-submit-text').style.display = 'inline';
            document.getElementById('form-loading').style.display = 'none';
        });
    }
    
    // 3. Sensor Form Submit Handler
    const sensorForm = document.getElementById('sensorForm');
    if (sensorForm) {
        sensorForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const userId = document.getElementById('sensorUserId').value;
            
            if (!userId) {
                showToast('⚠️ Pilih employee terlebih dahulu!', 'warning');
                return;
            }
            
            // Show loading
            document.getElementById('sensor-submit-text').style.display = 'none';
            document.getElementById('sensor-loading').style.display = 'inline';
            
            const sensorData = {
                noise: parseInt(document.getElementById('noiseSlider').value),
                temp: parseInt(document.getElementById('tempSlider').value),
                pollution: parseInt(document.getElementById('pollutionSlider').value)
            };
            
            await updateSensor(userId, sensorData);
            
            // Hide loading
            document.getElementById('sensor-submit-text').style.display = 'inline';
            document.getElementById('sensor-loading').style.display = 'none';
        });
    }
});
// ========================================
// GPS LOCATION FUNCTIONS
// ========================================

/**
 * Detect current GPS location and display it
 */
async function detectLocation() {
    const btn = document.getElementById('btn-detect-location');
    const statusDiv = document.getElementById('gps-status');
    const displayDiv = document.getElementById('location-display');

    try {
        // Show loading
        btn.disabled = true;
        btn.innerHTML = 'â³ Mendeteksi lokasi...';

        // Get full location with address
        const location = await geoService.getFullLocation();

        // Update hidden inputs
        document.getElementById('work_latitude').value = location.latitude;
        document.getElementById('work_longitude').value = location.longitude;
        document.getElementById('work_address').value = location.address;
        document.getElementById('work_accuracy').value = location.accuracy;
        document.getElementById('work_source').value = 'gps';

        // Display location info
        document.getElementById('display-address').textContent = location.address;
        document.getElementById('display-coords').textContent = 
            `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;

        // Update accuracy badge
        const accuracyInfo = geoService.getAccuracyLabel(location.accuracy);
        const badge = document.getElementById('accuracy-badge');
        badge.textContent = `${accuracyInfo.label} (Â±${Math.round(location.accuracy)}m)`;
        badge.style.backgroundColor = accuracyInfo.color;
        badge.style.color = 'white';

        // Show location display, hide button
        statusDiv.style.display = 'none';
        displayDiv.style.display = 'block';

        showToast('âœ… Lokasi berhasil terdeteksi!', 'success');

    } catch (error) {
        showToast('âŒ ' + error.message, 'error');
        btn.disabled = false;
        btn.innerHTML = 'ðŸ“¡ Coba Deteksi Lagi';
    }
}

/**
 * Refresh GPS location
 */
function refreshLocation() {
    document.getElementById('gps-status').style.display = 'block';
    document.getElementById('location-display').style.display = 'none';
    document.getElementById('btn-detect-location').disabled = false;
    document.getElementById('btn-detect-location').innerHTML = 'ðŸ“¡ Deteksi Lokasi Otomatis';
    detectLocation();
}

/**
 * Toggle manual input section
 */
function toggleManualInput() {
    const manualDiv = document.getElementById('manual-location-input');
    if (manualDiv.style.display === 'none') {
        manualDiv.style.display = 'block';
    } else {
        manualDiv.style.display = 'none';
    }
}

/**
 * Use manual location input
 */
async function useManualLocation() {
    const lat = parseFloat(document.getElementById('manual_latitude').value);
    const lng = parseFloat(document.getElementById('manual_longitude').value);
    const name = document.getElementById('manual_location_name').value;

    if (!lat || !lng) {
        showToast('âš ï¸ Masukkan koordinat yang valid!', 'warning');
        return;
    }

    // Validate coordinate ranges
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        showToast('âš ï¸ Koordinat di luar range yang valid!', 'warning');
        return;
    }

    try {
        // Show loading toast
        showToast('â³ Mengambil alamat...', 'info');

        // Get address from coordinates
        const address = await geoService.getAddressFromCoords(lat, lng);

        // Update hidden inputs
        document.getElementById('work_latitude').value = lat;
        document.getElementById('work_longitude').value = lng;
        document.getElementById('work_address').value = name || address;
        document.getElementById('work_accuracy').value = 0; // Manual = no accuracy
        document.getElementById('work_source').value = 'manual';

        // Display location info
        document.getElementById('display-address').textContent = name || address;
        document.getElementById('display-coords').textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

        // Update accuracy badge
        const badge = document.getElementById('accuracy-badge');
        badge.textContent = 'Input Manual';
        badge.style.backgroundColor = '#95A5A6';
        badge.style.color = 'white';

        // Show location display
        document.getElementById('gps-status').style.display = 'none';
        document.getElementById('location-display').style.display = 'block';
        document.getElementById('manual-location-input').style.display = 'none';

        showToast('âœ… Lokasi manual berhasil diset!', 'success');

    } catch (error) {
        showToast('âŒ Gagal mendapatkan alamat: ' + error.message, 'error');
    }
}

/**
 * Initialize GPS detection button
 */
document.addEventListener('DOMContentLoaded', function() {
    const btnDetectLocation = document.getElementById('btn-detect-location');
    if (btnDetectLocation) {
        btnDetectLocation.addEventListener('click', detectLocation);
    }
});
