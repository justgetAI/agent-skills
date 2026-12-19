// Measure a live site: node measure.mjs BASE_URL OUT_DIR [/path ...]
// Run from a folder with Playwright installed. PW_CHROME=/path/to/chrome overrides the browser.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const [base, out, ...paths] = process.argv.slice(2);
if (!base || !out) { console.error("usage: node measure.mjs BASE_URL OUT_DIR [/path ...]"); process.exit(2); }
const { chromium } = createRequire(path.join(process.cwd(), "x.js"))("playwright");
const MAX_SCREENS = 12;
fs.mkdirSync(out, { recursive: true });

const readPage = () => {
  const type = {}, colours = {};
  const add = (value, role) => {
    if (!value || value === "transparent" || /, 0\)$/.test(value)) return;
    (colours[value] ??= {})[role] = (colours[value][role] ?? 0) + 1;
  };
  const num = (v, size) => (v === "normal" ? "normal" : +(parseFloat(v) / size).toFixed(3));
  for (const el of document.querySelectorAll("body, body *")) {
    const box = el.getBoundingClientRect(), c = getComputedStyle(el);
    if (!box.width || !box.height || c.visibility === "hidden") continue;
    add(c.backgroundColor, "background");
    if (parseFloat(c.borderTopWidth) || parseFloat(c.borderBottomWidth)) add(c.borderBottomColor, "border");
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").trim();
    if (!text) continue;
    add(c.color, "text");
    const size = parseFloat(c.fontSize);
    const key = JSON.stringify({
      font: c.fontFamily.split(",")[0].replace(/["']/g, ""), weight: c.fontWeight, px: +size.toFixed(1),
      lineHeight: num(c.lineHeight, size), letterSpacingEm: c.letterSpacing === "normal" ? 0 : num(c.letterSpacing, size),
      case: c.textTransform, style: c.fontStyle,
    });
    const samples = (type[key] ??= []), sample = text.replace(/\s+/g, " ").slice(0, 50);
    if (samples.length < 3 && !samples.includes(sample)) samples.push(sample);
  }
  const meta = {};
  for (const m of document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], meta[name="description"]'))
    meta[m.getAttribute("property") || m.name] = m.content;
  return {
    title: document.title, meta,
    fontsLoaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.weight} ${f.style}`),
    type: Object.entries(type).map(([k, samples]) => ({ ...JSON.parse(k), samples })).sort((a, b) => b.px - a.px),
    colours,
  };
};
const style = (el) => {
  const c = getComputedStyle(el), r = el.getBoundingClientRect();
  return { size: `${r.width.toFixed(1)}x${r.height.toFixed(1)}`, color: c.color, background: c.backgroundColor, border: c.border,
    radius: c.borderRadius, padding: c.padding, outline: c.outline, decoration: c.textDecorationLine, opacity: c.opacity, transition: c.transition };
};

const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
const result = {};
for (const [view, width, height, mobile] of [["desktop", 1440, 900, false], ["phone", 390, 844, true]]) {
  for (const p of paths.length ? paths : ["/"]) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const res = await page.goto(new URL(p, base).href, { waitUntil: "load" });
    if (!res?.ok()) throw new Error(`${p} returned ${res?.status()}`);
    await page.waitForTimeout(4000);
    const name = `${view}-${p.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}`;
    const controls = [];
    if (!mobile) {
      for (const el of (await page.$$("button, a, input, select, textarea")).slice(0, 40)) {
        if (!(await el.isVisible())) continue;
        const label = (await el.evaluate((e) => e.getAttribute("aria-label") || e.textContent || e.placeholder || "")).trim().slice(0, 40);
        await page.mouse.move(0, height - 1);
        const rest = await el.evaluate(style);
        const hover = await el.hover({ timeout: 1500 }).then(async () => { await page.waitForTimeout(500); return el.evaluate(style); }).catch(() => null);
        await page.mouse.move(0, height - 1);
        await page.keyboard.press("Tab"); // puts the page in keyboard mode so focus-visible styles apply
        await el.focus(); await page.waitForTimeout(300);
        const focus = await el.evaluate(style);
        await page.evaluate(() => document.activeElement?.blur());
        const changed = (s) => s && Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== rest[k]));
        controls.push({ label, rest, hoverChanges: changed(hover), focusChanges: changed(focus) });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
    }
    let last = -1, screens = 0;
    while (screens < MAX_SCREENS) {
      await page.screenshot({ path: path.join(out, `${name}-${screens++}.png`) });
      const y = await page.evaluate(() => { window.scrollBy(0, innerHeight * 0.9); return scrollY; });
      if (y === last) break;
      last = y;
      await page.waitForTimeout(1200);
      if (y === 0) break;
    }
    if (screens === 1) console.warn(`NOTE ${name}: did not scroll. If it has more content, capture it by hand.`);
    if (screens === MAX_SCREENS) console.warn(`NOTE ${name}: stopped at ${MAX_SCREENS} screens, there may be more.`);
    result[`${view} ${p}`] = { ...(await page.evaluate(readPage)), controls };
    console.log(`${name}: ${screens} screens, ${result[`${view} ${p}`].type.length} type styles, ${controls.length} controls`);
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, "measure.json"), JSON.stringify(result, null, 2));
console.log(`wrote ${path.join(out, "measure.json")}`);
