---
name: auditing-accessibility
description: "Audits GreenCart against WCAG 2.2 AA: contrast on glass surfaces, colour independent score display, keyboard paths, focus visibility, screen reader names and live regions, target size, reduced motion and reduced transparency, using axe, Lighthouse and manual checks. Use when UI is designed or built, and before every deploy."
---
# Auditing accessibility

## Checklist (WCAG 2.2 AA, most relevant for GreenCart)

- [ ] 1.4.3 and 1.4.11 contrast: text 4.5:1, large text and UI parts 3:1, measured on the worst background behind glass
- [ ] 1.4.1 scores never by colour alone: letter, number and text
- [ ] 1.1.1 badges have alt text such as "Green-Score D, high environmental impact"
- [ ] 2.1.1 everything works by keyboard; no traps in dialogs or sheets
- [ ] 2.4.7 and 2.4.11 focus visible and not hidden under sticky glass headers
- [ ] 2.5.8 targets at least 24 by 24 CSS px (aim for 44)
- [ ] 3.3.1 and 3.3.3 barcode errors explained in text with a fix
- [ ] 4.1.2 names, roles, values for custom components from 21st.dev and React Bits
- [ ] 4.1.3 status messages (added, swapped, loading done) through `aria-live`
- [ ] 2.3.3 and `prefers-reduced-motion`: no essential motion; animations off or reduced
- [ ] `prefers-reduced-transparency`: solid surfaces
- [ ] 1.4.10 reflow at 320 px, 1.4.4 text zoom 200 percent
- [ ] Language set (`lang="en"`), page titles per view

## Tools

axe (in Playwright and the browser), Lighthouse accessibility, keyboard only run, a screen reader pass (VoiceOver or NVDA) on the core journey.

## Report

`docs/reports/accessibility-<yyyy-mm-dd>.md`: issue, WCAG criterion, severity (blocker, serious, moderate, minor), where, fix.

---
Used by: Kai (frontend-engineer), Iris (ui-glass-designer), Lucas (ux-cx-designer), Aria (accessibility-specialist), Quinn (qa-engineer).
