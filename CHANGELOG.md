# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

### Added
- `design-md`: standalone skill for creating or refreshing a project's brand guide, with a template and draft PR checklist.
- `design-handover`: standalone skill that turns a live product into a DESIGN.md, a brand book and a client pack, with scripts to measure the site, build logo files and check the zip.
- `catalogue.json`: approved third-party skills and plugins by source, with scope and update policy. `scripts/check-catalogue.mjs` validates it.
- `scripts/check-machine.mjs`: reports skills, plugins and connections missing from any Claude profile or Codex.

### Changed
- `.agents/skills/{context-engineering,orchestrating-swarms,prompt-engineering}` are links to the plugin folders, replacing the copies.

### Fixed
- The prompt-engineering plugin's `SKILL.md` was a link pointing outside the plugin.
- `.cursor/skills/marketing-copy` pointed at a missing folder; it is now `marketing`.

## [3.5.0] - 2026-12-17

PR workflows adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack) (MIT, © 2026 Theo Browne), rewritten for this plugin's ship modes and dev-first flow.

### Added
- `council`: three flagship models from three providers review the same diff in rounds, scored out of 10, until all approve. 3 rounds (5 for security-sensitive changes); stops if review fixes grow the PR. Posts a score table as one agent PR comment, keeping PR bodies free of AI attribution. `review --council` adds its first round to the normal reviewers.
- `modernize`: rebases an old PR and picks MODERNIZE, REWORK or CLOSE before pushing, using `git range-diff` and a lease on the remote tip seen before the rebase. Pushes only to branches you may rewrite; other people's and fork PRs are report-only.
- `catch-up`: checks whether old work is still needed, then drops it (close, notify, clean up by recorded handle only) or modernizes it and gives a 15-second summary.
- `takeover`: finishes someone else's PR, branch or thread on a new branch and keeps the original authors' credit.
- `references/harness-tools.md`: rows for watching a PR, delegating to another provider's model, and settling a thread.
- `.factory/skills/`: one link per context-engineering skill (all 14), so Factory loads each as its own skill instead of only the top-level one.
- `scripts/sync-factory-skills.mjs`: links shared and core plugin skills into `~/.factory/skills`, like the Antigravity sync. It never deletes a real skill folder there. `check-machine` now reports Factory too.

### Changed
- `pr-loop` 6.1: checks for an existing PR, reads the diff and scans for secrets before filing; titles say why the change matters; body adds a Verification section (`Tests kept: none` allowed with proof); REST fallback when GraphQL is rate-limited.
- `pr-loop` 6.2: one PR watcher instead of polling loops; CodeRabbit and limit-notice-only bots are advisory and never hold the loop; REST fallback on rate limits.
- `pr-loop` 6.3–6.4: agent comments lead with the conclusion, get a secrets check, and threads resolve only after the reply posts; stop if review fixes grow the PR; rebase when base commits touch the PR; convert to draft when the user pushes back. New red flags, including never `--admin`.
- `review`: shared reviewer rules with blocker/should/nit severity, a scope-growth stop when fixing, and `--council`.

## [3.4.0] - 2026-10-28

### Added
- **Three ship modes** for `/lets-ship` and `/pr-loop`, defined once in `references/ship-modes.md`:
  - `--full-stop`: you approve every gate.
  - `--auto`: ships to dev, live-verifies in a real environment (browser, simulator, live API), fixes PR findings, then stops ready for main.
  - `--yolo`: auto, then merges main without asking when the verdict, SHA, merge state and findings all pass.
  - With no flag, it asks which mode first.
- **Codex and OpenCode support.** `context-engineering/.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json` (Codex); `package.json`, `index.js` and `.opencode/plugins/context-engineering.js` (OpenCode, adapted from EveryInc/compound-engineering-plugin, MIT).
- `references/harness-tools.md` maps Claude tool names to Codex and OpenCode equivalents.
- Root `AGENTS.md`: repo layout, working agreement, validation and per-host local testing.

### Changed
- **Commands are now skills.** `context-engineering/commands/<name>.md` moved to `context-engineering/skills/<name>/SKILL.md` so every host loads them. Slash names are unchanged (`/lets-ship`, `/pr-loop`, ...).
- README rewritten around install-per-host, quick start, modes and the loop.

### Removed
- The `ship-mode: full-stop` setting in `context/foundation/conventions.md`. Pick the mode per run instead.

### Fixed
- `agents/context-worker.md` now has frontmatter, so `claude plugin validate --strict` passes.

## [3.3.0] - 2026-10-28

### Added
- **context-engineering** `/pr-loop` command — PR → bot review → dev merge → fresh-agent live verify → gated main merge. Runs as `/lets-ship` Phases 6–8 or standalone. Bot findings are verified before acting or dismissing (reuses `finding-verifier`), dismissals are written, fix rounds are budgeted (3, or 5 for security), merges use `--merge` and refuse BEHIND/DIRTY. Main merge needs report + explicit approval + SHA match, always.

### Changed
- `/lets-ship --auto` no longer ends at "create PR"; it runs through the dev merge and live verify and **never merges main**. Repos with `ship-mode: full-stop` in `context/foundation/conventions.md` ignore `--auto` for Phases 6–8.
- `/lets-ship` and `/work` no longer run bare `gh pr create` (which targeted the default branch and skipped `dev`); PRs target the base from `references/review-base.md`.

