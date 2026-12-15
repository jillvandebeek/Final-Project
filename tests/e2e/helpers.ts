/**
 * Shared e2e helpers (owner: Quinn).
 * - Blocks every request to *.openfoodfacts.org from the browser (product photos, official badges),
 *   so tests never touch Open Food Facts. Our own /api/* is served from fixtures by the dev server.
 * - Collects uncaught page errors; each test fails if one happens.
 * - axe helper: fails on serious or critical WCAG 2.x A/AA violations (DoD 5), returns the rest.
 */
import { test as base, expect, type Page, type Request } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export const NUTELLA = "3017624010701";
export const BIOTIME = "5400141101607";
export const NOT_FOUND = "0000000000017";

/** Fixture dependent tests only make sense against the local OFF_MODE=fixtures server. */
export const isRemote = !!process.env.E2E_BASE_URL;

type Fixtures = { pageErrors: string[]; apiCalls: string[] };

export const test = base.extend<Fixtures>({
  pageErrors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await use(errors);
    expect(errors, "uncaught errors in the page").toEqual([]);
  },
  apiCalls: async ({ page }, use) => {
    const calls: string[] = [];
    page.on("request", (req: Request) => {
      const u = new URL(req.url());
      if (u.pathname.startsWith("/api/")) calls.push(u.pathname + u.search);
    });
    await use(calls);
  },
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/([a-z0-9-]+\.)*openfoodfacts\.org\//, (route) => route.abort("blockedbyclient"));
    await use(page);
  },
});

export { expect };

/** Skip the first visit disclaimer (GC-11 c3 has its own test). */
export async function dismissDisclaimerUpFront(page: Page) {
  await page.addInitScript(() => window.localStorage.setItem("gc.disclaimerSeen", "1"));
}

export async function expectNoSeriousAxeViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = (vs: typeof results.violations) =>
    vs.map((v) => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length} nodes: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")})`);
  const minor = results.violations.filter((v) => !serious.includes(v));
  if (minor.length) console.log(`[axe ${label}] moderate/minor:\n  ${summary(minor).join("\n  ")}`);
  expect(summary(serious), `axe serious/critical violations on ${label}`).toEqual([]);
}

/** Barcode form on Home: the textbox and the submit button. */
export function barcodeForm(page: Page) {
  return {
    input: page.getByRole("textbox", { name: "Barcode (8 to 14 digits)" }),
    submit: page.getByRole("button", { name: "Look up" }),
  };
}

export function nameSearchForm(page: Page) {
  const form = page.getByRole("search", { name: "Search by product name" });
  return {
    input: form.getByRole("searchbox", { name: "Search by product name" }),
    submit: form.getByRole("button", { name: "Search" }),
  };
}
