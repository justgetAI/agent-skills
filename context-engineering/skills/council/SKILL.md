---
name: council
description: Review a change with three flagship models from three different providers, in rounds, until they all approve. Use when the user says "council" or "council N", or runs /review --council.
argument-hint: "[N (target score out of 10)] [models]"
---

# council — Cross-Provider Review

Three read-only reviewers from three different providers look at the same diff. Different model families miss different bugs. You verify, fix and re-run until they agree.

Adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack) `council` and `sol-loop` (MIT, © 2026 Theo Browne).

## Who Sits on It

One flagship model from each of three providers at high reasoning effort (for example Claude, GPT and Gemini), or exactly the models the user names. Put standing choices in `CLAUDE.md` or `AGENTS.md`, not here. **Running `/council` is the user's explicit request to use other providers.** It doesn't override a rule that bans a specific model or mode.

Spawning them: see "Delegate to another provider's model" in [harness-tools.md](../../references/harness-tools.md). If the host can't reach a provider, say which seat is empty and ask whether to run with two or substitute. Never silently fill a seat with a model from a provider already seated.

## Before Round 1

1. Address open PR comments, fix known issues, run the repo's checks. Skip fixes to code that is about to be replaced.
2. Record the base: `git fetch origin`, resolve `$base` with [review-base.md](../../references/review-base.md) (it already includes `origin/`), then `base_sha=$(git merge-base HEAD "$base")`. Note `git diff --shortstat $base_sha` as the starting size.
3. Keep unrelated changes in `git status --short` out of scope. If they overlap the diff, stop and ask. The brief goes to other providers, so list the in-scope untracked files by path. If the worktree holds unrelated or private untracked files (notes, local config, `.env`), run the council from a clean worktree of the branch instead.

## The Brief

Send every seated reviewer the same brief, in parallel:

```
Review only. Do not edit, commit, push, comment on PRs, or start subagents.
Repo: <abs path>
Base: <base_sha> (run `git diff <base_sha>`)
In-scope untracked files: <paths, or none>. Read only these, the diff, and code it touches or calls.
Intent: <1-2 sentences>
Out of scope: <scope>
Checks: <results; note anything missing or already failing>

Read the surrounding code. Find real bugs, broken callers, and mismatches with intent.
Skip style unless it hides a bug. Favor the smallest change.
Flag unneeded code, guards, or low-value tests (say delete, trim, or fold).
Don't ask for tests on rare edge cases, UI polish, or nits. Ask for a test only if you name the realistic regression and why existing checks miss it.
Don't deduct for missing permanent tests on narrow fixes or UI polish when proof is given.

Severity: blocker (intent is broken), should (a real bug callers will hit), nit (everything else).
Reply format:
SCORE: <0-10>
VERDICT: APPROVE or CHANGES
S1 [blocker|should|nit] <file>:<line> <issue>. Fix: <suggestion>
```

## Running Rounds

- Verify each finding against the code as results arrive, but **don't edit until every seated reviewer finishes the round**.
- Re-grade severity by impact. Low-impact rare edge cases, other code paths and bare "add a test" asks are nits whatever they're labeled. A real defect that loses data, breaks auth or permissions, or corrupts state stays a blocker however rarely it fires. A blocker you're about to act on and can't confirm by reading the code goes to `context-engineering:finding-verifier` with the claim only, as in `/review` Phase 3.
- **Agree:** make the smallest fix (prefer deleting or narrowing over new helpers, caches or options) and prove it. Keep a new test only if it clears the repo's bar.
- **Disagree:** answer with evidence (`file:line`, a test, output).
- **Nit or out of scope:** decline in one line and note it as a follow-up.

Next round only if a blocker or `should` is open, or behavior code changed since the last round. Send each reviewer the original brief, what you fixed or disputed (with evidence) and the diff since their last round. Ask them to check only open findings and changed code, and to mark each old ID `resolved` or `still open: <reason>`.

**Done** when every seated reviewer approves with no open blocker or `should` (or reaches `N/10` when the user asked for `council N`).

## Budget and Scope

- 3 rounds; 5 for auth, payments, permissions, secrets, data loss or concurrency, or when the user asks.
- After each round re-run checks and `git diff --shortstat $base_sha`. **If review fixes grow the PR meaningfully, stop and check with the user.** Never add tests or helpers to chase nits or a higher score.
- Out of rounds or stuck: summarize each side in 2–3 lines and let the user decide. Hitting the limit is not approval.

Don't push during the loop. Push after approval only if asked, or when called from a skill that owns the push.

## Report

Post the result in the thread. If a PR is open, also post it as one agent PR comment (format and footer: `/pr-loop` 6.3), not in the PR description, which carries no AI attribution. Edit that same comment on later council runs rather than adding new ones:

```markdown
## Council review

Rounds: 2

| Reviewer | Round 1 | Round 2 |
| --- | --- | --- |
| <model A> | 7/10 | 9/10 |
| <model B> | 8/10 | 10/10 |
| <model C> | 7/10 | 9/10 |
```

Use the human-readable model names the harness reports. Write `no score` if a reviewer omitted one; never invent a score. Then summarize: rounds, diff size before and after, what changed, and declined findings.
