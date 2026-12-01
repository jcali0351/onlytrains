/* Only Trains, more content and photos everywhere: an "In depth" block (content/more.json, photos from
   content/page-photos.json woven in) and an "In pictures" gallery on every page that has them, the logo parade's
   logos.json (US railroad logos from the media library, then railways worldwide from content/logos.json), and the
   feature script. Run in a signed-in CMS tab:
     window.OTC = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTC.raw + "tools/cms_content.js")).text())
   Progress: window.OTC_LOG; window.OTC_DONE. Safe to run again (its own blocks are recognised and replaced). */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTC || {});
  const LOG = (window.OTC_LOG = []); window.OTC_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[content]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k]); } catch (e) { say("error: " + e.message); } } })); }
  const sid = O.site;
  const img = (p, w) => "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(p.split("/").slice(2).join("/")) + "?width=" + w;
  const href = (x) => x.page || "world-trains.html#set=" + x.set + "&amp;q=" + encodeURIComponent(x.t);
  const credit = (x) => "Photo: " + esc(x.a || "Wikimedia Commons") + (x.l ? ", " + esc(x.l) : "");
  const fig = (x, side) => '<figure class="ot-fig ' + side + '"><a href="' + href(x) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="' + esc(img(x.p, 640)) + '"></a><figcaption><b>' + esc(x.t) + "</b>" +
    esc([x.type, x.y].filter(Boolean).join(", ")) + "<br>" + credit(x) + "</figcaption></figure>";
  const MORE = JSON.parse(await raw("content/more.json")), PH = JSON.parse(await raw("content/page-photos.json"));
  // the journeys page shows the journeys' own photos
  try {
    const J = JSON.parse(await raw("data/world/journeys.json"));
    PH["rail-journeys"] = J.filter((j) => j.img && j.scenic).slice(0, 12).map((j) => ({ p: j.img.p, t: j.name, a: j.img.a, l: j.img.l, page: "rail-journeys.html#j" + J.indexOf(j), set: "services", type: j.from && j.to ? j.from + " to " + j.to : "Scenic journey", y: "" }));
  } catch (e) { say("journeys photos: " + e.message); }

  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const MINE = /class="ot-deep"|class="ot-pics"|class="ot-strip"/;
  const slugs = [...new Set(Object.keys(MORE).concat(Object.keys(PH)))].filter((s) => !s.startsWith("_") && pages[s]);
  let n = 0;
  await pool(slugs, 3, async (slug) => {
    const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages[slug])).querySelector("#builder-data").textContent);
    let blocks = bd.blocks.filter((b) => !(b.type === "html" && MINE.test(b.data.html || "")) && !(b.type === "text" && /^(In depth|In pictures)$/.test(b.data.heading || "")));
    const photos = (PH[slug] || []).slice(), add = [];
    const sec = (MORE[slug] || {}).sections || [];
    if (sec.length) {
      let side = 0;
      const html = '<div class="ot-deep">' + sec.map((s) => {
        // a photo beside every paragraph, alternating sides
        return "<h2>" + esc(s.h) + "</h2>" + s.p.map((t) => { const f = photos.shift(); return (f ? fig(f, side++ % 2 ? "l" : "r") : "") + "<p>" + t + "</p>"; }).join("");
      }).join("") + "</div>";
      add.push(nb("html", { html }));
    }
    const rest = photos.slice(3, 18);
    if (rest.length >= 3) add.push(nb("html", { html: '<h2 class="ot-pics-h">In pictures</h2><div class="ot-pics">' + rest.map((x) =>
      '<figure><a href="' + href(x) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="' + esc(img(x.p, 500)) + '"><figcaption><b>' + esc(x.t) + "</b>" + esc([x.type, x.y].filter(Boolean).join(", ")) + "<br>" + credit(x) + "</figcaption></a></figure>").join("") + "</div>" }));
    const strip = photos.length >= 3 ? nb("html", { html: '<div class="ot-strip">' + photos.splice(0, 3).map((x) => '<figure><a href="' + href(x) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="' + esc(img(x.p, 640)) + '"></a><figcaption><b>' + esc(x.t) + "</b>" + credit(x) + "</figcaption></figure>").join("") + "</div>" }) : null;
    if (!add.length && !strip) return;
    const at = blocks.findIndex((b) => b.type === "faq" || b.type === "cta");       // before the FAQ / call to action, else at the end
    if (at >= 0) blocks.splice(at, 0, ...add); else blocks.push(...add);
    if (strip) { const first = blocks.findIndex((b) => b.type === "text"); blocks.splice(first >= 0 ? first + 1 : 0, 0, strip); }
    await api("PATCH", "/api/pages/" + pages[slug], { blocks }); n++;
  });
  say("pages with new content and photos: " + n);

  // the logo parade: US railroad logos from the media library, then the world's railways
  {
    const media = ((await api("GET", "/api/sites/" + sid + "/media")).items || []).filter((m) => /^rr-.+-logo$/.test(m.title || ""));
    // the published site has each logo's original file (media/<name>.png); the best-known railroads first
    const TOP = ["union pacific", "bnsf", "csx", "norfolk southern", "amtrak", "canadian national", "canadian pacific", "kansas city southern", "conrail", "santa fe", "pennsylvania railroad", "new york central", "southern pacific", "baltimore and ohio", "great northern", "northern pacific", "chesapeake and ohio", "illinois central", "erie", "reading", "brightline", "metra", "septa"];
    const rank = (t) => { const i = TOP.findIndex((k) => t.toLowerCase().includes(k)); return i < 0 ? 99 : i; };
    const us = media.map((m) => ({ t: m.alt ? m.alt.replace(/ logo$/, "") : m.title, src: "media/" + m.url.split("/").pop(), href: "railroads-" + m.title.replace(/^rr-|-logo$/g, "") + ".html" }))
      .sort((x, y) => rank(x.t) - rank(y.t) || x.t.localeCompare(y.t));
    const world = JSON.parse(await raw("content/logos.json")).map((x) => ({ t: x.t, src: img(x.p, 240), href: x.page || "world-trains.html#set=railways&q=" + encodeURIComponent(x.t) }));
    const seen = new Set(), logos = [];
    for (const x of us.slice(0, 60).concat(world)) { const k = x.t.toLowerCase(); if (!seen.has(k)) { seen.add(k); logos.push(x); } }
    // interleave US and world logos so each row mixes both
    const mixed = []; const a = logos.filter((x) => !/^https:/.test(x.src)), b = logos.filter((x) => /^https:/.test(x.src));
    while (a.length || b.length) { if (b.length) mixed.push(b.shift()); if (a.length) mixed.push(a.shift()); }
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: "logos.json", text: JSON.stringify(mixed.slice(0, 150)) });
    say("logos: " + mixed.length + " (" + us.length + " US in the media library)");
  }

  // the feature script
  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea").value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    await api("PUT", "/api/templates/" + O.tpl + "/file", { path: file, text: text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n" });
  }
  say("template: features");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Full-height slideshows, in-depth content and photos on every page, railway logo parade" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTC_DONE = true;
})().catch((e) => { (window.OTC_LOG = window.OTC_LOG || []).push("STOPPED: " + e.message); window.OTC_DONE = true; });
