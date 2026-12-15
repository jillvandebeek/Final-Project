/**
 * Exact Open Food Facts requests used by GreenCart (owner: Felix; seeded by Ada from docs).
 * Every endpoint, parameter and field below is taken from docs/02, docs/03 and docs/07.
 * Do not add fields that are not documented there (CLAUDE.md: never invent fields).
 */
import type { ServerConfig } from "../config";

/** v3.6 product read (doc 07 section 3.1, doc 02 "Recommended fields"). Returns environmental_score_* names. */
export const PRODUCT_FIELDS = [
  "code",
  "product_name",
  "brands",
  "quantity",
  "product_quantity",
  "image_front_small_url",
  "categories_tags",
  "labels_tags",
  "origins_tags",
  "packagings",
  "packaging_tags",
  "environmental_score_grade",
  "environmental_score_score",
  "environmental_score_data.status",
  "environmental_score_data.adjustments",
  "environmental_score_data.agribalyse",
  "environmental_score_data.missing",
  "environmental_score_data.missing_data_warning",
  "environmental_score_data.grades",
  "environmental_score_data.scores",
  "nutriscore_grade",
  "nutrition_grades",
  "nutriscore_score",
  "nutrient_levels",
  "nova_group",
  "allergens_tags",
  "ingredients_analysis_tags",
  "states_tags",
  "misc_tags",
] as const;

/** Legacy full text search (doc 07 section 3.2, doc 03). Returns ecoscore_* names. */
export const SEARCH_FIELDS = [
  "code",
  "product_name",
  "brands",
  "quantity",
  "product_quantity",
  "ecoscore_grade",
  "ecoscore_score",
  "nutriscore_grade",
  "nutrition_grades",
  "image_front_small_url",
  "labels_tags",
] as const;

/** v2 structured search for alternatives (doc 07 section 3.5). Returns ecoscore_* names. */
export const ALTERNATIVES_FIELDS = [
  "code",
  "product_name",
  "brands",
  "quantity",
  "product_quantity",
  "ecoscore_grade",
  "ecoscore_score",
  "nutriscore_grade",
  "nutrition_grades",
  "image_front_small_url",
  "labels_tags",
] as const;

/**
 * 24, not 50: live check 15 December 2026 (docs/specs/off-live-checks-2026-12-15.md, L7 and L8) got the HTML 503
 * "login required" page for page_size=50 and JSON for page_size=24 with an otherwise identical URL.
 * 24 is the value in the doc 03 example request.
 */
export const ALTERNATIVES_PAGE_SIZE = 24;

/** GET /api/v3.6/product/{code}.json?fields=...&cc=be&lc=en  (404 = not found). */
export function productUrl(cfg: ServerConfig, code: string): string {
  const u = new URL(`/api/v3.6/product/${encodeURIComponent(code)}.json`, cfg.offBaseUrl);
  u.searchParams.set("fields", PRODUCT_FIELDS.join(","));
  u.searchParams.set("cc", cfg.country);
  u.searchParams.set("lc", cfg.language);
  return u.toString();
}

/** GET /cgi/search.pl?search_terms=...&search_simple=1&action=process&json=1&page_size=..&fields=... */
export function searchUrl(cfg: ServerConfig, query: string, pageSize: number): string {
  const u = new URL("/cgi/search.pl", cfg.offBaseUrl);
  u.searchParams.set("search_terms", query);
  u.searchParams.set("search_simple", "1");
  u.searchParams.set("action", "process");
  u.searchParams.set("json", "1");
  u.searchParams.set("page_size", String(pageSize));
  u.searchParams.set("fields", SEARCH_FIELDS.join(","));
  return u.toString();
}

/**
 * GET /api/v2/search?categories_tags={cat}[&countries_tags=en:belgium]&page_size=24&fields=...
 * One simple filter only: no "|" OR filters, no ecoscore_tags, no sort_by (doc 03 live findings).
 */
export function alternativesUrl(cfg: ServerConfig, category: string, belgiumOnly: boolean): string {
  const u = new URL("/api/v2/search", cfg.offBaseUrl);
  u.searchParams.set("categories_tags", category);
  if (belgiumOnly) u.searchParams.set("countries_tags", "en:belgium");
  u.searchParams.set("page_size", String(ALTERNATIVES_PAGE_SIZE));
  u.searchParams.set("fields", ALTERNATIVES_FIELDS.join(","));
  return u.toString();
}

/**
 * Fallback for alternatives when /api/v2/search answers with the HTML "login required" page (orchestrator
 * decision, 15 December 2026). Legacy tag criteria, doc 03 "Full text name search" and doc 07 section 3.2:
 *   GET /cgi/search.pl?action=process&json=1&tagtype_0=categories&tag_contains_0=contains&tag_0={slug}
 *       [&tagtype_1=countries&tag_contains_1=contains&tag_1=belgium]&page_size=24&fields=...
 * The tag value uses the unprefixed form of the docs examples (tag_0=breakfast_cereals, tag_1=belgium).
 * NOT CONFIRMED LIVE: the one test (off-live-checks L9) got the HTML 503 page too.
 * Throws on a category that does not match CATEGORY_TAG_PATTERN (never build a URL from unchecked input).
 */
export function legacyCategoryUrl(cfg: ServerConfig, category: string, belgiumOnly: boolean): string {
  if (!CATEGORY_TAG_PATTERN.test(category)) throw new Error("Invalid category tag");
  const u = new URL("/cgi/search.pl", cfg.offBaseUrl);
  u.searchParams.set("action", "process");
  u.searchParams.set("json", "1");
  u.searchParams.set("tagtype_0", "categories");
  u.searchParams.set("tag_contains_0", "contains");
  u.searchParams.set("tag_0", category.slice("en:".length));
  if (belgiumOnly) {
    u.searchParams.set("tagtype_1", "countries");
    u.searchParams.set("tag_contains_1", "contains");
    u.searchParams.set("tag_1", "belgium");
  }
  u.searchParams.set("page_size", String(ALTERNATIVES_PAGE_SIZE));
  u.searchParams.set("fields", ALTERNATIVES_FIELDS.join(","));
  return u.toString();
}

/**
 * Category parents for alternatives tier 3 (doc 03 "Picking the category", green-score-rules 3.1).
 * GET /api/v2/taxonomy?tagtype=categories&tags={C}&fields=name,parents,children&lc=en  (cache 7 days).
 */
export function taxonomyUrl(cfg: ServerConfig, category: string): string {
  const u = new URL("/api/v2/taxonomy", cfg.offBaseUrl);
  u.searchParams.set("tagtype", "categories");
  u.searchParams.set("tags", category);
  u.searchParams.set("fields", "name,parents,children");
  u.searchParams.set("lc", cfg.language);
  return u.toString();
}

/** Attribution link (doc 06). */
export function offProductPage(code: string): string {
  return `https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`;
}

/** Category tags we accept in an upstream URL (building-netlify-functions skill). */
export const CATEGORY_TAG_PATTERN = /^en:[a-z0-9-]+$/;
