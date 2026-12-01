/* Only Trains goes worldwide, in the live CMS site 59:
     - the World Trains Database page (world-trains.html: .ot-world) and the countries index (world-countries.html)
     - Railcams (railcams.html: .ot-cams), live railway video from YouTube
     - the live map's rail lines, trails and tracks in the site's orange (train_map line_color)
     - the template's feature code (cms/features.js and .css), the security hosts these need, menu and footer links
   Run in a signed-in CMS tab:
     window.OTW = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTW.raw + "tools/cms_world.js")).text())
   Progress: window.OTW_LOG; window.OTW_DONE. Safe to run again. */
(async () => {
  const OTW = Object.assign({ site: 59, tpl: "only-trains", deploy: false, line: "#F47F00" }, window.OTW || {});
  const LOG = (window.OTW_LOG = []); window.OTW_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[World]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  const raw = async (p) => { const r = await fetch(OTW.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = OTW.site;

  // 1. the template's feature code
  async function merge(file, add, open, close) {
    const ta = (await doc("/templates/" + OTW.tpl + "?file=" + file)).querySelector("textarea");
    if (!ta) throw new Error("couldn't read " + file);
    let text = ta.value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    text = text.replace(/\s+$/, "") + "\n" + open + "\n" + add + "\n" + close + "\n";
    await api("PUT", "/api/templates/" + OTW.tpl + "/file", { path: file, text });
  }
  await merge("site.js", await raw("cms/features.js"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  await merge("style.css", await raw("cms/features.css"), "/* OT-FEATURES START */", "/* OT-FEATURES END */");
  say("template: features");
  // the inner pages' photo banner (features.js section 11) shows the homepage hero's photos: media tagged "hero-slide"
  const slides = (((await api("GET", "/api/sites/" + sid + "/media")).items) || []).filter((m) => /(^|,)\s*hero-slide\s*(,|$)/.test(m.tags || ""))
    .map((m) => ({ src: "media/" + ((m.variants && m.variants["1600"]) || m.url).split("/").pop(), cap: m.caption || m.title || "" }));
  await api("PUT", "/api/templates/" + OTW.tpl + "/file", { path: "hero-slides.json", text: JSON.stringify(slides) });
  say("banner photos: " + slides.length);

  // 2. security: the data on GitHub, Commons pictures, YouTube's player and thumbnails
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  const hosts = [...new Set((st.extra_hosts || []).concat(["raw.githubusercontent.com", "commons.wikimedia.org", "upload.wikimedia.org", "www.youtube-nocookie.com", "i.ytimg.com"]))];
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: hosts, report_only: !!st.report_only });
  say("security: " + hosts.join(", "));

  // 3. pages
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks }, opts || {}));
    return id;
  }
  const meta = JSON.parse(await raw("data/world/meta.json"));
  // the figures the pages show: records with a photo (the search index) and the countries those come from, as in
  // tools/cms_world_identity.js; "total" (every record, with or without a photo) only where the text says so
  const total = Object.values(meta.pics || meta.sets).reduce((a, b) => a + b, 0), nc = (meta.pic_countries || Object.keys(meta.countries).filter((c) => c !== "ZZ")).length;
  const fmt = (n) => n.toLocaleString("en-US");
  await page("world-trains", "World trains", [
    nb("text", { heading: "The World Trains Database", body: "<p>" + fmt(total) + " trains, locomotives, named trains, railways, stations, heritage lines and railway museums from " + nc +
      " countries, every one with a photo. Search by name, choose a country, a type or an era, and open any record for its facts and photo. Every country has its own view: <a href=\"world-countries.html\">browse by country</a>.</p>" }),
    nb("html", { html: '<div class="ot-world"></div>' }),
  ], { in_menu: true, seo_description: "Every train class, locomotive, named train, railway company, major station, heritage railway and railway museum in the world, by country." });
  await page("world-countries", "Trains by country", [
    nb("text", { heading: "Trains by country", body: "<p>The railways of " + nc + " countries. Pick one to see its trains, railways, stations and heritage lines in the <a href=\"world-trains.html\">World Trains Database</a>. For the United States there is more: <a href=\"by-state.html\">browse by state</a>.</p>" }),
    nb("html", { html: '<div class="ot-world-countries"></div>' }),
  ], { in_menu: false, seo_description: "Railways, trains and stations of every country." });
  const cams = JSON.parse(await raw("data/railcams.json"));
  const ncam = new Set(cams.cams.map((c) => c.country)).size;
  await page("railcams", "Railcams", [
    nb("text", { heading: "Live railcams", body: "<p>" + cams.cams.length + " railway cameras streaming live from " + ncam + " countries: Shinkansen in Japan, freight across America, steam on Britain's heritage lines, Dutch and Czech stations. Choose a country, then a camera; it plays right here. Volume starts muted.</p>" }),
    nb("html", { html: '<div class="ot-cams"></div>' }),
  ], { in_menu: true, seo_description: "Live railway cameras from around the world: watch trains in Japan, the US, the UK, the Netherlands and more." });
  await page("my-trains", "My trains", [
    nb("text", { heading: "My trains", body: "<p>Your spotting log. Press <b>I’ve seen it</b> on any train, locomotive, station or railway, here or in the <a href=\"world-trains.html\">World Trains Database</a>, and it lands here, with badges for the milestones and the countries you collect. It’s kept in this browser only; nothing is sent anywhere.</p>" }),
    nb("html", { html: '<div class="ot-mytrains"></div>' }),
  ], { in_menu: false, seo_description: "Your own trainspotting log: tick off trains, stations and railways you have seen and earn badges." });
  await page("compare", "Compare trains", [
    nb("text", { heading: "Compare two trains", body: "<p>Put any two train or locomotive classes side by side: top speed, power, how many were built and when they ran. Start typing a name; " + fmt(meta.sets.stock || 0) + " classes from around the world to choose from.</p>" }),
    nb("html", { html: '<div class="ot-compare"></div>' }),
  ], { in_menu: false, seo_description: "Compare any two locomotives or train classes: speed, power, numbers built and years in service." });
  const snd = JSON.parse(await raw("data/sounds.json"));
  await page("sounds", "Sounds of the railways", [
    nb("text", { heading: "Sounds of the railways", body: "<p>" + snd.length + " recordings: horns, steam engines at work, level crossings, station announcements and the sound of the ride. Every one is freely licensed and credited, from Wikimedia Commons.</p>" }),
    nb("html", { html: '<div class="ot-sounds"></div>' }),
  ], { in_menu: false, seo_description: "Train horns, steam engines, level-crossing bells and station announcements: freely licensed railway sounds to play." });
  say("pages: world-trains, world-countries, railcams, my-trains, compare, sounds");

  // 4. the live map: rail lines, trails and tracks in orange
  // ...and every map shows Finland and Norway too
  const withNordic = (r) => [...new Set(String(r || "amtrak,brightline,via,mbta,lirr,mnr,septa").split(",").map((x) => x.trim()).filter(Boolean).concat(["finland", "norway"]))].join(",");
  if (pages["live-map"]) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages["live-map"])).querySelector("#builder-data").textContent);
    for (const b of bd.blocks) if (b.type === "train_map") b.data = Object.assign({}, b.data, { line_color: OTW.line, railroads: withNordic(b.data.railroads), atlas: true,
      places_url: b.data.places_url || "rail-places.json", cams_url: "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/railcams.json", cams_page: "railcams" });
    await api("PATCH", "/api/pages/" + pages["live-map"], { blocks: bd.blocks });
    say("live map: lines " + OTW.line);
  }
  for (const [slug, id] of Object.entries(pages)) {     // any other page with a map (the homepage's compact map)
    if (slug === "live-map") continue;
    const el = (await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data"); if (!el) continue;
    const bd = JSON.parse(el.textContent); let hit = false;
    for (const b of bd.blocks || []) if (b.type === "train_map" && (b.data.line_color !== OTW.line || b.data.railroads !== withNordic(b.data.railroads))) { b.data = Object.assign({}, b.data, { line_color: OTW.line, railroads: withNordic(b.data.railroads) }); hit = true; }
    if (hit) { await api("PATCH", "/api/pages/" + id, { blocks: bd.blocks }); say("map on " + slug + ": lines " + OTW.line); }
  }

  // 5. the homepage speaks for the whole world (only where the original wording is still there) and gets "Around the world"
  if (pages.index) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages.index)).querySelector("#builder-data").textContent);
    const rep = (s, a, b) => (typeof s === "string" && s.indexOf(a) >= 0 ? s.split(a).join(b) : s);
    for (const b of bd.blocks) {
      if (b.type === "hero") {
        b.data.kicker = rep(b.data.kicker, "The open database of American railways", "The open database of the world's railways");
        if (/maps the railways of the United States/.test(b.data.text || "")) b.data.text = "All aboard. Every track, every era, every country: from the steam giants that hauled freight over the Rockies to the Shinkansen racing past Mount Fuji, Only Trains maps the world's railways and the trains running on them right now. Explore " + fmt(total) + " trains, railways and stations from " + nc + " countries, watch live railcams, and follow passenger trains across the map in real time.";
      }
      if (b.type === "text" && b.data.heading === "What's in the record") {
        b.data.body = rep(b.data.body, "<p>Only Trains brings together the parts of American railroading that are usually scattered across museum sites, encyclopedias, photo archives and government maps.",
          "<p>Only Trains brings together the parts of railroading that are usually scattered across museum sites, encyclopedias, photo archives and government maps, from America's great union stations to the railways of " + nc + " countries.");
        if (b.data.body.indexOf("world-trains.html") < 0) b.data.body = b.data.body.replace("<ul>", '<ul><li><a href="world-trains.html"><strong>World trains</strong></a>: ' + fmt(total) + " train classes, locomotives, named trains, railways, stations and heritage lines from " + nc + ' countries, <a href="world-countries.html">country by country</a>.</li><li><a href="railcams.html"><strong>Railcams</strong></a>: live railway cameras from ' + ncam + " countries.</li>");
      }
    }
    if (!bd.blocks.some((b) => b.data && b.data.heading === "Around the world")) {
      const at = bd.blocks.findIndex((b) => b.type === "train_map");
      bd.blocks.splice(at + 1, 0, nb("text", { heading: "Around the world", body: "<p>Railways are everywhere, and so is Only Trains: <strong>" + fmt(meta.sets.stock || 0) + "</strong> train and locomotive classes, <strong>" + fmt(meta.sets.services || 0) +
        "</strong> named trains, <strong>" + fmt(meta.sets.railways || 0) + "</strong> railway companies and <strong>" + fmt(meta.sets.stations || 0) + "</strong> major stations from " + nc + " countries, from the Flying Scotsman to the Shinkansen.</p>" +
        '<p><a class="btn" href="world-trains.html">Explore the World Trains Database</a> <a class="btn" href="railcams.html">Watch live railcams</a> <a href="world-countries.html">Browse by country</a></p>' }));
    }
    if (!bd.blocks.some((b) => b.type === "html" && /ot-today/.test(b.data.html || ""))) {
      const at = bd.blocks.findIndex((b) => b.data && b.data.heading === "Around the world");
      bd.blocks.splice(at + 1, 0, nb("text", { heading: "On this day", body: "<p>Trains that entered service, railways that opened and famous trains that first ran on today's date, from the World Trains Database.</p>" }),
        nb("html", { html: '<div class="ot-today"></div>' }));
    }
    const pg = bd.page || {};
    const opts = { blocks: bd.blocks };
    if ((pg.seo_title || "").indexOf("American Railways") >= 0) opts.seo_title = pg.seo_title.replace("American Railways", "the World's Railways");
    if (/^Watch Amtrak, Brightline and commuter trains/.test(pg.seo_description || "")) opts.seo_description = "Explore the world's trains, locomotives, railways and stations from " + nc + " countries, watch live railcams, and follow trains across a live map, every record with its sources.";
    await api("PATCH", "/api/pages/" + pages.index, opts);
    say("homepage: worldwide wording and Around the world");
  }

  // 6. pages of their own for the best-known world records (data/world/famous.json from tools/world_extras.py):
  //    three collections, at most 2,000 entries each (the CMS limit), whose text search engines can read
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const famous = JSON.parse(await raw("data/world/famous.json"));
  const ERAS = ["Before 1850", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"];
  const era = (y) => !y || y > 2029 ? "" : y < 1850 ? "Before 1850" : (Math.floor(y / 10) * 10) + "s";   // planned trains (2030s) get no era
  const KINDS = { stock: "Train or locomotive class", locos: "Locomotive", services: "Named train" };
  const GROUPS = [["trains", "World trains", "World train", "world-train"], ["railways", "World railways", "World railway", "world-railway"], ["stations", "World stations", "World station", "world-station"]];
  let ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const typeSlug = {};
  for (const [g, name, singular, slug] of GROUPS) {
    const list = famous[g] || []; if (!list.length) continue;
    // a "one of a list" field holds at most 50 options: the 49 countries with the most records, then "Other countries"
    const tally = {}; for (const x of list) { const c = x.country.split(", ")[0]; if (c) tally[c] = (tally[c] || 0) + 1; }
    const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a]).slice(0, 49).map((c) => c.slice(0, 60));
    const countries = top.sort().concat(Object.keys(tally).length > 49 ? ["Other countries"] : []);
    const countryOf = (x) => { const c = (x.country.split(", ")[0] || "").slice(0, 60); return !c ? "" : top.includes(c) ? c : "Other countries"; };
    const FIELDS = [
      { name: "photo", label: "Photo", type: "link", show: false },
      { name: "photo_credit", label: "Photo credit", type: "text", show: false },
      { name: "country", label: "Country", type: "select", options: countries, filter: true, show: true },
      ...(g === "trains" ? [{ name: "kind", label: "What it is", type: "select", options: Object.values(KINDS), filter: true, show: true }] : []),
      { name: "type", label: "Type", type: "text", show: true },
      { name: "year", label: g === "railways" ? "Founded" : g === "stations" ? "Opened" : "Year", type: "text", show: true },
      { name: "era", label: "Era", type: "select", options: ERAS, filter: true, show: false },
      { name: "summary", label: "Summary", type: "textarea", show: false, required: true },
      { name: "about", label: "About", type: "rich", show: false },
      { name: "facts", label: "Facts", type: "rich", show: false },
      { name: "links", label: "Links", type: "rich", show: false },
      { name: "sources", label: "Sources", type: "rich", show: false },
    ];
    let T = ct.find((t) => t.name === name);
    const body = { name, singular, slug, detail_pages: true, fields: FIELDS };
    const saved = T ? await api("PUT", "/api/content-types/" + T.id, body) : await api("POST", "/api/sites/" + sid + "/content-types", body);
    const typeId = saved.id || T.id; typeSlug[g] = slug;
    const have = {};
    for (const e of JSON.parse((await doc("/sites/" + sid + "/content/" + typeId)).querySelector("#en-data").textContent).entries || []) have[e.slug] = e;
    let n = 0;
    await pool(list, 4, async (x) => {
      const f = x.facts || {}, file = x.img ? x.img.p.split("/").slice(2).join("/") : "";
      const lead = x.lead ? x.lead.split(/\n+/).filter(Boolean).map((p) => "<p>" + esc(p) + "</p>").join("") +
        '<p><small>From the Wikipedia article <a href="' + esc(x.w) + '">' + esc(decodeURIComponent(x.w.split("/wiki/")[1] || "").replace(/_/g, " ")) + '</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small></p>' : "";
      const d = {
        photo: file ? ("https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_")).replace(/['()!*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).slice(0, 500) : "",
        photo_credit: x.img ? [x.img.a, x.img.l].filter(Boolean).join(", ") + " via Wikimedia Commons" : "",
        country: countryOf(x), type: (x.type || "").slice(0, 300), year: x.year ? String(x.year) : "", era: era(x.year),
        summary: ((x.lead || "").split(/(?<=\.)\s+(?=[A-Z])/)[0] || (x.desc ? x.desc.charAt(0).toUpperCase() + x.desc.slice(1) + "." : x.name + ".")).slice(0, 400),
        about: lead,
        facts: Object.keys(f).length ? "<ul>" + Object.keys(f).map((k) => "<li><strong>" + esc(k) + ":</strong> " + esc(f[k]) + "</li>").join("") + (x.country ? "<li><strong>Country:</strong> " + esc(x.country) + "</li>" : "") + "</ul>" : "",
        links: "<ul>" + (x.w ? '<li><a href="' + esc(x.w) + '">Wikipedia</a></li>' : "") + (x.web ? '<li><a href="' + esc(x.web) + '" rel="nofollow">Official website</a></li>' : "") +
          (x.ll ? '<li><a href="https://www.openstreetmap.org/?mlat=' + x.ll[0] + "&amp;mlon=" + x.ll[1] + "#map=15/" + x.ll[0] + "/" + x.ll[1] + '">On the map</a></li>' : "") +
          '<li><a href="world-trains.html#set=' + x.set + "&amp;c=" + esc(x.cc[0]) + '">More from ' + esc(x.country.split(", ")[0] || "this country") + " in the World Trains Database</a></li></ul>",
        sources: '<ul><li><a href="https://www.wikidata.org/wiki/' + x.qid + '">Wikidata ' + x.qid + "</a> (CC0): the facts.</li>" + (x.lead ? '<li><a href="' + esc(x.w) + '">Wikipedia</a> (CC BY-SA 4.0): the text under About.</li>' : "") + (file ? "<li>Photo: Wikimedia Commons, credited above.</li>" : "") + "</ul>",
      };
      if (g === "trains") d.kind = KINDS[x.set] || "";
      const b = { title: x.name, slug: x.slug, data: d, status: "published" };
      if (have[x.slug]) await api("PUT", "/api/entries/" + have[x.slug].id, b); else await api("POST", "/api/content-types/" + typeId + "/entries", b);
      if (++n % 250 === 0) say(name + ": " + n);
    });
    say(name + ": " + n + " pages");
  }

  // 7. a page for every country with at least 15 records, and the country index linking to them (plain HTML: search engines read it)
  const C = JSON.parse(await raw("data/world/countries.json"));
  const SETLABEL = { stock: "Train and locomotive classes", locos: "Locomotives", services: "Named trains", railways: "Railways", stations: "Major stations", places: "Heritage railways and museums" };
  const cslug = (n) => "railways-of-" + n.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const flag = (cc) => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : "";
  const big = Object.entries(C).filter(([, v]) => Object.values(v.counts).reduce((a, b) => a + b, 0) >= 15).sort((a, b) => a[1].name.localeCompare(b[1].name));
  let cp = 0;
  await pool(big, 3, async ([cc, v]) => {
    const total = Object.values(v.counts).reduce((a, b) => a + b, 0);
    const parts = Object.keys(SETLABEL).filter((s) => v.top[s] && v.top[s].length).map((s) =>
      "<h2>" + esc(SETLABEL[s]) + " <small>(" + fmt(v.counts[s]) + ")</small></h2><ul class=\"ot-cpage\">" + v.top[s].map((r) => {
        const href = r[4] || "world-trains.html#set=" + s + "&amp;q=" + encodeURIComponent(r[1]);
        const f = r[3] ? r[3].split("/").slice(2).join("/") : "";
        return '<li><a href="' + href + '">' + (f ? '<img loading="lazy" alt="" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=330">' : "<span></span>") +
          "<b>" + esc(r[1]) + "</b>" + (r[2] ? "<small>" + r[2] + "</small>" : "") + "</a></li>";
      }).join("") + "</ul>" + (v.counts[s] > v.top[s].length ? '<p><a href="world-trains.html#set=' + s + "&amp;c=" + cc + '">All ' + fmt(v.counts[s]) + " " + esc(SETLABEL[s].toLowerCase()) + " in " + esc(v.name) + "</a></p>" : "")).join("");
    await page(cslug(v.name), "Trains and railways of " + v.name, [
      nb("text", { heading: "Trains and railways of " + v.name, body: "<p>" + fmt(total) + " records from " + esc(v.name) + " in the World Trains Database: " +
        Object.keys(SETLABEL).filter((s) => v.counts[s]).map((s) => fmt(v.counts[s]) + " " + SETLABEL[s].toLowerCase()).join(", ") + ". The best known come first; open any for its facts and photo.</p>" }),
      nb("html", { html: parts }),
    ], { in_menu: false, seo_description: "Trains, locomotives, railways, stations and heritage lines of " + v.name + ": " + fmt(total) + " records with facts and photos." });
    cp++;
  });
  const small = Object.entries(C).filter(([cc]) => !big.some(([b]) => b === cc)).sort((a, b) => a[1].name.localeCompare(b[1].name));
  await page("world-countries", "Trains by country", [
    nb("text", { heading: "Trains by country", body: "<p>The railways of " + nc + " countries. Pick one for its trains, railways, stations and heritage lines. For the United States there is more: <a href=\"by-state.html\">browse by state</a>.</p>" }),
    nb("html", { html: '<ul class="otw-cn">' + big.map(([cc, v]) => '<li><a href="' + cslug(v.name) + '.html"><span aria-hidden="true">' + flag(cc) + "</span> " + esc(v.name) + " <small>" + fmt(Object.values(v.counts).reduce((a, b) => a + b, 0)) + "</small></a></li>").join("") +
      small.map(([cc, v]) => '<li><a href="world-trains.html#c=' + cc + '"><span aria-hidden="true">' + flag(cc) + "</span> " + esc(v.name) + " <small>" + fmt(Object.values(v.counts).reduce((a, b) => a + b, 0)) + "</small></a></li>").join("") + "</ul>" }),
  ], { in_menu: false, seo_description: "Railways, trains and stations of every country." });
  say("country pages: " + cp);

  // 8. the live map's Places layer: the world's stations, heritage railways and museums too (US places stay from the US records)
  {
    const ta = (await doc("/templates/" + OTW.tpl + "?file=rail-places.json")).querySelector("textarea");
    const rp = ta && ta.value ? JSON.parse(ta.value) : { places: [], marks: {} };
    const usOnly = (rp.places || []).filter((p) => !p[5]);
    const world = JSON.parse(await raw("data/world/places-map.json")).filter((p) => p[5] !== "US");
    rp.places = usOnly.concat(world);
    await api("PUT", "/api/templates/" + OTW.tpl + "/file", { path: "rail-places.json", text: JSON.stringify(rp) });
    say("map places: " + usOnly.length + " US + " + world.length + " world");
  }

  // 9. footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  if (ch.footer && /free, open database of American railways/.test(ch.footer.about || "")) ch.footer.about = ch.footer.about.replace("free, open database of American railways", "free, open database of the world's railways, with live railcams");
  // the footer holds at most 4 columns of at most 10 links: Explore, Around the world, Tools, More
  const WORLD = [["World trains", "world-trains"], ["Trains by country", "world-countries"], ["Railcams", "railcams"], ["Compare trains", "compare"], ["Sounds", "sounds"], ["My trains", "my-trains"]];
  const by = (h) => (ch.footer.columns || []).find((c) => c.heading === h) || { links: [] };
  const notWorld = (l) => !WORLD.some((w) => w[1] === l.link);
  const moreL = by("More").links.filter(notWorld);
  ch.footer.columns = [
    { heading: "Explore", links: by("Explore").links.filter(notWorld).concat(moreL.filter((l) => /rail-trails|spotting/.test(l.link))).filter((l, i, a) => a.findIndex((x) => x.link === l.link) === i).slice(0, 10) },
    { heading: "Around the world", links: WORLD.map(([label, link]) => ({ label, link })) },
    { heading: "Tools", links: by("Tools").links.filter(notWorld).slice(0, 10) },
    { heading: "More", links: moreL.filter((l) => !/rail-trails|spotting/.test(l.link)).concat(by("Take part").links.filter(notWorld)).filter((l, i, a) => a.findIndex((x) => x.link === l.link) === i).slice(0, 10) },
  ];
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer links");
  if (OTW.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Worldwide: the World Trains Database, trains by country, live railcams, orange rail lines" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTW_DONE = true;
})().catch((e) => { (window.OTW_LOG = window.OTW_LOG || []).push("STOPPED: " + e.message); window.OTW_DONE = true; });
