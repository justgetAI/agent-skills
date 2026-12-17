---
name: review
description: Multi-agent code review — spawns reviewers as team members for full traceability
argument-hint: "[spec path or empty for current branch changes] [--council]"
---

# review — Multi-Agent Code Review

Get feedback from multiple perspectives before shipping. Reviewers are spawned as team members so findings persist.

## Determine Scope

<arguments>$ARGUMENTS</arguments>

**If a spec path is given:** Review against spec acceptance criteria

**If empty:** Review current branch changes against the resolved review base (see Phase 1).

**`--council`:** in Phase 2, also send round 1 of [`/council`](../council/SKILL.md) (three models from three providers, same base, review only). Their findings go through Phase 3 and Phase 4 like any reviewer's, and the Phase 5 gate decides what happens next. Further council rounds run only when fixing, and count against the caller's fix budget (2 iterations inside `/lets-ship`). Passing the flag is the explicit ask to use other providers. Without it, every reviewer runs on this host's own models.

## Reviewer Rules

Append this block to every reviewer prompt in Phase 2:

```
Read the surrounding code, not just the diff. Find real bugs, broken callers, and mismatches with intent.
Skip style unless it hides a bug. Favor the smallest fix; flag unneeded code, guards, or low-value tests (say delete, trim, or fold).
Don't ask for tests on rare edge cases, UI polish, or nits. Ask for a test only if you name the realistic regression and why existing checks miss it.
Tag each finding: blocker (intent is broken) | should (a real bug callers will hit) | nit (everything else).
Format: S1 [blocker|should|nit] <file>:<line> <issue>. Fix: <suggestion>
```

In Phase 4, `blocker` maps to Must Fix, `should` to Should Fix and `nit` to Consider. Re-grade severity by impact: low-impact rare edge cases, other code paths and bare "add a test" asks are Consider, whatever the label says. A real defect that loses data, breaks auth or permissions, or corrupts state stays Must Fix (and goes through Phase 3) however rarely it fires.

---

## Phase 1: Gather Changes

```bash
# Resolve the review base — see ../../references/review-base.md
current=$(git branch --show-current)
default=$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@')
default=${default:-main}

if git rev-parse --verify -q origin/dev >/dev/null || git rev-parse --verify -q dev >/dev/null; then
  base=dev
else
  base=$default
fi

if [ "$base" = "$current" ]; then
  for candidate in "$default" main master; do
    [ "$candidate" = "$current" ] && continue
    if git rev-parse --verify -q "origin/$candidate" >/dev/null || git rev-parse --verify -q "$candidate" >/dev/null; then
      base=$candidate
      break
    fi
  done
fi

git rev-parse --verify -q "origin/$base" >/dev/null && base="origin/$base"
base=${CE_REVIEW_BASE:-$base}

merge_base=$(git merge-base HEAD "$base")
changed_files=$(git diff --name-only "$merge_base"..HEAD)
diff_content=$(git diff "$merge_base"..HEAD)
```

Announce `Reviewing <current> against <base> (N files)` before spawning. If `changed_files` is empty, stop and ask — do not run reviewers on an empty diff.

Read the spec if available for context.

---

## Phase 2: Spawn Reviewers as Team Members

### Team Setup (if not already in a team)

```javascript
// Create review team if running standalone
if (!current_team) {
  TeamCreate({ team_name: `review-${Date.now()}` })
}
```

### Create Review Tasks

```javascript
TaskCreate({
  subject: "Review: simplicity",
  description: "Check for over-engineering, unnecessary complexity, simpler alternatives"
})

TaskCreate({
  subject: "Review: spec compliance",
  description: "Verify all acceptance criteria met, no scope creep, matches technical approach"
})

TaskCreate({
  subject: "Review: bug hunting",
  description: "Hunt for edge cases, error handling gaps, race conditions, security issues"
})

TaskCreate({
  subject: "Review: anti-slop",
  description: "Check changed TS/JS for low-evidence type patterns (advisory only)"
})
```

### Spawn Team Members (Parallel)

```javascript
Task({
  team_name: current_team,
  name: "simplicity-reviewer",
  subagent_type: "context-engineering:simplicity-reviewer",
  description: "Simplicity review",
  prompt: `Review these changes for unnecessary complexity:

Changed files: ${changed_files}

Focus on:
- Over-engineering / premature abstraction
- Simpler alternatives that would work
- Code that could be deleted
- Unnecessary dependencies added

Be direct and specific. Reference line numbers.
Update your task with ## Findings when done. SendMessage to lead with summary.`,
  model: "sonnet"
})

Task({
  team_name: current_team,
  name: "spec-reviewer",
  subagent_type: "context-engineering:spec-reviewer",
  description: "Spec compliance review",
  prompt: `Compare implementation against spec:

Spec: <spec_content>
Changed files: ${changed_files}

Check:
- All acceptance criteria implemented
- No scope creep (extra stuff not in spec)
- Technical approach matches spec
- Nothing missing

Be specific about gaps.
Update your task with ## Findings when done. SendMessage to lead with summary.`,
  model: "sonnet"
})

