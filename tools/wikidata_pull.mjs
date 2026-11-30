#!/usr/bin/env node
// Pull U.S. railway records from Wikidata (CC0) with one Wikimedia Commons photo each (free licenses only, credited).
//   node tools/wikidata_pull.mjs            -> data/wd/<category>.json and data/wd/photos.json
// Facts come only from Wikidata statements; the summary is built from them (no Wikipedia text is copied).
// Polite: one SPARQL query per category, Commons metadata in batches of 50, a descriptive User-Agent.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const OUT = path.join(ROOT, "data", "wd");
const UA = "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com; open railway database)";
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sparql(q) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { "User-Agent": UA, Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(q) });
    if (r.ok) return (await r.json()).results.bindings;
    console.error("sparql", r.status, (await r.text()).slice(0, 300)); await sleep(5000 * (i + 1));
  }
  throw new Error("SPARQL failed");
}

// shared bits: label, description, coordinates, picture, state, place, English Wikipedia, website
const COMMON = `
  OPTIONAL { ?i schema:description ?desc FILTER(LANG(?desc) = "en") }
  OPTIONAL { ?i wdt:P625 ?coord }
  OPTIONAL { ?i wdt:P18 ?img }
  OPTIONAL { ?i wdt:P856 ?web }
  OPTIONAL { ?art schema:about ?i; schema:isPartOf <https://en.wikipedia.org/> }
  OPTIONAL { ?LOC wdt:P131* ?st. ?st wdt:P31 wd:Q35657. ?st rdfs:label ?stateL FILTER(LANG(?stateL) = "en") }
  OPTIONAL { ?LOC wdt:P131 ?pl. ?pl rdfs:label ?placeL FILTER(LANG(?placeL) = "en") }
  ?i rdfs:label ?label FILTER(LANG(?label) = "en")`;
const SEL = `?i (SAMPLE(?label) AS ?label) (SAMPLE(?desc) AS ?desc) (SAMPLE(?coord) AS ?coord) (SAMPLE(?img) AS ?img) (SAMPLE(?web) AS ?web)
  (SAMPLE(?art) AS ?art) (SAMPLE(?stateL) AS ?state) (SAMPLE(?placeL) AS ?place)`;

