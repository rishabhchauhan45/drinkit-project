"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STORE_COORDINATES = void 0;
exports.calculateDistance = calculateDistance;
exports.calculateETA = calculateETA;
exports.calculateDynamicDeliveryFee = calculateDynamicDeliveryFee;
// Store / Dispatch Hub coordinates (Default: Cyber City, Gurugram / NCR hub)
exports.STORE_COORDINATES = {
    lat: Number(process.env.STORE_LAT) || 28.4595,
    lng: Number(process.env.STORE_LNG) || 77.0266
};
// Earth radius in kilometers
const EARTH_RADIUS_KM = 6371;
/**
 * Calculates great-circle distance between two points using the Haversine formula.
 * @returns Distance in kilometers (rounded to 2 decimal places)
 */
function calculateDistance(coord1, coord2) {
    const lat1Rad = (coord1.lat * Math.PI) / 180;
    const lat2Rad = (coord2.lat * Math.PI) / 180;
    const dLatRad = ((coord2.lat - coord1.lat) * Math.PI) / 180;
    const dLngRad = ((coord2.lng - coord1.lng) * Math.PI) / 180;
    const a = Math.sin(dLatRad / 2) * Math.sin(dLatRad / 2) +
        Math.cos(lat1Rad) * Math.cos(lat2Rad) *
            Math.sin(dLngRad / 2) * Math.sin(dLngRad / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distanceKm = EARTH_RADIUS_KM * c;
    return Math.round(distanceKm * 100) / 100;
}
/**
 * Calculates estimated delivery time (ETA) based on distance and order prep time.
 * @param distanceKm Distance to destination in km
 * @param averageSpeedKmh Average urban delivery speed (default 25 km/h)
 * @param prepTimeMinutes Packaging / store dispatch time (default 10 mins)
 * @returns Estimated minutes to delivery
 */
function calculateETA(distanceKm, averageSpeedKmh = 25, prepTimeMinutes = 10) {
    const transitHours = distanceKm / averageSpeedKmh;
    const transitMinutes = Math.ceil(transitHours * 60);
    return transitMinutes + prepTimeMinutes;
}
/**
 * Calculates dynamic delivery fee based on customer distance from store:
 * - Free delivery for orders >= ₹1,500
 * - Base ₹30 for the first 3 km
 * - ₹10 for each additional km beyond 3 km
 */
function calculateDynamicDeliveryFee(distanceKm, subtotal) {
    const FREE_DELIVERY_THRESHOLD = 1500;
    const BASE_FEE = 30; // covers first 3 km
    const BASE_KM = 3;
    const PER_KM_RATE = 10;
    if (subtotal >= FREE_DELIVERY_THRESHOLD) {
        return {
            deliveryFee: 0,
            baseFee: BASE_FEE,
            distanceFee: 0,
            distanceKm,
            isFreeDelivery: true,
            freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD
        };
    }
    let distanceFee = 0;
    if (distanceKm > BASE_KM) {
        const extraKm = Math.ceil(distanceKm - BASE_KM);
        distanceFee = extraKm * PER_KM_RATE;
    }
    const deliveryFee = BASE_FEE + distanceFee;
    return {
        deliveryFee,
        baseFee: BASE_FEE,
        distanceFee,
        distanceKm,
        isFreeDelivery: false,
        freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD
    };
}
