/** One MSW server for all tests (owner: Ada). Unhandled requests fail the test: tests never reach the real API. */
import { setupServer } from "msw/node";
import { apiHandlers } from "./api-handlers";
import { offHandlers } from "./off-handlers";

export const server = setupServer(...offHandlers, ...apiHandlers);
