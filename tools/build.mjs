#!/usr/bin/env node
// Only Trains site builder. Node 20+, no packages.
//   node tools/build.mjs          build every page, record, export, index and sitemap
//   node tools/build.mjs --check  validate the records only (used by the GitHub Action)
//
// Sources:  pages/**/*.html (hand-written page bodies with a JSON header comment)
//           data/categories.json, data/records/*.json, data/photos.json
// Output:   *.html at the site root, one folder per category with a page and a .json per record,
//           data/latest.json, data/export-YYYY-MM-DD.json, data/index.json, sitemap.xml, robots.txt
// The live map (live.html, js/live.js) reads public train feeds in the visitor's browser; nothing here builds it.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const SITE = "https://onlytrains.tenshisystems.com/";
const NAME = "Only Trains";
const TAGLINE = "The Open Database of American Railways";
const CHECK = process.argv.includes("--check");

const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const rjson = (p) => JSON.parse(rd(p));
const wr = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const listDir = (d) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".json")).sort() : [];

const CATS = rjson("data/categories.json");
const PHOTOS = Object.fromEntries(rjson("data/photos.json").map((p) => [p.id, p]));
const RECORDS = listDir("data/records").map((f) => ({ ...rjson("data/records/" + f), _file: f }));
const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming" };

// ---------- validation: published, non-PII records only ----------
const PII_KEYS = /^(email|e_mail|phone|tel|telephone|mobile|cell|address|street|street_address|lat_exact|lng_exact|gps|contact|contact_name|owner_name|ssn)$/i;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const PHONE_RE = /(\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/;
const TRESPASS_RE = /\b(hop(ped|ping)? the fence|through the fence|walk(ing)? (the|along the) (track|tracks|ballast|rails)|climb(ing)? (on|onto) (the )?(cars|locomotive|train)|hole in the fence|cut the fence)\b/i;
function validate() {
  const errors = [];
  const ids = new Set();
  const walk = (obj, where, f) => {
    for (const [k, v] of Object.entries(obj)) {
      if (PII_KEYS.test(k)) errors.push(`${f}: field "${where}${k}" is not allowed in a public record (contact details and exact private locations stay private)`);
      if (typeof v === "string" && (EMAIL_RE.test(v) || PHONE_RE.test(v))) errors.push(`${f}: "${where}${k}" looks like it holds an email address or phone number`);
      if (typeof v === "string" && TRESPASS_RE.test(v)) errors.push(`${f}: "${where}${k}" reads like directions onto railroad property, which Only Trains never publishes`);
      if (v && typeof v === "object" && !Array.isArray(v)) walk(v, where + k + ".", f);
    }
  };
  for (const r of RECORDS) {
    const f = "data/records/" + r._file;
    walk(Object.fromEntries(Object.entries(r).filter(([k]) => k !== "_file" && k !== "sources")), "", f);
    for (const k of ["id", "slug", "category", "type", "title", "summary", "locality", "state", "location_public", "location_precision", "license", "published_at"])
      if (r[k] === undefined || r[k] === "") errors.push(`${f}: missing "${k}"`);
    if (ids.has(r.id)) errors.push(`${f}: duplicate id ${r.id}`);
    ids.add(r.id);
    const cat = CATS[r.category];
    if (!cat) { errors.push(`${f}: unknown category "${r.category}"`); continue; }
    if (!cat.types.includes(r.type)) errors.push(`${f}: type "${r.type}" is not one of ${cat.title}'s types`);
    for (const a of cat.attributes) {
      const v = r.attributes?.[a.key];
      if (a.required && (v === undefined || v === "")) errors.push(`${f}: missing required attribute "${a.key}"`);
      if (v !== undefined && a.type === "enum" && !a.options.includes(v)) errors.push(`${f}: "${a.key}" must be one of ${a.options.join(", ")}`);
      if (v !== undefined && a.type === "number" && typeof v !== "number") errors.push(`${f}: "${a.key}" must be a number`);
      if (v !== undefined && a.type === "url" && !/^https:\/\//.test(v)) errors.push(`${f}: "${a.key}" must be an https:// link`);
    }
    const known = new Set(cat.attributes.map((a) => a.key));
    for (const k of Object.keys(r.attributes || {})) if (!known.has(k)) errors.push(`${f}: attribute "${k}" is not defined for ${cat.title}`);
    if (!STATES[r.state]) errors.push(`${f}: state "${r.state}" should be a two-letter postal code`);
    if (!["public_site", "approximate"].includes(r.location_precision)) errors.push(`${f}: location_precision must be public_site or approximate`);
    const lp = r.location_public || {};
    if (typeof lp.lat !== "number" || typeof lp.lng !== "number") errors.push(`${f}: location_public needs numeric lat and lng`);
    else if ([lp.lat, lp.lng].some((v) => Math.abs(v * 100 - Math.round(v * 100)) > 1e-6))
      errors.push(`${f}: location_public must be rounded to 2 decimal places (about 1 km)`);
    if (r.source === "editorial" && !(r.sources || []).length) errors.push(`${f}: editorial records need at least one source`);
    for (const s of r.sources || []) if (!s.title || !/^https:\/\//.test(s.url || "")) errors.push(`${f}: each source needs a title and an https:// url`);
    for (const p of r.photos || []) if (!PHOTOS[p]) errors.push(`${f}: photo "${p}" is not in data/photos.json`);
    if (!/^[a-z0-9-]+$/.test(r.slug || "")) errors.push(`${f}: slug must be lowercase letters, digits and dashes`);
  }
  return errors;
}

const errors = validate();
if (errors.length) { console.error("Record check failed:\n  " + errors.join("\n  ")); process.exit(1); }
console.log(`Records OK: ${RECORDS.length} records`);
if (CHECK) process.exit(0);

// ---------- helpers ----------
const hash = (p) => { try { return crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, p))).digest("hex").slice(0, 8); } catch { return "0"; } };
const asset = (pre, p) => `${pre}${p}?v=${hash(p)}`;
const recUrl = (r) => `${r.category}/${r.slug}.html`;
const place = (r) => `${r.locality}, ${STATES[r.state] || r.state}`;
const YEARISH = new Set(["year", "opened", "founded"]);
const fmt = (v, a) => {
  if (a?.type === "url") return `<a href="${esc(v)}" rel="noopener">${esc(String(v).replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>`;
  return (typeof v === "number" ? (YEARISH.has(a?.key) ? String(v) : v.toLocaleString("en-US")) : esc(v)) + (a?.unit && typeof v === "number" ? " " + a.unit : "");
};
const fdate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

