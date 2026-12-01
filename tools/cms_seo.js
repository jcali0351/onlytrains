/* Only Trains content and search: applies content/seo.json (search titles, descriptions, corrections, added guide and
   FAQ blocks) to the English pages, publishes the articles in content/posts/*.json on the blog, and installs the feature
   script. Run in a signed-in CMS tab:
     window.OTS = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTS.raw + "tools/cms_seo.js")).text())
   Progress: window.OTS_LOG; window.OTS_DONE. Safe to run again: added blocks are matched by heading, posts by address. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false, posts: ["whyte-notation", "great-rail-journeys", "railcams", "shinkansen", "track-gauge", "reporting-marks"] }, window.OTS || {});
  const LOG = (window.OTS_LOG = []); window.OTS_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[seo]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.site;

  // 1. pages
  // {{pics}}, {{countries}} … in the JSON are the figures counted from the data files when this runs (as in cms_world_identity.js)
  const FIG = await (async () => {
    const meta = JSON.parse(await raw("data/world/meta.json")), names = JSON.parse(await raw("data/world/names.json")), cams = JSON.parse(await raw("data/railcams.json"));
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0), F = { total: sum(meta.sets), pics: sum(meta.pics), pages: names.filter((x) => x[4]).length,
      countries: meta.pic_countries.length, countriesAll: Object.keys(meta.countries).filter((c) => c !== "ZZ").length, cams: cams.cams.length, camCountries: new Set(cams.cams.map((c) => c.country)).size,
      stockPics: meta.pics.stock, servicesPics: meta.pics.services, railwaysPics: meta.pics.railways, stationsPics: meta.pics.stations };
    F.picsK = Math.floor(F.pics / 1000) * 1000; return F;
  })();
  const tokens = (v) => typeof v === "string" ? v.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in FIG ? FIG[k].toLocaleString("en-US") : m)) : Array.isArray(v) ? v.map(tokens) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tokens(x)])) : v;
  const S = tokens(JSON.parse(await raw("content/seo.json")));
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  let n = 0;
  for (const [slug, spec] of Object.entries(S)) {
    if (slug.startsWith("_")) continue;
    if (!pages[slug]) { say("no page: " + slug); continue; }
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages[slug])).querySelector("#builder-data").textContent);
    let blocks = bd.blocks;
    for (const [a, b] of spec.replace || []) {
      let hit = false;
      blocks = blocks.map((bl) => { const s = JSON.stringify(bl.data); if (s.includes(JSON.stringify(a).slice(1, -1))) { hit = true; return Object.assign({}, bl, { data: JSON.parse(s.split(JSON.stringify(a).slice(1, -1)).join(JSON.stringify(b).slice(1, -1))) }); } return bl; });
      if (!hit && !JSON.stringify(blocks).includes(JSON.stringify(b).slice(1, -1))) say(slug + ": text not found: " + a.slice(0, 50));
    }
    const heads = (spec.after || []).map((x) => x.data.heading);
    blocks = blocks.filter((bl) => !(bl.data && heads.includes(bl.data.heading) && (bl.type === "faq" || bl.type === "text")));
    for (const x of spec.after || []) blocks.push(nb(x.type, x.type === "faq" ? Object.assign({ intro: "", open_first: false, structured_data: true }, x.data) : x.data));
    const body = { blocks };
    if (spec.seo_title) body.seo_title = spec.seo_title;
    if (spec.seo_description) body.seo_description = spec.seo_description;
    await api("PATCH", "/api/pages/" + pages[slug], body); n++;
  }
  say("pages: " + n);

  // 2. articles
  const have = {}; for (const p of (await api("GET", "/api/sites/" + sid + "/posts")).posts || []) have[p.slug] = p;
  for (const name of O.posts) {
    const p = JSON.parse(await raw("content/posts/" + name + ".json"));
    const body = { title: p.title, slug: p.slug, excerpt: p.excerpt, body: p.body, tags: p.tags, author: "Only Trains", status: "published", cover_media_id: p.cover || null };
    if (have[p.slug]) await api("PATCH", "/api/sites/" + sid + "/posts/" + have[p.slug].id, Object.assign({}, body, { published_at: have[p.slug].published_at }));
    else await api("POST", "/api/sites/" + sid + "/posts", body);
    say("article: " + p.title);
  }

  // 3. the feature script
  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea").value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: file, text: text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n" });
  }
  say("template: features");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Content and search: page guides, FAQs, titles and descriptions, six new articles" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTS_DONE = true;
})().catch((e) => { (window.OTS_LOG = window.OTS_LOG || []).push("STOPPED: " + e.message); window.OTS_DONE = true; });
