/**
 * MSW handlers that stand in for world.openfoodfacts.org (owner: Felix).
 * Responses are the real trimmed samples in docs/samples (never copy them; import them).
 * Add cases per test with server.use(...): HTML 503, 429 then success, timeout, etc.
 */
import { http, HttpResponse } from "msw";
import nutella from "../../docs/samples/product-v3.6-nutella-basic.json";
import biotime from "../../docs/samples/product-v3.6-biotime-organic-spread.json";
import notFound from "../../docs/samples/product-v3.6-not-found.json";
import legacySearch from "../../docs/samples/search-legacy-full-text.json";
import categorySearch from "../../docs/samples/search-v2-category-and-country.json";

const OFF = "https://world.openfoodfacts.org";

const products: Record<string, unknown> = {
  "3017624010701": nutella,
  "5400141101607": biotime,
};

export const offHandlers = [
  http.get(`${OFF}/api/v3.6/product/:file`, ({ params }) => {
    const code = String(params.file).replace(/\.json$/, "");
    const body = products[code];
    return body ? HttpResponse.json(body) : HttpResponse.json(notFound, { status: 404 });
  }),
  http.get(`${OFF}/cgi/search.pl`, () => HttpResponse.json(legacySearch)),
  http.get(`${OFF}/api/v2/search`, () => HttpResponse.json(categorySearch)),
];
