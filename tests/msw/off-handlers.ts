/**
 * MSW handlers that stand in for world.openfoodfacts.org (owner: Felix).
 * Responses are the real trimmed samples in docs/samples, served through server/off/fixtures.ts
 * (the same data as OFF_MODE=fixtures). Never copy fixtures; import them.
 * Add cases per test with server.use(...): HTML 503, 429 then success, timeout, tiers, etc.
 */
import { http, HttpResponse } from "msw";
import { fixtureResponse } from "../../server/off/fixtures";

export const OFF = "https://world.openfoodfacts.org";

const fromFixtures = ({ request }: { request: Request }) => {
  const { status, body } = fixtureResponse(request.url);
  return HttpResponse.json(body as Record<string, unknown>, { status });
};

export const offHandlers = [
  http.get(`${OFF}/api/v3.6/product/:file`, fromFixtures),
  http.get(`${OFF}/cgi/search.pl`, fromFixtures),
  http.get(`${OFF}/api/v2/search`, fromFixtures),
  http.get(`${OFF}/api/v2/taxonomy`, fromFixtures),
];

/** The HTML 503 page OFF sends to anonymous users for blocked searches (docs/03 finding 1). */
export const loginRequiredHtml = () =>
  new HttpResponse(
    "<html><body>Due to heavy abuse by LLMs and scrapers, this page is only accessible to logged-in users with an Open Food Facts account.</body></html>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
