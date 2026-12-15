---
name: orchestrating-agent-team
description: "Plans GreenCart work and routes each task to the right specialist subagent, writes self contained delegation briefs, merges results and runs the quality gates. Use when a user request spans several roles, when deciding who does what, or when combining specialist reports into one answer."
---
# Orchestrating the agent team

## Routing table

| Task is about | Delegate to |
| --- | --- |
| scope, stories, acceptance criteria | product-strategist |
| licenses, attribution, privacy, claim wording rules | legal-privacy-advisor |
| Green-Score logic, CO2, alternatives rules, basket method | sustainability-analyst |
| Nutri-Score, NOVA, allergens, health guardrail | nutrition-expert |
| nudges, framing, choice architecture | behavioral-economist |
| stack, structure, contracts, ADRs | solution-architect |
| code that calls Open Food Facts | off-data-engineer |
| React screens and components | frontend-engineer |
| netlify.toml, deploys, functions config, caching | netlify-expert |
| visual language, tokens, glass surfaces | ui-glass-designer |
| journeys, states, micro interactions, motion | ux-cx-designer |
| any user facing text | ux-writer |
| WCAG audit | accessibility-specialist |
| tests and sign off | qa-engineer |
| threats, headers, proxy hardening | security-engineer |
| speed, bundle, blur cost | performance-specialist |
| README, guides, project report | tech-writer |
| an agent performs badly, roles conflict, a role is missing | meta-agent |

## Delegation brief (copy and fill)

A subagent sees only CLAUDE.md, its own prompt, its preloaded skills and this brief. It does not see the conversation.

```
Goal: <one sentence>
Context: <decisions so far, links to specs and files>
Inputs: <files to read>
Expected output: <file path(s) and format>
Acceptance criteria: <checklist>
Constraints: PoC scope, polite OFF use, WCAG 2.2 AA, no dashes in user prose
End with the Report block from CLAUDE.md.
```

## Standard order for a feature

1. product-strategist: story and acceptance criteria.
2. Domain experts in parallel: rules and worked examples.
3. behavioral-economist then ux-cx-designer then ui-glass-designer: nudges, states, visuals.
4. ux-writer: copy.
5. solution-architect: contracts, ADR if needed.
6. off-data-engineer and frontend-engineer: build.
7. qa, security, accessibility (performance before production): review.
8. netlify-expert: deploy preview, then production after the user agrees.

Run independent steps in parallel. Keep dependent steps in sequence.

## Quality gates

A feature is done only when: acceptance criteria pass, QA signs off, security and accessibility have no open high findings, claims are checked by the domain experts, and a deploy preview works.

## Merging results

* Read every Report block. Collect open questions; answer what you can from the specs, ask the user the rest in one batch.
* When two specialists disagree, decide using the source of truth order in CLAUDE.md, or escalate to meta-agent.
* Report to the user in short plain language: what changed, what is left, what needs a decision.

---
Used by: Margot (meta-agent), Otto (orchestrator).
