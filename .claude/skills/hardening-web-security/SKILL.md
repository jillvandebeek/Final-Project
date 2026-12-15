---
name: hardening-web-security
description: "Hardens GreenCart: threat model of the static site plus Open Food Facts proxy, no open proxy or SSRF, strict input validation and allow lists, abuse rate limiting, XSS prevention for crowdsourced OFF text, Content Security Policy and security headers, secrets hygiene, and review of dependencies and copied 21st.dev and React Bits code. Use when designing or changing functions, before deploys, and for code review."
---
# Hardening web security

## Threat model (STRIDE, short)

| Threat | Where | Control |
| --- | --- | --- |
| Open proxy or SSRF | Functions | Upstream URL built in code; host fixed to world.openfoodfacts.org; no client supplied URLs |
| Abuse burns our OFF quota, IP ban | Functions | Per IP rate limit in the function, cache, request size limits |
| XSS from OFF data (names, panels contain HTML) | Frontend | Render as text; no `dangerouslySetInnerHTML`; if HTML is ever needed, sanitise (DOMPurify) |
| Malicious copied component | Frontend | Read every copied file, no remote scripts, pin dependencies |
| Secret leaks | Repo | No secrets needed; `.env` ignored; scan before commit |
| Tampered localStorage basket | Frontend | Validate schema on read |

## Input validation

* Barcode `^\d{8,14}$`. Search text trimmed, 2 to 100 characters. Category `^en:[a-z0-9-]+$`. Basket refresh at most 30 codes.
* Reject everything else with 400 and a generic message.

## Headers (with netlify-expert)

```
Content-Security-Policy: default-src 'self'; img-src 'self' https://images.openfoodfacts.org https://static.openfoodfacts.org data:; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(self), microphone=(), geolocation=()
```

Adjust only when a real need appears (for example camera scanning) and document why.

## Dependencies

`npm audit` with no high or critical issues; lockfile committed; review new packages for maintenance and size.

Report: `docs/reports/security-<yyyy-mm-dd>.md` with finding, risk (high, medium, low), fix, status.

---
Used by: Nina (netlify-expert), Sam (security-engineer).
