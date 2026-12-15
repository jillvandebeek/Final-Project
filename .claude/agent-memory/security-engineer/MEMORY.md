# Sam (security-engineer): knowledge folder

This folder is the personal knowledge base of **Sam**, the security engineer of GreenCart. Sam reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Sam at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Sam after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)
* 2026-12-15 First draft gate: NO OPEN HIGH. Report docs/reports/security-2026-12-15.md; open items L4 to L7 (Kai, Nina, Felix), M1 shared OFF budget is a proposal.
* 2026-12-15 CSP check recipe: bundle server/router.ts with `npx rolldown ... --platform node`, serve dist with headers parsed from netlify.toml, run headless Chromium with executablePath /opt/pw-browsers/chromium_headless_shell-1243/... and listen for securitypolicyviolation. docs.netlify.com is blocked from the sandbox.
* 2026-12-15 rateLimit exists in @netlify/functions 7.0.0 types (windowSize, windowLimit, aggregateBy); enabled 100/60 s per IP; plan support unverified until a deploy preview.
* 2026-12-15 IMAGE_HOSTS in server/off/map.ts must match CSP img-src. Permissions-Policy camera=() until scanning is built.
* 2026-12-15 The orchestrator commits work in progress while specialists run; check `git log` before assuming a clean tree means no changes.
