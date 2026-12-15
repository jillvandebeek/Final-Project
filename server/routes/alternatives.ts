/**
 * GET /api/alternatives/:code (owner: Felix). Input is already validated by server/router.ts.
 * Algorithm: architecture section 5, green-score-rules 3, nutrition-rules 4.
 *   product (cached) -> no world score: no_score, no search
 *   pickCategory -> none: no_category
 *   tier 1 category + Belgium; tier 2 category worldwide (if < 3); tier 3 parent + Belgium (if still < 3)
 *   candidates accumulate; rankAlternatives decides. At most 3 searches + 1 taxonomy read.
 * Only a tier 1 failure is an error; later failures return what we have (short CDN cache).
 */
import { MAX_ALTERNATIVES, MIN_ALTERNATIVES, type AlternativesResponse, type AlternativesStatus } from "../../shared/contracts";
import {
  isAmongHighest,
  pickCategory,
  pickParentCategory,
  rankAlternatives,
  type AlternativeCandidate,
  type AlternativeOriginal,
} from "../../shared/domain/alternatives";
import type { Alternative } from "../../shared/model";
import { jsonResponse } from "../http";
import { newDeadline } from "../off/client";
import { CATEGORY_TAG_PATTERN } from "../off/endpoints";
import { loadParents, loadProduct, searchCategory } from "../off/service";
import { failureResponse } from "./respond";

function statusFor(items: Alternative[]): AlternativesStatus {
  if (items.length >= MIN_ALTERNATIVES) return "ok";
  return items.length > 0 ? "few" : "none_better";
}

export async function getAlternatives(code: string): Promise<Response> {
  const deadline = newDeadline();
  const productRes = await loadProduct(code, deadline);
  if (!productRes.ok) return failureResponse(productRes);
  const product = productRes.data;

  const original: AlternativeOriginal = {
    code: product.code,
    name: product.name,
    brand: product.brand,
    greenScore: product.green.grade !== null ? product.green.score : null,
    labels: product.labels,
    nutri: { status: product.nutri.status, grade: product.nutri.grade },
  };
  const category = pickCategory(product.categories);
  let fetchedAt = productRes.fetchedAt;
  let stale = productRes.stale;
  const respond = (status: AlternativesStatus, items: Alternative[], amongHighest: boolean, partial = false) => {
    const body: AlternativesResponse = {
      code: product.code,
      status,
      category,
      basis: "world",
      originalScore: original.greenScore,
      items,
      amongHighest,
      meta: { fetchedAt, stale },
    };
    return jsonResponse(body, stale || partial ? "staleFallback" : "alternatives");
  };

  if (original.greenScore === null) return respond("no_score", [], false);
  if (category === null || !CATEGORY_TAG_PATTERN.test(category)) return respond("no_category", [], false);

  const candidates: AlternativeCandidate[] = [];
  const add = (data: { fetchedAt: string; stale: boolean }) => {
    if (data.fetchedAt < fetchedAt) fetchedAt = data.fetchedAt;
    stale ||= data.stale;
  };

  // Tier 1: its failure is the only one that becomes an error response.
  const tier1 = await searchCategory(category, true, deadline);
  if (!tier1.ok) return failureResponse(tier1);
  add(tier1);
  candidates.push(...tier1.data.map((summary) => ({ summary, tier: 1 as const })));
  let ranked = rankAlternatives(original, candidates, MAX_ALTERNATIVES);
  let partial = false;

  if (ranked.length < MIN_ALTERNATIVES && Date.now() < deadline) {
    const tier2 = await searchCategory(category, false, deadline);
    if (tier2.ok) {
      add(tier2);
      candidates.push(...tier2.data.map((summary) => ({ summary, tier: 2 as const })));
      ranked = rankAlternatives(original, candidates, MAX_ALTERNATIVES);
    } else partial = true;
  }

  if (!partial && ranked.length < MIN_ALTERNATIVES && Date.now() < deadline) {
    const parents = await loadParents(category, deadline);
    const parent = parents.ok ? pickParentCategory(parents.data) : null;
    if (!parents.ok) partial = true;
    if (parent !== null && CATEGORY_TAG_PATTERN.test(parent) && Date.now() < deadline) {
      const tier3 = await searchCategory(parent, true, deadline);
      if (tier3.ok) {
        add(tier3);
        candidates.push(...tier3.data.map((summary) => ({ summary, tier: 3 as const })));
        ranked = rankAlternatives(original, candidates, MAX_ALTERNATIVES);
      } else partial = true;
    }
  }

  const amongHighest = ranked.length === 0 && isAmongHighest(original, candidates);
  return respond(statusFor(ranked), ranked, amongHighest, partial);
}
