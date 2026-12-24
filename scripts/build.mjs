// Builds assets/*.webp and README.md.
//   node scripts/build.mjs [preview-folder]
//   node scripts/build.mjs --chart   only the contribution chart (what the weekly workflow runs)
// Needs Google Chrome, and the gh CLI logged in.
import { createServer } from "node:http";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { page } from "./art.mjs";

const USER = "vishalgalande";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const here = dirname(fileURLToPath(import.meta.url)), root = dirname(here), assets = join(root, "assets");
const chartOnly = process.argv[2] === "--chart", preview = chartOnly ? "" : process.argv[2];
mkdirSync(assets, { recursive: true });

const query = `query{user(login:"${USER}"){contributionsCollection{contributionCalendar{totalContributions weeks{firstDay contributionDays{contributionCount}}}}}}`;
const cal = JSON.parse(execFileSync("gh", ["api", "graphql", "-f", `query=${query}`], { encoding: "utf8" }))
  .data.user.contributionsCollection.contributionCalendar;
const data = { total: cal.totalContributions, weeks: cal.weeks.map(w => [w.firstDay, w.contributionDays.reduce((n, d) => n + d.contributionCount, 0)]) };

const plate = (svg, n) => svg.replace(/~(\d+),(\d+),(\d+),(\d)~/g, (_, ...v) => {
  const cov = Math.round(v[n] * 2.55);
  return `rgb(${cov},${v[3] === "1" ? 255 : 0},${v[3] === "2" ? 255 : 0})`; // green: tone, blue: small type
});
const jobs = [false, true].map(m => {
  const p = page(m, data), sfx = m ? "-mobile" : "";
  return { w: p.w * 2, h: p.h * 2, full: m ? "full-mobile" : "full-desktop",
    tiles: p.tiles.filter(([k]) => !chartOnly || k === "contributions").map(([k, ...r]) => [k + sfx, ...r.map(v => v * 2)]),
    plates: { w: plate(p.svg, 0), r: plate(p.svg, 1), g: plate(p.svg, 2) } };
});

const alts = {
  hero: [null, "Vishal Galande. I build apps with Team Strawhats.", 100],
  contributions: [`https://github.com/${USER}`, `${data.total} contributions in a year, one match per week`, 100],
  proximity: ["https://proximity.strawhats.co.in/", "Proximity. Say it to your campus. Not with your name.", 100],
  safehop: ["https://github.com/SarmaHighOnCode/acm_elicit2026", "SafeHop. No signal? The SOS still gets out.", 100],
  tools: [null, "Python, TypeScript, JavaScript, Kotlin, Java, C, React, Next.js, FastAPI, Supabase", 100],
  opensource: ["https://github.com/microsoft/msticpy/pull/982", "Open source: msticpy. Bug fix, merged by Microsoft.", 100],
  linkedin: ["https://linkedin.com/in/vishalgalande", "LinkedIn", 50],
  email: ["mailto:vishal.galande@strawhats.co.in", "Email: vishal.galande@strawhats.co.in", 50],
};
const raw = `https://raw.githubusercontent.com/${USER}/${USER}/main/assets/`;
const readme = join(root, "README.md");
if (chartOnly) writeFileSync(readme, readFileSync(readme, "utf8").replace(/\d+ contributions in a year/, `${data.total} contributions in a year`));
else writeFileSync(readme, "<div>" + Object.entries(alts).map(([k, [url, alt, width]]) => {
  const pic = `<picture><source media="(max-width: 600px)" srcset="${raw}${k}-mobile.webp"><img src="assets/${k}.webp" width="${width}%" align="top" alt="${alt}"></picture>`;
  return url ? `<a href="${url}">${pic}</a>` : pic;
}).join("") + "</div>\n");

let chrome;
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x"), chunks = [];
  if (url.pathname === "/") return res.setHeader("content-type", "text/html").end(readFileSync(join(here, "press.html")));
  if (url.pathname === "/jobs") return res.end(JSON.stringify(jobs));
  if (req.method !== "POST") return res.writeHead(404).end();
  req.on("data", c => chunks.push(c)).on("end", () => {
    const body = Buffer.concat(chunks);
    res.end();
    if (url.pathname === "/done") {
      console.log(String(body)); chrome.kill(); server.close(); process.exit(String(body) === "ok" ? 0 : 1);
    }
    const name = url.searchParams.get("name").replace(/[^\w-]/g, "");
    const dest = name.startsWith("full") ? preview && join(preview, name + ".png") : join(assets, name + ".webp");
    if (dest) { writeFileSync(dest, body); console.log(name, Math.round(body.length / 1024) + " KB"); }
  });
}).listen(0, "127.0.0.1", () => {
  chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--user-data-dir=" + mkdtempSync(join(tmpdir(), "press-")),
    `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
  chrome.on("error", e => { console.error(String(e)); process.exit(1); });
});
setTimeout(() => { console.error("timed out"); chrome?.kill(); process.exit(1); }, 240000).unref();
