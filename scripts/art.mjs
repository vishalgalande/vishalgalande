// The artwork, drawn in ink coverage rather than colour. Every fill is a token
// "~w,r,g,t~": percent of white, red and green ink, and whether it is a tone
// (tones get halftone dots, solids do not). build.mjs turns it into plates.

import { readFileSync } from "node:fs";

const c = (w, r, g) => `~${w},${r},${g},${[w, r, g].some(v => v > 0 && v < 100) ? 1 : 0}~`;
const tone = (w, r, g) => `~${w},${r},${g},1~`;
const P = c(0, 0, 0), W = c(100, 0, 0), R = c(0, 100, 0), G = c(0, 0, 100);
const HEAD = "'Bernard MT Condensed'", BODY = "'Franklin Gothic Demi','Franklin Gothic','Franklin Gothic Medium',sans-serif";

const f1 = n => (+n).toFixed(1);
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (x, y, s, size, fill, font = BODY, extra = "") =>
  (size < 90 ? fill = fill.replace(/,0~$/, ",2~") : 0, `<text x="${f1(x)}" y="${f1(y)}" font-family="${font}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`);
// The chart is redrawn on GitHub's machines, which lack these fonts, so its letters are stored outlines.
const lettering = JSON.parse(readFileSync(new URL("lettering.json", import.meta.url), "utf8"));
const setText = (x, y, s, size, fill, font = "body", gap = 0, end = false) => {
  const k = size / 100, glyphs = [...s].map(ch => lettering[font][ch]);
  if (end) x -= glyphs.reduce((n, [adv]) => n + adv * k + gap, 0);
  return `<g fill="${fill.replace(/,0~$/, ",2~")}">` + glyphs.map(([adv, d]) => {
    const g = `<path transform="translate(${x.toFixed(2)} ${f1(y)}) scale(${k})" d="${d}"/>`;
    x += adv * k + gap;
    return g;
  }).join("") + "</g>";
};
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, w, extra = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const pg = (pts, fill, extra = "") => `<polygon points="${pts.map(p => p.map(f1).join(",")).join(" ")}" fill="${fill}" ${extra}/>`;
const at = (x, y, s, body, rot = 0) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${s})">${body}</g>`;
const ink = (w = 3.5) => `stroke="${G}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

let uid = 0;
const grad = (stops, x1 = 0, y1 = 0, x2 = 1, y2 = 0) => {
  const id = "g" + ++uid;
  return [`url(#${id})`, `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">` +
    stops.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join("") + `</linearGradient>`];
};
const clip = (shape, body) => {
  const id = "c" + ++uid;
  return `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`;
};

function rays(cx, cy, n, r0, r1, fill, turn = 0) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + turn, b = a + Math.PI / n;
    s += pg([[cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)],
      [cx + r1 * Math.cos(b), cy + r1 * Math.sin(b)], [cx + r0 * Math.cos(b), cy + r0 * Math.sin(b)]], fill);
  }
  return s;
}

const layers = (outer, mid, core) => path(outer, R, ink(4)) + path(mid, P) + path(core, W);
// tall, two tongues, shaded: the hero
const flameTall = () => {
  const o = "M0 4C-30 4-42-18-36-42C-32-58-20-64-18-84C-6-76 1-66 3-56C9-68 8-88-2-112C26-94 46-58 40-29C36-8 22 4 0 4Z";
  return path(o, R) + clip(path(o, "#000"), path("M12 6C34-14 30-60-2-114L70-110V20Z", tone(0, 100, 42))) + path(o, "none", ink(4)) +
    path("M1 0C-19 0-27-14-23-30C-20-42-10-46-9-60C2-54 7-46 9-38C13-44 14-50 13-58C25-44 28-28 24-14C21-5 13 0 1 0Z", P) +
    path("M1-2C-9-2-13-10-10-18C-8-25-2-28-1-37C8-29 14-18 12-10C10-4 7-2 1-2Z", W);
};
// one calm teardrop: the chart, the smaller phones
const flameDrop = () => layers("M0 4C-24 4-33-14-28-34C-22-56-2-68 4-98C15-72 34-56 32-28C30-8 18 4 0 4Z",
  "M0 0C-15 0-20-12-17-24C-13-38-1-46 3-60C10-46 21-36 19-18C17-6 10 0 0 0Z", "M0-2C-8-2-10-9-8-15C-6-22 0-26 2-33C8-25 11-18 9-9C7-4 5-2 0-2Z");
// blown back to the left: a match in motion
const flameWind = () => layers("M4 8C-22 10-40-2-52-14C-66-28-88-26-112-18C-100-34-84-42-68-44C-84-56-106-56-124-50C-104-74-68-78-40-64C-44-76-54-84-66-90C-34-92-4-72 14-44C30-20 28 6 4 8Z",
  "M4 3C-16 4-28-6-36-18C-46-32-62-34-74-34C-58-46-38-46-22-34C-24-42-28-48-34-54C-16-52 0-40 10-24C18-10 16 2 4 3Z",
  "M3-1C-9 0-17-7-22-15C-10-20 4-16 9-8C11-4 8-1 3-1Z");
// two flames that have joined
const flamePair = () => layers("M0 6C-40 6-54-18-44-44C-38-60-26-68-28-92C-12-84-4-70-1-56C2-74 14-86 14-112C36-92 58-54 46-24C38-2 22 6 0 6Z",
  "M0 1C-26 1-34-14-28-31C-24-43-17-48-17-60C-7-54-2-44 0-34C3-46 11-54 12-68C26-52 36-32 29-15C24-4 14 1 0 1Z",
  "M0-2C-12-2-17-9-14-18C-11-25-7-27-6-33C-1-29 1-24 2-19C5-24 7-28 8-34C15-26 18-17 14-9C11-4 7-2 0-2Z");

