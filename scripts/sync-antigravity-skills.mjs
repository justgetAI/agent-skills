#!/usr/bin/env node
// Syncs shared skills (~/.agents/skills) and core Codex/Claude plugin skills
// (context-engineering, design-md, pstack, superpowers, context-mode) into
// Antigravity's global skills dir (~/.gemini/config/skills), plus ensures
// ~/.gemini/antigravity/skills and T3 Antigravity config/skills point there.
import { existsSync, lstatSync, realpathSync, symlinkSync } from "node:fs"
import { join } from "node:path"
import { home, ls, syncSkills } from "./lib/sync-skills.mjs"

const dryRun = process.argv.includes("--dry-run")
const targetDir = join(home, ".gemini/config/skills")
const r = syncSkills({ targetDir, dryRun })

// Wire ~/.gemini/antigravity/skills and any T3 Antigravity config/skills -> ~/.gemini/config/skills
const linkDirs = []
if (existsSync(join(home, ".gemini/antigravity"))) {
  linkDirs.push(join(home, ".gemini/antigravity/skills"))
}
const t3AgyRoot = join(home, ".t3/userdata/providers/antigravity")
for (const profile of ls(t3AgyRoot)) {
  const cfg = join(t3AgyRoot, profile, "config")
  if (existsSync(cfg)) linkDirs.push(join(cfg, "skills"))
}

let wired = 0
for (const linkPath of linkDirs) {
  const exists = existsSync(linkPath)
  let stat = null
  try {
    stat = lstatSync(linkPath)
  } catch {}
  if (stat?.isSymbolicLink() && exists && realpathSync(linkPath) === realpathSync(targetDir)) {
    continue
  }
  if (!stat) {
    if (!dryRun) symlinkSync(targetDir, linkPath)
    wired++
  }
}

console.log(
  `${dryRun ? "[dry-run] " : ""}antigravity skills synced (${targetDir}): ${r.total} total (${r.linked} linked, ${r.updated} updated, ${r.kept} kept, ${r.removed} pruned, ${wired} harness dirs wired) | plugins: ${r.pluginSources.join(", ")}`,
)
