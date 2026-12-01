
/* ===================== ONLY TRAINS: THE RAILWAY MENU (styles: menu.css block at the end of style.css) =====================
   The data pages (Locomotives, Railroads, Rolling stock, Heritage railways, Stations, Museums, Model trains, World trains, Glossary)
   are grouped under one "Data" item: a dropdown on wide screens (hover, focus or click), a section that slides open on
   phones. Phones and narrow windows (900px and less): a simple menu that drops down under the header.
   Installed into the only-trains template by tools/cms_menu.js. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), menu = document.getElementById("menu"), inner = top && top.querySelector(".top-in");
  if (!top || !menu || !inner || menu.querySelector(".ot-dd")) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, NARROW = 900;
  var html = document.documentElement;
  var kids = function (sel) { return Array.prototype.filter.call(menu.children, function (el) { return el.matches(sel); }); };

  // the Data group, placed where its first page was
  var DATA = ["locomotives", "railroads", "rolling-stock", "heritage-railways", "stations", "museums", "model-trains", "world-trains", "glossary"];
  var slug = function (a) { return (a.getAttribute("href") || "").replace(/^\.?\//, "").replace(/\.html(#.*)?$/, ""); };
  var data = DATA.map(function (s) { return kids("a").filter(function (a) { return slug(a) === s; })[0]; }).filter(Boolean);
  var dd = null, ddBtn = null;
  if (data.length) {
    dd = document.createElement("div"); dd.className = "ot-dd";
    var here = data.some(function (a) { return a.getAttribute("aria-current") === "page"; });
    dd.innerHTML = '<button type="button" class="ot-dd-btn" aria-expanded="false"' + (here ? ' data-current="1"' : "") + '>Data<svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><div class="ot-dd-panel" role="group" aria-label="Data"><div class="ot-dd-in"></div></div>';
    menu.insertBefore(dd, data[0]);
    var box = dd.querySelector(".ot-dd-in"); ddBtn = dd.querySelector(".ot-dd-btn");
    data.forEach(function (a) { box.appendChild(a); });
    var closeT = null;
    var setDD = function (open) { clearTimeout(closeT); dd.classList.toggle("open", open); ddBtn.setAttribute("aria-expanded", String(open)); };
    var wide = function () { return window.innerWidth > NARROW; };
    ddBtn.addEventListener("click", function (e) { e.stopPropagation(); setDD(!dd.classList.contains("open")); });
    dd.addEventListener("mouseenter", function () { if (wide()) setDD(true); });
    dd.addEventListener("mouseleave", function () { if (wide()) closeT = setTimeout(function () { setDD(false); }, 200); });
    dd.addEventListener("focusout", function (e) { if (wide() && !dd.contains(e.relatedTarget)) setDD(false); });
    document.addEventListener("click", function (e) { if (wide() && !dd.contains(e.target)) setDD(false); });
    dd.addEventListener("keydown", function (e) { if (e.key === "Escape" && dd.classList.contains("open")) { e.stopPropagation(); setDD(false); ddBtn.focus(); } });
  }

  // items arrive one by one; the Live map button gets its signal lamp
  var tops = kids("a").concat(ddBtn ? [ddBtn] : []).sort(function (x, y) { return x.compareDocumentPosition(y) & 4 ? -1 : 1; });
  tops.forEach(function (a, i) {
    (a === ddBtn ? dd : a).style.setProperty("--i", i);
    if (/live-map/.test(a.getAttribute("href") || "") && !a.querySelector(".ot-lamp")) a.insertAdjacentHTML("afterbegin", '<span class="ot-lamp" aria-hidden="true"></span>');
  });
  if (!still) { html.classList.add("ot-menu-ready"); requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add("ot-menu-in"); }); }); }

  // the gliding highlight on the top-level items (not on the Live map button)
  var glow = document.createElement("span"); glow.className = "ot-glow"; glow.setAttribute("aria-hidden", "true");
  menu.insertBefore(glow, menu.firstChild);
  var plain = tops.filter(function (a) { return !a.classList.contains("tc-cta") && !a.classList.contains("menu-call"); });
  var current = kids('a[aria-current="page"]')[0] || (ddBtn && ddBtn.getAttribute("data-current") ? ddBtn : null);
  function place(a, instant) {
    if (!a || window.innerWidth <= NARROW) { glow.classList.remove("on"); return; }
    var m = menu.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (instant) glow.style.transition = "none";
    glow.style.width = r.width + "px"; glow.style.transform = "translateX(" + (r.left - m.left) + "px)"; glow.classList.add("on");
    plain.forEach(function (l) { l.classList.toggle("ot-hot", l === a); });
    if (instant) { void glow.offsetWidth; glow.style.transition = ""; }
  }
  plain.forEach(function (a) {
    (a === ddBtn ? dd : a).addEventListener("mouseenter", function () { place(a); });
    a.addEventListener("focus", function () { place(a); });
  });
  menu.addEventListener("mouseleave", function () { if (current) place(current); else { glow.classList.remove("on"); plain.forEach(function (l) { l.classList.remove("ot-hot"); }); } });
  function settle() { if (current) place(current, true); else glow.classList.remove("on"); }
  window.addEventListener("resize", settle);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  setTimeout(settle, 500);

  // the header slims on scroll; the progress rail fills as you read
  var rail = document.createElement("div"); rail.className = "ot-rail"; rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = "<i></i>";
  top.appendChild(rail);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || 0, max = document.documentElement.scrollHeight - window.innerHeight, p = max > 0 ? Math.min(1, y / max) : 0;
    html.classList.toggle("ot-scrolled", y > 30);
    rail.style.setProperty("--ot-p", p.toFixed(4));
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // narrow windows and phones: a simple menu that drops down under the header
  var old = top.querySelector(".menu-btn"), burger = document.createElement("button");
  burger.type = "button"; burger.className = "ot-burger"; burger.setAttribute("aria-controls", "menu"); burger.setAttribute("aria-expanded", "false");
  burger.innerHTML = '<i aria-hidden="true"><b></b></i><span>Menu</span>';
  (old || menu).insertAdjacentElement("beforebegin", burger);
  function setOpen(open) {
    html.classList.toggle("ot-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.querySelector("span").textContent = open ? "Close" : "Menu";
    if (open && dd && ddBtn.getAttribute("data-current")) { dd.classList.add("open"); ddBtn.setAttribute("aria-expanded", "true"); }   // the section holding this page starts open
  }
  burger.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!html.classList.contains("ot-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && html.classList.contains("ot-open")) { setOpen(false); burger.focus(); } });
  document.addEventListener("click", function (e) { if (html.classList.contains("ot-open") && !top.contains(e.target)) setOpen(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > NARROW && html.classList.contains("ot-open")) setOpen(false); });
})();
