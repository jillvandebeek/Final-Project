/**
 * Main journeys (owner: Quinn). Run against the local dev server in OFF_MODE=fixtures.
 * Fixture facts (docs/samples): Nutella has no product_quantity (only "400.0 g" text), so the app
 * correctly uses the 500 g default weight and shows CO2 per kg only (green-score-rules 2.11 note).
 * Bio-Time v3.6 has product_quantity 400 and co2_total only (no baseline score).
 */
import { test, expect, NUTELLA, BIOTIME, NOT_FOUND, isRemote, dismissDisclaimerUpFront, expectNoSeriousAxeViolations, barcodeForm, nameSearchForm } from "./helpers";

test.skip(isRemote, "fixture dependent journeys run only against the local OFF_MODE=fixtures server");

test.describe("barcode lookup to basket (GC-01, GC-02, GC-03, GC-04, GC-05, GC-07, GC-08, GC-09)", () => {
  test("typed barcode with spaces -> Nutella with scores and explanation -> basket score and coverage", async ({ page, pageErrors, apiCalls }) => {
    void pageErrors;
    await dismissDisclaimerUpFront(page);
    await page.goto("/");

    // GC-01 c2: spaces are removed before the lookup.
    const bc = barcodeForm(page);
    await bc.input.fill("3017 6240 10701");
    await bc.input.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/product/${NUTELLA}$`));

    // GC-02 c1: name, brand, quantity text, barcode.
    await expect(page.getByRole("heading", { level: 1, name: "Nutella" })).toBeVisible();
    await expect(page).toHaveTitle("Nutella · GreenCart");
    await expect(page.getByText("Ferrero · 400.0 g")).toBeVisible();
    await expect(page.getByText(`Barcode ${NUTELLA}`)).toBeVisible();
    expect(apiCalls).toContain(`/api/product/${NUTELLA}`);

    // GC-03 c1, c3, c6, c7: Belgian D 35, estimate, accessible text.
    const green = page.getByTestId("green-tile");
    await expect(green).toContainText("D · High impact");
    await expect(green).toContainText("35/100");
    await expect(green.getByText("Green-Score D, score 35 out of 100, estimate")).toBeAttached();
    await expect(page.getByText("Estimate", { exact: true }).first()).toBeVisible();

    // GC-04 c1, c4: Nutri-Score E as text.
    await expect(page.getByTestId("nutri-tile")).toContainText("Nutri-Score E");

    // GC-02 c6: link to the product on OFF.
    await expect(page.getByRole("link", { name: /View on Open Food Facts/ })).toHaveAttribute(
      "href",
      `https://world.openfoodfacts.org/product/${NUTELLA}`,
    );

    // GC-05 c1, c3, c8, c10, c12: explanation parts, markers as text, equation, estimate line, CO2 per kg.
    const why = page.getByRole("heading", { name: "Why this score" }).locator("xpath=ancestor::section[1]");
    await expect(why).toContainText("Some information was missing (labels, origins of ingredients and packaging)");
    await why.getByRole("button", { name: "Show the details" }).click();
    await expect(why).toContainText("Chocolate spread with hazelnuts");
    await expect(why).toContainText("42/100");
    await expect(why).toContainText("The origin of the ingredients is not known, so a penalty of 5 points was applied.");
    await expect(why).toContainText("glass jar");
    await expect(why).toContainText("The packaging information is incomplete.");
    await expect(why).toContainText("No ingredients that threaten species were detected.");
    await expect(why).toContainText("42 + 0 − 5 − 2 + 0 = 35, grade D");
    await expect(why).toContainText("About 9.1 kg CO2e per kg of product. The pack size is unknown");
    for (const marker of ["Negative", "No effect", "Unknown", "Positive"]) {
      await expect(why.getByText(marker, { exact: true }).first()).toBeVisible();
    }

    // GC-06 c5: alternatives from the fixture search, all greener than 35.
    const alts = page.getByRole("heading", { name: "Greener alternatives" }).locator("xpath=ancestor::section[1]");
    await expect(alts).toContainText("Nocciolata original");
    await expect(alts).toContainText("+20 points");
    expect(apiCalls).toContain(`/api/alternatives/${NUTELLA}`);

    // GC-07 c1: add with confirmation; stepper replaces the button.
    await page.getByRole("button", { name: "Add to basket" }).first().click();
    await expect(page.getByRole("group", { name: "Quantity of Nutella in your basket" })).toBeVisible();
    await expect(page.getByText("Added Nutella to your basket. 1 product in basket.")).toBeAttached();

    // Second product: Bio-Time B 61, Nutri unknown.
    await page.goto(`/product/${BIOTIME}`);
    await expect(page.getByRole("heading", { level: 1, name: "Pâte à tartiner aux noisettes" })).toBeVisible();
    await expect(page.getByTestId("green-tile")).toContainText("61/100");
    await expect(page.getByTestId("green-tile")).toContainText("B · Low impact");
    await expect(page.getByTestId("nutri-tile")).toContainText("Nutri-Score unknown");
    const why2 = page.getByRole("heading", { name: "Why this score" }).locator("xpath=ancestor::section[1]");
    await why2.getByRole("button", { name: /details/ }).click().catch(() => {});
    await expect(why2).toContainText("EU organic and Fairtrade International");
    await expect(why2).toContainText("+20 points");
    // GC-05 c9 with product_quantity: 7.56 x 0.4 = 3.0 kg, about 16 km.
    await expect(why2).toContainText("About 3.0 kg CO2e for this 400 g pack");
    await expect(why2).toContainText("16 km");
    await page.getByRole("button", { name: "Add to basket" }).first().click();
    await expect(page.getByRole("group", { name: /Quantity of Pâte à tartiner aux noisettes/ })).toBeVisible();

    // GC-08: Nutella 500 g default (no product_quantity in the fixture) x 35, Bio-Time 400 g x 61.
    // (35*500 + 61*400) / 900 = 46.56 -> 47, grade C; estimate because of the default weight.
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Basket, 2 products/ }).first().click();
    await expect(page).toHaveURL(/\/basket$/);
    const summary = page.getByTestId("basket-summary");
    await expect(summary).toContainText("47/100");
    await expect(summary.getByText("Basket score C, 47 out of 100")).toBeAttached();
    await expect(summary).toContainText("Based on 2 of 2 products");
    await expect(summary).toContainText("Some weights are estimated (500 g per unit");
    // GC-09: 9.11*0.5 + 7.5649*0.4 = 7.58 -> about 7.6 kg CO2e, 39.9 -> 40 km.
    await expect(summary).toContainText("About 7.6 kg CO2e, about as much as driving 40 km in a petrol car.");
    await expect(page.getByTestId("basket-item").filter({ hasText: "Nutella" })).toContainText("Weight estimated (500 g per unit)");

    // GC-07 c2: adding again raises the quantity instead of a second line.
    await page.goto(`/product/${NUTELLA}`);
    const stepper = page.getByRole("group", { name: "Quantity of Nutella in your basket" });
    await stepper.getByRole("button", { name: /Increase|Add one/i }).click();
    await page.goto("/basket");
    await expect(page.getByTestId("basket-item")).toHaveCount(2);
    // (35*1000 + 61*400) / 1400 = 42.43 -> 42, grade D.
    await expect(page.getByTestId("basket-summary").getByText("Basket score D, 42 out of 100")).toBeAttached();

    // GC-07 c5: restored after reload.
    await page.reload();
    await expect(page.getByTestId("basket-item")).toHaveCount(2);

    // GC-07 c4 + GC-08 c6: remove updates the totals without reload.
    await page.getByTestId("basket-item").filter({ hasText: "Nutella" }).getByRole("button", { name: /Remove/ }).click();
    await expect(page.getByTestId("basket-item")).toHaveCount(1);
    await expect(page.getByTestId("basket-summary").getByText("Basket score B, 61 out of 100")).toBeAttached();
    await expect(page.getByTestId("basket-summary")).toContainText("Based on 1 of 1 products");
    await expectNoSeriousAxeViolations(page, "basket");
  });

  test("product view has no serious axe violations (Nutella, details open)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByRole("heading", { level: 1, name: "Nutella" })).toBeVisible();
    await page.getByRole("button", { name: "Show the details" }).click();
    await expect(page.getByRole("heading", { name: "Greener alternatives" })).toBeVisible();
    await expect(page.getByText("Nocciolata original").first()).toBeVisible();
    await expectNoSeriousAxeViolations(page, "product");
  });

  test("Bio-Time is among the highest in its category: positive message, no list (GC-06 c10)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.goto(`/product/${BIOTIME}`);
    const alts = page.getByRole("heading", { name: "Greener alternatives" }).locator("xpath=ancestor::section[1]");
    await expect(alts).toContainText("one of the highest Green-Scores in this category");
    await expect(alts.getByRole("button", { name: "Add to basket" })).toHaveCount(0);
  });
});

