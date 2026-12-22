# One source for agent rules and skills

- **Ticket:** PEL-194
- **Date:** 22 December 2026
- **Status:** proposal. Nothing gets built until the owner approves it.

This repo is public, so client names, machine names and account details are left out. They are in a private evidence note that the Pelian orchestrator holds.

## The short version

Keep our rules in one private Git repo. When you approve a change, you sign a release. Every machine checks for a new signed release every 15 minutes and writes the right file for each coding tool. If the check fails, the machine keeps the last good version.

Phase 1 covers rules only. It ends today's contradictions and needs no new service. There are six decisions for you [at the end](#decisions-for-the-owner).

## The problem

Each coding tool reads its own rules file, and people and agents edit those files by hand. A rule added for one tool often never reaches the others.

We checked one machine on 22 December 2026:

| What we found | Why it matters |
|---|---|
| The "pull before you change anything" and "never kill processes by name" rules are in the Claude and Codex files only. The Antigravity, Factory and OpenCode files lack both. | A safety rule written after an incident protects two tools out of five. |
| The Claude file bans one model for code review. The Codex file assigns that same model to code review. | Two agents on the same job follow opposite orders. |
| The OpenCode file names a different page-publishing tool from the other four, and forbids the alternatives. | Pages end up in two places. |
| 12 of the 22 skills in Codex's own folder differ from the shared copy with the same name. | Codex can follow instructions that were replaced months ago. |
| The shared third-party skills were last updated on 25 November, including those marked `auto`. | "Updates automatically" isn't true today. |
| Over a third of each main rules file applies only to orchestrators, but every agent loads it. | Every session pays for text it should ignore. |

Two earlier attempts explain why this is still open:

- **A private dotfiles repo** was set up in November to hold these files. It stopped because two machines had different model rules and nobody had chosen the right one. The missing piece was a decision, not a tool.
- **The private fleet repo** already has a versioned skill, a script that installs it, and a page comparing skills across machines. The script handles only that one skill, and neither covers rules.

## Recommended design

```mermaid
flowchart LR
  A[Agent learns a lesson] -->|opens a PR| R[Private fleet repo<br/>rules and private skills]
  R -->|owner reads the diff<br/>and signs| T[Signed release<br/>rules-v12]
  T -->|each machine checks<br/>every 15 minutes| S[Sync script<br/>verifies the signature]
  S --> F[One rules file per tool<br/>Claude, Codex, Antigravity,<br/>Factory, OpenCode]
  S -->|version and last success| P[Setup page<br/>shows machines that are behind]
  C[Client repos] -->|client rules and skills| W[Agents working<br/>in that repo]
```

### Where each thing lives

| Content | Home | Who gets it |
|---|---|---|
| Our rules and private skills | Private fleet repo, `fleet/rules/` and `fleet/skills/` | Every machine |
| Skills we share publicly, and the list of approved third-party skills | This repo | Every machine |
| A client's rules, skills and lessons | That client's own repos | Only agents working in those repos |
| Facts such as which database is production | ctx, one reviewed file per client | Agents that ask for that client |

Each item has one home. Everything else is a generated copy.

### How each tool gets its rules

The source is one shared file plus a short file per tool:

```
fleet/rules/common.md        applies to every tool
fleet/rules/models.md        which model does which job, stated once
fleet/rules/claude.md        only what is different about Claude
fleet/rules/codex.md         ...and so on, one per tool
```

The sync script joins these into the file each tool already reads, such as `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`. The tools need no plugin and no network. Orchestrator-only rules move into the existing orchestrator skill, with one line in `common.md` pointing to it.

Each generated file starts with its version and "do not edit here". If someone edits it anyway, the next sync saves their copy to a backup folder, restores the released version and flags it on the Setup page.

**Why a timer and not a session-start hook?** The ticket asks for a pull at session start. On 13 December the owner ruled out hooks for passing context to agents. A timer respects that, works the same for every tool and can't slow down or break a session. The cost is that a new session can be up to 15 minutes behind. A session that is already open keeps the rules it started with.

### Versions and rollback

- A version is a signed Git tag: `rules-v1`, `rules-v2` and so on. Merging alone changes nothing on any machine.
- **To release:** run one command. It shows everything that changed since the last release, then asks for your signature.
- **To roll back:** sign a new version that points at the older content. Machines only move to a higher number, so nobody can replay an old release.
- **To test first:** one machine can install an unsigned commit by hand. It shows as "testing" on the Setup page until it returns to a release.

### From a lesson to a rule

1. An agent hits a problem and writes the lesson in that repo, as it does today.
2. If the lesson applies to more than one repo, the agent opens a PR against the rules or the skill. The PR says what went wrong, links the evidence and names any text the new rule replaces.
3. Once a week, the decision queue gets one item listing the open proposals. Urgent safety rules get their own item straight away.
4. The owner merges or rejects each one, then signs a release.

Agents propose and never release. `common.md` has a limit of 100 lines, checked in CI, so adding a rule sometimes means removing one.

### Keeping clients apart

**Instructions:** the shared rules contain no client facts. Client rules and skills sit in the client's own repos, so they load only for agents working there. This also works in separate worktrees.