function shortLicense(l) { return l.replace(/\s*\(.*\)\s*$/, "").replace("CC0 1.0 Universal", "CC0"); }
function credit(id) {
  const p = PHOTOS[id];
  if (!p) return "";
  return `Photo: <a href="${esc(p.url)}" rel="noopener">${esc(p.photographer || "Unknown")}</a>, ${esc(shortLicense(p.license))}, via ${esc(p.source)}`;
}
function photoAlt(p, id) {
  if (!p) return "";
  return p.alt || id.replace(/-/g, " ");
}
function img(id, pre, { cls = "", alt = "", sizes = "100vw", eager = false } = {}) {
  const p = PHOTOS[id];
  if (!p) return "";
  const a = alt || photoAlt(p, id);
  return `<img class="${cls}" src="${pre}img/photos/${id}.webp" srcset="${pre}img/photos/${id}-sm.webp 640w, ${pre}img/photos/${id}.webp 1600w" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${esc(a)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}
const icon = (n, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const SAFETY = "Railroad tracks, yards and rights-of-way are private property and dangerous. Only Trains lists only public, legal places. It is never permission to walk the track, enter a yard, or stop on a crossing.";

function card(r, pre) {
  const cat = CATS[r.category];
  const photo = r.photos?.[0];
  const keyAttrs = cat.attributes.filter((a) => a.type !== "url" && r.attributes?.[a.key] !== undefined && String(r.attributes[a.key]).length <= 34).slice(0, 3);
  return `<article class="rcard">
  <a class="rcard-link" href="${pre}${recUrl(r)}">
    <div class="rcard-pic${photo ? "" : " noimg"}">${photo ? img(photo, pre, { sizes: "(max-width: 700px) 100vw, 360px" }) : icon(cat.icon, "ico big")}
      <span class="tag">${esc(cat.title)} · ${esc(r.type)}</span></div>
    <div class="rcard-body">
      <h3>${esc(r.title)}</h3>
      <p class="meta">${icon("pin")} ${esc(place(r))}</p>
      <ul class="facts">${keyAttrs.map((a) => `<li><b>${esc(a.label)}</b> ${fmt(r.attributes[a.key], a)}</li>`).join("")}</ul>
    </div>
  </a>
</article>`;
}

// ---------- layout ----------
const NAV = [
  ["live", "live.html", "Live map"],
  ["browse", "browse.html", "Browse"],
  ["stock", "stock/", "Locomotives"],
  ["heritage", "heritage/", "Heritage"],
  ["stations", "stations/", "Stations"],
  ["data", "data.html", "Open data"],
  ["safety", "safety.html", "Safety"],
  ["about", "about.html", "About"],
];
const SPRITE = rd("img/icons.svg").replace(/<\?xml[^>]*>/, "").replace("<svg ", '<svg style="display:none" ');

function layout({ title, description, keywords = "", documentTitle = "", body, pre = "", nav = "", url = "", ogImage = "", bodyClass = "", head = "", scripts = [], footer = true }) {
  const full = documentTitle || (title ? `${title} — ${NAME}` : `${NAME} — ${TAGLINE}`);
  const canon = SITE + url.replace(/index\.html$/, "");
  const og = SITE + (ogImage || "img/card.jpg");
  const kw = keywords ? `\n<meta name="keywords" content="${esc(keywords)}">` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">${kw}
<link rel="canonical" href="${esc(canon)}">
<meta name="theme-color" content="#1C2B3A">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(documentTitle || title || NAME + " — " + TAGLINE)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canon)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${pre}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${pre}img/apple-touch-icon.png">
<link rel="preload" href="${pre}fonts/oswald/oswald-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset(pre, "css/site.css")}">
${head}</head>
<body class="${bodyClass}">
${SPRITE}
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="top-in">
    <a class="brand" href="${pre}index.html" aria-label="${NAME} home">
      <img src="${pre}img/mark.svg" width="40" height="40" alt="">
      <span class="wm">Only Trains</span>
    </a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav">${icon("menu")}<span>Menu</span></button>
    <nav id="nav" aria-label="Main">
      <ul>${NAV.map(([k, h, t]) => `<li><a href="${pre}${h}"${nav === k ? ' aria-current="page"' : ""}>${k === "live" ? '<span class="live-dot" aria-hidden="true"></span>' : ""}${t}</a></li>`).join("")}
        <li class="cta"><a class="btn brass" href="${pre}submit.html"${nav === "submit" ? ' aria-current="page"' : ""}>Submit a record</a></li>
      </ul>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
${footer ? `<footer class="foot">
  <div class="safety-rule"><p>${icon("alert")} ${SAFETY} <a href="${pre}safety.html">Safety and access</a></p></div>
  <div class="foot-in">
    <div class="foot-brand">
      <a class="brand" href="${pre}index.html"><img src="${pre}img/mark.svg" width="44" height="44" alt=""><span class="wm">Only Trains</span></a>
      <p>${TAGLINE}. A free public project from Tenshi Systems: a database and a directory, not a railroad, not a ticket office, and not a substitute for official maps or operating information.</p>
    </div>
    <div class="foot-cols">
      <div><h2>Database</h2><ul>
        <li><a href="${pre}live.html">Live train map</a></li><li><a href="${pre}browse.html">Browse + map</a></li>${Object.entries(CATS).map(([k, c]) => `<li><a href="${pre}${k}/">${esc(c.title)}</a></li>`).join("")}</ul></div>
      <div><h2>Project</h2><ul>
        <li><a href="${pre}about.html">About</a></li><li><a href="${pre}journal.html">Journal</a></li><li><a href="${pre}data.html">Open data</a></li>
        <li><a href="${pre}sources.html">Data sources</a></li><li><a href="${pre}credits.html">Photo credits</a></li></ul></div>
      <div><h2>Take part</h2><ul>
        <li><a href="${pre}submit.html">Submit a record</a></li><li><a href="${pre}guidelines.html">Contributor guidelines</a></li><li><a href="${pre}safety.html">Safety</a></li>
        <li><a href="${pre}privacy.html">Privacy</a></li><li><a href="${pre}terms.html">Terms</a></li><li><a href="${pre}contact.html">Contact</a></li></ul></div>
    </div>
  </div>
  <div class="foot-small">
    <p>© ${new Date().getFullYear()} Tenshi Systems. Database contents (where we can license them) under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" rel="noopener">Open Database License</a>. Text and original photos under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a> unless a record says otherwise. Official U.S. government works remain public as each source states. Live train positions come from the operators' public feeds, credited on the <a href="${pre}sources.html">Data sources</a> page. Photography credited on the <a href="${pre}credits.html">Photo credits</a> page.</p>
  </div>
</footer>` : ""}
<script src="${asset(pre, "js/site.js")}" defer></script>
${scripts.map((s) => `<script src="${asset(pre, s)}" defer></script>`).join("\n")}
</body>
</html>
`;
}