test.describe("basket edge cases (GC-07)", () => {
  test("empty basket explains how to add products (GC-07 c9)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.goto("/basket");
    await expect(page.getByRole("heading", { level: 1, name: "Your basket" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your basket is empty" })).toBeVisible();
    await expectNoSeriousAxeViolations(page, "empty basket");
  });

  test("corrupted basket storage starts empty without a crash (GC-07 c7)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.addInitScript(() => window.localStorage.setItem("greencart.basket.v1", "{not json[[["));
    await page.goto("/basket");
    await expect(page.getByRole("heading", { name: "Your basket is empty" })).toBeVisible();
  });
});

test.describe("name search (GC-10)", () => {
  test("no request while typing, one request on submit, results open a product view", async ({ page, pageErrors, apiCalls }) => {
    void pageErrors;
    await dismissDisclaimerUpFront(page);
    await page.goto("/");
    const s = nameSearchForm(page);
    await s.input.pressSequentially("hazelnut spread", { delay: 30 });
    await page.waitForTimeout(800);
    expect(apiCalls.filter((c) => c.startsWith("/api/search")), "no search as you type").toEqual([]);

    await s.submit.click();
    await expect(page).toHaveURL(/\/search\?q=hazelnut(%20|\+)spread$/);
    await expect(page.getByRole("heading", { level: 1, name: "Results for “hazelnut spread”" })).toBeVisible();
    await expect.poll(() => apiCalls.filter((c) => c.startsWith("/api/search")).length).toBe(1);

    // c4: each row has name, brand and both grades in its accessible name.
    const rows = page.getByRole("main").getByRole("link", { name: /Nocciolata/ });
    await expect(rows.first()).toHaveAccessibleName(/Rigoni di Asiago.*Green-Score D.*Nutri-Score E/);
    await expectNoSeriousAxeViolations(page, "search results");

    // c5: selecting a result opens its product view (this code is not in the fixtures, so it is "not found").
    await rows.first().click();
    await expect(page).toHaveURL(/\/product\/8052575090230$/);
    await expect(page.getByRole("heading", { level: 1, name: "We could not find this product" })).toBeVisible();
  });

  test("empty or one letter query sends nothing and shows a hint (GC-10 c2)", async ({ page, pageErrors, apiCalls }) => {
    void pageErrors;
    await page.goto("/");
    const s = nameSearchForm(page);
    await s.input.fill("   ");
    await s.submit.click();
    await expect(page.getByText("Type at least 2 letters of a product name.")).toBeVisible();
    await expect(s.input).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(/\/$/);
    expect(apiCalls.filter((c) => c.startsWith("/api/search"))).toEqual([]);
  });

  test("search unavailable from the proxy shows the R6 message (GC-10 c8)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.route("**/api/search?*", (route) =>
      route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "upstream_unavailable", message: "test" }) }),
    );
    await page.goto("/search?q=nutella");
    await expect(page.getByText(/temporarily unavailable/i).first()).toBeVisible();
    await expect(page.getByText(/barcode/i).first()).toBeVisible();
  });
});

