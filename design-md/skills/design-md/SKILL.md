---
name: design-md
description: Use when asked to create or refresh a project's design.md. Turn the project's design sources into one Markdown guide that agents can use to make on-brand reports, marketing pages, decks, and social graphics.
compatibility: Any agent with access to the project files
metadata:
  author: justgetAI
  version: "1.0"
---

# Write the project's design.md

Create or refresh `design.md` at the repository root. Write it for an agent making an artifact, with choices it can apply on the first pass and sources it can check when the system changes.

## Find the design sources

Start with the existing `design.md`, if present, and the brand or editorial guidelines. Look for design tokens, Tailwind or other theme configuration, CSS variables, font loaders such as `next/font` or `@font-face`, shared components, and logo or brand asset folders. Read a few representative marketing pages or UI strings to see how the project uses its voice and visual system. Limit the search to sources that exist and apply to the requested brand. In a multi-brand repo, check which app or site owns the artifacts before combining evidence.

Trace tokens and font names to their active definitions and check where they are used. Record actual values, roles, variants, and any theme or breakpoint conditions. Prefer explicit brand guidance for voice and mark usage, and active definitions for implementation values. Where sources disagree, check for scope or theme differences. If a conflict remains unresolved, cite both and identify the missing decision.

Cite the files you used with repo-relative links near the guidance they support. Distinguish documented rules from patterns observed in representative copy or layouts. For missing values, omit them or write **Not documented** if the gap affects the artifact. Label any suggested addition **Proposal** and keep it out of the confirmed foundation. Use only verified logos, colors, font roles, and token names. Keep asset and source links appropriate for the file's intended audience.

## Write the guide

Start from the [template](references/template.md). Replace its prompts with direct instructions for this project's artifacts. Keep the shared system in one place and use the canvas sections for changes in scale, density, pacing, and presentation. Omit sections that have no bearing on the project.

- **Brand context and voice.** Describe who the artifact speaks for and how to write as that brand. Ground the guidance in brand docs or representative copy.
- **Artifact and canvas.** Map each supported artifact to its viewing context, what should lead, and the applicable canvas section. Give a mixed artifact the canvas of its outer format and preserve any evidence or interaction requirements of the embedded content.
- **Logo assets.** Link to real files or verified URLs and explain when to use each available variant. Use the project's brand rules for placement and clear space where they exist.
- **Priority and integration.** State what wins when requirements compete. Preserve facts, accessibility, privacy, and explicit constraints. Preserve the host framework, routes, components, theme, and output format. Explain how to access the visual system in that stack and how to use the same values in a slide or graphic export.
- **Working passes.** Frame the audience's job and the strongest supported claim, choose a composition that makes that claim or task easy to see, apply the visual system and matching canvas, then inspect and revise at the intended size. Cover typography, spacing, grids, color roles, and surfaces as the project uses them.
- **Design checks and foundation.** Explain which generic design habits would get in the way. List the confirmed values for use in other tools and link to their definitions. Include accessibility and responsive or export checks suited to the artifact.

## Verify and deliver

Use the [draft PR checklist](references/checklist.md) to review the finished file. Trace an artifact through the table, the matching canvas section, and the cited foundation. The guide should give the next agent enough information to choose a layout, find the assets, and check the result.

The root file is the deliverable. Serve it at `/design.md` only where an existing public directory, static build, or route can expose it simply and the contents are suitable for public use. Use the project's established way to serve the root file or generate a copy from it. Check that links resolve from the served URL. Use existing public URLs in the served copy when repo-relative links would break. Keep the guide local if it cannot be served with working, public links. Follow the project's PR workflow when asked to open a draft PR.
