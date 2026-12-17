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
- **Push only to a branch you may rewrite:** one this session or the user created, or one the user explicitly named for this. Someone else's PR (a teammate's, or one you are taking over) is read-only: assess it and report, but don't push. If the PR's head lives on a fork (`gh pr view <n> --json isCrossRepository`), stop after the report.
- **Ownership is about the remote ref, not the local name.** If you created the branch locally but `origin` already has a branch of that name you didn't push, it's someone else's: stop and pick another name or ask.
- Running `/modernize` allows the rebase and a lease push against the remote tip seen before the rebase (step 2). Nothing else: never merge, close, retarget, or post a PR comment unless asked. Comments follow the `/pr-loop` 6.3 format.

## 1. Read Intent and Drift

```bash
git fetch origin
gh pr checkout <n>                                  # fetches the head, fork or not
head_ref=$(gh pr view <n> --json headRefName -q .headRefName)
base=$(gh pr view <n> --json baseRefName -q .baseRefName)   # bare name, e.g. dev
pre_rebase_sha=$(git rev-parse HEAD)
remote_tip=$(git ls-remote origin "refs/heads/$head_ref" | cut -f1)   # empty if never pushed
old_base=$(git merge-base "origin/$base" "$pre_rebase_sha")
git log --oneline "$old_base..origin/$base"         # what landed on base since divergence
```

For a branch with no PR, check it out and set `head_ref` to its name. For `base`, use the one the caller or user gave (`/takeover` passes the original PR's base); otherwise resolve it with [review-base.md](../../references/review-base.md) and strip the `origin/` prefix it adds. Record `pre_rebase_sha` and `remote_tip` the same way.

Read the PR's goal, reviews and full diff. Then read the commits and the merged or open PRs on `base` since the branches diverged, and answer:

- Was the problem already solved or replaced?
- Did the APIs, types, schemas or ownership boundaries it touches change?
- Was the touched code deleted, moved or deliberately simplified?
- Would landing it bring back old behavior, or create two ways to do one thing?

## 2. Pick a Disposition

| Disposition | When | Do |
|---|---|---|
| **MODERNIZE** | Goal and shape still fit | Rebase onto `origin/$base`. Resolve conflicts to keep the PR's intent *and* the newer invariants; if a conflict reveals an architecture clash, switch to REWORK. Check `git range-diff "$old_base..$pre_rebase_sha" "origin/$base..HEAD"` and the final diff, run focused checks for the touched area, then, if the guardrails allow, push (below). |
| **REWORK** | Goal holds, but a mechanical rebase keeps the wrong design | Describe the smallest rewrite and stop before pushing, unless the user asked for the rework. |
| **CLOSE** | Superseded, obsolete or not worth the cost | Cite the concrete evidence (the PR or commit that replaced it) and stop. Don't rebase or close without permission. |

**Pushing a MODERNIZE.** Lease on the remote tip you saw in step 1, never a plain `--force`. Your own unpublished commits on the branch go up with the rebase.

```bash
if [ -n "$remote_tip" ]; then
  # --force-with-lease refuses if anyone pushed to the branch after step 1
  git push --force-with-lease="$head_ref:$remote_tip" origin "HEAD:$head_ref"
else
  # Not on origin in step 1. The empty lease refuses if the branch exists now (someone else created it).
  git push -u --force-with-lease="$head_ref:" origin "HEAD:$head_ref"
fi
```

A rejected push means someone pushed after step 1. Stop, fetch and start again from step 1; never fall back to `--force`.

## 3. Report

Lead with `MODERNIZE`, `REWORK` or `CLOSE` and the reason. Then: the PR link, base-branch changes or conceptual conflicts that mattered, rebase, push and check results, and the remaining decision or unverified gaps.

To take the refreshed PR on to merge, run `/pr-loop`.
