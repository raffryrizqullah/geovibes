// ========================================
// GEOLOCATION SERVICE
// ========================================

class GeolocationService {
    constructor() {
        this.currentLocation = null;
        this.isLoading = false;
    }

    /**
     * Get current GPS position from device
     * @returns {Promise} Promise with location data (latitude, longitude, accuracy)
     */
    async getCurrentPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation tidak didukung browser Anda'));
                return;
            }

            this.isLoading = true;

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.currentLocation = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        timestamp: new Date().toISOString()
                    };
                    this.isLoading = false;
                    resolve(this.currentLocation);
                },
                (error) => {
                    this.isLoading = false;
                    let errorMessage = '';
                    
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            errorMessage = 'Akses lokasi ditolak. Aktifkan di pengaturan browser.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            errorMessage = 'Informasi lokasi tidak tersedia.';
                            break;
                        case error.TIMEOUT:
                            errorMessage = 'Request lokasi timeout. Coba lagi.';
                            break;
                        default:
                            errorMessage = 'Error tidak diketahui.';
                    }
                    
                    reject(new Error(errorMessage));
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 0
                }
            );
        });
    }

    /**
     * Reverse geocoding - get address from coordinates
     * @param {number} latitude - Latitude coordinate
     * @param {number} longitude - Longitude coordinate
     * @returns {Promise<string>} Promise with address string
     */
    async getAddressFromCoords(latitude, longitude) {
        try {
            const response = await fetch('/api/geocode', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ latitude, longitude })
            });

            const result = await response.json();

            if (result.success) {
                return result.address;
            } else {
                throw new Error(result.message || 'Gagal mendapatkan alamat');
            }
        } catch (error) {
            console.error('Geocoding error:', error);
            return 'Alamat tidak dapat dideteksi';
        }
    }

    /**
     * Get full location with address
     * @returns {Promise} Promise with complete location data
     */
    async getFullLocation() {
        try {
            const coords = await this.getCurrentPosition();
            const address = await this.getAddressFromCoords(
                coords.latitude, 
                coords.longitude
            );

            return {
                ...coords,
                address: address,
                source: 'gps'
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Check if accuracy is good enough
     * @param {number} accuracy - Accuracy in meters
     * @returns {boolean} True if accuracy < 50 meters
     */
    isAccuracyGood(accuracy) {
        return accuracy < 50;
    }

    /**
     * Get accuracy label and color
     * @param {number} accuracy - Accuracy in meters
     * @returns {Object} Object with label and color
     */
    getAccuracyLabel(accuracy) {
        if (accuracy < 20) return { label: 'Sangat Baik', color: '#2ECC71' };
        if (accuracy < 50) return { label: 'Baik', color: '#3498DB' };
        if (accuracy < 100) return { label: 'Cukup', color: '#F1C40F' };
        return { label: 'Rendah', color: '#E74C3C' };
    }

    /**
     * Calculate distance between two coordinates (Haversine formula)
     * @param {number} lat1 - First latitude
     * @param {number} lon1 - First longitude
     * @param {number} lat2 - Second latitude
     * @param {number} lon2 - Second longitude
     * @returns {number} Distance in kilometers
     */
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Radius of the Earth in kilometers
        const dLat = this.toRadians(lat2 - lat1);
        const dLon = this.toRadians(lon2 - lon1);
        
        const a = 
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance = R * c;
        
        return distance;
    }

    /**
     * Convert degrees to radians
     * @param {number} degrees - Angle in degrees
     * @returns {number} Angle in radians
     */
    toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }
}

// Global instance
const geoService = new GeolocationService();
