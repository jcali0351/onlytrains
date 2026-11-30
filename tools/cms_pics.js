/* Only Trains shows only records with a picture: every Collection and Site search block gets "Only entries with a
   picture" (with_picture), the live map's places, the state pages and the country pages list pictured records only.
   Entries without a picture stay published (their pages and links keep working); they are simply not listed.
   Run in a signed-in CMS tab:
     window.OTP = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTP.raw + "tools/cms_pics.js")).text())
   Progress: window.OTP_LOG; window.OTP_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTP || {});
  const LOG = (window.OTP_LOG = []); window.OTP_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[pics]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const fmt = (n) => Number(n).toLocaleString("en-US");
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const sid = O.site;
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const IMG = /commons\.wikimedia\.org\/wiki\/File:|\.(jpe?g|png|webp|gif|avif)(\?|$)/i;
  const hasPic = (t, e) => t.fields.some((f) => (f.type === "media" && e.data[f.name]) || (f.type === "link" && IMG.test(e.data[f.name] || "")));
  const entries = {};
  for (const t of ct) entries[t.name] = { t, list: (JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || []).filter((e) => (e.status || "published") === "published") };
  const pictured = (name) => (entries[name] ? entries[name].list.filter((e) => hasPic(entries[name].t, e)) : []);

  // 1. every Collection and Site search block lists only entries with a picture
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  let changed = 0;
  await pool(Object.entries(pages), 4, async ([slug, id]) => {
    const el = (await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data"); if (!el) return;
    const bd = JSON.parse(el.textContent); let hit = false;
    for (const b of bd.blocks || []) if ((b.type === "collection" || b.type === "search") && !b.data.with_picture) { b.data = Object.assign({}, b.data, { with_picture: true }); hit = true; }
    if (hit) { await api("PATCH", "/api/pages/" + id, { blocks: bd.blocks }); changed++; }
  });
  say("collection and search blocks: picture-only on " + changed + " pages");

  // 2. the live map's places: pictured US records and pictured world places
  {
    const ta = (await doc("/templates/" + O.tpl + "?file=rail-places.json")).querySelector("textarea");
    const rp = ta && ta.value ? JSON.parse(ta.value) : { places: [], marks: {} };
    const ok = new Set(); for (const name of Object.keys(entries)) for (const e of pictured(name)) ok.add(entries[name].t.slug + "-" + e.slug + ".html");
    const us = (rp.places || []).filter((p) => !p[5] && ok.has(p[4]));
    const world = JSON.parse(await raw("data/world/places-map.json")).filter((p) => p[5] !== "US");
    rp.places = us.concat(world);
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: "rail-places.json", text: JSON.stringify(rp) });
    say("map places: " + us.length + " US + " + world.length + " world (pictured only)");
  }

  // 3. the state pages, pictured records only
  const STATES = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
    "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
    "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia",
    "Washington", "West Virginia", "Wisconsin", "Wyoming"];
  const KINDS = [["Stations", "Stations"], ["Heritage railways", "Heritage railways"], ["Museums", "Museums"], ["Spotting locations", "Places to watch trains"], ["Rail-trails", "Rail-trails"], ["Locomotives", "Locomotives"]];
  const slugOf = (s) => "trains-in-" + s.toLowerCase().replace(/[^a-z]+/g, "-");
  const index = [];
  await pool(STATES, 3, async (st) => {
    const parts = [], counts = [];
    for (const [name, label] of KINDS) {
      if (!entries[name]) continue;
      const t = entries[name].t;
      const here = pictured(name).filter((e) => (e.data.state || "").trim() === st).sort((a, b) => a.title.localeCompare(b.title));
      if (!here.length) continue;
      counts.push(here.length + " " + label.toLowerCase());
      parts.push("<h3>" + esc(label) + " <small>(" + here.length + ")</small></h3><ul>" + here.map((e) => '<li><a href="' + t.slug + "-" + esc(e.slug) + '.html">' + esc(e.title) + "</a>" + (e.data.place ? " <small>" + esc(e.data.place) + "</small>" : "") + "</li>").join("") + "</ul>");
    }
    index.push([st, counts.join(", ")]);
    if (!pages[slugOf(st)]) return;
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages[slugOf(st)])).querySelector("#builder-data").textContent);
    const tb = bd.blocks.find((b) => b.type === "text"), hb = bd.blocks.find((b) => b.type === "html");
    if (tb) tb.data.body = "<p>" + (counts.length ? "Everything Only Trains shows in " + esc(st) + ": " + esc(counts.join(", ")) + "." : "Only Trains has no pictured records in " + esc(st) + " yet.") +
      " Look up <a href=\"crossings.html\">grade crossings</a> in " + esc(st) + ", listen to its <a href=\"train-radio.html\">railroad radio</a>, or see who owns the track on the <a href=\"live-map.html\">live map</a>.</p>";
    if (hb) hb.data.html = '<div class="ot-state">' + (parts.join("") || "<p>Know a station, museum or place to watch trains here, with a photo? <a href=\"submit.html\">Add it</a>.</p>") + "</div>";
    await api("PATCH", "/api/pages/" + pages[slugOf(st)], { blocks: bd.blocks });
  });
  if (pages["by-state"]) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages["by-state"])).querySelector("#builder-data").textContent);
    const hb = bd.blocks.find((b) => b.type === "html");
    index.sort((a, b) => a[0].localeCompare(b[0]));
    if (hb) { hb.data.html = '<ul class="ot-states">' + index.map(([st, c]) => '<li><a href="' + slugOf(st) + '.html">' + esc(st) + "</a>" + (c ? " <small>" + esc(c) + "</small>" : "") + "</li>").join("") + "</ul>"; await api("PATCH", "/api/pages/" + pages["by-state"], { blocks: bd.blocks }); }
  }
  say("state pages: pictured records only");

  // 4. the country pages and the country index, from countries.json (pictured records only)
  const C = JSON.parse(await raw("data/world/countries.json"));
  const SETLABEL = { stock: "Train and locomotive classes", locos: "Locomotives", services: "Named trains", railways: "Railways", stations: "Major stations", places: "Heritage railways and museums" };
  const cslug = (n) => "railways-of-" + n.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const flag = (cc) => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : "";
  const total = (v) => Object.values(v.counts).reduce((a, b) => a + b, 0);
  const withPages = Object.entries(C).filter(([, v]) => total(v) >= 15 || pages[cslug(v.name)]).sort((a, b) => a[1].name.localeCompare(b[1].name));
  await pool(withPages, 3, async ([cc, v]) => {
    const parts = Object.keys(SETLABEL).filter((s) => v.top[s] && v.top[s].length).map((s) =>
      "<h2>" + esc(SETLABEL[s]) + " <small>(" + fmt(v.counts[s]) + ")</small></h2><ul class=\"ot-cpage\">" + v.top[s].map((r) => {
        const href = r[4] || "world-trains.html#set=" + s + "&amp;q=" + encodeURIComponent(r[1]);
        const f = r[3].split("/").slice(2).join("/");
        return '<li><a href="' + href + '"><img loading="lazy" alt="" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=330"><b>' + esc(r[1]) + "</b>" + (r[2] ? "<small>" + r[2] + "</small>" : "") + "</a></li>";
      }).join("") + "</ul>" + (v.counts[s] > v.top[s].length ? '<p><a href="world-trains.html#set=' + s + "&amp;c=" + cc + '">All ' + fmt(v.counts[s]) + " " + esc(SETLABEL[s].toLowerCase()) + " in " + esc(v.name) + "</a></p>" : "")).join("");
    const slug = cslug(v.name), title = "Trains and railways of " + v.name;
    const blocks = [nb("text", { heading: title, body: "<p>" + fmt(total(v)) + " records with photos from " + esc(v.name) + " in the World Trains Database: " +
      Object.keys(SETLABEL).filter((s) => v.counts[s]).map((s) => fmt(v.counts[s]) + " " + SETLABEL[s].toLowerCase()).join(", ") + ". The best known come first; open any for its facts and photo.</p>" }), nb("html", { html: parts })];
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, { title, blocks, in_menu: false, seo_description: "Trains, locomotives, railways, stations and heritage lines of " + v.name + ": " + fmt(total(v)) + " records with photos." });
  });
  const big = withPages.filter(([, v]) => total(v) >= 15 || pages[cslug(v.name)]);
  const small = Object.entries(C).filter(([cc]) => !big.some(([b]) => b === cc)).sort((a, b) => a[1].name.localeCompare(b[1].name));
  if (pages["world-countries"]) {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages["world-countries"])).querySelector("#builder-data").textContent);
    const hb = bd.blocks.find((b) => b.type === "html");
    if (hb) { hb.data.html = '<ul class="otw-cn">' + big.map(([cc, v]) => '<li><a href="' + cslug(v.name) + '.html"><span aria-hidden="true">' + flag(cc) + "</span> " + esc(v.name) + " <small>" + fmt(total(v)) + "</small></a></li>").join("") +
      small.map(([cc, v]) => '<li><a href="world-trains.html#c=' + cc + '"><span aria-hidden="true">' + flag(cc) + "</span> " + esc(v.name) + " <small>" + fmt(total(v)) + "</small></a></li>").join("") + "</ul>"; await api("PATCH", "/api/pages/" + pages["world-countries"], { blocks: bd.blocks }); }
  }
  say("country pages: " + withPages.length + " (pictured records only)");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only records with pictures are listed across the site" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTP_DONE = true;
})().catch((e) => { (window.OTP_LOG = window.OTP_LOG || []).push("STOPPED: " + e.message); window.OTP_DONE = true; });
