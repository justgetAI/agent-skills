---
name: takeover
description: Finish someone else's PR, branch, or agent thread while keeping their credit. Use when asked to take over, pick up, or finish existing work.
argument-hint: "[PR, branch, or thread]"
---

# takeover — Finish Inherited Work

Own the original goal, not the original implementation. Don't defend code just because another agent already wrote it, and don't erase who wrote it.

Adapted from [t3dotgg/tstack](https://github.com/t3dotgg/tstack) `takeover` (MIT, © 2026 Theo Browne).

## 1. Inherit

Read the source PR, branch or thread, including review findings and the user's later corrections. Resolve the handoff to the real code at the current head, and account for uncommitted work. **The handoff is context, not proof.** Every "done", "tested" or "fixed" claim gets checked again.

## 2. Continue Without Clobbering

- **Default:** a replacement PR. Bring the original commits onto a new branch (`git checkout -b <new> <original-head>`) and add your fixes as separate commits.
- **In place or stacked** only when the user asked for it.
- Never rewrite unrelated work, and never edit, close or merge the original PR without permission.

## 3. Keep the Credit

- Keep Git authorship and existing `Co-authored-by:` trailers.
- Credit the original contributors in the PR description and link the original PR.
- If the repo squashes, carry the human authors into the squash commit as `Co-authored-by:` trailers, using identities from Git history or GitHub, never guessed emails.
- Model attribution, where the repo allows it, never replaces human credit.

## 4. Modernize and Finish

**Keep the original target.** Record the original PR's base (`gh pr view <n> --json baseRefName`) and pass it to `/modernize` as the base. `/pr-loop` ships only to `dev` or the default branch: if the original base is one of those, run `/pr-loop` with `CE_REVIEW_BASE=origin/<that base>`; if it's anything else, stop and ask before rebasing.

Run [`/modernize`](../modernize/SKILL.md) on **your new branch** with that base, never on the original PR number: the original branch is not yours to push. Rework what's needed to finish the *same* goal, nothing more. Simplify where you can without dropping intended behavior. Re-check the source PR before you file: it may have moved on while you worked.

## 5. Verify for Real

Reproduce the original failure, then exercise realistic workflows in a real environment (browser, simulator or device, live API). Green mocked tests don't prove the user's experience works. State what's still unverified.

## 6. Ship and Report

If the finish includes a PR, run [`/pr-loop`](../pr-loop/SKILL.md) rather than stopping at "PR opened".

Report: what you inherited, what you changed, how you verified it, how credit was kept, and any decision left.
