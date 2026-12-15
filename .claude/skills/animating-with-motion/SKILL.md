---
name: animating-with-motion
description: "Implements and reviews GreenCart animations with the Motion library for React (motion/react): springs and durations, AnimatePresence for enter and exit, layout animations, gestures, stagger, and reduced motion through MotionConfig and useReducedMotion. Use when coding or specifying any animation or transition."
---
# Animating with Motion

## Setup

* Package `motion`; import from `motion/react`: `motion`, `AnimatePresence`, `MotionConfig`, `useReducedMotion`, `LayoutGroup`.
* Wrap the app in `<MotionConfig reducedMotion="user">` so transform and layout animations are disabled for users who ask for reduced motion.

## Timing tokens (proposal; ux-cx-designer owns the final values)

| Token | Use | Value |
| --- | --- | --- |
| instant | hover, press | 100 to 150 ms |
| quick | toggles, small state | 200 ms ease out |
| standard | panels, list items | spring stiffness 300, damping 30 |
| reveal | score reveal | 400 to 600 ms |

Enter faster than you think, exit faster than enter. Never block input during an animation.

## Patterns

```tsx
<AnimatePresence mode="popLayout">
  {items.map(i => (
    <motion.li key={i.code} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} />
  ))}
</AnimatePresence>
```

* Press feedback: `whileTap={{ scale: 0.97 }}`.
* Stagger lists with `transition={{ delay: index * 0.04 }}`, capped at about 6 items.
* Animate `transform` and `opacity` only; avoid animating `backdrop-filter`, width or height directly (use `layout`).

## Reduced motion

```tsx
const reduce = useReducedMotion();
<motion.div initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} />
```

With reduced motion keep opacity fades short or none, no parallax, no auto playing loops. Information must never depend on seeing the animation.

---
Used by: Kai (frontend-engineer), Lucas (ux-cx-designer), Aria (accessibility-specialist), Pablo (performance-specialist).
