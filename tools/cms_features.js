/* Only Trains: adds the radio scanner, light planner, switchyard game, locomotive archive fields, depot eras and spotter
   fields to the live CMS site (site 59) without rebuilding it, so edits made in the CMS stay as they are.
   Run in a browser tab signed in to cms.tenshisystems.com:
     window.OTF = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTF.raw + "tools/cms_features.js")).text())
   Progress: window.OTF_LOG; window.OTF_DONE turns true at the end. Safe to run again: everything is matched by name. */
(async () => {
  const OTF = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTF || {});
  const LOG = (window.OTF_LOG = []); window.OTF_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Only Trains features]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed after retries");
  }
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const raw = async (p) => { const r = await fetch(OTF.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = OTF.site;
  async function wd(query) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch("https://query.wikidata.org/sparql", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/sparql-results+json" }, body: "query=" + encodeURIComponent(query) });
      if (r.ok) return (await r.json()).results.bindings;
      await new Promise((res) => setTimeout(res, 5000 * (i + 1)));
    }
    throw new Error("Wikidata query failed");
  }
  const qid = (b, k) => b[k] ? b[k].value.split("/").pop() : "";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // 1. the template: the features block at the end of site.js and style.css, between markers
  async function merge(file, add, open, close) {
    const ta = (await doc("/templates/" + OTF.tpl + "?file=" + file)).querySelector("textarea");
    if (!ta) throw new Error("couldn't read " + file);
    let text = ta.value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    text = text.replace(/\s+$/, "") + "\n" + open + "\n" + add + "\n" + close + "\n";
    await api("PUT", "/api/templates/" + OTF.tpl + "/file", { path: file, text });
  }
  await merge("site.js", await raw("cms/features.js"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  await merge("style.css", await raw("cms/features.css"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  say("template: features added");

  // 1b. the site's security policy lets the pages read the FRA's data service
  { const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
    const hosts = [...new Set((st.extra_hosts || []).concat(["data.transportation.gov"]))];
    await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: hosts, report_only: !!st.report_only }); say("security: " + hosts.join(", ")); }

  // 2. content types: new fields, added after the ones already there
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const typeBy = (name) => ct.find((t) => t.name === name);
  async function addFields(name, fields) {
    const t = typeBy(name); if (!t) { say("no content type " + name); return null; }
    const have = new Set(t.fields.map((f) => f.name));
    const all = t.fields.concat(fields.filter((f) => !have.has(f.name)));
    const saved = await api("PUT", "/api/content-types/" + t.id, { name: t.name, singular: t.singular, slug: t.slug, detail_pages: t.detail_pages !== false, fields: all });
    say(name + ": " + all.length + " fields"); return saved.id || t.id;
  }
  const ERAS = ["Before 1850", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"];
  const locoT = await addFields("Locomotives", [
    { name: "builder_number", label: "Builder's number", type: "text", show: false },
    { name: "in_service", label: "Entered service", type: "text", show: false },
    { name: "retired", label: "Retired", type: "text", show: false },
    { name: "operators", label: "Operated by", type: "text", show: false },
    { name: "heritage", label: "Heritage designation", type: "text", show: false },
    { name: "history", label: "Restoration and service history", type: "rich", show: false },
  ]);
  const stationT = await addFields("Stations", [
    { name: "era", label: "Era built", type: "select", options: ERAS, filter: true, show: true },
    { name: "heritage", label: "Heritage designation", type: "text", show: false },
    { name: "picture_then", label: "Then (historic photograph)", type: "media", show: false },
    { name: "then_now", label: "Then and now", type: "rich", show: false },
  ]);
  const spotT = await addFields("Spotting locations", [
    { name: "latitude", label: "Latitude", type: "text", show: false },
    { name: "longitude", label: "Longitude", type: "text", show: false },
    { name: "you_face", label: "You face (degrees)", type: "text", show: false },
    { name: "parking", label: "Parking", type: "text", show: false },
    { name: "radio", label: "Railroad radio", type: "text", show: false },
    { name: "best_light", label: "Best light", type: "text", show: false },
  ]);

  async function entries(typeId) {
    const d = await doc("/sites/" + sid + "/content/" + typeId);
    return JSON.parse(d.querySelector("#en-data").textContent).entries || [];
  }
  const qOf = (e) => (((e.data && e.data.sources) || "").match(/wikidata\.org\/wiki\/(Q\d+)/) || [])[1] || "";
  const yearOf = (v) => (v || "").slice(0, 4).replace(/^0+/, "");
  async function save(e, data) { await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data, status: e.status || "published" }); }

  // 3. locomotives: builder's numbers, service dates, operators and designations from Wikidata (CC0)
  if (locoT) {
    const L = await entries(locoT); const qs = [...new Set(L.map(qOf).filter(Boolean))]; const F = {};
    for (let i = 0; i < qs.length; i += 150) {
      const rows = await wd(`SELECT ?i ?sn ?svc ?ret ?opLabel ?herLabel ?locLabel WHERE { VALUES ?i { ${qs.slice(i, i + 150).map((x) => "wd:" + x).join(" ")} }
        OPTIONAL { ?i wdt:P2598 ?sn } OPTIONAL { ?i wdt:P729 ?svc } OPTIONAL { ?i wdt:P730 ?ret } OPTIONAL { ?i wdt:P137 ?op }
        OPTIONAL { ?i wdt:P1435 ?her } OPTIONAL { ?i wdt:P276 ?loc } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
      for (const b of rows) {
        const f = F[qid(b, "i")] = F[qid(b, "i")] || { sn: new Set(), svc: new Set(), ret: new Set(), op: new Set(), her: new Set(), loc: new Set() };
        if (b.sn) f.sn.add(b.sn.value); if (b.svc) f.svc.add(yearOf(b.svc.value)); if (b.ret) f.ret.add(yearOf(b.ret.value));
        if (b.opLabel && !/^Q\d+$/.test(b.opLabel.value)) f.op.add(b.opLabel.value);
        if (b.herLabel && !/^Q\d+$/.test(b.herLabel.value)) f.her.add(b.herLabel.value);
        if (b.locLabel && !/^Q\d+$/.test(b.locLabel.value)) f.loc.add(b.locLabel.value);
      }
    }
    // numbers and operators over time: fleet numbers (P2802, issued by P2378) and operators (P137), with their dates
    const LIN = {};
    for (let i = 0; i < qs.length; i += 150) {
      const vals = qs.slice(i, i + 150).map((x) => "wd:" + x).join(" ");
      const nums = await wd(`SELECT ?i ?num ?byLabel ?from ?to WHERE { VALUES ?i { ${vals} } ?i p:P2802 ?st . ?st ps:P2802 ?num .
        OPTIONAL { ?st pq:P2378 ?by } OPTIONAL { ?st pq:P580 ?from } OPTIONAL { ?st pq:P582 ?to } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
      const ops = await wd(`SELECT ?i ?opLabel ?from ?to WHERE { VALUES ?i { ${vals} } ?i p:P137 ?st . ?st ps:P137 ?op .
        OPTIONAL { ?st pq:P580 ?from } OPTIONAL { ?st pq:P582 ?to } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
      const lab = (b, k) => b[k] && !/^Q\d+$/.test(b[k].value) ? b[k].value : "";
      for (const b of nums) (LIN[qid(b, "i")] = LIN[qid(b, "i")] || []).push({ num: b.num.value, rr: lab(b, "byLabel"), from: b.from ? yearOf(b.from.value) : "", to: b.to ? yearOf(b.to.value) : "" });
      for (const b of ops) { const l = LIN[qid(b, "i")] = LIN[qid(b, "i")] || []; const rr = lab(b, "opLabel"); if (rr && !l.some((x) => x.rr === rr && x.num)) l.push({ num: "", rr, from: b.from ? yearOf(b.from.value) : "", to: b.to ? yearOf(b.to.value) : "" }); }
    }
    const UNITS = [];
    let n = 0;
    await pool(L, 4, async (e) => {
      const q = qOf(e), f = F[q];
      const lin = (LIN[q] || []).filter((x, k, a) => a.findIndex((y) => y.num === x.num && y.rr === x.rr && y.from === x.from) === k).sort((a, b) => (a.from || "9999").localeCompare(b.from || "9999"));
      UNITS.push([e.slug, e.title, [...new Set([e.data.road_number || ""].concat(lin.map((x) => x.num)).filter(Boolean))].join(" "), f ? [...f.sn].join(" ") : "",
                  e.data.class || "", e.data.builder || "", e.data.year || "", [...new Set(lin.map((x) => x.rr).concat(e.data.owner ? [e.data.owner] : []).filter(Boolean))].join("; ")]);
      if (!f) return;
      const j = (s) => [...s].filter(Boolean).sort().join(", ");
      const d = Object.assign({}, e.data, { builder_number: j(f.sn), in_service: j(f.svc), retired: j(f.ret), operators: j(f.op), heritage: j(f.her) });
      const ev = [];
      if (e.data.builder || e.data.year) ev.push("<li><b>" + esc(e.data.year || "Built") + "</b> Built" + (e.data.builder ? " by " + esc(e.data.builder) : "") + (f.sn.size ? ", builder's number " + esc(j(f.sn)) : "") + ".</li>");
      if (f.svc.size) ev.push("<li><b>" + esc(j(f.svc)) + "</b> Entered service" + (f.op.size ? " with " + esc(j(f.op)) : "") + ".</li>");
      if (f.ret.size) ev.push("<li><b>" + esc(j(f.ret)) + "</b> Retired.</li>");
      if (f.her.size) ev.push("<li>Listed: " + esc(j(f.her)) + ".</li>");
      if (f.loc.size) ev.push("<li>Now at " + esc(j(f.loc)) + ".</li>");
      if (lin.length) ev.push("</ul><h3>Numbers and owners over time</h3><ul>" + lin.map((x) => "<li><b>" + esc(x.from || x.to ? (x.from || "?") + "–" + (x.to || "") : "Years not recorded") + "</b> " +
        esc(x.rr || "Railroad not recorded") + (x.num ? ", No. " + esc(x.num) : "") + "</li>").join("") + "</ul><ul>");
      d.history = ev.length ? "<ul>" + ev.join("") + '</ul><p><small>From <a href="https://www.wikidata.org/wiki/' + q + '">Wikidata ' + q + "</a> (CC0). Know more of this locomotive's story, a restoration or an overhaul? " +
        '<a href="submit.html">Add it with a source</a>.</small></p>' : "";
      const changed = ["builder_number", "in_service", "retired", "operators", "heritage", "history"].some((k) => (e.data[k] || "") !== (d[k] || ""));
      if (changed) { await save(e, d); n++; }
    });
    say("locomotives enriched: " + n + " of " + L.length + "; with lineage: " + Object.keys(LIN).length);
    await api("PUT", "/api/templates/" + OTF.tpl + "/file", { path: "units.json", text: JSON.stringify(UNITS) });
    say("unit index: " + UNITS.length);
  }

  // 4. stations: the era they were built, and heritage designations from Wikidata
  if (stationT) {
    const S = await entries(stationT); const qs = [...new Set(S.map(qOf).filter(Boolean))]; const her = {};
    for (let i = 0; i < qs.length; i += 150) {
      const rows = await wd(`SELECT ?i ?herLabel WHERE { VALUES ?i { ${qs.slice(i, i + 150).map((x) => "wd:" + x).join(" ")} } ?i wdt:P1435 ?her . SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }`);
      for (const b of rows) if (!/^Q\d+$/.test(b.herLabel.value)) (her[qid(b, "i")] = her[qid(b, "i")] || new Set()).add(b.herLabel.value);
    }
    let n = 0;
    await pool(S, 4, async (e) => {
      const y = parseInt(e.data.opened, 10);
      const era = !y ? "" : y < 1850 ? "Before 1850" : (Math.floor(y / 10) * 10) + "s";
      const h = her[qOf(e)] ? [...her[qOf(e)]].sort().join(", ") : (e.data.heritage || "");
      if ((e.data.era || "") === era && (e.data.heritage || "") === h) return;
      await save(e, Object.assign({}, e.data, { era: ERAS.includes(era) ? era : "", heritage: h })); n++;
    });
    say("stations updated: " + n + " of " + S.length);
  }

  // 5. spotting locations: coordinates from Wikidata, so the light planner fills in
  if (spotT) {
    const P = await entries(spotT); let n = 0;
    for (const e of P) {
      const q = qOf(e); if (!q || e.data.latitude) continue;
      const rows = await wd(`SELECT ?lat ?lon WHERE { wd:${q} p:P625/psv:P625 ?c . ?c wikibase:geoLatitude ?lat ; wikibase:geoLongitude ?lon . } LIMIT 1`);
      if (!rows[0]) continue;
      await save(e, Object.assign({}, e.data, { latitude: (+rows[0].lat.value).toFixed(4), longitude: (+rows[0].lon.value).toFixed(4) })); n++;
    }
    say("spotting locations with coordinates: " + n);
  }

  // 6. pages: train radio, light planner, switchyard (not in the main menu; linked from the footer and the home page)
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {};
  list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, slug) => { pages[slug || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {}));
  }
  await page("train-radio", "Train radio", [
    nb("text", { heading: "Train radio", body: "<p>Railroads talk by radio: dispatchers giving track warrants, crews calling signals, detectors reading out axle counts and temperatures. " +
      "The FCC sets aside 91 frequencies for railroads, 160.215 to 161.565 MHz, 15 kHz apart; railroaders know them as AAR channels 07 to 97. Scan the dial below, look up a channel, " +
      "then pick a state to hear the live rail feeds volunteers stream on Broadcastify.</p>" }),
    nb("html", { html: '<div class="ot-scanner"><p>The scanner needs JavaScript. Live rail feeds: <a href="https://www.broadcastify.com/listen/">Broadcastify</a>.</p></div>' }),
    nb("text", { heading: "Listening, safely and legally", body: "<ul><li><b>Listening is passive.</b> Never transmit on railroad frequencies: they carry safety-critical traffic, and transmitting needs an FCC licence.</li>" +
      "<li><b>Check your state's law</b> before using a scanner in a vehicle; some states restrict it.</li>" +
      "<li><b>What you hear isn't for the public.</b> Don't use it to chase trains, time a crossing or go near the track.</li></ul>" +
      '<p><small>Frequencies: <a href="https://www.ecfr.gov/current/title-47/chapter-I/subchapter-D/part-90/subpart-B/section-90.35">47 CFR 90.35</a>, the Industrial/Business pool table, frequencies limited to railroad use (coordinated by the Association of American Railroads). ' +
      'Live audio: <a href="https://www.broadcastify.com/">Broadcastify</a>, under its own terms.</small></p>' }),
  ], { seo_description: "Railroad radio scanner: all 91 AAR channels (160.215–161.565 MHz), a channel lookup, and live rail radio feeds by state." });
  await page("light-planner", "Light planner", [
    nb("text", { heading: "Light planner", body: "<p>Where will the sun be when the train comes? Enter a place (or use your location), a date and time, and the direction you face toward the track. " +
      "The planner works out the sun's direction and height, sunrise, sunset and the low warm light, and tells you whether the train will be front-lit, side-lit or back-lit. " +
      'Every <a href="spotting.html">spotting location</a> with coordinates has one built in.</p>' }),
    nb("html", { html: '<div class="ot-sun"><p>The light planner needs JavaScript.</p></div>' }),
  ], { seo_description: "Sun direction, sunrise, sunset and golden hour for any trackside spot, and whether the train will be front-lit." });
  await page("switchyard", "Switchyard", [
    nb("text", { heading: "Switchyard", body: "<p>You're the yardmaster. Cuts of cars roll in on the lead track, each wearing the colour of the siding it belongs on. " +
      "Throw the right switch before the head car reaches it. The timetable tightens as you go, and express cuts run faster. Three wrong sidings and the shift is over.</p>" }),
    nb("html", { html: '<div class="ot-yard"><p>The game needs JavaScript.</p></div>' }),
  ], { seo_description: "A switching puzzle: route each cut of cars to its siding before the timetable catches you." });
  await page("unit-lookup", "Unit lookup", [
    nb("text", { heading: "Unit lookup", body: "<p>Read a number off a locomotive in a photo? Type it here: the road number on the cab or nose, an old number it carried, or the builder's number from its plate. You'll see every locomotive in Only Trains that matches, with the railroads it ran for and when. Searching a reporting mark or a class works too.</p><p><small>Numbers, builder's numbers and operators come from Wikidata (CC0), including the years each number was carried where Wikidata records them.</small></p>" }),
    nb("html", { html: '<div class="ot-units"><p>The lookup needs JavaScript. Browse the <a href="locomotives.html">locomotives</a> instead.</p></div>' }),
  ], { seo_description: "Look up a locomotive by its road number, old numbers or builder's number, and see every railroad it ran for." });
  await page("crossings", "Crossings", [
    nb("text", { heading: "Grade crossings", body: "<p>Every open public and private crossing where a road meets the track at grade, from the Federal Railroad Administration's crossing inventory: the railroad, how many trains a day, the top timetable speed, the warning devices, and the railroad's emergency number. Find crossings in a town, or near you.</p>" }),
    nb("html", { html: '<div class="ot-xing"><p>The crossing search needs JavaScript. The data: <a href="https://data.transportation.gov/d/m2f8-22s6">FRA Crossing Inventory</a>.</p></div>' }),
    nb("text", { heading: "Stuck or see a problem?", body: "<p>If a vehicle is stuck on the tracks, get everyone out and away first, then call the number on the blue Emergency Notification System sign at the crossing (it names the crossing number too) and 911. If gates or lights are broken, call the same number.</p><p><small>Source: <a href=\"https://data.transportation.gov/d/m2f8-22s6\">FRA Crossing Inventory Data (Form 71), current</a>, U.S. Department of Transportation, public domain, read live. Train counts and speeds are what the railroads and states last reported; they change, and a train can come at any time from either direction.</small></p>" }),
  ], { seo_description: "Every U.S. grade crossing: railroad, trains a day, speed, warning devices and the emergency number, from the FRA crossing inventory." });
  say("pages ready");

  // 7. the home page's compact live map starts in the night view; the footer links the new pages
  if (pages.index) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages.index)).querySelector("#builder-data").textContent);
    let touched = false;
    for (const b of bd.blocks) if (b.type === "train_map" && b.data && b.data.layout === "compact" && !b.data.night) { b.data.night = true; touched = true; }
    if (touched) { await api("PATCH", "/api/pages/" + pages.index, { blocks: bd.blocks }); say("home map: night view"); }
  }
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const cols = (ch.footer && ch.footer.columns) || [];
  const tools = [{ label: "Unit lookup", link: "unit-lookup" }, { label: "Grade crossings", link: "crossings" }, { label: "Train radio", link: "train-radio" }, { label: "Light planner", link: "light-planner" }, { label: "Switchyard game", link: "switchyard" }];
  let col = cols.find((c) => c.heading === "Tools");
  if (!col) { col = { heading: "Tools", links: [] }; cols.splice(Math.min(1, cols.length), 0, col); }
  for (const t of tools) if (!col.links.some((l) => l.link === t.link)) col.links.push(t);
  ch.footer.columns = cols;
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer: Tools column");

  if (OTF.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Trains: train radio, light planner, switchyard, locomotive and depot records" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTF_DONE = true;
})().catch((e) => { (window.OTF_LOG = window.OTF_LOG || []).push("STOPPED: " + e.message); window.OTF_DONE = true; });
