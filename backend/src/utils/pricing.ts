export const FLAT_DELIVERY_FEE = 20;
export const GST_RATE = 0.05;

export interface OrderPricingBreakdown {
  itemSubtotal: number;
  deliveryFee: number;
  gstAmount: number;
  discount: number;
  grandTotal: number;
}

/**
 * Shared backend order pricing calculation:
 * - Flat ₹20 delivery fee when subtotal > 0
 * - 5% GST rounded cleanly to nearest rupee
 * - Total = itemSubtotal + deliveryFee + gstAmount - discount
 */
export function calculateOrderPricing(
  itemSubtotal: number,
  discount: number = 0
): OrderPricingBreakdown {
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

  const deliveryFee = FLAT_DELIVERY_FEE;
  const gstAmount = Math.round(safeSubtotal * GST_RATE);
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