test.describe("not found and invalid input (GC-01, GC-02)", () => {
  test("unknown barcode shows the not found state with a link to add it on OFF (GC-02 c3)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.goto("/");
    const bc = barcodeForm(page);
    await bc.input.fill(NOT_FOUND);
    await bc.submit.click();
    await expect(page).toHaveURL(new RegExp(`/product/${NOT_FOUND}$`));
    await expect(page.getByRole("heading", { level: 1, name: "We could not find this product" })).toBeVisible();
    await expect(page).toHaveTitle("Product not found · GreenCart");
    await expect(page.getByText(`Barcode ${NOT_FOUND} is not in the Open Food Facts database yet.`)).toBeVisible();
    await expect(page.getByRole("link", { name: /Add it on Open Food Facts/ })).toHaveAttribute("href", `https://world.openfoodfacts.org/product/${NOT_FOUND}`);
    await expectNoSeriousAxeViolations(page, "not found");

    // "Check the digits" goes back to Home with the barcode prefilled.
    await page.getByRole("button", { name: "Check the digits" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(barcodeForm(page).input).toHaveValue(NOT_FOUND);
  });

  const invalid: { input: string; message: string; case: string }[] = [
    { input: "12345", message: "You typed 5 digits. A barcode has 8 to 14 digits.", case: "too short (c3)" },
    { input: "123456789012345", message: "You typed 15 digits. A barcode has 8 to 14 digits.", case: "too long (c3)" },
    { input: "30176abc10701", message: "Only digits are allowed. Remove letters and other signs.", case: "letters (c4)" },
    { input: "", message: "Type the barcode number first.", case: "empty (c5)" },
  ];
  for (const c of invalid) {
    test(`invalid barcode ${c.case}: inline message linked to the field, no request (GC-01)`, async ({ page, pageErrors, apiCalls }) => {
      void pageErrors;
      await page.goto("/");
      const bc = barcodeForm(page);
      await bc.input.fill(c.input);
      await bc.submit.click();
      const msg = page.getByText(c.message);
      await expect(msg).toBeVisible();
      // c6: linked to the field and focus stays in the field.
      await expect(bc.input).toHaveAttribute("aria-invalid", "true");
      const errId = await msg.getAttribute("id");
      expect(errId).toBeTruthy();
      expect(await bc.input.getAttribute("aria-describedby")).toContain(errId!);
      await expect(bc.input).toBeFocused();
      await expect(page).toHaveURL(/\/$/);
      expect(apiCalls.filter((u) => u.startsWith("/api/product"))).toEqual([]);
    });
  }

  test("invalid code in the URL shows P3 without calling the API", async ({ page, pageErrors, apiCalls }) => {
    void pageErrors;
    await page.goto("/product/123");
    await expect(page.getByRole("heading", { level: 1, name: "This does not look like a barcode" })).toBeVisible();
    expect(apiCalls).toEqual([]);
  });
});

test.describe("resilience (GC-06 c13, GC-12)", () => {
  test("alternatives unavailable (HTML 503 upstream) keeps the product view working", async ({ page, pageErrors }) => {
    void pageErrors;
    // What the proxy returns when OFF answers the HTML "login required" 503 (server/off/client.ts).
    await page.route("**/api/alternatives/*", (route) =>
      route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "upstream_unavailable", message: "html" }) }),
    );
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByRole("heading", { level: 1, name: "Nutella" })).toBeVisible();
    await expect(page.getByText("Alternatives are temporarily unavailable.").first()).toBeVisible();
    await expect(page.getByTestId("green-tile")).toContainText("35/100");
    await page.getByRole("button", { name: "Add to basket" }).first().click();
    await expect(page.getByRole("group", { name: "Quantity of Nutella in your basket" })).toBeVisible();
  });

  test("rate limited product read shows the busy message with a retry button (GC-12 c2 c5)", async ({ page, pageErrors }) => {
    void pageErrors;
    let limited = true;
    await page.route("**/api/product/*", (route) => {
      if (limited) {
        return route.fulfill({
          status: 429,
          contentType: "application/json",
          headers: { "Retry-After": "1" },
          body: JSON.stringify({ error: "rate_limited", message: "test", retryAfter: 1 }),
        });
      }
      return route.continue();
    });
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByText("Lots of requests right now")).toBeVisible();
    const retry = page.getByRole("button", { name: "Try again" });
    await expect(retry).toBeVisible();
    await expect(retry).toBeEnabled({ timeout: 5_000 });
    limited = false;
    await retry.click();
    await expect(page.getByRole("heading", { level: 1, name: "Nutella" })).toBeVisible();
  });

  test("a hanging request ends in the timeout state, not an endless spinner (GC-12 c7)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.route("**/api/product/*", () => {
      /* never answer */
    });
    await page.clock.install();
    await page.goto(`/product/${NUTELLA}`);
    await page.clock.runFor(21_000); // CLIENT_TIMEOUT_MS is 20 s (src/lib/api.ts)
    await expect(page.getByText("This is taking too long")).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  test("offline: banner shown and the basket stays visible (GC-12 c6)", async ({ page, context, pageErrors }) => {
    void pageErrors;
    await page.goto(`/product/${BIOTIME}`);
    await page.getByRole("button", { name: "Add to basket" }).first().click();
    await page.goto("/basket");
    await expect(page.getByTestId("basket-item")).toHaveCount(1);
    await context.setOffline(true);
    await expect(page.getByTestId("offline-banner")).toBeVisible();
    await expect(page.getByTestId("basket-item")).toHaveCount(1);
    await expect(page.getByTestId("basket-summary")).toContainText("61");
    await context.setOffline(false);
  });
});

