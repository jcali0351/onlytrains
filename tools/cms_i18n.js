/* Only Trains in German and Japanese: switches the languages on (the CMS's languages.py), makes the translated copy of each
   main page (de-<page>.html, ja-<page>.html; the homepage de.html and ja.html) and fills it from content/i18n.json.
   Entries under "en" update the English page itself. Run in a signed-in CMS tab:
     window.OTI = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTI.raw + "tools/cms_i18n.js")).text())
   Progress: window.OTI_LOG; window.OTI_DONE. Safe to run again: each translation is refilled from the English page. */
(async () => {
  const OTI = Object.assign({ site: 59, langs: ["de", "ja"], deploy: false }, window.OTI || {});
  const LOG = (window.OTI_LOG = []); window.OTI_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[i18n]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const sid = OTI.site;
  let T = JSON.parse(await (await fetch(OTI.raw + "content/i18n.json", { cache: "no-store" })).text());
  // {{pics}}, {{countries}} … in the translations are the figures counted from the data files, written in each language's number style
  {
    const jr = async (p) => JSON.parse(await (await fetch(OTI.raw + p, { cache: "no-store" })).text());
    const meta = await jr("data/world/meta.json"), names = await jr("data/world/names.json"), cams = await jr("data/railcams.json");
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const F = { total: sum(meta.sets), pics: sum(meta.pics), pages: names.filter((x) => x[4]).length, countries: meta.pic_countries.length,
      countriesAll: Object.keys(meta.countries).filter((c) => c !== "ZZ").length, cams: cams.cams.length, camCountries: new Set(cams.cams.map((c) => c.country)).size,
      stockPics: meta.pics.stock, servicesPics: meta.pics.services, railwaysPics: meta.pics.railways, stationsPics: meta.pics.stations };
    const loc = { en: "en-US", de: "de-DE", ja: "ja-JP" };
    const sub = (v, lang) => typeof v === "string" ? v.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in F ? F[k].toLocaleString(loc[lang] || "en-US") : m)) : Array.isArray(v) ? v.map((x) => sub(x, lang)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x, lang)])) : v;
    T = Object.fromEntries(Object.entries(T).map(([slug, langs]) => [slug, slug.startsWith("_") ? langs : Object.fromEntries(Object.entries(langs).map(([lang, v]) => [lang, sub(v, lang)]))]));
  }
  await api("PUT", "/api/sites/" + sid + "/languages", { extra: OTI.langs });
  say("languages on: " + OTI.langs.join(", "));
  const pageIds = async () => {
    const list = await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text();
    const p = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { p[s || "index"] = +id; return ""; });
    return p;
  };
  let pages = await pageIds();
  const builder = async (id) => JSON.parse((await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data").textContent);
  const fill = (blocks, over) => blocks.map((b, i) => {
    const c = JSON.parse(JSON.stringify(b)); c.id = Math.random().toString(16).slice(2, 10);
    if (over && over[String(i)]) c.data = Object.assign({}, c.data, over[String(i)]);
    return c;
  });
  for (const [slug, langs] of Object.entries(T)) {
    if (slug.startsWith("_") || !pages[slug]) { if (!slug.startsWith("_")) say("no page: " + slug); continue; }
    if (langs.en) {
      const bd = await builder(pages[slug]);
      const body = { blocks: bd.blocks.map((b, i) => langs.en.blocks && langs.en.blocks[String(i)] ? Object.assign({}, b, { data: Object.assign({}, b.data, langs.en.blocks[String(i)]) }) : b) };
      if (langs.en.seo_description) body.seo_description = langs.en.seo_description;
      await api("PATCH", "/api/pages/" + pages[slug], body);
      say("updated English: " + slug);
    }
    for (const lang of OTI.langs) {
      const tr = langs[lang]; if (!tr) continue;
      const tslug = slug === "index" ? lang : lang + "-" + slug;
      if (!pages[tslug]) {
        try { await api("POST", "/api/pages/" + pages[slug] + "/translate", { lang }); } catch (e) { say("translate " + tslug + ": " + e.message.slice(0, 120)); }
        pages = await pageIds();
      }
      if (!pages[tslug]) { say("missing translation page: " + tslug); continue; }
      const en = await builder(pages[slug]);
      const body = { title: tr.title || en.page.title, blocks: fill(en.blocks, tr.blocks) };
      if (tr.seo_title) body.seo_title = tr.seo_title;
      if (tr.seo_description) body.seo_description = tr.seo_description;
      await api("PATCH", "/api/pages/" + pages[tslug], body);
      say(tslug + " filled");
    }
  }
  if (OTI.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Trains in German and Japanese" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTI_DONE = true;
})().catch((e) => { (window.OTI_LOG = window.OTI_LOG || []).push("STOPPED: " + e.message); window.OTI_DONE = true; });
