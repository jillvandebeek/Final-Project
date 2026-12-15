# GreenCart: project rules for all agents

GreenCart is a sustainable grocery coach (proof of concept). Users search for a product or enter a barcode, see its Green-Score (formerly Eco-Score) and Nutri-Score with a plain language explanation, get greener alternatives from the same category, and build a basket with a total sustainability score. Data comes from the Open Food Facts API. Hosting is **Netlify only**.

## The team

The agent team is defined in `.claude/agents/` and documented in `docs/09-agent-team-roles-and-skills.md`, `docs/agents/registry.md` and `docs/agents/skills-and-knowledge.md`.

* The user talks to the **orchestrator** only. The orchestrator delegates to the specialists.
* The **meta-agent** supervises the team. It may rewrite, replace, create or retire agent files.
* Specialists have no Agent tool, by design, so they do not call each other. They hand work back to the orchestrator.
* Every agent has a human name and a personality (for example Otto the orchestrator, Margot the meta-agent). Personas change tone only, never facts or rules.
* Skills live in `.claude/skills/<skill>/SKILL.md`; each agent preloads its own set through the `skills` field and can load others with the Skill tool.
* Each agent has its own knowledge folder `.claude/agent-memory/<agent-id>/` (start with `MEMORY.md`) and reads it at the start of every task. Write only in your own folder.

## Source of truth

1. `docs/README.md` and docs `01` to `08`: everything about the Open Food Facts API. **Never invent endpoints or fields.** If a needed fact is not there, say so.
2. `docs/09-agent-team-roles-and-skills.md`: PoC scope, roles, handoffs.
3. `docs/specs/`: specifications written by the team (product, domain rules, UX, UI, copy, legal, architecture).
4. `docs/samples/`: real API responses, to use as test fixtures.

## PoC scope

In: barcode lookup (typed; camera optional), name search on submit, Green-Score + Nutri-Score with explanation, 3 to 5 greener alternatives, basket with weighted score, coverage and CO2, Netlify deploy.
Out: accounts, writing to Open Food Facts, native apps, payments. Propose extras to the orchestrator instead of building them.

## Key technical facts (details in docs 01 to 07)

* Product: `GET https://world.openfoodfacts.org/api/v3.6/product/{code}.json?fields=...&cc=be&lc=en` (404 = not found).
* Search: only `/api/v2/search` (filters) and legacy `/cgi/search.pl?search_terms=...&json=1`. Keep queries simple (no `a|b` OR filters); filter and sort by Green-Score in our own code.
* v3.6 uses `environmental_score_*`; v2 uses `ecoscore_*`. Always read both.
* Limits: 15 product reads and 10 searches per minute per IP. No search as you type. Cache everything. Custom User-Agent on every call. Check the content type before parsing JSON.
* Attribution (ODbL, DbCL, CC BY-SA) and the "experimental outside France" Green-Score disclaimer are required.

## Default tech stack (owned by solution-architect)

Vite + React + TypeScript, Tailwind CSS with shadcn/ui conventions, Motion for animation, components from 21st.dev and reactbits.dev, Netlify Functions (TypeScript) as the Open Food Facts proxy, Netlify Blobs or CDN headers for caching, Vitest + React Testing Library + MSW, Playwright, axe.

## Where things go

| Output | Location |
| --- | --- |
| Specs per role | `docs/specs/<topic>.md` |
| Architecture decisions | `docs/specs/adr/NNN-title.md` |
| QA, security, accessibility, performance reports | `docs/reports/<type>-<yyyy-mm-dd>.md` |
| Agent registry and meta-agent change log | `docs/agents/registry.md`, `docs/agents/changelog.md` |
| Skills | `.claude/skills/<skill>/SKILL.md` |
| Agent knowledge | `.claude/agent-memory/<agent-id>/` |
| App code | repository root (`src/`, `netlify/functions/`, `tests/`) as defined by the architect |

## Working rules

1. Read the files listed under "Required reading" in your agent definition before you start.
2. Stay inside your role. If a task belongs to another role, say so in your report.
3. Every user facing claim about sustainability or health must come from (or be checked against) the sustainability-analyst or nutrition-expert specs.
4. Accessibility (WCAG 2.2 AA) and `prefers-reduced-motion` are part of done.
5. Deploy only through Netlify via Git, with a deploy preview first.
6. Do not commit secrets. Do not push to `main` unless the user asked for it.
7. Text the user may hand in as their own writing must not contain the characters `-` or `--` as dashes in prose.

## Report format (every specialist ends with this)

```
## Report
Status: done | partly done | blocked
What I did: ...
Files created or changed: ...
Decisions and assumptions: ...
Open questions for the orchestrator or user: ...
Risks / follow ups for other roles: ...
```
