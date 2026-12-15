# Agent change log

Maintained by the `meta-agent`. One entry per intervention (correct, change goal, replace, create, merge, retire).

| Date | Agent | Action | Evidence | Expected effect |
| --- | --- | --- | --- | --- |
| 2026-12-15 | all 19 agents | Created | Initial team from `docs/09-agent-team-roles-and-skills.md` | Team ready for the first build session |
| 2026-12-15 | all 19 agents | Correct (identity) | User asked for a name and a personality per agent | Each agent has a persona (Identity section, name in the description); tone only, rules unchanged |
| 2026-12-15 | all 19 agents | Reskill | User asked for real Claude Code skills | 33 skills created in `.claude/skills/`, wired with the `skills` frontmatter field; `Skill` added to every tool list |
| 2026-12-15 | all 19 agents | Correct (knowledge) | User asked for a knowledge folder per agent | `memory: project` plus a Knowledge folder section; folders in `.claude/agent-memory/<agent-id>/` with `MEMORY.md` |
| 2026-12-15 | orchestrator, meta-agent | Correct | Claude Code docs: subagents can spawn subagents when given the Agent tool | Wording fixed: specialists have no Agent tool by design; meta-agent template now includes skills, memory and Identity |
