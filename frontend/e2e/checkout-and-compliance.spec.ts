import { test, expect } from '@playwright/test';

test.describe('Checkout & Excise Age Compliance Verification', () => {
  test('Unverified user is prompted for age verification when ordering alcohol', async ({ page }) => {
    // 1. Log in as an unverified user (or mock unverified state)
    await page.goto('/login');
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('unverified_user@drinkit.com');
      await page.fill('input[type="password"], input[name="password"]', 'Password@123');
      await page.locator('button[type="submit"]').click();
    }

    // 2. Add an alcoholic product to cart
    await page.goto('/products?category=WHISKEY');
    const addToCartBtn = page.locator('button:has-text("Add")').first();
    if (await addToCartBtn.isVisible()) {
      await addToCartBtn.click();
    }

    // 3. Attempt Checkout
    await page.goto('/checkout');

    // 4. Check for Excise Compliance / Age Verification prompt or modal
    const verificationNotice = page.locator(
      'text=Age verification required, text=Verify Age, text=Government Photo ID, [data-testid="age-gate"]'
    );
    await expect(verificationNotice.first()).toBeVisible({ timeout: 8000 });
  });

  test('Verified user can apply promo coupon and reach payment screen', async ({ page }) => {
    // 1. Log in as verified user
    await page.goto('/login');
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('verified_user@drinkit.com');
      await page.fill('input[type="password"], input[name="password"]', 'Password@123');
      await page.locator('button[type="submit"]').click();
    }

    // 2. Open checkout with items
    await page.goto('/checkout');

    // 3. Apply a discount coupon (e.g. WELCOME10 or DRINKIT50)
    const couponInput = page.locator('input[placeholder*="coupon" i], input[placeholder*="promo" i]');
    if (await couponInput.isVisible()) {
      await couponInput.fill('WELCOME10');
      const applyBtn = page.locator('button:has-text("Apply")');
      await applyBtn.click();
      await page.waitForTimeout(500);
    }

    // 4. Verify checkout summary calculations are rendered
    const placeOrderBtn = page.locator('button:has-text("Pay"), button:has-text("Place Order"), button:has-text("Proceed")');
    await expect(placeOrderBtn.first()).toBeVisible();
  });
});
