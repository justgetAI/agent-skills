#!/usr/bin/env node
// Syncs shared skills (~/.agents/skills) and core Codex/Claude plugin skills
// (context-engineering, design-md, pstack, superpowers, context-mode) into
// Antigravity's global skills dir (~/.gemini/config/skills), plus ensures
// ~/.gemini/antigravity/skills and T3 Antigravity config/skills point there.
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const dryRun = process.argv.includes("--dry-run")
const c = JSON.parse(readFileSync(new URL("../catalogue.json", import.meta.url), "utf8"))
const home = homedir()
const shared = join(home, ".agents/skills")
const targetDir = join(home, ".gemini/config/skills")
const isDropped = n =>
  c.dropped.skills.includes(n) || c.dropped.skillPrefixes.some(p => n.startsWith(p))
const ls = d => (existsSync(d) ? readdirSync(d) : [])
const hasSkill = (d, n) => existsSync(join(d, n, "SKILL.md"))

const compareSemver = (a, b) => {
  const pa = a.split(".").map(x => Number.parseInt(x, 10))
  const pb = b.split(".").map(x => Number.parseInt(x, 10))
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff !== 0) return diff
  }
  return a.localeCompare(b)
}

const latestPluginSkillsDir = (pluginId, fallbackPluginId) => {
  const candidates = []
  for (const [root, id] of [
    [join(home, ".codex/plugins/cache"), pluginId],
    [join(home, ".claude/plugins/cache"), fallbackPluginId ?? pluginId],
  ]) {
    if (!id) continue
    const [pluginName, marketplace] = id.split("@")
    if (!pluginName || !marketplace) continue
    const base = join(root, marketplace, pluginName)
    if (!existsSync(base)) continue
    const versions = ls(base)
      .filter(v => existsSync(join(base, v, "skills")))
      .sort(compareSemver)
    if (versions.length) candidates.push(join(base, versions.at(-1), "skills"))
  }
  return candidates[0] ?? null
}

// Collect desired skill links: catalogued shared skills (~/.agents/skills) stay
// authoritative, core plugin skills override stale uncatalogued leftovers, and
// any extra non-dropped local shared skills are preserved.
const cataloguedSkills = new Set(c.skills.flatMap(s => s.skills))
const desired = new Map()
for (const name of ls(shared).sort()) {
  if (isDropped(name) || !hasSkill(shared, name)) continue
  desired.set(name, join(shared, name))
}

const pluginSources = []
for (const p of c.plugins) {
  if (p.scope !== "core" || !p.codex) continue
  const dir = latestPluginSkillsDir(p.codex.plugin, p.claude?.plugin)
  if (!dir) {
    console.warn(`warn: plugin cache not found for ${p.name} (${p.codex.plugin})`)
    continue
  }
  let count = 0
  for (const name of ls(dir).sort()) {
    if (isDropped(name) || !hasSkill(dir, name)) continue
    if (desired.has(name) && cataloguedSkills.has(name)) continue
    desired.set(name, join(dir, name))
    count++
  }
  pluginSources.push(`${p.name}:${count}`)
}

if (!dryRun) mkdirSync(targetDir, { recursive: true })

let removed = 0
let linked = 0
let updated = 0
let kept = 0

// Remove broken symlinks and dropped entries; preserve non-conflicting local/OS skills.
for (const name of ls(targetDir)) {
  const full = join(targetDir, name)
  const stat = lstatSync(full)
  const broken = stat.isSymbolicLink() && !existsSync(full)
  if (broken || isDropped(name)) {
    if (!dryRun) {
      if (stat.isSymbolicLink()) unlinkSync(full)
      else rmSync(full, { recursive: true, force: true })
    }
    removed++
  }
}

for (const [name, src] of desired) {
  const dest = join(targetDir, name)
  let stat = null
  try {
    stat = lstatSync(dest)
  } catch {}
  if (stat) {
    if (stat.isSymbolicLink() && existsSync(dest) && realpathSync(dest) === realpathSync(src)) {
      kept++
      continue
    }
    if (stat.isSymbolicLink()) {
      if (!dryRun) {
        unlinkSync(dest)
        symlinkSync(src, dest)
      }
      updated++
      continue
    }
    // Real directory with same name already exists; leave untouched.
    kept++
    continue
  }
  if (!dryRun) symlinkSync(src, dest)
  linked++
}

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
  `${dryRun ? "[dry-run] " : ""}antigravity skills synced (${targetDir}): ${desired.size} total (${linked} linked, ${updated} updated, ${kept} kept, ${removed} pruned, ${wired} harness dirs wired) | plugins: ${pluginSources.join(", ")}`,
)
