---
name: designing-agents
description: "Writes and edits Claude Code subagent files for the GreenCart team: frontmatter (name, description, tools, model, color, skills, memory), identity, mission, required reading, knowledge folder rule, boundaries and report format. Use when creating, rewriting, replacing or retiring an agent, or when wiring skills and knowledge folders to agents."
---
# Designing agents

Agent files live in `.claude/agents/<id>.md`. The full template is in [template.md](template.md).

## Frontmatter rules

* `name`: the id, lowercase letters and hyphens, equal to the file name.
* `description`: double quoted (colons break YAML). Starts with the persona name, then what the agent does and "Use when ...". Claude uses it to decide when to delegate.
* `tools`: the smallest set that works. Add `Skill` so the agent can load skills that are not preloaded. Only the orchestrator has `Agent`.
* `model: inherit`, a `color`.
* `skills`: list of skill folder names in `.claude/skills/` to preload (full content is injected; keep it to the ones the role uses every time; maximum 32).
* `memory: project`: gives the agent its knowledge folder `.claude/agent-memory/<id>/`; the first 200 lines of `MEMORY.md` load automatically.

## Body rules

* Second person ("You are ..."). Identity section with name and personality, written without pronouns.
* Required reading lists real files only.
* A "Knowledge folder" section that tells the agent to read its folder at the start of every task.
* Boundaries say what belongs to other roles.
* Ends with the Report format from CLAUDE.md.

## When changing the team

1. Edit or create the agent file and its knowledge folder (`MEMORY.md` from the template).
2. Update `docs/agents/registry.md` and add a line to `docs/agents/changelog.md` (date, agent, action, reason).
3. Validate the YAML (frontmatter parses, name matches file name, every listed skill exists).
4. Retiring: move the file to `docs/agents/retired/` and remove it from the registry routing.

---
Used by: Margot (meta-agent), Tess (tech-writer).
