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
  const total = Object.values(meta.sets).reduce((a, b) => a + b, 0), nc = Object.keys(meta.countries).filter((c) => c !== "ZZ").length;
  const fmt = (n) => n.toLocaleString("en-US");
  await page("world-trains", "World trains", [
    nb("text", { heading: "The World Trains Database", body: "<p>" + fmt(total) + " trains, locomotives, named trains, railways, stations, heritage lines and railway museums from " + nc +
      " countries. Search by name, choose a country, a type or an era, and open any record for its facts and photo. Every country has its own view: <a href=\"world-countries.html\">browse by country</a>.</p>" }),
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
  say("pages: world-trains, world-countries, railcams");

  // 4. the live map: rail lines, trails and tracks in orange
  // ...and every map shows Finland and Norway too
  const withNordic = (r) => [...new Set(String(r || "amtrak,brightline,via,mbta,lirr,mnr,septa").split(",").map((x) => x.trim()).filter(Boolean).concat(["finland", "norway"]))].join(",");
  if (pages["live-map"]) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages["live-map"])).querySelector("#builder-data").textContent);
    for (const b of bd.blocks) if (b.type === "train_map") b.data = Object.assign({}, b.data, { line_color: OTW.line, railroads: withNordic(b.data.railroads) });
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

  // 6. footer
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  if (ch.footer && /free, open database of American railways/.test(ch.footer.about || "")) ch.footer.about = ch.footer.about.replace("free, open database of American railways", "free, open database of the world's railways, with live railcams");
  const col = (ch.footer.columns || []).find((c) => c.heading === "Tools") || (ch.footer.columns || [])[0];
  for (const [label, l] of [["Railcams", "railcams"], ["Trains by country", "world-countries"], ["World trains", "world-trains"]]) if (!col.links.some((x) => x.link === l)) col.links.unshift({ label, link: l });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer links");
  if (OTW.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Worldwide: the World Trains Database, trains by country, live railcams, orange rail lines" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTW_DONE = true;
})().catch((e) => { (window.OTW_LOG = window.OTW_LOG || []).push("STOPPED: " + e.message); window.OTW_DONE = true; });
