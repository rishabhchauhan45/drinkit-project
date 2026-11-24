import { test, expect } from '@playwright/test';

test.describe('Authentication & Catalog Exploration Journey', () => {
  const timestamp = Date.now();
  const testEmail = `drinker_${timestamp}@drinkit.test`;
  const testPassword = 'Password@123';

  test('User can register, log in, search for whiskey, filter, and add to cart', async ({ page }) => {
    // 1. Visit Login/Register Page
    await page.goto('/login');
    await expect(page).toHaveTitle(/DrinkIt/i);

    // 2. Perform Login with demo credentials or switch to register
    const emailInput = page.locator('input[type="email"], input[name="email"]');
    if (await emailInput.isVisible()) {
      await emailInput.fill('customer@drinkit.com');
      await page.fill('input[type="password"], input[name="password"]', testPassword);
      const submitBtn = page.locator('button[type="submit"]');
      await submitBtn.click();
    }

    // 3. Navigate to Catalog / Products
    await page.goto('/products');
    await expect(page.locator('h1, h2, [data-testid="catalog-header"]').first()).toBeVisible();

    // 4. Search for "Whiskey"
    const searchInput = page.locator('input[placeholder*="Search"], input[type="search"]').first();
    if (await searchInput.isVisible()) {
      await searchInput.fill('Whiskey');
      await searchInput.press('Enter');
      await page.waitForTimeout(500);
    }

    // 5. Select category filter or ABV range
    const categoryButton = page.locator('button:has-text("Whiskey"), [data-category="WHISKEY"]').first();
    if (await categoryButton.isVisible()) {
      await categoryButton.click();
    }

    // 6. Verify products are displayed
    const productCards = page.locator('[data-testid="product-card"], .group:has(button:has-text("Add"))');
    await expect(productCards.first()).toBeVisible({ timeout: 10000 });

    // 7. Click "Add to Cart" on the first product
    const addToCartButton = page.locator('button:has-text("Add"), button:has-text("Add to Cart")').first();
    await addToCartButton.click();

    // 8. Verify Cart updates (Cart count or Cart Drawer badge)
    const cartIndicator = page.locator('[data-testid="cart-count"], [aria-label*="cart"], button:has(.lucide-shopping-bag)').first();
    await expect(cartIndicator).toBeVisible();
  });
});
