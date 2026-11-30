
/* ===================== ONLY TRAINS: THE RAILWAY MENU (styles: menu.css block at the end of style.css) ===================== */
(function () {
  "use strict";
  var top = document.querySelector(".top"), menu = document.getElementById("menu"), inner = top && top.querySelector(".top-in");
  if (!top || !menu || !inner) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, NARROW = 1180;
  var html = document.documentElement, links = Array.prototype.slice.call(menu.querySelectorAll("a"));

  // items arrive one by one; the Live map button gets its signal lamp
  links.forEach(function (a, i) {
    a.style.setProperty("--i", i);
    if (/live-map/.test(a.getAttribute("href") || "") && !a.querySelector(".ot-lamp")) a.insertAdjacentHTML("afterbegin", '<span class="ot-lamp" aria-hidden="true"></span>');
  });
  if (!still) { html.classList.add("ot-menu-ready"); requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add("ot-menu-in"); }); }); }

  // the gliding highlight (not on the Live map button)
  var glow = document.createElement("span"); glow.className = "ot-glow"; glow.setAttribute("aria-hidden", "true");
  menu.insertBefore(glow, menu.firstChild);
  var plain = links.filter(function (a) { return !a.classList.contains("tc-cta") && !a.classList.contains("menu-call"); });
  var current = menu.querySelector('a[aria-current="page"]');
  if (current && plain.indexOf(current) < 0) current = null;
  function place(a, instant) {
    if (!a || window.innerWidth <= NARROW) { glow.classList.remove("on"); return; }
    var m = menu.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (instant) glow.style.transition = "none";
    glow.style.width = r.width + "px"; glow.style.transform = "translateX(" + (r.left - m.left) + "px)"; glow.classList.add("on");
    plain.forEach(function (l) { l.classList.toggle("ot-hot", l === a); });
    if (instant) { void glow.offsetWidth; glow.style.transition = ""; }
  }
  plain.forEach(function (a) {
    a.addEventListener("mouseenter", function () { place(a); });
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

  // narrow windows and phones: the route map
  var old = top.querySelector(".menu-btn"), burger = document.createElement("button");
  burger.type = "button"; burger.className = "ot-burger"; burger.setAttribute("aria-controls", "menu"); burger.setAttribute("aria-expanded", "false");
  burger.innerHTML = '<i aria-hidden="true"><b></b></i><span>Menu</span>';
  (old || menu).insertAdjacentElement("beforebegin", burger);
  function setOpen(open) {
    html.classList.toggle("ot-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.querySelector("span").textContent = open ? "Close" : "Menu";
    if (open) { var f = menu.querySelector("a"); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 350); }
  }
  burger.addEventListener("click", function () { setOpen(!html.classList.contains("ot-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && html.classList.contains("ot-open")) { setOpen(false); burger.focus(); } });
})();
