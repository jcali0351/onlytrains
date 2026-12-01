/* Only Trains, phase 2 (runs phase 1 first): one installer, safe to run again. Run in a browser tab signed in to
   cms.tenshisystems.com, after the platform update (tenshi-cms) has deployed:
     window.OTP2 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTP2.raw + "tools/cms_phase2.js")).text())
   Progress: window.OTP2_LOG (and the console); window.OTP2_DONE turns true at the end; window.OTP2_REPORT has the counts.
   Options (all on unless set to false): phase1, data, photos, credits, i18n, legal, batch, flagships; deploy (off unless true).

   What it does, in order. Every step matches what it made before (by name, address or a class) and changes only what is
   out of date; nothing is deleted. Each page edit is a normal CMS save, so Pages > History can undo it.
     1. phase 1 (tools/cms_world_identity.js from the same commit): the template's features.js/css (which now include the
        phase 2 parts: one credit line, the site's own data first, "search only" tags), the honest counts, the identity
     2. data: the data files (data/site-files.json lists them with a hash) become template files under data/, so the site
        serves its own copy; only files whose hash changed are uploaded
     3. Img Bot's photos (content/photos/manifest.json): each resized JPEG goes to the media library once (its title is its
        key, otimg-…; the CMS makes the WebP sizes), with alt text, caption and credit; then a figure goes into its page or
        post after the paragraph the manifest names, with width/height, lazy loading, WebP sources and the full credit:
        author, linked title, linked license. Pages whose photo sits in a text block get that block as HTML (same text) so
        the photo can float beside it
     4. one credit line for the photos already on the pages (the "In depth", "In pictures" and photo-strip blocks made by
        tools/cms_content.js): sized pictures (src, srcset, sizes, width, height) instead of ?width=640, and the same credit
     5. German and Japanese homepages refilled by heading (content/i18n.json, tools/cms_i18n.js with only: ["index"])
     6. privacy and terms: DRAFT pages scheduled for 2099, so they are never deployed until reviewed
     7. the "World records" collection: pages of their own for the batch in data/world/batch (tools/world_batch.py)
     8. flagship records: longer, sourced text, cited facts and sources (content/flagships.json, tools/flagships.py)
     9. publish, if deploy: true */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false, phase1: true, data: true, photos: true, credits: true, i18n: true, legal: true, batch: true, flagships: true }, window.OTP2 || {});
  if (!O.raw || !/\/$/.test(O.raw)) throw new Error("OTP2.raw must be the repository's raw address at a commit, ending in /");
  const LOG = (window.OTP2_LOG = []); window.OTP2_DONE = false;
  const REPORT = (window.OTP2_REPORT = {});
  const say = (m) => { LOG.push(m); console.log("[Only Trains phase 2]", m); };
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
  const rawRes = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r; };
  const raw = async (p) => (await rawRes(p)).text();
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store", credentials: "same-origin" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = (h) => String(h || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  async function pool(items, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; try { await fn(items[k], k); } catch (e) { say("error: " + e.message); } } })); }
  const sid = O.site;
  const pageIds = async () => {
    const list = await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text();
    const p = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { p[s || "index"] = +id; return ""; });
    return p;
  };
  const builder = async (id) => JSON.parse((await doc("/sites/" + sid + "/builder/" + id)).querySelector("#builder-data").textContent);
  async function runScript(path, cfgName, cfg, logName, doneName) {
    window[cfgName] = cfg; window[doneName] = false;
    eval(await raw(path));                                                     // the script starts its own async run
    for (let i = 0; i < 3600 && !window[doneName]; i++) await new Promise((r) => setTimeout(r, 500));
    const log = window[logName] || [];
    const stop = log.find((m) => /^STOPPED/.test(m));
    if (stop) throw new Error(path + ": " + stop);
    return log;
  }

  // one credit line, the same as cms/features.js: "Photo: author, <linked title>, <linked license>, via Wikimedia Commons"
  function licUrl(l) {
    l = String(l || "").trim();
    const m = /^CC[- ]BY(-SA)?[- ](\d\.\d)(?:[- ]([a-z]{2}))?$/i.exec(l);
    if (m) return "https://creativecommons.org/licenses/by" + (m[1] ? "-sa" : "") + "/" + m[2] + "/" + (m[3] ? m[3].toLowerCase() + "/" : "");
    if (/^CC0/i.test(l)) return "https://creativecommons.org/publicdomain/zero/1.0/";
    if (/^(public domain|PD\b)/i.test(l)) return "https://creativecommons.org/publicdomain/mark/1.0/";
    if (/^GFDL/i.test(l)) return "https://www.gnu.org/licenses/fdl-1.3.html";
    return "";
  }
  const commonsPage = (file) => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(String(file || "").replace(/ /g, "_")).replace(/%2F/g, "/");
  const fileTitle = (file) => { let f = String(file || ""); try { f = decodeURIComponent(f); } catch (e) { /* keep */ } return f.replace(/_/g, " ").replace(/\.[a-z0-9]{2,4}$/i, ""); };
  function splitCredit(c) {
    const m = /^(.*?),\s*((?:CC|Public domain|GFDL|FAL|PD|Copyrighted free|Attribution|No restrictions)[^,]*)$/i.exec(String(c || "").trim());
    return m ? { author: m[1], license: m[2] } : { author: String(c || "").trim(), license: "" };
  }
  function credit(o) {
    const title = o.title || (o.file ? fileTitle(o.file) : ""), src = o.source_url || (o.file ? commonsPage(o.file) : ""), lu = o.license_url || licUrl(o.license);
    const author = String(o.author || "").replace(/^Photo:\s*/i, "") || "Wikimedia Commons";
    return '<span class="ot-credit">Photo: ' + esc(author) + (title ? ", " + (src ? '<a href="' + esc(src) + '" target="_blank" rel="noopener">' + esc(title) + "</a>" : esc(title)) : "") +
      (o.license ? ", " + (lu ? '<a href="' + esc(lu) + '" target="_blank" rel="license noopener">' + esc(o.license) + "</a>" : esc(o.license)) : "") + ", via Wikimedia Commons</span>";
  }
  function sizedFP(file, w, sizes, ratio) {
    const u = "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file) + "?width=";
    const ws = [330, 500, 960].filter((x) => x <= Math.max(500, w * 2));
    return { src: u + w, srcset: ws.map((x) => u + x + " " + x + "w").join(", "), sizes: sizes || w + "px", width: String(w), height: String(Math.round(w / (ratio || 1.5))) };
  }

  // ---- 1. phase 1 --------------------------------------------------------------------------------------------------------
  if (O.phase1) {
    const log = await runScript("tools/cms_world_identity.js", "OTP1", { raw: O.raw, site: sid, tpl: O.tpl, deploy: false }, "OTP1_LOG", "OTP1_DONE");
    say("phase 1: " + log.length + " steps (" + log.filter((m) => /updated/.test(m)).length + " pages updated)");
  }
  let pages = await pageIds();

  // ---- 2. the data, served by the site itself --------------------------------------------------------------------------
  if (O.data) {
    const want = JSON.parse(await raw("data/site-files.json")).files;
    let have = {};
    try {
      const ta = (await doc("/templates/" + O.tpl + "?file=" + encodeURIComponent("data/site-files.json"))).querySelector("textarea");
      if (ta && ta.value.trim().startsWith("{")) have = JSON.parse(ta.value).files || {};
    } catch (e) { /* first run */ }
    const todo = Object.keys(want).filter((p) => have[p] !== want[p]);
    let n = 0, bytes = 0;
    await pool(todo, 4, async (p) => {
      const text = await raw("data/" + p);
      await api("PUT", "/api/templates/" + O.tpl + "/file", { path: "data/" + p, text });
      n++; bytes += text.length;
      if (n % 100 === 0) say("data: " + n + "/" + todo.length);
    });
    if (n === todo.length) await api("PUT", "/api/templates/" + O.tpl + "/file", { path: "data/site-files.json", text: await raw("data/site-files.json") });
    REPORT.data = { files: Object.keys(want).length, uploaded: n, unchanged: Object.keys(want).length - todo.length, mb: +(bytes / 1e6).toFixed(1) };
    say("data: " + n + " files uploaded (" + REPORT.data.mb + " MB), " + REPORT.data.unchanged + " already current" + (n < todo.length ? "; " + (todo.length - n) + " failed: run again" : ""));
  }

  // ---- 3. Img Bot's photos ---------------------------------------------------------------------------------------------
  if (O.photos) {
    const M = JSON.parse(await raw("content/photos/manifest.json"));
    const lib = {};
    for (const m of (await api("GET", "/api/sites/" + sid + "/media?q=otimg-")).items || []) if (/^otimg-/.test(m.title || "")) lib[m.title] = m;
    let up = 0;
    await pool(M.filter((x) => !lib[x.key]), 2, async (x) => {
      const blob = await (await rawRes(x.file)).blob();
      const fd = new FormData(); fd.append("files", new File([blob], x.file.split("/").pop(), { type: "image/jpeg" }));
      const r = await api("POST", "/api/sites/" + sid + "/media", null, fd);
      if (r.errors && r.errors.length) throw new Error(x.file + ": " + r.errors.join("; "));
      const item = r.items[0];
      const slug = x.page.replace(/^\//, "").replace(/\.html$/, "");
      lib[x.key] = await api("PATCH", "/api/media/" + item.id, { title: x.key, alt: x.alt, category: "Photos",
        caption: (x.caption + " Photo: " + x.author + ", " + x.title + ", " + x.license + ", via Wikimedia Commons.").slice(0, 500), tags: "imgbot, " + slug });
      up++;
    });
    say("photos: " + up + " uploaded, " + (M.length - up) + " already in the media library");
    const base = (u) => String(u || "").split("/").pop();
    function figure(x, side) {
      const m = lib[x.key]; if (!m) return "";
      const v = m.variants || {}, sizes = "(max-width: 700px) 100vw, 420px";
      const srcset = ["320", "800", "1600"].filter((k) => v[k]).map((k) => "media/" + base(v[k]) + " " + k + "w").join(", ");
      return '<figure class="ot-fig ' + side + " " + x.key + '"><picture>' + (srcset ? '<source type="image/webp" srcset="' + srcset + '" sizes="' + sizes + '">' : "") +
        '<img src="media/' + esc(base(m.url)) + '" alt="' + esc(x.alt) + '" width="' + (m.width || x.width) + '" height="' + (m.height || x.height) + '" loading="lazy" decoding="async"></picture>' +
        "<figcaption>" + esc(x.caption) + " " + credit({ author: x.author, title: x.title, source_url: x.source_url, license: x.license, license_url: x.license_url }) + "</figcaption></figure>";
    }
    const nth = (s) => ({ first: 1, second: 2, third: 3, fourth: 4, fifth: 5 }[(/after the (\w+) paragraph/i.exec(s) || [])[1]] || 1);
    // put each figure after the n-th paragraph under its heading (or of the introduction) in an HTML string
    function place(html, items, startSide) {
      const d = new DOMParser().parseFromString("<body><div id=r>" + html + "</div></body>", "text/html"), root = d.getElementById("r");
      let side = startSide, done = 0, miss = [];
      const BLOCK = /^(P|UL|OL|BLOCKQUOTE|TABLE|DL|PRE)$/, HEAD = /^H[1-4]$/;
      for (const x of items) {
        if (root.querySelector("." + x.key)) { side++; continue; }
        let el;
        if (x.heading) {
          const h = [].find.call(root.querySelectorAll("h1, h2, h3, h4"), (k) => norm(k.textContent) === norm(x.heading));
          if (!h) { miss.push(x.key + " (heading '" + x.heading + "')"); continue; }
          el = h.nextElementSibling;
          if (el && el.tagName === "DIV" && !/ot-fig/.test(el.className)) el = el.firstElementChild;   // the block's heading, then its text in a box
        } else {                                                // "the introduction": the text before the first heading inside it
          const box = root.querySelector(".prose") || root;
          el = box.firstElementChild;
          while (el && HEAD.test(el.tagName)) el = el.nextElementSibling;
        }
        let count = 0, after = null;
        for (; el && !HEAD.test(el.tagName); el = el.nextElementSibling) {
          if (!BLOCK.test(el.tagName)) continue;
          after = el; if (++count >= nth(x.placement)) break;
        }
        if (!after) { miss.push(x.key + " (no paragraph)"); continue; }
        const t = d.createElement("template"); t.innerHTML = figure(x, side++ % 2 ? "l" : "r");
        after.parentNode.insertBefore(t.content, after.nextSibling); done++;
      }
      return { html: root.innerHTML, done, miss };
    }
    const byPage = {}; for (const x of M) (byPage[x.page] = byPage[x.page] || []).push(x);
    const posts = ((await api("GET", "/api/sites/" + sid + "/posts")).posts || []);
    let placed = 0, already = 0; const misses = [];
    for (const [pg, items] of Object.entries(byPage)) {
      const slug = pg.replace(/^\//, "").replace(/\.html$/, "");
      if (slug.startsWith("post-")) {
        const p = posts.find((x) => x.slug === slug.slice(5) || x.file === slug + ".html");
        if (!p) { misses.push(pg + ": no such post"); continue; }
        const r = place(p.body || "", items, 0);
        already += items.length - r.done - r.miss.length; misses.push(...r.miss.map((m) => pg + ": " + m));
        if (r.done) {
          await api("PATCH", "/api/sites/" + sid + "/posts/" + p.id, { title: p.title, slug: p.slug, excerpt: p.excerpt || "", body: r.html, cover_media_id: p.cover_media_id || null,
            tags: p.tags || "", author: p.author || "", status: p.status, published_at: p.published_at || "" });
          placed += r.done;
        }
        continue;
      }
      if (!pages[slug]) { misses.push(pg + ": no such page"); continue; }
      const bd = await builder(pages[slug]); const blocks = bd.blocks; let changed = 0;
      // the block holding each photo's heading (a text block, or the HTML block this made of one before); for "the
      // introduction", the page's first text block
      const heads = (html) => [].map.call(new DOMParser().parseFromString("<body>" + (html || "") + "</body>", "text/html").querySelectorAll("h1, h2, h3, h4"), (h) => norm(h.textContent));
      const holds = (b, x) => {
        if (b.type === "text") return x.heading ? norm(b.data.heading) === norm(x.heading) || heads(b.data.body).includes(norm(x.heading)) : true;
        if (b.type === "html" && /ot-wrapnarrow/.test(b.data.html || "") && !/ot-draft/.test(b.data.html || "")) return x.heading ? heads(b.data.html).includes(norm(x.heading)) : true;
        return false;
      };
      const groups = new Map();
      for (const x of items) { const b = blocks.find((bb) => holds(bb, x)); if (!b) { misses.push(pg + ": " + x.key + " (no block)"); continue; } if (!groups.has(b)) groups.set(b, []); groups.get(b).push(x); }
      for (const [b, xs] of groups) {
        let html = b.type === "html" ? b.data.html : '<div class="ot-wrapnarrow">' + (b.data.heading ? "<h2>" + esc(b.data.heading) + "</h2>" : "") + '<div class="prose">' + (b.data.body || "") + "</div></div>";
        const r = place(html, xs, 0);
        already += xs.length - r.done - r.miss.length; misses.push(...r.miss.map((m) => pg + ": " + m));
        if (r.done) { b.type = "html"; b.data = { html: r.html }; changed += r.done; }
      }
      if (changed) { await api("PATCH", "/api/pages/" + pages[slug], { blocks }); placed += changed; }
    }
    REPORT.photos = { manifest: M.length, uploaded: up, placed, already, missing: misses };
    say("photos: " + placed + " placed, " + already + " already in place" + (misses.length ? "; not placed: " + misses.join(" | ") : ""));
  }

  // ---- 4. one credit line for the photos already on the pages ------------------------------------------------------------
  if (O.credits) {
    const FP = /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/([^?#]+)\?width=(\d+)$/;
    const KIND = { "ot-strip": ["(max-width: 700px) 100vw, 33vw", 1.5], "ot-deep": ["(max-width: 640px) 100vw, 380px", 4 / 3], "ot-pics": ["(max-width: 700px) 50vw, 25vw", 4 / 3] };
    function recredit(html) {
      const d = new DOMParser().parseFromString("<body><div id=r>" + html + "</div></body>", "text/html"), root = d.getElementById("r");
      let n = 0;
      for (const [cls, [sizes, ratio]] of Object.entries(KIND)) {
        root.querySelectorAll("." + cls + " figure").forEach((fig) => {
          const img = fig.querySelector("img"), m = img && FP.exec(img.getAttribute("src") || ""); if (!m) return;
          let file; try { file = decodeURIComponent(m[1]); } catch (e) { return; }
          const cap = fig.querySelector("figcaption");
          if (cap && cap.parentNode !== fig) fig.appendChild(cap);           // a caption inside the photo's link: move it out (its credit has links)
          if (cap && !cap.querySelector(".ot-credit")) {
            const nodes = [].slice.call(cap.childNodes); const at = nodes.findIndex((x) => x.nodeType === 3 && /Photo:\s/.test(x.textContent));
            if (at >= 0) {
              const tail = nodes.slice(at).map((x) => x.textContent).join("").trim();
              const pre = nodes[at].textContent.split(/Photo:\s/)[0];
              nodes.slice(at).forEach((x) => x.remove());
              if (pre.trim()) cap.appendChild(d.createTextNode(pre));
              const c = splitCredit(tail.replace(/^Photo:\s*/, ""));
              const t = d.createElement("template"); t.innerHTML = credit({ author: c.author, license: c.license, file }); cap.appendChild(t.content);
            }
          }
          const s = sizedFP(file, 500, sizes, ratio);
          if (img.getAttribute("srcset") === s.srcset && cap && cap.querySelector(".ot-credit")) return;
          for (const [k, v] of Object.entries(s)) img.setAttribute(k, v);
          img.setAttribute("decoding", "async"); n++;
        });
      }
      return { html: root.innerHTML, n };
    }
    let pagesDone = 0, figs = 0;
    const slugs = Object.keys(pages);
    await pool(slugs, 3, async (slug) => {
      const bd = await builder(pages[slug]); let n = 0;
      for (const b of bd.blocks) if (b.type === "html" && /class="ot-(strip|deep|pics)"/.test(b.data.html || "")) { const r = recredit(b.data.html); if (r.n) { b.data.html = r.html; n += r.n; } }
      if (n) { await api("PATCH", "/api/pages/" + pages[slug], { blocks: bd.blocks }); pagesDone++; figs += n; }
    });
    REPORT.credits = { pages: pagesDone, photos: figs };
    say("credits: " + figs + " photos on " + pagesDone + " pages now sized and credited in full");
  }

  // ---- 5. German and Japanese homepages ---------------------------------------------------------------------------------
  if (O.i18n) {
    const log = await runScript("tools/cms_i18n.js", "OTI", { raw: O.raw, site: sid, only: ["index"], deploy: false }, "OTI_LOG", "OTI_DONE");
    say("i18n: " + log.filter((m) => /filled|updated/.test(m)).join(", "));
  }

  // ---- 6. privacy and terms, as drafts ----------------------------------------------------------------------------------
  if (O.legal) {
    const L = JSON.parse(await raw("content/legal-drafts.json"));
    for (const [key, slug] of [["privacy", "privacy-draft"], ["terms", "terms-draft"]]) {
      const x = L[key];
      const blocks = [nb("html", { html: '<div class="ot-wrapnarrow"><p class="ot-draft">' + esc(x.banner) + "</p></div>" }),
        nb("text", { heading: x.title, body: x.sections.map(([h, b]) => "<h3>" + esc(h) + "</h3>" + b).join("") })];
      if (!pages[slug]) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title: x.title, slug }); pages[slug] = r.id; }
      await api("PATCH", "/api/pages/" + pages[slug], { title: x.title, blocks, in_menu: false, seo_description: x.seo_description, publish_at: "2099-01-01T00:00" });
      say("legal: " + slug + " (draft, scheduled for 2099: not deployed; open it in Pages to review)");
    }
  }

  // ---- 7 + 8. world record pages ---------------------------------------------------------------------------------------
  const ctData = async () => JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const entriesOf = async (typeId) => JSON.parse((await doc("/sites/" + sid + "/content/" + typeId)).querySelector("#en-data").textContent).entries || [];
  const ERAS = ["Before 1850", "1850s", "1860s", "1870s", "1880s", "1890s", "1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"];
  const era = (y) => !y || y > 2029 ? "" : y < 1850 ? "Before 1850" : (Math.floor(y / 10) * 10) + "s";
  const KINDS = { stock: "Train or locomotive class", locos: "Locomotive", services: "Named train" };
  const commonsLink = (x) => { const file = x.img ? x.img.p.split("/").slice(2).join("/") : ""; return file ? ("https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_")).replace(/['()!*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).slice(0, 500) : ""; };
  if (O.batch) {
    const qa = JSON.parse(await raw("data/world/batch/qa.json"));
    const all = [];
    for (const b of qa.batches || []) { const B = JSON.parse(await raw(b.file)); for (const g of ["trains", "railways", "stations"]) for (const x of B[g] || []) all.push([g, x]); }
    if (all.length) {
      const tally = {}; for (const [, x] of all) { const c = x.country.split(", ")[0]; if (c) tally[c] = (tally[c] || 0) + 1; }
      const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a]).slice(0, 49).map((c) => c.slice(0, 60));
      const countries = top.slice().sort().concat(Object.keys(tally).length > 49 ? ["Other countries"] : []);
      const countryOf = (x) => { const c = (x.country.split(", ")[0] || "").slice(0, 60); return !c ? "" : top.includes(c) ? c : "Other countries"; };
      const GROUP = { trains: "Train", railways: "Railway", stations: "Station" };
      const FIELDS = [
        { name: "photo", label: "Photo", type: "link", show: false },
        { name: "photo_credit", label: "Photo credit", type: "text", show: false },
        { name: "group", label: "Group", type: "select", options: Object.values(GROUP), filter: true, show: true },
        { name: "country", label: "Country", type: "select", options: countries, filter: true, show: true },
        { name: "kind", label: "What it is", type: "select", options: Object.values(KINDS), filter: true, show: true },
        { name: "type", label: "Type", type: "text", show: true },
        { name: "year", label: "Year", type: "text", show: true },
        { name: "era", label: "Era", type: "select", options: ERAS, filter: true, show: false },
        { name: "summary", label: "Summary", type: "textarea", show: false, required: true },
        { name: "about", label: "About", type: "rich", show: false },
        { name: "facts", label: "Facts", type: "rich", show: false },
        { name: "links", label: "Links", type: "rich", show: false },
        { name: "sources", label: "Sources", type: "rich", show: false },
      ];
      // address "world": an entry "train-tgv-q129337" is the page world-train-tgv-q129337.html, like the first pages
      let T = (await ctData()).find((t) => t.slug === "world");
      const body = { name: "World records", singular: "World record", slug: "world", detail_pages: true, fields: FIELDS };
      const saved = T ? await api("PUT", "/api/content-types/" + T.id, body) : await api("POST", "/api/sites/" + sid + "/content-types", body);
      const typeId = saved.id || T.id;
      const have = {}; for (const e of await entriesOf(typeId)) have[e.slug] = e;
      let made = 0, updated = 0, same = 0;
      await pool(all, 4, async ([g, x]) => {
        const slug = x.page.replace(/^world-/, "").replace(/\.html$/, "");
        const f = x.facts || {};
        const about = x.lead ? x.lead.split(/\n+/).filter(Boolean).map((p) => "<p>" + esc(p) + "</p>").join("") +
          '<p><small>From the Wikipedia article <a href="' + esc(x.w) + '">' + esc(decodeURIComponent(x.w.split("/wiki/")[1] || "").replace(/_/g, " ")) + '</a>, licensed <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</small></p>' : "";
        const d = {
          photo: commonsLink(x), photo_credit: x.img ? [x.img.a, x.img.l].filter(Boolean).join(", ") + " via Wikimedia Commons" : "",
          group: GROUP[g], country: countryOf(x), kind: g === "trains" ? KINDS[x.set] || "" : "", type: (x.type || "").slice(0, 300), year: x.year ? String(x.year) : "", era: era(x.year),
          summary: ((x.lead || "").split(/(?<=\.)\s+(?=[A-Z])/)[0] || (x.desc ? x.desc.charAt(0).toUpperCase() + x.desc.slice(1) + "." : x.name + ".")).slice(0, 400).trim(),
          about,
          facts: "<ul>" + Object.keys(f).map((k) => "<li><strong>" + esc(k) + ":</strong> " + esc(f[k]) + "</li>").join("") + (x.country ? "<li><strong>Country:</strong> " + esc(x.country) + "</li>" : "") + "</ul>",
          links: "<ul>" + (x.w ? '<li><a href="' + esc(x.w) + '">Wikipedia</a></li>' : "") + (x.web ? '<li><a href="' + esc(x.web) + '" rel="nofollow">Official website</a></li>' : "") +
            (x.ll ? '<li><a href="https://www.openstreetmap.org/?mlat=' + x.ll[0] + "&amp;mlon=" + x.ll[1] + "#map=15/" + x.ll[0] + "/" + x.ll[1] + '">On the map</a></li>' : "") +
            '<li><a href="world-trains.html#set=' + x.set + "&amp;c=" + esc(x.cc[0]) + '">More from ' + esc(x.country.split(", ")[0] || "this country") + " in the World Trains Database</a></li></ul>",
          sources: '<ul><li><a href="https://www.wikidata.org/wiki/' + x.qid + '">Wikidata ' + x.qid + "</a> (CC0): the facts.</li>" + (x.lead ? '<li><a href="' + esc(x.w) + '">Wikipedia</a> (CC BY-SA 4.0): the text under About.</li>' : "") + (x.img ? "<li>Photo: Wikimedia Commons, credited above.</li>" : "") + "</ul>",
        };
        const b = { title: x.name, slug, data: d, status: "published" };
        const e = have[slug];
        if (e && e.title === x.name && JSON.stringify(e.data && e.data.summary) === JSON.stringify(d.summary) && (e.data || {}).country === d.country) { same++; return; }
        if (e) { await api("PUT", "/api/entries/" + e.id, b); updated++; (REPORT.batchUpdated = REPORT.batchUpdated || []).push(slug); } else { await api("POST", "/api/content-types/" + typeId + "/entries", b); made++; }
        if ((made + updated) % 250 === 0) say("world records: " + (made + updated));
      });
      REPORT.batch = { entries: all.length, made, updated, unchanged: same };
      say("world records: " + made + " new pages, " + updated + " updated, " + same + " already current (" + all.length + " in the batch)");
    }
  }
  if (O.flagships) {
    const FL = JSON.parse(await raw("content/flagships.json"));
    const types = await ctData();
    const cache = {};
    let n = 0;
    for (const x of FL) {
      const m = /^(world-(?:train|railway|station))-(.+)\.html$/.exec(x.page); if (!m) continue;
      const T = types.find((t) => t.slug === m[1]); if (!T) { say("flagship " + x.name + ": no collection " + m[1]); continue; }
      cache[T.id] = cache[T.id] || await entriesOf(T.id);
      const e = cache[T.id].find((y) => y.slug === m[2]); if (!e) { say("flagship " + x.name + ": no page " + x.page); continue; }
      const A = x.article;
      const attr = '<p><small>Text from the Wikipedia article <a href="' + esc(A.url) + '">' + esc(A.title) + '</a> (<a href="' + esc(A.permalink) + '">revision of ' + esc(A.revision_time.slice(0, 10)) +
        '</a>) by its contributors, licensed <a href="' + esc(A.license_url) + '">' + esc(A.license) + "</a>, quoted unchanged.</small></p>";
      const about = x.lead.map((p) => "<p>" + esc(p) + "</p>").join("") + x.sections.map((s) => "<h3>" + esc(s.heading) + "</h3>" + s.paras.map((p) => "<p>" + esc(p) + "</p>").join("")).join("") + attr;
      const refTxt = (r) => r.url ? '<a href="' + esc(r.url) + '" rel="nofollow">' + esc(r.work || r.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]) + "</a>" : r.work ? esc(r.work) : r.imported ? "imported from " + esc(r.imported) : "";
      const facts = "<ul>" + x.facts.map((f) => {
        const refs = f.refs.filter((r) => r.url || r.work).map(refTxt);
        return "<li><strong>" + esc(f.label) + ":</strong> " + esc(f.value) + ' <small>(<a href="' + esc(f.statement) + '">Wikidata</a>' + (refs.length ? "; source: " + refs.join(", ") : "; no reference given on Wikidata") + ")</small></li>";
      }).join("") + "</ul>";
      const srcs = new Set(); for (const f of x.facts) for (const r of f.refs) if (r.url) srcs.add('<li><a href="' + esc(r.url) + '" rel="nofollow">' + esc(r.work || r.url) + "</a> (cited on Wikidata for: " + esc(f.label.toLowerCase()) + ")</li>");
      const sources = "<ul><li><a href=\"" + esc(x.wikidata) + "\">Wikidata " + x.qid + "</a> (CC0): the facts, each linked to its statement.</li>" +
        '<li><a href="' + esc(A.permalink) + '">Wikipedia: ' + esc(A.title) + "</a>, revision " + A.oldid + " (" + esc(A.revision_time.slice(0, 10)) + "), " + esc(A.license) + ": the text under About.</li>" +
        [...srcs].join("") + "<li>Photo: Wikimedia Commons, credited above.</li><li>Gathered " + esc(x.retrieved) + " by tools/flagships.py.</li></ul>";
      if (String((e.data || {}).sources || "").includes("revision " + A.oldid + " ") && String((e.data || {}).sources || "").includes(esc(x.retrieved))) continue;   // already this version
      const data = Object.assign({}, e.data, { about, facts, sources });
      await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data, status: e.status || "published" }); n++;
    }
    REPORT.flagships = { records: FL.length, updated: n };
    say("flagships: " + n + " of " + FL.length + " pages updated");
  }

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Phase 2: Img Bot photos, one credit line, own data, more record pages, flagships" }); say("deployed: " + (d.build && d.build.status)); REPORT.deploy = d.build && d.build.status; }
  window.OTP2_DONE = true;
  say("done");
})().catch((e) => { (window.OTP2_LOG = window.OTP2_LOG || []).push("STOPPED: " + e.message); console.error(e); window.OTP2_DONE = true; });
