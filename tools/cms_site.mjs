#!/usr/bin/env node
// Writes tools/cms-build.js: a script that builds (or refreshes) the Only Trains site in the Tenshi CMS
// (cms.tenshisystems.com) through its own API, from data/records, data/categories.json and data/photos.json.
// Run it in a browser tab that is signed in to the CMS:  eval(await (await fetch("<raw url of cms-build.js>")).text())
// Optional before running: window.OT = { siteId: 12, template: "atlas", deploy: true }.
// It never deletes a site. On an existing site (OT.siteId) it replaces the pages it made and adds missing content.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const rj = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const CATS = rj("data/categories.json");
const PHOTOS = Object.fromEntries(rj("data/photos.json").map((p) => [p.id, p]));
const RECS = fs.readdirSync(path.join(ROOT, "data/records")).filter((f) => f.endsWith(".json")).sort().map((f) => rj("data/records/" + f));
const STATES = { CA: "California", CO: "Colorado", DC: "District of Columbia", IL: "Illinois", MD: "Maryland", MO: "Missouri", NM: "New Mexico", NY: "New York", OR: "Oregon", PA: "Pennsylvania", UT: "Utah", WY: "Wyoming" };
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const shortLic = (l) => l.replace(/\s*\(.*\)\s*$/, "").replace("CC0 1.0 Universal", "CC0");

// one content type per category; its address is also the page that lists it
const TYPES = {
  stock: { name: "Locomotives", singular: "Locomotive", slug: "locomotives", page: "Locomotives" },
  heritage: { name: "Heritage railways", singular: "Heritage railway", slug: "heritage-railways", page: "Heritage railways" },
  stations: { name: "Stations", singular: "Station", slug: "stations", page: "Stations" },
  museums: { name: "Museums", singular: "Museum", slug: "museums", page: "Museums" },
  trails: { name: "Rail-trails", singular: "Rail-trail", slug: "rail-trails", page: "Rail-trails" },
  spotting: { name: "Spotting locations", singular: "Spotting location", slug: "spotting", page: "Spotting locations" },
  lines: { name: "Lines", singular: "Line", slug: "lines", page: "Lines" },
  histories: { name: "Histories", singular: "History", slug: "histories", page: "Histories" },
};
const RESERVED = { status: "service_status" };
function fieldsFor(key) {
  const out = [
    { name: "picture", label: "Picture", type: "media", show: true },
    { name: "summary", label: "Summary", type: "textarea", show: true, required: true },
    { name: "type", label: "Type", type: "select", options: CATS[key].types, filter: true, show: true },
    { name: "place", label: "Town or place", type: "text", show: true },
    { name: "state", label: "State", type: "text", show: true, filter: true },
  ];
  for (const a of CATS[key].attributes) {
    const t = a.type === "number" ? "number" : a.type === "enum" ? "select" : a.type === "url" ? "link" : "text";
    out.push({ name: RESERVED[a.key] || a.key, label: a.label + (a.unit ? ` (${a.unit})` : ""), type: t, show: !!a.filter || !!a.required,
      filter: !!a.filter && (t === "select" || t === "text"), ...(t === "select" ? { options: a.options } : {}) });
  }
  out.push({ name: "description", label: "Description", type: "rich", show: false });
  out.push({ name: "sources", label: "Sources", type: "rich", show: false });
  return out;
}
function entryFor(r) {
  const credit = (r.photos || [])[0] && PHOTOS[r.photos[0]];
  const desc = (r.description || "").split(/\n\n+/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("")
    + (r.category === "spotting" ? `<p><strong>Stay on public ground.</strong> Railroad tracks, yards and rights-of-way are private property and dangerous. This listing is never permission to walk the track, enter a yard, or stop on a crossing.</p>` : "")
    + (credit ? `<p><small>Photo: <a href="${esc(credit.url)}">${esc(credit.photographer || "Unknown")}</a>, ${esc(shortLic(credit.license))}, via ${esc(credit.source)}.</small></p>` : "");
  const data = { picture: r.photos?.[0] ? { photo: r.photos[0] } : "", summary: r.summary, type: r.type, place: r.locality, state: STATES[r.state] || r.state,
    description: desc, sources: `<ul>${(r.sources || []).map((s) => `<li><a href="${esc(s.url)}">${esc(s.title)}</a></li>`).join("")}</ul>` };
  for (const [k, v] of Object.entries(r.attributes || {})) data[RESERVED[k] || k] = String(v);
  return { title: r.title, slug: r.slug, cat: r.category, data };
}

const SAFETY = "Railroad tracks, yards and rights-of-way are private property and dangerous. Only Trains lists only public, legal places to see trains. It is never permission to walk the track, enter a yard, or stop on a crossing.";
const usedPhotos = new Set(["amtrak-empire-builder-at-west-glacier-station", "durango-silverton-train-on-the-highline-above-animas-river", "bo-royal-blue-train-on-thomas-viaduct"]);
for (const r of RECS) for (const p of r.photos || []) usedPhotos.add(p);
const photoList = [...usedPhotos].filter((id) => PHOTOS[id]).map((id) => ({ id, alt: id.replace(/-/g, " "), caption: `${PHOTOS[id].photographer || "Unknown"}, ${shortLic(PHOTOS[id].license)}, via ${PHOTOS[id].source}`, url: PHOTOS[id].url }));

const DATA = {
  types: Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, { ...t, fields: fieldsFor(k) }])),
  entries: RECS.map(entryFor),
  photos: photoList,
  safety: SAFETY,
  heroCredit: (() => { const p = PHOTOS["amtrak-empire-builder-at-west-glacier-station"]; return `Photo: ${p.photographer}, ${shortLic(p.license)}, via ${p.source}`; })(),
};

