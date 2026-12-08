"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GST_RATE = exports.FLAT_DELIVERY_FEE = void 0;
exports.calculateOrderPricing = calculateOrderPricing;
exports.FLAT_DELIVERY_FEE = 20;
exports.GST_RATE = 0.05;
/**
 * Shared backend order pricing calculation:
 * - Flat ₹20 delivery fee when subtotal > 0
 * - 5% GST rounded cleanly to nearest rupee
 * - Total = itemSubtotal + deliveryFee + gstAmount - discount
 */
function calculateOrderPricing(itemSubtotal, discount = 0) {
    const safeSubtotal = Math.max(0, Math.round(itemSubtotal));
    if (safeSubtotal <= 0) {
        return {
            itemSubtotal: 0,
            deliveryFee: 0,
            gstAmount: 0,
            discount: 0,
            grandTotal: 0,
        };
    }
    const deliveryFee = exports.FLAT_DELIVERY_FEE;
    const gstAmount = Math.round(safeSubtotal * exports.GST_RATE);
    const safeDiscount = Math.max(0, Math.round(discount));
    const grandTotal = Math.max(0, safeSubtotal + deliveryFee + gstAmount - safeDiscount);
    return {
        itemSubtotal: safeSubtotal,
        deliveryFee,
        gstAmount,
        discount: safeDiscount,
        grandTotal,
    };
}
