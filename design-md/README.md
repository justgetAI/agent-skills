# design-md

Generate or refresh a repository’s `design.md` so agents can make reports, marketing pages, slide decks, and social cards that fit the project’s brand. The guide draws on the project’s theme, fonts, assets, components, and copy. Its structure is modeled on [Vercel’s design.md](https://vercel.com/design.md).

## Install

```bash
npx skills add justgetAI/agent-skills --skill design-md
```

With the `justgetai-tools` marketplace configured in Claude Code:

```bash
claude plugin install design-md@justgetai-tools
```

With the same marketplace configured in Codex:

```bash
codex plugin add design-md@justgetai-tools
```

## Use

Ask your agent to “Create a root `design.md` from this repo’s design sources” or “Refresh `design.md` to match the current theme and brand assets.”

- [SKILL.md](skills/design-md/SKILL.md) guides source discovery, writing, and verification.
- [Template](skills/design-md/references/template.md) provides the section order and canvas table.
- [Checklist](skills/design-md/references/checklist.md) covers review before a draft PR.
