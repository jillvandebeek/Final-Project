---
name: designing-ethical-nudges
description: "Designs ethical nudges and choice architecture for GreenCart (defaults, framing, social norms, timely feedback, goal setting, the EAST and MINDSPACE frameworks) and checks them against a dark pattern list. Use for alternatives presentation, basket feedback, onboarding, or any element meant to steer choices."
---
# Designing ethical nudges

## Frameworks

* EAST: make it Easy, Attractive, Social, Timely.
* MINDSPACE: Messenger, Incentives, Norms, Defaults, Salience, Priming, Affect, Commitments, Ego.

## Nudges that fit GreenCart

| Moment | Nudge | Example |
| --- | --- | --- |
| Product view | Salience | Show the best alternative right under the score |
| Alternatives | Attractive framing | "+26 points, organic label" (gain framing) |
| Basket | Timely feedback | Basket grade moves when an item is swapped |
| Basket | Goal | Optional "reach B this week" goal |
| Swap | Easy | One tap "swap" that keeps the quantity |

Social norms only with real data; GreenCart has none in the PoC, so do not claim "most shoppers choose ...".

## Ethics check (every nudge)

- [ ] Transparent: the user can see why something is suggested
- [ ] Easy to ignore: no forced steps, no guilt
- [ ] In the user's interest and stated goal
- [ ] Claims checked by sustainability or nutrition expert
- [ ] No dark patterns: confirmshaming, fake urgency, hidden costs, pre ticked boxes, nagging, fake scarcity, fake social proof

## Spec format

```
Nudge: <name>   Framework: <EAST/MINDSPACE element>
Where: <screen and state>   Behaviour targeted: <...>
Design: <...>   Copy intent: <for ux-writer>
Ethics check: <ticked list>   How to measure: <metric or usability task>
```

Output: `docs/specs/nudges.md`.

---
Used by: Priya (product-strategist), Bram (behavioral-economist), Lucas (ux-cx-designer), Wren (ux-writer).
