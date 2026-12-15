---
name: configuring-netlify
description: "Configures GreenCart hosting on Netlify: netlify.toml build settings, Vite publish folder, functions directory, redirects for the /api routes and the SPA fallback, security and cache headers, environment variables, deploy previews from Git, production deploys and the Netlify CLI. Use for anything about builds, deploys, headers, redirects or Netlify settings."
---
# Configuring Netlify

Netlify facts are not in docs 01 to 08. Verify details (syntax, plan limits) against the current Netlify documentation before relying on them, and record what you checked.

## netlify.toml starting point

```toml
[build]
  command = "npm run build"
  publish = "dist"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(self), microphone=(), geolocation=()"
    # Content-Security-Policy is owned by security-engineer

[[headers]]
  for = "/assets/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

If functions declare their own `config.path` (modern functions), the `/api/*` redirect is not needed; pick one approach in an ADR.

## Deploy flow (CLAUDE.md rule 5)

1. Connect the GitHub repository; production branch `main`.
2. Every pull request gets a deploy preview. Test there (QA, accessibility, Playwright).
3. Merge to `main` only after the user agrees: that is the production deploy.
4. Local: `netlify dev` runs Vite and functions together; `netlify deploy` makes a draft URL, `netlify deploy --prod` only with approval.

## Environment variables

Set in the Netlify UI or with `netlify env:set`. Nothing secret is needed for reading OFF. The User-Agent contact can be an environment variable (`OFF_USER_AGENT`). Never commit `.env`.

## Free plan

Check current limits for build minutes, function invocations and bandwidth before launch and write them in `docs/specs/netlify.md`. Caching keeps invocations low.

---
Used by: Ada (solution-architect), Nina (netlify-expert), Sam (security-engineer), Pablo (performance-specialist).
