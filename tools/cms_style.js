/* Only Trains: publish a styles-only change (cms/features.css) to the CMS template, nothing else.
   Run in a tab signed in to cms.tenshisystems.com:
     window.OTS = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<new commit>/", oldRaw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<live commit>/", deploy: true };
     eval(await (await fetch(OTS.raw + "tools/cms_style.js")).text())
   It replaces only the OT-FEATURES block of the template's style.css, and only if that block is exactly features.css at oldRaw
   (what is live), so nothing edited in the CMS is overwritten. Progress: window.OTS_LOG, window.OTS_DONE. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: true }, window.OTS || {});
  const LOG = (window.OTS_LOG = []); window.OTS_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Only Trains style]", m); };
  if (!O.raw || !O.oldRaw) throw new Error("set OTS.raw and OTS.oldRaw");
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  const get = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };
  const open = "/* OT-FEATURES START */", close = "/* OT-FEATURES END */";
  const ta = new DOMParser().parseFromString(await get("/templates/" + O.tpl + "?file=style.css"), "text/html").querySelector("textarea");
  if (!ta || !ta.value) throw new Error("couldn't read style.css");
  const text = ta.value, a = text.indexOf(open), b = text.indexOf(close);
  if (a < 0 || b < a) throw new Error("no OT-FEATURES block in style.css: nothing changed");
  const liveBlock = text.slice(a + open.length, b).trim();
  const was = (await get(O.oldRaw + "cms/features.css")).trim(), want = (await get(O.raw + "cms/features.css")).trim();
  if (liveBlock === want) say("already live");
  else if (liveBlock !== was) throw new Error("the live features block is not features.css at oldRaw: nothing changed");
  else {
    const next = text.slice(0, a) + open + "\n" + want + "\n" + text.slice(b);
    const r = await fetch("/api/templates/" + O.tpl + "/file", { method: "PUT", headers: H, body: JSON.stringify({ path: "style.css", text: next }) });
    if (!r.ok) throw new Error("style.css " + r.status + " " + (await r.text()).slice(0, 200));
    say("style.css features block updated");
  }
  if (O.deploy) { const d = await fetch("/api/sites/" + O.site + "/deploy", { method: "POST", headers: H, body: JSON.stringify({ note: O.note || "Only Trains: style update" }) }); say("deploy " + d.status + " " + (await d.text()).slice(0, 100)); }
  window.OTS_DONE = true;
})().catch((e) => { (window.OTS_LOG = window.OTS_LOG || []).push("STOPPED: " + e.message); window.OTS_DONE = true; });
