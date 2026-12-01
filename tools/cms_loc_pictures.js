/* Historic Library of Congress photographs (HABS/HAER, no known restrictions) for records that had no picture: uploads
   each photo found by tools/loc_records.py (data/loc-records.json, img/loc/<entry id>.jpg) into the Media Center,
   credited "<survey title>. Historic American Buildings Survey / Historic American Engineering Record, Library of
   Congress, no known restrictions — <item link>", and sets it as the record's picture. Records that already have a
   picture are skipped. Run in a signed-in CMS tab:
     window.OTL = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTL.raw + "tools/cms_loc_pictures.js")).text())
   Progress: window.OTL_LOG, window.OTL_N; window.OTL_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, deploy: false }, window.OTL || {});
  const LOG = (window.OTL_LOG = []); window.OTL_DONE = false; window.OTL_N = 0;
  const say = (m) => { LOG.push(m); console.log("[loc pictures]", m); };
  const sid = O.site;
  async function api(method, url, body, form) {
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, { method, headers: form ? { "X-Tenshi": "1" } : { "X-Tenshi": "1", "Content-Type": "application/json" }, body: form || (body ? JSON.stringify(body) : undefined) });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2500 * (i + 1))); continue; }
      throw new Error(method + " " + url + " " + r.status + " " + t.slice(0, 160));
    }
    throw new Error(method + " " + url + " failed");
  }
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const F = JSON.parse(await (await fetch(O.raw + "data/loc-records.json", { cache: "no-store" })).text());
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const byId = {};
  for (const t of ct) {
    const pf = (t.fields || []).filter((f) => f.type === "media").map((f) => f.name); if (!pf.length) continue;
    const E = JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || [];
    E.forEach((e) => { byId[e.id] = { e, field: pf[0], has: pf.some((n) => e.data && e.data[n]) }; });
  }
  const todo = Object.keys(F).filter((id) => byId[id] && !byId[id].has);
  say("to do: " + todo.length);
  let i = 0, ok = 0, bad = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (i < todo.length) {
      const id = todo[i++], f = F[id], { e, field } = byId[id];
      try {
        const r = await fetch(O.raw + f.file); if (!r.ok) throw new Error("download " + r.status);
        const blob = await r.blob();
        const fd = new FormData(); fd.append("files", new File([blob], e.slug + "-loc.jpg", { type: "image/jpeg" }));
        const up = await api("POST", "/api/sites/" + sid + "/media", null, fd);
        const m = (up.items || [])[0]; if (!m) throw new Error("upload: " + JSON.stringify(up.errors || up).slice(0, 120));
        const caption = f.title.replace(/\s+/g, " ") + ". Historic American Buildings Survey / Historic American Engineering Record, Library of Congress, no known restrictions — " + f.item;
        await api("PATCH", "/api/media/" + m.id, { alt: f.title.split(",").slice(0, 2).join(",").trim(), caption, title: e.slug + "-loc", category: "Library of Congress" });
        await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data: Object.assign({}, e.data, { [field]: m.id }), status: e.status || "published" });
        ok++;
      } catch (err) { bad++; say(e.title + ": " + err.message); }
      window.OTL_N = ok + bad;
    }
  }));
  say("photos added: " + ok + ", failed: " + bad);
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Historic Library of Congress photos for " + ok + " records" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTL_DONE = true;
})().catch((e) => { (window.OTL_LOG = window.OTL_LOG || []).push("STOPPED: " + e.message); window.OTL_DONE = true; });
