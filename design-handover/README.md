# design-handover

Turn a live site or app into a client handover: one `DESIGN.md`, a brand book made in Paper, and a zip with logos, icons, colours, type and interface references.

## Install

```bash
npx skills add justgetAI/agent-skills --skill design-handover
```

Or from the `justgetai-tools` marketplace ([add it first](../README.md)): `claude plugin install design-handover@justgetai-tools`, or `codex plugin add design-handover@justgetai-tools`.

## Use

Ask your agent to "Make a design handover for this site".

- [SKILL.md](skills/design-handover/SKILL.md): the steps, from measuring to hand back
- [Book](skills/design-handover/references/book.md) and [pack](skills/design-handover/references/pack.md): what goes in each
- `scripts/measure.mjs`: type, colours, control states and screenshots from a live site
- `scripts/build_logos.py`: recolours one master SVG and exports SVG, PDF and PNG
- `scripts/check_pack.py`: opens the finished zip and reports anything broken

Needs the Paper MCP, Node with Playwright, Python 3, `rsvg-convert`, fontconfig, poppler and ImageMagick. Works alongside [design-md](../design-md/).
