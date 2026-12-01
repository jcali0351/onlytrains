/* A picture for every glossary term: puts each term's photo (content/glossary-photos.json, from tools/glossary_photos.py)
   at the start of its definition on glossary.html, credited, and installs the feature script. Run in a signed-in CMS tab:
     window.OTG = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTG.raw + "tools/cms_glossary.js")).text())
   Progress: window.OTG_LOG; window.OTG_DONE. Safe to run again (old pictures are replaced). */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", slug: "glossary", deploy: false }, window.OTG || {});
  const LOG = (window.OTG_LOG = []); window.OTG_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[glossary]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sid = O.site;
  const P = JSON.parse(await raw("content/glossary-photos.json"));
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages[O.slug])).querySelector("#builder-data").textContent);
  const blk = bd.blocks.find((b) => b.type === "html" && /class="ot-gloss"/.test(b.data.html || ""));
  if (!blk) throw new Error("no glossary block");
  const d = new DOMParser().parseFromString("<div id=x>" + blk.data.html + "</div>", "text/html");
  d.querySelectorAll(".ot-gfig").forEach((f) => f.remove());
  let n = 0;
  d.querySelectorAll("dt[id]").forEach((dt) => {
    const ph = P[dt.id], dd = dt.nextElementSibling; if (!ph || !dd || dd.tagName !== "DD") return;
    const src = "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(ph.file.replace(/ /g, "_")) + "?width=640";
    const fig = d.createElement("figure"); fig.className = "ot-gfig";
    fig.innerHTML = '<a href="' + esc(ph.page) + '" target="_blank" rel="noopener"><img loading="lazy" alt="' + esc(dt.textContent) + '" src="' + esc(src) + '"></a><figcaption>Photo: ' + esc(ph.a) + ", " + esc(ph.l) + "</figcaption>";
    dd.insertBefore(fig, dd.firstChild); n++;
  });
  blk.data.html = d.getElementById("x").innerHTML;
  await api("PATCH", "/api/pages/" + pages[O.slug], { blocks: bd.blocks });
  say("glossary pictures: " + n);
  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea").value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: file, text: text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n" });
  }
  say("template: features");
  if (O.deploy) { const r = await api("POST", "/api/sites/" + sid + "/deploy", { note: "A picture for every glossary term; logos in full colour without a heading" }); say("deployed: " + (r.build && r.build.status)); }
  window.OTG_DONE = true;
})().catch((e) => { (window.OTG_LOG = window.OTG_LOG || []).push("STOPPED: " + e.message); window.OTG_DONE = true; });
