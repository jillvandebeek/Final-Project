# Nina (netlify-expert): knowledge folder

This folder is the personal knowledge base of **Nina**, the Netlify expert of GreenCart. Nina reads this file and every file listed below at the start of every task. The first 200 lines of this file are also loaded automatically through the agent's `memory: project` setting.

## How to add knowledge
Put a Markdown or text file in this folder (for example `notes-from-teacher.md`) and, if you like, add a row to the table below. Unlisted files are found and added by Nina at the next task. Do not put secrets or personal data here.

## Knowledge files
| File | What it holds |
| --- | --- |
| (none yet) | |

## Learnings
(Short dated entries added by Nina after tasks. Example: `2026-12-20 The user prefers Dutch examples in copy reviews.`)
* 2026-12-15 The user deploys manually in the Netlify UI; never login/link/init/deploy. Settings and smoke test live in docs/specs/netlify.md.
* 2026-12-15 docs.netlify.com is blocked in the sandbox; verify via node_modules/@netlify/cache (CDN header, durable) and @netlify/functions types (Config, 30 s timeout).
* 2026-12-15 Local CLI without login works: `NETLIFY_TELEMETRY_DISABLED=1 npx netlify-cli serve --offline --internal-disable-edge-functions`, run with `env -u NODE_OPTIONS` (sandbox --use-openssl-ca breaks the function worker). Use other ports if another agent runs Vite on 5173.
* 2026-12-15 Verified locally: config.path "/api/*" wins over SPA rewrites; no /.netlify/functions rewrite needed. netlify dev proxies pages to Vite (always 200), so test status codes with `netlify serve`.
* 2026-12-15 Free plan is credit based: 300 credits/month, 15 per production deploy, previews free; project pauses at the cap.
