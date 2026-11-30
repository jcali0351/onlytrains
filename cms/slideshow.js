
/* ===================== ONLY TRAINS: THE HERO SLIDESHOW (styles: slideshow.css block in style.css) =====================
   The homepage hero becomes a slideshow of the pictures in the gallery block right after it (Media Center pictures
   tagged "hero-slide"; their captions are the photo credits). Crossfade with a slow drift and zoom, a progress bar
   per slide, arrows, a pause button, swipe on phones. Pauses in hidden tabs; still for reduced motion.
   Without JavaScript the gallery simply shows as a gallery. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero.hero-background, .hero");
  if (!hero) return;
  var gal = null, el = hero.nextElementSibling;
  for (var n = 0; el && n < 3; n++, el = el.nextElementSibling) { if (el.classList && el.classList.contains("tw-gal")) { gal = el; break; } }
  if (!gal) return;
  var slides = Array.prototype.slice.call(gal.querySelectorAll(".tw-gal-item")).map(function (it) {
    var a = it.querySelector("a.tw-gal-link"), img = it.querySelector("img");
    return { src: (a && a.getAttribute("href")) || (img && img.getAttribute("src")), alt: (img && img.alt) || "", cap: (a && a.getAttribute("data-caption")) || "" };
  }).filter(function (s) { return s.src; });
  if (slides.length < 2) return;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, DELAY = 7000;
  gal.hidden = true; gal.classList.add("ot-gal-used");
  hero.classList.add("ot-slideshow");

  var layer = document.createElement("div"); layer.className = "ot-slides"; layer.setAttribute("aria-hidden", "true");
  slides.forEach(function (s, i) {
    var d = document.createElement("div"); d.className = "ot-slide" + (i % 2 ? " ot-alt" : "");
    d.dataset.src = s.src; layer.appendChild(d); s.el = d;
  });
  hero.insertBefore(layer, hero.firstChild);

  var ui = document.createElement("div"); ui.className = "ot-sui";
  ui.innerHTML = '<div class="ot-bars">' + slides.map(function (s, i) { return '<button type="button" class="ot-bar" aria-label="Show picture ' + (i + 1) + ' of ' + slides.length + '"><i></i></button>'; }).join("") + "</div>" +
    '<div class="ot-ctrls"><button type="button" class="ot-prev" aria-label="Previous picture">&#8249;</button>' +
    '<button type="button" class="ot-pause" aria-label="Pause the slideshow" aria-pressed="false"><span></span></button>' +
    '<button type="button" class="ot-next" aria-label="Next picture">&#8250;</button></div><p class="ot-cap" aria-live="off"></p>';
  hero.appendChild(ui);
  var bars = ui.querySelectorAll(".ot-bar"), cap = ui.querySelector(".ot-cap"), pauseBtn = ui.querySelector(".ot-pause");
  var cur = -1, timer = null, paused = still, hidden = false, started = 0, left = DELAY;

  function load(s, cb) {
    if (s.ready) return cb();
    var im = new Image();
    im.onload = im.onerror = function () { s.ready = true; s.el.style.backgroundImage = "url('" + s.src.replace(/'/g, "%27") + "')"; cb(); };
    im.src = s.src;
  }
  function show(i, fromUser) {
    i = (i + slides.length) % slides.length;
    var s = slides[i];
    load(s, function () {
      slides.forEach(function (x, k) { x.el.classList.toggle("on", k === i); x.el.classList.toggle("was", k === cur && k !== i); });
      Array.prototype.forEach.call(bars, function (b, k) { b.classList.toggle("done", k < i); b.classList.toggle("now", k === i); b.setAttribute("aria-current", k === i ? "true" : "false"); });
      cap.textContent = s.cap ? "Photo: " + s.cap.replace(/\s+—\s+https?:\/\/\S+$/, "") : "";
      cur = i;
      load(slides[(i + 1) % slides.length], function () {});
      schedule(DELAY, true);
    });
  }
  function schedule(ms, restartBar) {
    clearTimeout(timer);
    if (restartBar) { ui.style.setProperty("--ot-d", DELAY + "ms"); ui.classList.remove("run"); void ui.offsetWidth; }
    if (paused || hidden) { ui.classList.add("held"); return; }
    ui.classList.remove("held"); ui.classList.add("run");
    started = Date.now(); left = ms;
    timer = setTimeout(function () { show(cur + 1); }, ms);
  }
  function setPaused(p) {
    paused = p;
    pauseBtn.setAttribute("aria-pressed", String(p));
    pauseBtn.setAttribute("aria-label", p ? "Play the slideshow" : "Pause the slideshow");
    pauseBtn.classList.toggle("play", p);
    if (p) { clearTimeout(timer); left = Math.max(400, left - (Date.now() - started)); ui.classList.add("held"); }
    else schedule(left, false);
  }
  ui.querySelector(".ot-next").addEventListener("click", function () { show(cur + 1, true); });
  ui.querySelector(".ot-prev").addEventListener("click", function () { show(cur - 1, true); });
  pauseBtn.addEventListener("click", function () { setPaused(!paused); });
  Array.prototype.forEach.call(bars, function (b, k) { b.addEventListener("click", function () { show(k, true); }); });
  document.addEventListener("visibilitychange", function () {
    hidden = document.hidden;
    if (hidden) { clearTimeout(timer); left = Math.max(400, left - (Date.now() - started)); ui.classList.add("held"); } else if (!paused) schedule(left, false);
  });
  var x0 = null;
  hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1), true); x0 = null; });
  if (still) setPaused(true);
  show(0);
})();
