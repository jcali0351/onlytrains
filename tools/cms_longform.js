/* The longer story: about 1,000 words for every train record, from the record's own English Wikipedia article (CC BY-SA 4.0,
   credited with a link to the article and the licence; nothing written in, nothing padded). Records whose article is shorter
   get the whole article. Reference, "See also" and link sections are left out.
     Locomotives (type 1): appended to the description under "The longer story", before the photo credit; the curated
       paragraphs at the top stay as they are. Running again replaces that block.
     World trains (type 22): the About text (until now the article's opening paragraph) becomes the longer version.
   Run in a signed-in CMS tab:
     window.OLF = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", apply: false, words: 1000 };
     eval(await (await fetch(OLF.raw + "tools/cms_longform.js")).text())
   apply:false only builds the texts (window.OLF_OUT); apply:true saves them, deploy:true then publishes.
   Progress: window.OLF_LOG, window.OLF_N, window.OLF_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, types: [1, 22], words: 1000, apply: false, deploy: false, only: null }, window.OLF || {});
  const LOG = (window.OLF_LOG = []); window.OLF_DONE = false; window.OLF_N = 0; const OUT = (window.OLF_OUT = {});
  const say = (m) => { LOG.push(m); console.log("[longform]", m); };
  const sid = O.site, UA = { "Api-User-Agent": "OnlyTrainsBuilder/1.0 (https://onlytrains.tenshisystems.com)" };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function api(method, url, body) {
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, { method, headers: { "X-Tenshi": "1", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await sleep(2500 * (i + 1)); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 160));
    }
    throw new Error(method + " " + url + " failed");
  }
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const wc = (s) => (s.match(/\S+/g) || []).length;
  const SKIP = /^(see also|references|notes|footnotes|citations|sources|bibliography|further reading|external links|gallery|literature|works cited|notes and references|references and notes|explanatory notes|general references|specific references|media|images|related|links)$/i;

  async function article(title) {
    const u = "https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&format=json&formatversion=2&origin=*&titles=" + encodeURIComponent(title);
    for (let i = 0; i < 5; i++) {
      try {
        const r = await fetch(u, { headers: UA });
        if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; }
        const p = ((await r.json()).query || {}).pages || [];
        return p[0] && !p[0].missing ? { title: p[0].title, text: p[0].extract || "" } : null;
      } catch (e) { await sleep(3000 * (i + 1)); }
    }
    return null;
  }

  /* Plain article text -> HTML of about O.words words: == headings == become h2/h3, runs of short lines become lists. */
  function shape(text) {
    const blocks = []; let skip = false;
    for (let line of text.split("\n")) {
      line = line.trim(); if (!line) continue;
      const h = line.match(/^(={2,6})\s*(.*?)\s*\1$/);
      if (h) { const lvl = h[1].length; if (lvl === 2) skip = SKIP.test(h[2]); else if (SKIP.test(h[2])) { skip = true; } else if (lvl === 2) skip = false; if (!skip) blocks.push({ h: lvl === 2 ? 2 : 3, t: h[2] }); continue; }
      if (skip) continue;
      if (/\\displaystyle|\{\\|^\s*\^|\[citation needed\]/.test(line)) continue;
      const short = wc(line) < 14 && !/[.!?:"”)]$/.test(line);
      blocks.push(short ? { li: line } : { p: line });
    }
    const html = []; let n = 0, ul = [];
    const flush = () => { if (ul.length) { html.push("<ul>" + ul.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>"); ul = []; } };
    for (let i = 0; i < blocks.length && n < O.words; i++) {
      const b = blocks[i];
      if (b.h) {
        flush();
        const next = blocks.slice(i + 1).find((x) => !x.h || x.h <= b.h);            // a heading with nothing under it is dropped
        if (!next || next.h) continue;
        html.push("<h" + b.h + ">" + esc(b.t) + "</h" + b.h + ">");
      } else if (b.li) { ul.push(b.li); n += wc(b.li); }
      else { flush(); html.push("<p>" + esc(b.p) + "</p>"); n += wc(b.p); }
    }
    flush();
    while (html.length && /^<h\d/.test(html[html.length - 1])) html.pop();
    return { html: html.join(""), words: n };
  }
  const credit = (a, lead) => "<p><small>" + lead + " the Wikipedia article <a href=\"https://en.wikipedia.org/wiki/" + encodeURI(a.title.replace(/ /g, "_")).replace(/\?/g, "%3F") + "\">" + esc(a.title) +
    "</a>, licensed <a href=\"https://creativecommons.org/licenses/by-sa/4.0/\">CC BY-SA 4.0</a>.</small></p>";

  const jobs = [];
  for (const tid of O.types) {
    const E = JSON.parse((await doc("/sites/" + sid + "/content/" + tid)).querySelector("#en-data").textContent).entries || [];
    for (const e of E) {
      if (O.only && !O.only.includes(e.id)) continue;
      const m = JSON.stringify(e.data || {}).match(/https?:\/\/en\.wikipedia\.org\/wiki\/([^"\\#?]+)/);
      if (m) jobs.push({ tid, e, title: decodeURIComponent(m[1]).replace(/_/g, " ") });
    }
  }
  say("records with an article: " + jobs.length);
  let i = 0, ok = 0, bad = 0, thin = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < jobs.length) {
      const { tid, e, title } = jobs[i++];
      try {
        const a = await article(title); if (!a || !a.text) throw new Error("no article text for " + title);
        const s = shape(a.text); if (s.words < 60) throw new Error("article too short (" + s.words + " words)");
        if (s.words < O.words * 0.9) thin++;
        const data = Object.assign({}, e.data);
        if (tid === 22) {
          data.about = s.html + credit(a, "From");
        } else {
          let d = (data.description || "").replace(/<h2>The longer story<\/h2>[\s\S]*?<\/small><\/p>/, "");
          const block = "<h2>The longer story</h2>" + s.html.replace(/<(\/?)h3>/g, "<$1h4>").replace(/<(\/?)h2>/g, "<$1h3>") + credit(a, "The longer story is from");
          const at = d.search(/<p><small>Photo/);
          data.description = at >= 0 ? d.slice(0, at) + block + d.slice(at) : d + block;
        }
        OUT[e.id] = { type: tid, title: e.title, article: a.title, words: s.words };
        if (O.apply) await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data, status: e.status || "published" });
        else OUT[e.id].html = tid === 22 ? data.about : data.description;
        ok++;
      } catch (err) { bad++; say(e.title + ": " + err.message); }
      window.OLF_N = ok + bad;
      await sleep(150);
    }
  }));
  say("longer stories: " + ok + " (" + thin + " under " + Math.round(O.words * 0.9) + " words: the whole article was shorter), skipped: " + bad);
  if (O.apply && O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "The longer story: about " + O.words + " words for " + ok + " train records" }); say("deployed: " + (d.build && d.build.status)); }
  window.OLF_DONE = true;
})().catch((e) => { (window.OLF_LOG = window.OLF_LOG || []).push("STOPPED: " + e.message); window.OLF_DONE = true; });
