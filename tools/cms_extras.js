/* Only Trains: site search page, per-state pages, and railroad family trees, in the live CMS site 59.
   Run in a signed-in CMS tab:
     window.OTX = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTX.raw + "tools/cms_extras.js")).text())
   Progress: window.OTX_LOG; window.OTX_DONE. Safe to run again. */
(async () => {
  const OTX = Object.assign({ site: 59, deploy: false }, window.OTX || {});
  const LOG = (window.OTX_LOG = []); window.OTX_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Extras]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
  }
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = OTX.site;
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const T = (name) => ct.find((t) => t.name === name);
  const entries = async (name) => { const t = T(name); return t ? JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || [] : []; };
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {}));
    return id;
  }

  // 1. search page
  await page("search", "Search", [nb("search", { heading: "Search Only Trains", placeholder: "A locomotive number, railroad, station, crossing or model maker", limit: 60 })],
    { seo_description: "Search every locomotive, railroad, station, museum, heritage railway and model train maker in Only Trains." });
  say("search page");

  // 2. per-state pages
  const STATES = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
    "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico",
    "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia",
    "Washington", "West Virginia", "Wisconsin", "Wyoming"];
  const KINDS = [["Stations", "Stations"], ["Heritage railways", "Heritage railways"], ["Museums", "Museums"], ["Spotting locations", "Places to watch trains"], ["Rail-trails", "Rail-trails"], ["Locomotives", "Locomotives"]];
  const data = {};
  for (const [name] of KINDS) { const t = T(name); data[name] = { t, list: t ? await entries(name) : [] }; }
  const slugOf = (s) => "trains-in-" + s.toLowerCase().replace(/[^a-z]+/g, "-");
  const index = [];
  for (const st of STATES) {
    const parts = [], counts = [];
    for (const [name, label] of KINDS) {
      const { t, list: L } = data[name]; if (!t) continue;
      const here = L.filter((e) => (e.data.state || "").trim() === st).sort((a, b) => a.title.localeCompare(b.title));
      if (!here.length) continue;
      counts.push(here.length + " " + label.toLowerCase());
      parts.push("<h3>" + esc(label) + " <small>(" + here.length + ")</small></h3><ul>" + here.map((e) => '<li><a href="' + t.slug + "-" + esc(e.slug) + '.html">' + esc(e.title) + "</a>" +
        (e.data.place ? " <small>" + esc(e.data.place) + "</small>" : "") + "</li>").join("") + "</ul>");
    }
    index.push([st, counts.length ? counts.join(", ") : ""]);
    await page(slugOf(st), "Trains in " + st, [
      nb("text", { heading: "Trains in " + st, body: "<p>" + (counts.length ? "Everything Only Trains knows in " + esc(st) + ": " + esc(counts.join(", ")) + "." : "Only Trains has no records in " + esc(st) + " yet.") +
        " Look up <a href=\"crossings.html\">grade crossings</a> in " + esc(st) + ", listen to its <a href=\"train-radio.html\">railroad radio</a>, or see who owns the track on the <a href=\"live-map.html\">live map</a>.</p>" }),
      nb("html", { html: '<div class="ot-state">' + (parts.join("") || "<p>Know a station, museum or place to watch trains here? <a href=\"submit.html\">Add it</a>.</p>") + "</div>" }),
    ], { seo_description: "Railroad stations, heritage railways, museums, locomotives and places to watch trains in " + st + "." });
  }
  await page("by-state", "Browse by state", [
    nb("text", { heading: "Browse by state", body: "<p>Stations, heritage railways, museums, preserved locomotives and places to watch trains, state by state.</p>" }),
    nb("html", { html: '<ul class="ot-states">' + index.map(([st, c]) => '<li><a href="' + slugOf(st) + '.html">' + esc(st) + "</a>" + (c ? " <small>" + esc(c) + "</small>" : "") + "</li>").join("") + "</ul>" }),
  ], { seo_description: "Railroads, stations, museums and train spotting by U.S. state." });
  say("state pages: " + STATES.length);

  // 3. family trees: what each railroad grew out of, and what it became (from predecessors and successors on Wikidata)
  const RT = T("Railroads"); const RR = await entries("Railroads");
  const byName = {}; for (const e of RR) byName[e.title.toLowerCase()] = e;
  // the predecessor and successor lists as Wikidata gave them (names can contain commas, so not split from the text fields)
  const RJ = (await (await fetch(OTX.raw + "data/railroads.json", { cache: "no-store" })).json()).railroads;
  const parents = {}, children = {};
  for (const r of RJ) {
    for (const p of r.predecessors || []) { (parents[r.name] = parents[r.name] || new Set()).add(p); (children[p] = children[p] || new Set()).add(r.name); }
    for (const s of r.successors || []) { (children[r.name] = children[r.name] || new Set()).add(s); (parents[s] = parents[s] || new Set()).add(r.name); }
  }
  const link = (n) => { const e = byName[n.toLowerCase()]; return e ? '<a href="' + RT.slug + "-" + esc(e.slug) + '.html">' + esc(n) + "</a>" + (e.data.founded ? " <small>" + esc(e.data.founded + (e.data.ended ? "–" + e.data.ended : "–")) + "</small>" : "") : esc(n); };
  const tree = (n, rel, depth, seen) => {
    const kids = [...(rel[n] || [])].filter((k) => !seen.has(k)).sort();
    if (!kids.length || depth === 0) return "";
    kids.forEach((k) => seen.add(k));
    return "<ul>" + kids.map((k) => "<li>" + link(k) + tree(k, rel, depth - 1, seen) + "</li>").join("") + "</ul>";
  };
  const chainUp = (n) => { const out = [], seen = new Set([n]); let cur = n; for (let i = 0; i < 6; i++) { const nx = [...(children[cur] || [])].filter((x) => !seen.has(x)); if (!nx.length) break; cur = nx[0]; seen.add(cur); out.push(cur); } return out; };
  let n = 0;
  await pool(RR, 4, async (e) => {
    const anc = tree(e.title, parents, 4, new Set([e.title])), up = chainUp(e.title);
    const fam = (anc ? "<h3>Grew out of</h3>" + anc : "") + (up.length ? "<h3>Became</h3><p>" + up.map(link).join(" → ") + "</p>" : "");
    const html = fam ? fam + '<p><small>From each railroad\'s predecessors and successors on Wikidata. See more <a href="family-trees.html">family trees</a>.</small></p>' : "";
    if ((e.data.family || "") === html) return;
    await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data: Object.assign({}, e.data, { family: html }), status: e.status || "published" }); n++;
  });
  // the field itself (added after the others, before Sources)
  const fields = RT.fields.filter((f) => f.name !== "family"); const at = fields.findIndex((f) => f.name === "credits");
  fields.splice(at < 0 ? fields.length : at, 0, { name: "family", label: "Family tree", type: "rich", show: false });
  await api("PUT", "/api/content-types/" + RT.id, { name: RT.name, singular: RT.singular, slug: RT.slug, detail_pages: true, fields });
  say("family trees on railroad pages: " + n);
  const BIG = ["BNSF Railway", "Union Pacific Railroad", "CSX Transportation", "Norfolk Southern Railway", "Canadian Pacific Kansas City", "Canadian National Railway", "Amtrak", "Conrail"];
  const trees = BIG.filter((b) => byName[b.toLowerCase()]).map((b) => "<h2>" + link(b) + "</h2>" + (tree(b, parents, 6, new Set([b])) || "<p>No predecessors recorded.</p>")).join("");
  await page("family-trees", "Family trees", [
    nb("text", { heading: "Railroad family trees", body: "<p>Almost every railroad in America is the sum of dozens of older ones. Here are the families behind today's big systems, generation by generation, from each railroad's recorded predecessors. Open any name for its own page, logo and trains.</p>" }),
    nb("html", { html: '<div class="ot-family">' + trees + "</div>" }),
  ], { seo_description: "How BNSF, Union Pacific, CSX, Norfolk Southern and others grew out of hundreds of older railroads." });
  say("family trees page");

  // 4. footer links
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (ch.footer.columns || []).find((c) => c.heading === "Tools") || (ch.footer.columns || [])[0];
  for (const [label, l] of [["Search", "search"], ["Browse by state", "by-state"], ["Family trees", "family-trees"]]) if (!col.links.some((x) => x.link === l)) col.links.unshift({ label, link: l });
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer links");
  if (OTX.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Search, state pages and railroad family trees" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTX_DONE = true;
})().catch((e) => { (window.OTX_LOG = window.OTX_LOG || []).push("STOPPED: " + e.message); window.OTX_DONE = true; });