const Q = {
  heritage: `SELECT ${SEL} (SAMPLE(?len) AS ?len) (SAMPLE(?gaugeL) AS ?gauge) (SAMPLE(?open) AS ?opened) WHERE {
    __V__ BIND(?i AS ?LOC)
    OPTIONAL { ?i p:P2043/psn:P2043/wikibase:quantityAmount ?lenm. BIND(?lenm / 1609.344 AS ?len) }
    OPTIONAL { ?i wdt:P1064 ?g. ?g rdfs:label ?gaugeL FILTER(LANG(?gaugeL) = "en") }
    OPTIONAL { ?i wdt:P1619|wdt:P571 ?open }
    ${COMMON} } GROUP BY ?i`,
  museums: `SELECT ${SEL} (SAMPLE(?inc) AS ?founded) (SAMPLE(?opL) AS ?operator) WHERE {
    __V__ BIND(?i AS ?LOC)
    OPTIONAL { ?i wdt:P571|wdt:P1619 ?inc }
    OPTIONAL { ?i wdt:P137 ?op. ?op rdfs:label ?opL FILTER(LANG(?opL) = "en") }
    ${COMMON} } GROUP BY ?i`,
  trails: `SELECT ${SEL} (SAMPLE(?len) AS ?len) (SAMPLE(?opL) AS ?operator) (SAMPLE(?formerL) AS ?former) WHERE {
    __V__ BIND(?i AS ?LOC)
    OPTIONAL { ?i p:P2043/psn:P2043/wikibase:quantityAmount ?lenm. BIND(?lenm / 1609.344 AS ?len) }
    OPTIONAL { ?i wdt:P137|wdt:P126 ?op. ?op rdfs:label ?opL FILTER(LANG(?opL) = "en") }
    OPTIONAL { ?i wdt:P1366|wdt:P155|wdt:P144 ?fr. ?fr rdfs:label ?formerL FILTER(LANG(?formerL) = "en") }
    ${COMMON} } GROUP BY ?i`,
  stations: `SELECT ${SEL} (SAMPLE(?code) AS ?code) (SAMPLE(?open) AS ?opened) (SAMPLE(?archL) AS ?architect) (SAMPLE(?styleL) AS ?style) WHERE {
    __V__ ?i wdt:P4803 ?code. BIND(?i AS ?LOC)
    OPTIONAL { ?i wdt:P1619 ?open }
    OPTIONAL { ?i wdt:P84 ?ar. ?ar rdfs:label ?archL FILTER(LANG(?archL) = "en") }
    OPTIONAL { ?i wdt:P149 ?sy. ?sy rdfs:label ?styleL FILTER(LANG(?styleL) = "en") }
    ${COMMON} } GROUP BY ?i`,
  stock: `SELECT ${SEL} (SAMPLE(?makerL) AS ?builder) (SAMPLE(?clsL) AS ?class) (SAMPLE(?made) AS ?year) (SAMPLE(?homeL) AS ?home) (SAMPLE(?opL) AS ?operator) (SAMPLE(?wheelL) AS ?wheels) (SAMPLE(?typeL) AS ?kind) WHERE {
    __V__ ?i wdt:P31 ?t. ?t wdt:P279* wd:Q93301.
    OPTIONAL { ?i wdt:P276 ?home. ?home rdfs:label ?homeL FILTER(LANG(?homeL) = "en") }
    BIND(COALESCE(?home, ?i) AS ?LOC)
    OPTIONAL { ?i wdt:P176 ?mk. ?mk rdfs:label ?makerL FILTER(LANG(?makerL) = "en") }
    OPTIONAL { ?t rdfs:label ?clsL FILTER(LANG(?clsL) = "en") }
    OPTIONAL { ?i wdt:P571|wdt:P1619|wdt:P729 ?made }
    OPTIONAL { ?i wdt:P137 ?op. ?op rdfs:label ?opL FILTER(LANG(?opL) = "en") }
    OPTIONAL { { ?i wdt:P2275 ?wh } UNION { ?t wdt:P2275 ?wh } ?wh rdfs:label ?wheelL FILTER(LANG(?wheelL) = "en") }
    OPTIONAL { ?t wdt:P279* ?ty. VALUES ?ty { wd:Q171043 wd:Q625151 wd:Q1414135 } ?ty rdfs:label ?typeL FILTER(LANG(?typeL) = "en") }
    ${COMMON} } GROUP BY ?i`,
};

const IDS = {
  heritage: "SELECT DISTINCT ?i WHERE { ?i wdt:P31/wdt:P279* wd:Q420962; wdt:P17 wd:Q30 }",
  museums: "SELECT DISTINCT ?i WHERE { ?i wdt:P31/wdt:P279* wd:Q18704634; wdt:P17 wd:Q30 }",
  trails: "SELECT DISTINCT ?i WHERE { ?i wdt:P31/wdt:P279* wd:Q2116321; wdt:P17 wd:Q30 }",
  stations: "SELECT DISTINCT ?i WHERE { ?i wdt:P4803 ?code }",
  stock: "SELECT DISTINCT ?i WHERE { ?i wdt:P31 ?t. ?t wdt:P279* wd:Q93301. { ?i wdt:P17 wd:Q30 } UNION { ?i wdt:P137/wdt:P17 wd:Q30 } UNION { ?i wdt:P276/wdt:P17 wd:Q30 } }",
};
async function rowsFor(cat) {
  const ids = (await sparql(IDS[cat])).map((b) => b.i.value.split("/").pop());
  const rows = [];
  for (let i = 0; i < ids.length; i += 80) {
    rows.push(...await sparql(Q[cat].replace("__V__", "VALUES ?i { " + ids.slice(i, i + 80).map((x) => "wd:" + x).join(" ") + " }")));
    await sleep(400);
  }
  return rows;
}
const year = (v) => (v ? Number(String(v).slice(0, 4)) || null : null);
const point = (v) => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(v || ""); return m ? { lng: +m[1], lat: +m[2] } : null; };
const val = (b, k) => (b[k] ? b[k].value : "");

