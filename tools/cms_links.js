/* Live trains on station pages, station links on the live map, family trees, map buttons and matching cards:
   1. lets pages read Amtraker (api-v3.amtraker.com) in the site's security settings;
   2. adds "codes" (Amtrak station code -> station page) to the template's rail-places.json, so the live map links to them;
   3. merges cms/features.js and cms/features.css into the template and publishes.
   Run in a signed-in CMS tab:
     window.OTL = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTL.raw + "tools/cms_links.js")).text())
   Progress: window.OTL_LOG; window.OTL_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false }, window.OTL || {});
  const LOG = (window.OTL_LOG = []); window.OTL_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[links]", m); };
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: H, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(m + " " + u + " " + r.status + " " + t.slice(0, 200)); try { return JSON.parse(t); } catch (e) { return t; } };
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const tplFile = async (f) => (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea").value;
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });
  const sid = O.site;

  // 1. security
  const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
  const hosts = [...new Set((st.extra_hosts || []).concat(["api-v3.amtraker.com"]))];
  await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: hosts, report_only: !!st.report_only });
  say("security: " + hosts.length + " hosts");

  // 2. station codes in rail-places.json
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const t = ct.find((x) => x.slug === "stations");
  const list = JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || [];
  const codes = {};
  for (const e of list) if (e.status !== "draft" && /^[A-Z]{3}$/.test(e.data.station_code || "")) codes[e.data.station_code] = t.slug + "-" + e.slug + ".html";
  const places = JSON.parse(await tplFile("rail-places.json"));
  places.codes = codes;
  await put("rail-places.json", JSON.stringify(places));
  say("station codes: " + Object.keys(codes).length);

  // 3. features
  for (const [file, src] of [["site.js", "cms/features.js"], ["style.css", "cms/features.css"]]) {
    const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
    let text = await tplFile(file); const x = text.indexOf(open), y = text.indexOf(close);
    if (x >= 0 && y > x) text = text.slice(0, x) + text.slice(y + close.length);
    await put(file, text.replace(/\s+$/, "") + "\n" + open + "\n" + await raw(src) + "\n" + close + "\n");
  }
  say("features");
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Trains passing here, family trees, map buttons, matching cards" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTL_DONE = true;
})().catch((e) => { (window.OTL_LOG = window.OTL_LOG || []).push("STOPPED: " + e.message); window.OTL_DONE = true; });
