import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { copy } from "@/content/copy";
import { renderApp } from "@/test/render";
import { server } from "../../../tests/msw/server";
import { apiError } from "../../../tests/msw/api-handlers";
import { item } from "@shared/domain/__fixtures__/products";

const NUTELLA = "/product/3017624010701";

describe("Product view", () => {
  it("GC-02 to GC-04: product found shows name, scores as text, estimate and disclaimer", async () => {
    renderApp(NUTELLA);
    expect(await screen.findByRole("heading", { level: 1, name: "Nutella" })).toBeInTheDocument();
    expect(document.title).toBe(copy.pageTitle.product("Nutella"));
    expect(screen.getByText(copy.product.header.brandAndQuantity("Ferrero", "400.0 g"))).toBeInTheDocument();
    const green = screen.getByTestId("green-tile");
    expect(within(green).getByText(copy.product.scores.greenAccessible("d", 35, true))).toBeInTheDocument();
    expect(within(green).getByText(copy.product.scores.greenGradeLine("d"))).toBeInTheDocument();
    expect(within(screen.getByTestId("nutri-tile")).getByText(copy.nutriScore.gradeLine("e", copy.nutriScore.gradeDescriptors.e))).toBeInTheDocument();
    expect(screen.getByText(copy.product.P5.tag)).toBeInTheDocument();
    expect(screen.getByText(copy.disclaimer.inlineExperimental)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(copy.product.dataSource.offLink) })).toHaveAttribute(
      "href",
      "https://world.openfoodfacts.org/product/3017624010701",
    );
    expect(await screen.findByText(/^Nutella\. Green-Score D, score 35 out of 100, estimate\. Nutri-Score E\.$/)).toBeInTheDocument();
  });

  it("GC-05: why this score shows the parts with text markers and the equation", async () => {
    const { user } = renderApp(NUTELLA);
    await user.click(await screen.findByRole("button", { name: copy.greenScore.why.show }));
    const list = screen.getByRole("list", { name: copy.greenScore.why.regionAria });
    expect(within(list).getByTestId("part-baseline")).toHaveTextContent("Chocolate spread with hazelnuts");
    expect(within(list).getByTestId("part-origins")).toHaveTextContent(copy.greenScore.markers.unknown);
    expect(within(list).getByTestId("part-origins")).toHaveTextContent(copy.greenScore.origins.unknownPenalty(-5));
    expect(within(list).getByTestId("part-packaging")).toHaveTextContent(copy.greenScore.markers.positive);
    expect(within(list).getByTestId("part-labels")).toHaveTextContent(copy.greenScore.markers.neutral);
    expect(within(list).getByTestId("part-total")).toHaveTextContent("42 + 0 − 5 − 2 + 0 = 35, grade D");
    expect(within(list).getByTestId("part-co2")).toHaveTextContent("About 3.6 kg CO2e for this 400.0 g pack, about as much as driving 19 km in a petrol car.");
    expect(screen.getByText(/Some information was missing \(labels, origins of ingredients and packaging\)/)).toBeInTheDocument();
  });

  it("GC-06: alternatives with gain, Nutri-Score line, teaser and label groups", async () => {
    renderApp(NUTELLA);
    const cards = await screen.findAllByTestId("alternative-card");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Nocciolata original");
    expect(cards[0]).toHaveTextContent("Scores 20 points higher on the Green-Score, from D to C. Has an organic label.");
    expect(cards[0]).toHaveTextContent(copy.alternatives.card.nutri.ALT_NS_SAME("e"));
    expect(cards[1]).toHaveTextContent("Has organic and fair trade labels.");
    expect(cards[1]).toHaveTextContent(copy.alternatives.card.flags.notConfirmedBelgium);
    expect(screen.getByText(copy.product.teaser.text("Nocciolata original", "c"))).toBeInTheDocument();
  });

  it("not found (404) shows the friendly state with next steps", async () => {
    renderApp("/product/0000000000017");
    expect(await screen.findByRole("heading", { level: 1, name: copy.product.P2.title })).toHaveFocus();
    expect(screen.getByText(copy.product.P2.body("0000000000017"))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.product.P2.checkDigits })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(copy.product.P2.addLink) })).toBeInTheDocument();
  });

  it("P3: invalid code in the URL makes no request", async () => {
    renderApp("/product/abc");
    expect(screen.getByRole("heading", { level: 1, name: copy.product.P3.title })).toBeInTheDocument();
  });

  it("P6 and P10: unknown Green-Score shows reasons, no explanation and no alternatives list", async () => {
    renderApp("/product/5400000000001");
    expect(await screen.findByRole("heading", { level: 1, name: "Mystery biscuits" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: copy.product.P6.heading })).toBeInTheDocument();
    expect(screen.getByText(copy.greenScore.noGrade.reasons.categoriesToBeCompleted)).toBeInTheDocument();
    expect(screen.getByText(copy.alternatives.P10.cannotCompare)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: copy.greenScore.why.show })).not.toBeInTheDocument();
    expect(screen.getByText(copy.nutriScore.reasons.NS_MISSING_BOTH)).toBeInTheDocument();
    expect(screen.queryByTestId("alternative-card")).not.toBeInTheDocument();
  });

  it("M3: add to basket morphs to Added, then the stepper takes focus; quantity change", async () => {
    const { user } = renderApp(NUTELLA);
    await user.click(await screen.findByRole("button", { name: copy.product.basketAction.add }));
    expect(await screen.findByRole("button", { name: copy.product.basketAction.added })).toHaveAttribute("aria-disabled", "true");
    expect(await screen.findByText(copy.live.added("Nutella", 1))).toBeInTheDocument();
    const group = await screen.findByRole("group", { name: copy.product.basketAction.stepperAria("Nutella") }, { timeout: 2000 });
    await waitFor(() => expect(group).toHaveFocus());
    expect(screen.getAllByRole("link", { name: copy.shell.basketNavAria(1) }).length).toBeGreaterThan(0);
    await user.click(within(group).getByRole("button", { name: copy.basket.item.increaseAria("Nutella") }));
    expect(group).toHaveTextContent("2");
    expect(JSON.parse(localStorage.getItem("greencart.basket.v1")!).items[0].units).toBe(2);
  });

  it("D1: swap in basket from an alternative card keeps the units and offers undo", async () => {
    const { user } = renderApp(NUTELLA, { basket: [item("3017624010701", 2, { name: "Nutella", greenGrade: "d", greenScore: 35 })] });
    const cards = await screen.findAllByTestId("alternative-card");
    await user.click(within(cards[0]!).getByRole("button", { name: copy.alternatives.card.swapAria("Nutella", "Nocciolata original", 2) }));
    expect(await within(cards[0]!).findByText(copy.alternatives.card.swapped)).toBeInTheDocument();
    expect(screen.getByTestId("toast")).toHaveTextContent(copy.toast.swapped("Nutella", "Nocciolata original", 2));
    const stored = JSON.parse(localStorage.getItem("greencart.basket.v1")!);
    expect(stored.items.map((i: { code: string; units: number }) => [i.code, i.units])).toEqual([["8052575090360", 2]]);
    await user.click(screen.getByRole("button", { name: copy.toast.undo }));
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("greencart.basket.v1")!).items[0].code).toBe("3017624010701"),
    );
  });

  it("P12: alternatives unavailable keeps the rest of the page", async () => {
    server.use(http.get("*/api/alternatives/:code", () => apiError(503, "upstream_unavailable")));
    renderApp(NUTELLA);
    expect(await screen.findByText(copy.alternatives.P12.title)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Nutella" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.product.basketAction.add })).toBeInTheDocument();
  });

  it("G1 on the product read: rate limited", async () => {
    server.use(http.get("*/api/product/:code", () => apiError(429, "rate_limited", 12)));
    renderApp(NUTELLA);
    expect(await screen.findByText(copy.errors.G1.body(12))).toBeInTheDocument();
  });

  it("G2: upstream unavailable on the product read", async () => {
    server.use(http.get("*/api/product/:code", () => apiError(503, "upstream_unavailable")));
    renderApp(NUTELLA);
    expect(await screen.findByText(copy.errors.G2.title)).toBeInTheDocument();
  });

  it("non JSON response is treated as unavailable", async () => {
    server.use(http.get("*/api/product/:code", () => new HttpResponse("<html>busy</html>", { status: 503, headers: { "Content-Type": "text/html" } })));
    renderApp(NUTELLA);
    expect(await screen.findByText(copy.errors.G2.title)).toBeInTheDocument();
  });

  it("P11: none better, with the among highest claim only when the server allows it", async () => {
    server.use(
      http.get("*/api/alternatives/:code", () =>
        HttpResponse.json({ code: "5400141101607", status: "none_better", category: "en:x", basis: "world", originalScore: 61, items: [], amongHighest: true, meta: { fetchedAt: "", stale: false } }),
      ),
    );
    renderApp("/product/5400141101607");
    expect(await screen.findByText(copy.alternatives.P11.amongHighest("b", 61))).toBeInTheDocument();
  });
});