const all = {};
const files = new Set();
for (const [cat, q] of Object.entries(Q)) {
  console.log("query", cat);
  const rows = await rowsFor(cat);
  const out = [];
  for (const b of rows) {
    const label = val(b, "label");
    if (!label || /^Q\d+$/.test(label)) continue;
    const p = point(val(b, "coord"));
    const img = val(b, "img") ? decodeURIComponent(val(b, "img").split("/Special:FilePath/")[1] || "").replace(/_/g, " ") : "";
    if (img) files.add(img);
    out.push({
      qid: val(b, "i").split("/").pop(), label, desc: val(b, "desc"), lat: p?.lat ?? null, lng: p?.lng ?? null, image: img,
      website: val(b, "web").startsWith("https://") ? val(b, "web") : "", wikipedia: val(b, "art"), state: val(b, "state"), place: val(b, "place"),
      len: b.len ? Math.round(Number(b.len.value) * 10) / 10 : null, gauge: val(b, "gauge"), opened: year(val(b, "opened")),
      founded: year(val(b, "founded")), operator: val(b, "operator"), former: val(b, "former"), code: val(b, "code"),
      architect: val(b, "architect"), style: val(b, "style"), builder: val(b, "builder"), class: val(b, "class"), year: year(val(b, "year")),
      home: val(b, "home"), wheels: val(b, "wheels"), kind: val(b, "kind"),
    });
  }
  all[cat] = out;
  console.log(" ", cat, out.length, "records,", out.filter((r) => r.image).length, "with a picture");
  await sleep(1500);
}

// Commons: license and author for each picture; keep only free licenses
const meta = {};
const list = [...files];
const strip = (h) => String(h || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
for (let i = 0; i < list.length; i += 50) {
  const titles = list.slice(i, i + 50).map((t) => "File:" + t).join("|");
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1280&titles=" + encodeURIComponent(titles);
  const j = await (await fetch(u, { headers: { "User-Agent": UA } })).json();
  const norm = Object.fromEntries((j.query.normalized || []).map((n) => [n.to, n.from]));
  for (const pg of Object.values(j.query.pages || {})) {
    const ii = pg.imageinfo?.[0];
    if (!ii) continue;
    const m = ii.extmetadata || {};
    const lic = strip(m.LicenseShortName?.value);
    const free = /^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+|CC BY(-SA)?$|CC-BY|Attribution|No restrictions|FAL)/i.test(lic) && !/NC|ND/.test(lic);
    if (!free || !/\.(jpe?g|png|webp|tiff?)$/i.test(pg.title)) continue;
    const name = pg.title.replace(/^File:/, "");
    meta[name] = { file: name, thumb: ii.thumburl || ii.url, page: ii.descriptionurl, author: strip(m.Artist?.value).slice(0, 120) || "Unknown",
      license: lic, licenseUrl: m.LicenseUrl?.value || "", width: ii.thumbwidth || ii.width, height: ii.thumbheight || ii.height };
  }
  process.stdout.write(`\r  commons ${Math.min(i + 50, list.length)}/${list.length}`);
  await sleep(300);
}
console.log("\n  free pictures:", Object.keys(meta).length, "of", list.length);
for (const [cat, rows] of Object.entries(all)) {
  for (const r of rows) if (r.image && !meta[r.image]) r.image = "";
  fs.writeFileSync(path.join(OUT, cat + ".json"), JSON.stringify(rows, null, 1));
}
fs.writeFileSync(path.join(OUT, "photos.json"), JSON.stringify(meta, null, 1));
console.log("done");
