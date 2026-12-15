---
name: optimizing-web-performance
description: "Measures and improves GreenCart performance: Core Web Vitals targets (LCP, INP, CLS), bundle budgets, code splitting, image loading for OFF product photos, the cost of backdrop-filter blur and animations on low end phones, and cache effectiveness. Use before production deploys, when adding heavy components, or when the app feels slow."
---
# Optimizing web performance

## Targets (mobile, deploy preview)

LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Initial JS under about 150 KB gzipped (proposal; confirm with the architect).

## Measure first

Lighthouse mobile and WebPageTest or Chrome DevTools performance panel with CPU throttling. Record before and after numbers; no change without a measurement.

## Usual wins

* Code split routes and heavy components (`React.lazy`); load React Bits effects only where used.
* Avoid three or ogl based components on core screens.
* OFF images: use the small front image URL, set `width` and `height`, `loading="lazy"` below the fold, `decoding="async"`.
* Fonts: system font stack or one self hosted variable font with `font-display: swap`.
* Blur: few blurred layers, small radius on mobile, no animated blur, `prefers-reduced-transparency` fallback is also a speed fallback.
* Animate only `transform` and `opacity`.
* Caching: immutable assets, CDN cache on function responses, warm cache for the demo barcodes.

## Report

`docs/reports/performance-<yyyy-mm-dd>.md`: metric, value before, value after, change made, remaining risks.

---
Used by: Nina (netlify-expert), Iris (ui-glass-designer), Pablo (performance-specialist).