test.describe("reduced motion (WCAG 2.3.3, prefers-reduced-motion)", () => {
  test.use({ reducedMotion: "reduce" });

  test("score shows its final value at once, no count up", async ({ page, pageErrors }) => {
    void pageErrors;
    const seen: string[] = [];
    await page.exposeFunction("__qaRecord", (t: string) => seen.push(t));
    // Record every text the score line shows from first paint.
    await page.addInitScript(() => {
      const obs = new MutationObserver(() => {
        const tile = document.querySelector('[data-testid="green-tile"]');
        const t = tile?.textContent?.match(/(\d+)\/100/)?.[0];
        if (t) (window as unknown as { __qaRecord: (s: string) => void }).__qaRecord(t);
      });
      document.addEventListener("DOMContentLoaded", () => obs.observe(document.body, { subtree: true, childList: true, characterData: true }));
    });
    expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches).catch(() => true)).toBe(true);
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByTestId("green-tile")).toContainText("35/100");
    await page.waitForTimeout(700);
    expect(new Set(seen), "only the final value was ever rendered").toEqual(new Set(["35/100"]));
    // The tile is fully opaque (no fade in) as soon as it renders.
    expect(await page.getByTestId("green-tile").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("control: without reduced motion the score tile fades in (proves the check above can fail)", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.route(/openfoodfacts\.org/, (r) => r.abort());
    const opacities: string[] = [];
    await page.exposeFunction("__qaOpacity", (o: string) => opacities.push(o));
    await page.addInitScript(() => {
      let done = false;
      const obs = new MutationObserver(() => {
        const tile = document.querySelector('[data-testid="green-tile"]');
        if (tile && !done) {
          done = true;
          (window as unknown as { __qaOpacity: (s: string) => void }).__qaOpacity(getComputedStyle(tile).opacity);
        }
      });
      document.addEventListener("DOMContentLoaded", () => obs.observe(document.body, { subtree: true, childList: true }));
    });
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByTestId("green-tile")).toContainText("35/100");
    expect(Number(opacities[0]), "tile starts transparent and fades in").toBeLessThan(1);
    await ctx.close();
  });

  test("QA-02 known bug: without reduced motion the score number never counts up (M1 reveal)", async ({ browser }) => {
    test.fail(true, "QA-02: CountUp is mounted with play=false (useInView is false on first render), so it starts at the final value and animates 35 -> 35");
    const ctx = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.route(/openfoodfacts\.org/, (r) => r.abort());
    const seen: string[] = [];
    await page.exposeFunction("__qaRecord", (t: string) => seen.push(t));
    await page.addInitScript(() => {
      const obs = new MutationObserver(() => {
        const t = document.querySelector('[data-testid="green-tile"]')?.textContent?.match(/(\d+)\/100/)?.[0];
        if (t) (window as unknown as { __qaRecord: (s: string) => void }).__qaRecord(t);
      });
      document.addEventListener("DOMContentLoaded", () => obs.observe(document.body, { subtree: true, childList: true, characterData: true }));
    });
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByTestId("green-tile")).toContainText("35/100");
    await page.waitForTimeout(300);
    await ctx.close();
    expect(new Set(seen).size, "intermediate values rendered").toBeGreaterThan(1);
  });
});

