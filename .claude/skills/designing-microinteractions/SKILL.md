---
name: designing-microinteractions
description: "Specifies GreenCart micro interactions with the trigger, rules, feedback and loops model: score reveal, add to basket, swap, barcode input validation, loading and error feedback, with timing, easing, haptics where supported, and reduced motion variants. Use when designing or reviewing any interaction detail or motion spec."
---
# Designing micro interactions

## Model (Saffer)

Trigger (user or system), Rules (what happens), Feedback (what the user sees, hears or feels), Loops and modes (what changes over time).

## Spec format

```
Name: <e.g. Score reveal>
Trigger: <...>
Rules: <...>
Feedback: <visual, motion, sound, haptic>
Timing: <token from animating-with-motion>
Reduced motion: <variant>
Accessibility: <announcement via aria-live, focus handling>
Component: <React Bits / 21st.dev / custom>
```

## GreenCart set (minimum)

| Interaction | Feedback idea |
| --- | --- |
| Barcode field | Inline validation after submit, digit count hint |
| Lookup loading | Skeleton card in the shape of the result |
| Score reveal | Badge fades in, number counts up (CountUp), explanation rows stagger |
| Add to basket | Button morphs to a check, basket count bumps, polite live region "Added" |
| Swap to alternative | Old item slides out, new in, basket grade animates to new value |
| Rate limited | Calm message, countdown until retry, cached data stays visible |
| Not found | Friendly illustration, link to add the product on Open Food Facts |

## Rules

* Feedback within 100 ms of input.
* Every motion has a reduced motion variant (instant or a short fade).
* Announce important changes to screen readers (`aria-live="polite"`), never only through motion.
* Vibration (`navigator.vibrate`) only as an extra, never required.

Output: `docs/specs/microinteractions.md`.

---
Used by: Kai (frontend-engineer), Iris (ui-glass-designer), Lucas (ux-cx-designer), Aria (accessibility-specialist).
