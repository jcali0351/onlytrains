
/* ===================== ONLY TRAINS: THE RAILWAY MENU (styles: menu.css block at the end of style.css) ===================== */
(function () {
  "use strict";
  var top = document.querySelector(".top"), menu = document.getElementById("menu"), inner = top && top.querySelector(".top-in");
  if (!top || !menu || !inner) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var html = document.documentElement, links = Array.prototype.slice.call(menu.querySelectorAll("a"));

  // items arrive one by one; the Live map item gets its signal lamp
  links.forEach(function (a, i) {
    a.style.setProperty("--i", i);
    if (/live-map/.test(a.getAttribute("href") || "") && !a.querySelector(".ot-lamp")) a.insertAdjacentHTML("afterbegin", '<span class="ot-lamp" aria-hidden="true"></span>');
  });
  if (!still) { html.classList.add("ot-menu-ready"); requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add("ot-menu-in"); }); }); }

  // the track and the locomotive
  var track = document.createElement("div"), loco = document.createElement("div");
  track.className = "ot-track"; loco.className = "ot-loco";
  track.setAttribute("aria-hidden", "true"); loco.setAttribute("aria-hidden", "true");
  loco.innerHTML = '<svg viewBox="0 0 30 16"><circle class="puff" cx="7" cy="1" r="2" fill="#fff"/>' +
    '<path d="M3 4h5v3h8V3h4v4h4l4 4v2H2v-3l1-1z" fill="#C4A35A"/><path d="M16 3h4v4h-4z" fill="#13202C"/><rect x="17" y="4" width="2" height="2" fill="#F3E3B3"/>' +
    '<path d="M27 13l3 2H24z" fill="#8E7333"/><g class="w"><circle cx="7" cy="13.5" r="2.5" fill="#13202C" stroke="#C4A35A"/><path d="M7 11v5M4.5 13.5h5" stroke="#C4A35A" stroke-width=".8"/></g>' +
    '<g class="w"><circle cx="14" cy="13.5" r="2.5" fill="#13202C" stroke="#C4A35A"/><path d="M14 11v5M11.5 13.5h5" stroke="#C4A35A" stroke-width=".8"/></g>' +
    '<g class="w"><circle cx="21" cy="13.5" r="2.5" fill="#13202C" stroke="#C4A35A"/><path d="M21 11v5M18.5 13.5h5" stroke="#C4A35A" stroke-width=".8"/></g></svg>';
  inner.appendChild(track); inner.appendChild(loco);
  var current = menu.querySelector('a[aria-current="page"]'), lastX = null, stopTimer;
  function place(a, instant) {
    if (!a || window.innerWidth <= 1000) { track.classList.remove("on"); loco.classList.remove("on"); return; }
    var box = inner.getBoundingClientRect(), r = a.getBoundingClientRect();
    var x = r.left - box.left + 8, w = Math.max(24, r.width - 16);
    if (instant) { track.style.transition = loco.style.transition = "none"; }
    track.style.width = w + "px"; track.style.transform = "translateX(" + x + "px)"; track.classList.add("on");
    var lx = x + w / 2 - 15;
    if (!still) {
      if (lastX !== null && Math.abs(lx - lastX) > 2) { loco.classList.toggle("flip", lx < lastX); loco.classList.add("moving"); clearTimeout(stopTimer); stopTimer = setTimeout(function () { loco.classList.remove("moving"); }, 700); }
      loco.style.transform = "translateX(" + lx + "px)"; loco.classList.add("on"); lastX = lx;
    }
    links.forEach(function (l) { l.classList.toggle("ot-hot", l === a); });
    if (instant) { track.offsetWidth; track.style.transition = loco.style.transition = ""; }
  }
  links.forEach(function (a) {
    a.addEventListener("mouseenter", function () { place(a); });
    a.addEventListener("focus", function () { place(a); });
  });
  menu.addEventListener("mouseleave", function () { if (current) place(current); else { track.classList.remove("on"); loco.classList.remove("on"); links.forEach(function (l) { l.classList.remove("ot-hot"); }); } });
  function settle() { if (current) place(current, true); }
  window.addEventListener("resize", settle);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle); else setTimeout(settle, 300);
  setTimeout(settle, 450);

  // the header slims on scroll; the progress rail fills as you read
  var bar = document.createElement("div"); bar.className = "ot-progress"; bar.setAttribute("aria-hidden", "true"); top.appendChild(bar);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || 0, max = document.documentElement.scrollHeight - window.innerHeight;
    html.classList.toggle("ot-scrolled", y > 30);
    bar.style.setProperty("--ot-p", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  var scrollSettle; window.addEventListener("scroll", function () { clearTimeout(scrollSettle); scrollSettle = setTimeout(settle, 320); }, { passive: true });

  // phones: the route map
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
