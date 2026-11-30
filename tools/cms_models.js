/* Only Trains stage 2: model trains (data/model-trains.json from tools/model_trains.py) into the live CMS site 59:
   "Model train makers" and "Model scales" content types, each with a page per maker or scale, and a "Model trains" page
   in the menu. Run in a signed-in CMS tab:
     window.OTM = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTM.raw + "tools/cms_models.js")).text())
   Progress: window.OTM_LOG; window.OTM_DONE. Safe to run again. */
(async () => {
  const OTM = Object.assign({ site: 59, deploy: false }, window.OTM || {});
  const LOG = (window.OTM_LOG = []); window.OTM_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Model trains]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body, form) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : H, body: form || (body ? JSON.stringify(body) : undefined), credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed");
  }
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = OTM.site;
  const D = await (await fetch(OTM.raw + "data/model-trains.json", { cache: "no-store" })).json();
  say(D.makers.length + " makers, " + D.scales.length + " scales");
  const WPL = '<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>';
  const about = (x) => x.lead ? "<p>" + esc(x.lead) + '</p><p><small>From the Wikipedia article <a href="' + esc(x.article) + '">' + esc(decodeURIComponent((x.article.split("/wiki/")[1] || "")).replace(/_/g, " ")) + "</a>, licensed " + WPL + ".</small></p>" : "";
  const credit = (c, what) => c ? "<li>" + what + ": " + esc(c.artist || "Unknown") + ", " + (c.license_url ? '<a href="' + esc(c.license_url) + '">' + esc(c.license) + "</a>" : esc(c.license)) + ', via <a href="' + esc(c.page) + '">Wikimedia Commons</a></li>' : "";
  const ratio = (r) => (r || "").split(", ").map((x) => x.replace(/\.0$/, "")).join(", ");

  // pictures
  const media = {};
  for (const m of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (m.title) media[m.title] = m.id;
  const ups = [];
  for (const m of D.makers) { if (m.logo) ups.push(["mm-" + m.slug + "-logo", m.logo, m.name + " logo", "image/png"]); if (m.picture) ups.push(["mm-" + m.slug, m.picture, m.name, "image/webp"]); }
  for (const s of D.scales) if (s.picture) ups.push(["ms-" + s.slug, s.picture, s.name + " model", "image/webp"]);
  await pool(ups.filter((u) => !media[u[0]]), 3, async ([title, c, alt, type]) => {
    const fd = new FormData(); fd.append("files", new File([await (await fetch(OTM.raw + c.file)).blob()], c.file.split("/").pop(), { type }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) return;
    media[title] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[title], { title, alt: alt.slice(0, 280), caption: (c.artist + ", " + c.license + ", via Wikimedia Commons — " + c.page).slice(0, 480), category: "Model trains", tags: "model trains" });
  });
  say("pictures: " + ups.length);

  // content types
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  async function type(name, singular, slug, fields) {
    const T = ct.find((t) => t.name === name); const b = { name, singular, slug, detail_pages: true, fields };
    const s = T ? await api("PUT", "/api/content-types/" + T.id, b) : await api("POST", "/api/sites/" + sid + "/content-types", b); return s.id || T.id;
  }
  const countries = [...new Set(D.makers.map((m) => (m.country || "").split(", ")[0]).filter(Boolean))].sort();
  const SC = ["Z", "N", "TT", "HO", "OO", "S", "O", "G", "1", "Large", "T"];
  const makerT = await type("Model train makers", "Model train maker", "model-makers", [
    { name: "picture", label: "Picture", type: "media", show: true }, { name: "logo", label: "Logo", type: "media", show: false },
    { name: "country", label: "Country", type: "select", options: countries, filter: true, show: true },
    { name: "status", label: "Status", type: "select", options: ["In business", "Closed"], filter: true, show: true },
    { name: "scales", label: "Scales", type: "text", show: true }, { name: "founded", label: "Founded", type: "text", show: true }, { name: "ended", label: "Closed", type: "text", show: false },
    { name: "hq", label: "Headquarters", type: "text", show: false }, { name: "parent", label: "Part of", type: "text", show: false }, { name: "website", label: "Website", type: "link", show: false },
    { name: "summary", label: "Summary", type: "textarea", show: false, required: true }, { name: "about", label: "About", type: "rich", show: false },
    { name: "credits", label: "Picture credits", type: "rich", show: false }, { name: "sources", label: "Sources", type: "rich", show: false }]);
  const scaleT = await type("Model scales", "Model scale", "model-scales", [
    { name: "picture", label: "Picture", type: "media", show: true }, { name: "ratio", label: "Ratio", type: "text", show: true },
    { name: "summary", label: "Summary", type: "textarea", show: false, required: true }, { name: "about", label: "About", type: "rich", show: false },
    { name: "makers", label: "Makers in Only Trains working in this scale", type: "rich", show: false },
    { name: "credits", label: "Picture credits", type: "rich", show: false }, { name: "sources", label: "Sources", type: "rich", show: false }]);
  say("types " + makerT + ", " + scaleT);

  async function upsert(typeId, list) {
    const have = {}; for (const e of JSON.parse((await doc("/sites/" + sid + "/content/" + typeId)).querySelector("#en-data").textContent).entries || []) have[e.slug] = e.id;
    await pool(list, 4, async (b) => { if (have[b.slug]) await api("PUT", "/api/entries/" + have[b.slug], b); else await api("POST", "/api/content-types/" + typeId + "/entries", b); });
  }
  const sumOf = (x, fallback) => (x.lead.split(/(?<=\.)\s+(?=[A-Z])/)[0] || x.desc || fallback).slice(0, 400);
  const src = (x, what) => "<ul>" + (x.qid ? '<li><a href="https://www.wikidata.org/wiki/' + x.qid + '">Wikidata ' + x.qid + "</a> (CC0): " + what + ".</li>" : "") + (x.article ? '<li><a href="' + esc(x.article) + '">Wikipedia</a> (CC BY-SA 4.0): the text under About' + (what.includes("scales") ? "" : "") + ".</li>" : "") + "</ul>";
  await upsert(makerT, D.makers.map((m) => ({ title: m.name, slug: m.slug, status: "published", data: {
    picture: String(media["mm-" + m.slug] || media["mm-" + m.slug + "-logo"] || ""), logo: String(media["mm-" + m.slug] && media["mm-" + m.slug + "-logo"] ? media["mm-" + m.slug + "-logo"] : ""),
    country: (m.country || "").split(", ")[0], status: m.ended ? "Closed" : "In business", scales: m.scales.join(", "), founded: m.founded, ended: m.ended, hq: m.hq, parent: m.parent, website: m.website || "",
    summary: sumOf(m, m.name + ", a maker of model trains."), about: about(m) + (m.scales.length ? "<p><small>Scales listed are the ones its Wikipedia introduction names; a maker may also work in others.</small></p>" : ""),
    credits: (m.logo || m.picture) ? "<ul>" + credit(m.picture, "Picture") + credit(m.logo, "Logo") + "</ul>" : "", sources: src(m, "founding and closing years, country, headquarters, parent company and website") } })));
  say("makers saved");
  const key = (n) => { const m = n.match(/^(H0|HO|OO|TT|Z|N|S|O|G|T|1)\b/); return m ? { H0: "HO" }[m[1]] || m[1] : ""; };
  await upsert(scaleT, D.scales.map((s) => { const k = key(s.name); const ms = k ? D.makers.filter((m) => m.scales.includes(k)) : [];
    return { title: s.name, slug: s.slug, status: "published", data: {
      picture: String(media["ms-" + s.slug] || ""), ratio: ratio(s.ratio), summary: sumOf(s, s.name + ", a rail transport modelling scale" + (s.ratio ? " of " + ratio(s.ratio) : "") + "."), about: about(s),
      makers: ms.length ? "<ul>" + ms.map((m) => '<li><a href="model-makers-' + esc(m.slug) + '.html">' + esc(m.name) + "</a></li>").join("") + "</ul>" : "",
      credits: s.picture ? "<ul>" + credit(s.picture, "Picture") + "</ul>" : "", sources: src(s, "the scale's ratio") } }; }));
  say("scales saved");

  // the Model trains page and links
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const blocks = [
    nb("text", { heading: "Model trains", body: "<p>The other half of railroading: the companies that build trains in miniature and the scales they build them in. " + D.makers.length + " makers and brands, from Märklin and Lionel to Kato and Bachmann, with when and where each was founded and the scales it works in, and " + D.scales.length + " modelling scales, from Z at 1:220 to the garden-railway G scale, with their ratios.</p><p><small>Facts from Wikidata (CC0), descriptions from Wikipedia (CC BY-SA 4.0), logos and pictures from Wikimedia Commons, each credited on its page.</small></p>" }),
    nb("collection", { type_id: scaleT, heading: "Scales and gauges", layout: "cards", columns: "4", sort: "title", limit: 0, filters: false, search: true }),
    nb("collection", { type_id: makerT, heading: "Makers and brands", layout: "cards", columns: "4", sort: "title", limit: 0, filters: true, search: true }),
  ];
  let pid = pages["model-trains"];
  if (!pid) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title: "Model trains", slug: "model-trains" }); pid = r.id; }
  await api("PATCH", "/api/pages/" + pid, { title: "Model trains", blocks, in_menu: true, seo_description: "Every model train maker and brand, and every modelling scale from Z to G, with ratios, history and the scales each maker builds in." });
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (ch.footer.columns || []).find((c) => (c.links || []).some((l) => l.link === "railroads" || l.link === "locomotives")) || (ch.footer.columns || [])[0];
  if (col && !col.links.some((l) => l.link === "model-trains")) { col.links.push({ label: "Model trains", link: "model-trains" }); await api("PUT", "/api/sites/" + sid + "/chrome", ch); }
  say("page ready");
  if (OTM.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Model trains: makers, brands and scales" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTM_DONE = true;
})().catch((e) => { (window.OTM_LOG = window.OTM_LOG || []).push("STOPPED: " + e.message); window.OTM_DONE = true; });
