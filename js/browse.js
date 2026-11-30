/* Browse + map: filters, list and MapLibre map over data/index.json. Every filter lives in the URL. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var STATES = {}; Array.prototype.forEach.call($("f-state").options, function (o) { if (o.value) STATES[o.value] = o.text; });
  var CATS = null, ALL = [], map = null, markers = {}, activeId = "";
  
  var PIN = { lines: "#1C2B3A", stations: "#234A6E", stock: "#4E5962", heritage: "#2E6B4F", museums: "#8E7333", trails: "#5B7F3A", spotting: "#B11226", histories: "#6B4E8E" };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var icon = function (n, cls) { return '<svg class="' + (cls || "ico") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };

  // ---- URL state ----
  var params = new URLSearchParams(location.search);
  var state = {};
  ["q", "c", "state", "type", "id"].forEach(function (k) { state[k] = params.get(k) || ""; });
  params.forEach(function (v, k) { if (/^f_/.test(k)) state[k] = v; });
  function pushState() {
    var p = new URLSearchParams();
    Object.keys(state).forEach(function (k) { if (state[k]) p.set(k, state[k]); });
    var qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  // ---- extra filters come from the category's own fields (filter: true in data/categories.json) ----
  function fattrs(c) { return CATS[c] ? CATS[c].attributes.filter(function (a) { return a.filter; }) : []; }
  function extraFilters() {
    var box = $("f-extra"), c = state.c, h = "";
    if (c && CATS[c]) {
      h += '<label class="fld">Type<select data-k="type"><option value="">Any type</option>' +
        CATS[c].types.map(function (t) { return '<option' + (state.type === t ? " selected" : "") + ">" + esc(t) + "</option>"; }).join("") + "</select></label>";
      fattrs(c).forEach(function (a) {
        if (a.type === "number") {
          h += '<div class="fld">' + esc(a.label) + '<div class="range"><input data-k="f_' + a.key + '_min" type="number" inputmode="numeric" placeholder="From" aria-label="' + esc(a.label) + ' from" value="' + esc(state["f_" + a.key + "_min"] || "") + '"><input data-k="f_' + a.key + '_max" type="number" inputmode="numeric" placeholder="To" aria-label="' + esc(a.label) + ' to" value="' + esc(state["f_" + a.key + "_max"] || "") + '"></div></div>';
        } else {
          var opts = a.options ? a.options.slice() : Object.keys(ALL.reduce(function (o, r) { if (r.c === c && r.a[a.key]) o[r.a[a.key]] = 1; return o; }, {})).sort();
          h += '<label class="fld">' + esc(a.label) + '<select data-k="f_' + a.key + '"><option value="">Any</option>' + opts.map(function (o) { return "<option" + (state["f_" + a.key] === o ? " selected" : "") + ">" + esc(o) + "</option>"; }).join("") + "</select></label>";
        }
      });
    }
    if (!c) h += '<p class="small">Pick a category above for more filters (type, builder, status, year and more).</p>';
    box.innerHTML = h;
  }

  // ---- matching ----
  function text(r) { return [r.title, r.summary, r.type, r.locality, r.state, STATES[r.state], CATS[r.c] ? CATS[r.c].title : r.c].concat(Object.keys(r.a).map(function (k) { return r.a[k]; })).join(" ").toLowerCase(); }
  function match(r) {
    if (state.id) return r.id === state.id;
    if (state.c && r.c !== state.c) return false;
    if (state.state && r.state !== state.state) return false;
    if (state.type && r.type !== state.type) return false;
    var keys = Object.keys(state);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], v = state[k];
      if (!v || !/^f_/.test(k)) continue;
      var m = k.match(/^f_(.+)_(min|max)$/);
      if (m && CATS[state.c] && fattrs(state.c).some(function (a) { return a.key === m[1] && a.type === "number"; })) {
        var x = r.a[m[1]];
        if (typeof x !== "number" || (m[2] === "min" ? x < +v : x > +v)) return false;
      } else if (String(r.a[k.slice(2)]) !== v) return false;
    }
    if (state.q) {
      var t = r._t, words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var j = 0; j < words.length; j++) if (t.indexOf(words[j]) < 0) return false;
    }
    return true;
  }

  function card(r) {
    var cat = CATS[r.c], keys = cat.attributes.filter(function (a) { return r.a[a.key] !== undefined && String(r.a[a.key]).length <= 34; }).slice(0, 3);
    return '<article class="rcard" id="rc-' + esc(r.id) + '" data-id="' + esc(r.id) + '"><a class="rcard-link" href="' + esc(r.url) + '">' +
      '<div class="rcard-pic' + (r.photo ? "" : " noimg") + '">' + (r.photo ? '<img src="img/photos/' + esc(r.photo) + '-sm.webp" alt="" loading="lazy" decoding="async">' : icon(cat.icon, "ico big")) +
      '<span class="tag">' + esc(cat.title) + " · " + esc(r.type) + "</span>" + "</div>" +
      '<div class="rcard-body"><h3>' + esc(r.title) + '</h3><p class="meta">' + icon("pin") + " " + esc(r.locality) + ", " + esc(STATES[r.state] || r.state) + "</p>" +
      '<ul class="facts">' + keys.map(function (a) { var v = r.a[a.key]; return "<li><b>" + esc(a.label) + "</b> " + (typeof v === "number" ? (/^(year|opened|founded)$/.test(a.key) ? String(v) : v.toLocaleString("en-US")) + (a.unit ? " " + a.unit : "") : esc(v)) + "</li>"; }).join("") + "</ul></div></a></article>";
  }

  function render() {
    var list = ALL.filter(match);
    $("r-count").innerHTML = state.id
      ? (list.length ? 'Showing one record. <a href="browse.html">Show all</a>' : 'That record was not found. <a href="browse.html">Show all</a>')
      : list.length + (list.length === 1 ? " record" : " records") + (list.length < ALL.length ? " of " + ALL.length : "");
    $("r-list").innerHTML = list.length ? list.map(card).join("") : '<p>No records match. Try fewer filters, or <a href="submit.html">submit a record</a> for this area.</p>';
    drawMarkers(list);
  }

  // ---- map ----
  function initMap() {
    if (!window.maplibregl) { $("map-fallback").hidden = false; return; }
    try {
      map = new maplibregl.Map({
        container: "map", style: "https://tiles.openfreemap.org/styles/positron",
        center: [-96.5, 39.5], zoom: 3.3, minZoom: 2, maxZoom: 13, attributionControl: { compact: true },
        cooperativeGestures: false, dragRotate: false, pitchWithRotate: false
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
      // only a failure before the basemap loads means "no map"; a single missing tile later is harmless
      var loaded = false;
      map.on("load", function () { loaded = true; });
      setTimeout(function () { if (!loaded) $("map-fallback").hidden = false; }, 12000);
      map.touchZoomRotate.disableRotation();
    } catch (e) { $("map-fallback").hidden = false; map = null; }
  }
  function drawMarkers(list) {
    if (!map) return;
    Object.keys(markers).forEach(function (k) { markers[k].remove(); });
    markers = {};
    var b = new maplibregl.LngLatBounds();
    list.forEach(function (r) {
      var el = document.createElement("button");
      el.type = "button"; el.className = "pin c-" + r.c; el.style.background = (PIN[r.c] || "#1C2B3A"); el.setAttribute("aria-label", r.title);
      var pop = new maplibregl.Popup({ offset: 22, closeButton: true, maxWidth: "260px" }).setHTML(
        '<p class="small" style="margin:0 0 4px">' + esc(CATS[r.c].title) + " · " + esc(r.type) + '</p><a href="' + esc(r.url) + '">' + esc(r.title) + '</a><p class="small" style="margin:4px 0 0">' + esc(r.locality) + ", " + esc(STATES[r.state] || r.state) + '</p><p class="small" style="margin:4px 0 0"><a href="live.html?at=' + r.lat + "," + r.lng + ',9">Live trains nearby</a></p>');
      var m = new maplibregl.Marker({ element: el, anchor: "bottom-left" }).setLngLat([r.lng, r.lat]).setPopup(pop).addTo(map);
      el.setAttribute("aria-label", r.title); // MapLibre replaces it with "Map marker"
      el.addEventListener("click", function () { highlight(r.id, true); });
      markers[r.id] = m;
      b.extend([r.lng, r.lat]);
    });
    if (list.length === 1) map.easeTo({ center: [list[0].lng, list[0].lat], zoom: 5.5 });
    else if (list.length > 1) map.fitBounds(b, { padding: 60, maxZoom: 7, duration: 500 });
  }
  function highlight(id, fromMap) {
    if (activeId && markers[activeId]) markers[activeId].getElement().classList.remove("on");
    var old = document.querySelector(".rcard.active"); if (old) old.classList.remove("active");
    activeId = id;
    if (markers[id]) markers[id].getElement().classList.add("on");
    var c = $("rc-" + id); if (c) { c.classList.add("active"); if (fromMap) c.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  }

  // ---- events ----
  function bind() {
    $("f-q").value = state.q; $("f-c").value = state.c; $("f-state").value = state.state;
    var t;
    $("f-q").addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { state.q = $("f-q").value.trim(); state.id = ""; pushState(); render(); }, 180); });
    $("f-c").addEventListener("change", function () { state.c = this.value; Object.keys(state).forEach(function (k) { if (/^f_/.test(k)) delete state[k]; }); state.type = state.id = ""; pushState(); extraFilters(); render(); });
    $("f-state").addEventListener("change", function () { state.state = this.value; state.id = ""; pushState(); render(); });
    $("f-extra").addEventListener(window.InputEvent ? "input" : "change", function (e) { var k = e.target.getAttribute("data-k"); if (!k) return; clearTimeout(t); t = setTimeout(function () { state[k] = e.target.value.trim(); state.id = ""; pushState(); render(); }, 220); });
    $("f-reset").addEventListener("click", function () { Object.keys(state).forEach(function (k) { if (/^f_/.test(k)) delete state[k]; else state[k] = ""; }); bind.reset(); pushState(); extraFilters(); render(); });
    bind.reset = function () { $("f-q").value = ""; $("f-c").value = ""; $("f-state").value = ""; };
    $("r-list").addEventListener("mouseover", function (e) { var c = e.target.closest(".rcard"); if (c) highlight(c.getAttribute("data-id")); });
    $("r-list").addEventListener("focusin", function (e) { var c = e.target.closest(".rcard"); if (c) highlight(c.getAttribute("data-id")); });
    var box = document.querySelector(".browse");
    Array.prototype.forEach.call(document.querySelectorAll(".view-tabs button"), function (b) {
      b.addEventListener("click", function () {
        box.setAttribute("data-view", b.getAttribute("data-view"));
        Array.prototype.forEach.call(document.querySelectorAll(".view-tabs button"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        if (map) setTimeout(function () { map.resize(); render(); }, 30);
      });
    });
    if (window.matchMedia("(max-width: 900px)").matches) document.querySelector(".filters details").removeAttribute("open");
  }

  Promise.all([fetch("data/categories.json").then(function (r) { return r.json(); }), fetch("data/index.json").then(function (r) { return r.json(); })])
    .then(function (res) {
      CATS = res[0]; ALL = res[1]; ALL.forEach(function (r) { r._t = text(r); });
      initMap(); bind(); extraFilters();
      if (map) map.on("load", render); render();
    })
    .catch(function () { $("r-count").textContent = "The records could not be loaded. Please reload the page."; });
})();