// ---------- tokens in hand-written pages ----------
const published = RECORDS.filter((r) => r.status !== "withdrawn").sort((a, b) => (b.published_at || "").localeCompare(a.published_at || "") || a.id.localeCompare(b.id));
function tokens(html, pre) {
  return html
    .replace(/\{\{pre\}\}/g, pre)
    .replace(/\{\{asset:([^}]+)\}\}/g, (_, p) => asset(pre, p))
    .replace(/\{\{icon:([a-z-]+)\}\}/g, (_, n) => icon(n))
    .replace(/\{\{photo:([a-z0-9-]+)(?::([^}]*))?\}\}/g, (_, id, cls) => img(id, pre, { cls: cls || "", sizes: "100vw" }))
    .replace(/\{\{credit:([a-z0-9-]+)\}\}/g, (_, id) => credit(id))
    .replace(/\{\{safety\}\}/g, SAFETY)
    .replace(/\{\{count(?::([a-z]+))?\}\}/g, (_, c) => String(c ? published.filter((r) => r.category === c).length : published.length))
    .replace(/\{\{records:([a-z]+):(\d+)\}\}/g, (_, c, n) => {
      const list = c === "all" ? pickSpread(published) : published.filter((r) => r.category === c);
      return `<div class="rgrid">${list.slice(0, +n).map((r) => card(r, pre)).join("\n")}</div>`;
    })
    .replace(/\{\{categories\}\}/g, () => `<div class="cats">${Object.entries(CATS).map(([k, c]) => `<a class="cat" href="${pre}${k}/">${icon(c.icon, "ico big")}<b>${esc(c.title)}</b><span>${published.filter((r) => r.category === k).length} records</span></a>`).join("")}</div>`)
    .replace(/\{\{states\}\}/g, () => Object.entries(STATES).map(([k, v]) => `<option value="${k}">${v}</option>`).join(""))
    .replace(/\{\{credits-table\}\}/g, () => creditsTable(pre))
    .replace(/\{\{updated\}\}/g, fdate(TODAY));
}
function pickSpread(list) { // one of each category in turn, records with photos first
  const by = Object.keys(CATS).map((c) => list.filter((r) => r.category === c).sort((a, b) => (b.photos?.length ? 1 : 0) - (a.photos?.length ? 1 : 0)));
  const out = [];
  for (let i = 0; out.length < list.length; i++) for (const b of by) if (b[i]) out.push(b[i]);
  return out;
}
function creditsTable(pre) {
  const used = Object.values(PHOTOS).sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
  return `<div class="credits">${used.map((p) => `<figure>
  <img src="${pre}img/photos/${p.id}-sm.webp" width="320" height="${Math.round(320 * p.height / p.width)}" alt="${esc(photoAlt(p, p.id))}" loading="lazy" decoding="async">
  <figcaption><a href="${esc(p.url)}" rel="noopener">${esc(p.photographer || "Unknown")}</a>, ${esc(shortLicense(p.license))}</figcaption>
</figure>`).join("\n")}</div>`;
}
function loadCopy(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, "utf8");
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  const meta = m ? JSON.parse(m[1]) : {};
  return { meta, body: raw.slice(m ? m[0].length : 0).trim() };
}

