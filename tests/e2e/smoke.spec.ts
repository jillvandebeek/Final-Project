/** Smoke test (owner: Quinn). Run: npx playwright install chromium, then npm run e2e. */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("home page renders with attribution and no axe violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "GreenCart" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Food Facts" })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
});
