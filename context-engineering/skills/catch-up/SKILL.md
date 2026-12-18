---
name: catch-up
description: Get back into an old thread or branch fast. Checks if the work is still needed, then either drops and cleans it up or modernizes it and summarizes where it stands. Use when the user says "catch up" or "catch me up".
argument-hint: "[PR, branch, or empty for this thread's work]"
---

# catch-up — Resume or Drop Old Work

Get the user back into flow on old work with as little reading as possible, or clear it out if nobody needs it any more.

Adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack) `catch-up` (MIT, © 2026 Theo Browne).

## What "catch up" Authorizes

- Closing PRs and issues that this thread or branch opened.
- Posting one handoff comment on a teammate's PR (format: `/pr-loop` 6.3).
- Rebasing this work and pushing with `--force-with-lease` against the pre-rebase SHA.
- Cleaning up resources this work started.

Never merge, and never close a teammate's PR.

## 1. Is the Work Still Needed?

Fetch `origin` and check live GitHub and the current base branch, not the thread's memory of them:

- Was our PR already merged or closed?
- Does the problem still exist on the base branch, or was it fixed, removed or made obsolete by newer architecture?
- Is a teammate further along (a merged fix, or an open PR that's ahead)?
- Is it still worth the user's attention?

Pick **DROP** only when the evidence is clear. Borderline → **CONTINUE**.

## 2A. DROP — Close, Notify, Clean Up

1. **Close** this work's open PRs and the issues it opened that are now obsolete, each with a one-line reason. If closing in favor of a teammate's *open* PR, leave the shared issue open for their PR to close.
2. **Notify** the teammate in that case: a comment on their PR linking ours, saying it was closed in favor of theirs, and asking them to tell the user directly if theirs won't merge.
3. **Clean up** what this work started — dev servers, watchers, tunnels, preview processes, temp databases and branches — **only by a recorded handle**: a task ID, a PID whose command line you checked, an exact DB or branch name. Never by port, process name or pattern. Delete a Git branch only if its tip is on the remote or in the closed PR; never one with local-only commits. Leave shared data, anything you can't tie to this work, and the user's uncommitted edits alone, and list them. Stop any PR watch (see [harness-tools.md](../../references/harness-tools.md)).
4. **Settle** the thread if the harness supports it, as the last tool call, then post a short receipt. If any close, comment or cleanup failed, report the blocker and leave the thread open.

## 2B. CONTINUE — Modernize, then ELI5

1. **Modernize** with [`/modernize`](../modernize/SKILL.md), pushing only to this work's own branch. A teammate's PR is assess-and-report only; suggest `/takeover` if the user wants it finished. With no PR yet, rebase a clean local branch onto the latest base and leave uncommitted edits alone. If it returns REWORK, don't push; put the smallest rewrite in the summary.
2. **ELI5.** Plain English the user can scan in 15 seconds. No commit logs, no diff play-by-play:
   - **What this is:** one sentence on the problem and why it still matters.
   - **Where it's at:** PR or issue link, what's built, rebase status, live CI and review state.
   - **What's left:** 1–3 bullets of real blockers or remaining work.
   - **Next step:** one concrete action or one decision, recommendation first.

Leave the thread open. To ship it, run `/pr-loop`.
