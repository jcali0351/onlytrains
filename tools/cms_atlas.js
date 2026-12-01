/* Only Trains: the rail atlas file and settings. Builds rail-places.json (stations, museums, heritage railways and
   spotting locations with their Wikidata coordinates, and every railroad's reporting marks linked to its page), puts it
   in the only-trains template, and turns on the atlas buttons on the Live map page. Run in a signed-in CMS tab:
     window.OTA = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTA.raw + "tools/cms_atlas.js")).text())  */
(async () => {
  const OTA = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTA || {});
  const LOG = (window.OTA_LOG = []); window.OTA_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Atlas]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const sid = OTA.site;
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const entries = async (name) => { const t = ct.find((x) => x.name === name); return t ? { t, list: JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || [] } : { t: null, list: [] }; };
  const qOf = (e) => (((e.data && e.data.sources) || "").match(/wikidata\.org\/wiki\/(Q\d+)/) || [])[1] || "";
  const KINDS = [["Stations", "Station"], ["Museums", "Museum"], ["Heritage railways", "Heritage railway"], ["Spotting locations", "Spotting location"]];
  const places = [], need = {};
  const codes = {};
  for (const [name, kind] of KINDS) {
    const { t, list } = await entries(name); if (!t) continue;
    for (const e of list) {
      const link = t.slug + "-" + e.slug + ".html";
      if (kind === "Station" && /^[A-Z]{3}$/.test(e.data.station_code || "")) codes[e.data.station_code] = link;   // the live map links station names here
      const lat = parseFloat(e.data.latitude), lon = parseFloat(e.data.longitude);
      if (!isNaN(lat) && !isNaN(lon)) { places.push([kind, e.title, +lat.toFixed(4), +lon.toFixed(4), link]); continue; }
      const q = qOf(e); if (q) (need[q] = need[q] || []).push([kind, e.title, link]);
    }
  }
  const qs = Object.keys(need);
  for (let i = 0; i < qs.length; i += 200) {
    const r = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json" },
      body: "query=" + encodeURIComponent(`SELECT ?i ?lat ?lon WHERE { VALUES ?i { ${qs.slice(i, i + 200).map((x) => "wd:" + x).join(" ")} } ?i p:P625/psv:P625 ?c . ?c wikibase:geoLatitude ?lat ; wikibase:geoLongitude ?lon . }`) });
    for (const b of (await r.json()).results.bindings) {
      const q = b.i.value.split("/").pop();
      for (const [kind, title, link] of need[q] || []) if (!places.some((p) => p[4] === link)) places.push([kind, title, +(+b.lat.value).toFixed(4), +(+b.lon.value).toFixed(4), link]);
    }
  }
  say("places with coordinates: " + places.length + " (" + KINDS.map(([n, k]) => k + " " + places.filter((p) => p[0] === k).length).join(", ") + ")");
  const marks = {};
  const { t: rt, list: rr } = await entries("Railroads");
  for (const e of rr) for (const m of (e.data.marks || "").split(/[,;]\s*/)) {
    const k = m.trim().toUpperCase(); if (!k) continue;
    if (!marks[k] || e.data.status === "Operating") marks[k] = { name: e.title, link: rt.slug + "-" + e.slug + ".html" };
  }
  // well-known marks Wikidata doesn't record on these companies' items
  for (const [m, n] of [["NS", "Norfolk Southern Railway"], ["AMTK", "Amtrak"], ["CSXT", "CSX Transportation"], ["KCS", "Kansas City Southern Railway"]]) {
    const e = rr.find((x) => x.title === n); if (e && !marks[m]) marks[m] = { name: e.title, link: rt.slug + "-" + e.slug + ".html" };
  }
  say("reporting marks: " + Object.keys(marks).length);
  await api("PUT", "/api/templates/" + OTA.tpl + "/file", { path: "rail-places.json", text: JSON.stringify({ places, marks, codes }) });
  // the Live map page: atlas buttons on, places file set
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages["live-map"])).querySelector("#builder-data").textContent);
  for (const b of bd.blocks) if (b.type === "train_map") { b.data = Object.assign({}, b.data, { atlas: true, places_url: "rail-places.json" }); }
  await api("PATCH", "/api/pages/" + pages["live-map"], { blocks: bd.blocks });
  say("live map: atlas on");
  if (OTA.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Rail atlas: track owners, crossings and places on the live map" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTA_DONE = true;
})().catch((e) => { (window.OTA_LOG = window.OTA_LOG || []).push("STOPPED: " + e.message); window.OTA_DONE = true; });