// Upright match, head centred on 0,0, stick going down. fl = flame scale.
function match(len, w = 12, fl = 0, burnt = false, fire = flameDrop) {
  const h = w * .95, k = burnt ? .72 : 1;
  return `<rect x="${-w / 2}" y="0" width="${w}" height="${len}" fill="${W}" ${ink(w * .2)}/>` +
    (w > 11 ? `<rect x="${w * .06}" y="${h}" width="${w * .38}" height="${Math.max(0, len - h)}" fill="${tone(100, 0, 48)}"/>`
      : `<rect x="${w * .2}" y="0" width="${w * .3}" height="${len}" fill="${G}"/>`) +
    (burnt ? path(`M${-w / 2} 0H${w / 2}V${Math.min(len, w * 1.5)}L${w * .15} ${w * 1.1}L${-w * .12} ${w * 1.7}L${-w / 2} ${w * 1.15}Z`, G) : "") +
    (fl ? at(0, h * .55, fl, fire()) : "") +
    `<ellipse rx="${w * .72 * k}" ry="${h * k}" fill="${burnt ? G : R}" ${ink(w * .22 * k)}/>` +
    (burnt ? "" : line(`M${-w * .32} ${-h * .1}q0-${h * .4} ${w * .28}-${h * .5}`, W, w * .17));
}
const spark = (x, y, r, fill) => pg([...Array(8)].map((_, i) => {
  const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .32 : r;
  return [x + q * Math.cos(a), y + q * Math.sin(a)];
}), fill);
const badge = (x, y, r, ground) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}"/>` +
  line(`M${x - r * .36} ${y + r * .36}L${x + r * .34} ${y - r * .34}M${x - r * .28} ${y - r * .38}H${x + r * .38}V${y + r * .28}`, ground, r * .24);

function strawHat() {
  const [crown, d1] = grad([[0, tone(100, 0, 0)], [.5, tone(100, 0, 6)], [1, tone(100, 0, 62)]]);
  const [brim, d2] = grad([[0, tone(100, 0, 0)], [.45, tone(100, 0, 8)], [1, tone(100, 0, 55)]], 0, 0, 1, .4);
  let s = d1 + d2 + `<ellipse cx="0" cy="6" rx="112" ry="33" fill="${brim}" ${ink(5)}/>`;
  for (const [rx, ry] of [[98, 27], [84, 21.5]]) s += `<ellipse cx="0" cy="4" rx="${rx}" ry="${ry}" fill="none" stroke="${G}" stroke-width="1.8" stroke-dasharray="9 5"/>`;
  // frayed straw on the brim edge
  for (let i = 0; i < 9; i++) {
    const a = .35 + i * .3;
    s += line(`M${f1(112 * Math.cos(a))} ${f1(6 + 33 * Math.sin(a))}l${f1(9 * Math.cos(a))} ${f1(7 * Math.sin(a) + 2)}`, G, 2.6);
  }
  const dome = "M-60 0C-60-50-42-76 0-77C42-76 60-50 60 0C40 14-40 14-60 0Z";
  let weave = "";
  for (let y = -68; y < -22; y += 11) weave += line(`M-62 ${y + 8}Q0 ${y + 24} 62 ${y + 8}`, G, 1.8, `stroke-dasharray="11 5" stroke-dashoffset="${y % 3 * 5}"`);
  s += path(dome, crown) + clip(path(dome, "#000"), weave +
    path("M-70-26Q0 0 70-26V8Q0 34-70 8Z", R) + path("M18-13Q50-16 70-26V8Q50 18 18 21Z", tone(0, 100, 55)) +
    line("M-70-26Q0 0 70-26M-70 6Q0 32 70 6", G, 3.5));
  return `<ellipse cx="0" cy="6" rx="112" ry="33" fill="${W}" stroke="${W}" stroke-width="15"/>` + path(dome, W, `stroke="${W}" stroke-width="15"`) + s + path(dome, "none", ink(5));
}

// ------------------------------------------------------------------ hero box

