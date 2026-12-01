/* Glossary articles: a page for every written article in content/glossary/<term>.json (glossary-<term>.html), with at least
   three photos in the text and a gallery (content/glossary-gallery.json), an FAQ with structured data, related links,
   and a link from the term on glossary.html. Articles under 1,000 words are refused, so drafts never go live.
   Run in a signed-in CMS tab:
     window.OTA2 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", terms: ["g-airbrake", ...], deploy: true };
     eval(await (await fetch(OTA2.raw + "tools/cms_glossary_articles.js")).text())
   Progress: window.OTA2_LOG; window.OTA2_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false, terms: [] }, window.OTA2 || {});
  const LOG = (window.OTA2_LOG = []); window.OTA2_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[glossary articles]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.site;
  const words = (a) => ([a.lead].concat(...a.sections.map((s) => s.p), ...(a.faq || []).map((f) => [f.q, f.a])).join(" ").match(/[\w'-]+/g) || []).length;
  const G = JSON.parse(await raw("content/glossary-gallery.json"));
  const pic = (f, w) => "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f.file.replace(/ /g, "_")) + "?width=" + w;
  const credit = (f) => 'Photo: <a href="' + esc(f.page) + '" target="_blank" rel="noopener">' + esc(f.a) + "</a>, " + esc(f.l);
  const caption = (f) => esc((f.d || f.file).replace(/\.(jpe?g|png)$/i, "").replace(/\s*\(\d{6,}\)\s*$/, "").replace(/ - geograph\.org\.uk - \d+$/, ""));

  // the glossary page: term names and ids
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const gbd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages.glossary)).querySelector("#builder-data").textContent);
  const gblk = gbd.blocks.find((b) => b.type === "html" && /class="ot-gloss"/.test(b.data.html || ""));
  const gdoc = new DOMParser().parseFromString("<div id=x>" + gblk.data.html + "</div>", "text/html");
  const names = {}; gdoc.querySelectorAll("dt[id]").forEach((dt) => { names[dt.id] = (dt.querySelector("a") || dt).textContent.trim(); });
  const slugOf = (id) => "glossary-" + names[id].replace(/\s*\(.*?\)\s*/g, " ").replace(/['’]/g, "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // which articles exist (written and long enough)
  const want = O.terms.length ? O.terms : Object.keys(names);
  const arts = {};
  for (const id of want) {
    let a; try { a = JSON.parse(await raw("content/glossary/" + id + ".json")); } catch (e) { continue; }
    const n = words(a); if (n < 1000) { say("skipped " + id + ": " + n + " words"); continue; }
    arts[id] = a;
  }
  // every article already published counts as existing too, for links between articles
  const live = new Set(Object.keys(names).filter((id) => pages[slugOf(id)]).map(slugOf).concat(Object.keys(arts).map(slugOf)));

  let made = 0;
  for (const [id, a] of Object.entries(arts)) {
    const ph = (G[id] || []).slice(), inline = ph.slice(0, 3), gal = ph.slice(3);
    let k = 0;
    const body = a.sections.map((s, i) => {
      const f = i >= 1 && k < inline.length ? inline[k++] : null;      // a photo in each of the first sections after the opening one
      return "<h2>" + esc(s.h) + "</h2>" + (f ? '<figure class="ot-fig ' + (k % 2 ? "r" : "l") + '"><a href="' + esc(f.page) + '" target="_blank" rel="noopener"><img loading="lazy" alt="' + caption(f) + '" src="' + esc(pic(f, 640)) + '"></a><figcaption><b>' + caption(f) + "</b>" + credit(f) + "</figcaption></figure>" : "") +
        s.p.map((t) => "<p>" + esc(t) + "</p>").join("");
    }).join("");
    while (k < inline.length) gal.unshift(inline[k++]);
    const links = (a.links || []).filter(([, h]) => !/^glossary-/.test(h) || live.has(h.replace(/\.html$/, "")));
    const html = '<div class="ot-deep ot-article">' + body + "</div>" +
      (gal.length ? '<h2 class="ot-pics-h">Gallery</h2><div class="ot-pics">' + gal.map((f) => '<figure><a href="' + esc(f.page) + '" target="_blank" rel="noopener"><img loading="lazy" alt="' + caption(f) + '" src="' + esc(pic(f, 500)) + '"><figcaption><b>' + caption(f) + "</b>Photo: " + esc(f.a) + ", " + esc(f.l) + "</figcaption></a></figure>").join("") + "</div>" : "") +
      '<p class="ot-art-more">' + links.map(([t, h]) => '<a href="' + esc(h) + '">' + esc(t) + "</a>").concat(['<a href="glossary.html#' + id + '">Back to the glossary</a>']).join(" · ") + "</p>" +
      '<p class="ot-art-src"><small>Written for Only Trains. Photos from Wikimedia Commons, each credited with its license.</small></p>';
    const blocks = [nb("text", { heading: a.title, body: '<p class="lead">' + esc(a.lead) + "</p>" }), nb("html", { html })];
    if ((a.faq || []).length) blocks.push(nb("faq", { heading: "Questions about " + names[id].replace(/\s*\(.*?\)/, "").toLowerCase(), intro: "", open_first: false, structured_data: true, items: a.faq.map((f) => ({ question: f.q, answer: f.a })) }));
    const slug = slugOf(id);
    let pid = pages[slug];
    if (!pid) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title: a.title, slug }); pid = r.id; pages[slug] = pid; }
    await api("PATCH", "/api/pages/" + pid, { title: a.title, blocks, in_menu: false, seo_title: a.seo_title, seo_description: a.seo_description });
    made++;
  }
  say("article pages: " + made);

  // the glossary: each term with an article links to it
  gdoc.querySelectorAll("dt[id]").forEach((dt) => {
    const slug = slugOf(dt.id), dd = dt.nextElementSibling;
    if (!live.has(slug)) return;
    dt.innerHTML = '<a href="' + slug + '.html">' + esc(names[dt.id]) + "</a>";
    if (!dd) return;
    let p = dd.querySelector(".ot-gmore");
    if (!p) { p = gdoc.createElement("p"); p.className = "ot-gmore"; dd.appendChild(p); }
    p.innerHTML = '<a class="ot-readmore" href="' + slug + '.html" aria-label="Read more about ' + esc(names[dt.id].replace(/\s*\(.*?\)/, "")) + '">Read more</a>';
  });
  gblk.data.html = gdoc.getElementById("x").innerHTML;
  await api("PATCH", "/api/pages/" + pages.glossary, { blocks: gbd.blocks });
  say("glossary links: " + live.size);

  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea").value; const x = text.indexOf(open), y = text.indexOf(close);
    if (x >= 0 && y > x) text = text.slice(0, x) + text.slice(y + close.length);
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: file, text: text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n" });
  }
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Glossary articles: " + made }); say("deployed: " + (d.build && d.build.status)); }
  window.OTA2_DONE = true;
})().catch((e) => { (window.OTA2_LOG = window.OTA2_LOG || []).push("STOPPED: " + e.message); window.OTA2_DONE = true; });