**Credentials:** separate files don't stop an agent from using a credential it can reach. Phase 3 gives each client its own tool connection and its own token, set up only in that client's projects.

**The limit:** agents running as the same user on the same machine can read each other's files. Full separation needs a separate user account or machine per client. Decision 5 covers this.

### When something is down

| Situation | What happens |
|---|---|
| Machine is offline, or GitHub is down | Agents use the files already on disk. Sync retries every 15 minutes. |
| A signature is missing or wrong | Nothing is installed. The Setup page shows the failure. |
| Sync stops running | The machine reports nothing new, and the Setup page marks it as behind after 24 hours. |
| A release contains a bad rule | Sign a rollback. Machines that are online pick it up within 15 minutes. |

### Security

Whoever can change these files can instruct every agent on every machine, so we treat a release like a production deploy.

- **A person approves, provably.** When agents and a person share a GitHub login, an approval there can't show who clicked it. The release signature can, if the signing key asks for a fingerprint or password each time and agents can't use it.
- **Machines check for themselves.** Each one stores the owner's public key when it's set up, and refuses any release that key didn't sign. A stolen GitHub login can't push rules to the fleet.
- **Proposals are untrusted.** An agent may have picked up a "lesson" from a web page or an issue written by someone else. The release command shows the full diff so that a person reads the exact words.
- **Third-party skills get pinned.** Today, 6 of the 25 skill sources and 13 of the 19 plugins are allowed to update without review. Phase 2 records an exact commit for each skill source, and moving it takes a PR.
- **No secrets in rules.** Rules may name where a credential is kept, never its value. CI scans for keys.
- **What this doesn't cover:** an agent that takes over one machine can still edit that machine's files. Signing stops the change from spreading.

## Alternatives

**Serve the rules live from our MCP portal and ctx.** This is what the ticket describes. We advise against it for rules. A tool reads its rules file before it can call MCP, so each machine would still need a local file telling the agent to fetch the rest. An agent could skip that call, and an outage would leave it with no rules. ctx is still the right home for facts, which agents look up when they need them.

**Finish the November dotfiles repo.** It is private and was meant for this job. But it sits under a personal account, and its tool, chezmoi, would need signing and a drift report added. The fleet repo already has an install script and the Setup page. If you prefer dotfiles, the rest of this design still works.

## Plan

### Phase 1: one set of rules

1. Merge the current files into `common.md`, `models.md` and the per-tool files, using your answers to decisions 1 and 2.
2. Extend the existing install script to verify the signature, write each tool's file and back up what it replaces.
3. Try it on one machine, then add the timer to the others.
4. Show the rules version for each machine and tool on the Setup page, sent by the existing fleet reporter.

**Done when:**

- Every machine shows the same version.
- A hand-edited file is restored at the next sync.
- A release with a bad signature is refused.
- A rollback reaches every online machine within 15 minutes.

This is useful even if we stop here.

### Phase 2: skills and lessons

Deliver private skills through the same release. Pin third-party skills to exact commits. Add the proposal template and the weekly decision queue item.

### Phase 3: facts and client separation

Add an `environments` list to ctx's existing per-client config files: repo, environment, database name, cloud account and owner. ctx serves it through one read-only tool. Move client-only skills into the client's repos, and split tool connections and tokens by client.

### Parts of the ticket to defer

| Request | Why wait |
|---|---|
| Knowledge graph | A short reviewed list per client answers the questions agents actually get wrong. Build a graph when a real question needs one. |
| Different tools per role | Moving orchestrator rules into a skill gives most of the benefit. Client separation matters more for safety. |
| Usage tracking for each skill | A one-off count was made in November. Repeat it before pruning skills, and automate it only if that proves useful. |

## What we can delete

**After phase 1**

- The hand-kept rules files for each tool, replaced by generated ones.
- Every separate copy of the model rules, including backups and the template in the dotfiles repo.
- The blocks that the page-publishing tools insert into rules files. Their installers must stop adding them.

**After phase 2**

- The duplicate skill folders inside Codex.
- The install script's single-skill special case, and the separate setup script that links one skill.
- The Antigravity and Factory sync scripts in this repo, if the new script covers both.

Sync backs up each file before replacing it for the first time.

## Decisions for the owner

1. **Which model rules are correct?** The tools disagree, including on which model reviews code.
   **Recommendation:** use the current Claude file, which has the most recent and complete routing.
2. **Which page-publishing tool is the standard?**
   **Recommendation:** the one that four of the five tools already name.
3. **Where do the private rules live?**
   **Recommendation:** the private fleet repo. The alternative is the November dotfiles repo.
4. **Will you sign each release yourself?** It takes one command and a fingerprint or password, on a computer that holds the key. You couldn't do it from a phone.
   **Recommendation:** yes. Without it, anything able to merge to the repo could change the rules everywhere.
5. **How strongly should clients be separated?**
   **Recommendation:** separate connections and tokens per client in phase 3. Use a separate user account or machine only if a client's contract requires it.
6. **Do you approve phase 1 only, or all three phases?**
   **Recommendation:** phase 1 only. Decide on phase 2 after two weeks of use.
