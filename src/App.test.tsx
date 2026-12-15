import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { copy } from "@/content/copy";
import { renderApp } from "@/test/render";

describe("App shell", () => {
  it("shows the home heading, landmarks, skip link and the Open Food Facts attribution", () => {
    renderApp("/");
    expect(screen.getByRole("heading", { level: 1, name: copy.home.title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: copy.shell.skipLink })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: new RegExp(copy.footer.attributionLinkLabel) })).toHaveAttribute(
      "href",
      copy.footer.attributionHref,
    );
    expect(within(footer).getByText(copy.footer.greenScoreDisclaimer)).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("shows the first visit disclaimer and remembers the dismissal", async () => {
    const { user } = renderApp("/");
    await user.click(screen.getByRole("button", { name: copy.disclaimer.banner.dismiss }));
    await waitFor(() => expect(screen.queryByRole("region", { name: copy.disclaimer.banner.aria })).not.toBeInTheDocument());
    expect(localStorage.getItem("gc.disclaimerSeen")).toBe("1");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("renders the About page from copy.about.build with anchors", () => {
    renderApp("/about");
    expect(screen.getByRole("heading", { level: 1, name: copy.about.title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "How the basket score works" })).toHaveAttribute("id", "basket-method");
    expect(screen.getByRole("table", { name: "Green-Score grades" })).toBeInTheDocument();
    expect(screen.getByText(/at least 5 points higher/)).toBeInTheDocument();
  });

  it("shows page not found for unknown routes", () => {
    renderApp("/nope");
    expect(screen.getByRole("heading", { level: 1, name: copy.notFoundPage.title })).toHaveFocus();
    expect(document.title).toBe(copy.pageTitle.notFound);
  });
});
