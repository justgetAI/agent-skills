---
name: pr-loop
description: Ship a finished branch through PR → bot review → dev merge → live verify → gated main merge. Phases 6–8 of /lets-ship; runs standalone on any built branch.
argument-hint: "[--full-stop | --auto | --yolo]"
---

# pr-loop — PR to Main, Gated

Ship the current branch: **PR → babysit bots → fix → merge dev → live verify → gated main merge.** Never skip a stage. Never merge main unless every Phase 8 check passes. Approval is required except in yolo.

`/lets-ship` runs this as Phases 6–8. Run `/pr-loop` directly when the branch is already built.

## Modes

Full rules: [ship-modes.md](../../references/ship-modes.md). Tool names on Codex/OpenCode: [harness-tools.md](../../references/harness-tools.md).

Flags: `--full-stop`, `--auto`, `--yolo`. No flag: standalone, ask which mode as ship-modes.md says. Inside `/lets-ship`, use its mode.

## Base Branch

Resolve `base` and `default` with [review-base.md](../../references/review-base.md), then strip the `origin/` prefix. Feature branches target `dev` when it exists, otherwise the default branch. Never run bare `gh pr create` — it targets the default branch and skips dev. Never hardcode `main` — use `$default`.

Two paths, fixed by `base`. Any other resolved base (e.g. `CE_REVIEW_BASE=origin/staging`) → stop and ask; this loop only knows `dev` and `$default`.

| `base` | Phase 7 merges? | SHA under test (`verified_sha`) | Phase 8 merges |
|---|---|---|---|
| `dev` | yes, into dev | `git fetch origin dev && git rev-parse origin/dev` after the merge | a new `dev → $default` PR |
| `$default` (no dev, or running on `dev` itself) | **no** — the PR targets the default branch, so merging it is Phase 8 | `gh pr view <n> --json headRefOid -q .headRefOid` | this PR |

---

## Phase 6: PR + Bot Loop

### 6.1 Open PR

Before filing:

- **One PR per branch.** `gh pr list --head "$(git branch --show-current)" --state open` — if one exists, update it instead.
- **Diff matches the goal.** Read `git diff origin/$base...HEAD` yourself; nothing unrelated rides along.
- **No secrets or private details** in the title, body, quotes or attachments.

```bash
git push -u origin HEAD
gh pr create --base "$base" --title "<type>(<scope>): <summary>" --body-file <body>
```

Open a real PR, not a draft, so review bots run. If `gh pr create` fails on the GraphQL rate limit, use REST: `gh api repos/{owner}/{repo}/pulls -f title=... -f head=<branch> -f base="$base" -F body=@<body>` (`head=<owner>:<branch>` when the branch is on a fork).

**Title** follows the repo's convention (check recent merged PRs) and says why the change matters, since it usually becomes the merge message:

> ❌ `perf(server): negotiate permessage-deflate on the websocket`
> ✅ `perf(server): cut websocket frame size by 70%+ with compression`

**Body**, problem-first, in plain words from the user's original ask — never an implementation inventory:

1. **Problem** — what is broken or missing, and why it matters.
2. **Change** — what this PR does, briefly.
3. **Verification** — how you proved it: repro output before and after, the scenario run, captures. When no permanent test cleared the repo's bar, write `Tests kept: none` and show the proof.
4. **Env / migration steps** — or "none".

No AI attribution in commits or the PR body.

### 6.2 Wait for Bots

Review bots post comments, not checks — wait for both.

**One watcher per PR, never a hand-written loop.** No `sleep` or polling scripts. Use the host's PR watch tool when it has one ("Watch a PR" in [harness-tools.md](../../references/harness-tools.md)): handle what's already there, start the watch, end your turn. Stop the watch before handing off, blocking, or asking the user anything. Without one, `gh pr checks <n> --watch` is the single wait for CI; then check bot comments once. If a blocking bot still hasn't posted on the head, don't wait: stop, tell the user which bot is pending on which SHA, and resume with `/pr-loop` when they come back. A wake that needs no action ends the turn silently; never post "still waiting".

