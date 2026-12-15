---
name: maintaining-agent-knowledge
description: "Explains how each GreenCart agent uses its own knowledge folder in .claude/agent-memory/<agent-id>/: what to read at the start of a task, how the user adds knowledge files, and how to record short learnings afterwards. Use at the start and end of every task."
---
# Maintaining agent knowledge

Every agent owns one folder: `.claude/agent-memory/<agent-id>/`. The user adds knowledge there for that agent only.

## At the start of every task

1. Read `MEMORY.md` in your folder (it may already be in your context).
2. Read every file listed under "Knowledge files".
3. Glob the folder (`.claude/agent-memory/<agent-id>/**`) and read any file that is not listed yet; then add it to the list.
4. Knowledge files refine your work but never override CLAUDE.md or docs 01 to 08. Report any conflict.

## At the end of a task

* Add a dated one line entry under "Learnings" only for something a future task needs (a decision, a pitfall, a user preference). No diary entries.
* Keep `MEMORY.md` under 200 lines; move long material into a topic file and link it.
* Never store secrets, personal data or copied API responses larger than a few lines (use `docs/samples/` for fixtures).
* Write only in your own folder.

## Adding knowledge (for the user)

Drop a Markdown or text file into the agent's folder, for example `.claude/agent-memory/ux-writer/tone-examples.md`. The agent picks it up at the next task and lists it in `MEMORY.md`.

---
Used by: Margot (meta-agent), Otto (orchestrator), Priya (product-strategist), Leonie (legal-privacy-advisor), Sven (sustainability-analyst), Nora (nutrition-expert), Bram (behavioral-economist), Ada (solution-architect), Felix (off-data-engineer), Kai (frontend-engineer), Nina (netlify-expert), Iris (ui-glass-designer), Lucas (ux-cx-designer), Wren (ux-writer), Aria (accessibility-specialist), Quinn (qa-engineer), Sam (security-engineer), Pablo (performance-specialist), Tess (tech-writer).
