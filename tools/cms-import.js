/* Only Trains: import the Wikidata records (data/wd/*.json) and their Commons photos (img/wd/*.webp) into the
   Tenshi CMS site. Run in a tab signed in to cms.tenshisystems.com:
     window.OTI = { siteId: 59, raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/" };
     eval(await (await fetch(OTI.raw + "tools/cms-import.js")).text());
   Progress is in window.OTI_LOG; it keeps running after the call returns. Safe to run again: pictures already in the
   Media Center (by title) and entries already in a content type (by slug or same title) are skipped.
   Facts come only from Wikidata (CC0); summaries are built from them. Each photo is credited with its license. */
(async () => {
  const O = Object.assign({ siteId: 59, deploy: true, only: null }, window.OTI || {});
  const LOG = (window.OTI_LOG = []);
  const say = (m) => { LOG.push(m); console.log("[import]", m); };
  window.OTI_DONE = false;
  async function api(method, url, body, form) {
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined), credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed after retries");
  }
  async function pool(items, n, fn) {
    let i = 0;
    await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { say("error: " + e.message); } } }));
  }
  const raw = (p) => fetch(O.raw + p).then((r) => { if (!r.ok) throw new Error(p + " " + r.status); return r; });
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const slugify = (s) => String(s).toLowerCase().replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  const norm = (s) => String(s).toLowerCase().replace(/[“”"()]/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const sid = O.siteId;

  // content types already made by cms-build.js
  const TYPES = { stock: "Locomotives", heritage: "Heritage railways", stations: "Stations", museums: "Museums", trails: "Rail-trails" };
  const ctHtml = await (await fetch("/sites/" + sid + "/content")).text();
  const typeId = {};
  for (const [k, name] of Object.entries(TYPES)) {
    const m = ctHtml.match(new RegExp('/sites/' + sid + '/content/(\\d+)"><b>' + name.replace(/[-]/g, "\\-") + '</b>'));
    if (m) typeId[k] = +m[1];
  }
  say("content types " + JSON.stringify(typeId));
  const existing = {};
  for (const [k, id] of Object.entries(typeId)) {
    const p = await (await fetch("/sites/" + sid + "/content/" + id)).text();
    const jm = p.match(/<script id="en-data" type="application\/json">([\s\S]*?)<\/script>/);
    existing[k] = jm ? JSON.parse(jm[1]).entries : [];
  }

  // pictures already uploaded
  const media = {};
  for (const m of (await api("GET", "/api/sites/" + sid + "/media")).items || []) if (m.title) media[m.title] = m.id;
  const photos = await (await raw("data/wd/photos.json")).json();

  // records -> entries
  const entries = [];
  for (const cat of Object.keys(TYPES)) {
    if (O.only && !O.only.includes(cat)) continue;
    if (!typeId[cat]) { say("no content type for " + cat); continue; }
    const rows = await (await raw("data/wd/" + cat + ".json")).json();
    const have = existing[cat] || [];
    const haveSlugs = new Set(have.map((e) => e.slug)), haveTitles = have.map((e) => norm(e.title));
    for (const r of rows) {
      let title = r.label;
      if (cat === "stations" && r.place && !norm(title).includes(norm(r.place))) title += " (" + r.place + ")";
      const n = norm(title);
      if (haveTitles.some((h) => h === n || (n.length > 12 && (h.startsWith(n) || n.startsWith(h))))) continue;
      const slug = slugify(title + (cat === "stations" && r.code ? " " + r.code : ""));
      if (haveSlugs.has(slug)) continue;
      haveSlugs.add(slug); haveTitles.push(n);
      entries.push({ cat, r, title, slug });
    }
  }
  say("new entries to add: " + entries.length);

  // 1. upload each picture once (3 at a time)
  const need = [...new Set(entries.map((e) => e.r.image).filter((f) => f && photos[f] && !photos[f].failed))];
  let up = 0;
  await pool(need, 3, async (file) => {
    const p = photos[file];
    if (media[p.slug]) return;
    const blob = await (await raw("img/wd/" + p.slug + ".webp")).blob();
    const fd = new FormData(); fd.append("files", new File([blob], p.slug + ".webp", { type: "image/webp" }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) { say("photo refused " + p.slug + ": " + (res.errors || []).join("; ")); return; }
    media[p.slug] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[p.slug], { title: p.slug, alt: file.replace(/\.[a-z]+$/i, "").replace(/_/g, " ").slice(0, 200),
      caption: `${p.author}, ${p.license}, via Wikimedia Commons — ${p.page}`.slice(0, 480), category: "Wikimedia Commons" });
    if (++up % 50 === 0) say("pictures uploaded: " + up + "/" + need.length);
  });
  say("pictures uploaded: " + up + " (" + need.length + " needed)");

  // 2. entries (4 at a time)
  const placeOf = (r) => [r.place && r.place !== r.state ? r.place : "", r.state].filter(Boolean).join(", ");
  function build(e) {
    const r = e.r, cat = e.cat, where = placeOf(r);
    const d = { place: r.place && r.place !== r.state ? r.place : "", state: r.state || "" };
    let summary = cap(r.desc || "");
    const facts = [];
    if (cat === "stock") {
      const cls = (/\(([^()]*?class)\)/i.exec(r.desc || "") || [])[1] || "";
      const wa = (/\b(\d-\d-\d(?:-\d)?(?:-\d)?(?:ST|T|PT|WT)?)\b/.exec(r.desc || "") || [])[1] || r.wheels || "";
      const low = (r.desc + " " + r.kind + " " + r.class).toLowerCase();
      d.type = /diesel/.test(low) ? "Diesel locomotive" : /electric/.test(low) ? "Electric locomotive" : /steam|\d-\d-\d|tender|tank locomotive|shay|cab-forward/.test(low) ? "Steam locomotive" : "";
      Object.assign(d, { builder: r.builder, class: cls, wheel_arrangement: wa, year: r.year ? String(r.year) : "", home: r.home, owner: r.operator });
      if (!summary) summary = (d.type || "Locomotive") + (r.builder ? " built by " + r.builder : "") + (r.year ? " in " + r.year : "") + ".";
      if (r.builder) facts.push("Built by " + esc(r.builder) + (r.year ? " in " + r.year : ""));
      if (r.home) facts.push("Kept at " + esc(r.home));
    } else if (cat === "stations") {
      const code = (r.code || "").toUpperCase();
      d.type = /union/i.test(r.label) ? "Union station" : "Passenger station";
      Object.assign(d, { station_code: code, services: "Amtrak", architect: r.architect, style: r.style });
      if (!summary) summary = "Amtrak station" + (where ? " in " + where : "") + ".";
      if (code) facts.push("Amtrak station code " + esc(code));
      if (r.architect) facts.push("Architect: " + esc(r.architect));
    } else if (cat === "heritage") {
      d.type = /narrow|3 ft|914|2 ft|610/i.test(r.gauge || "") ? "Narrow-gauge railway" : "Heritage railway";
      Object.assign(d, { length_miles: r.len ? String(r.len) : "", gauge: r.gauge, opened: r.opened ? String(r.opened) : "", website: r.website });
      if (!summary) summary = "Heritage railway" + (where ? " in " + where : "") + ".";
      if (r.len) facts.push("About " + r.len + " miles long");
      if (r.gauge) facts.push(esc(cap(r.gauge)));
    } else if (cat === "museums") {
      d.type = "Railroad museum";
      Object.assign(d, { operated_by: r.operator, founded: r.founded ? String(r.founded) : "", website: r.website });
      if (!summary) summary = "Railroad museum" + (where ? " in " + where : "") + ".";
      if (r.founded) facts.push("Founded " + r.founded);
    } else if (cat === "trails") {
      d.type = "Rail-trail";
      Object.assign(d, { length_miles: r.len ? String(r.len) : "", former_railroad: r.former, managed_by: r.operator, website: r.website });
      if (!summary) summary = "Rail-trail" + (where ? " in " + where : "") + ".";
      if (r.len) facts.push("About " + r.len + " miles long");
    }
    if (where && !norm(summary).includes(norm(r.state || "zzz"))) summary = summary.replace(/\.?$/, "") + ", " + where + ".";
    else summary = summary.replace(/\.?$/, ".");
    d.summary = summary.slice(0, 7900);
    const p = r.image && photos[r.image];
    d.picture = p && media[p.slug] ? String(media[p.slug]) : "";
    d.description = (facts.length ? "<p>" + facts.join(". ") + ".</p>" : "")
      + (cat === "trails" ? "<p>Check the managing agency for trail conditions and closures.</p>" : "")
      + (r.wikipedia ? `<p>Read the full history on <a href="${esc(r.wikipedia)}">Wikipedia</a>.</p>` : "")
      + (p && d.picture ? `<p><small>Photo: ${esc(p.author)}, <a href="${esc(p.licenseUrl || p.page)}">${esc(p.license)}</a>, via <a href="${esc(p.page)}">Wikimedia Commons</a>.</small></p>` : "")
      + `<p><small>Facts from <a href="https://www.wikidata.org/wiki/${r.qid}">Wikidata</a> (CC0). Corrections with a source are welcome.</small></p>`;
    d.sources = "<ul>" + [r.wikipedia && `<li><a href="${esc(r.wikipedia)}">Wikipedia: ${esc(r.label)}</a></li>`, `<li><a href="https://www.wikidata.org/wiki/${r.qid}">Wikidata: ${r.qid}</a></li>`,
      r.website && `<li><a href="${esc(r.website)}">Official website</a></li>`].filter(Boolean).join("") + "</ul>";
    for (const k of Object.keys(d)) if (d[k] == null) d[k] = "";
    return { title: e.title.slice(0, 200), slug: e.slug, data: d, status: "published" };
  }
  let made = 0;
  await pool(entries, 4, async (e) => {
    const body = build(e);
    try { await api("POST", "/api/content-types/" + typeId[e.cat] + "/entries", body); }
    catch (err) {          // a value a field refused (e.g. a website that isn't https): drop optional fields and try once more
      for (const k of ["website", "year", "opened", "founded", "length_miles"]) body.data[k] = "";
      await api("POST", "/api/content-types/" + typeId[e.cat] + "/entries", body);
    }
    if (++made % 100 === 0) say("entries: " + made + "/" + entries.length);
  });
  say("entries added: " + made);

  if (O.deploy) {
    const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Imported " + made + " records from Wikidata with Commons photos" });
    say("deployed: " + (d.build && d.build.status) + " " + (d.build && d.build.log || "").slice(0, 120));
  }
  window.OTI_DONE = true;
})().catch((e) => { (window.OTI_LOG = window.OTI_LOG || []).push("STOPPED: " + e.message); window.OTI_DONE = true; });
