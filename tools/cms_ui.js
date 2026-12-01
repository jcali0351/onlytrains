/* The menu, the photo band and "help improve this page":
   1. replaces the RAILWAY MENU block in the only-trains template's site.js and style.css with cms/menu.js and cms/menu.css
      (the Data dropdown and the simple mobile drop-down);
   2. writes strip-photos.json (the photo band's pool, content/strip-photos.json) into the template;
   3. writes improve.html: the "Add a photo or information" page with its upload form (every page links to it);
   4. merges cms/features.js and cms/features.css and publishes.
   Run in a signed-in CMS tab:
     window.OTU = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTU.raw + "tools/cms_ui.js")).text())
   Progress: window.OTU_LOG; window.OTU_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTU || {});
  const LOG = (window.OTU_LOG = []); window.OTU_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[ui]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const tplFile = async (f) => (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea").value;
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });
  const sid = O.site, nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });

  // 1. the menu block: from its header to the next "ONLY TRAINS:" block header
  for (const [file, src] of [["site.js", "cms/menu.js"], ["style.css", "cms/menu.css"]]) {
    let text = await tplFile(file);
    const head = "/* ===================== ONLY TRAINS: THE RAILWAY MENU";
    const a = text.indexOf(head); if (a < 0) throw new Error("no menu block in " + file);
    let b = text.indexOf("/* ===================== ONLY TRAINS:", a + head.length); if (b < 0) b = text.indexOf("/* OT-FEATURES START */", a);
    if (b < 0) throw new Error("no end of the menu block in " + file);
    const mine = (await raw(src)).trim();
    text = text.slice(0, a) + mine + "\n\n\n" + text.slice(b);
    await put(file, text);
    say("menu: " + file);
  }

  // 1b. the homepage slideshow: phones load the 800-pixel copies (the gallery's own thumbnails) instead of the 1600-pixel ones
  {
    let text = await tplFile("site.js");
    const at = text.indexOf("THE HERO SLIDESHOW"), anchor = "  if (slides.length < 2) return;\n", k = text.indexOf(anchor, at);
    if (at >= 0 && k > at && text.indexOf("OT-SMALL-SLIDES", at) < 0) {
      const add = "  // OT-SMALL-SLIDES: phones and narrow windows get the 800-pixel copies\n" +
        '  if (window.innerWidth < 900) Array.prototype.forEach.call(gal.querySelectorAll(".tw-gal-item img"), function (img, i) { if (slides[i] && img.getAttribute("src")) slides[i].src = img.getAttribute("src"); });\n';
      text = text.slice(0, k + anchor.length) + add + text.slice(k + anchor.length);
      await put("site.js", text); say("slideshow: small pictures on phones");
    } else say("slideshow: " + (text.indexOf("OT-SMALL-SLIDES", at) >= 0 ? "already sized" : "anchor not found"));
  }

  // 1c. opening texts and their photos: content/intros.json replaces a page's first text block; railroads.html's
  //     **bold** markers become real bold; intro-photos.json lists the photos placed beside the opening paragraphs
  {
    const list0 = await (await fetch("/sites/" + sid + "/pages")).text();
    const pg = {}; list0.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pg[s || "index"] = +id; return ""; });
    const intros = JSON.parse(await raw("content/intros.json"));
    for (const slug of Object.keys(intros).concat(["railroads"])) {
      if (!pg[slug]) continue;
      const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pg[slug])).querySelector("#builder-data").textContent);
      const t = bd.blocks.find((b) => b.type === "text"); if (!t) continue;
      let body = intros[slug] || t.data.body || "";
      body = body.replace(/\*\*([^*<>]+)\*\*/g, "<strong>$1</strong>");
      if (body === t.data.body) continue;
      t.data.body = body;
      await api("PATCH", "/api/pages/" + pg[slug], { blocks: bd.blocks });
      say("opening text: " + slug);
    }
    const photos = JSON.parse(await raw("content/intro-photos.json"));
    const media = ((await api("GET", "/api/sites/" + sid + "/media")).items || []).filter((m) => /^rr-.+-train$/.test(m.title || ""));
    // chosen by eye from the media library's railroad photos: locomotives and trains clearly in view
    const TOP = ["csx-transportation", "kansas-city-southern-railway", "brightline", "new-york-central-railroad", "burlington-northern-railroad", "baltimore-and-ohio-railroad"];
    const seen = new Set(), rr = [];
    for (const k of TOP) {
      const m = media.find((x) => x.title.replace(/^rr-|-train$/g, "").startsWith(k) && !seen.has(x.title));
      if (!m) continue;
      seen.add(m.title);
      const slug = m.title.replace(/^rr-|-train$/g, "");
      rr.push({ src: "media/" + ((m.variants && m.variants["800"]) || m.url).split("/").pop(), t: (m.alt || "").replace(/^An? /, "") || slug, c: (m.caption || "").split(/, via Wikimedia| — /)[0], h: "railroads-" + slug + ".html" });
    }
    if (rr.length) photos.railroads = rr.slice(0, 6);
    await put("intro-photos.json", JSON.stringify(photos));

    // every photo in the media library (not logos, icons or small pictures), for the scrolling thumbnails in the
    // homepage's call to action: Commons photos as small Commons thumbnails, the others as their 800-pixel copies
    const all = ((await api("GET", "/api/sites/" + sid + "/media")).items || []).filter((m) => m.kind === "image" && !/logo|icon|herald|emblem|favicon/i.test((m.title || "") + " " + (m.filename || "")) && (m.width || 0) >= 600);
    const tm = all.map((m) => {
      const cm = /commons\.wikimedia\.org\/wiki\/File:([^\s"<]+)/.exec(m.caption || "");
      const t = (m.alt || m.title || "").replace(/^An? /, "");
      const h = /^rr-.+-train$/.test(m.title || "") ? "railroads-" + m.title.replace(/^rr-|-train$/g, "") + ".html" : "";
      return cm ? { f: decodeURIComponent(cm[1]).replace(/_/g, " "), t, h } : { src: "media/" + ((m.variants && m.variants["800"]) || m.url).split("/").pop(), t, h };
    });
    await put("train-media.json", JSON.stringify(tm));
    say("train media thumbnails: " + tm.length);
    say("opening photos: " + Object.keys(photos).map((k) => k + " " + photos[k].length).join(", "));
  }

  // 1d. the Rolling Stock Photo Database page (features.js 36 draws it from data/rollingstock/)
  {
    const list1 = await (await fetch("/sites/" + sid + "/pages")).text();
    const pg = {}; list1.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pg[s || "index"] = +id; return ""; });
    const blocks = [
      nb("text", { heading: "Rolling stock of the world", body:
        "<p>Locomotives get the attention, but the cars behind them do the railway's real work. This database gathers photographs of freight cars, passenger cars and cabooses from around the world, sorted into thirty kinds, from boxcars, hoppers and tank cars to sleeping cars, dome cars and rotary snowplows. Each kind opens with an introduction to what the cars carry, how they work and how to recognize them, followed by hundreds of photos you can search and filter by country, railway or owner, and the decade the photo was taken.</p>" +
        "<p>Every photo is freely licensed on Wikimedia Commons and credited to its photographer. Open any photo to see everything known about it: the railway or company that owned the car, its reporting mark and number where the photographer recorded them, where and when it was taken, the photographer's own description and the license. Many photos show cars in everyday service; others show survivors at museums and heritage railways, where cabooses, stock cars, railway post office cars and wooden coaches that vanished from regular service can still be seen.</p>" +
        "<p>Reading rolling stock is one of the pleasures of watching trains. A passing manifest freight is a lesson in what a region makes and buys: covered hoppers of grain and plastics, centerbeams of lumber, tank cars of chemicals, boxcars of paper. Use this database to learn the kinds, then see how many you can spot from a safe public place. The glossary explains each type in depth, and the reporting marks article shows how to read the letters and numbers on every car.</p>" +
        "<p>The collection grows as photographers share their work. If you have photos of freight or passenger cars, especially rare types or cars from railroads that no longer exist, you can send them using the link at the bottom of any page.</p>" }),
      nb("html", { html: '<div class="ot-stockdb"></div>' }),
      nb("faq", { heading: "Questions about rolling stock", intro: "", open_first: false, structured_data: true, items: [
        { question: "What is rolling stock?", answer: "All the vehicles that run on a railway: locomotives, freight cars, passenger cars and maintenance equipment. This database focuses on the cars rather than the locomotives." },
        { question: "Where do the photos come from?", answer: "From Wikimedia Commons, the free media library, where photographers share their work under open licenses. Each photo is credited to its photographer with its license." },
        { question: "Why do some photos show old or preserved cars?", answer: "Many kinds of cars, such as cabooses, stock cars and railway post office cars, left regular service decades ago and now survive at museums and heritage railways." },
        { question: "How can I identify a freight car?", answer: "Look at its shape and features, then read its reporting mark and number. The glossary articles on boxcars, hoppers, tank cars, flatcars and reporting marks explain what to look for." } ] }),
    ];
    let id = pg["rolling-stock"];
    if (!id) id = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Rolling stock", slug: "rolling-stock" })).id;
    await api("PATCH", "/api/pages/" + id, { title: "Rolling stock", blocks, in_menu: true, seo_title: "Rolling Stock Photo Database: Freight Cars, Passenger Cars and Cabooses",
      seo_description: "Thousands of freely licensed photos of freight cars, passenger cars and cabooses from around the world, in 30 kinds, with owners, numbers, places, dates and photographers." });
    say("rolling-stock.html: " + id);
  }

  // 1e. Safety (the 2,000-word guide in content/safety.json, the accident map, its FAQ; in the main menu) and the
  //     Stations world map; Safety and Rolling stock join the menu order
  {
    const list2 = await (await fetch("/sites/" + sid + "/pages")).text();
    const pg = {}; list2.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pg[s || "index"] = +id; return ""; });
    const bdOf = async (slug) => JSON.parse((await doc("/sites/" + sid + "/builder/" + pg[slug])).querySelector("#builder-data").textContent);
    if (pg.safety) {
      const S = JSON.parse(await raw("content/safety.json")), bd = await bdOf("safety");
      const faq = bd.blocks.filter((b) => b.type === "faq");
      const blocks = [nb("text", { heading: S.heading, body: S.body }), nb("html", { html: '<h2>Railway accidents around the world</h2><div class="ot-accidents"></div>' })].concat(faq);
      await api("PATCH", "/api/pages/" + pg.safety, { title: "Rail safety", blocks, in_menu: true, seo_title: "Rail Safety: Crossings, Tracks, Stations and a Map of Train Accidents Worldwide",
        seo_description: "How to stay safe around railroad tracks, grade crossings, stations and electrified lines, how railways prevent accidents, and a map of railway accidents around the world." });
      say("safety.html");
    }
    if (pg.stations) {
      const bd = await bdOf("stations");
      if (!bd.blocks.some((b) => b.type === "html" && /ot-allstations/.test(b.data.html || ""))) {
        const at = bd.blocks.findIndex((b) => b.type === "collection");
        bd.blocks.splice(at >= 0 ? at + 1 : bd.blocks.length, 0, nb("html", { html: '<h2>Every railway station in the world</h2><div class="ot-allstations"></div>' }));
        await api("PATCH", "/api/pages/" + pg.stations, { blocks: bd.blocks });
        say("stations: world map");
      }
    }
    // menu order: the live menu's pages, with Rolling stock after Railroads and Safety after Railcams
    const nav = (await doc("/sites/" + sid + "/preview/index")).querySelectorAll("#menu a[href]");
    let order = [...nav].map((a) => (a.getAttribute("href") || "").replace(/^.*\/preview\//, "").replace(/^\.?\//, "").replace(/\.html.*$/, "") || "index").filter((s) => pg[s]);
    order = order.filter((s) => s !== "rolling-stock" && s !== "safety");
    const after = (s, x) => { const i = order.indexOf(s); order.splice(i >= 0 ? i + 1 : order.length, 0, x); };
    if (pg["rolling-stock"]) after("railroads", "rolling-stock");
    if (pg.safety) after("railcams", "safety");
    await api("POST", "/api/sites/" + sid + "/pages/order", { ids: [...new Set(order)].map((s) => pg[s]) }).then(() => say("menu order: " + order.join(", "))).catch((e) => say("menu order: " + e.message));
  }

  // 2. the photo band's pool
  await put("strip-photos.json", await raw("content/strip-photos.json"));
  await put("fold-photos.json", await raw("content/fold-photos.json"));
  say("photo band pool");

  // 3. improve.html
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  const f = (label, type, extra) => Object.assign({ accept: "both", help: "", label, max_mb: 10, options: "", placeholder: "", required: false, type, width: "full" }, extra || {});
  const blocks = [
    nb("text", { heading: "Add a photo or information", body:
      "<p>Every page on Only Trains can be better: a sharper photo, a missing date, a locomotive that has moved to a new museum, the story of a station told by someone who worked there. Use this form to send a photo or information about any page. An editor reads every contribution, checks it and adds it to the page, with credit to you.</p>" +
      "<ul><li><strong>Photos:</strong> send photos you took yourself, or tell us where an openly licensed photo can be found. Include where and when it was taken and what it shows: the railroad, the locomotive's number, the train's name.</li>" +
      "<li><strong>Corrections:</strong> tell us what is wrong and what it should say, with a source if you have one, such as a railroad's own website, a museum, a book or a timetable.</li>" +
      "<li><strong>More information:</strong> history, technical details, what happened to a locomotive, opening hours of a museum, events on a heritage railway. First-hand knowledge is welcome; say how you know it.</li>" +
      "<li><strong>Please don't</strong> send photos taken while trespassing on railway property, other people's photos without permission, or personal details of railway staff. See <a href=\"safety.html\">Safety</a>.</li></ul>" }),
    nb("contact_form", { heading: "Send your contribution", intro: "Fields marked with a star are required. Photos up to 10 MB each, JPEG or PNG.", button_text: "Send my contribution",
      consent: true, consent_text: "I agree that Only Trains may store my details to reply to me, and may publish what I send, with credit to me.",
      preset: "contact", recipient_email: "", redirect: "", success_message: "Thank you! Your contribution is on its way to an editor, who will review it and reply by email if there are any questions.",
      fields: [
        f("Your name", "text", { required: true, width: "half" }),
        f("Email", "email", { required: true, width: "half" }),
        f("Page you are improving", "text", { required: true, placeholder: "The page's name or address", help: "Filled in for you when you come here from a page." }),
        f("What are you sending?", "radio", { required: true, options: "A photo\nA correction\nMore information\nA source or link" }),
        f("Photo", "file", { accept: "images", help: "Optional. A photo you took or have the right to share." }),
        f("Second photo", "file", { accept: "images" }),
        f("Where and when was the photo taken?", "text", { placeholder: "For example: Horseshoe Curve, Pennsylvania, June 2025" }),
        f("Your contribution", "textarea", { required: true, placeholder: "What should we add or change? Tell us what the photo shows, or what the page should say." }),
        f("Source", "text", { placeholder: "A link, book, timetable or how you know" }),
        f("How should we credit you?", "text", { width: "half", placeholder: "Your name or photographer name" }),
        f("Photo permission", "checkbox", { help: "Tick if you took the photo yourself and are happy for Only Trains to publish it with credit.", options: "I took this photo and agree that Only Trains may publish it" }),
      ] }),
  ];
  let pid = pages.improve;
  if (!pid) pid = (await api("POST", "/api/sites/" + sid + "/pages", { title: "Add a photo or information", slug: "improve" })).id;
  await api("PATCH", "/api/pages/" + pid, { title: "Add a photo or information", blocks, in_menu: false, seo_title: "Add a Photo or Information | Only Trains",
    seo_description: "Send a photo, a correction or more information about any page on Only Trains. An editor reviews every contribution and credits you." });
  say("improve.html: " + pid);

  // 4. features
  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = await tplFile(file); const x = text.indexOf(open), y = text.indexOf(close);
    if (x >= 0 && y > x) text = text.slice(0, x) + text.slice(y + close.length);
    await put(file, text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n");
  }
  say("features");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Data menu, mobile drop-down, photo band, help improve this page" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTU_DONE = true;
})().catch((e) => { (window.OTU_LOG = window.OTU_LOG || []).push("STOPPED: " + e.message); window.OTU_DONE = true; });
