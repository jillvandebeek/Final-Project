import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { copy } from "@/content/copy";
import { renderApp } from "@/test/render";
import { parseBasket } from "@/lib/basket-storage";
import { item } from "@shared/domain/__fixtures__/products";

const NUTELLA = item("3017624010701", 1, {
  name: "Nutella",
  greenGrade: "d",
  greenScore: 35,
  quantityGrams: 400,
  co2PerKg: 9.11,
  topAlternative: { code: "8052575090360", name: "Nocciolata original", greenGrade: "c", greenScore: 55 },
});
const BIOTIME = item("5400141101607", 2, { name: "Bio-Time spread", greenGrade: "b", greenScore: 61, quantityGrams: 400, co2PerKg: 7.564940134 });
const UNKNOWN = item("5400000000001", 1, { name: "Mystery biscuits", greenGrade: null, greenScore: null, quantityGrams: null, co2PerKg: null });

describe("Basket view", () => {
  it("K1: empty state", () => {
    renderApp("/basket");
    expect(screen.getByRole("heading", { level: 1, name: copy.basket.heading })).toBeInTheDocument();
    expect(screen.getByText(copy.basket.K1.title)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.basket.K1.button })).toBeInTheDocument();
  });

  it("GC-08 and GC-09: example F gives 52 C, coverage 2 of 3, 9.7 kg CO2e, best swap to about 59", () => {
    renderApp("/basket", { basket: [NUTELLA, BIOTIME, UNKNOWN] });
    const summary = screen.getByTestId("basket-summary");
    expect(within(summary).getByText(copy.basket.summary.accessible("c", 52))).toBeInTheDocument();
    expect(within(summary).getByText(copy.basket.K7.coverage(2, 3))).toBeInTheDocument();
    expect(within(summary).getByText(copy.basket.co2.total(9.695952, 51.03))).toBeInTheDocument();
    expect(within(summary).getByText(copy.basket.co2.coverage(2, 3))).toBeInTheDocument();
    expect(screen.getByText(copy.basket.item.notCounted)).toBeInTheDocument();
    expect(screen.getByText(copy.basket.item.weightEstimated(500))).toBeInTheDocument();
    const swap = screen.getByTestId("best-swap");
    expect(swap).toHaveTextContent("would change the basket score from 52 to about 59 on the Green-Score (grade stays C)");
    expect(screen.getByText(copy.disclaimer.inlineExperimental)).toBeInTheDocument();
  });

  it("quantity change updates the score and announces it (debounced)", async () => {
    const { user } = renderApp("/basket", { basket: [NUTELLA, BIOTIME] });
    const [first] = screen.getAllByTestId("basket-item");
    await user.click(within(first!).getByRole("button", { name: copy.basket.item.increaseAria("Nutella") }));
    // (35 * 800 + 61 * 800) / 1600 = 48
    expect(within(screen.getByTestId("basket-summary")).getByText(copy.basket.summary.accessible("c", 48))).toBeInTheDocument();
    expect(await screen.findByText(copy.live.quantityChanged("Nutella", 2, "c", 48), {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it("decrease at 1 is aria-disabled and explains Remove", () => {
    renderApp("/basket", { basket: [NUTELLA] });
    const dec = screen.getByRole("button", { name: copy.basket.item.decreaseAria("Nutella") });
    expect(dec).toHaveAttribute("aria-disabled", "true");
    expect(dec).toHaveAccessibleDescription(copy.basket.item.minReached);
  });

  it("M9: remove with undo restores the item at its position and moves focus", async () => {
    const { user } = renderApp("/basket", { basket: [NUTELLA, BIOTIME] });
    await user.click(screen.getByRole("button", { name: copy.basket.item.removeAria("Nutella") }));
    await waitFor(() => expect(screen.getAllByTestId("basket-item")).toHaveLength(1));
    expect(screen.getByRole("link", { name: "Bio-Time spread" })).toHaveFocus();
    expect(screen.getByTestId("toast")).toHaveTextContent(copy.toast.removed("Nutella"));
    expect(await screen.findByText(copy.live.removed("Nutella"))).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.toast.undo }));
    await waitFor(() => expect(screen.getAllByTestId("basket-item")).toHaveLength(2));
    expect(screen.getAllByTestId("basket-item")[0]).toHaveTextContent("Nutella");
    expect(screen.getByRole("link", { name: "Nutella" })).toHaveFocus();
  });

  it("removing the last item focuses the empty state heading", async () => {
    const { user } = renderApp("/basket", { basket: [NUTELLA] });
    await user.click(screen.getByRole("button", { name: copy.basket.item.removeAria("Nutella") }));
    await waitFor(() => expect(screen.getByRole("heading", { name: copy.basket.K1.title })).toHaveFocus());
  });

  it("GC-15: best swap from the basket replaces the item, keeps units and focuses the new item", async () => {
    const { user } = renderApp("/basket", { basket: [NUTELLA, BIOTIME] });
    await user.click(screen.getByRole("button", { name: copy.basket.K9.swapAria("Nutella", "Nocciolata original", 1) }));
    await waitFor(() => expect(screen.getByRole("link", { name: "Nocciolata original" })).toHaveFocus());
    await waitFor(() => expect(screen.getAllByTestId("basket-item")).toHaveLength(2));
    expect(screen.getAllByTestId("basket-item")[0]).toHaveTextContent("Nocciolata original");
    expect(screen.getByTestId("toast")).toHaveTextContent(copy.toast.swapped("Nutella", "Nocciolata original", 1));
  });

  it("K6: only unscored items", () => {
    renderApp("/basket", { basket: [UNKNOWN] });
    expect(screen.getAllByText(copy.basket.K6.title).length).toBeGreaterThan(0);
    expect(screen.getByText(copy.basket.K7.coverage(0, 1))).toBeInTheDocument();
    expect(screen.getByText(copy.basket.co2.none)).toBeInTheDocument();
  });
});

describe("basket storage", () => {
  it("GC-07 c7: corrupted data gives an empty basket", () => {
    expect(parseBasket("{not json")).toEqual([]);
    expect(parseBasket(JSON.stringify({ version: 2, items: [] }))).toEqual([]);
    expect(parseBasket(JSON.stringify({ version: 1, items: [{ code: "abc", units: 1 }] }))).toEqual([]);
  });

  it("keeps valid items and coerces wrong field types to null", () => {
    const raw = JSON.stringify({
      version: 1,
      items: [
        { code: "123", units: 2, snapshotAt: "x", snapshot: { name: 5, greenGrade: "a+", greenScore: "90", image: "javascript:alert(1)" } },
        { code: "456", units: 0, snapshot: {} },
      ],
    });
    const items = parseBasket(raw);
    expect(items).toHaveLength(1);
    expect(items[0]!.snapshot).toMatchObject({ name: null, greenGrade: "a-plus", greenScore: null, image: null });
  });

  it("GC-07 c5: the basket survives a reload", async () => {
    const { user, unmount } = renderApp("/product/3017624010701");
    await user.click(await screen.findByRole("button", { name: copy.product.basketAction.add }));
    unmount();
    const stored = localStorage.getItem("greencart.basket.v1");
    expect(parseBasket(stored)).toHaveLength(1);
  });
});
