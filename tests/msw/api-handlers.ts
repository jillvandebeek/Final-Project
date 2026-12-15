/**
 * MSW handlers for our own /api/* routes, used by React component tests (owner: Kai).
 * Bodies must match shared/contracts.ts. Empty by default: add per test with server.use(...).
 */
import type { HttpHandler } from "msw";

export const apiHandlers: HttpHandler[] = [];
