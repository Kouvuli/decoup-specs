---
name: skill-creator
description: Writes a new Agent Skill (SKILL.md plus Skill OS metadata and evaluation scenarios) for a repeatable procedure - a precise description that says what it does and when to use it, a short procedure with When NOT to use pointing at neighbouring skills, failure modes, and trigger and behaviour scenarios - then validates and tests it. Use when asked to create, write or turn a workflow into a skill, or to improve a skill's description or instructions.
license: MIT
---

# Skill creator

## Purpose
New skills that trigger at the right time, stay small, do not overlap existing ones, and come with tests from day one.

## When to use
- "Create a skill for ...", "turn this checklist into a skill", "this skill never triggers / triggers too often", improving an existing skill.

## When NOT to use
- The task is deterministic (a check, a format, a scan): write a script or a hook instead of a skill.
- Importing someone else's skill: `ai-skills import` (inspection, license, provenance).

## Procedure
1. **Confirm it should be a skill**: a judgment-heavy procedure an agent repeats across projects. Not for one-offs, project conventions (those go in the project's instructions or `.ai/knowledge/`) or anything a regex, script or hook can enforce. Check overlap first: `ai-skills search <topic>` and `ai-skills stocktake`; extend an existing skill or declare a dependency instead of duplicating it. If good versions exist elsewhere, import or merge them (`ai-skills import`, `ai-skills provenance add`) instead of rewriting from memory.
2. **Watch it fail first**: write the scenarios (step 6) before the skill and run them without it (`ai-skills evaluate <name> --run <runner> --baseline`). If an agent already behaves well without the skill, you do not need one; the failures you see are what the skill must fix.
3. **Scaffold**: `ai-skills create <name> --category <c> [--detect <fact>] [--depends <skill>] --license <spdx>` (in this Skill OS repo: `--builtin`). Without the CLI: `<name>/SKILL.md` (frontmatter `name`, `description`) plus `evaluation/scenarios.yaml`.
4. **Write the description** (it decides triggering): what capability it provides in concrete terms + "Use when ..." with the words, symptoms and error messages users actually type. Never summarise the procedure's steps there - agents may follow the summary instead of reading the body. Max ~1024 characters, third person, no vendor-specific wording.
5. **Write the body short**: Purpose, When to use, When NOT to use (name the neighbouring skills), numbered Procedure, Output, Failure modes. Every step ends on a checkable completion criterion. Inline what every path needs; move what only some paths need to `references/` behind a pointer that says when to read it; reference scripts are never run automatically. State the target behaviour positively, prune sentences the agent would follow anyway, and keep one source of truth per rule. Writing guidance: [references/writing-for-agents.md](references/writing-for-agents.md).
6. **Write scenarios**: at least two positive and one negative trigger prompt - realistic, specific prompts with context, and negatives that are near misses sharing keywords with the skill, not obviously unrelated - and a behaviour scenario with `must`/`must_not` rubric lines, including one against hallucination and one that pressures the agent to skip the procedure, on a realistic fixture.
7. **Validate and test**: `ai-skills validate <name>`, `ai-skills test <name>`, then `ai-skills test --all` (a new skill can steal triggers from others). Register with `ai-skills register <name>`; model-graded runs with `ai-skills evaluate <name> --run <runner>`, triggers with `--triggers`, and against alternative versions with `--compare <variant> --baseline`. When a run fails, close the loophole the agent used and re-run.

## Output
The skill folder, the test results, and any neighbouring skills whose wording had to change.

## Failure modes
- Vague descriptions ("helps with code"), or ones that copy a neighbour's keywords and steal its triggers.
- Long essays instead of a procedure; duplicated instructions instead of dependencies.
- No negative trigger scenario, or rubrics that cannot fail.
