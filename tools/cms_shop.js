/* Only Trains: the train shop → the live CMS site (site 59), added without touching anything else.
   Run in a browser tab signed in to cms.tenshisystems.com:
     window.OTSHOP = { raw: "https://raw.githubusercontent.com/jcali0351/onlytrains/<commit>/", deploy: true };
     eval(await (await fetch(OTSHOP.raw + "tools/cms_shop.js")).text())
   What it does (safe to run again, everything is matched by name):
   1. site.js and style.css: cms/shop.js and cms/shop.css between OT-SHOP markers at the end (the other installers only
      replace their own blocks, so this one stays)
   2. template files shop/art.js (cms/shop-art.js), shop/catalog.json and shop/products.json (data/site/store/, from
      tools/build_store.py)
   3. pages shop (in the menu, last), product, cart, order, shop-admin (out of the menu)
   4. the security policy lets the pages call the shop's Worker
   Progress: window.OTSHOP_LOG; window.OTSHOP_DONE turns true at the end. */
(async () => {
  const O = Object.assign({ site: 59, tpl: "only-trains", deploy: false, worker: "onlytrains-shop.jcali0351.workers.dev" }, window.OTSHOP || {});
  const LOG = (window.OTSHOP_LOG = []); window.OTSHOP_DONE = false;
  const say = (m) => { LOG.push(m); console.log("[Only Trains shop]", m); };
  if (!O.raw) throw new Error("set OTSHOP.raw");
  const H = { "X-Tenshi": "1", "Content-Type": "application/json" };
  async function api(method, url, body) {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(url, { method, headers: H, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" });
      const t = await r.text();
      if (r.ok) { try { return t ? JSON.parse(t) : {}; } catch (e) { return t; } }
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 2000 * (i + 1))); continue; }
      throw new Error(method + " " + url + " → " + r.status + " " + t.slice(0, 300));
    }
    throw new Error(method + " " + url + " failed after retries");
  }
  const raw = async (p) => { const r = await fetch(O.raw + p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.text(); };
  const doc = async (u) => new DOMParser().parseFromString(await (await fetch(u, { cache: "no-store" })).text(), "text/html");
  const tplFile = async (f) => { const ta = (await doc("/templates/" + O.tpl + "?file=" + f)).querySelector("textarea"); if (!ta) throw new Error("couldn't read " + f); return ta.value; };
  const put = (path, text) => api("PUT", "/api/templates/" + O.tpl + "/file", { path, text });
  const nb = (type, data) => ({ id: Math.random().toString(16).slice(2, 10), type, data });
  const sid = O.site;

  // 1. the shop's code in its own block at the end of site.js and style.css
  const open = "/* OT-SHOP START */", close = "/* OT-SHOP END */";
  for (const [file, src] of [["site.js", "cms/shop.js"], ["style.css", "cms/shop.css"]]) {
    let text = await tplFile(file); const a = text.indexOf(open), b = text.indexOf(close);
    if (a >= 0 && b > a) text = text.slice(0, a) + text.slice(b + close.length);
    await put(file, text.replace(/\s+$/, "") + "\n" + open + "\n" + (await raw(src)).trim() + "\n" + close + "\n");
  }
  say("template: shop block");

  // 2. the artwork module and the catalogue
  await put("shop/art.js", await raw("cms/shop-art.js"));
  for (const f of ["catalog", "products"]) await put("shop/" + f + ".json", await raw("data/site/store/" + f + ".json"));
  say("template files: shop/art.js, shop/catalog.json, shop/products.json");

  // 3. the pages
  const list = await (await fetch("/sites/" + sid + "/pages", { cache: "no-store" })).text();
  const pages = {}; list.replace(/data-id="(\d+)"[\s\S]*?<small>\/([a-z0-9-]*?)(?:\.html)? ·/g, (_, id, s) => { pages[s || "index"] = +id; return ""; });
  async function page(slug, title, html, inMenu, seoTitle, seoDesc) {
    let id = pages[slug];
    if (!id) { id = (await api("POST", "/api/sites/" + sid + "/pages", { title, slug })).id; pages[slug] = id; }
    await api("PATCH", "/api/pages/" + id, { title, blocks: [nb("html", { html })], in_menu: inMenu, seo_title: seoTitle, seo_description: seoDesc });
    say(slug + ".html: " + id);
  }
  await page("shop", "Shop", '<h1>The train shop</h1><div class="ots-shop"></div>', true,
    "The Train Shop: T-shirts, Hoodies, Mugs, Posters and More of 1,779 Trains | Only Trains",
    "Train T-shirts, hoodies, mugs, magnets, stickers, ornaments, posters, canvas prints, jigsaw puzzles and a 2027 calendar, drawn from each train's real record, printed to order and shipped worldwide.");
  await page("product", "Train gifts", '<h1>Train gifts</h1><div class="ots-product"></div>', false,
    "Train T-shirts, Mugs, Posters and More | Only Trains", "Your train on a T-shirt, hoodie, mug, magnet, sticker, poster or puzzle, in blueprint, line drawing or badge style. Printed to order and shipped worldwide.");
  await page("cart", "Your cart", '<h1>Your cart</h1><div class="ots-cart"></div>', false, "Your Cart | Only Trains", "Your train shop cart.");
  await page("order", "Your order", '<h1>Your order</h1><div class="ots-order"></div>', false, "Your Order | Only Trains", "Your Only Trains order.");
  await page("shop-admin", "Shop orders", "<h1>Shop orders</h1><p>For the shop's moderators: every order, its payment and its progress at Printful. The moderator key stays in this browser tab.</p><div class=\"ots-shop-admin\"></div>", false,
    "Shop Orders | Only Trains", "Shop orders for moderators.");

  // 4. the pages may call the shop's Worker
  { const sec = await api("GET", "/api/sites/" + sid + "/security"); const st = sec.settings || sec;
    const hosts = [...new Set((st.extra_hosts || []).concat([O.worker]))];
    await api("PUT", "/api/sites/" + sid + "/security", { extra_hosts: hosts, report_only: !!st.report_only }); say("security: " + O.worker); }

  if (O.deploy) { const d = await api("POST", "/api/sites/" + sid + "/deploy", { note: "Only Trains: the train shop" }); say("deployed: " + ((d.build && d.build.status) || "") + " " + (d.url || "")); }
  window.OTSHOP_DONE = true;
})().catch((e) => { (window.OTSHOP_LOG = window.OTSHOP_LOG || []).push("STOPPED: " + e.message); window.OTSHOP_DONE = true; });