test.describe("crowdsourced data edge cases (exploratory regression)", () => {
  test("HTML in name and brand, no image, no quantity: shown as plain text, no script runs (GC-02 c2 c7)", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.setViewportSize({ width: 320, height: 700 });
    const evil = `<img src=x onerror="window.__xss=1">Extra ${"Superlong ".repeat(12)}hazelnut spread <script>window.__xss=2</script>`;
    await page.route(`**/api/product/${NUTELLA}`, async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      body.product = { ...body.product, name: evil, brand: "<b>Brand</b>", image: null, quantityText: null, quantityGrams: null };
      await route.fulfill({ response: res, json: body });
    });
    let dialog = false;
    page.on("dialog", (d) => {
      dialog = true;
      void d.dismiss();
    });
    await page.goto(`/product/${NUTELLA}`);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toContainText("<script>window.__xss=2</script>");
    await expect(page.getByText("<b>Brand</b>")).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    expect(dialog).toBe(false);
    await expect(page.getByTestId("green-tile")).toContainText("35/100");
  });

  test("very long name made of normal words reflows at 320 px", async ({ page, pageErrors }) => {
    void pageErrors;
    await page.setViewportSize({ width: 320, height: 700 });
    await page.route(`**/api/product/${NUTELLA}`, async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      body.product = { ...body.product, name: "Organic hazelnut and cocoa spread with ".repeat(8).trim(), image: null, quantityText: null };
      await route.fulfill({ response: res, json: body });
    });
    await page.goto(`/product/${NUTELLA}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Organic hazelnut");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "no horizontal scrolling at 320 px").toBeLessThanOrEqual(0);
  });
});

test("QA-04 known bug: a long compound word in a product name overflows at 320 px (WCAG 1.4.10)", async ({ page }) => {
  test.fail(true, "QA-04: product title has no overflow-wrap, a 40 character word (common in Dutch and German names) causes horizontal scrolling");
  await page.setViewportSize({ width: 320, height: 700 });
  await page.route(`**/api/product/${NUTELLA}`, async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.product = { ...body.product, name: "Hazelnootchocoladepastaontbijtbroodbeleg biologisch" };
    await route.fulfill({ response: res, json: body });
  });
  await page.goto(`/product/${NUTELLA}`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hazelnoot");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
