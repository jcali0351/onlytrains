/* Only Trains: the Railroads database (data/railroads.json from tools/wd_railroads.py) into the live CMS site 59:
   a "Railroads" content type with a page each, the train photo and logo as pictures, a Railroads page in the menu,
   and on every railroad's page links to the locomotives in Only Trains that belonged to it. Run in a signed-in CMS tab:
     window.OTR = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTR.raw + "tools/cms_railroads.js")).text())
   Progress: window.OTR_LOG; window.OTR_DONE turns true at the end. Safe to run again (matched by slug and title). */
(async () => {
  const OTR = Object.assign({ site: 59, deploy: false }, window.OTR || {});
  const LOG = (window.OTR_LOG = []); window.OTR_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Railroads]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body, form) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : H, body: form || (body ? JSON.stringify(body) : undefined), credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed after retries");
  }
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = OTR.site;
  const data = await (await fetch(OTR.raw + "data/railroads.json", { cache: "no-store" })).json();
  const RR = data.railroads; say(RR.length + " railroads");

  // 1. pictures: each train photo and logo, uploaded once (matched by title), credited
  const media = {};
  for (const m of ((await api("GET", "/api/sites/" + sid + "/media")).items || [])) if (m.title) media[m.title] = m.id;
  const ups = [];
  for (const r of RR) {
    if (r.train) ups.push({ title: "rr-" + r.slug + "-train", path: r.train.file, alt: "A " + r.name + " train", credit: r.train, type: "image/webp" });
    if (r.logo) ups.push({ title: "rr-" + r.slug + "-logo", path: r.logo.file, alt: r.name + " logo", credit: r.logo, type: "image/png" });
  }
  let up = 0;
  await pool(ups.filter((u) => !media[u.title]), 3, async (u) => {
    const blob = await (await fetch(OTR.raw + u.path)).blob();
    const fd = new FormData(); fd.append("files", new File([blob], u.path.split("/").pop(), { type: u.type }));
    const res = await api("POST", "/api/sites/" + sid + "/media", null, fd);
    if (!res.items || !res.items[0]) { say("refused " + u.title); return; }
    media[u.title] = res.items[0].id;
    await api("PATCH", "/api/media/" + media[u.title], { title: u.title, alt: u.alt.slice(0, 280), caption: (u.credit.artist + ", " + u.credit.license + ", via Wikimedia Commons — " + u.credit.page).slice(0, 480), category: "Railroads", tags: "railroads" });
    if (++up % 50 === 0) say("pictures uploaded: " + up);
  });
  say("pictures: " + ups.length);

  // 2. the content type
  const ERAS = ["Before 1850", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"];
  const FIELDS = [
    { name: "picture", label: "Picture", type: "media", show: true },
    { name: "logo", label: "Logo", type: "media", show: false },
    { name: "status", label: "Status", type: "select", options: ["Operating", "Former"], filter: true, show: true },
    { name: "era", label: "Founded in", type: "select", options: ERAS, filter: true, show: false },
    { name: "marks", label: "Reporting marks", type: "text", show: true },
    { name: "founded", label: "Founded", type: "text", show: true },
    { name: "ended", label: "Ended", type: "text", show: true },
    { name: "hq", label: "Headquarters", type: "text", show: false },
    { name: "gauge", label: "Track gauge", type: "text", show: false },
    { name: "owner", label: "Owned by", type: "text", show: false },
    { name: "predecessors", label: "Predecessors", type: "text", show: false },
    { name: "successors", label: "Became part of", type: "text", show: false },
    { name: "website", label: "Website", type: "link", show: false },
    { name: "summary", label: "Summary", type: "textarea", show: false, required: true },
    { name: "about", label: "About", type: "rich", show: false },
    { name: "locomotives", label: "Locomotives in Only Trains", type: "rich", show: false },
    { name: "credits", label: "Picture credits", type: "rich", show: false },
    { name: "sources", label: "Sources", type: "rich", show: false },
  ];
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  let T = ct.find((t) => t.name === "Railroads");
  const body = { name: "Railroads", singular: "Railroad", slug: "railroads", detail_pages: true, fields: FIELDS };
  const saved = T ? await api("PUT", "/api/content-types/" + T.id, body) : await api("POST", "/api/sites/" + sid + "/content-types", body);
  const typeId = saved.id || T.id; say("content type " + typeId);

  // 3. which locomotives in Only Trains ran on which railroad (by the road name at the start of the locomotive's title, or its owner)
  const locoT = ct.find((t) => t.name === "Locomotives");
  const locos = locoT ? JSON.parse((await doc("/sites/" + sid + "/content/" + locoT.id)).querySelector("#en-data").textContent).entries || [] : [];
  const base = (n) => n.replace(/\s*\(.*?\)\s*/g, " ").replace(/\b(Railroad|Railway|Rail Road|Railroad Company|Railway Company|Company|Corporation|Lines|System|Co\.|Inc\.?)\b\.?/gi, "").replace(/[,.]+$/, "").replace(/\s+/g, " ").trim().toLowerCase();
  const locoFor = (r) => {
    const b = base(r.name); if (b.length < 5) return [];
    return locos.filter((e) => { const t = e.title.toLowerCase(), o = (e.data.owner || "").toLowerCase(); return t.startsWith(b + " ") || base(o) === b; }).slice(0, 40);
  };

  // 4. entries
  const have = {};
  for (const e of JSON.parse((await doc("/sites/" + sid + "/content/" + typeId)).querySelector("#en-data").textContent).entries || []) have[e.slug] = e;
  const credit = (c, what) => c ? "<li>" + what + ": " + esc(c.artist || "Unknown") + ", " + (c.license_url ? '<a href="' + esc(c.license_url) + '">' + esc(c.license) + "</a>" : esc(c.license)) + ', via <a href="' + esc(c.page) + '">Wikimedia Commons</a></li>' : "";
  let n = 0, linked = 0;
  await pool(RR, 4, async (r) => {
    const y = parseInt(r.founded, 10);
    const ls = locoFor(r); if (ls.length) linked++;
    const train = media["rr-" + r.slug + "-train"], logo = media["rr-" + r.slug + "-logo"];
    const summary = (r.lead.split(/(?<=\.)\s+(?=[A-Z])/)[0] || r.desc || r.name + ", a railroad of the United States.").slice(0, 400);
    const d = {
      picture: String(train || logo || ""), logo: String(train && logo ? logo : ""), status: r.ended ? "Former" : "Operating",
      era: !y ? "" : y < 1850 ? "Before 1850" : (Math.floor(y / 10) * 10) + "s", marks: r.marks, founded: r.founded, ended: r.ended, hq: r.hq, gauge: r.gauge, owner: r.owner,
      predecessors: (r.predecessors || []).join(", "), successors: (r.successors || []).join(", "), website: r.website || "", summary,
      about: r.lead ? r.lead.split(/\n+/).map((p) => "<p>" + esc(p) + "</p>").join("") + '<p><small>From the Wikipedia article <a href="' + esc(r.article) + '">' + esc(decodeURIComponent(r.article.split("/wiki/")[1] || "").replace(/_/g, " ")) + '</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small></p>' : "",
      locomotives: ls.length ? "<ul>" + ls.map((e) => '<li><a href="locomotives-' + esc(e.slug) + '.html">' + esc(e.title) + "</a></li>").join("") + "</ul>" : "",
      credits: (r.train || r.logo) ? "<ul>" + credit(r.train, "Train photo") + credit(r.logo, "Logo") + "</ul>" + (r.train && r.train.desc ? "<p><small>" + esc(r.train.desc.slice(0, 240)) + "</small></p>" : "") : "",
      sources: '<ul><li><a href="https://www.wikidata.org/wiki/' + r.qid + '">Wikidata ' + r.qid + "</a> (CC0): dates, headquarters, reporting marks, gauge, predecessors and successors.</li>" + (r.article ? '<li><a href="' + esc(r.article) + '">Wikipedia</a> (CC BY-SA 4.0): the text under About.</li>' : "") + "</ul>",
    };
    const b = { title: r.name, slug: r.slug, data: d, status: "published" };
    if (have[r.slug]) await api("PUT", "/api/entries/" + have[r.slug].id, b); else await api("POST", "/api/content-types/" + typeId + "/entries", b);
    if (++n % 200 === 0) say("railroads saved: " + n);
  });
  say("railroads saved: " + n + "; with locomotives: " + linked);

  // 5. the page, in the menu after Locomotives, and the footer
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const blocks = [
    nb("text", { heading: "Railroads", body: "<p>" + RR.length.toLocaleString("en-US") + " railroads of the United States, from the great systems to the short lines and the companies long since merged away: when each was founded and ended, its reporting marks, headquarters and gauge, what it grew out of and what it became, with its logo and a photograph of one of its trains where an openly licensed one exists. Filter by operating or former and by the decade it was founded, or search by name or reporting mark.</p><p><small>Facts from <a href=\"https://www.wikidata.org/\">Wikidata</a> (CC0), descriptions from Wikipedia (CC BY-SA 4.0), logos and photographs from Wikimedia Commons, each credited on its railroad's page.</small></p>" }),
    nb("collection", { type_id: typeId, heading: "All railroads", layout: "cards", columns: "4", sort: "title", limit: 0, filters: true, search: true }),
  ];
  let pid = pages.railroads;
  if (!pid) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title: "Railroads", slug: "railroads" }); pid = r.id; }
  await api("PATCH", "/api/pages/" + pid, { title: "Railroads", blocks, in_menu: true, seo_description: "Every railroad of the United States, past and present: dates, reporting marks, logos and a photo of their trains." });
  if (pages.locomotives) {
    const ids = list.match(/data-id="(\d+)"/g).map((m) => +m.match(/\d+/)[0]).filter((v, i, a) => a.indexOf(v) === i);
    const order = ids.filter((i) => i !== pid); order.splice(order.indexOf(pages.locomotives) + 1, 0, pid);
    await api("POST", "/api/sites/" + sid + "/pages/order", { ids: order }).catch((e) => say("order: " + e.message));
  }
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (ch.footer.columns || []).find((c) => (c.links || []).some((l) => l.link === "locomotives")) || (ch.footer.columns || [])[0];
  if (col && !col.links.some((l) => l.link === "railroads")) { col.links.splice(col.links.findIndex((l) => l.link === "locomotives") + 1, 0, { label: "Railroads", link: "railroads" }); await api("PUT", "/api/sites/" + sid + "/chrome", ch); }
  say("page and links ready");
  if (OTR.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Railroads database" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTR_DONE = true;
})().catch((e) => { (window.OTR_LOG = window.OTR_LOG || []).push("STOPPED: " + e.message); window.OTR_DONE = true; });