function matchbox(ox, oy, k) {
  const U = [.93 * k, -.25 * k], V = [.42 * k, .55 * k], Z = [0, k];
  const L = 330, D = 100, B = 214, H = 72;
  const pt = (u, v, z) => [ox + u * U[0] + v * V[0] + z * Z[0], oy + u * U[1] + v * V[1] + z * Z[1]];
  const face = (a, b, o, body) => `<g transform="matrix(${a[0]} ${a[1]} ${b[0]} ${b[1]} ${o[0]} ${o[1]})">${body}</g>`;
  const o3 = ink(3.6 / k * k);
  let s = "";
  const [sh, d0] = grad([[0, tone(0, 0, 30)], [.5, tone(0, 0, 72)], [1, tone(0, 0, 72)]]);
  const sx = k < .8 ? -14 : -44, sy = k < .8 ? 26 : 32, off = p => [p[0] + sx, p[1] + sy];
  const e1 = pt(-D, 0, H), e2 = pt(-D, B, H), e3 = pt(L, B, H);
  s += d0 + pg([e1, off(e1), off(e2), off(e3), e3, e2], sh);
  // sleeve's cut end: card edge around a dark opening; the tray slides out of it
  const I = 9, T = 11, lo = I, hi = B - I;
  s += face(V, Z, pt(0, 0, 0), `<rect width="${B}" height="${H}" fill="${W}" ${o3}/><rect x="6" y="6" width="${B - 12}" height="${H - 12}" fill="${G}"/>`);
  const inside = `<rect x="${-D + 10}" y="${lo + 10}" width="${D}" height="${hi - lo - 20}"/>`;
  const stick = (x, y, dark) => `<g transform="rotate(${dark ? 0 : [1.5, -1, .8, -1.6, 1, -.6, 1.4][Math.round(y / 27) % 7]} ${x + 90} ${y})"><rect x="${x}" y="${y - 7.5}" width="150" height="15" fill="${dark ? tone(100, 0, 60) : W}" ${ink(2.2)}/>` +
    (dark ? "" : `<rect x="${x + 12}" y="${y + 2}" width="140" height="5.500" fill="${tone(100, 0, 52)}"/>`) +
    `<ellipse cx="${x}" cy="${y}" rx="16" ry="10.500" fill="${R}" ${ink(2.6)}/>${dark ? "" : line(`M${x - 8} ${y - 4}h9`, W, 2.8)}</g>`;
  let sticks = `<rect x="${-D + 10}" y="${lo + 10}" width="${D}" height="19" fill="${tone(100, 0, 58)}"/>`;
  for (let i = 0; i < 7; i++) sticks += stick(-D + 32, 52 + i * 25, true);
  for (let i = 0; i < 7; i++) sticks += stick(-D + 45 + [0, 7, 2, 9, 1, 6, 3][i], 41 + i * 25.5, false);
  sticks += `<rect x="-17" y="0" width="20" height="${B}" fill="${tone(0, 0, 78)}"/>`; // the sleeve's shadow
  s += face(U, V, pt(0, 0, T), `<rect x="${-D}" y="${lo}" width="${D}" height="${hi - lo}" fill="${W}" ${o3}/>` +
    `<g fill="${G}">${inside}</g>` + clip(inside, sticks));
  const [end, d1] = grad([[0, tone(100, 0, 58)], [1, tone(100, 0, 22)]]);
  s += d1 + face(V, Z, pt(-D, lo, T), `<rect width="${hi - lo}" height="${H - T - 2}" fill="${end}" ${o3}/>`);
  s += face(U, Z, pt(-D, hi, T), `<rect width="${D}" height="${H - T - 2}" fill="${W}" ${o3}/><rect y="36" width="${D}" height="${H - T - 40}" fill="${tone(100, 0, 26)}"/><rect x="${D - 14}" y="2" width="14" height="${H - T - 6}" fill="${tone(100, 0, 74)}"/>`);
  let grit = "";
  for (let y = 0; y < 5; y++) for (let x = 0; x < 36; x++)
    grit += `<circle cx="${19 + x * 8.4 + (y % 2) * 4.2}" cy="${17 + y * 9.4}" r="2.3" fill="${P}"/>`;
  s += face(U, Z, pt(0, B, 0), `<rect width="${L}" height="${H}" fill="${R}" ${o3}/><rect x="10" y="9" width="${L - 20}" height="${H - 18}" fill="${G}"/>${grit}`);
  const [lab, d2] = grad([[0, tone(0, 100, 0)], [.62, tone(0, 100, 0)], [1, tone(0, 100, 42)]], 0, 0, 1, .7);
  const hx = L / 2, hy = 96;
  s += d2 + face(U, V, pt(0, 0, 0),
    `<rect width="${L}" height="${B}" fill="${W}" ${o3}/><rect x="9" y="9" width="${L - 18}" height="${B - 18}" fill="${lab}" ${ink(2.5)}/>` +
    clip(`<rect x="15" y="15" width="${L - 30}" height="${B - 30}"/>`, rays(hx, hy + 6, 22, 40, 260, P, .07)) +
    `<rect x="15" y="15" width="${L - 30}" height="${B - 30}" fill="none" stroke="${W}" stroke-width="3"/>` +
    `<circle cx="${hx}" cy="${hy}" r="80" fill="${R}" ${ink(4)}/>` +
    at(hx, hy + 14, .92, strawHat()) +
    path(`M24 ${B - 58}H${L - 24}L${L - 34} ${B - 38}L${L - 24} ${B - 18}H24L34 ${B - 38}Z`, W, ink(3)) +
    text(hx, B - 26, "TEAM STRAWHATS", 33, G, HEAD, `text-anchor="middle" textLength="236" lengthAdjust="spacingAndGlyphs"`));
  return s;
}

function bigName(x, y, s, size) {
  const t = (dx, dy, fill, extra = "") => text(x + dx, y + dy, s, size, fill, HEAD, `letter-spacing="1" ${extra}`);
  let out = "";
  for (let i = 9; i > 0; i--) out += t(i * .95, i * .95, G);
  out += t(0, 0, W, `stroke="${W}" stroke-width="5" stroke-linejoin="round"`);
  return out + t(0, 0, R);
}

function hero(m) {
  const w = m ? 400 : 840, h = m ? 560 : 516;
  const fx = m ? 330 : 752, fy = m ? 296 : 128;
  // rays thin out as they fall, so they never end on an edge
  const id = "g" + ++uid, end = h + 250;
  let s = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${h * .7}" x2="0" y2="${end}"><stop stop-color="${tone(56, 0, 0)}"/><stop offset="1" stop-color="${tone(0, 0, 0)}"/></linearGradient>`;
  s += clip(`<rect width="${w}" height="${end}"/>`, rays(fx, fy - 30, 30, 0, 1100, `url(#${id})`, .05));
  s += m ? matchbox(90, 400, .72) : matchbox(440, 292, .945);
  const [px, py] = m ? [283, 377] : [695, 263], [hx, hy] = m ? [326, 304] : [746, 146];
  const len = Math.hypot(px - hx, py - hy), rot = Math.atan2(hx - px, py - hy) * 180 / Math.PI, z = m ? .8 : 1;
  s += at(px, py, z, pg([[-30, 2], [-19, -7], [-15, -15], [-3, -10], [8, -16], [13, -7], [29, -5], [20, 3], [24, 11], [7, 9], [-3, 16], [-10, 8], [-24, 11]], W, ink(3)) +
    `<ellipse cx="0" cy="0" rx="15" ry="6.500" fill="${G}"/>`);
  s += at(hx, hy, 1, match(len + 1, m ? 14 : 17, m ? .74 : 1.12, false, flameTall), rot);
  for (const [a, b, r] of m ? [[-38, -44, 6], [36, -66, 5]] : [[-62, -58, 9], [-50, -96, 5], [56, -84, 7], [60, -30, 5]]) s += spark(hx + a, hy + b, r, R);
  // quiet patch in the rays, so the small type sits on plain paper
  const q = "g" + ++uid, clear = tone(0, 0, 0);
  s += `<radialGradient id="${q}"><stop offset=".55" stop-color="${clear}"/><stop offset="1" stop-color="${clear}" stop-opacity="0"/></radialGradient><ellipse cx="${m ? 126 : 160}" cy="${m ? 256 : 298}" rx="${m ? 165 : 210}" ry="${m ? 52 : 62}" fill="url(#${q})"/>`;
  if (m) {
    s += bigName(24, 106, "Vishal", 104) + bigName(24, 200, "Galande", 104);
    s += text(26, 242, "I build apps with", 21, G) + text(26, 268, "Team Strawhats.", 21, G);
  } else {
    s += bigName(36, 130, "Vishal", 117) + bigName(36, 236, "Galande", 117);
    s += text(40, 290, "I build apps with", 23, G) + text(40, 318, "Team Strawhats.", 23, G);
  }
  return [h, s];
}

