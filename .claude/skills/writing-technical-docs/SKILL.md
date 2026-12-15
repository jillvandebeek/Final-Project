---
name: writing-technical-docs
description: "Writes and maintains GreenCart documentation in Markdown: README, setup and deploy guides, architecture overview with diagrams, the About the scores page source, and the final project report including a chapter on how the agent team worked. Use after milestones, when setup or deploy steps change, or when the report is due."
---
# Writing technical docs

## Principles

* Write for the reader's task: a reviewer wants to run the app in five minutes, a teacher wants to understand the method.
* Short sections, headings that say what is inside, commands in fenced blocks, one command per block.
* Docs describe what is true now; link to specs and ADRs instead of repeating them.
* For text the user hands in as their own writing: no hyphens or double hyphens as dashes in prose.

## README outline

1. What GreenCart is (two sentences) and a screenshot.
2. Live URL and deploy preview flow.
3. Run locally (`npm install`, `netlify dev`).
4. Tests (`npm test`, Playwright).
5. Architecture in one diagram (Mermaid).
6. Data source, license and attribution (Open Food Facts).
7. Team: link to the agent registry.

## Project report outline

Problem and goal, research on the Open Food Facts API, method (Green-Score explanation, alternatives, basket score), architecture and decisions (ADRs), design (glassmorphism, micro interactions, accessibility), quality (tests, security, performance), the agent team (roles, skills, knowledge folders, how the orchestrator and meta agent worked, lessons), limitations and next steps.

## Diagrams

Mermaid in Markdown so GitHub renders it; keep one idea per diagram.

---
Used by: Otto (orchestrator), Ada (solution-architect), Tess (tech-writer).
