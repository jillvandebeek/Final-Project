/**
 * GreenCart user facing copy, English (first draft).
 * Owner of wording: Wren (ux-writer). Human readable deck with rationale: docs/specs/copy.md.
 *
 * Rules for this file
 * - Plain strings and small template functions only. No React, no app logic.
 * - Keys are stable. Dutch and French files must export the same shape (type `Copy`).
 * - State IDs (H1, S2, P5, K9, G1 ...) come from docs/specs/ux-flows-and-states.md (Lucas).
 * - Environmental wording follows docs/specs/green-score-rules.md (Sven).
 * - Nutri-Score wording follows docs/specs/nutrition-rules.md (Nora), sections 1 to 4 only.
 * - Numbers passed into templates are already computed by the app (scores, km, shares).
 *   The helpers below only format them for reading.
 * - No dash used as punctuation in prose. Hyphens inside names (Green-Score, Nutri-Score, A+) are fine.
 */

/* ------------------------------------------------------------------ */
/* Shared key types (kept local so this file has no imports)           */
/* ------------------------------------------------------------------ */

export type GreenGradeKey = "a-plus" | "a" | "b" | "c" | "d" | "e" | "f";
export type NutriGradeKey = "a" | "b" | "c" | "d" | "e";
export type MarkerKey = "positive" | "negative" | "neutral" | "unknown";
export type Co2StageKey = "agriculture" | "processing" | "packaging" | "transportation" | "distribution" | "consumption";
export type MissingDataKey = "labels" | "origins" | "packagings" | "ingredients";
export type LabelGroupKey = "organic" | "fairTrade";
export type NutrientKey = "fat" | "saturated-fat" | "sugars" | "salt";

/** Values the About page needs from config (never hard code the numbers in components). */
export interface AboutConfig {
  /** MIN_GAIN_POINTS in green-score-rules.md 3.3 (5). */
  minGainPoints: number;
  /** DEFAULT_WEIGHT_G_PER_UNIT in green-score-rules.md 4.1 (500). */
  defaultWeightG: number;
  /** KG_CO2E_PER_KM_PETROL_CAR in green-score-rules.md 2.8 (0.19). */
  kgCo2ePerKm: number;
  /** MAX_RESULTS in green-score-rules.md 3.3 (5). */
  maxAlternatives: number;
}

export type AboutBlock =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; caption: string; head: string[]; rows: string[][] };

export interface AboutSection {
  /** Anchor id from ux-flows-and-states.md 2.1. */
  id: string;
  heading: string;
  blocks: AboutBlock[];
}

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

const MINUS = "−"; // real minus sign for equations and signed values

const plural = (n: number, one: string, other: string): string => (n === 1 ? one : other);

/** "a", "a and b", "a, b and c". */
const joinList = (items: string[]): string => {
  const last = items.at(-1);
  if (last === undefined) return "";
  if (items.length === 1) return last;
  return `${items.slice(0, -1).join(", ")} and ${last}`;
};

/** +20, −5, 0 */
const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `${MINUS}${Math.abs(n)}` : "0");

/** "1 point", "5 points" (always the absolute value). */
const pointsText = (n: number): string => {
  const a = Math.abs(n);
  return `${a} ${plural(a, "point", "points")}`;
};

/** Sven 2.8 rounding: 1 kg or more with one decimal, below 1 kg in whole grams. */
const co2Text = (kg: number): string => {
  const g = Math.round(kg * 1000);
  return g < 1000 ? `${g} g CO2e` : `${kg.toFixed(1)} kg CO2e`;
};

/** Car comparison phrase; km is already CO2 / factor (Sven 2.8, 4.4). */
const carText = (km: number): string =>
  km < 1
    ? "less than driving 1 km in a petrol car"
    : `about as much as driving ${Math.round(km)} km in a petrol car`;

/** "a penalty of 2 points" or "no penalty" (value is the negative malus from the data). */
const penaltyText = (value: number): string => (value === 0 ? "no penalty" : `a penalty of ${pointsText(value)}`);

const percent = (n: number): string => `${Math.round(n)}%`;

const gradeLabels: Record<GreenGradeKey, string> = {
  "a-plus": "A+",
  a: "A",
  b: "B",
  c: "C",
  d: "D",
  e: "E",
  f: "F",
};

/** Official impact words per grade (green-score-rules.md 1.6). */
const impactWords: Record<GreenGradeKey, string> = {
  "a-plus": "very low",
  a: "very low",
  b: "low",
  c: "moderate",
  d: "high",
  e: "very high",
  f: "very high",
};

const nutriLabels: Record<NutriGradeKey, string> = { a: "A", b: "B", c: "C", d: "D", e: "E" };

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const g = (grade: GreenGradeKey): string => gradeLabels[grade];
const n = (grade: NutriGradeKey): string => nutriLabels[grade];

const greenAccessible = (grade: GreenGradeKey, score: number, estimated = false): string =>
  `Green-Score ${g(grade)}, score ${score} out of 100${estimated ? ", estimate" : ""}`;

const basketStatusText = (grade: GreenGradeKey | null, score: number | null): string =>
  grade !== null && score !== null ? `Basket score ${g(grade)}, ${score}` : "No basket score yet";

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */

export const copyEn = {
  /** Kept for the existing imports in App.tsx (copy.app.name, copy.app.tagline). */
  app: {
    name: "GreenCart",
    tagline: "Check how your groceries score on the Green-Score and Nutri-Score.",
  },

  format: {
    gradeLabel: g,
    nutriLabel: n,
    impactWord: (grade: GreenGradeKey): string => impactWords[grade],
    signed,
    points: pointsText,
    co2: co2Text,
    car: carText,
    percent,
    list: joinList,
    /** Score out of 100 for badges and chips, e.g. "35/100". Pass the clamped display value. */
    scoreOutOf: (score: number): string => `${score}/100`,
  },

  /** Document titles per route (ux-flows-and-states.md 2.1). */
  pageTitle: {
    home: "GreenCart: check a product",
    search: (query: string): string => `Results for ${query} · GreenCart`,
    product: (name: string): string => `${name} · GreenCart`,
    productLoading: "Loading product · GreenCart",
    productNotFound: "Product not found · GreenCart",
    basket: "Your basket · GreenCart",
    about: "About the scores · GreenCart",
    notFound: "Page not found · GreenCart",
  },

  /** App shell: skip link, header, bottom bar (2.2). */
  shell: {
    skipLink: "Skip to main content",
    wordmarkAria: "GreenCart, go to the start page",
    navAria: "Main",
    nav: {
      search: "Search",
      basket: "Basket",
      about: "About",
    },
    /** Accessible name of the basket link including the count badge. */
    basketNavAria: (count: number): string =>
      count === 0 ? "Basket" : `Basket, ${count} ${plural(count, "product", "products")}`,
    /** Visually hidden text after the visible "Basket" label; together they read "Basket, 2 products". Aria, 2026-12-15. */
    basketNavCount: (count: number): string => `, ${count} ${plural(count, "product", "products")}`,
    backToResults: "Back to results",
    opensInNewTab: "(opens in a new tab)",
    loading: "Loading",
  },

  /** Global footer, every view (2.3, GC-11, doc 06). Leonie approves. */
  footer: {
    /** Kept for SiteFooter.tsx: rendered as `{attribution} <a>{attributionLinkLabel}</a>`. */
    attribution:
      "Product data from Open Food Facts, a free database built by volunteers. Database under the Open Database License (ODbL), product facts under the Database Contents License (DbCL), images under CC BY-SA.",
    attributionLinkLabel: "Visit openfoodfacts.org",
    attributionHref: "https://openfoodfacts.org",
    greenScoreDisclaimer:
      "The Green-Score was developed for France and is still experimental in other countries, such as Belgium. Its formula can change.",
    dataDisclaimer: "Data is added by volunteers and may be incomplete or wrong.",
    notEndorsed: "GreenCart is an independent project. It is not run or endorsed by Open Food Facts.",
    aboutScoresLink: "About the scores",
    aboutDataLink: "About the data",
  },

  /** Disclaimers D1 to D6 (green-score-rules.md 5.1). */
  disclaimer: {
    /** M12 first visit banner, Home, Product and Basket. */
    banner: {
      aria: "Notice about the Green-Score",
      title: "About the Green-Score",
      body: "The Green-Score was developed for France and is still experimental in other countries, such as Belgium. Its formula can change as it is improved.",
      dismiss: "Got it",
      learnMore: "Learn more",
    },
    /** Inline note under the Green-Score block and under the basket score (not dismissible). */
    inlineExperimental: "The Green-Score is experimental outside France.",
    inlineExperimentalLink: "About the scores",
    /** D1, full text from Open Food Facts (doc 04), used on the About page. */
    offFullText:
      "The Green-Score was initially developed for France and it is being extended to other European countries. The Green-Score formula is subject to change as it is regularly improved.",
    /** D2, next to every estimated score. */
    estimate: "Some information was missing, so this score is an estimate.",
    estimateTag: "Estimate",
    /** D4, near CO2 figures. */
    co2Source:
      "Estimate for the product category (Agribalyse, via Open Food Facts). Climate impact only, not measured for this product.",
    /** D6. */
    crowdsourced: "Data is added by volunteers and may be incomplete or wrong.",
  },

  /* ---------------------------------------------------------------- */
  /* Home (/)                                                          */
  /* ---------------------------------------------------------------- */
  home: {
    title: "Check a product",
    intro: "See its Green-Score and Nutri-Score, why it scores that way, and options that score higher.",

    /** H1 name search form. */
    nameSearch: {
      formAria: "Search by product name",
      label: "Search by product name",
      placeholder: "For example: hazelnut spread",
      hint: "Type at least 2 letters, then press Search.",
      submit: "Search",
    },

    /** H1 barcode form. */
    barcode: {
      heading: "Or enter the barcode",
      label: "Barcode (8 to 14 digits)",
      placeholder: "For example: 3017624010701",
      hint: "The number under the bars on the pack. Spaces are fine.",
      /** H2 visual digit counter (aria-live off). */
      digitCount: (count: number): string => `${count} ${plural(count, "digit", "digits")}`,
      submit: "Look up",
    },

    examples: {
      title: "Try an example",
      itemAria: (name: string): string => `Look up ${name}`,
    },

    /** Basket teaser when the basket is not empty. */
    basketTeaser: {
      title: "Your basket",
      body: (count: number, grade: GreenGradeKey | null): string =>
        `${count} ${plural(count, "product", "products")}, ${
          grade === null ? "no basket score yet" : `basket score ${g(grade)}`
        }.`,
      link: "Open your basket",
    },

    /** S2 empty or too short query. */
    S2: {
      tooShort: "Type at least 2 letters of a product name.",
    },

    /** B3x invalid barcode (M7, GC-01 criteria 3 to 5). */
    B3x: {
      empty: "Type the barcode number first.",
      digitsOnly: "Only digits are allowed. Remove letters and other signs.",
      wrongLength: (count: number): string =>
        `You typed ${count} ${plural(count, "digit", "digits")}. A barcode has 8 to 14 digits.`,
    },

    /** H3 offline on load (same banner as G3). */
    H3: {
      banner: "You are offline. Saved products and your basket still work.",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Search results (/search?q=)                                       */
  /* ---------------------------------------------------------------- */
  search: {
    heading: (query: string): string => `Results for “${query}”`,

    /** R1 loading. */
    R1: {
      live: "Searching",
      slow: "Still searching. Open Food Facts is slow right now.",
    },

    /** R2 results. */
    R2: {
      count: (count: number, query: string): string =>
        `${count} ${plural(count, "result", "results")} for “${query}”`,
      live: (count: number): string => `${count} ${plural(count, "result", "results")}`,
      sortLabel: "Sort by",
      sortRelevance: "Relevance",
      sortGreenScore: "Green-Score, highest first",
      sortNote: "Products without a Green-Score are listed last.",
      endHint: "Not here? Try a more specific name or enter the barcode.",
      greenUnknown: "Green-Score unknown",
      nutriUnknown: "Nutri-Score unknown",
      /** Whole row is one link; its name repeats the badges in text. */
      rowAria: (name: string, brand: string | null, greenText: string, nutriText: string): string =>
        `${name}${brand ? `, ${brand}` : ""}. ${greenText}. ${nutriText}.`,
    },

    /** R3 no results. */
    R3: {
      title: (query: string): string => `We found nothing for “${query}”`,
      tipsIntro: "You could try this:",
      tips: ["Check the spelling.", "Use fewer words, for example “hazelnut spread”.", "Enter the barcode instead."],
      barcodeLink: "Enter a barcode",
      live: (query: string): string => `No results for “${query}”`,
    },

    /** R4 result without a name. */
    R4: {
      unnamed: (code: string): string => `Unnamed product (${code})`,
    },

    /** R6 search unavailable (GC-10 criterion 8). */
    R6: {
      title: "Search is temporarily unavailable",
      body: "Search is temporarily unavailable. Try the barcode instead.",
      barcodeButton: "Enter a barcode",
    },

    /** R7 offline with saved results. */
    R7: {
      savedNote: "Saved results. They may be out of date.",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Product (/product/{code})                                         */
  /* ---------------------------------------------------------------- */
  product: {
    /** P1 loading. */
    P1: {
      hiddenHeading: (code: string): string => `Loading product ${code}`,
      slow: "Still loading. Open Food Facts is slow right now.",
    },

    /** Header. */
    header: {
      imageAlt: (name: string): string => `Front of the pack: ${name}`,
      imageCredit: "Photo: Open Food Facts contributors, CC BY-SA",
      brandAndQuantity: (brand: string | null, quantity: string | null): string =>
        [brand, quantity].filter((x): x is string => Boolean(x)).join(" · "),
      barcode: (code: string): string => `Barcode ${code}`,
    },

    /** P13 no image: decorative placeholder, no alt text needed. P14 no name. */
    P14: {
      unnamed: "Unnamed product",
    },

    /** P2 not found (404). */
    P2: {
      title: "We could not find this product",
      body: (code: string): string =>
        `Barcode ${code} is not in the Open Food Facts database yet. You can add it there, so everyone can see its scores.`,
      addLink: "Add it on Open Food Facts",
      checkDigits: "Check the digits",
      searchByName: "Search by name",
      checkDigitHint: "The last digit does not match the others. Maybe there is a typo?",
      nonFoodHint: "Is it a cosmetic or another non food product? Open Food Facts covers food only.",
      live: "We could not find this product.",
    },

    /** P3 invalid code in the URL. */
    P3: {
      title: "This does not look like a barcode",
      body: "A barcode has 8 to 14 digits. Enter it below to look up the product.",
    },

    /** Scores block (P4 to P7b). */
    scores: {
      greenLabel: "Green-Score",
      nutriLabel: "Nutri-Score",
      /** Badge alt texts (official SVGs). */
      greenBadgeAlt: (grade: GreenGradeKey): string => `Green-Score ${g(grade)}`,
      greenUnknownAlt: "Green-Score unknown",
      /** One line under the Green-Score badge, e.g. "D · High impact". */
      greenGradeLine: (grade: GreenGradeKey): string => `${g(grade)} · ${capitalise(impactWords[grade])} impact`,
      /** One sentence summary that fades in after the number (M1). */
      greenSummary: (grade: GreenGradeKey): string => `${capitalise(impactWords[grade])} environmental impact.`,
      /** Visually hidden final value next to the animated number (GC-03 criterion 7). */
      greenAccessible,
      greenUnknownAccessible: "Green-Score unknown",
      /** C1 live region summary when the product has loaded. */
      liveSummary: (name: string, greenText: string, nutriText: string): string => `${name}. ${greenText}. ${nutriText}.`,
    },

    /** P5 estimated Green-Score. */
    P5: {
      tag: "Estimate",
      line: "Some information was missing, so this score is an estimate.",
    },

    /** P6 no Green-Score. */
    P6: {
      heading: "What is missing",
      intro: "We could not compute a Green-Score.",
      shortReason: (reason: string): string => `Green-Score unknown. ${reason}`,
      offLink: "See this product on Open Food Facts",
      offHint: "Anyone can add missing information on Open Food Facts.",
      basketNote: "You can still add it to your basket. It will not count in the basket score.",
    },

    /** P7b both scores unknown. */
    P7b: {
      body: "Open Food Facts does not have enough data yet to give this product a Green-Score or a Nutri-Score.",
      offLink: "See this product on Open Food Facts",
    },

    /** Add to basket (M3, M4). */
    basketAction: {
      add: "Add to basket",
      added: "Added",
      inBasket: "In your basket",
      stepperAria: (name: string): string => `Quantity of ${name} in your basket`,
      viewBasket: "View basket",
    },

    /** N1 teaser below the add button (Otto decision 4: "higher Green-Score", no +N points). */
    teaser: {
      text: (name: string, grade: GreenGradeKey): string =>
        `Higher Green-Score in this category: ${name}, Green-Score ${g(grade)}.`,
      link: "See alternatives",
    },

    /** Data source section at the end of the page (GC-02 criterion 6). */
    dataSource: {
      heading: "Data source",
      offLink: "View on Open Food Facts",
      note: "Data is added by volunteers and may be incomplete or wrong.",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Green-Score: "Why this score" (green-score-rules.md section 2)    */
  /* ---------------------------------------------------------------- */
  greenScore: {
    gradeLabels,
    impactWords,

    why: {
      heading: "Why this score",
      show: "Show the details",
      hide: "Hide the details",
      regionAria: "Why this score",
      liveExpanded: "Details shown",
    },

    /** Marker text next to each icon (never colour or icon alone). */
    markers: {
      positive: "Positive",
      negative: "Negative",
      neutral: "No effect",
      unknown: "Unknown",
    } satisfies Record<MarkerKey, string>,

    /** 2.9 estimate line, first line of the explanation when estimated. */
    estimate: {
      missingNames: {
        labels: "labels",
        origins: "origins of ingredients",
        packagings: "packaging",
        ingredients: "ingredients",
      } satisfies Record<MissingDataKey, string>,
      line: (missing: string[]): string =>
        missing.length === 0
          ? "Some information was missing, so Open Food Facts used average values. This score is an estimate."
          : `Some information was missing (${joinList(missing)}), so Open Food Facts used average values. This score is an estimate.`,
    },

    /** Part 1, category baseline (2.2). */
    baseline: {
      title: "Category average",
      text: (category: string, baselineGrade: GreenGradeKey, baselineScore: number): string =>
        `On average, products in this category (${category}) have a ${impactWords[baselineGrade]} impact: grade ${g(
          baselineGrade,
        )}, ${baselineScore}/100. Every product in this category starts from this score, and it explains most of the final score.`,
      /** GC-05 criterion 11, only if the part is shown at all (Sven 2.2 says hide it). */
      missing: "No category data available, so we cannot show the starting score.",
    },

    /** Part 2a, biggest CO2 stage (2.3). Context only, no marker. */
    co2Stage: {
      stageNames: {
        agriculture: "farming the ingredients",
        processing: "processing",
        packaging: "packaging",
        transportation: "transportation",
        distribution: "distribution (shops)",
        consumption: "consumption (at home)",
      } satisfies Record<Co2StageKey, string>,
      text: (stageName: string, share: number): string =>
        share >= 50
          ? `Most of the carbon footprint (about ${share}%) comes from ${stageName}.`
          : `The largest share of the carbon footprint (about ${share}%) comes from ${stageName}.`,
    },

    /** Part 2b, labels (2.3). Never "thanks to": labels are a fact, the bonus is the method. */
    labels: {
      title: "Labels",
      labelNames: {
        "en:eu-organic": "EU organic",
        "en:fairtrade-international": "Fairtrade International",
        "fr:ab-agriculture-biologique": "AB Agriculture Biologique",
      } as Record<string, string>,
      positive: (labelNames: string[], points: number): string =>
        `Has ${plural(labelNames.length, "the label", "the labels")} ${joinList(labelNames)}. In the Green-Score method, ${plural(
          labelNames.length,
          "this label gives",
          "these labels give",
        )} a bonus of ${signed(points)} points.`,
      neutral: "No label with environmental benefits (such as organic or fair trade) was found, so there is no bonus.",
      missingData: "Label data may be incomplete.",
      unknown: "There is no label information for this product.",
    },

    /** Part 3, transport and origins (2.4). Use the value from the data, never assume 5. */
    origins: {
      title: "Origins and transport",
      unknownPenalty: (value: number): string =>
        `The origin of the ingredients is not known, so ${penaltyText(value)} was applied.`,
      unknownZero: "The origin of the ingredients is not known. No adjustment was applied.",
      positive: (value: number, transport: number | null, policy: number | null): string => {
        const split =
          transport !== null && policy !== null
            ? ` (transport ${signed(transport)}, environmental policy of the producing countries ${signed(policy)})`
            : "";
        return `Bonus of ${signed(value)} points for the origins of the ingredients${split}.`;
      },
      negative: (value: number): string =>
        `Penalty of ${pointsText(value)} because of the environmental policy of the producing countries.`,
      neutral: "The origins of the ingredients do not change the score (0 points).",
      /** Up to 3 origins, en:unknown skipped by the app. Percent is rounded here. */
      originList: (origins: { name: string; percent: number | null }[]): string =>
        `Origins: ${joinList(origins.map((o) => (o.percent === null ? o.name : `${o.name} (${percent(o.percent)})`)))}.`,
    },

    /** Part 4, packaging (2.5). Never claim recyclable, recycled or plastic free. */
    packaging: {
      title: "Packaging",
      unknownMaterial: "unknown material",
      positive: (materials: string, value: number): string =>
        `The packaging has a low impact (${materials}), ${penaltyText(value)}.`,
      neutral: (materials: string, value: number): string =>
        `The packaging has a medium impact (${materials}), ${penaltyText(value)}.`,
      negative: (materials: string, value: number): string =>
        `The packaging has a high impact (${materials}), ${penaltyText(value)}.`,
      unknown: (value: number): string =>
        value === 0
          ? "Packaging details are missing. No adjustment was applied."
          : `Packaging details are missing, so a default penalty of ${pointsText(value)} was applied.`,
      nonRecyclable: "Part of the packaging is neither recyclable nor biodegradable.",
      incomplete: "The packaging information is incomplete.",
      materialOfShapeUnknown: (shape: string): string => `The material of the ${shape} is unknown.`,
    },

    /** Part 5, biodiversity (2.6). Never "palm oil free". */
    threatenedSpecies: {
      title: "Biodiversity",
      ingredientNames: {
        "en:palm-oil": "palm oil",
      } as Record<string, string>,
      negative: (ingredient: string, value: number): string =>
        `Contains ${ingredient}, which is linked to deforestation: ${penaltyText(value)}.`,
      unknown: "The ingredient list is missing, so we could not check for ingredients that threaten species.",
      neutral: "No ingredients that threaten species were detected.",
    },

    /** Part 6, total (2.7). Show the equation only when it adds up. */
    total: {
      title: "Total",
      intro: "Category average plus the adjustments gives the score.",
      equation: (p: {
        baseline: number;
        labels: number;
        origins: number;
        packaging: number;
        species: number;
        cap?: number | null;
        total: number;
        grade: GreenGradeKey;
      }): string => {
        const op = (v: number): string => (v < 0 ? `${MINUS} ${Math.abs(v)}` : `+ ${v}`);
        const cap = p.cap ? ` ${op(p.cap)}` : "";
        return `${p.baseline} ${op(p.labels)} ${op(p.origins)} ${op(p.packaging)} ${op(p.species)}${cap} = ${p.total}, grade ${g(
          p.grade,
        )}`;
      },
      /** Spoken version for screen readers (aria-label on the equation). */
      equationSpoken: (p: {
        baseline: number;
        labels: number;
        origins: number;
        packaging: number;
        species: number;
        cap?: number | null;
        total: number;
        grade: GreenGradeKey;
      }): string => {
        const op = (v: number): string => (v < 0 ? `minus ${Math.abs(v)}` : `plus ${v}`);
        const cap = p.cap ? ` ${op(p.cap)} for the bonus cap` : "";
        return `${p.baseline} ${op(p.labels)} ${op(p.origins)} ${op(p.packaging)} ${op(p.species)}${cap} equals ${p.total}, grade ${g(
          p.grade,
        )}`;
      },
      capLine: (cap: number): string =>
        `Bonuses are limited to +25 points in total, so ${pointsText(cap)} ${plural(Math.abs(cap), "was", "were")} taken off.`,
      noEquation: (score: number, grade: GreenGradeKey): string => `Final score: ${score}/100, grade ${g(grade)}.`,
    },

    /** Part 7, CO2 fact (2.8, D4). */
    co2: {
      title: "Carbon footprint",
      perPack: (co2Kg: number, quantityText: string, km: number): string =>
        `About ${co2Text(co2Kg)} for this ${quantityText} pack, ${carText(km)}.`,
      perKg: (co2KgPerKg: number): string =>
        `About ${co2KgPerKg.toFixed(1)} kg CO2e per kg of product. The pack size is unknown, so we cannot show the total for this pack.`,
      source:
        "Estimate for the product category (Agribalyse, via Open Food Facts). Climate impact only, not measured for this product.",
      missing: "No category data available, so there is no CO2 estimate.",
    },

    /** 1.5 and 1.7 no grade: reasons in this order, show up to 3. */
    noGrade: {
      reasons: {
        categoriesToBeCompleted: "The category of this product is unknown, so no Green-Score can be computed.",
        categoriesCompleted: "The category may not be specific enough, or there is no environmental data for it yet.",
        labelsToBeCompleted: "Labels on this product may be missing. The Green-Score takes environmental labels into account.",
        originsToBeCompleted: "The origins of the ingredients are missing.",
        packagingToBeCompleted: "Packaging details are missing.",
        fallback: "We could not find a Green-Score for this product.",
      },
      notApplicable: "No Green-Score is available for this product.",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Nutri-Score (nutrition-rules.md sections 1 to 4)                  */
  /* ---------------------------------------------------------------- */
  nutriScore: {
    label: "Nutri-Score",
    badgeAlt: (grade: NutriGradeKey): string => `Nutri-Score ${n(grade)}`,
    unknownAlt: "Nutri-Score unknown",
    notApplicableAlt: "Nutri-Score not applicable",

    /**
     * NS_GRADE descriptors. Neutral and parallel: only the position on the scale.
     * NEEDS NORA'S REVIEW before release.
     */
    gradeDescriptors: {
      a: "Highest of the five grades",
      b: "Second of the five grades",
      c: "Middle of the five grades",
      d: "Fourth of the five grades",
      e: "Lowest of the five grades",
    } satisfies Record<NutriGradeKey, string>,
    gradeLine: (grade: NutriGradeKey, descriptor: string): string => `Nutri-Score ${n(grade)}: ${descriptor}`,
    unknownLine: "Nutri-Score unknown",
    notApplicableLine: "Nutri-Score not applicable",

    /** Own short disclosure on the product page. */
    why: {
      show: "Show Nutri-Score details",
      hide: "Hide Nutri-Score details",
    },

    /** NS_WHAT, NS_HOW, NS_VERSION, NS_SOURCE, NS_NOT_APPLICABLE, NS_DISCLAIMER (2.1). */
    what: "The Nutri-Score is a nutrition grade from A (best) to E (lowest), based on the nutrition table per 100 g.",
    how: "Energy, sugars, saturated fat and salt count against the grade. Fibre, protein, and fruits, vegetables and legumes count in its favour.",
    version: "Open Food Facts calculates the 2023 version, which also uses the ingredient list and the product category.",
    source: "The grade is calculated by Open Food Facts from data added by volunteers, not by GreenCart.",
    notApplicable:
      "Some kinds of products, such as water, coffee or herbs, do not get a Nutri-Score. This is not a judgement of the product.",
    disclaimer: "Open Food Facts data can be incomplete or wrong. This is not medical or dietary advice.",

    /** 1.3 reasons for an unknown Nutri-Score (first match wins). */
    reasons: {
      NS_MISSING_BOTH:
        "The nutrition facts and the product category are missing on Open Food Facts, so no Nutri-Score can be calculated yet.",
      NS_MISSING_CATEGORY: "The product category is missing, so no Nutri-Score can be calculated yet.",
      NS_MISSING_NUTRITION: "The nutrition facts are missing, so no Nutri-Score can be calculated yet.",
      NS_NOT_COMPUTED:
        "Open Food Facts could not calculate a Nutri-Score. The product category may be one of the exceptions.",
      NS_MISSING_NUTRIENT: (nutrient: string): string =>
        `Some nutrition facts are missing (${nutrient}), so no Nutri-Score can be calculated yet.`,
      NS_UNAVAILABLE:
        "No Nutri-Score is available for this product yet. Open Food Facts data is added by volunteers and may be incomplete.",
    },
    offLink: "See or complete this product on Open Food Facts",

    /** 1.4 notes on a graded Nutri-Score. */
    notes: {
      NS_NOTE_FIBRE: "Fibre is not given in the data, so its possible positive effect on the grade could not be counted.",
      NS_NOTE_OLD_FORMULA: (packGrade: NutriGradeKey, shownGrade: NutriGradeKey): string =>
        `The package may show ${n(packGrade)} because it can still use the older formula. GreenCart shows the 2023 calculation (${n(
          shownGrade,
        )}).`,
      NS_NOTE_FVL_ESTIMATE:
        "The amount of fruits, vegetables and legumes is not on the label. Open Food Facts estimated it from the ingredient list.",
    },

    /** 1.5 nutrient levels (Should). Always text next to any colour. */
    levels: {
      heading: "Nutrient levels",
      source: "Per 100 g, from Open Food Facts.",
      nutrientNames: {
        fat: "Fat",
        "saturated-fat": "Saturated fat",
        sugars: "Sugars",
        salt: "Salt",
      } satisfies Record<NutrientKey, string>,
      levelNames: {
        low: "low",
        moderate: "moderate",
        high: "high",
      } as Record<string, string>,
      row: (nutrientName: string, level: string): string => `${nutrientName}: ${level}`,
    },
  },

  /* ---------------------------------------------------------------- */
  /* Alternatives (product view P8 to P12, green-score-rules.md 3)     */
  /* ---------------------------------------------------------------- */
  alternatives: {
    heading: "Greener alternatives",
    intro: (minGain: number): string =>
      `Products from the same category with a Green-Score at least ${minGain} points higher.`,
    basisNote: "Scores in this list are general Green-Scores. Scores for products bought in Belgium may differ.",
    currentOnBasis: (score: number): string => `This product scores ${score}/100 on the same basis.`,

    /** P8 loading. */
    P8: {
      live: "Looking for greener options",
    },

    /** P9 found. */
    P9: {
      live: (count: number): string => `${count} greener ${plural(count, "option", "options")} found`,
      fewNote: (count: number): string =>
        count === 1
          ? "Only 1 product in this category scores clearly higher."
          : `Only ${count} products in this category score clearly higher.`,
    },

    card: {
      gainChip: (gain: number): string => `+${pointsText(gain)}`,
      gainAria: (gain: number): string => `${pointsText(gain)} higher on the Green-Score`,
      labelGroups: {
        organic: { name: "organic", single: "an organic label" },
        fairTrade: { name: "fair trade", single: "a fair trade label" },
      } satisfies Record<LabelGroupKey, { name: string; single: string }>,
      /**
       * "What is better" (3.6). States facts side by side, never a cause.
       * Example: "Scores 26 points higher on the Green-Score, from D to B. Has organic and fair trade labels."
       */
      whatIsBetter: (p: {
        gain: number;
        fromGrade: GreenGradeKey;
        toGrade: GreenGradeKey;
        labelGroups: { name: string; single: string }[];
      }): string => {
        const grade =
          p.fromGrade === p.toGrade ? `, same grade ${g(p.toGrade)}` : `, from ${g(p.fromGrade)} to ${g(p.toGrade)}`;
        const first = p.labelGroups[0];
        const labels =
          first === undefined
            ? ""
            : p.labelGroups.length === 1
              ? ` Has ${first.single}.`
              : ` Has ${joinList(p.labelGroups.map((l) => l.name))} labels.`;
        return `Scores ${pointsText(p.gain)} higher on the Green-Score${grade}.${labels}`;
      },
      flags: {
        notConfirmedBelgium: "Not confirmed as sold in Belgium.",
        widerCategory: (parentName: string): string => `From the wider category “${parentName}”.`,
      },
      /** Nutri-Score line on each card (nutrition-rules.md 4.4). No "healthier". */
      nutri: {
        ALT_NS_BETTER: (alt: NutriGradeKey, current: NutriGradeKey): string =>
          `Nutri-Score ${n(alt)}, compared with ${n(current)} for the current product.`,
        ALT_NS_SAME: (grade: NutriGradeKey): string => `Same Nutri-Score (${n(grade)}).`,
        ALT_NS_ONE_LOWER: (alt: NutriGradeKey, current: NutriGradeKey): string =>
          `Nutri-Score ${n(alt)}, compared with ${n(current)} for the current product.`,
        ALT_NS_UNKNOWN: "Nutri-Score not available for this product.",
        ALT_NS_NOT_APPLICABLE: "Nutri-Score does not apply to this product.",
        /** ALT_NS_NO_COMPARISON: badge only, no sentence. */
        ALT_NS_NO_COMPARISON: "",
      },
      view: "View",
      viewAria: (name: string): string => `View ${name}`,
      add: "Add to basket",
      /** Starts with the visible label "Add to basket" (WCAG 2.5.3 label in name). Aria, 2026-12-15. */
      addAria: (name: string): string => `Add to basket: ${name}`,
      swap: "Swap in basket",
      /** Otto decision 6: name both products and the kept quantity. */
      /** Starts with the visible label "Swap in basket" (WCAG 2.5.3). Aria, 2026-12-15. */
      swapAria: (current: string, alt: string, units: number): string =>
        `Swap in basket: ${current} for ${alt}, keeping ${units} ${plural(units, "unit", "units")}`,
      swapped: "Swapped",
      viewBasket: "View basket",
    },

    /** P10 product has no Green-Score: no list, no points, no swap (Otto decision 2). */
    P10: {
      cannotCompare: "We cannot compare this product with others, because it has no Green-Score.",
      nextStep: "You can see what is missing on Open Food Facts, or search for another product.",
      offLink: "See this product on Open Food Facts",
      searchLink: "Search by name",
    },

    /** P11 no alternatives (Otto decision 3). */
    P11: {
      /** Default when nothing qualifies. */
      none: (minGain: number): string => `No product we found scores at least ${minGain} points higher.`,
      /** Only when at least 3 other scored products were compared and none scores higher. */
      amongHighest: (grade: GreenGradeKey, score: number): string =>
        `Green-Score ${g(grade)} (${score}/100): one of the highest Green-Scores in this category among the products we found.`,
      noCategory: "We cannot look for alternatives because the category of this product is unknown.",
      searchLink: "Search by name",
    },

    /** P12 alternatives failed (GC-06 criterion 13). */
    P12: {
      title: "We could not load alternatives right now.",
      unavailable: "Alternatives are temporarily unavailable.",
      retry: "Try again",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Basket (/basket)                                                  */
  /* ---------------------------------------------------------------- */
  basket: {
    heading: "Your basket",

    /** K1 empty. */
    K1: {
      title: "Your basket is empty",
      body: "Add products to see their total Green-Score.",
      how: "Look up a product, then tap Add to basket.",
      button: "Find a product",
    },

    /** Summary (K2). Our own method, never the official logo. */
    summary: {
      label: "Basket score",
      sublabel: "Weighted average of the Green-Scores",
      gradeLine: (grade: GreenGradeKey): string => `${capitalise(impactWords[grade])} impact`,
      accessible: (grade: GreenGradeKey, score: number): string => `Basket score ${g(grade)}, ${score} out of 100`,
      notOfficial: "This is GreenCart's own calculation, not an official Green-Score.",
      howLink: "How is this calculated?",
      estimateTag: "Estimate",
      estimateReason: "Some product scores or weights are estimates.",
      weightNote: (defaultWeightG: number): string =>
        `Some weights are estimated (${defaultWeightG} g per unit when the pack size is unknown).`,
    },

    /** K7 coverage (always shown). */
    K7: {
      coverage: (scored: number, total: number): string => `Based on ${scored} of ${total} products`,
      lowCoverage: "This score is based on less than half of your products.",
      firstUnscoredLink: (unscored: number): string =>
        unscored === 1 ? "See which product is not counted" : "See which products are not counted",
    },

    /** K6 no scored items. */
    K6: {
      title: "No basket score yet",
      reason: "None of these products has a Green-Score.",
    },

    /** CO2 row and K8. */
    co2: {
      total: (co2Kg: number, km: number): string => `About ${co2Text(co2Kg)}, ${carText(km)}.`,
      coverage: (withCo2: number, total: number): string => `CO2 based on ${withCo2} of ${total} products`,
      includesEstimatedWeights: "Includes estimated weights.",
      source: "Agribalyse category averages via Open Food Facts. Climate impact only.",
      none: "CO2 estimate not available for these products.",
    },

    /** 4.5 biggest impact item. */
    biggestImpact: (name: string, co2Kg: number, share: number): string =>
      `${name} accounts for the largest share of the basket's estimated CO2 (about ${co2Text(co2Kg)}, ${percent(share)}).`,

    /**
     * K9 best swap (gain framing, no guilt, no CO2 promise).
     * The predicted score is always "about" (bases can differ, Otto decision 7).
     * Example F: "Swapping Nutella for Nocciolata original, keeping 1 unit, would change the basket score
     * from 52 to about 59 on the Green-Score (grade stays C)."
     */
    K9: {
      title: "Biggest basket improvement",
      text: (p: {
        current: string;
        alt: string;
        units: number;
        fromScore: number;
        toScore: number;
        fromGrade: GreenGradeKey;
        toGrade: GreenGradeKey;
      }): string => {
        const grade =
          p.fromGrade === p.toGrade ? `grade stays ${g(p.toGrade)}` : `grade ${g(p.fromGrade)} to about ${g(p.toGrade)}`;
        return `Swapping ${p.current} for ${p.alt}, keeping ${p.units} ${plural(p.units, "unit", "units")}, would change the basket score from ${p.fromScore} to about ${p.toScore} on the Green-Score (${grade}).`;
      },
      short: (fromGrade: GreenGradeKey, fromScore: number, toGrade: GreenGradeKey, toScore: number): string =>
        `Basket score from ${g(fromGrade)} ${fromScore} to about ${g(toGrade)} ${toScore}`,
      chip: (basketPoints: number): string =>
        `About +${basketPoints} basket ${plural(basketPoints, "point", "points")}`,
      swap: "Swap",
      swapAria: (current: string, alt: string, units: number): string =>
        `Swap ${current} for ${alt}, keeping ${units} ${plural(units, "unit", "units")}`,
      view: (alt: string): string => `View ${alt}`,
    },

    /** K10 best swap not yet fetched. */
    K10: {
      button: "Check for a better swap",
      progress: (done: number, total: number): string => `Checking ${done} of ${total} products`,
    },

    /** K11. */
    K11: {
      none: "No better swap found for these products.",
    },

    /** K3 refreshing. */
    K3: {
      updating: "Updating scores",
    },

    /** K12 offline. */
    K12: {
      banner: "Showing saved scores.",
      swapDisabled: "Checking for a better swap needs an internet connection.",
    },

    /** K13 storage unavailable (GC-07 criterion 8). */
    K13: {
      note: "Your basket will not be saved in this browser. It works until you close this page.",
    },

    /** K14 basket full. */
    K14: {
      full: (max: number): string => `Your basket is full (${max} products). Remove a product to add a new one.`,
    },

    /** Item rows (K2, K4, K5). */
    item: {
      listHeading: (count: number): string => `Items (${count})`,
      quantity: (units: number): string => `${units} ${plural(units, "unit", "units")}`,
      /** K4. */
      notCounted: "No Green-Score, not counted in the basket score",
      /** K5. */
      weightEstimated: (defaultWeightG: number): string => `Weight estimated (${defaultWeightG} g per unit)`,
      weightInfoAria: "How the basket score is calculated",
      decreaseAria: (name: string): string => `Decrease quantity of ${name}`,
      increaseAria: (name: string): string => `Increase quantity of ${name}`,
      minReached: "Use Remove to take it out.",
      quantityInvalid: "Use a whole number from 1 to 99.",
      remove: "Remove",
      removeAria: (name: string): string => `Remove ${name} from your basket`,
    },
  },

  /* ---------------------------------------------------------------- */
  /* Toasts (2.4): text also goes to the global live region            */
  /* ---------------------------------------------------------------- */
  toast: {
    removed: (name: string): string => `Removed ${name}`,
    swapped: (current: string, alt: string, units: number): string =>
      `Swapped ${current} for ${alt}, ${units} ${plural(units, "unit", "units")} kept`,
    merged: (name: string): string => `Merged with the ${name} already in your basket`,
    undo: "Undo",
    viewBasket: "View basket",
    closeAria: "Close message",
    /** Landmark name of the toast area, so its content sits inside a region (axe "region"). Aria, 2026-12-15. */
    regionAria: "Messages",
  },

  /* ---------------------------------------------------------------- */
  /* Global live region messages (role="status")                       */
  /* ---------------------------------------------------------------- */
  live: {
    searching: "Searching",
    results: (count: number): string => `${count} ${plural(count, "result", "results")}`,
    noResults: (query: string): string => `No results for “${query}”`,
    added: (name: string, productsInBasket: number): string =>
      `Added ${name} to your basket. ${productsInBasket} ${plural(productsInBasket, "product", "products")} in basket.`,
    removed: (name: string): string => `Removed ${name}. Undo is available.`,
    restored: (name: string): string => `${name} is back in your basket.`,
    quantityChanged: (name: string, units: number, grade: GreenGradeKey | null, score: number | null): string =>
      `${name}: ${units} ${plural(units, "unit", "units")}. ${basketStatusText(grade, score)}.`,
    swapped: (current: string, alt: string, units: number, grade: GreenGradeKey | null, score: number | null): string =>
      `Swapped ${current} for ${alt}, ${units} ${plural(units, "unit", "units")} kept. ${
        grade !== null && score !== null ? `Basket score now ${g(grade)}, ${score}` : "No basket score yet"
      }. Undo is available.`,
    swapUndone: "Swap undone",
    /** One neutral template for rises and drops (Otto decision 5). */
    basketScoreChanged: (grade: GreenGradeKey | null, score: number | null): string =>
      grade !== null && score !== null ? `Basket score now ${g(grade)}, ${score}.` : "No basket score yet.",
    scoresUpdated: (grade: GreenGradeKey, score: number): string => `Scores updated. Basket score now ${g(grade)}, ${score}.`,
    alternativesLoading: "Looking for greener options",
    alternativesFound: (count: number): string => `${count} greener ${plural(count, "option", "options")} found`,
    bestSwapFound: (current: string, alt: string): string => `Biggest improvement found: swap ${current} for ${alt}.`,
    bestSwapNone: "No better swap found for these products.",
    offline: "You are offline. Saved products and your basket still work.",
    backOnline: "Back online",
    rateLimitedStart: (seconds: number | null): string =>
      seconds === null ? "Lots of requests right now. Please try again in a minute." : `Lots of requests right now. You can try again in ${seconds} ${plural(seconds, "second", "seconds")}.`,
    retryReady: "You can try again now.",
    storageUnavailable: "Your basket will not be saved in this browser.",
    basketFull: (max: number): string => `Your basket is full (${max} products).`,
    disclaimerDismissed: "Notice closed",
  },

  /* ---------------------------------------------------------------- */
  /* Global states G1 to G5 (any view that makes a request)            */
  /* Mapping from error codes (shared/contracts.ts, src/lib/api.ts):   */
  /*   rate_limited -> G1; upstream_unavailable, invalid_response -> G2;*/
  /*   network_error while offline -> G3, else G2;                      */
  /*   internal_error, method_not_allowed -> G4;                        */
  /*   not_found -> product.P2; invalid_input -> product.P3 or home.S2. */
  /* ---------------------------------------------------------------- */
  errors: {
    G1: {
      title: "Lots of requests right now",
      body: (seconds: number): string => `You can try again in ${seconds} ${plural(seconds, "second", "seconds")}.`,
      bodyNoTime: "Open Food Facts is busy, please try again in a minute.",
      retry: "Try again",
      ready: "You can try again now.",
    },
    G2: {
      title: "Open Food Facts is not responding right now",
      body: "This is usually short. Please try again in a minute.",
      cachedNote: "Showing saved data. It may be out of date.",
      savedAgo: (relativeTime: string): string => `Saved ${relativeTime}`,
      retry: "Try again",
      barcodeInstead: "Look up a barcode instead",
    },
    G3: {
      banner: "You are offline. Saved products and your basket still work.",
      inline: "This needs an internet connection. We will try again when you are back online.",
      retry: "Try again",
      backOnline: "Back online",
    },
    G4: {
      title: "Something went wrong",
      body: "Please try again. If it keeps happening, go to the start page.",
      retry: "Try again",
      home: "Go to the start page",
    },
    G5: {
      slow: "Still loading. Open Food Facts is slow right now.",
    },
    /** Request timeout (GC-12 criterion 7). */
    timeout: {
      title: "This is taking too long",
      body: "Open Food Facts may be slow right now. Please try again.",
      retry: "Try again",
    },
  },

  /* ---------------------------------------------------------------- */
  /* Page not found (NF1). Keys title and backHome kept for App.tsx.   */
  /* ---------------------------------------------------------------- */
  notFoundPage: {
    title: "Page not found",
    body: "This page does not exist. The link may have a typo, or the page has moved.",
    backHome: "Go to the start page",
    toBasket: "Open your basket",
  },

  /* ---------------------------------------------------------------- */
  /* About the scores (/about)                                         */
  /* ---------------------------------------------------------------- */
  about: {
    title: "About the scores",
    intro:
      "GreenCart shows two scores from Open Food Facts and explains them in plain words. Here is what they mean, how we use them, and where their limits are.",
    tocAria: "On this page",
    build: (c: AboutConfig): AboutSection[] => [
      {
        id: "green-score",
        heading: "The Green-Score",
        blocks: [
          {
            type: "p",
            text: "The Green-Score (formerly Eco-Score) rates the environmental impact of a food product, from A+ (very low impact) to F (very high impact). It is calculated by Open Food Facts, not by GreenCart.",
          },
          {
            type: "table",
            caption: "Green-Score grades",
            head: ["Grade", "Score", "Impact"],
            rows: [
              ["A+", "90 and above", "Very low"],
              ["A", "75 to 89", "Very low"],
              ["B", "60 to 74", "Low"],
              ["C", "45 to 59", "Moderate"],
              ["D", "30 to 44", "High"],
              ["E", "15 to 29", "Very high"],
              ["F", "below 15", "Very high"],
            ],
          },
          {
            type: "p",
            text: "Every product starts from the average score of its category, based on life cycle data from Agribalyse. This starting point explains most of the score. Then points are added or taken off:",
          },
          {
            type: "list",
            items: [
              "Labels: some certified labels, such as organic or fair trade, give a bonus in the Green-Score method.",
              "Origins and transport: where the ingredients come from, including transport and the environmental policy of the producing countries.",
              "Packaging: the materials and shape of the packaging. This is usually a penalty.",
              "Biodiversity: ingredients that threaten species, such as palm oil, give a penalty.",
            ],
          },
          {
            type: "p",
            text: "All bonuses together are limited to +25 points. The final score can fall below 0 or above 100; we show it between 0 and 100.",
          },
          {
            type: "p",
            text: "Where Open Food Facts has a score for products bought in Belgium, we show that one. The transport part depends on the country where you buy the product.",
          },
          {
            type: "p",
            text: "Estimate: when some information is missing (for example the origins or the packaging), Open Food Facts uses average values. We then mark the score as an estimate.",
          },
          {
            type: "p",
            text: "Experimental outside France. In the words of Open Food Facts: “The Green-Score was initially developed for France and it is being extended to other European countries. The Green-Score formula is subject to change as it is regularly improved.”",
          },
        ],
      },
      {
        id: "why-this-score",
        heading: "How we explain a score",
        blocks: [
          {
            type: "p",
            text: "“Why this score” shows the parts of the Green-Score in this order: category average, labels, origins and transport, packaging, biodiversity, the total, and the carbon footprint. Each part is marked Positive, Negative, No effect or Unknown, in text and with an icon.",
          },
          {
            type: "p",
            text: "Some choices are our own, not rules from Open Food Facts:",
          },
          {
            type: "list",
            items: [
              "We describe the category average with the same impact words as the grade table.",
              "“No effect” is used when data is known but adds or takes off nothing, for example when no label was found.",
              "Packaging with a penalty of 6 to 9 points is called “medium impact”.",
              "We call a score an estimate when Open Food Facts reports any missing data, even without its general warning.",
              "We only show the sum (for example 42 + 0 − 5 − 2 + 0 = 35) when the parts really add up to the score.",
            ],
          },
        ],
      },
      {
        id: "alternatives",
        heading: "How we pick greener alternatives",
        blocks: [
          {
            type: "list",
            items: [
              "We look in the same category, first for products sold in Belgium, then without the country filter, then in a wider category.",
              `A product counts as greener only when its Green-Score is at least ${c.minGainPoints} points higher. Smaller differences can come from a single gap in the data.`,
              `We show up to ${c.maxAlternatives} products, highest Green-Score first.`,
              "We compare scores on the same basis. Search results only give the general Green-Score, so the list can differ a little from the score on a product page.",
              "An alternative may be at most one Nutri-Score grade lower than the product you looked at. When two products have the same Green-Score, the better Nutri-Score comes first.",
              "We list labels an alternative has. We do not say that a label is the reason for a higher score.",
            ],
          },
        ],
      },
      {
        id: "nutri-score",
        heading: "The Nutri-Score",
        blocks: [
          {
            type: "p",
            text: "The Nutri-Score is a nutrition grade from A (best) to E (lowest), based on the nutrition table per 100 g.",
          },
          {
            type: "p",
            text: "Energy, sugars, saturated fat and salt count against the grade. Fibre, protein, and fruits, vegetables and legumes count in its favour.",
          },
          {
            type: "p",
            text: "Open Food Facts calculates the 2023 version, which also uses the ingredient list and the product category. The package may still show a letter from the older formula.",
          },
          {
            type: "p",
            text: "Some kinds of products, such as water, coffee or herbs, do not get a Nutri-Score. This is not a judgement of the product. When data is missing, we show the Nutri-Score as unknown and say what is missing.",
          },
          {
            type: "p",
            text: "We show the Nutri-Score next to the Green-Score and never combine them into one score. The grade is calculated by Open Food Facts from data added by volunteers, not by GreenCart. It can be incomplete or wrong and is not medical or dietary advice.",
          },
        ],
      },
      {
        id: "basket-method",
        heading: "How the basket score works",
        blocks: [
          {
            type: "p",
            text: "The basket score is GreenCart's own calculation. It is not an official Green-Score.",
          },
          {
            type: "list",
            items: [
              "Weighted by weight: each product counts by its pack weight times the number of units. A 1 kg pack counts more than a 100 g pack.",
              "Only scored products: products without a Green-Score are left out of the score.",
              "Coverage: we always show how many products the score is based on, for example “Based on 2 of 3 products”. When that is less than half, we say so.",
              `Default weight: when the pack size is unknown, we use ${c.defaultWeightG} g per unit and mark the weight as estimated.`,
              "Volumes in ml are counted as grams, because we do not know the density of each product.",
              "The grade comes from the rounded basket score, using the same grade table as above.",
            ],
          },
          {
            type: "p",
            text: "Example: 1 jar of 400 g with score 35 and 2 jars of 400 g with score 61 give (35 × 400 + 61 × 800) ÷ 1,200 = 52, grade C.",
          },
        ],
      },
      {
        id: "co2",
        heading: "The CO2 estimate",
        blocks: [
          {
            type: "p",
            text: "The CO2 figure is an estimate in kg CO2e (CO2 equivalent). It comes from the Agribalyse average for the product category, via Open Food Facts. It is not measured for this product, and labels, origins or packaging bonuses do not change it.",
          },
          {
            type: "p",
            text: "It covers climate impact only. The Green-Score looks at more than that, such as water, land use and biodiversity.",
          },
          {
            type: "p",
            text: `To make the number easier to picture, we compare it with driving a petrol car: about ${c.kgCo2ePerKm} kg CO2e per km. We took this factor from an Open Food Facts example (911 g CO2e is shown as 4.7 km). It is a rough comparison.`,
          },
          {
            type: "p",
            text: "For the basket, we add up the CO2 of every product that has CO2 data and say how many products that is.",
          },
        ],
      },
      {
        id: "data-and-licenses",
        heading: "Data and licenses",
        blocks: [
          {
            type: "p",
            text: "All product data comes from Open Food Facts (openfoodfacts.org), a free database built by volunteers. The data can be incomplete or wrong. Always check the package if something matters to you.",
          },
          {
            type: "list",
            items: [
              "The database is available under the Open Database License (ODbL).",
              "Individual product facts are under the Database Contents License (DbCL).",
              "Product photos are under Creative Commons Attribution ShareAlike (CC BY-SA).",
            ],
          },
          {
            type: "p",
            text: "Each product page links to the same product on Open Food Facts, where anyone can add or correct information. GreenCart is an independent project. It is not run or endorsed by Open Food Facts.",
          },
        ],
      },
      {
        id: "privacy",
        heading: "Your privacy",
        blocks: [
          {
            type: "list",
            items: [
              "There are no accounts.",
              "Your basket stays in this browser, in its local storage (localStorage). It is not sent to us.",
              "We also store that you closed the Green-Score notice, so it does not come back.",
              "The only things sent from your device are the barcodes and search words you look up. They go through our server to Open Food Facts.",
              "To clear your basket, remove the products or clear this site's data in your browser.",
            ],
          },
        ],
      },
    ],
  },
};

/** Shape every translation must follow (nl, fr later). */
export type Copy = typeof copyEn;

export default copyEn;