// ------------------------------------------------------------- contributions

function comb(m, { weeks, total }) {
  const w = m ? 400 : 840, h = m ? 398 : 384;
  const x0 = m ? 20 : 36, x1 = w - x0, base = 258, wall = m ? 110 : 88;
  // phones get one match per two weeks so each stays readable
  const bars = m ? weeks.filter((_, i) => i % 2 === 0).map(([d, n], i) => [d, n + (weeks[i * 2 + 1]?.[1] ?? 0)]) : weeks;
  const pad = m ? 14 : 20, step = (x1 - x0 - pad * 2) / bars.length, sw = m ? 7.4 : 8;
  const peak = Math.max(...bars.map(k => k[1]));
  const picked = [];
  // light the three biggest, kept apart so the flames do not overlap
  for (const i of bars.map((_, i) => i).sort((a, b) => bars[b][1] - bars[a][1]))
    if (picked.length < 3 && picked.every(j => Math.abs(i - j) > 2)) picked.push(i);
  // open tray: back rim and dark inside, matches, then the near wall
  let s = pg([[x0 - 12, base + 12], [x0, base + 2], [x0, base + wall], [x1 - 6, base + wall], [x1 - 18, base + wall + 12], [x0 - 12, base + wall + 12]], tone(0, 0, 62));
  s += pg([[x0, base], [x0 + 12, base - 24], [x1 - 12, base - 24], [x1, base]], W, ink(3.5));
  s += pg([[x0 + 12, base], [x0 + 20, base - 17], [x1 - 20, base - 17], [x1 - 12, base]], G);
  let months = "", lits = "", last = -99;
  const seen = new Set();
  bars.forEach(([d, n], i) => {
    const x = x0 + pad + (i + .5) * step, len = (n ? 46 : 38) + 130 * Math.sqrt(n / peak), lit = picked.includes(i);
    const one = n ? at(x, base - len, 1, match(len + 4, sw, lit ? .46 : 0))
      : at(x + (i % 2 ? .5 : -.5), base - 36, 1, `<rect x="-2.500" y="4" width="5" height="34" fill="${W}" ${ink(1.4)}/>` + path("M-3 17V5C-3-1 0-5 6-6C3-3 3 0 3 4V13L0 18Z", G));
    if (lit) lits += one; else s += one;
    const mo = d.slice(0, 7);
    if (!seen.has(mo)) {
      seen.add(mo);
      const k = +d.slice(5, 7) - 1;
      if (i > 0 && x - last > 34 && x < x1 - 40 && (!m || k % 3 === 0)) {
        months += setText(x - 6, base + 32, "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[k], 17, W);
        last = x;
      }
    }
  });
  s += lits;
  s += `<rect x="${x0}" y="${base}" width="${x1 - x0}" height="${wall}" fill="${R}" ${ink(4)}/>`;
  s += `<rect x="${x0}" y="${base}" width="${x1 - x0}" height="8" fill="${W}" ${ink(2.5)}/>`;
  s += `<rect x="${x0 + 8}" y="${base + 14}" width="${x1 - x0 - 16}" height="25" fill="${G}"/>` + months;
  s += setText(x0 + 16, base + 74, `${total} contributions in a year`, m ? 29 : 34, W, "head", .5);
  s += m ? setText(x0 + 17, base + 97, "One match per two weeks", 19, W) : setText(x1 - 16, base + 72, "One match per week", 19, W, "body", 0, true);
  return [h, s];
}

// ------------------------------------------------------------------ projects

function frame(w, h, ground, body, over) {
  const x = 18, y = 14, W2 = w - 36, H2 = h - 28;
  const rule = `<rect x="${x + 18}" y="${y + 18}" width="${W2 - 36}" height="${H2 - 36}"/>`;
  return `<rect x="${x - 7}" y="${y + 9}" width="${W2}" height="${H2}" fill="${tone(0, 0, 62)}"/>` +
    `<rect x="${x}" y="${y}" width="${W2}" height="${H2}" fill="${W}" ${ink(3.5)}/>` +
    `<rect x="${x + 10}" y="${y + 10}" width="${W2 - 20}" height="${H2 - 20}" fill="${ground}"/>` + clip(rule, body) +
    `<g fill="none" stroke="${P}" stroke-width="3">${rule}</g>` + over;
}

function pinArt() {
  let s = "";
  for (const r of [128, 162, 196, 230, 264]) s += `<circle cx="0" cy="-56" r="${r}" fill="none" stroke="${tone(0, 100, 44)}" stroke-width="15"/>`;
  // campus on the horizon: portico, tree, clock tower
  let b = path("M-196 66V24H-190L-142-4L-94 24H-88V66Z", G) + path("M-170 19L-142 3L-114 19Z", P);
  for (const x of [-182, -165, -147, -129, -111]) b += `<rect x="${x}" y="30" width="9" height="30" fill="${P}"/>`;
  b += path("M112 66V42H146V-14L164-38L182-14V42H214V66Z", G) + `<circle cx="164" cy="-2" r="11" fill="${P}"/>` + line("M164-8v6l5 3", G, 2.6);
  for (const [x, y] of [[160, 22], [160, 42], [120, 47], [132, 47], [190, 47], [202, 47]]) b += `<rect x="${x}" y="${y}" width="8" height="13" fill="${P}"/>`;
  s += at(0, -18, 1, b) + `<rect x="-260" y="46" width="520" height="160" fill="${G}"/>`;
  for (const r of [56, 102, 150]) s += `<ellipse cx="0" cy="100" rx="${r}" ry="${f1(r * .19)}" fill="none" stroke="${P}" stroke-width="3.5"/>`;
  s += `<ellipse cx="0" cy="101" rx="30" ry="8" fill="${R}"/>`;
  // neighbours, talking
  const small = (x, y, flip) => at(x, y, 1.12, path("M0 0C-3-8-15-14-15-27A15 15 0 0 1 15-27C15-14 3-8 0 0Z", W) + path("M-15-33Q0-29 15-33V-24Q8-18 0-23Q-8-18-15-24Z", G) +
    line("M-8-27h3.500M5-27h3.500", P, 3.4) +
    `<g transform="scale(${flip} 1)">${path("M30-58H60Q66-58 66-52V-38Q66-32 60-32H44L32-24V-32H30Q24-32 24-38V-52Q24-58 30-58Z", W)}${line("M33-49h25M33-41h15", G, 3.6)}</g>`);
  s += small(-90, 122, -1) + small(90, 124, 1);
  // the masked pin, big enough to lean out of the frame
  let o = path("M74-60C94-84 104-78 124-104C124-78 110-54 78-44Z", G) + path("M76-52C94-52 104-44 118-50C112-32 90-24 72-38Z", G);
  const pin = "M0 100C-16 62-84 26-84-44A84 84 0 0 1 84-44C84 26 16 62 0 100Z";
  const [g, d] = grad([[0, tone(100, 0, 66)], [.5, tone(100, 0, 6)], [1, tone(100, 0, 0)]], 0, .35, 1, 0);
  o += d + path(pin, W, ink(5)) + path(pin, g, ink(5)) + line("M66-64C62-92 42-110 18-116", W, 6);
  o += path("M0-60C18-72 60-76 83-62V-32C76-8 60-4 34-4C16-4 10-20 0-22C-10-20-16-4-34-4C-60-4-76-8-83-32V-62C-60-76-18-72 0-60Z", G, ink(3));
  // sideways glance under heavy lids
  const eyes = "M12-45L66-51C62-24 24-16 12-45ZM-66-51L-12-45C-24-16-62-24-66-51Z";
  o += path(eyes, P) + clip(path(eyes, "#000"), `<circle cx="48" cy="-40" r="8" fill="${G}"/><circle cx="-29" cy="-39" r="8" fill="${G}"/>`) +
    `<circle cx="51" cy="-42" r="2.400" fill="${W}"/><circle cx="-26" cy="-41" r="2.400" fill="${W}"/>`;
  return [s, at(0, 100, 1.17, `<g transform="translate(0 -100)">${o}</g>`)];
}

// A phone that is a match: struck head on top, burning. It stands on 0,0.
const TILT = 0;
function phone(sos = false, fire = flameDrop) {
  const [g, d] = grad([[0, tone(100, 0, 60)], [.45, tone(100, 0, 10)], [1, tone(100, 0, 0)]]);
  return d +
    `<g transform="rotate(${TILT}) translate(0 -156)">` + at(0, -8, sos ? 1 : 1.08, fire()) +
    path("M-23-2C-26-26-13-36 0-36C13-36 26-26 23-2Z", R, ink(4.500)) + line("M-12-18q2-9 10-10", W, 4) +
    path("M-38-6L-58 5V146Q-58 152-50 155L-38 158Z", tone(100, 0, 78), ink(4)) +
    `<rect x="-46" y="-6" width="92" height="162" rx="12" fill="${W}" ${ink(4.500)}/><rect x="-46" y="-6" width="92" height="162" rx="12" fill="${g}" ${ink(4.500)}/>` +
    `<rect x="-36" y="14" width="72" height="118" rx="3" fill="${R}" ${ink(3)}/>` +
    (sos ? text(0, 91, "SOS", 51, W, HEAD, `text-anchor="middle"`) : line("M0 48v36M0 101v1", W, 11)) + line("M-9 144h18", G, 4.500) + line("M-10 4h20", G, 3.500) + "</g>";
}
const phoneShadow = (x, y, k) => at(x, y, k, path("M-56-3L46 1L-34 27L-168 22Z", tone(0, 100, 85)));
// a point in a phone's own upright space, on the panel
const onPhone = ([x, y, k], px, py) => {
  const a = TILT * Math.PI / 180;
  return [x + k * (px * Math.cos(a) - py * Math.sin(a)), y + k * (px * Math.sin(a) + py * Math.cos(a))];
};

// Slim phone mast, snapped, with its panel antennas on the fallen part
function mast() {
  // a lattice section: legs from half-width a (y 0) to b (y -h)
  const lattice = (a, b, h, n) => {
    let k = "";
    for (let i = 0; i < n; i++) {
      const y = -h * i / n, y2 = -h * (i + 1) / n, p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n;
      k += `M${f1(-p)} ${f1(y)}L${f1(q)} ${f1(y2)}M${f1(p)} ${f1(y)}L${f1(-q)} ${f1(y2)}M${f1(-q)} ${f1(y2)}H${f1(q)}`;
    }
    return line(k, W, 3.2);
  };
  let s = path("M-30 0H30V10H-30Z", W) + lattice(20, 13, 66, 3) + line("M-20 0L-12.500-72", W, 6.500) + line("M20 0L12.500-68", W, 6.500);
  s += path("M-16-70L-15-84L-11-77L-8-86L-8-68Z", W);
  // top section, folded over but still hanging on the right leg
  s += at(15, -72, 1, lattice(11, 5, 40, 2) + line("M-11 0L-5-40L0-58L5-40L11 0", W, 6) +
    `<ellipse cx="-14" cy="-30" rx="6" ry="10" fill="${W}" ${ink(2)}/><ellipse cx="13" cy="-26" rx="6" ry="10" fill="${W}" ${ink(2)}/>`, 58);
  return s + line("M-15-94l-4-9M-3-95l1-10", P, 4);
}

function hopArt() {
  let s = "";
  for (const [x, y, r] of [[-20, -128, 6], [30, -112, 8], [-172, -112, 7], [172, -72, 6], [70, -134, 5], [-182, -30, 6]]) s += spark(x, y, r, P);
  // moon with a shaded edge
  s += `<circle cx="138" cy="-104" r="23" fill="${W}"/>` + path("M138-127A23 23 0 0 0 138-81A30 30 0 0 1 138-127Z", tone(100, 0, 50));
  for (const [x, y, r] of [[146, -111, 3.500], [150, -98, 3], [139, -93, 3]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${tone(100, 0, 40)}"/>`;
  s += path("M-260 44L-206 8L-176 22L-96-34L-44 6L-8-8L38 30L96-2L150 26L260-24V200H-260Z", tone(0, 0, 80)) +
    path("M-260 66L-150 34L-70 48L18 16L74 44L128 30L260 62V200H-260Z", tone(0, 0, 56));
  s += path("M-260 74C-140 50 60 66 260 50V220H-260Z", R) + line("M-260 74C-140 50 60 66 260 50", P, 3);
  s += at(118, 62, 1, mast());
  const big = [-100, 110, 1.05], mid = [0, 102, .5], far = [66, 88, .32];
  for (const p of [far, mid, big]) s += phoneShadow(...p);
  s += at(...far, phone()) + at(...mid, phone());
  // each hop leaves one flame and lands on the next, arrowhead along the curve
  const hop = (from, to, lift) => {
    const [x, y] = from, [x2, y2] = to, qx = x + (x2 - x) * .55, qy = Math.min(y, y2) - lift;
    const a = Math.atan2(y2 - qy, x2 - qx), e = [x2 - 13 * Math.cos(a), y2 - 13 * Math.sin(a)];
    s += line(`M${f1(x)} ${f1(y)}Q${f1(qx)} ${f1(qy)} ${f1(e[0])} ${f1(e[1])}`, P, 5, `stroke-dasharray="7 10"`);
    s += `<g transform="translate(${f1(x2)} ${f1(y2)}) rotate(${f1(a * 180 / Math.PI)})">${pg([[-14, -11], [6, 0], [-14, 11]], P)}</g>`;
  };
  const over = p => onPhone(p, 4, -156 - 8 - 106 - 26 / p[2]);
  hop(onPhone(big, 50, -214), over(mid), 36);
  hop(onPhone(mid, 46, -238), over(far), 40);
  return [s, at(...big, phone(true, flameTall))];
}

const HEAD_ROOM = 22;
function project(m, i) {
  const w = m ? 400 : 840, h = m ? 460 : 340;
  const [name, lines, ground, art] = [
    ["Proximity", m ? ["Say it to your campus.", "Not with your name."] : ["Say it to your campus.", "Not with your name."], R, pinArt],
    ["SafeHop", m ? ["No signal? The SOS", "still gets out."] : ["No signal? The SOS", "still gets out."], G, hopArt],
  ][i];
  const left = i === 0;
  let s, over, tx, ty, size;
  const [back, front] = art();
  if (m) {
    const put = b => at(200, i ? 162 : 161, .92, b);
    s = put(back) + `<rect x="0" y="292" width="400" height="200" fill="${ground}"/>` + line("M36 292H364", P, 2.5);
    over = put(front);
    [tx, ty, size] = [48, 356, 62];
  } else {
    const put = b => at(left ? 238 : 604, i ? 184 : 174, 1.02, b);
    s = put(back) + `<rect x="${left ? 450 : 0}" y="0" width="${left ? 400 : 392}" height="${h}" fill="${ground}"/>` + line(left ? `M450 32V${h - 32}` : `M392 32V${h - 32}`, P, 2.5);
    over = put(front);
    [tx, ty, size] = [left ? 476 : 62, 144, 80];
    // matchbox-label corners on the lettering side
    const x0 = left ? 450 : 36, x1 = left ? 804 : 392;
    for (const [cx, cy] of [[x0, 32], [x1, 32], [x0, h - 32], [x1, h - 32]])
      s += clip(`<rect x="${x0}" y="32" width="${x1 - x0}" height="${h - 64}"/>`, `<circle cx="${cx}" cy="${cy}" r="30" fill="${P}"/><circle cx="${cx}" cy="${cy}" r="23" fill="${ground}"/><circle cx="${cx}" cy="${cy}" r="15" fill="${P}"/>`);
    s += line(`M${tx + 2} ${h - 74}H${x1 - 98}`, P, 3);
  }
  s += text(tx, ty, name, size, W, HEAD, `letter-spacing=".5"`);
  lines.forEach((l, k) => { s += text(tx + 2, ty + (m ? 34 : 44) + k * (m ? 27 : 31), l, m ? 22 : 25, W); });
  if (i) s += `<rect x="${f1(tx + size * .875)}" y="${f1(ty - size * .615)}" width="${f1(size * .3)}" height="${f1(size * .075)}" fill="${W}"/>`; // the font's f barely has a crossbar
  s += m ? badge(336, 336, 18, ground) : badge(left ? 744 : 332, h - 74, 21, ground);
  return [h + HEAD_ROOM, `<g transform="translate(0 ${HEAD_ROOM})">${frame(w, h, ground, s, over)}</g>`];
}

// ------------------------------------------------------------ tools, contact

const dots = (x, y, cols, rows, gap, r, fill) => {
  let s = "";
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols - (j % 2); i++) s += `<circle cx="${f1(x + (i + (j % 2) / 2) * gap)}" cy="${f1(y + j * gap * .9)}" r="${r}" fill="${fill}"/>`;
  return s;
};

// The striker side of the box, with a match being dragged along it
function tools(m) {
  const w = m ? 400 : 840, h = m ? 420 : 336, x = 20, y = 32, W2 = w - 40, H2 = h - 58;
  let s = pg([[x - 9, y + 11], [x, y + 2], [x, y + H2], [w - 30, y + H2], [w - 40, y + H2 + 11], [x - 9, y + H2 + 11]], tone(0, 0, 62));
  s += pg([[x, y], [x + 16, y - 18], [w - 36, y - 18], [w - x, y]], tone(100, 0, 22), ink(3.5));
  s += `<rect x="${x}" y="${y}" width="${W2}" height="${H2}" fill="${R}" ${ink(3.5)}/><rect x="${x + 11}" y="${y + 11}" width="${W2 - 22}" height="${H2 - 22}" fill="${G}"/>`;
  const names = ["Python", "TypeScript", "JavaScript", "Kotlin", "Java", "React", "Next.js", "FastAPI", "Supabase", "C"];
  const cols = m ? [54, 214] : [54, 194, 378, 558, 726];
  names.forEach((n, i) => { s += text(cols[i % cols.length], y + (m ? 52 : 58) + Math.floor(i / cols.length) * (m ? 36 : 44), n, m ? 29 : 33, W, HEAD, `letter-spacing=".6"`); });
  // striker field
  const top = y + (m ? 222 : 128), n = Math.floor((W2 - 46) / 9), gx = (w - (n - 1) * 9) / 2, my = top + (m ? 78 : 96);
  s += line(`M${x + 11} ${top - 10}H${w - x - 11}`, R, 4) + dots(gx, top + 4, n, m ? 14 : 15, 9, 2.300, P);
  const hx = m ? 236 : 520, x0 = m ? 46 : 60;
  // scrape: the striker is worn off, then hot streaks widening towards the head
  const streak = (len, w0, dy, bend, fill) => `<path d="M${f1(hx - len)} ${f1(my + dy + bend)}Q${f1(hx - len * .45)} ${f1(my + dy - bend * .4)} ${hx} ${f1(my + dy - w0)}V${f1(my + dy + w0)}Q${f1(hx - len * .4)} ${f1(my + dy + w0 * .5 + bend * .3)} ${f1(hx - len)} ${f1(my + dy + bend)}Z" fill="${fill}"/>`;
  const S = hx - x0;
  s += streak(S, 21, 7, 9, G) + streak(S * .8, 17, -4, -8, G);
  s += streak(S * .93, 3.4, 15, 9, R) + streak(S * .74, 4.4, 7, 4, P) + streak(S * .86, 3.6, -1, 1, R) + streak(S * .55, 3, -8, -4, W) + streak(S * .4, 2.6, 21, 7, P);
  const fl = m ? .66 : .82;
  // clear the dots around the flame so its outline reads
  s += at(hx, my, fl, path("M4 22C-26 22-50 8-64-4C-84-14-104-8-134-4C-140-60-100-90-60-102C-20-102 20-76 34-40C42-6 30 22 4 22Z", G) + at(0, 6, 1, flameWind()));
  for (const [a, b, r] of [[-150, -40, 9], [-136, -12, 5], [-176, -18, 6], [-104, 34, 7], [-150, 30, 5], [30, -62, 6]]) s += spark(hx + a * fl, my + b * fl, r, W);
  return [h, s + at(hx, my, 1, match(m ? 122 : 244, m ? 18 : 25), -101)];
}

// The bug as matchsticks: a node already joined through the alert should not
// also be joined to the incident, so that extra link is snapped.
function graphArt() {
  let s = "";
  const inc = [-112, 40], alert = [26, 32], hosts = [[136, -66], [148, 36], [92, 104]];
  const stick = ([x, y], [x2, y2], from = 0, to = 1) => {
    const a = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI, d = Math.hypot(x2 - x, y2 - y), l = d * (to - from);
    const jag = (e, dir) => `L${f1(e + dir * 9)} -3L${f1(e - dir * 2)} 1L${f1(e + dir * 7)} 7`;
    const shape = `M0-7H${f1(l)}${to < 1 ? jag(l, 1) : "V7"}H0${from > 0 ? "L-7 2L3-2Z" : "Z"}`;
    return at(x + (x2 - x) * from, y + (y2 - y) * from, 1, path(shape, W, ink(3)) + `<rect x="4" y="1" width="${f1(l - 8)}" height="4.500" fill="${tone(100, 0, 48)}"/>`, a);
  };
  s += stick(inc, alert) + hosts.map(p => stick(alert, p)).join("");
  // the extra link, snapped and knocked out of line
  s += stick([inc[0], inc[1] - 20], [70, -96], 0, .6) + stick([-6, -112], hosts[0], .3, 1);
  for (const [x, y, r] of [[8, -76, 12], [-12, -100, 7], [22, -118, 8]]) s += spark(x, y, r, R);
  const node = ([x, y], r, fill, body) => `<circle cx="${x - 4}" cy="${y + 6}" r="${r}" fill="${tone(0, 0, 62)}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${ink(4.5)}/>` + at(x, y, 1, body);
  const host = line("M-12-9H12V6H-12ZM0 6V12M-7 12H7", W, 3.4);
  s += hosts.map(p => node(p, 25, G, host)).join("");
  s += node(alert, 33, R, `<rect x="-4.500" y="-19" width="9" height="24" rx="3" fill="${W}"/><circle cx="0" cy="14" r="5" fill="${W}"/>`);
  return [s, at(...inc, 1, at(0, -18, 1.18, flameTall()) + `<circle r="43" fill="${R}" ${ink(5)}/>` + line("M-27-6q2-20 22-24", W, 6))];
}

// Its own section: a ticket stub, half the height of a project.
function openSource(m) {
  const w = m ? 400 : 840, h = m ? 272 : 196, [back, front] = graphArt();
  const [gx, gy, gk] = m ? [268, 142, .46] : [640, 99, .47];
  let s = `<rect width="${w}" height="${h}" fill="${P}"/>` + rays(gx - 50, gy + 16, 20, 0, 700, tone(46, 0, 0));
  s += m ? `<rect width="400" height="78" fill="${R}"/>` + line("M36 78H364", G, 3) : `<rect width="204" height="${h}" fill="${R}"/>` + line(`M204 32V${h - 32}`, G, 3.5, `stroke-dasharray="1 9"`);
  s += m ? text(48, 65, "Open source", 34, W, HEAD, `letter-spacing=".5"`) : text(58, 92, "Open", 48, W, HEAD, `letter-spacing=".5"`) + text(58, 138, "source", 48, W, HEAD, `letter-spacing=".5"`);
  s += at(gx, gy, gk, back + front);
  s += text(m ? 48 : 232, m ? 160 : 100, "msticpy", m ? 46 : 58, G, HEAD, `letter-spacing=".5"`);
  s += text(m ? 49 : 234, m ? 228 : 136, "Bug fix, merged by Microsoft", m ? 19.500 : 22, G);
  const bx = m ? 337 : 766, by = m ? 221 : 98, r = m ? 15 : 19;
  s += `<circle cx="${bx}" cy="${by}" r="${r + 3}" fill="${G}"/>` + badge(bx, by, r, R);
  return [h + 12, `<g transform="translate(0 12)">${frame(w, h, R, s, "")}</g>`];
}

const twoMatches = () => `<circle cx="0" cy="-26" r="62" fill="${P}"/>` + rays(0, -26, 18, 44, 62, R, .1) +
  at(0, 2, .68, flamePair()) + at(-11, 0, 1, match(110, 14), 20) + at(11, 0, 1, match(110, 14), -20);
const envelope = () => {
  const [g, d] = grad([[0, tone(100, 0, 46)], [.6, tone(100, 0, 0)]]);
  return d + `<g transform="rotate(-8)">` + path("M-68-38L-76-30V60H54L64 52Z", tone(0, 0, 60)) +
    `<rect x="-68" y="-40" width="136" height="92" rx="3" fill="${W}" ${ink(4.500)}/><rect x="-68" y="-40" width="136" height="92" rx="3" fill="${g}" ${ink(4.500)}/>` +
    line("M-66 50L-16 8M66 50L16 8", G, 4) + path("M-68-40H68L9 17Q0 25-9 17Z", W, ink(4.500)) +
    path("M0-9C8-12 17-6 19 2C25 9 23 19 16 24C10 32-1 33-8 29C-17 28-24 20-22 11C-24 3-18-5-10-6C-7-9-3-10 0-9Z", R, ink(3.500)) +
    text(-1.500, 23, "V", 32, W, HEAD, `text-anchor="middle"`) + "</g>";
};

function contact(m) {
  const w = m ? 400 : 840, h = m ? 250 : 200, half = w / 2;
  let s = "";
  [["LinkedIn", R, twoMatches], ["Email", G, envelope]].forEach(([label, col, icon], i) => {
    const x = i * half + (i ? 9 : 18), wd = half - 27, y = 14, hh = h - 40, foot = 34;
    s += `<rect x="${x - 6}" y="${y + 8}" width="${wd}" height="${hh}" fill="${tone(0, 0, 62)}"/><rect x="${x}" y="${y}" width="${wd}" height="${hh}" fill="${W}" ${ink(3.5)}/>`;
    const area = `<rect x="${x + 8}" y="${y + 8}" width="${wd - 16}" height="${hh - foot - 12}"/>`;
    s += `<g fill="${col}">${area}</g>` + clip(area, m ? at(x + wd / 2, y + (i ? 64 : 82), i ? .78 : .8, icon()) : at(x + wd - (i ? 92 : 74), y + (i ? 57 : 82), i ? .84 : .82, icon()));
    if (m) s += `<rect x="${x + 8}" y="${y + hh - foot - 52}" width="${wd - 16}" height="48" fill="${col}"/>` + line(`M${x + 8} ${y + hh - foot - 52}h${wd - 16}`, P, 2.5);
    // the tray, just open: a row of match heads
    s += `<rect x="${x + 8}" y="${y + hh - foot}" width="${wd - 16}" height="${foot - 8}" fill="${G}"/>`;
    const n = Math.floor((wd - 30) / 17), gx = x + wd / 2 - (n - 1) * 8.5;
    for (let k = 0; k < n; k++) s += `<rect x="${f1(gx + k * 17 - 4)}" y="${y + hh - 20}" width="8" height="12" fill="${W}"/><ellipse cx="${f1(gx + k * 17)}" cy="${y + hh - 20}" rx="6.200" ry="7.500" fill="${R}" stroke="${W}" stroke-width="1.500"/>`;
    s += m ? text(x + 18, y + hh - foot - 18, label, 31, W, HEAD, `letter-spacing=".5"`) + badge(x + wd - 27, y + hh - foot - 27, 12, col)
      : text(x + 28, y + 82, label, 50, W, HEAD, `letter-spacing=".5"`) + badge(x + (i ? 166 : 228), y + 65, 15, col);
  });
  return [h, s];
}

/** Whole page as one SVG so that the paper and print run across every tile. */
export function page(m, data) {
  const w = m ? 400 : 840;
  const parts = [["hero", hero(m)], ["contributions", comb(m, data)], ["proximity", project(m, 0)], ["safehop", project(m, 1)],
    ["tools", tools(m)], ["opensource", openSource(m)], ["contact", contact(m)]];
  let y = 0, body = "";
  const tiles = [];
  for (const [key, [h, s]] of parts) {
    body += `<g transform="translate(0 ${y})">${s}</g>`;
    if (key === "contact") tiles.push(["linkedin", 0, y, w / 2, h], ["email", w / 2, y, w / 2, h]);
    else tiles.push([key, 0, y, w, h]);
    y += h;
  }
  return { w, h: y, tiles, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${y}" width="${w * 2}" height="${y * 2}">${body}</svg>` };
}
