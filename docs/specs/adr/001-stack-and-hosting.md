# 001 Stack and hosting

Status: accepted (15 December 2026, Ada)

Context: GreenCart is a proof of concept built by several agents in parallel. CLAUDE.md proposes a default stack and says hosting is Netlify only. The UI uses React components from 21st.dev and React Bits. The team needs a small, well known toolset that builds without a Netlify account.

Decision:
* Vite 8 + React 19 + TypeScript 7 with `strict` and `noUncheckedIndexedAccess`, Node 22.
* Tailwind CSS 4 with shadcn/ui conventions (`components.json`, CSS variables, `cn()`), Motion for animation.
* `react-router` (declarative mode) for real URLs, `@tanstack/react-query` for server state. No other state library: the basket is a hook over `localStorage`.
* Netlify static hosting for `dist/` plus Netlify Functions in TypeScript as the only backend.
* Vitest + React Testing Library + MSW for tests, Playwright + axe for end to end and accessibility.
* `package.json` is frozen during parallel work; new dependencies go through the orchestrator with a reason.

Consequences: one language end to end, shared types between browser and function. Two extra runtime libraries (router, React Query) at about 30 kB gzip combined, accepted for back button support and consistent loading and error states. No ESLint in the first draft. Versions are recent majors (Vite 8, TypeScript 7, MSW 3), so agents must check installed types instead of memory when an API looks different (MSW 3 renamed `onUnhandledRequest` to `onUnhandledFrame`).

Alternatives considered: plain hash routing (smaller, but no clean deep links); SWR (similar to React Query, team skills mention React Query first); Next.js (server rendering not needed, heavier on Netlify); Netlify Edge Functions (Deno runtime, no benefit for a cached proxy).
