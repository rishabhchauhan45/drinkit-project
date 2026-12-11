import RiderDashboardView from '@/components/delivery/RiderDashboardView';

export const metadata = {
  title: 'Rider Portal • DrinkIt Dispatch',
  description: 'Standalone delivery partner portal with RLS-scoped assigned orders, live Socket.io alerts, and GPS simulator.',
};

export default function RiderPortalPage() {
  return <RiderDashboardView />;
}
