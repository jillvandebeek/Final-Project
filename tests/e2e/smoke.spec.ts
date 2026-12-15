/** Smoke test (owner: Quinn): Home renders, attribution and disclaimers present, axe clean. GC-11. */
import { test, expect, expectNoSeriousAxeViolations } from "./helpers";

test("home renders with both forms, attribution, licenses and no serious axe violations", async ({ page, pageErrors }) => {
  void pageErrors;
  await page.goto("/");
  await expect(page).toHaveTitle("GreenCart: check a product");
  await expect(page.getByRole("heading", { level: 1, name: "Check a product" })).toBeVisible();
  await expect(page.getByRole("banner")).toContainText("GreenCart");

  // Two separate forms (orchestrator decision).
  await expect(page.getByRole("search", { name: "Search by product name" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Barcode (8 to 14 digits)" })).toBeVisible();

  // GC-11 c1: footer credits Open Food Facts with a link and names the three licenses.
  const footer = page.getByRole("contentinfo");
  const offLink = footer.getByRole("link", { name: /openfoodfacts\.org/ });
  await expect(offLink).toHaveAttribute("href", /^https:\/\/(world\.)?openfoodfacts\.org\/?$/);
  await expect(footer).toContainText("Open Database License (ODbL)");
  await expect(footer).toContainText("Database Contents License (DbCL)");
  await expect(footer).toContainText("CC BY-SA");
  await expect(footer).toContainText("experimental in other countries");
  // GC-11 c4: About reachable from every screen.
  await expect(footer.getByRole("link", { name: "About the scores" })).toBeVisible();

  await expectNoSeriousAxeViolations(page, "home");
});

test("first visit disclaimer can be dismissed and stays dismissed (GC-11 c3)", async ({ page, pageErrors }) => {
  void pageErrors;
  await page.goto("/");
  const banner = page.getByRole("region", { name: /Green-Score/ }).filter({ hasText: "developed for France" });
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Got it" }).click();
  await expect(banner).toBeHidden();
  // Focus goes back to the view heading, not lost on body.
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Check a product" })).toBeVisible();
  await expect(page.getByText("developed for France and is still experimental in other countries, such as Belgium. Its formula can change as it is improved.")).toBeHidden();
});

test("About the scores page explains the basket method and the disclaimer (GC-08 c8, GC-11 c4 c5)", async ({ page, pageErrors }) => {
  void pageErrors;
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "About the scores" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How the basket score works" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Data and licenses" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(/experimental/i);
  await expect(page.getByRole("main")).toContainText(/estimate/i);
  await expectNoSeriousAxeViolations(page, "about");
});
