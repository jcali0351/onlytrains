/* Publish the Only Trains blog posts (posts1.js, posts2.js) and a Blog page on CMS site 59. Run in a signed-in CMS tab with window.OTB = {raw}. */
(async () => {
  const SID = 59, H = { "X-Tenshi": "1", "Content-Type": "application/json" }, RAW = window.OTB.raw;
  window.OT_POSTS = [];
  for (const f of ["cms/posts1.js", "cms/posts2.js"]) eval(await (await fetch(RAW + f)).text());
  const media = {}; for (const m of (await (await fetch("/api/sites/" + SID + "/media")).json()).items) if (m.title) media[m.title] = m.id;
  if (!media["golden-spike-east-and-west-shaking-hands"]) {
    try {
      const b = await (await fetch("https://commons.wikimedia.org/wiki/Special:FilePath/East_and_West_Shaking_hands_at_the_laying_of_last_rail_Union_Pacific_Railroad_-_Restoration.jpg?width=1600")).blob();
      const fd = new FormData(); fd.append("files", new File([b], "golden-spike.jpg", { type: b.type || "image/jpeg" }));
      const up = await (await fetch("/api/sites/" + SID + "/media", { method: "POST", headers: { "X-Tenshi": "1" }, body: fd })).json();
      const id = up.items && up.items[0] && up.items[0].id;
      if (id) { media["golden-spike-east-and-west-shaking-hands"] = id; await fetch("/api/media/" + id, { method: "PATCH", headers: H, body: JSON.stringify({ title: "golden-spike-east-and-west-shaking-hands", alt: "Crews and locomotives meet at Promontory Summit, May 10, 1869", caption: "Andrew J. Russell, 1869, public domain, via Wikimedia Commons" }) }); }
    } catch (e) { /* cover is optional */ }
  }
  const have = {}; for (const p of (await (await fetch("/api/sites/" + SID + "/posts")).json()).posts) have[p.slug] = p.id;
  const out = { posts: 0 };
  for (const p of window.OT_POSTS) {
    const body = { title: p.title, slug: p.slug, excerpt: p.excerpt, body: p.body, tags: p.tags, author: "Only Trains editors", status: "published", cover_media_id: media[p.cover] || null };
    const r = await fetch("/api/sites/" + SID + "/posts" + (have[p.slug] ? "/" + have[p.slug] : ""), { method: have[p.slug] ? "PATCH" : "POST", headers: H, body: JSON.stringify(body) });
    if (r.ok) out.posts++; else out["err " + p.slug] = r.status + " " + (await r.text()).slice(0, 150);
  }
  const list = new DOMParser().parseFromString(await (await fetch("/sites/" + SID + "/pages")).text(), "text/html");
  if (![...list.querySelectorAll("#page-list small")].some((s) => /\/blog\.html/.test(s.textContent))) {
    const pg = await (await fetch("/api/sites/" + SID + "/pages", { method: "POST", headers: H, body: JSON.stringify({ title: "Blog", slug: "blog" }) })).json();
    await fetch("/api/pages/" + pg.id, { method: "PATCH", headers: H, body: JSON.stringify({ title: "Blog", in_menu: true, seo_description: "Stories, guides and railway news from Only Trains.",
      blocks: [{ id: "bt" + Date.now().toString(16).slice(-6), type: "text", data: { heading: "The Only Trains blog", body: "<p>Stories from railroad history, guides for watching and riding trains, and the news shaping American railways, every news story with its sources.</p>" } },
               { id: "bl" + Date.now().toString(16).slice(-6), type: "blog", data: { variant: "featured", heading: "", intro: "", tag: "", limit: 24, columns: "3", show_excerpt: true, show_date: true } }] }) });
    out.page = "created";
  }
  out.deploy = (await (await fetch("/api/sites/" + SID + "/deploy", { method: "POST", headers: H, body: JSON.stringify({ note: "Blog: ten posts" }) })).json()).build.status;
  return out;
})();