### Fixed
- **context-engineering** spec naming drift — standardize on date-named `YYYY-MM-DD-<type>-<name>.md` (already used by `/lets-ship`, `/spec`, `/compound`) across `rules/naming.md`, examples, templates, and `scripts/ctx`. `ctx list` / `ctx feedback` / `ctx new task` discover date-named specs; legacy `feat001`/`fix001`/`improve001` forms still resolve.
- **learnings-researcher** now searches `docs/solutions/` and `context/foundation/` (gotchas/workflows/conventions) — the paths `/compound` actually writes — instead of empty `context/learnings/` and `context/anti-patterns/`.

### Changed
- `rules/structure.md` and `rules/learnings.md` mark `context/learnings/` and `context/anti-patterns/` as legacy/unused.
- `scripts/init.sh` also scaffolds `docs/solutions/`.
- `/audit` generates date-named feat specs.

### Added
- `commands/compound-refresh.md` — design stub for auditing `docs/solutions/` (Keep / Update / Consolidate / Replace / Delete), inspired by EveryInc `/ce-compound-refresh`.

## [3.2.0] - 2026-08-17

### Added
- **finding-verifier** agent — adversarial verification stage in `/lets-ship` (Phase 4.4) and `/review` (Phase 3), modeled on liatrio-labs/claude-code-gauntlet's blind challenge. Every Must/Should Fix finding is handed to a skeptic as a bare claim — no reviewer reasoning — which must rediscover evidence from the code. CONFIRMED kept, DISPROVEN dropped, UNVERIFIABLE demoted to Consider. `--auto` fix iterations now run only on CONFIRMED findings. Anti-slop LINT-mode findings skip verification (deterministic).

## [3.1.0] - 2026-08-17

### Added
- **anti-slop** plugin — Oxlint rules that reject low-evidence TypeScript/JavaScript patterns, vendored from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop) (MIT)
  - `install-anti-slop` skill: copies the plugin to `tools/oxlint/anti-slop/`, installs current `oxlint` + `@oxlint/plugins`, merges lint config, enables all 15 rules
- **context-engineering** `anti-slop-reviewer` agent — 4th reviewer in `/lets-ship` Phase 4 and `/review`
  - Lint mode when anti-slop is installed, heuristic mode against the 15 rules when it isn't, skipped when the diff has no TS/JS
  - Findings are **advisory** — never blocking, never a `--auto` fix iteration

### Fixed
- Reviewers no longer diff against a hardcoded `main`. `/lets-ship` Phase 4 and `/review` now resolve the review base for a `feature — dev — main` flow: feature branches review against `dev`, `dev` reviews against the default branch, `CE_REVIEW_BASE` overrides. Previously a repo without a local `main` produced `fatal: ambiguous argument` — reviewers got an empty file list and reported "clean" on unreviewed code.
- Reviewers receive `$changed_files` and `$base` from the lead instead of re-deriving scope, so all four review the same code.
- New `references/review-base.md` documents the snippet and its verified behaviour.

### Changed
- Marketplace 3.0.0 —> 3.1.0; context-engineering 3.0.0 —> 3.1.0

## [2.2.0] - 2026-02-06

### Added
- `npx skills add` as primary install method via [Vercel Labs Skills CLI](https://github.com/vercel-labs/skills)
- `orchestrating-swarms` entry in marketplace.json
- `.claude-plugin/plugin.json` for orchestrating-swarms and marketing-copy
- `compatibility` and `metadata` fields in all SKILL.md frontmatter (agentskills.io spec)
- Cross-tool installation instructions in README (Cursor, Gemini CLI, etc.)

### Fixed
- Removed deleted `logging-standards` from marketplace.json
- Marketplace now lists exactly 3 skills matching repo contents

### Changed
- Bumped marketplace version to 2.2.0
- Replaced non-spec `activators` field in marketing-copy/SKILL.md with `metadata`

## [2.1.0] - 2026-01-26

### Added
- **context-engineering** skill
  - `/swarm-context-engineer` — Full autonomous workflow (understand → plan → work → review → compound)
  - `/audit-context` — Hierarchical swarm for codebase documentation (Haiku scout → Opus managers → Sonnet workers)
  - `/work` — Execute specs task-by-task with progress tracking
  - `/review` — Multi-agent code review (simplicity, spec compliance, bugs)
  - `/compound` — Capture learnings to docs/solutions/
  - `/status` — Progress overview with task completion %
  - Auto-sets `CLAUDE_CODE_TASK_LIST_ID` for cross-session sync
  - `references/task-list-setup.md` — Guide for local Claude Code setup

### Changed
- Task state now lives in Claude Code Tasks, not task files (enables cross-session sync)
- Subagents share task state via `CLAUDE_CODE_TASK_LIST_ID`

## [1.0.0] - 2026-01-19

### Added
- **context-engineering** skill
  - `init.sh` script for scaffolding context/ directory
  - `ctx` CLI for creating specs and tasks
  - Spec and task templates
  - Foundation guidelines
  - Integration snippets for Claude Code, Cursor, and generic agents
  - Example files with --with-examples flag
