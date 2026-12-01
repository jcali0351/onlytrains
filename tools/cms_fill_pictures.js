/* A photo for every record that had none: uploads each photo found by tools/fill_pictures.py (content/fill-pictures.json)
   from Wikimedia Commons into the Media Center, credited like the site's other Commons photos ("author, license, via
   Wikimedia Commons — page"), and sets it as the record's picture. Records that already have a picture are skipped.
   Run in a signed-in CMS tab:
     window.OTF = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTF.raw + "tools/cms_fill_pictures.js")).text())
   Progress: window.OTF_LOG, window.OTF_N; window.OTF_DONE. Safe to run again. */
(async () => {
  const O = Object.assign({ site: 59, deploy: false }, window.OTF || {});
  const LOG = (window.OTF_LOG = []); window.OTF_DONE = false; window.OTF_N = 0;
  const say = (m) => { LOG.push(m); console.log("[pictures]", m); };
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
  const F = JSON.parse(await (await fetch(O.raw + "content/fill-pictures.json", { cache: "no-store" })).text());
  const ct = JSON.parse((await doc("/sites/" + sid + "/content")).querySelector("#ct-data").textContent).types;
  const byId = {};
  for (const t of ct) {
    const pf = (t.fields || []).filter((f) => f.type === "media").map((f) => f.name); if (!pf.length) continue;
    const E = JSON.parse((await doc("/sites/" + sid + "/content/" + t.id)).querySelector("#en-data").textContent).entries || [];
    E.forEach((e) => { byId[e.id] = { e, field: pf[0], has: pf.some((n) => e.data && e.data[n]) }; });
  }
  let todo = Object.keys(F).filter((id) => F[id] && F[id].file && byId[id] && !byId[id].has);
  if (O.from != null) todo = todo.filter((id) => Object.keys(F).indexOf(id) >= O.from);   // a second runner can take the later part of the list
  say("to do: " + todo.length);
  let i = 0, ok = 0, bad = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (i < todo.length) {
      const id = todo[i++], f = F[id], { e, field } = byId[id];
      try {
        let r = await fetch(f.url); if (!r.ok) r = await fetch(f.orig); if (!r.ok) throw new Error("download " + r.status);
        const blob = await r.blob();
        const ext = /png/.test(blob.type) ? ".png" : ".jpg";
        const fd = new FormData(); fd.append("files", new File([blob], e.slug + "-photo" + ext, { type: blob.type || "image/jpeg" }));
        const up = await api("POST", "/api/sites/" + sid + "/media", null, fd);
        const m = (up.items || [])[0]; if (!m) throw new Error("upload: " + JSON.stringify(up.errors || up).slice(0, 120));
        const caption = f.a + ", " + f.l + ", via Wikimedia Commons — " + f.page;
        await api("PATCH", "/api/media/" + m.id, { alt: e.title.replace(/&amp;/g, "&"), caption, title: e.slug + "-photo", category: "Wikimedia Commons" }).catch(() => api("PUT", "/api/media/" + m.id, { alt: e.title, caption, title: e.slug + "-photo" }).catch(() => {}));
        await api("PUT", "/api/entries/" + e.id, { title: e.title, slug: e.slug, data: Object.assign({}, e.data, { [field]: m.id }), status: e.status || "published" });
        ok++;
      } catch (err) { bad++; say(e.title + ": " + err.message); }
      window.OTF_N = ok + bad;
    }
  }));
  say("photos added: " + ok + ", failed: " + bad);
  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "A photo for " + ok + " records" }); say("deployed: " + (d.build && d.build.status)); }
  window.OTF_DONE = true;
})().catch((e) => { (window.OTF_LOG = window.OTF_LOG || []).push("STOPPED: " + e.message); window.OTF_DONE = true; });
