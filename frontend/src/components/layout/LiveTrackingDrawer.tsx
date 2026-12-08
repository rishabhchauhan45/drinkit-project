'use client';

import { useDispatch, useSelector } from 'react-redux';
import { Drawer } from '@/components/ui/drawer';
import { setTrackingDrawerOpen } from '@/store/slices/uiSlice';
import type { RootState } from '@/store/store';
import OrderTracker from '@/components/delivery/OrderTracker';

export default function LiveTrackingDrawer() {
  const dispatch = useDispatch();
  const isOpen = useSelector((state: RootState) => state.ui.isTrackingDrawerOpen);
  const orderId = useSelector((state: RootState) => state.ui.trackingOrderId);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={() => dispatch(setTrackingDrawerOpen(false))}
      title={`Live Order Tracking • #${orderId.slice(-6).toUpperCase()}`}
      side="right"
      width="max-w-2xl"
    >
      <div className="p-5 sm:p-6 bg-slate-50 dark:bg-[#090D16] min-h-full">
        <OrderTracker orderId={orderId} initialStatus="CONFIRMED" />
      </div>
    </Drawer>
  );
}