const script = `/* Only Trains → Tenshi CMS builder. Generated by tools/cms_site.mjs; run in a tab signed in to the CMS. */
(async () => {
  const DATA = ${JSON.stringify(DATA)};
  const OT = Object.assign({ template: "atlas", deploy: true, raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/main/" }, window.OT || {});
  const say = (m) => { console.log("[Only Trains]", m); (window.OT_LOG = window.OT_LOG || []).push(m); };
  async function api(method, url, body, form) {
    const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined), credentials: "same-origin" });
    const t = await r.text();
    if (!r.ok) throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 400));
    try { return t ? JSON.parse(t) : {}; } catch (e) { return t; }
  }
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });

  // 1. the site
  let sid = OT.siteId;
  if (!sid) {
    const r = await api("POST", "/api/sites", { name: "Only Trains", template: OT.template, subdomain: "onlytrains",
      description: "The open database of the world's railways, with a live map of the passenger trains moving right now." });
    sid = r.site.id; say("created site " + sid);
  }
  window.OT_SITE = sid;
  await api("POST", "/api/sites/" + sid + "/settings", { theme: { colors: { primary: "#1c2b3a", accent: "#c4a35a", surface: "#faf8f3", ink: "#1a1a1a" }, fonts: { heading: "oswald", body: "inter" }, radius: 4, style: "bold" } });
  say("theme set");

  // 2. pictures (from the onlytrains repository), each credited
  const media = {};
  const have = await api("GET", "/api/sites/" + sid + "/media").catch(() => ({}));
  for (const m of (have.items || have || [])) if (m && m.title) media[m.title] = m.id;
  for (const p of DATA.photos) {
    if (media[p.id]) continue;
    const blob = await (await fetch(OT.raw + "img/photos/" + p.id + ".webp")).blob();
    const fd = new FormData(); fd.append("files", new File([blob], p.id + ".webp", { type: "image/webp" }));
    const up = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!up.items || !up.items[0]) { say("photo failed: " + p.id + " " + (up.errors || []).join("; ")); continue; }
    media[p.id] = up.items[0].id;
    await api("PATCH", "/api/media/" + media[p.id], { title: p.id, alt: p.alt, caption: p.caption + " — " + p.url, category: "Only Trains" });
  }
  say("pictures: " + Object.keys(media).length);

  // 3. business data (name, tagline, description: used in the header, footer and search results)
  await api("POST", "/api/sites/" + sid + "/profile", { company: { name: "Only Trains", tagline: "The open database of the world's railways",
    description: "A free, open database of the world's railways — locomotives, stations, heritage railways, museums, rail-trails and legal places to watch trains — with a live map of the passenger trains moving right now. A public project from Tenshi Systems." },
    seo: { title: "Only Trains — The Open Database of the World's Railways", description: "Watch Amtrak, Brightline and commuter trains move live, and explore locomotives, stations, heritage railways, museums and rail-trails across the U.S." } });

  // 4. content types and entries
  const typeIds = {};
  const html = await (await fetch("/sites/" + sid + "/content")).text();
  for (const [k, t] of Object.entries(DATA.types)) {
    const m = html.match(new RegExp('/sites/' + sid + '/content/(\\\\d+)"[^>]*>\\\\s*(?:<[^>]+>\\\\s*)*' + t.name.replace(/[-]/g, "\\\\-")));
    let id = m ? +m[1] : 0;
    const body = { name: t.name, singular: t.singular, slug: t.slug, detail_pages: true, fields: t.fields };
    const saved = id ? await api("PUT", "/api/content-types/" + id, body) : await api("POST", "/api/sites/" + sid + "/content-types", body);
    typeIds[k] = saved.id;
  }
  say("content types: " + JSON.stringify(typeIds));
  for (const e of DATA.entries) {
    const data = Object.assign({}, e.data);
    data.picture = data.picture && data.picture.photo ? (media[data.picture.photo] || "") : "";
    const page = await (await fetch("/sites/" + sid + "/content/" + typeIds[e.cat])).text();
    const jm = page.match(/<script id="en-data" type="application\\/json">([\\s\\S]*?)<\\/script>/);
    const found = jm ? (JSON.parse(jm[1]).entries || []).find((x) => x.slug === e.slug) : null;
    if (found) await api("PUT", "/api/entries/" + found.id, { title: e.title, slug: e.slug, data, status: "published" });
    else await api("POST", "/api/content-types/" + typeIds[e.cat] + "/entries", { title: e.title, slug: e.slug, data, status: "published" });
  }
  say("entries: " + DATA.entries.length);

  // 5. pages
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {};
  list.replace(/data-id="(\\d+)"[\\s\\S]*?<small>\\/([a-z0-9-]*?)(?:\\.html)? ·/g, (_, id, slug) => { pages[slug || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: true }, opts || {}));
    return id;
  }
  const coll = (k, extra) => nb("collection", Object.assign({ type_id: typeIds[k], layout: "cards", columns: "3", sort: "manual", limit: 0, filters: true, search: true }, extra || {}));
  const order = [];
  order.push(await page("index", "Home", [
    nb("hero", { kicker: "The open database of the world's railways", heading: "Only Trains", text: "Lines, locomotives, stations, heritage railways and the public places they can be seen — plus every passenger train we can see moving, live.", button_text: "Open the live train map", button_link: "live-map", call_button: false, image: media["amtrak-empire-builder-at-west-glacier-station"] || "", layout: "background" }),
    nb("train_map", { heading: "Trains moving right now", intro: "Amtrak, Brightline, VIA Rail, MBTA Commuter Rail, the Long Island Rail Road and Metro-North, from each railroad's public feed. Click a train for its speed, next stop and delay.", layout: "compact", height: "medium", full_page: "live-map" }),
    nb("text", { heading: "What's in the record", body: "<p>Every record has its sources. Browse <a href=\\"locomotives.html\\">locomotives</a>, <a href=\\"heritage-railways.html\\">heritage railways</a>, <a href=\\"stations.html\\">stations</a>, <a href=\\"museums.html\\">museums</a>, <a href=\\"rail-trails.html\\">rail-trails</a>, <a href=\\"spotting.html\\">spotting locations</a>, <a href=\\"lines.html\\">lines</a> and <a href=\\"histories.html\\">railroad histories</a>.</p>" }),
    coll("stock", { heading: "Locomotives", limit: 3, search: false, filters: false }),
    coll("heritage", { heading: "Heritage railways", limit: 3, search: false, filters: false }),
    nb("cta", { heading: "Know something that belongs here?", text: "A locomotive, a heritage railway, a station history, or a legal public place to watch trains. Send it with a source and we'll review it.", button_text: "Submit a record", button_link: "submit" }),
    nb("text", { heading: "Watch from public ground", body: "<p>" + DATA.safety + " <a href=\\"safety.html\\">Safety and access</a>.</p><p><small>Header photo: " + DATA.heroCredit + ".</small></p>" }),
  ], { seo_title: "Only Trains — The Open Database of the World's Railways", seo_description: "Watch passenger trains move live and explore America's locomotives, stations, heritage railways, museums and rail-trails." }));
  order.push(await page("live-map", "Live map", [nb("train_map", { layout: "full", height: "screen" })],
    { seo_description: "Amtrak, Brightline, VIA Rail, MBTA, LIRR and Metro-North trains moving on a map in real time, with speed, next stop and delays." }));
  const menuTypes = ["stock", "heritage", "stations", "museums"];
  for (const [k, t] of Object.entries(DATA.types)) {
    order.push(await page(t.slug, t.page, [
      nb("text", { heading: t.page, body: "<p>" + ({ stock: "Locomotives and rolling stock by builder, class and year, with their status and, when preserved, where they live.", heritage: "Tourist and heritage railways that run trains for the public. Schedules and fares belong to each railway: check its own site before you go.", stations: "Passenger stations and their history. Services change: check the operators' own sites.", museums: "Railroad museums, historical societies and archives open to the public.", trails: "Officially open public trails on former railroad grades. An abandoned grade is never a walking route unless it is an official trail.", spotting: "Legal public places to watch trains: parks, official overlooks, public roads and platforms. " + DATA.safety, lines: "Railroad lines and passenger routes, with operators and owners as their sources state.", histories: "Historical railroads, companies and events, with their sources." })[k] + "</p>" }),
      coll(k),
    ], { in_menu: menuTypes.includes(k) }));
  }
  order.push(await page("safety", "Safety", [nb("text", { heading: "Watch from public ground", body:
    "<p><strong>" + DATA.safety + "</strong></p><ul><li><strong>Tracks are private property.</strong> Being on railroad tracks, bridges, tunnels or yards without permission is illegal, and it is how people get hurt.</li><li><strong>Trains can't stop or swerve.</strong> A freight train at speed can need a mile or more to stop.</li><li><strong>Any time is train time.</strong> Trains run on any track, in either direction, at any hour.</li><li><strong>Cross only at crossings,</strong> when the gates are up and the lights are off. Never stop on the tracks.</li></ul>" +
    "<h3>Spotting locations</h3><p>Every spotting location must be a public road or sidewalk, a public park, a platform open to the public, or an official overlook, and is checked by an editor before it is published.</p>" +
    "<h3>The live map is for watching, not chasing</h3><p>Positions can be minutes old. Never drive while watching it, and never use it to time a crossing.</p>" +
    "<h3>Official safety information</h3><ul><li><a href=\\"https://oli.org/\\">Operation Lifesaver</a>: “See Tracks? Think Train!”</li><li><a href=\\"https://railroads.dot.gov/\\">Federal Railroad Administration</a>: trespass prevention and crossing safety.</li></ul><p>In an emergency, call 911. To report a problem at a crossing, call the number on the blue and white Emergency Notification System sign posted there.</p>" })]));
  order.push(await page("about", "About", [nb("text", { heading: "About Only Trains", body:
    "<p>Only Trains is a free, open database of trains and railways in the United States, with a live map of the passenger trains moving right now. It is a public project from Tenshi Systems: not a railroad, not a ticket office, and not a substitute for official maps, schedules or safety information.</p>" +
    "<h3>Where the data comes from</h3><ul><li><strong>Live trains:</strong> Amtrak, Brightline and VIA Rail through the open <a href=\\"https://amtraker.com/\\">Amtraker</a> API; <a href=\\"https://www.mbta.com/developers/v3-api\\">MBTA</a> Commuter Rail; the Long Island Rail Road and Metro-North through the <a href=\\"https://api.mta.info/\\">MTA</a>'s realtime feeds. Your browser asks those feeds directly; nothing about you is sent to us. Freight railroads don't publish train positions, so only passenger trains appear.</li>" +
    "<li><strong>Maps:</strong> <a href=\\"https://openfreemap.org/\\">OpenFreeMap</a> with <a href=\\"https://www.openstreetmap.org/copyright\\">OpenStreetMap</a> data, and rail lines from <a href=\\"https://www.openrailwaymap.org/\\">OpenRailwayMap</a> (CC BY-SA).</li>" +
    "<li><strong>Records:</strong> written from public sources, listed on each record. Reference sources include the USDOT BTS North American Rail Network, the Federal Railroad Administration, Wikidata and the Library of Congress.</li>" +
    "<li><strong>Photos:</strong> public domain and openly licensed photographs from Wikimedia Commons, credited on each record and in the picture library.</li></ul>" +
    "<h3>Open data</h3><p>The records are open data under the <a href=\\"https://opendatacommons.org/licenses/odbl/1-0/\\">Open Database License</a>, with the text under CC BY 4.0. Download them as JSON from the <a href=\\"https://github.com/jcali0351/onlytrains\\">project repository</a> (data/records).</p>" })]));
  order.push(await page("submit", "Submit a record", [
    nb("text", { heading: "Submit a record", body: "<p>Know something that belongs in the public record? Tell us about it, with a source if you have one. A person reviews every submission before it is published, and every spotting location gets a safety check.</p><p><strong>We never publish</strong> directions that leave public property, photos taken from the track or through a fence, or the location of a private home.</p>" }),
    nb("contact_form", { preset: "custom", heading: "Your record", success_message: "Thank you. Your record is in the review queue; we'll write back if we have questions.", consent: true, consent_text: "This is accurate to the best of my knowledge, and its public details may be published under the Open Database License.",
      fields: [{ label: "What are you adding?", type: "select", required: true, options: "Locomotive or car, Station, Heritage railway, Museum, Rail-trail, Spotting location, Line or route, History" },
               { label: "Title", type: "text", required: true }, { label: "Town and state", type: "text", required: true },
               { label: "Description", type: "textarea", required: true }, { label: "Sources (links)", type: "textarea" },
               { label: "Name to credit", type: "text" }, { label: "Your email (private)", type: "email", required: true }] }),
  ], { in_menu: false }));
  order.push(await page("contact", "Contact", [
    nb("text", { heading: "Contact", body: "<p>Questions, corrections with a source, and reports of unsafe or wrong records. A person reads every message.</p><p><strong>Train late or cancelled?</strong> Only Trains is not a railroad: contact the railroad itself. <strong>Someone on the tracks?</strong> Call 911.</p>" }),
    nb("contact_form", { preset: "contact", heading: "Send a message" }),
  ]));
  // remove the starter pages this site doesn't use
  for (const slug of ["services", "work"]) if (pages[slug]) { await api("DELETE", "/api/pages/" + pages[slug]); delete pages[slug]; }
  const ids = Object.values(pages);
  const menuOrder = order.concat(ids.filter((i) => order.indexOf(i) < 0));
  await api("POST", "/api/sites/" + sid + "/pages/order", { ids: menuOrder }).catch((e) => say("order: " + e.message));
  say("pages: " + Object.keys(pages).join(", "));

  // 6. header and footer
  try {
    const ch = await api("GET", "/api/sites/" + sid + "/chrome");
    ch.header = Object.assign(ch.header || {}, { cta_text: "Live map", cta_link: "live-map", show_phone: false });
    ch.footer = Object.assign(ch.footer || {}, { enabled: true, about: "The open database of the world's railways. A free public project from Tenshi Systems. " + DATA.safety, show_contact: false,
      columns: [{ heading: "Explore", links: [{ label: "Live train map", link: "live-map" }, { label: "Locomotives", link: "locomotives" }, { label: "Heritage railways", link: "heritage-railways" }, { label: "Stations", link: "stations" }, { label: "Museums", link: "museums" }] },
                { heading: "More", links: [{ label: "Rail-trails", link: "rail-trails" }, { label: "Spotting locations", link: "spotting" }, { label: "Lines", link: "lines" }, { label: "Histories", link: "histories" }] },
                { heading: "Take part", links: [{ label: "Submit a record", link: "submit" }, { label: "Safety", link: "safety" }, { label: "About and sources", link: "about" }, { label: "Contact", link: "contact" }] }],
      copyright: "© {year} Tenshi Systems · Records under the ODbL · Live data from the railroads' public feeds" });
    await api("PUT", "/api/sites/" + sid + "/chrome", ch);
    say("header and footer set");
  } catch (e) { say("chrome: " + e.message); }

  // 7. publish
  if (OT.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Trains: built from the onlytrains repository" }); say("deployed: " + JSON.stringify(d.build && d.build.status) + " " + d.url); }
  return { site: sid, pages, typeIds, log: window.OT_LOG };
})();
`;
fs.writeFileSync(path.join(ROOT, "tools/cms-build.js"), script);
console.log("wrote tools/cms-build.js", (script.length / 1024).toFixed(1) + " KB", DATA.entries.length, "entries", DATA.photos.length, "photos");
