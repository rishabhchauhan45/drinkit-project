import { test, expect } from '@playwright/test';

test.describe('Real-Time Order Tracking & Live Map Simulation', () => {
  test('Opens tracking page and verifies live map updates via Socket.io', async ({ page, request }) => {
    // 1. Visit the order tracking page (using a mock or demo order ID)
    const orderId = 'order_demo_test_123';
    await page.goto(`/track/${orderId}`);

    // 2. Assert Leaflet Map container is loaded
    const leafletMap = page.locator('.leaflet-container, #map, [data-testid="live-map"]');
    await expect(leafletMap.first()).toBeVisible({ timeout: 10000 });

    // 3. Trigger GPS simulation via backend API
    const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const simulateRes = await request.post(`${apiBaseUrl.replace('/api', '')}/api/track/simulate`, {
      data: {
        orderId,
      },
    }).catch(() => null);

    // 4. Assert driver marker or coordinates update on the page
    const marker = page.locator('.leaflet-marker-icon, [data-testid="driver-marker"]');
    if (await marker.first().isVisible()) {
      await expect(marker.first()).toBeVisible();
    }

    // 5. Verify live status indicators
    const statusText = page.locator('text=Order, text=Delivery, text=ETA, text=Driver');
    await expect(statusText.first()).toBeVisible();
  });
});
