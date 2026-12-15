import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { copy } from "@/content/copy";
import { renderApp } from "@/test/render";
import { server } from "../../../tests/msw/server";
import { apiError } from "../../../tests/msw/api-handlers";

describe("Home forms and search", () => {
  it("GC-10 c1: typing sends no request; submit searches and shows results", async () => {
    const spy = vi.fn();
    server.events.on("request:start", spy);
    const { user } = renderApp("/");
    await user.type(screen.getByRole("searchbox", { name: copy.home.nameSearch.label }), "hazelnut spread");
    expect(spy).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: copy.home.nameSearch.submit }));
    expect(await screen.findByRole("heading", { level: 1, name: copy.search.heading("hazelnut spread") })).toHaveFocus();
    expect(await screen.findByRole("link", { name: /^Nutella, Ferrero\. Green-Score D/ })).toHaveAttribute("href", "/product/3017624010701");
    expect(screen.getByRole("link", { name: /Unnamed product \(5400000000001\)/ })).toBeInTheDocument();
    expect(await screen.findByText(copy.live.results(3))).toBeInTheDocument();
    server.events.removeAllListeners();
  });

  it("S2: too short query shows an inline error and no request", async () => {
    const spy = vi.fn();
    server.events.on("request:start", spy);
    const { user } = renderApp("/");
    const input = screen.getByRole("searchbox", { name: copy.home.nameSearch.label });
    await user.type(input, " a {Enter}");
    expect(screen.getByText(copy.home.S2.tooShort)).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveFocus();
    expect(spy).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it.each([
    ["12345", copy.home.B3x.wrongLength(5)],
    ["123456789012345", copy.home.B3x.wrongLength(15)],
    ["30176abc10701", copy.home.B3x.digitsOnly],
    ["", copy.home.B3x.empty],
  ])("GC-01: barcode %j is rejected inline", async (value, message) => {
    const { user } = renderApp("/");
    const input = screen.getByLabelText(copy.home.barcode.label);
    if (value) await user.type(input, value);
    await user.click(screen.getByRole("button", { name: copy.home.barcode.submit }));
    const error = screen.getByText(message);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain(error.id);
    expect(input).toHaveFocus();
  });

  it("GC-01 c2: spaces are stripped and the product opens", async () => {
    const { user } = renderApp("/");
    await user.type(screen.getByLabelText(copy.home.barcode.label), "3017 6240 10701{Enter}");
    expect(await screen.findByRole("heading", { level: 1, name: "Nutella" })).toBeInTheDocument();
  });

  it("R3: no results state", async () => {
    renderApp("/search?q=nothing%20here");
    expect(await screen.findByText(copy.search.R3.title("nothing here"))).toBeInTheDocument();
  });

  it("R6: search unavailable suggests the barcode", async () => {
    server.use(http.get("*/api/search", () => apiError(503, "upstream_unavailable")));
    renderApp("/search?q=nutella");
    expect(await screen.findByText(copy.search.R6.title)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.search.R6.barcodeButton })).toBeInTheDocument();
  });

  it("G1: rate limited shows a countdown and a disabled retry", async () => {
    server.use(http.get("*/api/search", () => apiError(429, "rate_limited", 20)));
    renderApp("/search?q=nutella");
    expect(await screen.findByText(copy.errors.G1.title)).toBeInTheDocument();
    expect(screen.getByText(copy.errors.G1.body(20))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: copy.errors.G1.retry })).toBeDisabled();
  });

  it("G3: offline shows the offline message", async () => {
    server.use(http.get("*/api/search", () => HttpResponse.error()));
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    renderApp("/search?q=nutella");
    expect(await screen.findByTestId("error-offline")).toBeInTheDocument();
    expect(screen.getByTestId("offline-banner")).toHaveTextContent(copy.errors.G3.banner);
    online.mockRestore();
  });
});
