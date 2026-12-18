#!/usr/bin/env node
// Syncs shared skills (~/.agents/skills) and core Codex/Claude plugin skills
// (context-engineering, design-md, pstack, superpowers, context-mode) into
// Factory's personal skills dir (~/.factory/skills), one link per skill.
// Real folders already there (your own Factory skills) are never deleted.
import { join } from "node:path"
import { home, syncSkills } from "./lib/sync-skills.mjs"

const dryRun = process.argv.includes("--dry-run")
const targetDir = join(home, ".factory/skills")
const r = syncSkills({ targetDir, dryRun, pruneRealDirs: false })

if (r.skipped.length) {
  console.warn(`warn: dropped skills left in place because they are real folders: ${r.skipped.join(", ")}`)
}
console.log(
  `${dryRun ? "[dry-run] " : ""}factory skills synced (${targetDir}): ${r.total} total (${r.linked} linked, ${r.updated} updated, ${r.kept} kept, ${r.removed} pruned) | plugins: ${r.pluginSources.join(", ")}`,
)
