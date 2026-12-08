export const FLAT_DELIVERY_FEE = 20;
export const GST_RATE = 0.05;

export interface BillBreakdown {
  itemSubtotal: number;
  deliveryFee: number;
  gstAmount: number;
  couponDiscount: number;
  grandTotal: number;
}

/**
 * Shared frontend bill calculation matching backend orderController pricing:
 * - Flat ₹20 delivery fee when cart has items (₹0 when empty)
 * - 5% GST on itemSubtotal
 * - grandTotal = itemSubtotal + deliveryFee + gstAmount - couponDiscount
 */
export function calculateBillBreakdown(
  itemSubtotal: number,
  couponDiscount: number = 0
): BillBreakdown {
  const safeSubtotal = Math.max(0, Math.round(itemSubtotal));
  if (safeSubtotal <= 0) {
    return {
      itemSubtotal: 0,
      deliveryFee: 0,
      gstAmount: 0,
      couponDiscount: 0,
      grandTotal: 0,
    };
  }

  const deliveryFee = FLAT_DELIVERY_FEE;
  const gstAmount = Math.round(safeSubtotal * GST_RATE);
  const safeDiscount = Math.max(0, Math.round(couponDiscount));
  const grandTotal = Math.max(0, safeSubtotal + deliveryFee + gstAmount - safeDiscount);

  return {
    itemSubtotal: safeSubtotal,
    deliveryFee,
    gstAmount,
    couponDiscount: safeDiscount,
    grandTotal,
  };
}
