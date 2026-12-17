---
name: modernize
description: Bring an old PR or branch up to date and decide whether it should still exist. Use when asked to rebase, refresh, or "modernize" a PR.
argument-hint: "[PR number, URL, or branch]"
---

# modernize — Rebase the Idea, Not Just the Branch

A clean rebase doesn't prove the PR still belongs. Check whether the goal and the design still fit the current base, then pick a disposition before you push anything.

Adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack) `modernize` (MIT, © 2026 Theo Browne).

## Guardrails

- Work in a disposable worktree if the current checkout is dirty or in use.
- Running `/modernize` allows rebasing the PR branch and pushing it with `git push --force-with-lease=<branch>:<pre-rebase-sha>`. Nothing else: never merge, close, retarget, or post a PR comment unless asked. Comments follow the `/pr-loop` 6.3 format.

## 1. Read Intent and Drift

```bash
git fetch origin
pre_rebase_sha=$(gh pr view <n> --json headRefOid -q .headRefOid)
base=$(gh pr view <n> --json baseRefName -q .baseRefName)
old_base=$(git merge-base "origin/$base" "$pre_rebase_sha")
git log --oneline "$old_base..origin/$base"   # what landed on base since divergence
```

For a branch with no PR, use its tip and resolve `base` with [review-base.md](../../references/review-base.md).

Read the PR's goal, reviews and full diff. Then read the commits and the merged or open PRs on `base` since the branches diverged, and answer:

- Was the problem already solved or replaced?
- Did the APIs, types, schemas or ownership boundaries it touches change?
- Was the touched code deleted, moved or deliberately simplified?
- Would landing it bring back old behavior, or create two ways to do one thing?

## 2. Pick a Disposition

| Disposition | When | Do |
|---|---|---|
| **MODERNIZE** | Goal and shape still fit | Rebase onto `origin/$base`. Resolve conflicts to keep the PR's intent *and* the newer invariants; if a conflict reveals an architecture clash, switch to REWORK. Check `git range-diff "$old_base..$pre_rebase_sha" "origin/$base..HEAD"` and the final diff, run focused checks for the touched area, then push with the lease above. |
| **REWORK** | Goal holds, but a mechanical rebase keeps the wrong design | Describe the smallest rewrite and stop before pushing, unless the user asked for the rework. |
| **CLOSE** | Superseded, obsolete or not worth the cost | Cite the concrete evidence (the PR or commit that replaced it) and stop. Don't rebase or close without permission. |

## 3. Report

Lead with `MODERNIZE`, `REWORK` or `CLOSE` and the reason. Then: the PR link, base-branch changes or conceptual conflicts that mattered, rebase, push and check results, and the remaining decision or unverified gaps.

To take the refreshed PR on to merge, run `/pr-loop`.
