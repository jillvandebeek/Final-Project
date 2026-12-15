---
name: evaluating-agent-performance
description: "Scores GreenCart subagent output against a 1 to 5 rubric, finds the root cause of weak results (prompt, missing knowledge, wrong tools, wrong role) and proposes a fix. Use after a milestone, when an agent's report is weak or wrong, or when deciding whether an agent must be corrected, replaced or retired."
---
# Evaluating agent performance

## Rubric (score each 1 to 5)

| Criterion | 5 means |
| --- | --- |
| Correctness | Matches docs 01 to 08 and the specs; no invented endpoints or fields |
| Scope | Stayed in role and in PoC scope; handed off what belongs elsewhere |
| Completeness | Every acceptance criterion addressed; Report block complete |
| Evidence | Claims cite a doc, sample, test or measurement |
| Usefulness | The next role can continue without asking questions |
| Rules | Polite OFF use, accessibility, reduced motion, no secrets, no prose dashes |

Average below 3, or any 1 on Correctness or Rules, means action is needed.

## Root cause checklist

1. Was the brief self contained? If not, fix the orchestrator's brief, not the agent.
2. Did the agent read its required reading and knowledge folder? If not, strengthen the "How you work" section.
3. Was knowledge missing? Add a file to `.claude/agent-memory/<agent>/` or a skill reference.
4. Were tools missing or too broad? Adjust `tools`.
5. Is the role wrong or overlapping? Merge, split or retire the agent.

## Actions, mildest first

Correct the prompt, add knowledge, change tools or skills, change the goal, replace the agent, retire it. Log every action in `docs/agents/changelog.md`.

## Evaluation record

```
Agent: <id>  Task: <short>  Date: <yyyy-mm-dd>
Scores: correctness _, scope _, completeness _, evidence _, usefulness _, rules _
Root cause: ...
Action: ...
```

---
Used by: Margot (meta-agent), Otto (orchestrator).