const TODAY = new Date().toISOString().slice(0, 10);
const built = []; // [url, priority]

// ---------- hand-written pages ----------
function walkPages(dir) {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + f.name;
    if (f.isDirectory()) out.push(...walkPages(rel));
    else if (f.name.endsWith(".html")) out.push(rel);
  }
  return out;
}
const auditFiles = [];
for (const src of walkPages("pages")) {
  const raw = rd(src);
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\s*/);
  let meta = m ? JSON.parse(m[1]) : {};
  const url = src.replace(/^pages\//, "");
  const pre = meta.pre ?? "../".repeat(url.split("/").length - 1); // 404.html uses the absolute "/"
  const copy = loadCopy(`content/copy/pages/${url}`);
  if (copy) meta = { ...meta, ...copy.meta };
  let body = tokens(raw.slice(m ? m[0].length : 0), pre);
  if (copy) {
    const block = `\n<div class="page-essay"><div class="wrap narrow essay">${tokens(copy.body, pre)}</div></div>\n`;
    body = copy.meta.place === "before" ? block + body : body + block;
  }
  wr(url, layout({ ...meta, body, pre, url, scripts: meta.scripts || [], head: (meta.head || "").replace(/\{\{pre\}\}/g, pre).replace(/\{\{asset:([^}]+)\}\}/g, (_, p) => asset(pre, p)) }));
  auditFiles.push(url);
  if (!meta.noindex) built.push([url, url === "index.html" ? "1.0" : url === "live.html" ? "0.9" : "0.7"]);
}

