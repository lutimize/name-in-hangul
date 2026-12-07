// Headless QA for the static site: serves site/ locally, drives it in headless Chromium, writes screenshots.
// node tools/qa.mjs [outDir] [baseUrl]   (baseUrl skips the local server, e.g. the deployed app)
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const PW = process.env.PW_CORE || "D:/Contest/apps/agentra-2k26/node_modules/playwright-core";
const { chromium } = require(PW);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "site");
const out = path.resolve(process.argv[2] || path.join(root, ".impeccable", "review"));
fs.mkdirSync(out, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };

let server, base = process.argv[3];
if (!base) {
  server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const f = path.join(site, p === "/" ? "index.html" : p);
    if (!f.startsWith(site) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}/`;
}

const SHELL = process.env.PW_SHELL || path.join(process.env.LOCALAPPDATA || "", "ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe");
const browser = await chromium.launch({ headless: true, executablePath: fs.existsSync(SHELL) ? SHELL : undefined });
const report = { base, errors: [], checks: {} };
async function page(opts) {
  const ctx = await browser.newContext(opts);
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") report.errors.push(m.text()); });
  p.on("pageerror", (e) => report.errors.push(String(e)));
  return p;
}
const overflow = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// mobile, light
const m = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await m.goto(base, { waitUntil: "networkidle" });
await m.screenshot({ path: path.join(out, "mobile-empty.png") });
await m.fill("#name", "Priya Sharma");
await m.click("#go");
await m.waitForTimeout(1300);
await m.screenshot({ path: path.join(out, "mobile-typing.png") });
await m.waitForTimeout(3500);
await m.screenshot({ path: path.join(out, "mobile-first.png") });
await m.screenshot({ path: path.join(out, "mobile.png"), fullPage: true });
report.checks.hangul = await m.textContent("#hangul");
report.checks.sound = await m.textContent("#sound");
report.checks.blocks = await m.locator(".block").count();
report.checks.overflow390 = await overflow(m);
const png = await m.evaluate(() => document.querySelector("#card-canvas").toDataURL("image/png"));
fs.writeFileSync(path.join(out, "card-bold.png"), Buffer.from(png.split(",")[1], "base64"));
for (const st of ["brush", "classic"]) {
  await m.check(`input[name=style][value=${st}]`, { force: true });
  await m.waitForTimeout(700);
  const d = await m.evaluate(() => document.querySelector("#card-canvas").toDataURL("image/png"));
  fs.writeFileSync(path.join(out, `card-${st}.png`), Buffer.from(d.split(",")[1], "base64"));
}
// empty / junk input state
await m.fill("#name", "1234");
await m.waitForTimeout(600);
report.checks.junkHelp = await m.textContent("#card-help");
report.checks.junkSaveDisabled = await m.isDisabled("#save");

// 375 overflow with a long name
const s = await page({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true });
await s.goto(base + "?name=Venkata%20Lakshmi%20Narasimha%20Swamy", { waitUntil: "networkidle" });
await s.waitForTimeout(9000);
report.checks.overflow375 = await overflow(s);
await s.screenshot({ path: path.join(out, "mobile-375-long.png") });

// dark
const d = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", isMobile: true, hasTouch: true });
await d.goto(base + "?name=Aarav", { waitUntil: "networkidle" });
await d.waitForTimeout(3000);
await d.screenshot({ path: path.join(out, "mobile-dark.png"), fullPage: true });

// desktop
const w = await page({ viewport: { width: 1440, height: 900 } });
await w.goto(base + "?name=Ananya", { waitUntil: "networkidle" });
await w.waitForTimeout(3000);
await w.screenshot({ path: path.join(out, "desktop-first.png") });
await w.screenshot({ path: path.join(out, "desktop.png"), fullPage: true });
report.checks.overflow1440 = await overflow(w);

await browser.close();
server?.close();
fs.writeFileSync(path.join(out, "qa.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
