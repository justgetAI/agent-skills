#!/usr/bin/env node
// Reports what catalogue.json expects and this machine lacks, per Claude profile, Codex, Antigravity and Factory. Reads only.
import { execFileSync } from "node:child_process"
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const c = JSON.parse(readFileSync(new URL("../catalogue.json", import.meta.url), "utf8"))
const home = homedir()
const shared = join(home, ".agents/skills")
const core = c.skills.filter(s => s.scope === "core").flatMap(s => s.skills)
const isDropped = n => c.dropped.skills.includes(n) || c.dropped.skillPrefixes.some(p => n.startsWith(p))
const ls = d => (existsSync(d) ? readdirSync(d) : [])
// Unreadable or invalid files throw on purpose: a wrong "all present" is worse than a crash.
const json = f => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {})
const hasSkill = (d, n) => existsSync(join(d, n, "SKILL.md"))
const t3Mcp = json(join(home, ".t3/userdata/settings.json")).mcpServers ?? {}
const hasT3Mcp = m => t3Mcp[m.name]?.enabled !== false && t3Mcp[m.name]?.transport?.url === m.url
let problems = 0
const report = (where, label, items) => {
  if (!items.length) return
  problems += items.length
  console.log(`${where}: ${label} (${items.length}): ${items.join(", ")}`)
}

report("shared", "missing", core.filter(n => !hasSkill(shared, n)))
report("shared", "dropped but present", ls(shared).filter(isDropped))

const profiles = ls(home).filter(d => /^\.claude(-[a-z0-9]+)?$/.test(d) && existsSync(join(home, d, "settings.json")))
if (!profiles.length) report("claude", "missing", ["no profile found"])
for (const d of profiles) {
  const dir = join(home, d, "skills")
  report(d, "missing", core.filter(n => !hasSkill(dir, n)))
  report(d, "not the shared copy", core.filter(n => hasSkill(dir, n) && hasSkill(shared, n) && realpathSync(join(dir, n)) !== realpathSync(join(shared, n))))
  report(d, "broken links", ls(dir).filter(n => lstatSync(join(dir, n)).isSymbolicLink() && !existsSync(join(dir, n))))
  report(d, "dropped but present", ls(dir).filter(isDropped))
  const enabled = json(join(home, d, "settings.json")).enabledPlugins ?? {}
  const installed = json(join(home, d, "plugins/installed_plugins.json")).plugins ?? {}
  const on = p => enabled[p] && installed[p]?.some(i => existsSync(i.installPath))
  report(d, "plugins missing", c.plugins.filter(p => p.scope === "core" && p.claude && !on(p.claude.plugin)).map(p => p.claude.plugin))
  report(d, "dropped plugins on", c.dropped.plugins.filter(p => enabled[p]))
  const config = d === ".claude" ? join(home, ".claude.json") : join(home, d, ".claude.json")
  const servers = json(config).mcpServers ?? {}
  report(d, "connections missing", c.connections.filter(m => m.scope === "core" && m.harnesses.includes("claude") && servers[m.name]?.url !== m.url && !hasT3Mcp(m)).map(m => m.name))
}

// Ask Codex rather than parse its config, so CODEX_HOME, TOML spelling and disabled entries are handled.
const codex = (...args) => JSON.parse(execFileSync("codex", [...args, "--json"], { encoding: "utf8", maxBuffer: 1 << 26 }))
try {
  const codexPlugins = codex("plugin", "list").installed.filter(p => p.installed && p.enabled).map(p => p.pluginId)
  const codexServers = codex("mcp", "list").filter(m => m.enabled)
  report("codex", "plugins missing", c.plugins.filter(p => p.scope === "core" && p.codex && !codexPlugins.includes(p.codex.plugin)).map(p => p.codex.plugin))
  report("codex", "connections missing", c.connections.filter(m => m.scope === "core" && m.harnesses.includes("codex") && !codexServers.some(s => s.name === m.name && s.transport.url === m.url) && !hasT3Mcp(m)).map(m => m.name))
} catch (error) {
  if (error.code !== "ENOENT") throw error
  report("codex", "missing", ["codex executable not found"])
}

// Harnesses fed by a sync script: Antigravity (sync-antigravity-skills.mjs) and Factory (sync-factory-skills.mjs).
const compareSemver = (a, b) => {
  const pa = a.split(".").map(x => Number.parseInt(x, 10))
  const pb = b.split(".").map(x => Number.parseInt(x, 10))
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff !== 0) return diff
  }
  return a.localeCompare(b)
}
for (const [where, root, dir] of [
  ["antigravity", ".gemini", ".gemini/config/skills"],
  ["factory", ".factory", ".factory/skills"],
]) {
  if (!existsSync(join(home, root))) continue
  const skillsDir = join(home, dir)
  report(where, "missing", core.filter(n => !hasSkill(skillsDir, n)))
  report(where, "not the shared copy", core.filter(n => hasSkill(skillsDir, n) && hasSkill(shared, n) && realpathSync(join(skillsDir, n)) !== realpathSync(join(shared, n))))
  report(where, "broken links", ls(skillsDir).filter(n => lstatSync(join(skillsDir, n)).isSymbolicLink() && !existsSync(join(skillsDir, n))))
  report(where, "dropped but present", ls(skillsDir).filter(isDropped))
  const missingPluginSkills = []
  for (const p of c.plugins) {
    if (p.scope !== "core" || !p.codex) continue
    const [pluginName, marketplace] = p.codex.plugin.split("@")
    const base = join(home, ".codex/plugins/cache", marketplace, pluginName)
    const versions = ls(base).filter(v => existsSync(join(base, v, "skills"))).sort(compareSemver)
    const pluginDir = versions.length ? join(base, versions.at(-1), "skills") : null
    if (!pluginDir) continue
    for (const n of ls(pluginDir)) {
      if (!isDropped(n) && hasSkill(pluginDir, n) && !hasSkill(skillsDir, n)) missingPluginSkills.push(`${p.name}/${n}`)
    }
  }
  report(where, "plugin skills missing", missingPluginSkills)
}

console.log(problems ? `${problems} problems` : "ok")
process.exit(problems ? 1 : 0)
