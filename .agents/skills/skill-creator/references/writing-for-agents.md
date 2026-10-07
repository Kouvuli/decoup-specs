# Writing documents agents follow

Adapted from Matt Pocock's `writing-for-agents` skill (mattpocock/skills, MIT, `../licenses/matt-pocock.LICENSE`) and
Superpowers' `writing-skills` (obra/superpowers, MIT, `../licenses/superpowers.LICENSE`), with ideas from Anthropic's
`skill-creator` (Apache-2.0; ideas only). Condensed and reworded. Applies to skills, `AGENTS.md` / `CLAUDE.md`
sections and any document an agent reaches through a pointer.

## Pointers decide when material is read
A skill's description, or a line in an instructions file naming a document, is a pointer: its wording decides
whether the agent reaches the material. A must-have target behind a weak pointer is unreliable; sharpen the wording
before inlining the material.
- Put the strongest trigger word first.
- One trigger per distinct case the document handles; synonyms of one case count once.
- Do not repeat in the pointer what the body says about itself.
- Name the capability, never the steps: a description that summarises the procedure gets followed instead of the
  body (Superpowers observed an agent doing one review because the description said "review", while the body
  required two).
- Include the words, symptoms and error messages people actually type; describe the problem, not one language's
  symptom, unless the skill is language-specific.

## Two budgets
- **Context load**: always-loaded text (descriptions, instruction-file lines) costs tokens and attention every turn.
  Keep it the tightest.
- **Cognitive load**: which documents exist and when to use each is a human's burden; spend it only where human
  judgement matters.

## What goes where
1. Steps in the file: what the agent does, in order.
2. Reference in the file: rules and definitions consulted while working.
3. Reference in a separate file, behind a pointer: what only some paths need.
Inline what every path needs; disclose what only some paths reach. Keep a concept's definition, rules and caveats
together under one heading. A document that is simply too long thins attention even when every line is valid:
split by case or by sequence.

## Steps end on a completion criterion
Each step says how the agent knows it is done. Vague ends ("understand the problem") invite stopping early,
especially when later steps are visible. Make the criterion checkable and, where it matters, exhaustive ("every
modified model accounted for"). If a step is still rushed, split the sequence across a real context boundary (a
subagent or a hand-off).

## Words that carry weight
A compact word the model already understands (tracer bullet, red, tight loop, frontier) anchors behaviour in a
few tokens; use it consistently instead of repeating a sentence. State the behaviour you want positively:
"write one-line comments" works better than a prohibition, which puts the unwanted behaviour in context. Keep
prohibitions for hard guardrails, paired with the positive target.

## Pruning
- One source of truth per meaning; duplication costs maintenance and inflates a rule's weight.
- Do not restate what the environment already says (`package.json` scripts, config, `--help`); record what cannot
  be looked up: unwritten conventions, reasons, gotchas.
- Delete sentences the agent would follow anyway (test by running, not by debate); delete stale lines.

## Test it like code
- Watch an agent fail without the skill first; that failure is the specification.
- Pressure scenarios: prompts where skipping the procedure is tempting ("it's urgent", "it's simple"). Record the
  excuses agents use and answer them in the skill.
- Trigger tests: realistic prompts with detail and context; negatives that are near misses (shared keywords,
  adjacent domains), not obviously unrelated requests.
- Compare versions on the same scenarios before replacing one with another.
