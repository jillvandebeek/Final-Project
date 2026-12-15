/**
 * Test helpers for React component tests (owner: Kai): full app render inside a MemoryRouter with
 * fresh providers, plus jsdom gaps (IntersectionObserver, matchMedia, scrollTo, scrollIntoView).
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import type { BasketItem } from "@shared/model";
import { App } from "@/App";
import { AppProviders, createQueryClient } from "@/providers";
import { resetFirstViewForTests } from "@/lib/hooks";

afterEach(() => cleanup());

class IO {
  private cb: IntersectionObserverCallback;
  constructor(cb: IntersectionObserverCallback) {
    this.cb = cb;
  }
  observe(el: Element) {
    setTimeout(() => this.cb([{ isIntersecting: true, target: el, intersectionRatio: 1 } as IntersectionObserverEntry], this as unknown as IntersectionObserver), 0);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

if (typeof window !== "undefined") {
  window.IntersectionObserver ??= IO as unknown as typeof IntersectionObserver;
  window.matchMedia ??= ((query: string) => ({
    matches: query.includes("reduce"),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView ??= function () {};
}

export function renderApp(path = "/", options: { basket?: BasketItem[] } = {}) {
  localStorage.clear();
  sessionStorage.clear();
  // Treat the first view like a route change so focus behaviour is testable.
  resetFirstViewForTests(false);
  const user = userEvent.setup();
  const utils = render(
    <AppProviders client={createQueryClient()} initialBasket={options.basket}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </AppProviders>,
  );
  return { user, ...utils };
}
