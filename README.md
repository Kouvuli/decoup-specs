# DecoUp Specs

A read-only reader for the mobile-first DecoUp product's specifications, tickets and skills, plus the workspace guides. Specs and tickets are written in each code repo's AI Skill OS knowledge (`.ai/knowledge/requirements/`, `.ai/knowledge/work/`) by its to-spec / to-ticket skill; this site renders them side by side. No product requirements have been invented.

## Read and update

The header has two sections:

- **Delivery:** groups bounded feature specifications under lightweight Epics. Each feature contains stable User Story and Acceptance Criterion IDs and offers its full specification, high-level design, low-level design and optional data modelling. These are views of one item in its owner repo and share one revision/approval; each feature also lists its tickets.
- **Skills:** lists the installed repo-local skills for backend, frontend, mobile and this spec repo. It reads actual SKILL.md files, invocation policies and each repo's AI Skill OS skill map, and shows "What do I need right now?", stages, flows and "usually next" per skill. Global/plugin skills are not repo-local inventory. Missing checkouts are reported rather than silently treated as empty.

Refresh both with `npm run catalog` (also runs before dev/build/check). Keep sibling repo folder names alongside decoup-specs. This is a generated snapshot, not live synchronization. Source skill folders are never modified by the reader.

Local ownership and invocation are different: `decoup-*-to-spec` and `decoup-*-to-ticket` are manual entry points; `mono-to-microservices` permits automatic selection during matching tasks; AI Skill OS skills are pinned per repo in `.ai/lock.yaml`. Both kinds remain directly invokable, and neither is a background job or grants external-action permission.

Use Node 22.13+ (tested with Node 24) and npm:

```sh
npm ci
npm run dev
```

Open the local URL printed by the server. The reader is read-only; change specs with the owning repo's to-spec skill, then run `npm run catalog` here. The development reader reloads generated content through normal HMR; a restart also regenerates it.

- [Workflow](docs/workflow.md)
- [Shared brand, native mobile UI: skills and usage prompts](docs/shared-brand-native-ui.md)
- [Markdown versus HTML](docs/format-choice.md)
- [Spec authoring and revisions](docs/authoring.md)
- [Trello setup and sync](docs/trello.md)

## Layout

```text
docs/                                    workspace guides (workflow, authoring, brand/UI, Trello)
scripts/catalog.mjs                      reads ../decoup-*/.ai/knowledge, cross-repo checks, reader index
scripts/skills-catalog.mjs               reads ../decoup-*/.agents/skills and skill maps
lib/catalog.generated.json               generated, ignored
app/                                     local reader
```

Specs, epics and tickets moved to the code repos on 2026-10-07 (`ai-skills adopt`); git history here keeps the
old `specs/`, `epics/` and `templates/`.

`npm run check` re-reads and checks the sibling specs and TypeScript; each owner repo's `ai-skills knowledge check` validates its own items. `npm run build` builds the reader. Use `npm run catalog` after manual edits; do not maintain a separate HTML version of a spec.

The reader uses the Sites-generated Vinext scaffold; it does not change DecoUp's product framework decisions. Mobile now uses React Native + Expo + TypeScript; see [mobile stack evidence](../decoup-mb/docs/research/mobile-stack.md). Trello publishing is unavailable until its MCP and real board/list IDs are configured. No Git remote, commit, or deployment is created.

See [setup verification and limitations](docs/SETUP_VALIDATION.md). The reader framework is beta; Markdown remains portable and readable independently of it. No persistent preview process or background Trello sync is installed.

## Contributing

See [Git hooks, commit conventions, CI and GitHub Flow](CONTRIBUTING.md).