Task({
  team_name: current_team,
  name: "bug-hunter",
  subagent_type: "context-engineering:bug-hunter",
  description: "Bug hunting review",
  prompt: `Hunt for bugs in these changes:

Changed files: ${changed_files}

Look for:
- Edge cases not handled
- Error handling gaps
- Race conditions
- Security issues (OWASP top 10)
- Null/undefined risks
- Resource leaks

Be paranoid. Reference specific code.
Update your task with ## Findings when done. SendMessage to lead with summary.`,
  model: "sonnet"
})

// Only spawn when the diff touches .ts/.tsx/.js/.jsx/.mts/.cts/.mjs/.cjs
Task({
  team_name: current_team,
  name: "anti-slop-reviewer",
  subagent_type: "context-engineering:anti-slop-reviewer",
  description: "Anti-slop review",
  prompt: `Review changed TS/JS for low-evidence type patterns:

Changed files: ${changed_files}

Run oxlint if the repo has anti-slop installed; otherwise judge the diff heuristically against the anti-slop rules.

Findings are ADVISORY — they never block the ship gate. Never propose disabling a rule, downgrading severity, or casting to make lint pass.
Update your task with ## Findings when done. SendMessage to lead with summary.`,
  model: "sonnet"
})
```

---

## Phase 3: Verify Findings (blind challenge)

Reviewer findings are candidates, not conclusions. Every finding that would land as **Must Fix** or **Should Fix** gets an adversarial verification pass before you present it.

Spawn one `context-engineering:finding-verifier` per Must Fix finding (parallel; batch the Should Fix findings into one verifier). Give each verifier the claim ONLY — file, location, one-sentence defect statement — and **strip the reviewer's reasoning**: a real defect must be rediscoverable from the code alone.

Verdicts: `CONFIRMED` keep (attach the verifier's independent evidence) · `DISPROVEN` drop and record why · `UNVERIFIABLE` demote to Consider.

Skip verification for anti-slop LINT-mode findings (oxlint output is deterministic evidence) and Consider-tier items. Never present an unverified Must Fix.

---

## Phase 4: Consolidate Feedback

Wait for all reviewers and verifiers. Then present:

```markdown
## Review Summary

### Simplicity Reviewer
[Findings or "Looks good — no unnecessary complexity"]

### Spec Compliance
[Findings or "All criteria met"]

### Bug Hunter
[Findings or "No issues found"]

### Anti-Slop (advisory)
[Mode: LINT/HEURISTIC/SKIPPED — findings or "Clean"]

---

## Recommended Actions

(N raw findings — X confirmed, Y disproven/dropped, Z demoted)

### Must Fix (blocking, all CONFIRMED)
1. [Critical issue — verifier evidence: file:line]

### Should Fix (recommended)
1. [Important improvement]

### Consider (optional)
1. [Nice to have]

### Anti-Slop (advisory — never blocking)
1. [file:line — rule — fix]
```

---

## Phase 5: Decision Gate

**"Review complete. What would you like to do?"**

1. **Fix issues** — Address feedback, re-run review
2. **Ship as-is** — Proceed to compound
3. **Discuss** — Clarify specific feedback
4. **Get more eyes** — Add another reviewer perspective, or run `/council` for three other-provider models

**Fixing:** note `git diff --shortstat $merge_base` before the first fix. Make the smallest fix for each confirmed finding and prove it. Then compare the shortstat with that starting size: if review fixes grew the change meaningfully, stop and check with the user before another round. Never add tests or helpers just to clear a nit.

---

## Shutdown Reviewers

After decision:

```javascript
// Shutdown reviewer team members
SendMessage({ type: "shutdown_request", recipient: "simplicity-reviewer" })
SendMessage({ type: "shutdown_request", recipient: "spec-reviewer" })
SendMessage({ type: "shutdown_request", recipient: "bug-hunter" })
SendMessage({ type: "shutdown_request", recipient: "anti-slop-reviewer" })
```

Review tasks with ## Findings persist as trace.

---

## Quick Review (Single Agent — No Team)

For a fast check without team overhead:

```javascript
Task({
  subagent_type: "Plan",
  description: "Quick review",
  prompt: "Quick review of changes. Top 3 concerns only. Be brief.",
  model: "haiku"
})
```

---

## Custom Reviewers

Add domain-specific reviewers as team members:

```javascript
// Security reviewer
Task({
  team_name: current_team,
  name: "security-reviewer",
  subagent_type: "general-purpose",
  description: "Security review",
  prompt: "Review for security: auth, injection, data exposure..."
})

// Performance reviewer
Task({
  team_name: current_team,
  name: "perf-reviewer",
  subagent_type: "general-purpose",
  description: "Performance review",
  prompt: "Review for performance: N+1 queries, unnecessary loads, caching..."
})
```