// ---------- record pages ----------
const DISCLAIMER = {
  lines: "Ownership, operators and lengths are as given in the sources below. Only Trains is not an operating timetable or a track chart.",
  stations: "Services change. Check the operators' own sites for schedules and accessibility.",
  stock: "Builder, class and dates are as given in the sources below. Where a machine lives can change; check with its owner before you travel.",
  heritage: "Schedules and fares belong to the railway. Check its own website before you go.",
  museums: "Opening hours and exhibits change. Check the museum's own website before you go.",
  trails: "Trail conditions change. Check the managing agency's website for closures.",
  spotting: "Access can change. Obey posted signs, park only where parking is allowed, and leave if asked.",
  histories: "History records summarize their sources. Corrections with a source are welcome.",
};
function recordPage(r) {
  const pre = "../";
  const cat = CATS[r.category];
  const copy = loadCopy(`content/copy/records/${r.id}.html`);
  const essay = copy ? `<div class="essay">${tokens(copy.body, pre)}</div>` : "";
  const photos = r.photos || [];
  const rows = cat.attributes.filter((a) => r.attributes?.[a.key] !== undefined && r.attributes[a.key] !== "")
    .map((a) => `<tr><th scope="row">${esc(a.label)}</th><td>${fmt(r.attributes[a.key], a)}</td></tr>`).join("");
  const precision = { public_site: "The point marks the public site (a station, museum, park or visitor center), rounded to about a kilometre.", approximate: "Approximate. The point marks the town or a representative place, not a precise spot." }[r.location_precision];
  const gallery = photos.length
    ? `<figure class="rec-hero">${img(photos[0], pre, { eager: true, sizes: "(max-width: 900px) 100vw, 760px" })}<figcaption>${credit(photos[0])}</figcaption></figure>
       ${photos.length > 1 ? `<div class="rec-thumbs">${photos.slice(1).map((p) => `<figure>${img(p, pre, { sizes: "240px" })}<figcaption>${credit(p)}</figcaption></figure>`).join("")}</div>` : ""}`
    : "";
  const A = r.attributes || {};
  const plate = r.category === "stock"
    ? `<div class="plate" aria-label="Builder's plate"><span class="plate-b">${esc(A.builder)}</span><span class="plate-c">${esc([A.class && "Class " + A.class, A.wheel_arrangement].filter(Boolean).join(" · "))}</span><span class="plate-y">${A.road_number ? "No. " + esc(A.road_number) + " · " : ""}Built ${esc(A.year ?? "—")}</span></div>`
    : "";
  const body = `
<div class="wrap rec">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="${pre}index.html">Home</a> › <a href="${pre}${r.category}/">${esc(cat.title)}</a> › <span>${esc(r.type)}</span></nav>
  ${r.category === "spotting" ? `<div class="notice safety" role="note">${icon("alert")}<div><b>Stay on public ground.</b> ${SAFETY}</div></div>` : ""}
  <header class="rec-head">
    <p class="kicker">${icon(cat.icon)} ${esc(cat.title)} · ${esc(r.type)}</p>
    <h1>${esc(r.title)}</h1>
    <p class="meta">${icon("pin")} ${esc(place(r))} <span class="sep">·</span> Updated ${fdate(r.updated_at || r.published_at)} <span class="sep">·</span> Record ${esc(r.id)}</p>
    ${plate}
  </header>
  <div class="rec-grid">
    <div class="rec-main">
      ${gallery}
      <section class="panel">
        <h2>Summary</h2>
        <p class="lead">${esc(r.summary)}</p>
        ${(r.description || "").split(/\n\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")}
      </section>
      ${essay}
      <section class="panel">
        <h2>Details</h2>
        <table class="facts-table"><tbody>${rows}</tbody></table>
        <p class="small">${DISCLAIMER[r.category] || ""}</p>
      </section>
      ${(r.sources || []).length ? `<section class="panel"><h2>Sources</h2><ul class="links">${r.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a></li>`).join("")}</ul></section>` : ""}
    </div>
    <aside class="rec-side">
      <section class="panel">
        <h2>Location</h2>
        <p><b>${esc(place(r))}</b></p>
        <p class="small">${precision}</p>
        <a class="btn ghost" href="${pre}browse.html?id=${encodeURIComponent(r.id)}">${icon("map")} See it on the map</a>
        <a class="btn ghost" href="${pre}live.html?at=${r.location_public.lat},${r.location_public.lng},9">${icon("live")} Live trains nearby</a>
      </section>
      <section class="panel ask" id="ask">
        <h2>Suggest a correction</h2>
        <form class="of-form" data-form="correction" data-record="${esc(r.id)}" novalidate>
          <label>What should change? Include a source if you can.<textarea name="message" rows="4" required></textarea></label>
          <label>Your name (optional)<input name="name" autocomplete="name"></label>
          <label>Your email (optional, if you'd like a reply)<input name="email" type="email" autocomplete="email"></label>
          <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn" type="submit">Send correction</button>
          <p class="form-status" role="status"></p>
          <p class="small">Goes privately to the Only Trains editors. Your email is never shown on the site.</p>
        </form>
      </section>
      <section class="panel">
        <h2>Record</h2>
        <dl class="kv">
          <dt>Status</dt><dd>Published</dd>
          <dt>Contributor</dt><dd>${esc(r.contributor || "Contributor")}</dd>
          <dt>Basis</dt><dd>${r.source === "editorial" ? "Editorial, from the sources listed" : r.source === "official_import" ? "Official import" : "Contributor-provided"}</dd>
          <dt>License</dt><dd>${esc(r.license)}</dd>
          <dt>Published</dt><dd>${fdate(r.published_at)}</dd>
        </dl>
        <p><a href="${r.slug}.json" class="btn ghost">${icon("download")} This record as JSON</a></p>
        <p class="small"><a href="${pre}contact.html?topic=flag&amp;record=${encodeURIComponent(r.id)}">${icon("flag")} Flag this record</a> (unsafe advice, privacy, wrong details)</p>
      </section>
    </aside>
  </div>
</div>`;
  const seo = copy?.meta || {};
  return layout({
    title: r.title,
    documentTitle: seo.documentTitle || "",
    description: seo.description || `${r.summary} ${place(r)}.`.slice(0, 160),
    keywords: seo.keywords || "",
    body, pre, nav: r.category, url: recUrl(r), ogImage: "",
  });
}

function publicRecord(r) {
  const { _file, ...rest } = r;
  return { ...rest, url: SITE + recUrl(r), photos: (r.photos || []).map((p) => ({ id: p, url: SITE + "img/photos/" + p + ".webp", credit: PHOTOS[p].photographer, license: PHOTOS[p].license, source_url: PHOTOS[p].url })) };
}

for (const r of published) {
  wr(recUrl(r), recordPage(r));
  wr(`${r.category}/${r.slug}.json`, JSON.stringify(publicRecord(r), null, 2) + "\n");
  auditFiles.push(recUrl(r));
  built.push([recUrl(r), "0.6"]);
}

// ---------- category index pages ----------
const CAT_PHOTO = {
  lines: "a-freight-train-churns-across-the-high-desert-near-valentine-in-jeff-d", stations: "grand-central-terminal-main-concourse",
  stock: "chesapeake-and-ohio-1308-steam-locomotive", heritage: "durango-silverton-train-on-the-highline-above-animas-river",
  museums: "historic-locomotives-at-colorado-railroad-museum-alamosa", trails: "", spotting: "freight-train-with-helpers-climbing-cajon-pass",
  histories: "bo-royal-blue-train-on-thomas-viaduct",
};
const ADD = { lines: "a line or route", stations: "a station", stock: "a locomotive or car", heritage: "a heritage railway", museums: "a museum", trails: "an official rail-trail", spotting: "a legal public viewpoint", histories: "a railroad history" };
for (const [key, cat] of Object.entries(CATS)) {
  const pre = "../";
  const list = published.filter((r) => r.category === key);
  const ph = PHOTOS[CAT_PHOTO[key]] ? CAT_PHOTO[key] : "";
  const copy = loadCopy(`content/copy/categories/${key}.html`);
  const essay = copy ? `<div class="page-essay"><div class="wrap narrow essay">${tokens(copy.body, pre)}</div></div>` : "";
  const seo = copy?.meta || {};
  const body = `
<section class="band-hero${ph ? "" : " plain"}">
  ${ph ? img(ph, pre, { cls: "bg", eager: true }) : ""}
  <div class="wrap">
    <p class="kicker">${icon(cat.icon)} Category</p>
    <h1>${esc(cat.title)}</h1>
    <p class="lead">${esc(cat.blurb)}</p>
  </div>
  ${ph ? `<p class="credit">${credit(ph)}</p>` : ""}
</section>
${essay}
<div class="wrap">
  ${key === "spotting" || key === "trails" ? `<div class="notice safety sect" role="note">${icon("alert")}<div>${SAFETY}</div></div>` : ""}
  <section class="sect">
    <h2>Record types</h2>
    <ul class="chips">${cat.types.map((t) => `<li><a href="${pre}browse.html?c=${key}&amp;type=${encodeURIComponent(t)}">${esc(t)} <span>${list.filter((r) => r.type === t).length}</span></a></li>`).join("")}</ul>
  </section>
  <section class="sect">
    <div class="sect-head"><h2>${esc(cat.title)} records</h2><a class="btn ghost" href="${pre}browse.html?c=${key}">${icon("map")} See them on the map</a></div>
    ${list.length ? `<div class="rgrid">${list.map((r) => card(r, pre)).join("\n")}</div>` : `<p>No ${esc(cat.title.toLowerCase())} records are published yet. Yours could be the first.</p>`}
  </section>
  <section class="sect callout">
    <div><h2>Add ${ADD[key]}</h2><p>Know ${ADD[key]} that should be in the record? Submit it with a source. We review every record before it goes public${key === "spotting" ? ", and every spotting location gets a safety check" : ""}.</p></div>
    <a class="btn brass" href="${pre}submit.html?c=${key}">${icon("upload")} Submit a record</a>
  </section>
</div>`;
  auditFiles.push(`${key}/index.html`);
  wr(`${key}/index.html`, layout({
    title: cat.title,
    documentTitle: seo.documentTitle || "",
    description: seo.description || cat.blurb,
    keywords: seo.keywords || "",
    body, pre, nav: key, url: `${key}/index.html`,
  }));
  built.push([`${key}/`, "0.8"]);
}

// ---------- exports, index, sitemap ----------
{
  const records = published.map(publicRecord);
  const exp = { name: NAME, description: TAGLINE, license: "ODbL-1.0 (database); CC BY 4.0 (original text and photos unless a record says otherwise); photos keep their own licenses", schema: SITE + "data/schema.json", generated: TODAY, record_count: records.length, records };
  const s = JSON.stringify(exp, null, 2) + "\n";
  wr("data/latest.json", s);
  // a dated snapshot only when the content changed since the last one
  const snaps = fs.readdirSync(path.join(ROOT, "data")).filter((f) => /^export-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  const last = snaps.length ? JSON.parse(rd("data/" + snaps.at(-1))) : null;
  const same = last && JSON.stringify(last.records) === JSON.stringify(records);
  if (!same) wr(`data/export-${TODAY}.json`, s);
  const all = fs.readdirSync(path.join(ROOT, "data")).filter((f) => /^export-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse();
  wr("data/exports.json", JSON.stringify(all.map((f) => { const b = fs.readFileSync(path.join(ROOT, "data", f)); const j = JSON.parse(b); return { file: f, date: j.generated, records: j.record_count, bytes: b.length, sha256: crypto.createHash("sha256").update(b).digest("hex") }; }), null, 2) + "\n");

  const idx = published.map((r) => {
    const cat = CATS[r.category];
    const a = {};
    for (const at of cat.attributes) if (r.attributes?.[at.key] !== undefined && at.type !== "url") a[at.key] = r.attributes[at.key];
    return { id: r.id, c: r.category, type: r.type, title: r.title, summary: r.summary, locality: r.locality, state: r.state, lat: r.location_public.lat, lng: r.location_public.lng, photo: r.photos?.[0] || "", url: recUrl(r), a };
  });
  wr("data/index.json", JSON.stringify(idx) + "\n");

  const urls = built.map(([u, p]) => `  <url><loc>${SITE}${u.replace(/index\.html$/, "")}</loc><lastmod>${TODAY}</lastmod><priority>${p}</priority></url>`);
  wr("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
  wr("robots.txt", `User-agent: *\nAllow: /\nDisallow: /tools/\nDisallow: /pages/\n\nSitemap: ${SITE}sitemap.xml\n`);
}
function visibleWords(html) {
  const m = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/i);
  let s = m ? m[1] : "";
  s = s.replace(/<!--[\s\S]*?-->/g, " ");
  s = s.replace(/<script[\s\S]*?<\/script>/gi, " ");
  s = s.replace(/<style[\s\S]*?<\/style>/gi, " ");
  s = s.replace(/<svg[\s\S]*?<\/svg>/gi, " ");
  s = s.replace(/<nav\b[\s\S]*?<\/nav>/gi, " ");
  s = s.replace(/<[^>]+>/g, " ");
  s = s.replace(/&(?:amp|lt|gt|quot|nbsp|#\d+);/g, " ");
  return s.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
}
const seoProblems = [];
for (const file of auditFiles) {
  const html = rd(file);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [, ""])[1];
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ""])[1];
  const kw = (html.match(/<meta name="keywords" content="([^"]*)"/) || [, ""])[1];
  const h1 = [...html.matchAll(/<h1\b[^>]*>/gi)].length;
  const words = visibleWords(html).length;
  const kws = kw.split(",").map((s) => s.trim()).filter(Boolean);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
  const imgBad = imgs.filter((tag) => !/\balt="[^"]*"/.test(tag) || !/\bwidth="\d+"/.test(tag) || !/\bheight="\d+"/.test(tag));
  const row = { file, words, titleLen: title.length, descLen: desc.length, h1, keywords: kws.length, imgBad: imgBad.length };
  if (title.length < 40 || title.length > 60) seoProblems.push(`${file}: title is ${title.length} characters (${title})`);
  if (desc.length < 150 || desc.length > 160) seoProblems.push(`${file}: meta description is ${desc.length} characters`);
  if (h1 !== 1) seoProblems.push(`${file}: ${h1} h1 elements`);
  if (kws.length < 5 || kws.length > 10) seoProblems.push(`${file}: ${kws.length} keywords`);
  if (imgBad.length) seoProblems.push(`${file}: ${imgBad.length} images missing alt, width or height`);
  if (words < 600 || words > 1000) seoProblems.push(`${file}: ${words} visible body words`);
  console.log(`${String(words).padStart(4)}  ${String(title.length).padStart(2)}c  ${String(desc.length).padStart(3)}d  ${file}`);
}
if (seoProblems.length) {
  console.error("Page SEO check failed:\n  " + seoProblems.join("\n  "));
  process.exit(1);
}
console.log(`Built ${built.length} pages.`);
