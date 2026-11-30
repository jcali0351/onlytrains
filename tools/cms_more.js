/* Only Trains, round three: departures, quiz, timeline, great rail journeys, where is it now, embeds, rail news, this
   week, and becoming a contributor. Run in a signed-in CMS tab after tools/cms_world.js:
     window.OTX3 = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTX3.raw + "tools/cms_more.js")).text())
   Progress: window.OTX3_LOG; window.OTX3_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTX3 || {});
  const LOG = (window.OTX3_LOG = []); window.OTX3_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[more]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.site;
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });

  // 1. template: features, Leaflet (BSD-2, from unpkg), the embed pages
  async function merge(file, add) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = (await doc("/templates/" + O.tpl + "?file=" + file)).querySelector("textarea").value; const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    await put(file, text.replace(/\s+$/, "") + "\n" + open + "\n" + add + "\n" + close + "\n");
  }
  await merge("site.js", await raw("cms/features.js"));
  await merge("style.css", await raw("cms/features.css"));
  for (const f of ["leaflet.js", "leaflet.css"]) {
    const r = await fetch("https://unpkg.com/leaflet@1.9.4/dist/" + f); if (!r.ok) throw new Error("leaflet " + f + " " + r.status);
    await put("vendor/" + f, "/* Leaflet 1.9.4, BSD-2-Clause, https://leafletjs.com */\n" + await r.text());
  }
  for (const f of ["train_map.html", "railcam.html"]) await put("embed/" + f, await raw("content/embed/" + f));
  say("template: features, Leaflet, embeds");

  // 2. security: live departures in Finland, Norway and Switzerland
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  const hosts = [...new Set((st.extra_hosts || []).concat(["rata.digitraffic.fi", "api.entur.io", "transport.opendata.ch", "unpkg.com"]))].filter((h) => h !== "unpkg.com");
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: hosts, report_only: !!st.report_only });
  say("security: " + hosts.length + " hosts");

  // 3. pages
  const list = await (await fetch("/sites/" + sid + "/pages")).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  async function page(slug, title, blocks, opts) {
    let id = pages[slug];
    if (!id) { const r = await api("POST", "/api/sites/" + sid + "/pages", { title, slug }); id = r.id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, Object.assign({ title, blocks, in_menu: false }, opts || {}));
  }
  const P = (slug, title, heading, body, cls, desc) => page(slug, title, [nb("text", { heading, body }), nb("html", { html: '<div class="' + cls + '"></div>' })], { seo_description: desc });
  await P("departures", "Live departures", "Live departures", "<p>The next trains from any station in Finland, Norway and Switzerland, live from the railways’ open data, refreshed every minute. The same boards appear on those countries’ station pages in the <a href=\"world-trains.html#set=stations\">World Trains Database</a>.</p>", "ot-departures", "Live train departure boards for every station in Finland, Norway and Switzerland.");
  await P("quiz", "Train quiz", "Train quiz", "<p>How well do you know the world’s trains? Guess the train from its photo, guess the country, or play today’s five: the same five for everyone, so you can compare scores.</p>", "ot-quiz", "A train quiz: guess the locomotive or the country from the photo, with a daily five.");
  await P("timeline", "Railway history timeline", "Railway history, decade by decade", "<p>From the first iron railways of the 1800s to today’s high-speed trains: the best-known railways, trains and stations of each decade, from the World Trains Database.</p>", "ot-timeline", "Railway history decade by decade, from 1801 to today.");
  await P("rail-journeys", "Great rail journeys", "Great rail journeys", "<p>The world’s most scenic train rides, from the Glacier Express to the Ghan, on the map with what makes each one special, and a link to book with the operator. Only Trains sells no tickets.</p>", "ot-journeys", "The world's great scenic rail journeys on a map: Glacier Express, the Ghan, California Zephyr, Flåm Line and more.");
  await P("where-now", "Where is it now?", "Where is it now?", "<p>Famous locomotives and trains that survive, on the map where they are kept today: museums, heritage railways and public parks. Search for one, or click a dot.</p>", "ot-wherenow", "Where the world's preserved locomotives are today: museums and heritage railways on a map.");
  await P("embed", "Embed a live map or railcam", "Put a live train map or railcam on your site", "<p>Museums, clubs and blogs can show Only Trains’ live train map or a railcam on their own website, free. Choose what to show, copy the code and paste it into your page.</p>", "ot-embed", "Free live train map and railcam embeds for museums, clubs and blogs.");
  await P("rail-news", "Rail news", "Rail news", "<p>The latest headlines from railways, transport agencies and the railway press around the world, by country. Every headline links to its source.</p>", "ot-news", "Railway news headlines from around the world, by country.");
  await P("this-week", "This week on Only Trains", "This week on Only Trains", "<p>The locomotive and railcam of the week, this week’s railway anniversaries and the latest rail news.</p>", "ot-week", "This week in railways: anniversaries, the locomotive of the week, a railcam and the news.");
  // becoming a contributor: the contact form, asking to be added as a CMS contributor
  let form = null;
  if (pages.contact) { const bd = JSON.parse((await doc("/sites/" + sid + "/builder/" + pages.contact)).querySelector("#builder-data").textContent); form = bd.blocks.find((b) => b.type === "contact_form"); }
  await page("contribute", "Become a contributor", [
    nb("text", { heading: "Become a contributor", body: "<p>Regulars who know their railways can write for Only Trains directly. Contributors get their own sign-in to the editor, write articles and record notes, add photos with their licence, and send each piece for review; an editor checks and publishes it.</p><ul><li><strong>Who:</strong> museum volunteers, heritage railway crews, historians, photographers and railfans who cite their sources.</li><li><strong>What you can do:</strong> write and edit your own drafts, upload photos you own or that are openly licensed, and suggest corrections to any record.</li><li><strong>What we ask:</strong> a source for every fact, permission for every photo, and nothing that encourages trespassing on railway property (see <a href=\"safety.html\">Safety</a>).</li></ul><p>Tell us a little about yourself below, and which railways or subjects you know best. For one-off corrections, <a href=\"submit.html\">submit a record</a> instead.</p>" }),
    form ? Object.assign({}, form, { id: Math.random().toString(16).slice(2, 10), data: Object.assign({}, form.data, { heading: "Ask to become a contributor", intro: "Your name, what you know about, and a link to your work or photos if you have one.", button_text: "Send my request" }) }) : nb("text", { heading: "", body: "<p><a href=\"contact.html\">Contact us</a> to ask.</p>" }),
  ], { seo_description: "Write for Only Trains: become a contributor with your own sign-in and send articles and photos for review." });
  say("pages: departures, quiz, timeline, rail-journeys, where-now, embed, rail-news, this-week, contribute");

  // 4. footer: Around the world, Tools and More (at most 4 columns of 10 links)
  const ch = await api("GET", "/api/sites/" + sid + "/chrome");
  const col = (h) => ch.footer.columns.find((c) => c.heading === h);
  const add = (h, links) => { const c = col(h); if (!c) return; for (const [label, link] of links) if (!c.links.some((x) => x.link === link) && c.links.length < 10) c.links.push({ label, link }); };
  add("Around the world", [["Great rail journeys", "rail-journeys"], ["Where is it now?", "where-now"], ["Timeline", "timeline"], ["Train quiz", "quiz"]]);
  add("Tools", [["Live departures", "departures"], ["Embed a map", "embed"]]);
  add("More", [["Rail news", "rail-news"], ["This week", "this-week"], ["Become a contributor", "contribute"]]);
  await api("PUT", "/api/sites/" + sid + "/chrome", ch);
  say("footer: " + ch.footer.columns.map((c) => c.heading + " " + c.links.length).join(", "));
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Departures, quiz, timeline, rail journeys, where is it now, embeds, rail news, this week, contributors" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTX3_DONE = true;
})().catch((e) => { (window.OTX3_LOG = window.OTX3_LOG || []).push("STOPPED: " + e.message); window.OTX3_DONE = true; });
