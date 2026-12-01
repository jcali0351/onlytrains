/* Only Trains, phase 1: the world-railways identity, honest counts, and the lighter, steadier pages. Run in a browser tab that
   is signed in to cms.tenshisystems.com (this is how the live site is edited: its pages live in the CMS, not in this repository):
     window.OTP1 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTP1.raw + "tools/cms_world_identity.js")).text())
   Progress: window.OTP1_LOG; window.OTP1_DONE turns true at the end. Safe to run again: every step is matched by name or by
   pattern and changes only what is still out of date. Nothing is deleted.

   What it does
     1. the template: cms/features.js and cms/features.css (logo parade loads small WebP copies and only near the footer, railcam
        sentence follows the list, the header keeps its height while the menu is built)
     2. English pages: homepage (title, description, hero, "Around the world", "On this day", "What's in the record", and a
        "Featured: American railways" section), About, World trains, Trains by country, Railcams
     3. German and Japanese pages: the same numbers, written in their own number style
     4. the footer text
   Every number comes from the data files in this repository when the script runs (see the figures object below). */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTP1 || {});
  const LOG = (window.OTP1_LOG = []); window.OTP1_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Only Trains phase 1]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.site;

  // ---- the figures, counted from the data ------------------------------------------------------------------------------
  //   total       every record in the World Trains Database (data/world/meta.json, "sets")
  //   pics        records with a free photograph: these are the ones the search and the lists show (meta.json "pics" = names.json)
  //   pages       records with a page of their own (names.json, 5th column)
  //   countries   countries with at least one photographed record: the ones that have a country page (meta.json "pic_countries")
  //   countriesAll countries with any record at all, photographed or not (meta.json "countries", without the "unknown" bucket)
  //   cams, camCountries   from data/railcams.json
  const meta = JSON.parse(await raw("data/world/meta.json"));
  const names = JSON.parse(await raw("data/world/names.json"));
  const cams = JSON.parse(await raw("data/railcams.json"));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const F = {
    total: sum(meta.sets), pics: sum(meta.pics), pages: names.filter((x) => x[4]).length, countries: meta.pic_countries.length,
    countriesAll: Object.keys(meta.countries).filter((c) => c !== "ZZ").length, cams: cams.cams.length, camCountries: new Set(cams.cams.map((c) => c.country)).size,
    stockPics: meta.pics.stock, servicesPics: meta.pics.services, railwaysPics: meta.pics.railways, stationsPics: meta.pics.stations,
  };
  F.picsK = Math.floor(F.pics / 1000) * 1000;
  const loc = { en: "en-US", de: "de-DE", ja: "ja-JP" };
  const fmt = (n, lang) => Number(n).toLocaleString(loc[lang || "en"]);
  const tok = (s, lang) => String(s).replace(/\{\{(\w+)\}\}/g, (m, k) => (k in F ? fmt(F[k], lang) : m));
  say("figures: " + JSON.stringify(F));

  // ---- 1. the template ------------------------------------------------------------------------------------------------
  async function merge(file, add, open, close) {
    const ta = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea");
    if (!ta) throw new Error("couldn't read " + file);
    let text = ta.value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    text = text.replace(/\s+$/, "") + "\n" + open + "\n" + add + "\n" + close + "\n";
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: file, text });
  }
  await merge("site.js", await raw("cms/features.js"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  await merge("style.css", await raw("cms/features.css"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  say("template: features.js and features.css");

  // ---- pages ----------------------------------------------------------------------------------------------------------
  const list = await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const builder = async (slug) => JSON.parse((await doc("/sites/" + sid + "/builder/" + pages[slug])).querySelector("#builder-data").textContent);
  const deep = (v, fn) => (typeof v === "string" ? fn(v) : Array.isArray(v) ? v.map((x) => deep(x, fn)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, fn)])) : v);
  async function edit(slug, fn) {
    if (!pages[slug]) { say("no page: " + slug); return; }
    const bd = await builder(slug); const before = JSON.stringify([bd.blocks, bd.page && bd.page.seo_title, bd.page && bd.page.seo_description]);
    const opts = { blocks: bd.blocks }; fn(bd.blocks, opts, bd.page || {});
    if (JSON.stringify([opts.blocks, opts.seo_title === undefined ? (bd.page || {}).seo_title : opts.seo_title, opts.seo_description === undefined ? (bd.page || {}).seo_description : opts.seo_description]) === before) { say(slug + ": already current"); return; }
    await api("PATCH", "/api/pages/" + pages[slug], opts); say(slug + ": updated");
  }
  const byHeading = (blocks, re) => blocks.find((b) => b.data && re.test(b.data.heading || ""));
  const rep = (s, re, to) => (typeof s === "string" ? s.replace(re, to) : s);

  // ---- 2. English ------------------------------------------------------------------------------------------------------
  await edit("index", (blocks, opts, pg) => {
    const hero = blocks.find((b) => b.type === "hero");
    if (hero) {
      hero.data.kicker = "The open database of the world's railways";
      hero.data.text = tok("All aboard. Every track, every era, every country: from the steam giants that hauled freight over the Rockies to the Shinkansen racing past Mount Fuji, Only Trains maps the world's railways and the trains running on them right now. Explore {{pics}} trains, railways and stations from {{countries}} countries, watch live railcams, and follow passenger trains across the map in real time.");
    }
    opts.seo_title = "Only Trains — The Open Database of the World's Railways";
    opts.seo_description = tok("Watch passenger trains move on a live map, explore {{pics}} trains, railways and stations from {{countries}} countries with photos, and watch live railcams.");
    // "Around the world" and "On this day" after the live map (the German and Japanese homepages have them in this order)
    const at = blocks.findIndex((b) => b.type === "train_map");
    const around = byHeading(blocks, /^Around the world$/);
    const aroundBody = tok("<p>Railways are everywhere, and so is Only Trains: <strong>{{stockPics}}</strong> train and locomotive classes, <strong>{{servicesPics}}</strong> named trains, <strong>{{railwaysPics}}</strong> railway companies and <strong>{{stationsPics}}</strong> major stations from {{countries}} countries, each with a photo, from the Flying Scotsman to the Shinkansen.</p>") +
      '<p><a class="btn" href="world-trains.html">Explore the World Trains Database</a> <a class="btn" href="railcams.html">Watch live railcams</a> <a href="world-countries.html">Browse by country</a></p>';
    if (around) around.data.body = aroundBody; else blocks.splice(at + 1, 0, nb("text", { heading: "Around the world", body: aroundBody }));
    if (!byHeading(blocks, /^On this day$/)) {
      const k = blocks.findIndex((b) => b.data && b.data.heading === "Around the world");
      blocks.splice(k + 1, 0, nb("text", { heading: "On this day", body: "<p>Trains that entered service, railways that opened and famous trains that first ran on today's date, from the World Trains Database.</p>" }));
    }
    if (!blocks.some((b) => b.type === "html" && /ot-today/.test(b.data.html || ""))) {
      const k = blocks.findIndex((b) => b.data && b.data.heading === "On this day");
      blocks.splice(k + 1, 0, nb("html", { html: '<div class="ot-today"></div>' }));
    }
    const what = byHeading(blocks, /^What.s in the record$/);
    if (what) what.data.body = tok("<p>Only Trains brings together what is usually scattered across museum sites, encyclopedias, photo archives and government maps, from America's great union stations to the railways of {{countries}} countries. Every record says where its facts come from, so you can follow the trail back to the source.</p><ul>" +
      '<li><a href="world-trains.html"><strong>World trains</strong></a>: {{pics}} train classes, locomotives, named trains, railways, stations and heritage lines with photos, <a href="world-countries.html">country by country</a>. The database holds {{total}} records in all; {{pages}} have a page of their own.</li>' +
      '<li><a href="railcams.html"><strong>Railcams</strong></a>: {{cams}} live railway cameras in {{camCountries}} countries.</li>' +
      '<li><a href="locomotives.html"><strong>Locomotives</strong></a>: steam, diesel and electric engines by builder, class and year, and where the survivors can be seen today.</li>' +
      '<li><a href="heritage-railways.html"><strong>Heritage railways</strong></a>: tourist and narrow-gauge lines that still carry passengers behind historic equipment.</li>' +
      '<li><a href="stations.html"><strong>Stations</strong></a> and <a href="museums.html"><strong>museums</strong></a>, <a href="compare.html">train comparisons</a>, <a href="sounds.html">sounds</a>, <a href="lines.html">lines</a> and <a href="histories.html">histories</a>.</li></ul>');
    // the United States stays as a featured section, ahead of the American collections
    if (!byHeading(blocks, /^Featured: American railways$/)) {
      const k = blocks.findIndex((b) => b.type === "collection" || (b.data && /^Locomotives$/.test(b.data.heading || "")));
      blocks.splice(k >= 0 ? k : blocks.length, 0, nb("text", { heading: "Featured: American railways", body: '<p>Only Trains began with the railways of the United States, and the American collection is still its deepest: preserved locomotives, great union stations, heritage railways, museums and rail-trails, each record with its sources, and a live map of Amtrak, Brightline and the commuter railroads. Start with the locomotives and heritage railways below, or <a href="by-state.html">browse by state</a>.</p>' }));
    }
  });

  await edit("about", (blocks, opts) => {
    const b = blocks.find((x) => /Only Trains is a free, open database/.test((x.data || {}).body || "")) || blocks[0];
    if (!b || !b.data || typeof b.data.body !== "string") return;
    const sentence = tok("It now covers {{countries}} countries: the World Trains Database holds {{total}} records, {{pics}} of them with a free photograph (these fill the search and the lists, and {{pages}} have a page of their own), and the live railcams show {{cams}} cameras in {{camCountries}} countries.");
    b.data.body = b.data.body.replace(/It now covers \d[\d,.]* countries[^<]*?\.(?=<\/p>)/, sentence);
    if (b.data.body.indexOf(sentence) < 0) b.data.body = b.data.body.replace(/<\/p>/, " " + sentence + "</p>");
  });
  await edit("world-trains", (blocks, opts, pg) => {
    const b = byHeading(blocks, /World Trains Database/) || blocks[0];
    if (b && b.data && typeof b.data.body === "string") {
      b.data.body = b.data.body.replace(/^<p>[\d,.]+ (trains, locomotives, named trains, railways, stations, heritage lines and railway museums) from \d+ countries(?:, every one with a photo)?\./,
        tok("<p>{{pics}} $1 from {{countries}} countries, every one with a photo."));
      if (b.data.body.indexOf("About the numbers") < 0) b.data.body += tok("<p><strong>About the numbers.</strong> The database holds {{total}} records. The {{pics}} that have a free photograph are the search index: they are what the search box and the lists below show. {{pages}} of them also have a page of their own, with an introduction and every fact in full; the rest open as a card with their facts, photo and credit.</p>");
    }
    opts.seo_title = tok("World Trains Database: {{pics}} Trains, Railways and Stations with Photos");
    opts.seo_description = tok("Search {{pics}} train classes, preserved locomotives, named trains, railway companies, stations and heritage railways from {{countries}} countries, with photos.");
    for (const x of blocks) if (x.data && /^Thirty thousand trains, one place$/.test(x.data.heading || "")) x.data.heading = tok("More than {{picsK}} records, one place");
  });
  await edit("world-countries", (blocks, opts) => {
    for (const x of blocks) if (x.data && typeof x.data.body === "string") x.data.body = x.data.body.replace(/The railways of \d+ countries/, tok("The railways of {{countries}} countries"));
    opts.seo_description = tok("The railways of {{countries}} countries: train classes, locomotives, named trains, railway companies, stations and heritage lines with photos.");
  });
  await edit("railcams", (blocks) => {
    for (const x of blocks) if (x.data && typeof x.data.body === "string") x.data.body = x.data.body.replace(/\d[\d,]* railway cameras streaming live from \d+ countries/, tok("{{cams}} railway cameras streaming live from {{camCountries}} countries"));
  });

  // ---- 3. German and Japanese: the same figures, in each language's number style ----------------------------------------
  const FIX = {
    de: [[/\b\d{2}\.\d{3}\b(?=\s+(?:Züge|Baureihen|Zug))/g, () => fmt(F.pics, "de")], [/\b(?:150|132|\d{3})\s+Länder(n?)\b/g, (m, n) => fmt(F.countries, "de") + " Länder" + n], [/<strong>17\.745<\/strong>/g, () => "<strong>" + fmt(F.stockPics, "de") + "</strong>"],
      [/<strong>10\.977<\/strong>/g, () => "<strong>" + fmt(F.servicesPics, "de") + "</strong>"], [/<strong>4\.998<\/strong>/g, () => "<strong>" + fmt(F.railwaysPics, "de") + "</strong>"], [/<strong>6\.278<\/strong>/g, () => "<strong>" + fmt(F.stationsPics, "de") + "</strong>"],
      [/\belf Ländern/g, () => F.camCountries + " Ländern"]],
    ja: [[/\b\d{2},\d{3}(?=件|\s)/g, () => fmt(F.pics, "ja")], [/\b(?:150|132|\d{3})か国/g, () => F.countries + "か国"], [/<strong>17,745<\/strong>/g, () => "<strong>" + fmt(F.stockPics, "ja") + "</strong>"],
      [/<strong>10,977<\/strong>/g, () => "<strong>" + fmt(F.servicesPics, "ja") + "</strong>"], [/<strong>4,998<\/strong>/g, () => "<strong>" + fmt(F.railwaysPics, "ja") + "</strong>"], [/<strong>6,278<\/strong>/g, () => "<strong>" + fmt(F.stationsPics, "ja") + "</strong>"]],
  };
  for (const lang of ["de", "ja"]) {
    for (const slug of [lang, lang + "-world-trains", lang + "-world-countries", lang + "-about", lang + "-railcams"]) {
      await edit(slug, (blocks, opts, pg) => {
        const fix = (s) => FIX[lang].reduce((t, [re, fn]) => t.replace(re, fn), s);
        const nbks = deep(blocks, fix); blocks.splice(0, blocks.length, ...nbks);
        if (pg.seo_title) opts.seo_title = fix(pg.seo_title);
        if (pg.seo_description) opts.seo_description = fix(pg.seo_description);
      });
    }
  }

  // ---- 4. footer ------------------------------------------------------------------------------------------------------
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  if (ch.footer && /database of American railways/.test(ch.footer.about || "")) {
    ch.footer.about = ch.footer.about.replace("free, open database of American railways", "free, open database of the world's railways, with live railcams");
    await api("PUT", "/api/sites/" + sid + "/chrome", ch); say("footer text");
  } else say("footer: already current");

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "World railways identity, honest counts, lighter pages" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTP1_DONE = true;
})().catch((e) => { (window.OTP1_LOG = window.OTP1_LOG || []).push("STOPPED: " + e.message); console.error(e); window.OTP1_DONE = true; });
