import { test, expect } from '@playwright/test';

test('page behavior end-to-end', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=Kanban Board MVP')).toBeVisible();
  await expect(page.locator('text=Backlog')).toBeVisible();

  await page.fill('input[placeholder="Card title"]', 'Playwright card');
  await page.fill('input[placeholder="Description"]', 'E2E validation');
  await page.click('button:has-text("Add Card")');
  await expect(page.locator('text=Playwright card')).toBeVisible();

  // Test dragging to empty column
  const card = page.locator('text=Playwright card').first();
  const emptyColumn = page.locator('text=Drop cards here').first();

  await card.dragTo(emptyColumn);
  await expect(page.locator('text=Playwright card')).toBeVisible();
});