```bash
gh pr checks <n> --watch                                   # CI (only when the host has no PR watch)
gh pr view <n> --json comments,reviews                     # top-level + review bodies
gh api repos/{owner}/{repo}/pulls/<n>/comments             # inline comments (top-level misses these)
```

Done = all checks concluded AND each blocking review bot the repo uses has posted on the current head (or the repo has none — verify, don't assume). **Required bots always block:** a bot behind a required status check or required review in branch protection, or named as required in the repo's docs. If one posts only a rate-limit or review-limit notice, report it as pending; the loop isn't done. **Advisory bots never hold the loop:** any bot that isn't required, including CodeRabbit by default and a non-required bot whose only post on the head is a limit notice. Fix real bugs they catch, but don't wait for them. Not done by 15 min: check once more, then tell the user what is still pending instead of looping.

**Rate limits.** If `gh` fails on GraphQL, check `gh api rate_limit --jq .resources.graphql` and switch to REST (`gh api repos/{owner}/{repo}/pulls/<n>`, `.../commits/<sha>/check-runs`) until it resets.

If the repo has `.macroscope/check-run-agents/*.md` (or similar bot instructions), read them before replying to that bot.

### 6.3 Triage Findings

- **Work queue = findings newer than the last push.** Every older finding must already have a disposition (fixed, or a written dismissal) — never drop one silently.
- **Verify before acting or dismissing.** Bots are often wrong. For Must-Fix-tier claims, spawn `context-engineering:finding-verifier` with the claim only (file + one sentence), as in `/lets-ship` 4.4.
- **Push back on wrong findings.** Reply on the thread with evidence (`file:line`, test output). Decline nits that don't change behavior.
- **Written dismissals.** Every declined finding gets a one-line reply: why, with evidence.
- **Fight scope creep.** Out-of-scope findings → separate task or PR, noted on the thread. Not this branch.

**Agent-posted PR comments** (replies, dismissals, verdicts, handoffs):

- Lead with the conclusion. Cite the code, check or reproduction. Separate verified facts from judgment. No filler, canned thanks or status narration.
- Check the whole comment, quotes and attachments included, for secrets and private details.
- End with this footer, using the human-readable model name the harness reports (the harness name alone if it reports none; never guess another model's name):

```
— <model> via <harness> (agent comment)
```

- After posting, confirm GitHub returned the comment or review URL. **Resolve a review thread only after its reply posted.**

### 6.4 Fix Loop

Push real fixes to the SAME branch, then return to 6.2.

**Budget: 3 bot rounds** (5 if the PR touches auth, payments, secrets, or carries a security label). Budget spent with real findings open → stop and ask the user. This is separate from `/lets-ship`'s 2 internal review iterations.

**Keep it small.** Prove each fix before pushing. Prefer deleting or narrowing code to adding it, and keep a new test only if it clears the repo's bar. Note `git diff --shortstat origin/$base...HEAD` when the PR opens and compare after each round: if review fixes grow the PR meaningfully, stop and check with the user.

**Stay on the base.** `git fetch` before calling the PR ready. Rebase if it is `BEHIND` or `DIRTY`, or if new base commits touch this PR's files, then push with a lease on the remote tip you fetched (`tip=$(git rev-parse origin/<branch>)` right after the fetch, then `git push --force-with-lease="<branch>:$tip" origin HEAD:<branch>`; local unpushed fixes go up with it) and re-verify. A refused push means someone else pushed: fetch and start over, never `--force`. If another PR makes this one obsolete, stop the watch, report it and ask before closing.

**Pushback on an open PR.** If the user disagrees with, questions or asks to change an open PR, convert it to draft first (`gh pr ready --undo`) and make sure auto-merge is off, then investigate. Mark it ready again (`gh pr ready`) once the change is pushed, so CI and bots run on it, or straight away if you resolved the question and no change was needed.

Record the reviewed head once the loop settles: `reviewed_sha=$(gh pr view <n> --json headRefOid -q .headRefOid)`.

**Gate (full-stop):** "PR green, findings dispositioned. Merge to `<base>`?"

---

## Phase 7: Merge Dev + Live Verify

### 7.1 Merge

**Only when `base` is `dev`.** A PR targeting `$default` is never merged here — skip to 7.2 and verify the PR head (or its preview env); merging it is Phase 8.

```bash
gh pr view <n> --json mergeStateStatus   # must not be BEHIND or DIRTY — rebase/update first
gh pr merge <n> --merge --match-head-commit "$reviewed_sha"   # merge commits, never squash
```

Merge refused because the head moved → unreviewed commits landed; back to 6.2. Confirm `gh pr view <n> --json state -q .state` is `MERGED` (not queued or auto-merge pending) before 7.2.

### 7.2 Fresh Verifier

Live-test by a **fresh agent that did not write the code**. Spawn one general-purpose subagent with only: PR number, SHA under test (`verified_sha`, see Base Branch), the changed behavior in one line, and the project run/QA skill if one exists. It exercises real behavior in a realistic environment — a browser against the deployed dev env for web, a simulator or device for mobile, real requests for APIs — not just unit tests — and returns `PASS`, `PASS+NOTES`, or `FAIL` with every test run and its raw output.

Empty or "should work" report = `FAIL`. Redispatch once, then surface to the user.

### 7.3 Record Verdict

`gh pr comment <n>` with: verdict, exact SHA tested, tests + results, verdict footer (6.3). The record outlives the chat.

`FAIL` → fix on a new branch, restart at Phase 6. Author self-verification, CI green, and bot approval are not verdicts.

---

## Phase 8: Gated Main Merge

**Main gate.** Merge main only when **every** check below passes. full-stop and auto always stop here for the user. yolo merges without asking, and that is the only difference: it waives approval (check 5), never the others. If any check fails, don't merge: say which check failed and hand the decision to the user. Don't call it ready for main.

1. **Verdict passes.** The latest 7.3 verdict is `PASS` or `PASS+NOTES`.
2. **SHA still matches.** Re-derive `verified_sha` the same way (`git fetch && git rev-parse origin/dev`, or the PR's `headRefOid`); it must equal the SHA in the verdict. Different → verdict is void; back to 7.2 on the new head.
3. **Report posted** to the user and on the PR, before any merge:
   - **Tests carried out** — every test from all phases, with real results
   - **Summary of changes** — brief
   - **Files touched** — each file + one-line purpose
4. **Merge PR is clean.** For `base` = `dev`, open the release PR and run 6.2 on it. Checks pass and blocking review bots have posted (6.2). If an advisory bot is visibly still reviewing that head, don't yolo merge yet: let the PR watch wake you when it posts (its real findings count), or, without a watch tool, stop and report it as pending. Any real finding on the release PR → stop. Don't fix on the release branch. Either way, `mergeStateStatus` must not be BEHIND or DIRTY, and `headRefOid` must equal `verified_sha`.
5. **Explicit user approval** after the report. **Waived in yolo only.**

`base` = `dev`:

```bash
gh pr create --base "$default" --head dev --title "release: <summary>" --body-file <report>
# 6.2 on <m>, then checks 4–5
gh pr merge <m> --merge --match-head-commit "$verified_sha"
git checkout dev && git pull --ff-only   # repo ends on dev
```

`base` = `$default`: checks 1–5 on the PR itself, then `gh pr merge <n> --merge --match-head-commit "$verified_sha"`, and end on `dev` if it exists, otherwise `$default`.

---

## Red Flags — Stop

- "Checks are green so bots must be done" → bots post comments, not checks. Confirm both.
- "Unit tests passed, that's the live test" → it isn't. Phase 7 means real behavior.
- "I tested it myself" → author verdicts don't count.
- "Verdict was PASS an hour ago" → only if a re-derived `verified_sha` still matches the verdict SHA.
- "auto is on, I'll merge main too" → only yolo merges main. auto stops ready for main.
- "yolo, so skip the SHA check" → yolo waives approval, never the checks.
- "The bot said so" → verify against the source first.
- "Still waiting on CodeRabbit" → it's advisory. Fix what it found; don't wait on it.
- "I'll sleep 60 and check again" → one watcher per PR (6.2), never a polling loop.
- "Branch protection is in the way, use `--admin`" → never. Stop and ask.
- Merged main and moved on → repo must end on dev (or the default branch when there is no dev).
