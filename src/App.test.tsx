import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("App shell", () => {
  it("shows the app name and the Open Food Facts attribution", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "GreenCart" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Food Facts" })).toHaveAttribute(
      "href",
      "https://world.openfoodfacts.org",
    );
  });
});
