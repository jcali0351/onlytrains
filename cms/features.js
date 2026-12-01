/* ===================== ONLY TRAINS FEATURES (cms/features.js; styles in cms/features.css) =====================
   Installed at the end of the only-trains template's site.js between the "OT-FEATURES" markers by tools/cms_features.js.
   1. .ot-scanner  Railroad radio scanner: the 91 railroad frequencies the FCC sets aside (47 CFR 90.35, "LR"), numbered as
                   AAR channels 07-97, a channel/frequency lookup, and a state picker that opens that state's live rail
                   feeds on Broadcastify (their player, their terms: Only Trains never re-streams audio).
   2. .ot-sun      Sun and light planner: sun direction and height for a place and time (NOAA's solar equations), sunrise,
                   sunset, golden hour, and whether a train on the track in front of you is lit from your side.
                   Spotting location pages with a latitude and longitude get it filled in.
   3. .ot-yard     Switchyard: a dispatch puzzle.
   5. .ot-units    Unit lookup: road numbers, old numbers and builder's numbers (units.json, written by tools/cms_features.js).
   4. .ot-xing     Grade crossings: the FRA crossing inventory (data.transportation.gov, read live), by city or near you. Route each arriving cut of cars into the siding of its colour.
   8. .ot-world    The World Trains Database: train classes, locomotives, named trains, railways, stations, heritage lines
                   and museums of every country (data/world/ from tools/wd_world.py, read from GitHub; Commons photos).
      .ot-world-countries  The country index linking into it (world-trains.html#c=JP).
   9. .ot-cams     Railcams: live railway video in three regions (US, Europe, Asia), from the cameras' own YouTube channels.
   Everything runs in the visitor's browser; nothing is sent anywhere. */
(function () {
  "use strict";
  function $(s, el) { return (el || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // the visible labels in German and Japanese pages (languages.py: the page's <html lang>)
  var LANG = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  var TR = {"Train and locomotive classes": {"de": "Zug- und Lokomotivbaureihen", "ja": "車両形式"}, "Individual locomotives": {"de": "Einzelne Lokomotiven", "ja": "個々の機関車"}, "Named trains": {"de": "Zugläufe mit Namen", "ja": "愛称列車"}, "Railway companies": {"de": "Bahngesellschaften", "ja": "鉄道会社"}, "Major stations": {"de": "Große Bahnhöfe", "ja": "主要駅"}, "Heritage railways and museums": {"de": "Museumsbahnen und Museen", "ja": "保存鉄道と博物館"}, "records from": {"de": "Einträge aus", "ja": "件・"}, "countries": {"de": "Ländern", "ja": "か国"}, "Search by name, e.g. Shinkansen, Flying Scotsman, Class 66": {"de": "Nach Namen suchen, z. B. Shinkansen, Flying Scotsman, Baureihe 66", "ja": "名前で検索（例：新幹線、フライング・スコッツマン、Class 66）"}, "Every country": {"de": "Alle Länder", "ja": "すべての国"}, "Every type": {"de": "Alle Arten", "ja": "すべての種類"}, "Any era": {"de": "Jede Epoche", "ja": "すべての年代"}, "Before 1850": {"de": "Vor 1850", "ja": "1850年以前"}, "1850 to 1899": {"de": "1850 bis 1899", "ja": "1850〜1899年"}, "1900 to 1944": {"de": "1900 bis 1944", "ja": "1900〜1944年"}, "1945 to 1979": {"de": "1945 bis 1979", "ja": "1945〜1979年"}, "1980 to 1999": {"de": "1980 bis 1999", "ja": "1980〜1999年"}, "2000 and later": {"de": "Ab 2000", "ja": "2000年以降"}, "A to Z": {"de": "A bis Z", "ja": "名前順"}, "Oldest first": {"de": "Älteste zuerst", "ja": "古い順"}, "Newest first": {"de": "Neueste zuerst", "ja": "新しい順"}, "With a photo": {"de": "Mit Foto", "ja": "写真あり"}, "Full Only Trains page": {"de": "Ganze Only-Trains-Seite", "ja": "Only Trains の詳細ページ"}, "Official site": {"de": "Offizielle Website", "ja": "公式サイト"}, "Map": {"de": "Karte", "ja": "地図"}, "Everywhere": {"de": "Überall", "ja": "すべて"}, "Watch on YouTube": {"de": "Auf YouTube ansehen", "ja": "YouTubeで見る"}, "I’ve seen it": {"de": "Gesehen!", "ja": "見た！"}, "✓ Seen it": {"de": "✓ Gesehen", "ja": "✓ 見た"}, "Train one": {"de": "Erster Zug", "ja": "1つ目の列車"}, "Train two": {"de": "Zweiter Zug", "ja": "2つ目の列車"}, "Choose two trains to compare.": {"de": "Wähle zwei Züge zum Vergleichen.", "ja": "比較する列車を2つ選んでください。"}, "Choose a train": {"de": "Zug wählen", "ja": "列車を選択"}, "Open all sections": {"de": "Alle Abschnitte öffnen", "ja": "すべて開く"}, "Close all sections": {"de": "Alle Abschnitte schließen", "ja": "すべて閉じる"}, "Steam whistles": {"de": "Dampfpfeifen", "ja": "汽笛"}, "Steam at work": {"de": "Dampf in Aktion", "ja": "走る蒸気機関車"}, "Horns": {"de": "Signalhörner", "ja": "警笛"}, "Trains passing": {"de": "Vorbeifahrende Züge", "ja": "通過する列車"}, "Diesels and electrics": {"de": "Diesel- und Elektroloks", "ja": "ディーゼル・電気機関車"}, "Crossings": {"de": "Bahnübergänge", "ja": "踏切"}, "Stations": {"de": "Bahnhöfe", "ja": "駅"}, "On board": {"de": "An Bord", "ja": "車内"}, "in railway history": {"de": "in der Eisenbahngeschichte", "ja": "の鉄道史"}, "Search": {"de": "Suche", "ja": "検索"}, "Live map": {"de": "Live-Karte", "ja": "ライブマップ"}, "Around the world": {"de": "Rund um die Welt", "ja": "世界の鉄道"}};
  function L(s) { return (TR[s] && TR[s][LANG]) || s; }

  // ---------------------------------------------------------------- 38. faster Wikimedia photos
  // Photos linked as commons.wikimedia.org/wiki/Special:FilePath/<file>?width=N cost two requests (a redirect, then the
  // picture). They are rewritten to the thumbnail's direct address on upload.wikimedia.org, at Wikimedia's standard sizes
  // (250, 330, 500, 960, 1280, 1920), before the browser asks for them: in the page as it loads and in everything added
  // later. If a direct thumbnail fails (for example a picture smaller than the size asked for), the original address is
  // put back once, before any other error handler can remove the picture.
  (function () {
    function md5(str) {
      var b = new TextEncoder().encode(str), n = b.length, words = new Array(((n + 8 >> 6) + 1) * 16).fill(0), i;
      for (i = 0; i < n; i++) words[i >> 2] |= b[i] << ((i % 4) * 8);
      words[n >> 2] |= 0x80 << ((n % 4) * 8); words[words.length - 2] = n * 8;
      var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], K = [];
      for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
      var a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
      for (var c = 0; c < words.length; c += 16) {
        var A = a0, B = b0, C = c0, D = d0;
        for (i = 0; i < 64; i++) {
          var F, g, r = i >> 4;
          if (r === 0) { F = (B & C) | (~B & D); g = i; } else if (r === 1) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
          else if (r === 2) { F = B ^ C ^ D; g = (3 * i + 5) % 16; } else { F = C ^ (B | ~D); g = (7 * i) % 16; }
          var t = D; D = C; C = B;
          var x = (A + F + K[i] + words[c + g]) | 0, s = S[r * 4 + (i % 4)];
          B = (B + ((x << s) | (x >>> (32 - s)))) | 0; A = t;
        }
        a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
      }
      return [a0, b0, c0, d0].map(function (v) { var h = ""; for (var j = 0; j < 4; j++) h += ((v >>> (j * 8)) & 255).toString(16).padStart(2, "0"); return h; }).join("");
    }
    window.OT_MD5 = md5;
    var SIZES = [250, 330, 500, 960, 1280, 1920], RE = /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/([^?#]+)\?width=(\d+)$/;
    function direct(src) {
      var m = RE.exec(src || ""); if (!m) return null;
      var name; try { name = decodeURIComponent(m[1]).replace(/ /g, "_"); } catch (e) { return null; }
      var want = +m[2], w = SIZES.filter(function (s) { return s >= want; })[0] || 1920;
      if (window.devicePixelRatio > 1.5 && want <= 500) w = SIZES.filter(function (s) { return s >= want * 1.6; })[0] || w;   // sharp on high-density screens
      var h = md5(name), enc = encodeURIComponent(name).replace(/%2F/g, "/");
      var ext = /\.(svg|tiff?|pdf|djvu|webm|ogv)$/i.test(name) ? (/\.svg$/i.test(name) ? ".png" : ".jpg") : "";
      return "https://upload.wikimedia.org/wikipedia/commons/thumb/" + h[0] + "/" + h.slice(0, 2) + "/" + enc + "/" + w + "px-" + enc + ext;
    }
    function fix(img) {
      if (img.dataset.otFp) return;
      var src = img.getAttribute("src"), d = direct(src); if (!d) return;
      img.dataset.otFp = src; img.setAttribute("src", d);
    }
    document.querySelectorAll('img[src*="Special:FilePath"]').forEach(fix);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === "IMG") fix(n); else if (n.querySelectorAll) n.querySelectorAll('img[src*="Special:FilePath"]').forEach(fix);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("error", function (e) {
      var t = e.target; if (!t || t.tagName !== "IMG" || !t.dataset.otFp || t.dataset.otFell) return;
      e.stopImmediatePropagation(); t.dataset.otFell = "1"; t.setAttribute("src", t.dataset.otFp);
    }, true);
  })();

  // load a section's data only when it comes near the screen
  function whenNear(el, fn) {
    var done = false, go = function () { if (done) return; done = true; if (io) io.disconnect(); fn(); }, io = null;
    if (!("IntersectionObserver" in window)) { go(); return; }
    io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) go(); }, { rootMargin: "800px 0px" });
    io.observe(el);
    setTimeout(go, 8000);           // in case the observer never reports (hidden tabs, unusual browsers)
  }

  // ---------------------------------------------------------------- 1. radio scanner
  (function () {
    var box = $(".ot-scanner"); if (!box) return;
    var FREQ = []; for (var i = 0; i < 91; i++) FREQ.push((160215 + i * 15) / 1000);      // 160.215 … 161.565 MHz, 15 kHz apart
    var ch = function (i) { return ("0" + (i + 7)).slice(-2); };
    var STATES = { "Alabama": 1, "Alaska": 2, "Arizona": 4, "Arkansas": 5, "California": 6, "Colorado": 8, "Connecticut": 9, "Delaware": 10, "District of Columbia": 11,
      "Florida": 12, "Georgia": 13, "Hawaii": 15, "Idaho": 16, "Illinois": 17, "Indiana": 18, "Iowa": 19, "Kansas": 20, "Kentucky": 21, "Louisiana": 22, "Maine": 23,
      "Maryland": 24, "Massachusetts": 25, "Michigan": 26, "Minnesota": 27, "Mississippi": 28, "Missouri": 29, "Montana": 30, "Nebraska": 31, "Nevada": 32,
      "New Hampshire": 33, "New Jersey": 34, "New Mexico": 35, "New York": 36, "North Carolina": 37, "North Dakota": 38, "Ohio": 39, "Oklahoma": 40, "Oregon": 41,
      "Pennsylvania": 42, "Puerto Rico": 72, "Rhode Island": 44, "South Carolina": 45, "South Dakota": 46, "Tennessee": 47, "Texas": 48, "Utah": 49, "Vermont": 50,
      "Virginia": 51, "Washington": 53, "West Virginia": 54, "Wisconsin": 55, "Wyoming": 56 };
    var saved = ""; try { saved = localStorage.getItem("ot-scan-state") || ""; } catch (e) { /* storage off */ }
    box.innerHTML =
      '<div class="ots-radio" role="group" aria-label="Railroad radio scanner">' +
      '<div class="ots-lcd" aria-live="off"><span class="ots-mode">SCAN</span><span class="ots-ch">CH 07</span><span class="ots-mhz">160.215</span><span class="ots-unit">MHz</span>' +
      '<span class="ots-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>' +
      '<div class="ots-keys"><button type="button" class="ots-scan" aria-pressed="false">Scan</button><button type="button" class="ots-down" aria-label="Previous channel">&#9664;</button>' +
      '<button type="button" class="ots-up" aria-label="Next channel">&#9654;</button>' +
      '<label class="ots-find"><span>Channel or MHz</span><input type="text" inputmode="decimal" placeholder="e.g. 36 or 160.755"></label></div>' +
      '<div class="ots-listen"><label><span>Live rail radio in</span><select class="ots-state"><option value="">Choose a state</option>' +
      Object.keys(STATES).map(function (s) { return '<option' + (s === saved ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") + "</select></label>" +
      '<a class="btn ots-go" target="_blank" rel="noopener" href="https://www.broadcastify.com/listen/">Listen on Broadcastify</a></div>' +
      '<p class="ots-note">The audio plays on Broadcastify, where volunteers stream their scanners; their feeds, their player and their terms. ' +
      'Only Trains doesn’t record or re-stream anything.</p></div>' +
      '<details class="ots-table"><summary>All 91 railroad channels</summary><div class="ots-grid">' +
      FREQ.map(function (f, i) { return '<button type="button" data-i="' + i + '"><b>' + ch(i) + "</b> " + f.toFixed(3) + "</button>"; }).join("") + "</div></details>";
    var cur = 0, scanning = false, timer = null;
    var lcdCh = $(".ots-ch", box), lcdMhz = $(".ots-mhz", box), mode = $(".ots-mode", box), scanBtn = $(".ots-scan", box), radio = $(".ots-radio", box);
    function show(i) {
      cur = (i + 91) % 91; lcdCh.textContent = "CH " + ch(cur); lcdMhz.textContent = FREQ[cur].toFixed(3);
      box.querySelectorAll(".ots-grid button").forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-i") === cur); });
    }
    function scan(on) {
      scanning = on; scanBtn.setAttribute("aria-pressed", String(on)); mode.textContent = on ? "SCAN" : "HOLD"; radio.classList.toggle("scanning", on);
      clearInterval(timer); if (on && !still) timer = setInterval(function () { show(cur + 1); }, 180);
    }
    scanBtn.addEventListener("click", function () { scan(!scanning); });
    $(".ots-up", box).addEventListener("click", function () { scan(false); show(cur + 1); });
    $(".ots-down", box).addEventListener("click", function () { scan(false); show(cur - 1); });
    box.addEventListener("click", function (e) { var b = e.target.closest(".ots-grid button"); if (b) { scan(false); show(+b.getAttribute("data-i")); radio.scrollIntoView({ block: "nearest" }); } });
    $(".ots-find input", box).addEventListener("input", function (e) {
      var v = e.target.value.trim().replace(",", "."); if (!v) return;
      var n = parseFloat(v); if (isNaN(n)) return;
      var i = n >= 7 && n <= 97 && /^\d{1,2}$/.test(v) ? n - 7 : Math.round((n * 1000 - 160215) / 15);
      if (i >= 0 && i < 91) { scan(false); show(i); }
    });
    var sel = $(".ots-state", box), go = $(".ots-go", box);
    function setState() {
      var s = sel.value; go.href = s ? "https://www.broadcastify.com/listen/stid/" + STATES[s] + "/rail" : "https://www.broadcastify.com/listen/";
      go.textContent = s ? "Listen to " + s + " rail feeds" : "Listen on Broadcastify";
      try { localStorage.setItem("ot-scan-state", s); } catch (e) { /* storage off */ }
    }
    sel.addEventListener("change", setState); setState();
    show(0); scan(!still);
  })();

  // ---------------------------------------------------------------- 2. sun and light planner
  var rad = Math.PI / 180;
  function sunPos(date, lat, lon) {             // NOAA solar position (good to about a minute of arc for these years)
    var jd = date.getTime() / 86400000 + 2440587.5, t = (jd - 2451545) / 36525;
    var L0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360, M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
    var e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    var C = Math.sin(M * rad) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * t) + Math.sin(3 * M * rad) * 0.000289;
    var lam = L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * t) * rad);
    var eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos((125.04 - 1934.136 * t) * rad);
    var dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad)) / rad;
    var y = Math.pow(Math.tan(eps * rad / 2), 2);
    var eqt = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
    var mins = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
    var ha = (mins + eqt + 4 * lon) / 4 - 180; if (ha < -180) ha += 360;
    var zen = Math.acos(Math.sin(lat * rad) * Math.sin(dec * rad) + Math.cos(lat * rad) * Math.cos(dec * rad) * Math.cos(ha * rad)) / rad;
    var az = Math.acos(Math.max(-1, Math.min(1, (Math.sin(lat * rad) * Math.cos(zen * rad) - Math.sin(dec * rad)) / (Math.cos(lat * rad) * Math.sin(zen * rad))))) / rad;
    az = ha > 0 ? (az + 180) % 360 : (540 - az) % 360;
    return { az: az, el: 90 - zen };
  }
  function scanDay(day, lat, lon, test) {      // first and last minute of the day (local clock) where test(elevation) holds
    var first = null, last = null;
    for (var m = 0; m < 1440; m += 2) { var d = new Date(day.getTime() + m * 60000), el = sunPos(d, lat, lon).el; if (test(el)) { if (!first) first = d; last = d; } }
    return [first, last];
  }
  var DIRS = ["north", "north-northeast", "northeast", "east-northeast", "east", "east-southeast", "southeast", "south-southeast", "south", "south-southwest", "southwest", "west-southwest", "west", "west-northwest", "northwest", "north-northwest"];
  function compass(a) { return DIRS[Math.round(((a % 360) + 360) % 360 / 22.5) % 16]; }
  function hm(d) { return d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "—"; }
  Array.prototype.forEach.call(document.querySelectorAll(".ot-sun"), function (box) { initSun(box); });
  (function () {                               // a spotting location page with a latitude and longitude gets a planner too
    var entry = $(".tw-entry"); if (!entry || !/\/spotting-[^/]*$/.test(location.pathname) || $(".ot-sun")) return;
    var facts = {}; entry.querySelectorAll(".tw-entry-facts .tw-cl-f").forEach(function (f) { facts[(f.querySelector("dt") || {}).textContent] = (f.querySelector("dd") || {}).textContent; });
    var lat = parseFloat(facts["Latitude"]), lon = parseFloat(facts["Longitude"]);
    if (isNaN(lat) || isNaN(lon)) return;
    var div = document.createElement("div"); div.className = "ot-sun"; div.setAttribute("data-lat", lat); div.setAttribute("data-lon", lon);
    var face = parseFloat(facts["You face (degrees)"]); if (!isNaN(face)) div.setAttribute("data-face", face);
    var h = document.createElement("h2"); h.textContent = "Light here"; var wrap = entry.querySelector(".wrap") || entry;
    wrap.appendChild(h); wrap.appendChild(div); initSun(div);
  })();
  function initSun(box) {
    var now = new Date(), pad = function (n) { return ("0" + n).slice(-2); };
    var lat0 = box.getAttribute("data-lat") || "", lon0 = box.getAttribute("data-lon") || "", face0 = box.getAttribute("data-face") || "";
    box.innerHTML = '<div class="otsun-form">' +
      '<label><span>Latitude</span><input class="otsun-lat" type="text" inputmode="decimal" value="' + esc(lat0) + '" placeholder="40.4970"></label>' +
      '<label><span>Longitude</span><input class="otsun-lon" type="text" inputmode="decimal" value="' + esc(lon0) + '" placeholder="-78.4840"></label>' +
      '<label><span>Date</span><input class="otsun-date" type="date" value="' + now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + '"></label>' +
      '<label><span>Time</span><input class="otsun-time" type="time" value="' + pad(now.getHours()) + ":" + pad(now.getMinutes()) + '"></label>' +
      '<label><span>You face (compass degrees toward the track)</span><input class="otsun-face" type="number" min="0" max="359" value="' + esc(face0) + '" placeholder="e.g. 180 = facing south"></label>' +
      (navigator.geolocation ? '<button type="button" class="btn otsun-here">Use my location</button>' : "") + "</div>" +
      '<div class="otsun-out" aria-live="polite"></div><p class="otsun-note">Times use this device’s clock and time zone. Sun positions from NOAA’s solar equations; clouds not included.</p>';
    var q = function (s) { return box.querySelector(s); };
    function draw() {
      var lat = parseFloat(q(".otsun-lat").value), lon = parseFloat(q(".otsun-lon").value), out = q(".otsun-out");
      if (isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) { out.innerHTML = "<p>Enter a latitude and longitude, or use your location.</p>"; return; }
      var dParts = q(".otsun-date").value.split("-").map(Number), tParts = (q(".otsun-time").value || "12:00").split(":").map(Number);
      var when = new Date(dParts[0], dParts[1] - 1, dParts[2], tParts[0], tParts[1]), day = new Date(dParts[0], dParts[1] - 1, dParts[2]);
      var p = sunPos(when, lat, lon), up = scanDay(day, lat, lon, function (el) { return el > -0.833; });
      var gold = scanDay(day, lat, lon, function (el) { return el > -0.833 && el < 6; });
      var face = parseFloat(q(".otsun-face").value), verdict = "";
      if (p.el <= 0) verdict = "The sun is down at this time.";
      else if (!isNaN(face)) {
        var behind = Math.abs(((p.az - ((face + 180) % 360)) + 540) % 360 - 180);
        verdict = behind <= 60 ? "Front-lit: the sun is behind you, on the side of the train you see." :
                  behind >= 120 ? "Back-lit: the sun is in front of you, behind the train. Expect silhouettes and glare." :
                  "Side-lit: the sun is off to your " + ((((p.az - face) + 360) % 360) < 180 ? "right" : "left") + ".";
      }
      var morningGold = gold[0] && up[0] ? hm(up[0]) + " to " + hm(new Date(Math.min(gold[1].getTime(), up[0].getTime() + 90 * 60000))) : "—";
      out.innerHTML = '<div class="otsun-dial" aria-hidden="true"><i class="otsun-sunmark" style="transform:rotate(' + p.az.toFixed(1) + 'deg)"><b style="opacity:' + (p.el > 0 ? 1 : 0.3) + '"></b></i>' +
        (!isNaN(face) ? '<i class="otsun-face-mark" style="transform:rotate(' + face + 'deg)"></i>' : "") + "<span>N</span></div>" +
        "<dl><div><dt>Sun direction</dt><dd>" + p.az.toFixed(0) + "° (" + compass(p.az) + ")</dd></div><div><dt>Sun height</dt><dd>" + p.el.toFixed(1) + "°" + (p.el <= 0 ? " (below the horizon)" : "") + "</dd></div>" +
        "<div><dt>Sunrise</dt><dd>" + hm(up[0]) + "</dd></div><div><dt>Sunset</dt><dd>" + hm(up[1]) + "</dd></div>" +
        "<div><dt>Low warm light</dt><dd>after sunrise about " + morningGold + "; before sunset from " + (gold[1] ? hm(new Date(Math.max(up[1].getTime() - 90 * 60000, gold[0].getTime()))) : "—") + "</dd></div></dl>" +
        (verdict ? '<p class="otsun-verdict">' + esc(verdict) + "</p>" : "<p class=\"otsun-verdict\">Enter the direction you face to see how the train will be lit.</p>");
    }
    box.addEventListener("input", draw);
    var here = q(".otsun-here");
    if (here) here.addEventListener("click", function () {
      navigator.geolocation.getCurrentPosition(function (pos) { q(".otsun-lat").value = pos.coords.latitude.toFixed(4); q(".otsun-lon").value = pos.coords.longitude.toFixed(4); draw(); },
        function () { q(".otsun-out").innerHTML = "<p>Your location isn’t available. Type the latitude and longitude instead.</p>"; });
    });
    draw();
  }

  // ---------------------------------------------------------------- 3. switchyard puzzle
  (function () {
    var box = $(".ot-yard"); if (!box) return;
    var COLORS = ["#FF4FD8", "#3DF5FF", "#FFD23D", "#7CFF5B", "#FF7A3D"], NAMES = ["pink", "cyan", "yellow", "green", "orange"];
    box.innerHTML = '<div class="oty-top"><span>Score <b class="oty-score">0</b></span><span>Best <b class="oty-best">0</b></span><span>Lives <b class="oty-lives">3</b></span><span class="oty-next"></span></div>' +
      '<canvas class="oty-c" width="960" height="460" role="img" aria-label="A rail yard: one lead track with five switches, each to a coloured siding"></canvas>' +
      '<div class="oty-keys">' + COLORS.map(function (c, i) { return '<button type="button" data-s="' + i + '" style="--c:' + c + '"><b>' + (i + 1) + "</b> " + NAMES[i] + "</button>"; }).join("") + "</div>" +
      '<p class="oty-msg">Each cut of cars wears a colour. Set the yard before it reaches the switches: click a siding, press 1 to 5, or tap the switch. Express trains (gold border) run faster.</p>' +
      '<p><button type="button" class="btn oty-start">Start the shift</button></p>';
    var cv = $(".oty-c", box), g = cv.getContext("2d"), W = cv.width, H = cv.height;
    var LEAD_Y = 70, SW = [200, 330, 460, 590, 720], SID_Y = [150, 210, 270, 330, 390], END_X = 930;
    var route = 0, cars = [], score = 0, lives = 3, running = false, spawnIn = 0, speed = 90, last = 0, flash = [], best = 0;
    try { best = +localStorage.getItem("ot-yard-best") || 0; } catch (e) { /* storage off */ }
    $(".oty-best", box).textContent = best;
    function setRoute(i) { route = i; box.querySelectorAll(".oty-keys button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-s") === i)); }); }
    // a cut's path: along the lead to its switch, down a diagonal to its siding, then along it
    function pathPoint(sid, d) {
      var sx = SW[sid], legA = sx - 20, diag = Math.hypot(60, SID_Y[sid] - LEAD_Y);
      if (d <= legA) return [20 + d, LEAD_Y];
      if (d <= legA + diag) { var k = (d - legA) / diag; return [sx + 60 * k, LEAD_Y + (SID_Y[sid] - LEAD_Y) * k]; }
      return [sx + 60 + (d - legA - diag), SID_Y[sid]];
    }
    function spawn() {
      var express = Math.random() < Math.min(0.15 + score / 400, 0.45);
      cars.push({ want: Math.floor(Math.random() * 5), d: 0, sid: null, v: speed * (express ? 1.6 : 1), express: express, n: 2 + Math.floor(Math.random() * 3) });
    }
    function draw() {
      g.fillStyle = "#05070D"; g.fillRect(0, 0, W, H);
      g.lineCap = "round"; g.shadowBlur = 12;
      // lead and sidings
      g.strokeStyle = "#3A4A66"; g.shadowColor = "#3A4A66"; g.lineWidth = 4;
      g.beginPath(); g.moveTo(20, LEAD_Y); g.lineTo(END_X, LEAD_Y); g.stroke();
      SW.forEach(function (sx, i) {
        var on = i === route;
        g.strokeStyle = on ? COLORS[i] : "#2A3550"; g.shadowColor = COLORS[i]; g.shadowBlur = on ? 18 : 0; g.lineWidth = on ? 5 : 3;
        g.beginPath(); g.moveTo(sx, LEAD_Y); g.lineTo(sx + 60, SID_Y[i]); g.lineTo(END_X, SID_Y[i]); g.stroke();
        g.shadowBlur = 0; g.fillStyle = COLORS[i]; g.globalAlpha = 0.85; g.fillRect(END_X - 6, SID_Y[i] - 14, 8, 28); g.globalAlpha = 1;
        g.fillStyle = on ? "#fff" : "#7F8BA3"; g.font = "bold 15px system-ui, sans-serif"; g.fillText(String(i + 1), sx - 4, LEAD_Y - 14);
        g.beginPath(); g.arc(sx, LEAD_Y, on ? 8 : 6, 0, Math.PI * 2); g.fillStyle = on ? COLORS[i] : "#2A3550"; g.fill();
      });
      // cuts of cars
      cars.forEach(function (c) {
        for (var k = 0; k < c.n; k++) {
          var dk = Math.max(0, c.d - k * 34), p = c.sid == null || dk < SW[c.sid] - 20 ? [20 + dk, LEAD_Y] : pathPoint(c.sid, dk), col = COLORS[c.want];
          g.shadowColor = col; g.shadowBlur = 16; g.fillStyle = col; g.fillRect(p[0] - 14, p[1] - 9, 28, 18);
          if (c.express && k === 0) { g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = "#FFD23D"; g.strokeRect(p[0] - 16, p[1] - 11, 32, 22); }
        }
      });
      g.shadowBlur = 0;
      flash = flash.filter(function (f) { return f.t > 0; });
      flash.forEach(function (f) { g.globalAlpha = Math.min(1, f.t); g.fillStyle = f.good ? "#7CFF5B" : "#FF4F4F"; g.font = "bold 22px system-ui, sans-serif"; g.fillText(f.text, f.x, f.y); g.globalAlpha = 1; });
    }
    function step(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      spawnIn -= dt;
      if (spawnIn <= 0) { spawn(); spawnIn = Math.max(1.6, 4.2 - score / 120); speed = Math.min(220, 90 + score * 0.9); }
      cars.forEach(function (c) {
        var before = c.d; c.d += c.v * dt;
        // a switch catches the cut only as the head reaches it, and only if it is the one set
        if (c.sid == null && before < SW[route] - 20 && c.d >= SW[route] - 20) c.sid = route;
        var x = c.sid == null ? 20 + c.d : pathPoint(c.sid, c.d)[0];
        if (x >= END_X - 20 && !c.done) {
          c.done = true;
          var ok = c.sid === c.want;
          if (c.sid == null) { lives -= 1; flash.push({ text: "Ran through the yard", x: END_X - 230, y: LEAD_Y - 18, t: 1.2, good: false }); return; }
          if (ok) { score += c.express ? 15 : 10; } else { lives -= 1; }
          flash.push({ text: ok ? "+" + (c.express ? 15 : 10) : "Wrong siding", x: END_X - 160, y: SID_Y[c.sid] - 16, t: 1.2, good: ok });
        }
      });
      flash.forEach(function (f) { f.t -= dt; f.y -= 20 * dt; });
      cars = cars.filter(function (c) { return !c.done; });
      $(".oty-score", box).textContent = score; $(".oty-lives", box).textContent = Math.max(0, lives);
      var next = cars.filter(function (c) { return c.sid == null; })[0];
      $(".oty-next", box).innerHTML = next ? 'Next: <b style="color:' + COLORS[next.want] + '">' + NAMES[next.want] + "</b> to siding " + (next.want + 1) : "";
      draw();
      if (lives <= 0) { end(); return; }
      requestAnimationFrame(step);
    }
    function end() {
      running = false;
      if (score > best) { best = score; try { localStorage.setItem("ot-yard-best", best); } catch (e) { /* storage off */ } }
      $(".oty-best", box).textContent = best;
      $(".oty-msg", box).textContent = "Shift over: " + score + " points. The yardmaster would like a word.";
      $(".oty-start", box).textContent = "Start another shift";
    }
    function start() {
      cars = []; score = 0; lives = 3; spawnIn = 0.5; speed = 90; last = 0; running = true; setRoute(0);
      $(".oty-msg", box).textContent = "Route each cut into its colour. Three wrong sidings and the shift ends.";
      requestAnimationFrame(step);
    }
    $(".oty-start", box).addEventListener("click", start);
    box.addEventListener("click", function (e) { var b = e.target.closest(".oty-keys button"); if (b) setRoute(+b.getAttribute("data-s")); });
    cv.addEventListener("click", function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
      var best_i = 0, bd = 1e9; SW.forEach(function (sx, i) { var d = Math.hypot(x - sx - 30, y - (LEAD_Y + SID_Y[i]) / 2); if (d < bd) { bd = d; best_i = i; } });
      if (y > LEAD_Y + 40) SID_Y.forEach(function (sy, i) { if (Math.abs(y - sy) < 30) best_i = i; });
      setRoute(best_i);
    });
    document.addEventListener("keydown", function (e) {
      if (!running || /input|select|textarea/i.test(e.target.tagName)) return;
      var n = parseInt(e.key, 10); if (n >= 1 && n <= 5) { setRoute(n - 1); e.preventDefault(); }
    });
    setRoute(0); draw();
  })();

  // ---------------------------------------------------------------- 4. grade crossings (.ot-xing): the FRA crossing inventory, live
  (function () {
    var box = $(".ot-xing"); if (!box) return;
    var API = "https://data.transportation.gov/resource/m2f8-22s6.json";
    var STATES = ["ALABAMA", "ALASKA", "ARIZONA", "ARKANSAS", "CALIFORNIA", "COLORADO", "CONNECTICUT", "DELAWARE", "DISTRICT OF COLUMBIA", "FLORIDA", "GEORGIA", "HAWAII", "IDAHO",
      "ILLINOIS", "INDIANA", "IOWA", "KANSAS", "KENTUCKY", "LOUISIANA", "MAINE", "MARYLAND", "MASSACHUSETTS", "MICHIGAN", "MINNESOTA", "MISSISSIPPI", "MISSOURI", "MONTANA",
      "NEBRASKA", "NEVADA", "NEW HAMPSHIRE", "NEW JERSEY", "NEW MEXICO", "NEW YORK", "NORTH CAROLINA", "NORTH DAKOTA", "OHIO", "OKLAHOMA", "OREGON", "PENNSYLVANIA", "RHODE ISLAND",
      "SOUTH CAROLINA", "SOUTH DAKOTA", "TENNESSEE", "TEXAS", "UTAH", "VERMONT", "VIRGINIA", "WASHINGTON", "WEST VIRGINIA", "WISCONSIN", "WYOMING"];
    var title = function (s) { return String(s || "").toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); };
    box.innerHTML = '<form class="otx-find"><label><span>State</span><select class="otx-state"><option value="">Choose a state</option>' +
      STATES.map(function (s) { return "<option value=\"" + s + "\">" + esc(title(s)) + "</option>"; }).join("") + "</select></label>" +
      '<label class="otx-city"><span>City or town</span><input type="text" placeholder="e.g. Madison" autocomplete="off"></label>' +
      '<label class="otx-sub"><span>or subdivision</span><input type="text" placeholder="e.g. Reedsburg" autocomplete="off"></label>' +
      '<label class="otx-pub"><input type="checkbox" checked> Public road crossings only</label>' +
      '<button class="btn" type="submit">Find crossings</button>' + (navigator.geolocation ? '<button class="btn otx-near" type="button">Near me</button>' : "") + "</form>" +
      '<form class="otx-idform"><label><span>Crossing number</span><input type="text" placeholder="e.g. 966208H (on the blue sign)" autocomplete="off"></label>' +
      '<button class="btn" type="submit">Look it up</button></form>' +
      '<p class="otx-count" aria-live="polite"></p><div class="otx-list"></div>';
    var count = $(".otx-count", box), list = $(".otx-list", box);
    function q(where, limit, any) {
      var pub = !any && $(".otx-pub input", box).checked ? " AND crossingtype='Public'" : "";
      var u = API + "?$limit=" + (limit || 300) + "&$order=railroadname,railroadsubdivision,railroadmilepostnumber&$where=" + encodeURIComponent((any ? "" : "crossingclosed='No' AND crossingposition='At Grade' AND latitude IS NOT NULL" + pub + " AND ") + where);
      count.textContent = "Asking the Federal Railroad Administration…"; list.innerHTML = "";
      return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    function n(v) { return +v || 0; }
    function devices(c) {
      var d = [];
      if (n(c.countroadwaygatearms)) d.push(n(c.countroadwaygatearms) + " gate arm" + (n(c.countroadwaygatearms) > 1 ? "s" : ""));
      if (n(c.countflashinglightpair)) d.push(n(c.countflashinglightpair) + " flashing-light pair" + (n(c.countflashinglightpair) > 1 ? "s" : ""));
      if (n(c.countcantileveroverlane) + n(c.countcantilevernolane)) d.push("cantilevered lights");
      if (n(c.numberofbells)) d.push("bell");
      if (c.highwaytrafficsignal === "Yes") d.push("traffic signal");
      if (!d.length && n(c.numbercrossbuckassemblies)) d.push("crossbucks (signs only)");
      if (!d.length && n(c.numberstopsigns)) d.push("stop signs");
      return d.join(", ") || "none recorded";
    }
    function phone(p) { p = String(p || "").replace(/\D/g, ""); return p.length === 10 ? p.slice(0, 3) + "-" + p.slice(3, 6) + "-" + p.slice(6) : p; }
    function draw(rows, where) {
      count.textContent = rows.length ? rows.length + (rows.length === 300 ? "+" : "") + " open grade crossings " + where + (rows.length === 300 ? " (the first 300; narrow the search for more)" : "") + "." : "No open grade crossings found " + where + ".";
      list.innerHTML = rows.map(function (c) {
        var trains = n(c.totaldaylightthrutrains) + n(c.totalnighttimethrutrains), sw = n(c.totalswitchingtrains), pax = n(c.numberpassengertrainperday);
        var road = c.street || c.highwayname || "Unnamed road";
        return '<article class="otx-item"><p class="otx-id">Crossing ' + esc(c.crossingid) + " · " + esc(c.crossingtype || "") + "</p><h3>" + esc(title(road)) + "</h3>" +
          '<p class="otx-where">' + esc(title(c.cityname)) + ", " + esc(title(c.countyname)) + " County · " + esc(c.railroadname || "") + "</p>" +
          "<dl><div><dt>Trains a day</dt><dd>" + (trains || sw ? trains + " through" + (sw ? ", " + sw + " switching" : "") + (pax ? " (" + pax + " passenger)" : "") : "none reported") + "</dd></div>" +
          (c.railroadsubdivision && !/^#N/.test(c.railroadsubdivision) ? "<div><dt>Subdivision</dt><dd>" + esc(title(c.railroadsubdivision)) + (c.railroaddivision && !/^#N/.test(c.railroaddivision) ? " (" + esc(title(c.railroaddivision)) + " Division)" : "") + "</dd></div>" : "") +
          (n(c.railroadmilepostnumber) ? "<div><dt>Milepost</dt><dd>" + esc(String(+c.railroadmilepostnumber)) + (c.nearesttimetablestation ? " (near " + esc(title(c.nearesttimetablestation)) + ")" : "") + "</dd></div>" : "") +
          (c.crossingclosed === "Yes" ? "<div><dt>Status</dt><dd>Closed</dd></div>" : "") + (c.crossingposition && c.crossingposition !== "At Grade" ? "<div><dt>Position</dt><dd>" + esc(c.crossingposition) + "</dd></div>" : "") +
          "<div><dt>Top timetable speed</dt><dd>" + (n(c.maximumtimetablespeed) ? n(c.maximumtimetablespeed) + " mph" : "not reported") + "</dd></div>" +
          "<div><dt>Warning devices</dt><dd>" + esc(devices(c)) + "</dd></div>" +
          (c.whistleban === "Yes" ? "<div><dt>Quiet zone</dt><dd>Yes (no routine horn)</dd></div>" : "") +
          (c.emergencytelephonenumber ? "<div><dt>Emergency number</dt><dd><a href=\"tel:" + esc(String(c.emergencytelephonenumber).replace(/\D/g, "")) + "\">" + esc(phone(c.emergencytelephonenumber)) + "</a> (the blue sign at the crossing)</dd></div>" : "") + "</dl>" +
          '<p class="otx-links"><a href="https://www.openstreetmap.org/?mlat=' + esc(c.latitude) + "&mlon=" + esc(c.longitude) + "#map=17/" + esc(c.latitude) + "/" + esc(c.longitude) + '" target="_blank" rel="noopener">Map</a>' +
          (c.url && c.url.url ? ' · <a href="' + esc(c.url.url) + '" target="_blank" rel="noopener">FRA record</a>' : "") +
          (c.revisiondate ? ' · <small>record updated ' + esc(c.revisiondate.slice(0, 10)) + "</small>" : "") + "</p></article>";
      }).join("");
    }
    function fail() { count.textContent = "The FRA data service didn’t answer. Please try again in a moment."; }
    $(".otx-find", box).addEventListener("submit", function (e) {
      e.preventDefault();
      var st = $(".otx-state", box).value, city = $(".otx-city input", box).value.trim().toUpperCase().replace(/'/g, "''"), sub = $(".otx-sub input", box).value.trim().toUpperCase().replace(/'/g, "''");
      if (!st) { count.textContent = "Choose a state first."; return; }
      q("statename='" + st + "'" + (city ? " AND upper(cityname) like '" + city + "%'" : "") + (sub ? " AND upper(railroadsubdivision) like '" + sub + "%'" : ""))
        .then(function (r) { draw(r, (sub ? "on the " + title(sub) + " Subdivision " : "") + "in " + (city ? title(city) + ", " : "") + title(st)); }).catch(fail);
    });
    $(".otx-idform", box).addEventListener("submit", function (e) {
      e.preventDefault();
      var id = $(".otx-idform input", box).value.trim().toUpperCase().replace(/[^0-9A-Z]/g, "");
      if (!/^\d{6}[A-Z]$/.test(id)) { count.textContent = "A crossing number is six digits and a letter, like 966208H."; return; }
      q("crossingid='" + id + "'", 5, true).then(function (r) { draw(r, "with number " + id); }).catch(fail);
    });
    var near = $(".otx-near", box);
    if (near) near.addEventListener("click", function () {
      count.textContent = "Finding you…";
      navigator.geolocation.getCurrentPosition(function (p) {
        var la = p.coords.latitude, lo = p.coords.longitude, d = 0.06;
        // the inventory keeps coordinates as text, so match the 0.1-degree prefixes around you and measure distance here
        var bins = function (v) { var out = []; [v - d, v, v + d].forEach(function (x) { var t = (Math.trunc(x * 10) / 10).toFixed(1); if (out.indexOf(t) < 0) out.push(t); }); return out; };
        var like = function (col, v) { return "(" + bins(v).map(function (b) { return col + " like '" + b + "%'"; }).join(" OR ") + ")"; };
        q(like("latitude", la) + " AND " + like("longitude", lo), 1000)
          .then(function (r) {
            r = r.filter(function (c) { return Math.abs(+c.latitude - la) <= d && Math.abs(+c.longitude - lo) <= d; });
            r.sort(function (a, b) { return Math.hypot(+a.latitude - la, +a.longitude - lo) - Math.hypot(+b.latitude - la, +b.longitude - lo); });
            draw(r.slice(0, 300), "within about 4 miles of you");
          }).catch(fail);
      }, function () { count.textContent = "Your location isn’t available. Choose a state instead."; });
    });
  })();

  // ---------------------------------------------------------------- 5. unit lookup (.ot-units): units.json from the installer
  (function () {
    var box = $(".ot-units"); if (!box) return;
    var sj = Array.prototype.slice.call(document.scripts).filter(function (s) { return /site\.js(\?|$)/.test(s.src); })[0];
    var URL_ = (sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "") + "units.json";
    box.innerHTML = '<form class="otu-find" role="search"><label><span>Number, builder’s number, class or railroad</span><input type="search" placeholder="e.g. 4014, 3008, GS-4 or Santa Fe" autocomplete="off"></label>' +
      '<button class="btn" type="submit">Look up</button></form><p class="otu-count" aria-live="polite"></p><div class="otu-list"></div>';
    var inp = $("input", box), count = $(".otu-count", box), list = $(".otu-list", box), U = null;
    var q0 = new URLSearchParams(location.search).get("q"); if (q0) inp.value = q0;
    function run() {
      var q = inp.value.trim(); if (!U || !q) { list.innerHTML = ""; count.textContent = U ? "" : "Loading the roster…"; return; }
      history.replaceState(null, "", location.pathname + "?q=" + encodeURIComponent(q));
      var ql = q.toLowerCase(), digits = q.replace(/\D/g, "");
      var scored = U.map(function (u) {
        var nums = (u[2] + " " + u[3]).split(/\s+/).filter(Boolean), s = 0;
        if (digits && nums.some(function (n) { return n.replace(/\D/g, "") === digits; })) s = 3;
        else if (nums.some(function (n) { return n.toLowerCase().indexOf(ql) >= 0; })) s = 2;
        else if ((u[1] + " " + u[4] + " " + u[5] + " " + u[7]).toLowerCase().indexOf(ql) >= 0) s = 1;
        return [s, u];
      }).filter(function (x) { return x[0]; }).sort(function (a, b) { return b[0] - a[0] || a[1][1].localeCompare(b[1][1]); });
      count.textContent = scored.length ? scored.length + (scored.length === 1 ? " locomotive matches." : " locomotives match.") : "No locomotive in Only Trains matches. Try fewer digits, or the railroad’s name.";
      list.innerHTML = scored.slice(0, 60).map(function (x) {
        var u = x[1];
        return '<article class="otu-item"><h3><a href="locomotives-' + esc(u[0]) + '.html">' + esc(u[1]) + "</a></h3><dl>" +
          (u[2] ? "<div><dt>Numbers carried</dt><dd>" + esc(u[2].split(" ").join(", ")) + "</dd></div>" : "") +
          (u[3] ? "<div><dt>Builder’s number</dt><dd>" + esc(u[3]) + "</dd></div>" : "") +
          (u[4] || u[5] || u[6] ? "<div><dt>Built</dt><dd>" + esc([u[5], u[6], u[4] ? "class " + u[4] : ""].filter(Boolean).join(", ")) + "</dd></div>" : "") +
          (u[7] ? "<div><dt>Railroads</dt><dd>" + esc(u[7]) + "</dd></div>" : "") + "</dl></article>";
      }).join("");
    }
    $("form", box).addEventListener("submit", function (e) { e.preventDefault(); run(); });
    var t = null; inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(run, 250); });
    fetch(URL_).then(function (r) { return r.json(); }).then(function (d) { U = d; run(); }).catch(function () { count.textContent = "The roster didn’t load. Please refresh the page."; });
  })();

  // ---------------------------------------------------------------- 6. a Search link in the header, before the Live map button
  (function () {
    var menu = $(".tc-header .menu"); if (!menu || $(".ot-hsearch", menu)) return;
    var a = document.createElement("a"); a.href = "search.html"; a.className = "ot-hsearch"; a.setAttribute("aria-label", "Search Only Trains");
    a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>' + L("Search") + "</span>";
    var cta = $(".tc-cta, .btn", menu); menu.insertBefore(a, cta || null);
    if (cta && (LANG === "de" || LANG === "ja") && /live-map\.html/.test(cta.getAttribute("href") || "")) { cta.textContent = L("Live map"); cta.setAttribute("href", LANG + "-live-map.html"); }
  })();

  // ---------------------------------------------------------------- 8. the World Trains Database (.ot-world, .ot-world-countries)
  // Lists and details from data/world/ in the onlytrains repository (tools/wd_world.py, Wikidata CC0), read from GitHub.
  // Pictures come straight from Wikimedia Commons with their author and license.
  (function () {
    var box = $(".ot-world"), cbox = $(".ot-world-countries"); if (!box && !cbox) return;
    var BASE = window.OT_WORLD || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/world/";
    var SETS = [["stock", L("Train and locomotive classes")], ["locos", L("Individual locomotives")], ["services", L("Named trains")],
      ["railways", L("Railway companies")], ["stations", L("Major stations")], ["places", L("Heritage railways and museums")]];
    var SETNAME = {}; SETS.forEach(function (s) { SETNAME[s[0]] = s[1]; });
    var json = {}; function load(u) { return json[u] || (json[u] = fetch(BASE + u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })); }
    function flag(cc) { return cc && cc !== "ZZ" && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : "🌐"; }
    function pic(p, w) { var f = p.split("/").slice(2).join("/"); return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f) + "?width=" + w; }
    function filePage(p) { return "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(p.split("/").slice(2).join("/")); }
    function nf(n) { return Number(n).toLocaleString(LANG === "de" ? "de-DE" : "en-US"); }

    function countries(meta, el) {
      var list = Object.keys(meta.countries).filter(function (c) { return c !== "ZZ"; }).map(function (c) {
        var v = meta.countries[c], t = 0; Object.keys(v[1]).forEach(function (k) { t += v[1][k]; }); return [c, v[0], t];
      }).sort(function (a, b) { return a[1].localeCompare(b[1]); });
      var page = box ? "" : "world-trains.html";
      el.innerHTML = '<p class="otw-cn-lead">' + nf(list.length) + " countries. Choose one to see its trains, railways, stations and heritage lines.</p>" +
        '<input class="otw-cn-find" type="search" placeholder="Find a country" aria-label="Find a country"><ul class="otw-cn">' +
        list.map(function (c) { return '<li data-n="' + esc(c[1].toLowerCase()) + '"><a href="' + page + "#c=" + c[0] + '"><span aria-hidden="true">' + flag(c[0]) + "</span> " + esc(c[1]) + " <small>" + nf(c[2]) + "</small></a></li>"; }).join("") + "</ul>";
      $(".otw-cn-find", el).addEventListener("input", function (e) {
        var q = e.target.value.trim().toLowerCase();
        el.querySelectorAll(".otw-cn li").forEach(function (li) { li.hidden = !!q && li.getAttribute("data-n").indexOf(q) < 0; });
      });
    }

    load("meta.json").then(function (meta) {
      if (cbox) countries(meta, cbox);
      if (!box) return;
      var counts = meta.pics || meta.sets, total = 0; Object.keys(counts).forEach(function (k) { total += counts[k]; });      // only records with a photo are shown
      var cn = Object.keys(meta.countries).filter(function (c) { return c !== "ZZ" && (!meta.pic_countries || meta.pic_countries.indexOf(c) >= 0); }).sort(function (a, b) { return meta.countries[a][0].localeCompare(meta.countries[b][0]); });
      box.innerHTML =
        '<p class="otw-total"><b>' + nf(total) + "</b> " + L("records from") + " <b>" + nf(cn.length) + "</b> " + L("countries") + "</p>" +
        '<div class="otw-tabs" role="tablist">' + SETS.map(function (s) { return '<button type="button" role="tab" data-set="' + s[0] + '" aria-selected="false">' + esc(s[1]) + " <small>" + nf(counts[s[0]] || 0) + "</small></button>"; }).join("") + "</div>" +
        '<form class="otw-bar" role="search"><input type="search" class="otw-q" placeholder="' + esc(L("Search by name, e.g. Shinkansen, Flying Scotsman, Class 66")) + '" aria-label="Search">' +
        '<select class="otw-c" aria-label="Country"><option value="">' + L("Every country") + '</option>' + cn.map(function (c) { return '<option value="' + c + '">' + flag(c) + " " + esc(meta.countries[c][0]) + "</option>"; }).join("") + "</select>" +
        '<select class="otw-t" aria-label="Type"><option value="">' + L("Every type") + '</option></select>' +
        '<select class="otw-e" aria-label="Era"><option value="">' + L("Any era") + '</option><option value="0-1849">' + L("Before 1850") + '</option><option value="1850-1899">' + L("1850 to 1899") + '</option><option value="1900-1944">' + L("1900 to 1944") + '</option><option value="1945-1979">' + L("1945 to 1979") + '</option><option value="1980-1999">' + L("1980 to 1999") + '</option><option value="2000-2999">' + L("2000 and later") + '</option></select>' +
        '<select class="otw-s" aria-label="Sort"><option value="az">' + L("A to Z") + '</option><option value="old">' + L("Oldest first") + '</option><option value="new">' + L("Newest first") + '</option></select>' +
        '</form>' +
        '<p class="otw-count" aria-live="polite"></p><div class="otw-grid"></div><p class="otw-more-wrap"><button type="button" class="btn otw-more" hidden>Show more</button></p>' +
        '<p class="otw-credit">Facts: <a href="https://www.wikidata.org/" target="_blank" rel="noopener">Wikidata</a> (CC0). Photos: Wikimedia Commons, credited on each record. Updated ' + esc(meta.built) + ".</p>" +
        '<dialog class="otw-dlg" aria-label="Record"><div class="otw-dlg-in"></div></dialog>';
      var st = { set: "stock", q: "", c: "", t: "", e: "", s: "az", p: false, n: 48 }, rows = [], shown = [];
      var grid = $(".otw-grid", box), count = $(".otw-count", box), more = $(".otw-more", box), dlg = $(".otw-dlg", box);
      function readHash() {
        var h = new URLSearchParams(location.hash.slice(1));
        if (h.get("set") && SETNAME[h.get("set")]) st.set = h.get("set");
        st.c = (h.get("c") || "").toUpperCase(); if (!meta.countries[st.c]) st.c = "";
        st.q = h.get("q") || ""; st.t = h.get("t") || "";
        $(".otw-q", box).value = st.q; $(".otw-c", box).value = st.c;
      }
      function writeHash() {
        var h = new URLSearchParams(); h.set("set", st.set); if (st.c) h.set("c", st.c); if (st.q) h.set("q", st.q); if (st.t) h.set("t", st.t);
        history.replaceState(null, "", "#" + h.toString());
      }
      function types() {
        var used = {}; rows.forEach(function (r) { if (!st.c || r[2].split("|").indexOf(st.c) >= 0) used[r[3]] = (used[r[3]] || 0) + 1; });
        var T = meta.types[st.set] || [], sel = $(".otw-t", box);
        if (st.t && !used[st.t]) st.t = "";
        sel.innerHTML = '<option value="">' + L("Every type") + '</option>' + Object.keys(used).sort(function (a, b) { return used[b] - used[a]; }).filter(function (i) { return T[i]; })
          .map(function (i) { return '<option value="' + i + '"' + (String(i) === st.t ? " selected" : "") + ">" + esc(T[i]) + " (" + nf(used[i]) + ")</option>"; }).join("");
      }
      function run() {
        var q = st.q.trim().toLowerCase(), era = st.e ? st.e.split("-").map(Number) : null;
        shown = rows.filter(function (r) {
          return (!st.c || r[2].split("|").indexOf(st.c) >= 0) && (st.t === "" || String(r[3]) === st.t) && (!st.p || r[5]) &&
            (!era || (r[4] != null && r[4] >= era[0] && r[4] <= era[1])) && (!q || r[1].toLowerCase().indexOf(q) >= 0);
        });
        if (st.s !== "az") {
          var none = st.s === "old" ? 1e5 : -1e5;
          shown.sort(function (a, b) { var x = a[4] == null ? none : a[4], y = b[4] == null ? none : b[4]; return st.s === "old" ? x - y : y - x; });
        }
        var where = st.c ? " in " + meta.countries[st.c][0] : "";
        count.textContent = shown.length ? nf(shown.length) + " " + SETNAME[st.set].toLowerCase() + where + "." : "Nothing matches" + where + ". Try another spelling, type or era.";
        draw(); writeHash();
      }
      function card(r) {
        var T = meta.types[st.set] || [], cc = r[2].split("|");
        return '<button type="button" class="otw-card" data-q="' + r[0] + '" data-cc="' + esc(cc[0]) + '">' +
          (r[5] ? '<img loading="lazy" alt="" src="' + esc(pic(r[5], 330)) + '">' : '<span class="otw-nopic" aria-hidden="true">' + flag(cc[0]) + "</span>") +
          "<b>" + esc(r[1]) + "</b><span>" + cc.slice(0, 3).map(flag).join(" ") + " " + esc(T[r[3]] || "") + (r[4] ? " · " + r[4] : "") + "</span></button>";
      }
      function draw() {
        grid.innerHTML = shown.slice(0, st.n).map(card).join("");
        var left = shown.length - st.n; more.hidden = left <= 0; if (left > 0) more.textContent = "Show " + Math.min(48, left) + " more (" + nf(left) + " left)";
      }
      function pick(s) {
        st.set = s; st.n = 48;
        box.querySelectorAll(".otw-tabs button").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-set") === s)); });
        count.textContent = "Loading " + SETNAME[s].toLowerCase() + "…"; grid.innerHTML = ""; more.hidden = true;
        return load(s + ".json").then(function (d) { if (st.set !== s) return; rows = d.filter(function (r) { return r[5]; }); types(); run(); })
          .catch(function () { count.textContent = "This list didn’t load. Please refresh the page."; });
      }
      function shut() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
      function open(q, cc) {
        var r = rows.filter(function (x) { return x[0] === q; })[0]; if (!r) return;
        var inner = $(".otw-dlg-in", dlg), X = '<button type="button" class="otw-x" aria-label="Close">×</button>';
        inner.innerHTML = X + "<h2>" + esc(r[1]) + "</h2><p>Loading…</p>";
        if (dlg.showModal && !dlg.open) dlg.showModal(); else dlg.setAttribute("open", "");
        load(st.set + "/" + cc + ".json").then(function (d) {
          var x = d[q] || { f: {} }, im = x.img || x.logo;
          inner.innerHTML = X +
            (im ? '<figure><img alt="' + esc(r[1]) + '" src="' + esc(pic(im.p, 960)) + '"><figcaption>Photo: <a href="' + esc(filePage(im.p)) + '" target="_blank" rel="noopener">' + esc(im.a || "Wikimedia Commons") + "</a>" + (im.l ? ", " + esc(im.l) : "") + "</figcaption></figure>" : "") +
            "<h2>" + esc(r[1]) + "</h2>" + '<p class="otw-where">' + r[2].split("|").map(function (c) { return flag(c) + " " + esc((meta.countries[c] || ["Unknown country"])[0]); }).join(", ") + "</p>" +
            (x.d ? '<p class="otw-desc">' + esc(x.d.charAt(0).toUpperCase() + x.d.slice(1)) + "</p>" : "") +
            "<dl>" + Object.keys(x.f).map(function (k) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(x.f[k]) + "</dd></div>"; }).join("") + "</dl>" +
            '<p class="otw-links"><button type="button" class="ot-seen" data-key="' + esc(q) + '" data-name="' + esc(r[1]) + '" data-set="' + esc(st.set) + '" data-cc="' + esc(r[2].split("|")[0]) +
            '" data-type="' + esc((meta.types[st.set] || [])[r[3]] || "") + '"></button> ' + (x.page ? '<a class="btn" href="' + esc(x.page) + '">' + L("Full Only Trains page") + '</a> ' : "") +
            (x.w ? '<a href="' + esc(x.w) + '" target="_blank" rel="noopener">Wikipedia</a> ' : "") +
            '<a href="https://www.wikidata.org/wiki/' + esc(q) + '" target="_blank" rel="noopener">Wikidata</a> ' +
            (x.web ? '<a href="' + esc(x.web) + '" target="_blank" rel="noopener nofollow">' + L("Official site") + '</a> ' : "") +
            (x.ll ? '<a href="https://www.openstreetmap.org/?mlat=' + x.ll[0] + "&amp;mlon=" + x.ll[1] + "#map=15/" + x.ll[0] + "/" + x.ll[1] + '" target="_blank" rel="noopener">' + L("Map") + '</a>' : "") + "</p>";
          if (window.OTSeen) window.OTSeen.paint(inner);
        }).catch(function () { var p = $("p", inner); if (p) p.textContent = "The details didn’t load. Please try again."; });
      }
      box.addEventListener("click", function (e) {
        var t = e.target.closest(".otw-tabs button"); if (t) { st.t = ""; pick(t.getAttribute("data-set")); return; }
        var c = e.target.closest(".otw-card"); if (c) { open(c.getAttribute("data-q"), c.getAttribute("data-cc")); return; }
        if (e.target.closest(".otw-x") || e.target === dlg) shut();
      });
      more.addEventListener("click", function () { st.n += 48; draw(); });
      $(".otw-bar", box).addEventListener("submit", function (e) { e.preventDefault(); });
      var tm = null;
      $(".otw-q", box).addEventListener("input", function (e) { clearTimeout(tm); tm = setTimeout(function () { st.q = e.target.value; st.n = 48; run(); }, 200); });
      $(".otw-c", box).addEventListener("change", function (e) { st.c = e.target.value; st.t = ""; st.n = 48; types(); run(); });
      $(".otw-t", box).addEventListener("change", function (e) { st.t = e.target.value; st.n = 48; run(); });
      $(".otw-e", box).addEventListener("change", function (e) { st.e = e.target.value; st.n = 48; run(); });
      $(".otw-s", box).addEventListener("change", function (e) { st.s = e.target.value; run(); });
      window.addEventListener("hashchange", function () { var s = st.set; readHash(); if (st.set !== s) pick(st.set); else { types(); run(); } });
      readHash(); pick(st.set);
    }).catch(function () { (box || cbox).textContent = "The World Trains Database didn’t load. Please refresh the page."; });
  })();

  // ---------------------------------------------------------------- 9. railcams (.ot-cams): live railway video from YouTube
  // data/railcams.json (tools/railcams.py) lists streams that were live when it last ran. Three regions, each a tab:
  // US (with Canada), Europe and Asia (with Australia). Each region opens on a featured camera, then a row of states
  // (US) or countries to narrow it, then the grid. Cards show YouTube's own thumbnail; the player (youtube-nocookie.com)
  // loads only when a camera is opened, so the page stays light. railcams.html#us / #europe / #asia opens a region;
  // #v=<video> (from a pin on the live map) opens that camera in its region.
  (function () {
    var box = $(".ot-cams"); if (!box) return;
    var BASE = window.OT_WORLD_ROOT || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/";
    function flag(cc) { return /^[A-Z]{2}$/.test(cc || "") ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ""; }
    var REGIONS = [
      { id: "us", name: "US", long: "United States and Canada", icon: "🇺🇸", cc: ["US", "CA"] },
      { id: "europe", name: "Europe", long: "Britain to Finland, Spain to Czechia", icon: "🇪🇺",
        cc: ["GB", "IE", "FR", "BE", "NL", "LU", "DE", "AT", "CH", "IT", "ES", "PT", "DK", "NO", "SE", "FI", "IS", "PL", "CZ", "SK", "HU", "SI", "HR", "RS", "BA", "ME", "MK", "AL", "GR", "BG", "RO", "MD", "UA", "LT", "LV", "EE", "BY"] },
      { id: "asia", name: "Asia", long: "Japan, Asia and the Pacific", icon: "🌏", cc: null }   // everything else
    ];
    function regionOf(c) { for (var i = 0; i < 2; i++) if (REGIONS[i].cc.indexOf(c.cc) >= 0) return REGIONS[i].id; return "asia"; }
    // US and Canadian cameras narrow by state or province: "Ottumwa, IA" and "Cajon Pass California" both find their state
    var STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
      HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts",
      MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico",
      NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
      SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
      DC: "District of Columbia", BC: "British Columbia", AB: "Alberta", SK: "Saskatchewan", MB: "Manitoba", ON: "Ontario", QC: "Quebec", NB: "New Brunswick", NS: "Nova Scotia" };
    var TOWNS = { "san juan capistrano": "California", "barstow": "California", "belen": "New Mexico", "dundas": "Ontario" };
    var LONG = Object.keys(STATES).map(function (k) { return STATES[k]; }).sort(function (a, b) { return b.length - a.length; });
    function sub(c) {
      if (c.cc !== "US" && c.cc !== "CA") return c.country;
      var w = String(c.where || "").trim(), last = w.indexOf(",") > 0 ? w.split(",").pop().trim() : "";
      if (STATES[last.toUpperCase()]) return STATES[last.toUpperCase()];
      for (var i = 0; i < LONG.length; i++) if (new RegExp("(^|[ ,])" + LONG[i] + "$", "i").test(w)) return LONG[i];
      return TOWNS[w.toLowerCase()] || (c.cc === "CA" ? "Canada" : L("Other places"));
    }
    box.innerHTML = '<p class="otc-count">Finding the cameras…</p>';
    fetch(BASE + "railcams.json").then(function (r) { return r.json(); }).then(function (d) {
      var cams = d.cams || [];
      cams.forEach(function (c) { c.r = regionOf(c); c.s = sub(c); });
      var st = { r: "us", s: "", v: "" };
      box.innerHTML =
        '<div class="otc-regions" role="tablist" aria-label="' + L("Region") + '">' + REGIONS.map(function (g) {
          var n = cams.filter(function (c) { return c.r === g.id; }).length, pic = cams.filter(function (c) { return c.r === g.id; })[0];
          return '<button type="button" role="tab" id="otc-tab-' + g.id + '" aria-controls="otc-panel" aria-selected="false" data-r="' + g.id + '"' + (n ? "" : " disabled") + ">" +
            (pic ? '<img alt="" loading="lazy" src="https://i.ytimg.com/vi/' + esc(pic.v) + '/mqdefault.jpg">' : "") +
            '<span class="otc-rname">' + esc(L(g.name)) + "</span>" +
            '<span class="otc-rmeta"><b>' + n + "</b> " + L(n === 1 ? "camera live" : "cameras live") + " · " + esc(L(g.long)) + "</span></button>";
        }).join("") + "</div>" +
        '<div id="otc-panel" class="otc-panel" role="tabpanel">' +
          '<div class="otc-feature"><div class="otc-frame"></div><div class="otc-now"></div></div>' +
          '<div class="otc-chips" role="group"></div><div class="otc-grid"></div></div>' +
        '<p class="otc-note">Live streams belong to the cameras’ owners and play in YouTube’s own player. A camera can go offline at any time; if one doesn’t play, try another. List checked ' + esc(d.checked || "") + ".</p>";
      var grid = $(".otc-grid", box), chips = $(".otc-chips", box), frame = $(".otc-frame", box), now = $(".otc-now", box), panel = $(".otc-panel", box);
      function inRegion() { return cams.filter(function (c) { return c.r === st.r; }); }
      function shown() { return inRegion().filter(function (c) { return !st.s || c.s === st.s; }); }
      function cue(c, autoplay) {      // the featured camera: a big thumbnail until it is played
        if (!c) { frame.innerHTML = ""; now.innerHTML = ""; return; }
        st.v = c.v;
        frame.innerHTML = autoplay
          ? '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(c.v) + '?autoplay=1&mute=1&playsinline=1&rel=0" title="' + esc(c.t) +
            '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'
          : '<button type="button" class="otc-play" data-v="' + esc(c.v) + '" aria-label="' + esc(L("Play") + ": " + c.t) + '"><img alt="" src="https://i.ytimg.com/vi/' + esc(c.v) +
            '/hqdefault.jpg"><span class="otc-pbtn" aria-hidden="true"></span><i>LIVE</i></button>';
        now.innerHTML = '<b>' + esc(c.t) + '</b><span>' + flag(c.cc) + " " + esc(c.where || c.country) + ' · <a href="https://www.youtube.com/watch?v=' + esc(c.v) + '" target="_blank" rel="noopener">' + L("Watch on YouTube") + "</a>" +
          (c.chid ? ' · <a href="https://www.youtube.com/channel/' + esc(c.chid) + '" target="_blank" rel="noopener">' + esc(c.ch) + "</a>" : " · " + esc(c.ch || "")) + "</span>";
        grid.querySelectorAll(".otc-card").forEach(function (b) { b.setAttribute("aria-current", String(b.getAttribute("data-v") === c.v)); });
      }
      function drawChips() {
        var by = {}, cc = {};
        inRegion().forEach(function (c) { by[c.s] = (by[c.s] || 0) + 1; cc[c.s] = c.cc; });
        var other = L("Other places"), names = Object.keys(by).sort(function (a, b) { return (a === other) - (b === other) || by[b] - by[a] || a.localeCompare(b); });
        chips.setAttribute("aria-label", L(st.r === "us" ? "State or province" : "Country"));
        chips.hidden = names.length < 2;
        chips.innerHTML = '<button type="button" aria-pressed="' + String(!st.s) + '" data-s="">' + L("All") + " <small>" + inRegion().length + "</small></button>" +
          names.map(function (n) { return '<button type="button" aria-pressed="' + String(st.s === n) + '" data-s="' + esc(n) + '">' + esc(n) + " <small>" + by[n] + "</small></button>"; }).join("");
      }
      function drawGrid() {
        grid.innerHTML = shown().map(function (c) {
          return '<button type="button" class="otc-card" data-v="' + esc(c.v) + '" aria-current="' + String(c.v === st.v) + '"><span class="otc-thumb"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + esc(c.v) + '/mqdefault.jpg"><i>LIVE</i></span>' +
            "<b>" + esc(c.t) + "</b><span>" + flag(c.cc) + " " + esc(c.where || c.country) + " · " + esc(c.ch) + "</span></button>";
        }).join("");
      }
      function region(id, v, keepHash) {
        st.r = id; st.s = "";
        box.querySelectorAll(".otc-regions [role=tab]").forEach(function (b) { var on = b.getAttribute("data-r") === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
        panel.setAttribute("aria-labelledby", "otc-tab-" + id); panel.setAttribute("data-r", id);
        drawChips(); drawGrid();
        var c = v && cams.filter(function (x) { return x.v === v; })[0];
        cue(c || inRegion()[0], !!c);
        if (!keepHash && history.replaceState) history.replaceState(null, "", "#" + id);
      }
      box.addEventListener("click", function (e) {
        var t = e.target.closest(".otc-regions [role=tab]"); if (t) { region(t.getAttribute("data-r")); return; }
        var ch = e.target.closest(".otc-chips button");
        if (ch) { st.s = ch.getAttribute("data-s"); drawChips(); drawGrid(); var f = shown()[0]; if (f && shown().every(function (c) { return c.v !== st.v; })) cue(f, false); return; }
        var p = e.target.closest(".otc-play"); if (p) { cue(cams.filter(function (x) { return x.v === p.getAttribute("data-v"); })[0], true); return; }
        var cd = e.target.closest(".otc-card");
        if (cd) { cue(cams.filter(function (x) { return x.v === cd.getAttribute("data-v"); })[0], true); $(".otc-feature", box).scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); }
      });
      $(".otc-regions", box).addEventListener("keydown", function (e) {   // arrow keys move between the region tabs
        if (!/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) return;
        var tabs = [].filter.call(box.querySelectorAll(".otc-regions [role=tab]"), function (b) { return !b.disabled; });
        var i = tabs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault();
        i = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        tabs[i].focus(); region(tabs[i].getAttribute("data-r"));
      });
      function fromHash() {
        var h = location.hash.slice(1).toLowerCase(), hv = (/(?:^|&)v=([\w-]{6,20})/i.exec(location.hash.slice(1)) || [])[1];
        var c = hv && cams.filter(function (x) { return x.v === hv; })[0];
        if (c) { region(c.r, c.v, true); $(".otc-feature", box).scrollIntoView({ block: "start" }); return; }
        var g = REGIONS.filter(function (x) { return x.id === h; })[0];
        region(g ? g.id : "us", "", true);
      }
      window.addEventListener("hashchange", fromHash); fromHash();
    }).catch(function () { box.innerHTML = '<p class="otc-count">The camera list didn’t load. Please refresh the page.</p>'; });
  })();

  // ---------------------------------------------------------------- 10. long articles fold into dropdown sections
  // A text block with four or more section headings (h3) becomes an intro plus one closed dropdown per section, with
  // "Open all". Anything after a horizontal rule stays open as the closing words. Not inside the CMS editor's preview
  // (a frame), so the text stays plain there; a link to a section's heading id opens it.
  (function () {
    if (window.self !== window.top) return;
    var n = 0;
    document.querySelectorAll(".text-block .prose").forEach(function (prose) {
      var hs = prose.querySelectorAll(":scope > h3"); if (hs.length < 4) return;
      var wrap = document.createElement("div"); wrap.className = "ot-folds";
      var ctl = document.createElement("p"); ctl.className = "ot-folds-ctl";
      ctl.innerHTML = '<button type="button" class="ot-folds-all" aria-pressed="false">' + L("Open all sections") + '</button>';
      prose.insertBefore(ctl, hs[0]); prose.insertBefore(wrap, hs[0]);
      var node = wrap.nextSibling, cur = null;
      while (node) {
        var next = node.nextSibling;
        if (node.nodeType === 1 && node.tagName === "HR") break;
        if (node.nodeType === 1 && node.tagName === "H3") {
          var id = node.id || "section-" + (++n) + "-" + node.textContent.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
          var sec = document.createElement("section"); sec.className = "ot-fold"; sec.id = id;
          var h = document.createElement("h3"); h.className = "ot-fold-h";
          var b = document.createElement("button"); b.type = "button"; b.className = "ot-fold-btn"; b.setAttribute("aria-expanded", "false");
          b.setAttribute("aria-controls", id + "-body"); b.innerHTML = '<span class="ot-fold-t"></span><span class="ot-fold-i" aria-hidden="true"></span>';
          b.firstChild.textContent = node.textContent; h.appendChild(b);
          cur = document.createElement("div"); cur.className = "ot-fold-body"; cur.id = id + "-body"; cur.hidden = true;
          sec.appendChild(h); sec.appendChild(cur); wrap.appendChild(sec); node.remove();
        } else if (cur) cur.appendChild(node);
        node = next;
      }
      function set(sec, open) { var btn = sec.querySelector(".ot-fold-btn"); btn.setAttribute("aria-expanded", String(open)); sec.querySelector(".ot-fold-body").hidden = !open; sec.classList.toggle("open", open); }
      function sync() { var all = [].every.call(wrap.querySelectorAll(".ot-fold"), function (s) { return s.classList.contains("open"); }); var a = $(".ot-folds-all", ctl); a.setAttribute("aria-pressed", String(all)); a.textContent = all ? L("Close all sections") : L("Open all sections"); }
      wrap.addEventListener("click", function (e) { var btn = e.target.closest(".ot-fold-btn"); if (!btn) return; var sec = btn.closest(".ot-fold"); set(sec, !sec.classList.contains("open")); sync(); });
      $(".ot-folds-all", ctl).addEventListener("click", function () { var open = this.getAttribute("aria-pressed") !== "true"; wrap.querySelectorAll(".ot-fold").forEach(function (s) { set(s, open); }); sync(); });
      function fromHash() { var t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.classList.contains("ot-fold")) { set(t, true); sync(); t.scrollIntoView(); } }
      window.addEventListener("hashchange", fromHash); fromHash();
      window.addEventListener("beforeprint", function () { wrap.querySelectorAll(".ot-fold").forEach(function (s) { set(s, true); }); sync(); });
    });
  })();

  // ---------------------------------------------------------------- 11. an animated photo banner on the inner pages
  // The homepage hero's photos (media tagged "hero-slide", listed in hero-slides.json by tools/cms_world.js) cross-fade
  // slowly behind the page's title. Not on the homepage (it has the full hero), record pages (they have their own photo),
  // full-screen maps, or in the CMS editor's preview. Reduced motion: one still photo. Paused in hidden tabs.
  (function () {
    if (window.self !== window.top || $(".hero") || $(".tw-entry") || $(".live-full") || $(".ot-banner")) return;
    var main = $("main"); if (!main) return;
    var first = main.firstElementChild; if (!first) return;
    var sj = Array.prototype.slice.call(document.scripts).filter(function (s) { return /site\.js(\?|$)/.test(s.src); })[0];
    var root = sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : "";
    var h2 = first.querySelector("h1, h2");
    var title = (h2 && h2.textContent.trim()) || document.title.split(/\s+[|·—]\s+/)[0];
    // a glossary article's banner shows its own term's photos (the ones in its text and gallery) instead of the site's
    var own = Array.prototype.slice.call(document.querySelectorAll(".ot-article figure, .ot-pics figure")).map(function (f) {
      var im = f.querySelector("img"), c = f.querySelector("figcaption");
      return im && /Special:FilePath/.test(im.getAttribute("src")) ? { src: im.getAttribute("src").replace(/width=\d+/, "width=1600"), cap: c ? c.textContent.replace(/^.*?Photo:\s*/, "") : "" } : null;
    }).filter(Boolean);
    (own.length >= 2 ? Promise.resolve(own) : fetch(root + "hero-slides.json").then(function (r) { return r.json(); })).then(function (S) {
      if (!S || !S.length) return;
      var start = Math.floor(Math.random() * S.length);          // each page opens on a different photo
      var ban = document.createElement("section"); ban.className = "ot-banner"; ban.setAttribute("aria-label", title);
      ban.innerHTML = '<div class="otb-slides" aria-hidden="true"></div><div class="otb-in wrap"><p class="otb-kicker">Only Trains</p><h1 class="otb-title"></h1></div><p class="otb-cap"></p>';
      $(".otb-title", ban).textContent = title;
      main.insertBefore(ban, first);
      if (h2 && h2.textContent.trim() === title) { h2.classList.add("ot-dup-title"); }   // the banner says it; keep the page's own heading for screen readers
      var box = $(".otb-slides", ban), cap = $(".otb-cap", ban), els = [], cur = -1, timer = null;
      var small = window.innerWidth < 900;      // phones get the 800-pixel copies
      var abs = function (u) { return /^https?:/.test(u) ? u : root + u; };
      var order = S.map(function (s, i) { var x = S[(start + i) % S.length]; return small ? { src: (/^media\//.test(x.src) ? x.src.replace(/(-1600)?\.webp$/, "-800.webp") : x.src.replace(/width=1600$/, "width=900")), cap: x.cap } : x; });
      function el(i) {
        if (els[i]) return els[i];
        var d = document.createElement("div"); d.className = "otb-slide" + (i % 2 ? " alt" : "");
        d.style.backgroundImage = "url('" + abs(order[i].src).replace(/'/g, "%27") + "')"; box.appendChild(d); return (els[i] = d);
      }
      function show(i) {
        i = i % order.length;
        var im = new Image();
        im.onload = im.onerror = function () {
          var d = el(i); void d.offsetWidth;
          els.forEach(function (x, k) { if (x) { x.classList.toggle("on", k === i); x.classList.toggle("was", k === cur && k !== i); } });
          cap.textContent = order[i].cap ? "Photo: " + order[i].cap.replace(/^Photo:\s*/i, "").replace(/\s+—\s+https?:\/\/\S+$/, "") : ""; cur = i;
          if (!still) { clearTimeout(timer); timer = setTimeout(function () { if (document.hidden) { document.addEventListener("visibilitychange", function w() { document.removeEventListener("visibilitychange", w); show(cur + 1); }); } else show(cur + 1); }, 6500); }
        };
        im.src = abs(order[i].src);
      }
      show(0);
    }).catch(function () { /* no banner without the photo list */ });
  })();

  // ---------------------------------------------------------------- 12. On this day (.ot-today): railway anniversaries
  // data/world/onthisday/<MM>.json (tools/wd_onthisday.py): what entered service, opened, first ran or closed on this
  // date in past years, from the World Trains Database. Opens the record in the database.
  (function () {
    var box = $(".ot-today"); if (!box) return;
    var BASE = window.OT_WORLD || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/world/";
    var d = new Date(), mm = ("0" + (d.getMonth() + 1)).slice(-2), dd = ("0" + d.getDate()).slice(-2);
    var day = d.toLocaleDateString(LANG === "en" ? "en-US" : LANG, { month: "long", day: "numeric" });
    var SETNAME = { stock: "Train class", locos: "Locomotive", services: "Named train", railways: "Railway", stations: "Station", places: "Heritage line or museum" };
    function hide() { var s = box.closest("section"); if (!s) return; s.hidden = true; var h = s.previousElementSibling; if (h && /On this day/.test(h.textContent.slice(0, 80))) h.hidden = true; }
    fetch(BASE + "onthisday/" + mm + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (M) {
      var list = (M[dd] || []).filter(function (e) { return e[5]; }); if (!list.length) { hide(); return; }
      var pick = list.slice(0, 40), seed = +(mm + dd), shown = [];
      for (var i = 0; i < pick.length && shown.length < 6; i++) { var e = pick[(i * 7 + seed) % pick.length]; if (shown.indexOf(e) < 0) shown.push(e); }   // the same six for everyone today
      shown.sort(function (a, b) { return a[3] - b[3]; });
      box.innerHTML = '<p class="ott-date"><b>' + esc(day) + "</b> " + L("in railway history") + "</p><ol class=\"ott-list\">" + shown.map(function (e) {
        var f = e[5] ? e[5].split("/").slice(2).join("/") : "";
        return '<li><a href="world-trains.html#set=' + e[1] + "&amp;q=" + encodeURIComponent(e[2]) + '">' +
          (f ? '<img loading="lazy" alt="" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=330">' : '<span class="ott-nopic" aria-hidden="true"></span>') +
          '<span class="ott-year">' + e[3] + '</span><span class="ott-what"><b>' + esc(e[2]) + "</b> " + esc(e[4]) + "</span><small>" + esc(SETNAME[e[1]] || "") + "</small></a></li>";
      }).join("") + "</ol>" + (list.length > shown.length ? '<p class="ott-more">' + list.length + ' anniversaries today in the <a href="world-trains.html">World Trains Database</a>.</p>' : "");
    }).catch(hide);
  })();

  // ---------------------------------------------------------------- 13. site search: "Around the world" results
  // Under the site search's own results, names from the World Trains Database (data/world/names.json, loaded on the first
  // search): a record's own page where it has one, otherwise the explorer opened on it.
  (function () {
    var form = $("form.tw-se-form"); if (!form) return;
    var inp = $("input[name=q]", form), res = $(".tw-se-results") || form; if (!inp) return;
    var BASE = window.OT_WORLD || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/world/";
    var SETS = ["stock", "locos", "services", "railways", "stations", "places"];
    var LABEL = ["Train class", "Locomotive", "Named train", "Railway", "Station", "Heritage line or museum"];
    var box = document.createElement("div"); box.className = "ot-se-world"; box.setAttribute("aria-live", "polite");
    res.parentNode.insertBefore(box, res.nextSibling);
    var N = null, loading = null, tm = null;
    function flag(cc) { return /^[A-Z]{2}$/.test(cc || "") && cc !== "ZZ" ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ""; }
    function run() {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) { box.innerHTML = ""; return; }
      if (!N) { loading = loading || fetch(BASE + "names.json").then(function (r) { return r.json(); }).then(function (d) { N = d; run(); }).catch(function () {}); return; }
      var hits = [];
      for (var i = 0; i < N.length && hits.length < 400; i++) { var k = N[i][0].toLowerCase().indexOf(q); if (k >= 0) hits.push([k === 0 ? 0 : 1, N[i][4] ? 0 : 1, N[i]]); }
      hits.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2][0].length - b[2][0].length; });
      if (!hits.length) { box.innerHTML = ""; return; }
      box.innerHTML = "<h3>" + L("Around the world") + " <small>" + (hits.length >= 400 ? "400+" : hits.length) + " in the World Trains Database</small></h3><ul>" + hits.slice(0, 24).map(function (h) {
        var r = h[2], href = r[4] || "world-trains.html#set=" + SETS[r[1]] + "&q=" + encodeURIComponent(r[0]);
        return '<li><a href="' + esc(href) + '">' + esc(r[0]) + "</a> <small>" + flag(r[3]) + " " + esc(LABEL[r[1]]) + "</small></li>";
      }).join("") + '</ul><p><a href="world-trains.html#q=' + encodeURIComponent(inp.value.trim()) + '">Search the World Trains Database</a></p>';
    }
    inp.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(run, 250); });
    var q0 = new URLSearchParams(location.search).get("q"); if (q0 && !inp.value) inp.value = q0;
    if (inp.value) setTimeout(run, 300);
  })();

  // ---------------------------------------------------------------- 14. world record pages: the Commons photo
  // World train, railway and station pages keep their photo as a link to its Wikimedia Commons page (field "Photo") and
  // its credit (field "Photo credit"); show the photo under the title with the credit, and hide the two raw fields.
  (function () {
    var e = $(".tw-entry"); if (!e || !/^world-(train|railway|station)-/.test(location.pathname.split("/").pop())) return;
    var a = e.querySelector("a[href*='commons.wikimedia.org/wiki/File:']"); if (!a) return;
    var file = decodeURIComponent(a.getAttribute("href").split("/wiki/File:")[1] || ""); if (!file) return;
    var credit = [].filter.call(e.querySelectorAll("dt"), function (d) { return d.textContent.trim() === "Photo credit"; })[0];
    var fig = document.createElement("figure"); fig.className = "ot-world-photo";
    fig.innerHTML = '<img alt="" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(file) + '?width=1280"><figcaption>Photo: <a target="_blank" rel="noopener"></a></figcaption>';
    var h = $("h1", e);
    $("img", fig).alt = h ? h.textContent.trim() : "";
    var fa = $("figcaption a", fig); fa.href = a.getAttribute("href");
    fa.textContent = credit && credit.nextElementSibling ? credit.nextElementSibling.textContent.trim() : "Wikimedia Commons";
    if (h) h.parentNode.insertBefore(fig, h.nextSibling); else e.insertBefore(fig, e.firstChild);
    var row = a.closest("div"); if (row && row.querySelector("dt")) row.hidden = true;
    if (credit && credit.parentNode) credit.parentNode.hidden = true;
  })();

  // ---------------------------------------------------------------- 15. structured data for search engines (schema.org JSON-LD)
  // Record pages say what they are: railways as organisations, stations as places with coordinates, heritage railways and
  // museums as tourist attractions, trains as things; every page gets a breadcrumb trail. Facts are read from the page.
  (function () {
    if (window.self !== window.top) return;
    var file = location.pathname.split("/").pop() || "index.html", site = location.origin + "/";
    var data = [];
    var crumbs = [{ "@type": "ListItem", position: 1, name: "Only Trains", item: site }];
    var e = $(".tw-entry");
    var h = e ? $("h1", e) : ($(".otb-title") || $("main h1, main h2"));
    var name = h ? h.textContent.trim() : document.title.split(/\s+[|·—]\s+/)[0];
    var KINDS = [["railroads-", "Organization", "Railroads", "railroads.html"], ["world-railway-", "Organization", "World railways", "world-trains.html#set=railways"],
      ["stations-", "TrainStation", "Stations", "stations.html"], ["world-station-", "TrainStation", "World stations", "world-trains.html#set=stations"],
      ["heritage-railways-", "TouristAttraction", "Heritage railways", "heritage-railways.html"], ["museums-", "Museum", "Museums", "museums.html"],
      ["spotting-", "Place", "Spotting locations", "spotting.html"], ["locomotives-", "Thing", "Locomotives", "locomotives.html"],
      ["world-train-", "Thing", "World trains", "world-trains.html"], ["railways-of-", "", "Trains by country", "world-countries.html"], ["trains-in-", "", "Browse by state", "by-state.html"]];
    var k = KINDS.filter(function (x) { return file.indexOf(x[0]) === 0; })[0];
    if (k) crumbs.push({ "@type": "ListItem", position: 2, name: k[2], item: site + k[3] });
    if (file !== "index.html") crumbs.push({ "@type": "ListItem", position: crumbs.length + 1, name: name, item: location.href.split("#")[0] });
    if (crumbs.length > 1) data.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs });
    if (e && k && k[1]) {
      var facts = {}; [].forEach.call(e.querySelectorAll("dt"), function (dt) { var dd = dt.nextElementSibling; if (dd) facts[dt.textContent.trim().replace(/:$/, "")] = dd.textContent.trim(); });
      [].forEach.call(e.querySelectorAll("li strong"), function (s) { var t = s.parentNode.textContent.replace(s.textContent, "").trim(); facts[s.textContent.trim().replace(/:$/, "")] = facts[s.textContent.trim().replace(/:$/, "")] || t; });
      var desc = ($("meta[name=description]") || {}).content || "";
      var img = ($(".ot-world-photo img", e) || $(".tw-entry img", document) || {}).src || "";
      var wd = e.querySelector("a[href*='wikidata.org/wiki/Q']"), wp = e.querySelector("a[href*='wikipedia.org/wiki/']");
      var o = { "@context": "https://schema.org", "@type": k[1], name: name, url: location.href.split("#")[0] };
      if (desc) o.description = desc; if (img) o.image = img;
      var same = [wd && wd.href, wp && wp.href].filter(Boolean); if (same.length) o.sameAs = same;
      var lat = parseFloat(facts.Latitude), lon = parseFloat(facts.Longitude);
      var osm = e.querySelector("a[href*='openstreetmap.org/?mlat=']");
      if (osm && isNaN(lat)) { var m = /mlat=([-\d.]+)&mlon=([-\d.]+)/.exec(osm.getAttribute("href").replace(/&amp;/g, "&")); if (m) { lat = +m[1]; lon = +m[2]; } }
      if (!isNaN(lat) && !isNaN(lon) && k[1] !== "Organization" && k[1] !== "Thing") o.geo = { "@type": "GeoCoordinates", latitude: lat, longitude: lon };
      if (k[1] === "Organization") {
        var f = facts.Founded || facts.Year; if (f && /^\d{4}$/.test(f)) o.foundingDate = f;
        if (facts.Ended && /^\d{4}$/.test(facts.Ended)) o.dissolutionDate = facts.Ended;
        if (facts.Headquarters) o.location = facts.Headquarters;
      }
      if (facts.Country || facts.State) { o.address = { "@type": "PostalAddress" }; if (facts.Country) o.address.addressCountry = facts.Country; if (facts.State) o.address.addressRegion = facts.State; }
      data.push(o);
    }
    if (file === "index.html" || file === "") {      // the homepage: the site itself, with its search box, and who publishes it
      data.push({ "@context": "https://schema.org", "@type": "WebSite", name: "Only Trains", url: site, inLanguage: "en",
        potentialAction: { "@type": "SearchAction", target: site + "search.html?q={search_term_string}", "query-input": "required name=search_term_string" } });
      data.push({ "@context": "https://schema.org", "@type": "Organization", name: "Only Trains", url: site, logo: site + "favicon.svg",
        sameAs: ["https://github.com/jcali0351/onlytrains"], parentOrganization: { "@type": "Organization", name: "Tenshi Systems", url: "https://tenshisystems.com/" } });
    }
    data.forEach(function (d) { var s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(d); document.head.appendChild(s); });
  })();

  // ---------------------------------------------------------------- 16. My trains: a spotting log with badges
  // "I've seen it" on record pages and in the World Trains explorer; my-trains.html (.ot-mytrains) shows the log, badges,
  // and export/import. Everything stays in this browser (localStorage "ot-spotted"); nothing is sent anywhere.
  (function () {
    var KEY = "ot-spotted";
    function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
    function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage off */ } }
    var KIND = { stock: "Train class", locos: "Locomotive", services: "Named train", railways: "Railway", stations: "Station", places: "Heritage line or museum",
      locomotives: "Locomotive", railroads: "Railway", "heritage-railways": "Heritage line or museum", museums: "Heritage line or museum", spotting: "Spotting location",
      "world-train": "Train class", "world-railway": "Railway", "world-station": "Station" };
    function paint(root) {
      var d = load();
      (root || document).querySelectorAll(".ot-seen").forEach(function (b) {
        var on = !!d[b.getAttribute("data-key")];
        b.setAttribute("aria-pressed", String(on)); b.textContent = on ? L("✓ Seen it") : L("I’ve seen it");
        b.title = on ? "In your spotting log (My trains). Click to take it out." : "Add to your spotting log (My trains)";
      });
    }
    window.OTSeen = { paint: paint, load: load };
    document.addEventListener("click", function (e) {
      var b = e.target.closest(".ot-seen"); if (!b) return;
      var d = load(), k = b.getAttribute("data-key");
      if (d[k]) delete d[k];
      else d[k] = { n: b.getAttribute("data-name"), s: b.getAttribute("data-set"), cc: b.getAttribute("data-cc") || "", t: b.getAttribute("data-type") || "", at: Date.now(), u: b.getAttribute("data-url") || "" };
      save(d); paint();
      if (!d[k]) return;
      var n = Object.keys(d).length, hit = BADGES.filter(function (x) { return x.test(d) && !x.test(Object.assign({}, d, (function () { var c = {}; c[k] = undefined; return c; })())); })[0];
      toast(hit ? "Badge earned: " + hit.name + "!" : "Logged. " + n + (n === 1 ? " sighting" : " sightings") + " in My trains.");
    });
    function toast(msg) {
      var t = $(".ot-toast") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "ot-toast" }));
      t.setAttribute("role", "status"); t.innerHTML = esc(msg) + ' <a href="my-trains.html">My trains</a>'; t.classList.add("on");
      clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("on"); }, 3200);
    }
    function vals(d) { return Object.keys(d).filter(function (k) { return d[k]; }).map(function (k) { return d[k]; }); }
    function countries(d) { var c = {}; vals(d).forEach(function (x) { if (x.cc && x.cc !== "ZZ") c[x.cc] = 1; }); return Object.keys(c).length; }
    function kind(d, k) { return vals(d).filter(function (x) { return KIND[x.s] === k; }).length; }
    var BADGES = [
      { id: "first", name: "First sighting", tip: "Log your first train", icon: "🚂", test: function (d) { return vals(d).length >= 1; } },
      { id: "ten", name: "Ten on the board", tip: "Log 10 sightings", icon: "🔟", test: function (d) { return vals(d).length >= 10; } },
      { id: "fifty", name: "Half a hundred", tip: "Log 50 sightings", icon: "🏅", test: function (d) { return vals(d).length >= 50; } },
      { id: "century", name: "Century", tip: "Log 100 sightings", icon: "🏆", test: function (d) { return vals(d).length >= 100; } },
      { id: "steam", name: "Steam fan", tip: "Log 5 steam locomotives", icon: "♨️", test: function (d) { return vals(d).filter(function (x) { return /steam/i.test(x.t + " " + x.n); }).length >= 5; } },
      { id: "fast", name: "Need for speed", tip: "Log 3 high-speed trains", icon: "⚡", test: function (d) { return vals(d).filter(function (x) { return /high-speed|shinkansen|tgv|ice\b|acela|avelia|frecciarossa|ktx|ave\b/i.test(x.t + " " + x.n); }).length >= 3; } },
      { id: "named", name: "Named-train rider", tip: "Log 5 named trains", icon: "🎫", test: function (d) { return kind(d, "Named train") >= 5; } },
      { id: "stations", name: "Station hopper", tip: "Log 10 stations", icon: "🚉", test: function (d) { return kind(d, "Station") >= 10; } },
      { id: "heritage", name: "Heritage hunter", tip: "Log 5 heritage lines or museums", icon: "🏛️", test: function (d) { return kind(d, "Heritage line or museum") >= 5; } },
      { id: "roads", name: "Railroader", tip: "Log 10 railways", icon: "🛤️", test: function (d) { return kind(d, "Railway") >= 10; } },
      { id: "globe5", name: "Globetrotter", tip: "Log sightings in 5 countries", icon: "🌍", test: function (d) { return countries(d) >= 5; } },
      { id: "globe15", name: "World traveller", tip: "Log sightings in 15 countries", icon: "🗺️", test: function (d) { return countries(d) >= 15; } },
    ];

    // the button on record pages (Only Trains' own and the world records)
    var e = $(".tw-entry"), file = location.pathname.split("/").pop();
    var pre = Object.keys(KIND).filter(function (p) { return file.indexOf(p + "-") === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
    if (e && pre) {
      var h = $("h1", e), name = h ? h.textContent.trim() : document.title;
      var cc = "", m = /([A-Z]{2})$/.exec(((e.querySelector("a[href*='&c='], a[href*='&amp;c=']") || {}).href || ""));
      if (m) cc = m[1]; else if (/^(locomotives|railroads|heritage-railways|museums|spotting)$/.test(pre)) cc = "US";
      var typeDd = [].filter.call(e.querySelectorAll("dt"), function (d) { return /^(Type|Class)$/.test(d.textContent.trim()); })[0];
      var b = document.createElement("button"); b.type = "button"; b.className = "ot-seen ot-seen-page";
      var wq = /^world-/.test(pre) && e.querySelector("a[href*='wikidata.org/wiki/Q']");
      b.setAttribute("data-key", wq ? wq.getAttribute("href").split("/").pop() : "page:" + file); b.setAttribute("data-name", name); b.setAttribute("data-set", pre); b.setAttribute("data-cc", cc);
      b.setAttribute("data-type", typeDd && typeDd.nextElementSibling ? typeDd.nextElementSibling.textContent.trim() : ""); b.setAttribute("data-url", file);
      if (h) h.parentNode.insertBefore(b, h.nextSibling); else e.insertBefore(b, e.firstChild);
    }
    paint();

    // the My trains page
    var box = $(".ot-mytrains"); if (!box) return;
    function flag(c) { return /^[A-Z]{2}$/.test(c || "") && c !== "ZZ" ? String.fromCodePoint(127397 + c.charCodeAt(0), 127397 + c.charCodeAt(1)) : ""; }
    function draw() {
      var d = load(), list = Object.keys(d).filter(function (k) { return d[k]; }).map(function (k) { return [k, d[k]]; }).sort(function (a, b) { return b[1].at - a[1].at; });
      var groups = {}; list.forEach(function (x) { var g = KIND[x[1].s] || "Other"; (groups[g] = groups[g] || []).push(x); });
      box.innerHTML = '<div class="otm-stats"><p><b>' + list.length + "</b> sightings</p><p><b>" + countries(d) + "</b> countries</p><p><b>" + BADGES.filter(function (x) { return x.test(d); }).length + "</b> of " + BADGES.length + " badges</p></div>" +
        '<h2>Badges</h2><ul class="otm-badges">' + BADGES.map(function (x) { var on = x.test(d); return '<li class="' + (on ? "on" : "") + '" title="' + esc(x.tip) + '"><span aria-hidden="true">' + x.icon + "</span><b>" + esc(x.name) + "</b><small>" + esc(on ? "Earned" : x.tip) + "</small></li>"; }).join("") + "</ul>" +
        (list.length ? Object.keys(groups).sort().map(function (g) {
          return "<h2>" + esc(g) + " <small>(" + groups[g].length + ")</small></h2><ul class=\"otm-list\">" + groups[g].map(function (x) {
            var v = x[1], href = v.u || "world-trains.html#set=" + encodeURIComponent(v.s) + "&q=" + encodeURIComponent(v.n);
            return '<li><a href="' + esc(href) + '">' + esc(v.n) + "</a> <small>" + flag(v.cc) + (v.t ? " " + esc(v.t) : "") + " · " + new Date(v.at).toLocaleDateString() + '</small> <button type="button" class="otm-del" data-key="' + esc(x[0]) + '" aria-label="Take ' + esc(v.n) + ' out of the log">×</button></li>';
          }).join("") + "</ul>";
        }).join("") : '<p class="otm-empty">Nothing logged yet. Open any train, station or railway, in the <a href="world-trains.html">World Trains Database</a> or on its own page, and press <b>I’ve seen it</b>.</p>') +
        '<p class="otm-tools"><button type="button" class="btn otm-export">Save my log (file)</button> <label class="btn otm-import">Load a saved log<input type="file" accept="application/json" hidden></label> <button type="button" class="otm-clear">Clear the log</button></p>' +
        '<p class="otm-note">Your log is kept in this browser only. Save it to a file to move it to another device.</p>';
    }
    box.addEventListener("click", function (ev) {
      var x = ev.target.closest(".otm-del"); if (x) { var d = load(); delete d[x.getAttribute("data-key")]; save(d); draw(); return; }
      if (ev.target.closest(".otm-export")) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(load(), null, 1)], { type: "application/json" }));
        a.download = "only-trains-my-trains.json"; document.body.appendChild(a); a.click(); a.remove(); return;
      }
      if (ev.target.closest(".otm-clear") && confirm("Clear your whole spotting log? This can’t be undone (unless you saved it to a file).")) { save({}); draw(); }
    });
    box.addEventListener("change", function (ev) {
      var f = ev.target.files && ev.target.files[0]; if (!f) return;
      f.text().then(function (t) { var add = JSON.parse(t), d = load(); Object.keys(add).forEach(function (k) { if (add[k] && add[k].n) d[k] = add[k]; }); save(d); draw(); })
        .catch(function () { alert("That file isn’t a saved Only Trains log."); });
    });
    draw();
  })();

  // ---------------------------------------------------------------- 17. Compare two trains (.ot-compare)
  // Two train classes from the World Trains Database side by side: their photos, the facts each has, and bars for the
  // numbers (top speed, power, number built, years in service). compare.html#a=Q…&b=Q… links to a comparison.
  (function () {
    var box = $(".ot-compare"); if (!box) return;
    var BASE = window.OT_WORLD || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/world/";
    var rows = null, meta = null, shard = {}, pick = { a: null, b: null };
    function J(u) { return shard[u] || (shard[u] = fetch(BASE + u).then(function (r) { return r.json(); })); }
    function flag(c) { return /^[A-Z]{2}$/.test(c || "") && c !== "ZZ" ? String.fromCodePoint(127397 + c.charCodeAt(0), 127397 + c.charCodeAt(1)) : ""; }
    function num(s) { var m = /([\d,]+(?:\.\d+)?)/.exec(String(s || "")); return m ? parseFloat(m[1].replace(/,/g, "")) : null; }
    box.innerHTML = '<div class="otc2-pick">' + ["a", "b"].map(function (k) {
      return '<div class="otc2-side" data-side="' + k + '"><label>' + L(k === "a" ? "Train one" : "Train two") + '<input type="search" autocomplete="off" placeholder="e.g. Shinkansen N700, Class 66, Big Boy"></label><ul class="otc2-sug" role="listbox"></ul></div>';
    }).join('<span class="otc2-vs" aria-hidden="true">vs</span>') + '</div><div class="otc2-out" aria-live="polite"><p class="otc2-hint">Loading the train list…</p></div>';
    Promise.all([J("meta.json"), J("stock.json")]).then(function (r) {
      meta = r[0]; rows = r[1].filter(function (x) { return x[5]; });
      $(".otc2-hint", box).textContent = L("Choose two trains to compare.");
      var h = new URLSearchParams(location.hash.slice(1));
      ["a", "b"].forEach(function (k) { var q = h.get(k), row = q && rows.filter(function (x) { return x[0] === q; })[0]; if (row) choose(k, row); });
    }).catch(function () { $(".otc2-out", box).innerHTML = "<p>The train list didn’t load. Please refresh the page.</p>"; });
    function choose(k, row) {
      var side = $('[data-side="' + k + '"]', box); $("input", side).value = row[1]; $(".otc2-sug", side).innerHTML = "";
      J("stock/" + row[2].split("|")[0] + ".json").then(function (d) { pick[k] = { row: row, d: d[row[0]] || { f: {} } }; draw(); });
    }
    box.addEventListener("input", function (e) {
      var side = e.target.closest(".otc2-side"); if (!side || !rows) return;
      var q = e.target.value.trim().toLowerCase(), ul = $(".otc2-sug", side);
      if (q.length < 2) { ul.innerHTML = ""; return; }
      var hits = rows.filter(function (r) { return r[1].toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (a[1].toLowerCase().indexOf(q) ? 1 : 0) - (b[1].toLowerCase().indexOf(q) ? 1 : 0) || a[1].length - b[1].length; }).slice(0, 8);
      ul.innerHTML = hits.map(function (r) { return '<li><button type="button" data-q="' + r[0] + '">' + flag(r[2].split("|")[0]) + " " + esc(r[1]) + (r[4] ? " <small>" + r[4] + "</small>" : "") + "</button></li>"; }).join("") || "<li class=\"otc2-none\">No train class by that name.</li>";
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".otc2-sug button"); if (!b) return;
      var k = b.closest(".otc2-side").getAttribute("data-side"), q = b.getAttribute("data-q");
      choose(k, rows.filter(function (x) { return x[0] === q; })[0]);
    });
    function draw() {
      var out = $(".otc2-out", box), A = pick.a, B = pick.b; if (!A && !B) return;
      var h = new URLSearchParams(); if (A) h.set("a", A.row[0]); if (B) h.set("b", B.row[0]); history.replaceState(null, "", "#" + h.toString());
      var card = function (P) {
        if (!P) return '<div class="otc2-card otc2-empty">' + L("Choose a train") + '</div>';
        var im = P.d.img, f = im ? im.p.split("/").slice(2).join("/") : "";
        return '<div class="otc2-card">' + (f ? '<img alt="" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(f) + '?width=500">' : "<span class=\"otc2-nopic\"></span>") +
          "<h3>" + esc(P.row[1]) + "</h3><p>" + P.row[2].split("|").map(function (c) { return flag(c) + " " + esc((meta.countries[c] || [""])[0]); }).join(", ") + "</p>" +
          (im ? '<small>Photo: ' + esc(im.a || "Wikimedia Commons") + (im.l ? ", " + esc(im.l) : "") + "</small>" : "") + "</div>";
      };
      var BARS = [["Top speed", "km/h"], ["Power", "kW"], ["Number built", ""], ["In service from", ""], ["Retired", ""]];
      var keys = []; [A, B].forEach(function (P) { if (P) Object.keys(P.d.f).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); }); });
      var rowsHtml = keys.map(function (k) {
        var va = A && A.d.f[k], vb = B && B.d.f[k], bar = BARS.filter(function (x) { return x[0] === k; })[0], na = num(va), nb_ = num(vb), mx = Math.max(na || 0, nb_ || 0);
        var cell = function (v, n, win) { return "<td" + (win ? ' class="win"' : "") + ">" + (v == null ? "<span class=\"otc2-dash\">—</span>" : esc(v)) +
          (bar && n != null && mx && k !== "In service from" && k !== "Retired" ? '<span class="otc2-bar"><i style="width:' + Math.max(4, Math.round(n / mx * 100)) + '%"></i></span>' : "") + "</td>"; };
        var big = bar && na != null && nb_ != null && na !== nb_ && k !== "In service from" && k !== "Retired";
        return "<tr><th scope=\"row\">" + esc(k) + "</th>" + cell(va, na, big && na > nb_) + cell(vb, nb_, big && nb_ > na) + "</tr>";
      }).join("");
      out.innerHTML = '<div class="otc2-cards">' + card(A) + card(B) + '</div><table class="otc2-table"><thead><tr><th></th><th scope="col">' + esc(A ? A.row[1] : "") + '</th><th scope="col">' + esc(B ? B.row[1] : "") + "</th></tr></thead><tbody>" + rowsHtml + "</tbody></table>" +
        '<p class="otc2-src">Facts from <a href="https://www.wikidata.org/">Wikidata</a>. Where a figure is missing, Wikidata doesn’t have it yet.</p>';
    }
  })();

  // ---------------------------------------------------------------- 18. Sounds of the railways (.ot-sounds)
  // data/sounds.json (tools/sounds.py): freely licensed recordings from Wikimedia Commons, grouped, each with its credit.
  (function () {
    var box = $(".ot-sounds"); if (!box) return;
    var BASE = window.OT_WORLD_ROOT || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/";
    fetch(BASE + "sounds.json").then(function (r) { return r.json(); }).then(function (S) {
      var groups = {}; S.forEach(function (s) { (groups[s.group] = groups[s.group] || []).push(s); });
      var order = ["Steam whistles", "Steam at work", "Horns", "Trains passing", "Diesels and electrics", "Crossings", "Stations", "On board"].filter(function (g) { return groups[g]; });
      Object.keys(groups).forEach(function (g) { if (order.indexOf(g) < 0) order.push(g); });
      var mmss = function (s) { return s ? Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2) : ""; };
      box.innerHTML = '<nav class="ots-groups" aria-label="Kinds of sound">' + order.map(function (g, i) { return '<a href="#snd-' + i + '">' + esc(L(g)) + " <small>" + groups[g].length + "</small></a>"; }).join("") + "</nav>" +
        order.map(function (g, i) {
          return '<h2 id="snd-' + i + '">' + esc(L(g)) + '</h2><ul class="ots-list">' + groups[g].map(function (s) {
            return '<li><p class="ots-t"><b>' + esc(s.title) + "</b>" + (s.seconds ? " <small>" + mmss(s.seconds) + "</small>" : "") + "</p>" +
              '<audio controls preload="none" src="' + esc(s.src) + '"></audio>' +
              '<p class="ots-c">By <a href="' + esc(s.page) + '" target="_blank" rel="noopener">' + esc(s.artist) + "</a>, " + (s.license_url ? '<a href="' + esc(s.license_url) + '" target="_blank" rel="noopener">' + esc(s.license) + "</a>" : esc(s.license)) + ", via Wikimedia Commons</p></li>";
          }).join("") + "</ul>";
        }).join("");
      box.addEventListener("play", function (e) { box.querySelectorAll("audio").forEach(function (a) { if (a !== e.target) a.pause(); }); }, true);   // one at a time
    }).catch(function () { box.innerHTML = "<p>The sounds didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 19. live departure boards (.ot-departures, and Finnish, Norwegian
  // and Swiss station pages): Finland from Fintraffic Digitraffic (CC BY 4.0), Norway from Entur (NLOD), Switzerland from
  // transport.opendata.ch (Swiss open transport data). Read by the browser, refreshed every minute.
  (function () {
    var FI = null;
    function J(u, o) { return fetch(u, o).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    var TZ = { FI: "Europe/Helsinki", NO: "Europe/Oslo", CH: "Europe/Zurich" };          // boards show the station's own time
    function hm(t, tz) { var d = new Date(t); if (isNaN(d)) return ""; try { return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }); } catch (e) { return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); } }
    function mins(a, b) { var x = Math.round((new Date(a) - new Date(b)) / 60000); return isNaN(x) ? 0 : x; }
    var STATUS = { en: ["On time", "min late", "Cancelled"], de: ["Pünktlich", "Min. später", "Fällt aus"], ja: ["定刻", "分遅れ", "運休"] }[LANG] || ["On time", "min late", "Cancelled"];
    var HEAD = { en: ["Time", "Train", "To", "Platform", ""], de: ["Zeit", "Zug", "Nach", "Gleis", ""], ja: ["時刻", "列車", "行先", "番線", ""] }[LANG] || ["Time", "Train", "To", "Platform", ""];
    function fiStations() { return FI || (FI = J("https://rata.digitraffic.fi/api/v1/metadata/stations", { headers: { "Digitraffic-User": "OnlyTrains/1.0" } })); }
    var clean = function (s) { return String(s || "").toLowerCase().replace(/\s+(asema|station|railway station|rautatieasema|järnvägsstation|stasjon|bahnhof)$/i, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); };
    var load = {
      CH: function (name, ll) {
        var byLL = ll ? J("https://transport.opendata.ch/v1/locations?type=station&x=" + ll[0] + "&y=" + ll[1]).then(function (l) { var s = (l.stations || [])[0]; return s && s.id ? "id=" + s.id : null; }).catch(function () { return null; }) : Promise.resolve(null);
        return byLL.then(function (q) { return J("https://transport.opendata.ch/v1/stationboard?limit=15&" + (q || "station=" + encodeURIComponent(name))); }).then(function (d) {
          return { station: (d.station || {}).name || name, rows: (d.stationboard || []).map(function (x) {
            var s = x.stop || {}; return { t: s.departure, train: (x.category || "") + " " + (x.number || ""), to: x.to, pl: s.platform || "", late: s.delay || 0, off: !!x.cancelled };
          }) };
        });
      },
      NO: function (name, ll) {
        var H = { "Content-Type": "application/json", "ET-Client-Name": "tenshisystems-onlytrains" };
        return J(ll ? "https://api.entur.io/geocoder/v1/reverse?layers=venue&size=1&boundary.circle.radius=1&point.lat=" + ll[0] + "&point.lon=" + ll[1]
          : "https://api.entur.io/geocoder/v1/autocomplete?layers=venue&size=1&text=" + encodeURIComponent(name), { headers: H }).then(function (g) {
          var f = (g.features || [])[0]; if (!f) throw new Error("no station");
          var q = '{ stopPlace(id: "' + f.properties.id + '") { name estimatedCalls(numberOfDepartures: 15, whiteListedModes: [rail]) { aimedDepartureTime expectedDepartureTime cancellation destinationDisplay { frontText } quay { publicCode } serviceJourney { line { publicCode } } } } }';
          return J("https://api.entur.io/journey-planner/v3/graphql", { method: "POST", headers: H, body: JSON.stringify({ query: q }) }).then(function (d) {
            var sp = ((d || {}).data || {}).stopPlace || {};
            return { station: sp.name || f.properties.label, rows: (sp.estimatedCalls || []).map(function (c) {
              return { t: c.aimedDepartureTime, train: ((c.serviceJourney || {}).line || {}).publicCode || "", to: (c.destinationDisplay || {}).frontText, pl: (c.quay || {}).publicCode || "", late: mins(c.expectedDepartureTime, c.aimedDepartureTime), off: !!c.cancellation };
            }) };
          });
        });
      },
      FI: function (name, ll) {
        return fiStations().then(function (S) {
          var near = null;
          if (ll) S.forEach(function (s) { if (!s.passengerTraffic) return; var d = Math.hypot((s.latitude - ll[0]) * 111, (s.longitude - ll[1]) * 111 * Math.cos(ll[0] * Math.PI / 180)); if (d < 2 && (!near || d < near[0])) near = [d, s]; });
          var want = clean(name), st = (near && near[1]) || S.filter(function (s) { return s.passengerTraffic && clean(s.stationName) === want; })[0] || S.filter(function (s) { return s.passengerTraffic && clean(s.stationName).indexOf(want) === 0; })[0];
          if (!st) throw new Error("no station");
          var nameOf = {}; S.forEach(function (s) { nameOf[s.stationShortCode] = s.stationName.replace(/ asema$/, ""); });
          return J("https://rata.digitraffic.fi/api/v1/live-trains/station/" + st.stationShortCode + "?arrived_trains=0&arriving_trains=0&departed_trains=0&departing_trains=15&include_nonstopping=false", { headers: { "Digitraffic-User": "OnlyTrains/1.0" } }).then(function (T) {
            var rows = T.map(function (tr) {
              var r = tr.timeTableRows.filter(function (x) { return x.stationShortCode === st.stationShortCode && x.type === "DEPARTURE"; })[0]; if (!r) return null;
              var last = tr.timeTableRows[tr.timeTableRows.length - 1];
              return { t: r.scheduledTime, train: tr.commuterLineID || (tr.trainType + " " + tr.trainNumber), to: nameOf[last.stationShortCode] || last.stationShortCode, pl: r.commercialTrack || "", late: r.differenceInMinutes || (r.liveEstimateTime ? mins(r.liveEstimateTime, r.scheduledTime) : 0), off: !!(tr.cancelled || r.cancelled) };
            }).filter(Boolean).sort(function (a, b) { return new Date(a.t) - new Date(b.t); });
            return { station: st.stationName.replace(/ asema$/, ""), rows: rows };
          });
        });
      },
    };
    function draw(el, cc, name, ll) {
      el.innerHTML = '<p class="otd-wait">…</p>';
      var go = function () {
        load[cc](name, ll).then(function (b) {
          el.innerHTML = '<div class="otd-board"><p class="otd-st"><b>' + esc(b.station) + '</b><span class="otd-now">' + hm(new Date(), TZ[cc]) + " local</span></p>" +
            (b.rows.length ? '<table><thead><tr>' + HEAD.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" + b.rows.map(function (r) {
              var st = r.off ? '<span class="otd-off">' + STATUS[2] + "</span>" : r.late > 0 ? '<span class="otd-late">+' + r.late + " " + STATUS[1] + "</span>" : '<span class="otd-ok">' + STATUS[0] + "</span>";
              return "<tr" + (r.off ? ' class="off"' : "") + "><td>" + hm(r.t, TZ[cc]) + "</td><td><b>" + esc(r.train) + "</b></td><td>" + esc(r.to || "") + "</td><td>" + esc(r.pl) + "</td><td>" + st + "</td></tr>";
            }).join("") + "</tbody></table>" : '<p class="otd-wait">—</p>') +
            '<p class="otd-src">' + ({ FI: "Fintraffic Digitraffic (CC BY 4.0)", NO: "Entur (NLOD)", CH: "opentransportdata.swiss via transport.opendata.ch" })[cc] + "</p></div>";
        }).catch(function () { el.innerHTML = '<p class="otd-wait">No live departures found for ' + esc(name) + ".</p>"; });
      };
      go(); clearInterval(el._t); el._t = setInterval(function () { if (!document.hidden) go(); }, 60000);
    }
    // on Finnish, Norwegian and Swiss station pages
    var e = $(".tw-entry"), file = location.pathname.split("/").pop();
    if (e && /^world-station-/.test(file)) {
      var m = /[?&#]c=([A-Z]{2})|&amp;c=([A-Z]{2})/.exec([].map.call(e.querySelectorAll("a[href*='c=']"), function (a) { return a.getAttribute("href"); }).join(" "));
      var cc = m && (m[1] || m[2]);
      if (cc && load[cc]) {
        var h = $("h1", e), sec = document.createElement("section"); sec.className = "otd-onpage";
        sec.innerHTML = "<h2>" + esc({ en: "Live departures", de: "Abfahrten live", ja: "リアルタイム発車案内" }[LANG] || "Live departures") + "</h2><div></div>";
        var fig = $(".ot-world-photo", e); (fig || h).parentNode.insertBefore(sec, (fig || h).nextSibling);
        var osm = e.querySelector("a[href*='openstreetmap.org/?mlat=']"), mm = osm && /mlat=([-\d.]+)&(?:amp;)?mlon=([-\d.]+)/.exec(osm.getAttribute("href"));
        draw($("div", sec), cc, h ? h.textContent.trim() : "", mm ? [+mm[1], +mm[2]] : null);
      }
    }
    // the Departures page
    var box = $(".ot-departures"); if (!box) return;
    var PICKS = { FI: ["Helsinki", "Tampere", "Turku", "Oulu", "Rovaniemi"], NO: ["Oslo S", "Bergen stasjon", "Trondheim S", "Stavanger stasjon", "Flåm stasjon"], CH: ["Zürich HB", "Bern", "Genève", "Basel SBB", "Luzern", "Zermatt"] };
    var NAMES = { FI: "Finland", NO: "Norway", CH: "Switzerland" };
    box.innerHTML = '<form class="otd-form"><label>Country<select>' + Object.keys(PICKS).map(function (k) { return '<option value="' + k + '">' + NAMES[k] + "</option>"; }).join("") + '</select></label>' +
      '<label>Station<input type="search" placeholder="e.g. Helsinki" autocomplete="off"></label><button class="btn" type="submit">Show departures</button></form><p class="otd-picks"></p><div class="otd-out"></div>';
    var sel = $("select", box), inp = $("input", box), out = $(".otd-out", box), picks = $(".otd-picks", box);
    function showPicks() { picks.innerHTML = PICKS[sel.value].map(function (s) { return '<button type="button" data-s="' + esc(s) + '">' + esc(s) + "</button>"; }).join(""); }
    function run(s) { if (!s) return; inp.value = s; history.replaceState(null, "", "#" + sel.value + "=" + encodeURIComponent(s)); draw(out, sel.value, s); }
    sel.addEventListener("change", function () { showPicks(); run(PICKS[sel.value][0]); });
    picks.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) run(b.getAttribute("data-s")); });
    $("form", box).addEventListener("submit", function (ev) { ev.preventDefault(); run(inp.value.trim()); });
    var h0 = /^#(FI|NO|CH)=(.+)$/.exec(location.hash);
    if (h0) { sel.value = h0[1]; showPicks(); run(decodeURIComponent(h0[2])); } else { showPicks(); run(PICKS[sel.value][0]); }
  })();

  // ---------------------------------------------------------------- shared: a Leaflet map (vendor/leaflet.js in the template; OpenStreetMap tiles)
  var WROOT = window.OT_WORLD || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/world/";
  function siteRoot() { var sj = [].filter.call(document.scripts, function (s) { return /site\.js(\?|$)/.test(s.src); })[0]; return sj ? sj.src.replace(/site\.js(\?.*)?$/, "") : ""; }
  var leafletReady = null;
  function leaflet() {
    if (leafletReady) return leafletReady;
    return (leafletReady = new Promise(function (ok, no) {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = siteRoot() + "vendor/leaflet.css"; document.head.appendChild(css);
      var s = document.createElement("script"); s.src = siteRoot() + "vendor/leaflet.js"; s.onload = function () { ok(window.L); }; s.onerror = no; document.head.appendChild(s);
    }));
  }
  function baseMap(el, opts) {
    var map = window.L.map(el, Object.assign({ worldCopyJump: true, preferCanvas: true, scrollWheelZoom: false }, opts || {}));
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    map.on("focus", function () { map.scrollWheelZoom.enable(); }); map.on("blur", function () { map.scrollWheelZoom.disable(); });
    return map;
  }
  function cpic(p, w) { return p ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(p.split("/").slice(2).join("/")) + "?width=" + w : ""; }
  function flagOf(cc) { return /^[A-Z]{2}$/.test(cc || "") && cc !== "ZZ" ? String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1)) : ""; }

  // ---------------------------------------------------------------- 20. Quiz (.ot-quiz): guess the train, guess the country, the daily five
  (function () {
    var box = $(".ot-quiz"); if (!box) return;
    box.innerHTML = '<p class="otq-wait">Loading the trains…</p>';
    J2(WROOT + "countries.json").then(function (C) {
      var pool = [];
      Object.keys(C).forEach(function (cc) { ["stock", "locos", "services"].forEach(function (s) { (C[cc].top[s] || []).forEach(function (r) { if (r[3]) pool.push({ q: r[0], n: r[1], y: r[2], p: r[3], page: r[4], cc: cc, cn: C[cc].name }); }); }); });
      var seen = {}; pool = pool.filter(function (x) { if (seen[x.q]) return false; seen[x.q] = 1; return true; });
      var countries = Object.keys(C).filter(function (c) { return C[c].top.stock || C[c].top.locos; });
      function rnd(seed) { var s = seed || Math.floor(Math.random() * 1e9); return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
      function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
      function question(kind, r) {
        var x = pool[Math.floor(r() * pool.length)];
        if (kind === "country") {
          var opts = shuffle([x.cc].concat(shuffle(countries.filter(function (c) { return c !== x.cc; }), r).slice(0, 3)), r);
          return { x: x, ask: "Which country is this train from?", opts: opts.map(function (c) { return { v: c, t: flagOf(c) + " " + C[c].name }; }), ok: x.cc };
        }
        var same = pool.filter(function (o) { return o.cc === x.cc && o.q !== x.q; });
        var others = shuffle(same.length >= 3 ? same : pool.filter(function (o) { return o.q !== x.q; }), r).slice(0, 3);
        return { x: x, ask: "Which train is this?", opts: shuffle([x].concat(others), r).map(function (o) { return { v: o.q, t: o.n }; }), ok: x.q };
      }
      var state = null;
      var day = new Date(), seed = +(day.getFullYear() + ("0" + (day.getMonth() + 1)).slice(-2) + ("0" + day.getDate()).slice(-2));
      function start(mode) {
        var r = mode === "daily" ? rnd(seed) : rnd();
        var qs = []; for (var i = 0; i < (mode === "daily" ? 5 : 10); i++) qs.push(question(mode === "country" ? "country" : mode === "train" ? "train" : (i % 2 ? "country" : "train"), r));
        state = { mode: mode, qs: qs, i: 0, score: 0, marks: [] }; ask();
      }
      function ask() {
        var q = state.qs[state.i];
        box.innerHTML = '<div class="otq-card"><p class="otq-n">' + (state.i + 1) + " / " + state.qs.length + ' · score ' + state.score + '</p><img alt="A train to identify" src="' + esc(cpic(q.x.p, 960)) + '"><h3>' + esc(q.ask) + '</h3><div class="otq-opts">' +
          q.opts.map(function (o) { return '<button type="button" data-v="' + esc(o.v) + '">' + esc(o.t) + "</button>"; }).join("") + '</div><p class="otq-after" aria-live="polite"></p></div>';
      }
      box.addEventListener("click", function (ev) {
        var b = ev.target.closest(".otq-opts button"), m = ev.target.closest("[data-mode]"), nx = ev.target.closest(".otq-next");
        if (m) { start(m.getAttribute("data-mode")); return; }
        if (nx) { state.i++; if (state.i < state.qs.length) ask(); else finish(); return; }
        if (!b || !state || box.querySelector(".otq-opts button[disabled]")) return;
        var q = state.qs[state.i], right = b.getAttribute("data-v") === String(q.ok);
        if (right) state.score++; state.marks.push(right ? "🟩" : "🟥");
        box.querySelectorAll(".otq-opts button").forEach(function (x) { x.disabled = true; if (x.getAttribute("data-v") === String(q.ok)) x.classList.add("right"); else if (x === b) x.classList.add("wrong"); });
        $(".otq-after", box).innerHTML = (right ? "<b>Right!</b> " : "<b>Not quite.</b> ") + "It’s " + (q.x.page ? '<a href="' + esc(q.x.page) + '">' + esc(q.x.n) + "</a>" : esc(q.x.n)) + " (" + flagOf(q.x.cc) + " " + esc(q.x.cn) + (q.x.y ? ", " + q.x.y : "") + ').<br><button type="button" class="btn otq-next">' + (state.i + 1 < state.qs.length ? "Next" : "See my score") + "</button>";
      });
      function finish() {
        var txt = "Only Trains " + (state.mode === "daily" ? "daily quiz " + day.toISOString().slice(0, 10) : "quiz") + ": " + state.score + "/" + state.qs.length + " " + state.marks.join("");
        box.innerHTML = '<div class="otq-card otq-end"><h3>' + state.score + " out of " + state.qs.length + '</h3><p class="otq-marks">' + state.marks.join("") + "</p>" +
          '<p><button type="button" class="btn otq-share">Copy my result</button></p>' + menu() + "</div>";
        $(".otq-share", box).addEventListener("click", function () { (navigator.clipboard ? navigator.clipboard.writeText(txt + " " + location.href.split("#")[0]) : Promise.reject()).then(function () { $(".otq-share", box).textContent = "Copied!"; }).catch(function () { prompt("Copy this:", txt); }); });
      }
      function menu() {
        return '<div class="otq-menu"><button type="button" class="btn" data-mode="daily">Today’s five</button><button type="button" class="btn" data-mode="train">Guess the train (10)</button><button type="button" class="btn" data-mode="country">Which country? (10)</button></div>';
      }
      box.innerHTML = '<div class="otq-card otq-start"><p>' + pool.length.toLocaleString("en-US") + " trains with photos from " + countries.length + " countries. The daily five is the same for everyone today.</p>" + menu() + "</div>";
    }).catch(function (e) { if (window.console) console.error("Only Trains:", e); box.innerHTML = "<p>The quiz didn’t load. Please refresh the page.</p>"; });
    function J2(u) { return fetch(u).then(function (r) { return r.json(); }); }
  })();

  // ---------------------------------------------------------------- 21. Timeline (.ot-timeline): railway history decade by decade
  (function () {
    var box = $(".ot-timeline"); if (!box) return;
    fetch(WROOT + "timeline.json").then(function (r) { return r.json(); }).then(function (T) {
      T = T.filter(function (t) { return t[5]; });
      var by = {}; T.forEach(function (t) { var d = Math.floor(t[0] / 10) * 10; (by[d] = by[d] || []).push(t); });
      var decs = Object.keys(by).sort();
      box.innerHTML = '<nav class="ott2-nav" aria-label="Decades">' + decs.map(function (d) { return '<a href="#d' + d + '">' + d + "s</a>"; }).join("") + '</nav><ol class="ott2">' + decs.map(function (d) {
        return '<li class="ott2-dec" id="d' + d + '"><h2>' + d + "s</h2><ul>" + by[d].map(function (t) {
          var href = t[6] || "world-trains.html#set=" + t[3] + "&q=" + encodeURIComponent(t[1]);
          return '<li><a href="' + esc(href) + '">' + (t[5] ? '<img loading="lazy" alt="" src="' + esc(cpic(t[5], 330)) + '">' : '<span class="ott2-dot"></span>') + '<span class="ott2-y">' + t[0] + "</span><span><b>" + esc(t[1]) + "</b> " + esc(t[2]) + "</span></a></li>";
        }).join("") + "</ul></li>";
      }).join("") + "</ol>";
    }).catch(function (e) { if (window.console) console.error("Only Trains:", e); box.innerHTML = "<p>The timeline didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 22. Great rail journeys (.ot-journeys)
  (function () {
    var box = $(".ot-journeys"); if (!box) return;
    box.innerHTML = '<div class="otj-map" role="region" aria-label="Map of the journeys"></div><div class="otj-list"></div>';
    Promise.all([fetch(WROOT + "journeys.json").then(function (r) { return r.json(); }), leaflet()]).then(function (res) {
      var J = res[0].filter(function (j) { return j.img; }), map = baseMap($(".otj-map", box)).setView([25, 10], 2), layers = {};
      J.forEach(function (j, i) {
        var col = j.scenic ? "#F47F00" : "#1C2B3A", g = window.L.featureGroup();
        if (j.line) j.line.forEach(function (part) { window.L.polyline(part.map(function (c) { return [c[1], c[0]]; }), { color: col, weight: 4, opacity: .9 }).addTo(g); });
        else if (j.a && j.b) window.L.polyline([j.a, j.b], { color: col, weight: 3, opacity: .85, dashArray: "6 6" }).addTo(g);
        [j.a, j.b].forEach(function (p) { if (p) window.L.circleMarker(p, { radius: 5, color: "#fff", weight: 2, fillColor: col, fillOpacity: 1 }).addTo(g); });
        g.bindPopup("<b>" + esc(j.name) + "</b>" + (j.from && j.to ? "<br>" + esc(j.from) + " → " + esc(j.to) : "") + '<br><a href="#j' + i + '">Read more</a>');
        g.addTo(map); layers[i] = g;
      });
      var card = function (j, i) {
        var dir = j.from && j.to ? esc(j.from) + " → " + esc(j.to) : "";
        return '<article class="otj-card' + (j.scenic ? " scenic" : "") + '" id="j' + i + '">' + (j.img ? '<img loading="lazy" alt="" src="' + esc(cpic(j.img.p, 500)) + '">' : "") +
          '<div><h3>' + esc(j.name) + "</h3>" + (dir ? '<p class="otj-dir">' + dir + "</p>" : "") + (j.why ? '<p class="otj-why">' + esc(j.why) + "</p>" : "") +
          (j.lead ? "<p>" + esc(j.lead) + "</p>" : "") + '<p class="otj-links"><button type="button" class="otj-show" data-i="' + i + '">Show on the map</button>' +
          (j.book ? ' <a class="btn" href="' + esc(j.book) + '" target="_blank" rel="noopener nofollow">Tickets' + (j.operator ? " (" + esc(j.operator) + ")" : "") + "</a>" : "") +
          (j.page ? ' <a href="' + esc(j.page) + '">Full page</a>' : "") + (j.w ? ' <a href="' + esc(j.w) + '" target="_blank" rel="noopener">Wikipedia</a>' : "") + "</p>" +
          (j.img && (j.img.a || j.img.l) ? '<p class="otj-credit">Photo: ' + esc(j.img.a || "Wikimedia Commons") + (j.img.l ? ", " + esc(j.img.l) : "") + "</p>" : "") + "</div></article>";
      };
      var sc = J.filter(function (j) { return j.scenic; }).length;
      $(".otj-list", box).innerHTML = "<h2>Scenic journeys</h2>" + J.map(function (j, i) { return j.scenic ? card(j, i) : ""; }).join("") +
        (J.length > sc ? "<h2>More named trains</h2>" + J.map(function (j, i) { return j.scenic ? "" : card(j, i); }).join("") : "") +
        '<p class="otj-note">Orange: scenic journeys; solid lines follow the route where Wikidata has it, dashed lines just join the two ends. Only Trains sells no tickets: the Tickets button goes to the operator’s own website.</p>';
      box.addEventListener("click", function (ev) {
        var b = ev.target.closest(".otj-show"); if (!b) return;
        var g = layers[b.getAttribute("data-i")]; if (!g) return;
        $(".otj-map", box).scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
        map.fitBounds(g.getBounds().pad(.3), { maxZoom: 9 }); g.openPopup();
      });
    }).catch(function (e) { if (window.console) console.error("Only Trains:", e); box.innerHTML = "<p>The journeys didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 23. Where is it now? (.ot-wherenow): preserved locomotives on a map
  (function () {
    var box = $(".ot-wherenow"); if (!box) return;
    box.innerHTML = '<form class="otw2-find" role="search"><input type="search" placeholder="Find a locomotive or a museum, e.g. Flying Scotsman, Big Boy" aria-label="Find a locomotive or a museum"></form><div class="otj-map otw2-map" role="region" aria-label="Map of preserved locomotives"></div><p class="otw2-count" aria-live="polite"></p><ul class="otw2-list"></ul>';
    Promise.all([fetch(WROOT + "where-now.json").then(function (r) { return r.json(); }), leaflet()]).then(function (res) {
      var W = res[0].filter(function (w) { return w[7]; }), map = baseMap($(".otw2-map", box)).setView([35, 0], 2), marks = [];
      W.forEach(function (w) {
        var m = window.L.circleMarker([w[3], w[4]], { radius: 5, color: "#fff", weight: 1.5, fillColor: "#F47F00", fillOpacity: .95 });
        m.bindPopup((w[7] ? '<img alt="" src="' + esc(cpic(w[7], 330)) + '" style="width:220px;display:block;margin-bottom:6px">' : "") + "<b>" + esc(w[1]) + "</b><br>" + flagOf(w[2]) + " " + esc(w[5] || "") +
          (w[6] ? "<br>Built " + w[6] : "") + "<br>" + (w[8] ? '<a href="' + esc(w[8]) + '">Full page</a> · ' : "") + '<a href="world-trains.html#set=locos&q=' + encodeURIComponent(w[1]) + '">In the database</a>');
        m.addTo(map); marks.push([w, m]);
      });
      var inp = $("input", box), cnt = $(".otw2-count", box), list = $(".otw2-list", box);
      function run() {
        var q = inp.value.trim().toLowerCase();
        var hits = q.length < 2 ? [] : marks.filter(function (x) { return (x[0][1] + " " + x[0][5]).toLowerCase().indexOf(q) >= 0; }).slice(0, 30);
        cnt.textContent = q.length < 2 ? W.length.toLocaleString("en-US") + " preserved locomotives and trains with a known home. Search, or click a dot." : hits.length ? hits.length + (hits.length === 30 ? "+" : "") + " found." : "None found.";
        list.innerHTML = hits.map(function (x, i) { return '<li><button type="button" data-i="' + marks.indexOf(x) + '"><b>' + esc(x[0][1]) + "</b> " + flagOf(x[0][2]) + " " + esc(x[0][5] || "") + "</button></li>"; }).join("");
      }
      list.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (!b) return; var x = marks[+b.getAttribute("data-i")]; map.setView(x[1].getLatLng(), 11); x[1].openPopup(); });
      inp.addEventListener("input", run); $("form", box).addEventListener("submit", function (ev) { ev.preventDefault(); var b = list.querySelector("button"); if (b) b.click(); });
      run();
    }).catch(function (e) { if (window.console) console.error("Only Trains:", e); box.innerHTML = "<p>The map didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 24. Embed builder (.ot-embed): a live map or a railcam for other websites
  (function () {
    var box = $(".ot-embed"); if (!box) return;
    var site = location.origin + "/";
    var AREAS = [["The whole map", ""], ["Northeast US (Boston to Washington)", "40.6,-74.3,6"], ["California", "36.5,-119.5,5.5"], ["Chicago", "41.88,-87.63,8"],
      ["Philadelphia", "39.95,-75.17,9"], ["Finland", "63.5,25.5,4.6"], ["Southern Norway", "60.5,9.5,5.5"], ["Oslo", "59.91,10.75,9"], ["Helsinki", "60.2,24.94,9"]];
    box.innerHTML = '<div class="ote-form"><label>What to embed<select class="ote-kind"><option value="map">Live train map</option><option value="cam">A railcam</option></select></label>' +
      '<label class="ote-area">Area<select>' + AREAS.map(function (a, i) { return '<option value="' + i + '">' + esc(a[0]) + "</option>"; }).join("") + '</select></label>' +
      '<label class="ote-cam" hidden>Camera<select><option>Loading…</option></select></label>' +
      '<label>Height<select class="ote-h"><option>360</option><option selected>480</option><option>600</option></select></label></div>' +
      '<label class="ote-code-l">Copy this code into your page<textarea class="ote-code" rows="4" readonly></textarea></label><p><button type="button" class="btn ote-copy">Copy code</button></p>' +
      '<div class="ote-prev"></div><p class="ote-note">Free to use on any website, with the Only Trains credit link left in. The map shows passenger trains from the railways’ public feeds; railcams play in YouTube’s player and belong to their owners.</p>';
    var cams = [];
    fetch("https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/railcams.json").then(function (r) { return r.json(); }).then(function (d) {
      cams = d.cams || []; $(".ote-cam select", box).innerHTML = cams.map(function (c) { return '<option value="' + esc(c.v) + '">' + esc(c.country + ": " + c.t.slice(0, 70)) + "</option>"; }).join(""); update();
    }).catch(function () {});
    function update() {
      var kind = $(".ote-kind", box).value, h = $(".ote-h", box).value;
      $(".ote-area", box).hidden = kind !== "map"; $(".ote-cam", box).hidden = kind !== "cam";
      var src = kind === "map" ? site + "embed/train_map.html" + (AREAS[$(".ote-area select", box).value][1] ? "?at=" + AREAS[$(".ote-area select", box).value][1] : "")
        : site + "embed/railcam.html?v=" + encodeURIComponent($(".ote-cam select", box).value || "");
      var code = '<iframe src="' + src + '" width="100%" height="' + h + '" style="border:0;max-width:100%" loading="lazy" allow="autoplay; fullscreen" allowfullscreen title="' + (kind === "map" ? "Live train map" : "Live railcam") + ' from Only Trains"></iframe>';
      $(".ote-code", box).value = code; $(".ote-prev", box).innerHTML = code;
    }
    box.addEventListener("change", update);
    $(".ote-copy", box).addEventListener("click", function () { var t = $(".ote-code", box); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { $(".ote-copy", box).textContent = "Copied!"; }).catch(function () { document.execCommand && document.execCommand("copy"); }); });
    update();
  })();

  // ---------------------------------------------------------------- 25. Rail news (.ot-news, and each country page): headlines from data/news.json
  (function () {
    var box = $(".ot-news"), file = location.pathname.split("/").pop();
    var onCountry = /^railways-of-/.test(file) && !box;
    if (!box && !onCountry) return;
    var NROOT = (window.OT_WORLD_ROOT || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/");
    fetch(NROOT + "news.json").then(function (r) { return r.json(); }).then(function (d) {
      var items = d.items || [];
      var day = function (s) { return new Date(s * 1000).toLocaleDateString(LANG === "en" ? "en-US" : LANG, { month: "short", day: "numeric" }); };
      var li = function (x) { return '<li><a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a> <small>' + esc(x.source) + (x.official ? " · official" : "") + " · " + day(x.at) + " " + x.cc.map(flagOf).join("") + "</small></li>"; };
      if (onCountry) {
        var m = /[?&#]c=([A-Z]{2})/.exec([].map.call(document.querySelectorAll("main a[href*='c=']"), function (a) { return a.getAttribute("href"); }).join(" "));
        var cc = m && m[1], mine = items.filter(function (x) { return x.cc.indexOf(cc) >= 0; }).slice(0, 8);
        if (!cc || !mine.length) return;
        var sec = document.createElement("section"); sec.className = "band ot-news-here";
        sec.innerHTML = '<div class="wrap"><h2>Latest rail news</h2><ul class="otn-list">' + mine.map(li).join("") + '</ul><p><a href="rail-news.html#' + cc + '">More rail news</a></p></div>';
        var main = $("main"); main.insertBefore(sec, main.children[2] || null); return;
      }
      var ccs = {}; items.forEach(function (x) { x.cc.forEach(function (c) { ccs[c] = (ccs[c] || 0) + 1; }); });
      var opts = Object.keys(ccs).sort(function (a, b) { return ccs[b] - ccs[a]; });
      box.innerHTML = '<p class="otn-bar"><label>Country <select><option value="">Everywhere</option>' + opts.map(function (c) { return '<option value="' + c + '">' + flagOf(c) + " " + c + " (" + ccs[c] + ")</option>"; }).join("") +
        '</select></label> <label><input type="checkbox" class="otn-off"> Official sources only</label></p><ul class="otn-list"></ul><p class="otn-note">Headlines from railways’, agencies’ and the trade press’s own news feeds, updated daily (' + esc(d.checked || "") + "). Each links to its source.</p>";
      var sel = $("select", box), off = $(".otn-off", box);
      function draw() { var c = sel.value, o = off.checked; $(".otn-list", box).innerHTML = items.filter(function (x) { return (!c || x.cc.indexOf(c) >= 0) && (!o || x.official); }).slice(0, 120).map(li).join("") || "<li>No headlines.</li>"; history.replaceState(null, "", c ? "#" + c : location.pathname); }
      sel.addEventListener("change", draw); off.addEventListener("change", draw);
      var h = location.hash.slice(1); if (/^[A-Z]{2}$/.test(h)) sel.value = h;
      draw();
    }).catch(function () { if (box) box.innerHTML = "<p>The news didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 26. This week on Only Trains (.ot-week)
  (function () {
    var box = $(".ot-week"); if (!box) return;
    var NROOT = (window.OT_WORLD_ROOT || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/");
    var now = new Date(), months = {}, days = [];
    for (var i = 0; i < 7; i++) { var d = new Date(now.getTime() + i * 864e5); var mm = ("0" + (d.getMonth() + 1)).slice(-2); months[mm] = 1; days.push([mm, ("0" + d.getDate()).slice(-2), d]); }
    var week = Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 6048e5);
    Promise.all([Promise.all(Object.keys(months).map(function (m) { return fetch(WROOT + "onthisday/" + m + ".json").then(function (r) { return r.json(); }).then(function (j) { return [m, j]; }); })),
      fetch(WROOT + "countries.json").then(function (r) { return r.json(); }), fetch(NROOT + "news.json").then(function (r) { return r.json(); }), fetch(NROOT + "railcams.json").then(function (r) { return r.json(); })]).then(function (R) {
      var OTD = {}; R[0].forEach(function (p) { OTD[p[0]] = p[1]; });
      var C = R[1], news = (R[2].items || []).slice(0, 8), cams = R[3].cams || [];
      var pool = []; Object.keys(C).forEach(function (cc) { (C[cc].top.locos || []).forEach(function (r) { if (r[3] && r[4]) pool.push([r, cc]); }); });
      var feat = pool.length ? pool[(week * 7919) % pool.length] : null;
      var ann = days.map(function (x) { var l = ((OTD[x[0]] || {})[x[1]] || []).filter(function (e) { return e[5]; }); return [x[2], l[0]]; }).filter(function (x) { return x[1]; });
      var cam = cams[week % Math.max(1, cams.length)];
      box.innerHTML = '<div class="otk-grid">' +
        (feat ? '<article class="otk-card"><h2>Locomotive of the week</h2><a href="' + esc(feat[0][4]) + '"><img alt="" src="' + esc(cpic(feat[0][3], 640)) + '"><b>' + esc(feat[0][1]) + "</b></a><p>" + flagOf(feat[1]) + " " + esc(C[feat[1]].name) + (feat[0][2] ? " · " + feat[0][2] : "") + "</p></article>" : "") +
        (cam ? '<article class="otk-card"><h2>Railcam of the week</h2><a href="railcams.html#v=' + esc(cam.v) + '"><img alt="" src="https://i.ytimg.com/vi/' + esc(cam.v) + '/mqdefault.jpg"><b>' + esc(cam.t) + "</b></a><p>" + flagOf(cam.cc) + " " + esc(cam.country) + " · " + cams.length + " cameras live</p></article>" : "") +
        "</div><h2>Anniversaries this week</h2><ul class=\"otk-ann\">" + ann.map(function (x) { var e = x[1]; return "<li><b>" + x[0].toLocaleDateString(LANG === "en" ? "en-US" : LANG, { weekday: "short", month: "short", day: "numeric" }) + "</b>: " + esc(e[2]) + " " + esc(e[4]) + " (" + e[3] + ")</li>"; }).join("") + "</ul>" +
        '<h2>Rail news</h2><ul class="otn-list">' + news.map(function (x) { return '<li><a href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.t) + "</a> <small>" + esc(x.source) + "</small></li>"; }).join("") + '</ul><p><a href="rail-news.html">All the news</a></p>';
    }).catch(function (e) { if (window.console) console.error("Only Trains:", e); box.innerHTML = "<p>This week’s page didn’t load. Please refresh the page.</p>"; });
  })();

  // ---------------------------------------------------------------- 28. the logo parade above the footer (logos.json, written by tools/cms_content.js)
  // Railway company logos drifting in two rows; each links to its railway. Paused on hover and focus; still for reduced motion.
  (function () {
    if (window.self !== window.top) return;
    var foot = $("footer"); if (!foot || $(".ot-logos")) return;
    whenNear(foot, function () { fetch(siteRoot() + "logos.json").then(function (r) { return r.json(); }).then(function (Lg) {
      if (!Lg || Lg.length < 8) return;
      var seenSrc = {}; Lg = Lg.filter(function (x) { var k = (x.src || "").replace(/\?.*$/, "").toLowerCase(); if (seenSrc[k]) return false; seenSrc[k] = 1; return true; });   // the same emblem once
      // one row; a logo whose picture doesn't load is taken out (both copies, so the loop stays seamless)
      var tile = function (x, i, copy) {
        return '<a class="otl-tile" data-i="' + i + '" href="' + esc(x.href) + '" title="' + esc(x.t) + '"' + (copy ? ' aria-hidden="true" tabindex="-1"' : "") + '><img loading="eager" alt="' + esc(x.t) + '" src="' + esc(x.src) + '"></a>';
      };
      var sec = document.createElement("section"); sec.className = "ot-logos"; sec.setAttribute("aria-label", "Railway companies in Only Trains");
      sec.innerHTML =
        '<div class="otl-row"><div class="otl-track">' + Lg.map(function (x, i) { return tile(x, i, false); }).join("") + Lg.map(function (x, i) { return tile(x, i, true); }).join("") + "</div></div>";
      sec.addEventListener("error", function (e) {
        if (e.target.tagName !== "IMG") return;
        var a = e.target.closest(".otl-tile"); if (!a) return;
        sec.querySelectorAll('.otl-tile[data-i="' + a.getAttribute("data-i") + '"]').forEach(function (x) { x.remove(); });
      }, true);
      foot.parentNode.insertBefore(sec, foot);
    }).catch(function () { /* no logos file */ }); });
  })();

  // ---------------------------------------------------------------- 27. full-height slideshows: a "scroll down" cue on the hero and the banner
  (function () {
    function cue(host) {
      if (!host || host.querySelector(".ot-cue")) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "ot-cue"; b.setAttribute("aria-label", "Scroll to the content");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.addEventListener("click", function () { var n = host.nextElementSibling; while (n && n.offsetHeight === 0) n = n.nextElementSibling; if (n) n.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); });
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      host.appendChild(b);
      // high up, just below the title and text (never over them, never lower than the bottom edge)
      var place = function () {
        var txt = host.querySelector(".hero-text, .otb-in"); if (!txt) return;
        var h = host.getBoundingClientRect(), t = txt.getBoundingClientRect();
        var top = t.bottom - h.top + 36, max = h.height - b.offsetHeight - 22;
        b.style.top = Math.min(top, max) + "px"; b.style.bottom = "auto";
      };
      place(); window.addEventListener("resize", place);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
      setTimeout(place, 600);
    }
    cue($(".hero"));
    var t = 0, w = setInterval(function () { var b = $(".ot-banner"); if (b) { cue(b); clearInterval(w); } else if (++t > 20) clearInterval(w); }, 250);   // the banner is added once its photo list loads
  })();

  // ---------------------------------------------------------------- 7. record pages: no repeated facts
  (function () {
    var e = $(".tw-entry"); if (!e) return;
    // the decade a railroad was founded is there for filtering; on its page the exact year already says it
    var dts = Array.prototype.slice.call(e.querySelectorAll(".tw-entry-facts dt"));
    var has = function (t) { return dts.some(function (d) { return d.textContent.trim() === t; }); };
    dts.forEach(function (d) { if (d.textContent.trim() === "Founded in" && has("Founded")) d.parentNode.remove(); });
    // a summary that only repeats the first lines of "About"
    var longs = Array.prototype.slice.call(e.querySelectorAll(".tw-cl-long"));
    var sum = longs.filter(function (b) { var h = b.querySelector("h2"); return h && h.textContent.trim() === "Summary"; })[0];
    var about = longs.filter(function (b) { var h = b.querySelector("h2"); return h && h.textContent.trim() === "About"; })[0];
    if (sum && about) {
      var norm = function (t) { return t.replace(/\s+/g, " ").trim().toLowerCase(); };
      var st = norm(sum.textContent.replace(/^\s*Summary/, "")), at = norm(about.textContent.replace(/^\s*About/, ""));
      if (st && at.indexOf(st.slice(0, 120)) === 0) sum.remove();
    }
  })();
  // ---------------------------------------------------------------- 29. the photo band: 24 photos gliding by on every page
  // A page's own three-photo strip (.ot-strip, written by tools/cms_content.js) becomes a moving band of 24: its own photos
  // first, then photos from across Only Trains (strip-photos.json), a different selection on each page. Pages without a
  // strip get one after their opening text. Paused on hover and focus; a photo that fails to load is taken out; reduced
  // motion: a still row you can scroll sideways. Not on the homepage, full-screen maps or in the editor's preview.
  (function () {
    if (window.self !== window.top || $(".live-full") || $(".ot-band")) return;
    var path = location.pathname.replace(/^.*\//, "") || "index.html";
    if (/^(live-map\.html|improve\.html|search\.html)$/.test(path)) return;
    var main = $("main"); if (!main) return;
    var strip = $(".ot-strip", main), own = [];
    if (strip) own = Array.prototype.map.call(strip.querySelectorAll("figure"), function (f) {
      var a = f.querySelector("a"), im = f.querySelector("img"), b = f.querySelector("figcaption b"), cap = f.querySelector("figcaption");
      return { src: im && im.getAttribute("src"), t: b ? b.textContent : (im ? im.alt : ""), c: cap ? cap.textContent.replace(b ? b.textContent : "", "").replace(/^Photo:\s*/, "") : "", h: a ? a.getAttribute("href") : "" };
    }).filter(function (x) { return x.src; });
    fetch(siteRoot() + "strip-photos.json").then(function (r) { return r.json(); }).then(function (P) {
      var seed = 0; for (var i = 0; i < path.length; i++) seed = (seed * 31 + path.charCodeAt(i)) >>> 0;
      var rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      var pool = P.slice(); for (var j = pool.length - 1; j > 0; j--) { var k = Math.floor(rnd() * (j + 1)), t = pool[j]; pool[j] = pool[k]; pool[k] = t; }
      var have = {}, list = own.slice();
      own.forEach(function (x) { have[x.t] = 1; });
      pool.forEach(function (x) { if (list.length < 24 && !have[x.t] && x.h !== path) { have[x.t] = 1; list.push({ src: "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(x.f) + "?width=640", t: x.t, c: x.c, h: x.h, k: x.k }); } });
      if (list.length < 6) return;
      var fig = function (x, i, copy) {
        return '<figure data-i="' + i + '"' + (copy ? ' aria-hidden="true"' : "") + '><a href="' + esc(x.h) + '"' + (copy ? ' tabindex="-1"' : "") + '><img loading="lazy" alt="' + (copy ? "" : esc(x.t)) + '" src="' + esc(x.src) + '"><figcaption><b>' + esc(x.t) + "</b>" + (x.k ? '<span class="otbd-k">' + esc(x.k) + "</span>" : "") + '<span class="otbd-c">Photo: ' + esc(x.c) + "</span></figcaption></a></figure>";
      };
      var band = document.createElement("div"); band.className = "ot-band"; band.setAttribute("role", "region"); band.setAttribute("aria-label", "Photos from Only Trains");
      band.innerHTML = '<div class="otbd-track">' + list.map(function (x, i) { return fig(x, i, false); }).join("") + (still ? "" : list.map(function (x, i) { return fig(x, i, true); }).join("")) + "</div>";
      band.style.setProperty("--otbd-dur", (list.length * 6) + "s");
      band.addEventListener("error", function (e) {
        if (e.target.tagName !== "IMG") return;
        var f = e.target.closest("figure"); if (f) band.querySelectorAll('figure[data-i="' + f.getAttribute("data-i") + '"]').forEach(function (x) { x.remove(); });
      }, true);
      if (strip) { strip.parentNode.replaceChild(band, strip); return; }
      var host = main.querySelector(":scope > section.text-block") || main.querySelector(":scope > section:not(.ot-banner):not(.hero)");
      if (!host || path === "index.html") return;     // the homepage keeps its own layout
      var sec = document.createElement("section"); sec.className = "band html-block ot-band-sec"; sec.innerHTML = '<div class="wrap"></div>';
      sec.firstChild.appendChild(band); host.parentNode.insertBefore(sec, host.nextSibling);
    }).catch(function () { /* the page keeps its own strip */ });
  })();

  // ---------------------------------------------------------------- 30. help improve this page: send a photo or information
  // A box above the footer on every page, linking to improve.html with the page filled in; improve.html's form
  // (a CMS contact form with photo uploads) gets the page and the kind of contribution from the address.
  (function () {
    if (window.self !== window.top) return;
    var path = location.pathname.replace(/^.*\//, "") || "index.html";
    var q = new URLSearchParams(location.search);
    if (path === "improve.html") {
      var title = q.get("title") || "", pg = q.get("page") || "", kind = q.get("kind") || "";
      var field = function (re) {
        var lab = Array.prototype.filter.call(document.querySelectorAll("form label"), function (l) { return re.test(l.textContent); })[0];
        if (!lab) return null;
        return lab.control || lab.querySelector("input, textarea, select") || (lab.parentNode && lab.parentNode.querySelector("input, textarea, select"));
      };
      var tries = 0, fill = function () {
        var f = field(/Page you are improving/i);
        if (!f) { if (++tries < 20) setTimeout(fill, 250); return; }
        if (pg && !f.value) f.value = (title ? title + " — " : "") + location.origin + "/" + pg.replace(/^\//, "");
        if (kind) Array.prototype.forEach.call(document.querySelectorAll('form input[type="radio"]'), function (r) {
          if ((kind === "photo" && /photo/i.test(r.value)) || (kind === "info" && /information/i.test(r.value))) r.checked = true;
        });
        if (pg && /^[\w.#&=%-]+$/.test(pg)) { var back = document.createElement("p"); back.className = "ot-imp-back"; back.innerHTML = '<a href="' + esc(pg) + '">← Back to ' + esc(title || "the page") + "</a>"; var form = f.closest("form"); if (form) form.parentNode.insertBefore(back, form); }
      };
      fill(); return;
    }
    if (/^(live-map\.html|search\.html|contact\.html|contribute\.html|submit\.html)$/.test(path) || $(".live-full") || $(".ot-improve")) return;
    var foot = $("footer"); if (!foot) return;
    var name = ($("h1") && $("h1").textContent.trim()) || document.title.split(/\s+[|·—]\s+/)[0];
    var link = function (kind) { return "improve.html?page=" + encodeURIComponent(path + location.hash) + "&amp;title=" + encodeURIComponent(name) + "&amp;kind=" + kind; };
    var box = document.createElement("section"); box.className = "ot-improve"; box.setAttribute("aria-label", "Help improve this page");
    box.innerHTML = '<div class="wrap otim-in"><div class="otim-text"><p class="otim-k">Help improve this page</p><h2>Have a photo, a correction or more to tell?</h2>' +
      "<p>Only Trains grows with the people who know these railways best. Send a photo you took, fix a fact, or add history and details about <b>" + esc(name) + "</b>. An editor reads every contribution, and photos are published with your credit.</p></div>" +
      '<div class="otim-btns"><a class="otim-btn" href="' + link("photo") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3l2-2h6l2 2h3v12H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>Send a photo</a>' +
      '<a class="otim-btn alt" href="' + link("info") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M13 7l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Add or correct information</a></div></div>';
    var logos = $(".ot-logos");
    (logos || foot).parentNode.insertBefore(box, logos || foot);
  })();

  // ---------------------------------------------------------------- 31. photos in every fold-out section
  // Each dropdown section of a long article (10. above) gets a gallery of six photos that fit its subject: photos from
  // fold-photos.json (tools/fold_photos.py) are scored by how many of their tags the section's heading and text use
  // (the heading counts most), and no photo is repeated on a page. Placed after the section's first paragraph.
  (function () {
    var folds = document.querySelectorAll(".ot-fold"); if (!folds.length) return;
    fetch(siteRoot() + "fold-photos.json").then(function (r) { return r.json(); }).then(function (P) {
      var used = {};
      var has = function (text, tag) { var i = text.indexOf(tag); while (i >= 0) { var a = text.charAt(i - 1), b = text.charAt(i + tag.length); if (!/[a-z0-9-]/.test(a) && !/[a-z0-9-]/.test(b)) return true; i = text.indexOf(tag, i + 1); } return false; };
      Array.prototype.forEach.call(folds, function (sec, si) {
        var body = sec.querySelector(".ot-fold-body"); if (!body || body.querySelector(".ot-fold-pics")) return;
        var head = " " + sec.querySelector(".ot-fold-t").textContent.toLowerCase() + " ", text = " " + body.textContent.toLowerCase().replace(/\s+/g, " ") + " ";
        var scored = [];
        P.forEach(function (x, i) {
          if (used[x.f]) return;
          var s = 0; (x.g || []).forEach(function (t) { if (has(head, t)) s += 3; else if (has(text, t)) s += 1; });
          if (s) scored.push([s + ((i * 7 + si * 13) % 10) / 100, x]);      // a little variety between equal scores
        });
        scored.sort(function (a, b) { return b[0] - a[0]; });
        var pick = scored.slice(0, 6).map(function (s) { return s[1]; });
        if (pick.length < 6) { var k = (si * 37) % P.length; for (var n = 0; n < P.length && pick.length < 6; n++) { var y = P[(k + n * 7) % P.length]; if (!used[y.f] && pick.indexOf(y) < 0) pick.push(y); } }
        pick.forEach(function (x) { used[x.f] = 1; });
        var g = document.createElement("div"); g.className = "ot-fold-pics";
        g.innerHTML = pick.map(function (x) {
          return '<figure><a href="' + esc(x.h) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(x.f) + '?width=480"></a><figcaption><b>' + esc(x.t) + "</b>Photo: " + esc(x.c) + "</figcaption></figure>";
        }).join("");
        g.addEventListener("error", function (e) { if (e.target.tagName === "IMG") { var f = e.target.closest("figure"); if (f) f.remove(); } }, true);
        var first = body.querySelector(":scope > p");
        if (first) first.parentNode.insertBefore(g, first.nextSibling); else body.insertBefore(g, body.firstChild);
      });
    }).catch(function () { /* the sections stay as text */ });
  })();

  // ---------------------------------------------------------------- 32. the blog: four featured posts in the left column
  // The blog's featured block shows one big post on the left and the rest in a column on the right, leaving the left side
  // empty below the first post. The left column now holds four featured posts: the big one, then the next three posts that
  // have a picture, each as a large card; the right column keeps the others.
  (function () {
    var feat = $(".tw-blog-feat"); if (!feat || $(".ot-blog-left", feat)) return;
    var big = $(".tw-post-big", feat), side = $(".tw-blog-side", feat); if (!big || !side) return;
    var left = document.createElement("div"); left.className = "ot-blog-left";
    feat.insertBefore(left, big); left.appendChild(big);
    var picks = Array.prototype.filter.call(side.querySelectorAll(":scope > .tw-post"), function (p) { return p.querySelector(".tw-post-pic img"); }).slice(0, 3);
    if (picks.length < 3) picks = Array.prototype.slice.call(side.querySelectorAll(":scope > .tw-post"), 0, 3);
    picks.forEach(function (p) { p.classList.add("ot-feat-post"); left.appendChild(p); });
    var h = document.createElement("p"); h.className = "ot-blog-feat-k"; h.textContent = "Featured";
    left.insertBefore(h, left.firstChild);
  })();

  // ---------------------------------------------------------------- 33. a picture for every post card
  // Blog cards whose post has no picture get one that fits their title: photos from fold-photos.json scored by how many
  // of their tags the title and excerpt use (no photo twice on a page), credited in the picture's title.
  (function () {
    var bare = Array.prototype.filter.call(document.querySelectorAll(".tw-post"), function (p) { return !p.querySelector(".tw-post-pic") && p.querySelector("h3 a"); });
    if (!bare.length) return;
    fetch(siteRoot() + "fold-photos.json").then(function (r) { return r.json(); }).then(function (P) {
      var used = {};
      Array.prototype.forEach.call(document.querySelectorAll(".tw-post-pic img"), function (im) { used[im.getAttribute("src")] = 1; });
      bare.forEach(function (post, pi) {
        var text = " " + post.textContent.toLowerCase().replace(/\s+/g, " ") + " ", best = null, bs = 0;
        P.forEach(function (x, i) {
          if (used[x.f]) return;
          var s = 0; (x.g || []).forEach(function (t) { if (t.length > 3 && text.indexOf(" " + t) >= 0) s += t.indexOf(" ") > 0 ? 2 : 1; });
          s += ((i * 7 + pi * 13) % 10) / 100;
          if (s > bs) { bs = s; best = x; }
        });
        if (!best || bs < 1) best = P[(pi * 97) % P.length];
        used[best.f] = 1;
        var href = post.querySelector("h3 a").getAttribute("href");
        var a = document.createElement("a"); a.className = "tw-post-pic"; a.href = href; a.tabIndex = -1; a.setAttribute("aria-hidden", "true");
        a.innerHTML = '<img loading="lazy" alt="" title="Photo: ' + esc(best.c) + '" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(best.f) + '?width=640">';
        post.insertBefore(a, post.firstChild);
      });
    }).catch(function () { /* cards stay as they are */ });
  })();

  // ---------------------------------------------------------------- 34. photos in a page's opening text
  // intro-photos.json (written by tools/cms_ui.js: the railroads' own train photos from the Media Center for
  // railroads.html, content/intro-photos.json for other pages) lists photos for a page's first text block; they are placed
  // beside its paragraphs, alternating sides, one after every other paragraph, so the text in the CMS stays plain and
  // editable. Each photo links to its record and credits its photographer.
  (function () {
    var path = (location.pathname.replace(/^.*\//, "") || "index.html").replace(/\.html$/, "");
    var prose = $("main .text-block .prose"); if (!prose || prose.querySelector(".ot-fig")) return;
    fetch(siteRoot() + "intro-photos.json").then(function (r) { return r.json(); }).then(function (I) {
      var list = I[path]; if (!list || !list.length) return;
      var ps = prose.querySelectorAll(":scope > p"); if (!ps.length) return;
      var slots = []; for (var i = 0; i < ps.length && slots.length < list.length; i += 2) slots.push(ps[i]);
      if (slots.length < Math.min(3, list.length)) slots = Array.prototype.slice.call(ps, 0, Math.min(3, list.length));
      slots.forEach(function (p, k) {
        var x = list[k];
        var src = x.src || ("https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(x.f) + "?width=640");
        var f = document.createElement("figure"); f.className = "ot-fig " + (k % 2 ? "l" : "r");
        f.innerHTML = '<a href="' + esc(x.h) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="' + esc(src) + '"></a><figcaption><b>' + esc(x.t) + "</b>" + (x.d ? esc(x.d) + "<br>" : "") + "Photo: " + esc(x.c) + "</figcaption>";
        p.parentNode.insertBefore(f, p);
      });
      var end = document.createElement("div"); end.style.clear = "both"; prose.appendChild(end);
    }).catch(function () { /* the text stays as it is */ });
  })();

  // ---------------------------------------------------------------- 35. the media library scrolling by in the call to action
  // The call-to-action band (section.cta, "Got a detail worth preserving?") gets one row of thumbnails of photos in
  // the media library (train-media.json, written by tools/cms_ui.js), drifting slowly by. Each links to its
  // railroad where it has one. Paused on hover; a still row you can scroll for reduced motion; a broken picture is removed.
  (function () {
    var cta = $("section.cta"); if (!cta || $(".ot-cta-roll", cta)) return;
    whenNear(cta, function () { fetch(siteRoot() + "train-media.json").then(function (r) { return r.json(); }).then(function (M) {
      if (!M || M.length < 12) return;
      for (var j = M.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), t = M[j]; M[j] = M[k]; M[k] = t; }
      M = M.slice(0, 60);                      // a different 60 on each visit keeps the page light
      var src = function (x) { return x.src || ("https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(x.f) + "?width=260"); };
      var tile = function (x, i, copy) {
        var img = '<img loading="lazy" alt="' + (copy ? "" : esc(x.t)) + '" title="' + esc(x.t) + '" src="' + esc(src(x)) + '">';
        return x.h ? '<a class="otcr-t" data-i="' + i + '" href="' + esc(x.h) + '"' + (copy ? ' tabindex="-1" aria-hidden="true"' : "") + ">" + img + "</a>"
                   : '<span class="otcr-t" data-i="' + i + '"' + (copy ? ' aria-hidden="true"' : "") + ">" + img + "</span>";
      };
      var rows = [M];                          // one row (John asked for a single line of photos)
      var box = document.createElement("div"); box.className = "ot-cta-roll"; box.setAttribute("aria-label", "Photos in the Only Trains media library");
      box.innerHTML = rows.map(function (row, r) {
        return '<div class="otcr-row' + (r ? " rev" : "") + '" style="--otcr-dur:' + Math.max(60, row.length * 3) + 's"><div class="otcr-track">' +
          row.map(function (x, i) { return tile(x, r * 100000 + i, false); }).join("") + (still ? "" : row.map(function (x, i) { return tile(x, r * 100000 + i, true); }).join("")) + "</div></div>";
      }).join("");
      box.addEventListener("error", function (e) {
        if (e.target.tagName !== "IMG") return;
        var t = e.target.closest(".otcr-t"); if (t) box.querySelectorAll('.otcr-t[data-i="' + t.getAttribute("data-i") + '"]').forEach(function (x) { x.remove(); });
      }, true);
      cta.appendChild(box);
    }).catch(function () { /* the band stays as it is */ }); });
  })();

  // ---------------------------------------------------------------- 36. the Rolling Stock Photo Database (.ot-stockdb)
  // Freight cars, passenger cars and cabooses from around the world: data/rollingstock/ (tools/rolling_stock.py, photos and
  // their details from Wikimedia Commons; kinds.json holds each kind's introduction). Kind tiles, then the chosen kind's
  // photos with search and filters by country, railway or owner and decade, 48 at a time; each photo opens a viewer with
  // everything known about it, its photographer and license. The address remembers the kind (#k=cabooses).
  (function () {
    var box = $(".ot-stockdb"); if (!box) return;
    var RS = (window.OT_WORLD_ROOT || "https://raw.githubusercontent.com/jcali0351/onlytrains/main/data/") + "rollingstock/";
    var cache = {}, get = function (f) { return cache[f] || (cache[f] = fetch(RS + f).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })); };
    var img = function (f, w) { return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f) + "?width=" + w; };
    var page = function (f) { return "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(f.replace(/ /g, "_")); };
    var nf = function (n) { return Number(n).toLocaleString("en-US"); };
    box.innerHTML = '<p class="otsd-wait">Loading the photo database…</p>';
    Promise.all([get("index.json"), get("kinds.json").catch(function () { return {}; })]).then(function (res) {
      var K = res[0], T = res[1], byId = {};
      K.forEach(function (k) { byId[k.id] = k; });
      var total = 0, cs = {}; K.forEach(function (k) { total += k.count; (k.countries || []).forEach(function (c) { cs[c] = 1; }); });
      box.innerHTML = '<p class="otsd-total"><b>' + nf(total) + "</b> photos of <b>" + K.length + "</b> kinds of cars from <b>" + Object.keys(cs).length + "</b> countries</p>" +
        '<div class="otsd-kinds" role="list">' + K.map(function (k) {
          return '<a role="listitem" class="otsd-kind" href="#k=' + k.id + '" data-k="' + k.id + '"><span class="otsd-kpic"><img loading="lazy" alt="" src="' + esc(img(k.cover, 400)) + '"></span><b>' + esc(k.name) + "</b><small>" + nf(k.count) + " photos · " + (k.countries || []).length + " countries</small></a>";
        }).join("") + '</div><div class="otsd-view" aria-live="polite"></div>';
      var view = $(".otsd-view", box), cur = null, rows = [], shown = 0;
      view.addEventListener("input", function (e) { if (cur && e.target.matches(".otsd-q")) apply(); });
      view.addEventListener("change", function (e) { if (cur && e.target.matches("select")) apply(); });
      view.addEventListener("click", function (e) {
        if (e.target.closest(".otsd-more")) { more(); return; }
        var b = e.target.closest(".otsd-open"); if (b) viewer(rows[+b.getAttribute("data-i")]);
      });
      view.addEventListener("error", function (e) { if (e.target.tagName === "IMG") { var f = e.target.closest(".otsd-card"); if (f) f.remove(); } }, true);
      function filters(k, R) {
        var cc = {}, ow = {}, dec = {};
        R.forEach(function (r) { if (r.c) cc[r.c] = (cc[r.c] || 0) + 1; if (r.o) ow[r.o] = (ow[r.o] || 0) + 1; if (r.y) dec[Math.floor(r.y / 10) * 10] = 1; });
        var opt = function (o, lab) { return Object.keys(o).sort(function (a, b) { return (o[b] - o[a]) || a.localeCompare(b); }).map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + (lab ? " (" + o[x] + ")" : "") + "</option>"; }).join(""); };
        return '<div class="otsd-filters"><input type="search" class="otsd-q" placeholder="Search ' + esc(k.name.toLowerCase()) + ': railway, number, place…" aria-label="Search">' +
          '<select class="otsd-c" aria-label="Country"><option value="">Every country</option>' + opt(cc, true) + "</select>" +
          '<select class="otsd-o" aria-label="Railway or owner"><option value="">Every railway or owner</option>' + opt(ow, true) + "</select>" +
          '<select class="otsd-d" aria-label="Decade taken"><option value="">Any year</option>' + Object.keys(dec).sort().reverse().map(function (d) { return '<option value="' + d + '">' + d + "s</option>"; }).join("") + "</select></div>";
      }
      function card(r, i) {
        var meta = [r.o, r.n].filter(Boolean).join(" · "), where = [r.c, r.y].filter(Boolean).join(" · ");
        return '<figure class="otsd-card"><button type="button" class="otsd-open" data-i="' + i + '" aria-label="' + esc(r.t) + ': details"><img loading="lazy" alt="' + esc(r.t) + '" src="' + esc(img(r.f, 480)) + '"></button><figcaption><b>' + esc(r.t) + "</b>" +
          (meta ? '<span class="otsd-m">' + esc(meta) + "</span>" : "") + (where ? '<span class="otsd-w">' + esc(where) + "</span>" : "") + '<span class="otsd-cr">Photo: ' + esc(r.a) + ", " + esc(r.l) + "</span></figcaption></figure>";
      }
      function apply() {
        var q = ($(".otsd-q", view).value || "").toLowerCase().trim(), c = $(".otsd-c", view).value, o = $(".otsd-o", view).value, d = $(".otsd-d", view).value;
        rows = cur.R.filter(function (r) {
          return (!c || r.c === c) && (!o || r.o === o) && (!d || (r.y && Math.floor(r.y / 10) * 10 === +d)) &&
            (!q || [r.t, r.d, r.o, r.n, r.c, r.y].join(" ").toLowerCase().indexOf(q) >= 0);
        });
        shown = 0; $(".otsd-grid", view).innerHTML = ""; more();
      }
      function more() {
        var g = $(".otsd-grid", view), next = rows.slice(shown, shown + 48);
        g.insertAdjacentHTML("beforeend", next.map(function (r, j) { return card(r, shown + j); }).join(""));
        shown += next.length;
        $(".otsd-count", view).textContent = rows.length ? "Showing " + nf(shown) + " of " + nf(rows.length) + " photos" : "No photos match. Try fewer filters.";
        $(".otsd-more", view).hidden = shown >= rows.length;
      }
      function viewer(r) {
        var dl = [["Railway or owner", r.o], ["Reporting mark and number", r.n], ["Country", r.c], ["Year taken", r.y],
          ["Where", r.g ? '<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + r.g[0] + "&mlon=" + r.g[1] + "#map=15/" + r.g[0] + "/" + r.g[1] + '">' + r.g[0] + ", " + r.g[1] + " (map)</a>" : ""],
          ["Also in", (r.k || []).map(function (x) { return byId[x] ? '<a href="#k=' + x + '">' + esc(byId[x].name) + "</a>" : ""; }).filter(Boolean).join(", ")],
          ["Photographer", esc(r.a)], ["License", esc(r.l)]].filter(function (x) { return x[1]; });
        var ov = document.createElement("div"); ov.className = "otsd-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", r.t);
        ov.innerHTML = '<div class="otsd-box"><button type="button" class="otsd-x" aria-label="Close">×</button><img alt="' + esc(r.t) + '" src="' + esc(img(r.f, 1600)) + '"><div class="otsd-info"><h3>' + esc(r.t) + "</h3>" +
          (r.d ? "<p>" + esc(r.d) + "</p>" : "") + "<dl>" + dl.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + (/^<a /.test(String(x[1])) || x[0] === "Also in" ? x[1] : esc(x[1])) + "</dd>"; }).join("") + "</dl>" +
          '<p><a target="_blank" rel="noopener" href="' + esc(page(r.f)) + '">The photo on Wikimedia Commons</a> · <a href="improve.html?page=rolling-stock.html&amp;title=' + encodeURIComponent(r.t) + '&amp;kind=info">Know more about this car?</a></p></div></div>';
        var close = function () { ov.remove(); document.removeEventListener("keydown", key); };
        var key = function (e) { if (e.key === "Escape") close(); };
        ov.addEventListener("click", function (e) { if (e.target === ov || e.target.closest(".otsd-x") || e.target.closest('a[href^="#k="]')) close(); });
        document.addEventListener("keydown", key); document.body.appendChild(ov); $(".otsd-x", ov).focus();
      }
      function show(id) {
        var k = byId[id]; if (!k) { view.innerHTML = '<p class="otsd-pick">Choose a kind of car above to see its photos.</p>'; return; }
        box.querySelectorAll(".otsd-kind").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-k") === id); a.setAttribute("aria-current", a.getAttribute("data-k") === id ? "true" : "false"); });
        view.innerHTML = '<p class="otsd-wait">Loading ' + esc(k.name.toLowerCase()) + "…</p>";
        get(id + ".json").then(function (R) {
          cur = { k: k, R: R }; var t = T[id] || {};
          view.innerHTML = '<h2 class="otsd-h">' + esc(k.name) + "</h2>" + (t.x ? '<p class="otsd-x-intro">' + esc(t.x) + (t.g ? ' <a href="' + esc(t.g) + '">Read more in the glossary →</a>' : "") + "</p>" : "") +
            filters(k, R) + '<p class="otsd-count"></p><div class="otsd-grid"></div><p><button type="button" class="btn otsd-more">Show more photos</button></p>';
          apply();
        }).catch(function () { view.innerHTML = '<p class="otsd-pick">These photos could not be loaded. Please try again later.</p>'; });
      }
      function fromHash() { var m = /k=([\w-]+)/.exec(location.hash); show(m ? m[1] : K[0].id); }
      window.addEventListener("hashchange", function () { fromHash(); var v = $(".otsd-view", box); if (v && /k=/.test(location.hash)) v.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); });
      fromHash();
    }).catch(function () { box.innerHTML = '<p class="otsd-wait">The photo database is being gathered. Please check back soon.</p>'; });
  })();

  // ---------------------------------------------------------------- 37. glossary photos alternate left and right
  (function () {
    Array.prototype.forEach.call(document.querySelectorAll(".ot-gloss .ot-gfig"), function (f, i) { if (i % 2) f.classList.add("l"); });
  })();

  // ---------------------------------------------------------------- 39. railway accidents of the world (.ot-accidents)
  // data/world/accidents.json (tools/wd_accidents.py, Wikidata CC0): a map of every recorded railway accident with a
  // location, sized by the number of people killed, with filters for period, country and toll, and a list of the
  // deadliest. Each point opens the date, deaths, injuries, cause and a link to read more.
  (function () {
    var box = $(".ot-accidents"); if (!box) return;
    box.innerHTML = '<p class="otac-wait">Loading the map of railway accidents…</p>';
    whenNear(box, function () {
      Promise.all([fetch(WROOT + "accidents.json").then(function (r) { return r.json(); }), leaflet()]).then(function (res) {
        var A = res[0], nf = function (n) { return Number(n).toLocaleString("en-US"); };
        var cs = {}; A.forEach(function (a) { if (a[6]) cs[a[6]] = (cs[a[6]] || 0) + 1; });
        var cname = function (cc) { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(cc); } catch (e) { return cc; } };
        box.innerHTML = '<div class="otac-bar"><select class="otac-p" aria-label="Period"><option value="">All years</option><option value="2000">2000 to today</option><option value="1950">1950 to 1999</option><option value="1900">1900 to 1949</option><option value="1800">Before 1900</option></select>' +
          '<select class="otac-c" aria-label="Country"><option value="">Every country</option>' + Object.keys(cs).sort(function (a, b) { return cname(a).localeCompare(cname(b)); }).map(function (c) { return '<option value="' + c + '">' + esc(cname(c)) + " (" + cs[c] + ")</option>"; }).join("") + "</select>" +
          '<select class="otac-k" aria-label="Deaths"><option value="0">Any toll</option><option value="1">1 or more killed</option><option value="10">10 or more killed</option><option value="50">50 or more killed</option><option value="100">100 or more killed</option></select>' +
          '<span class="otac-n" aria-live="polite"></span></div><div class="otac-map" role="region" aria-label="Map of railway accidents"></div>' +
          '<p class="otac-legend"><span class="otac-dot" style="--s:10px"></span> Circle size shows the number of people killed (where recorded). Darker red: more recent.</p>' +
          '<h3 class="otac-h">The deadliest railway accidents recorded</h3><ol class="otac-list"></ol>' +
          '<p class="otac-src"><small>Data: Wikidata (CC0), compiled by volunteers; ' + nf(A.length) + " accidents with a known location. The record is incomplete, especially for older accidents and some countries.</small></p>";
        var map = baseMap($(".otac-map", box), { zoomControl: true }).setView([30, 10], 2);
        var layer = window.L.layerGroup().addTo(map);
        var link = function (a) { return a[9] ? "https://en.wikipedia.org/wiki/" + a[9] : "https://www.wikidata.org/wiki/" + a[8]; };
        function col(a) { var y = +(a[3] || "0").slice(0, 4); return y >= 2000 ? "#B91C1C" : y >= 1950 ? "#DC2626" : y >= 1900 ? "#EF4444" : "#F87171"; }
        function draw() {
          var p = $(".otac-p", box).value, c = $(".otac-c", box).value, k = +$(".otac-k", box).value;
          var list = A.filter(function (a) {
            var y = +(a[3] || "0").slice(0, 4);
            return (!c || a[6] === c) && (a[4] || 0) >= k && (!p || (p === "2000" ? y >= 2000 : p === "1950" ? y >= 1950 && y < 2000 : p === "1900" ? y >= 1900 && y < 1950 : y > 0 && y < 1900));
          });
          layer.clearLayers();
          list.forEach(function (a) {
            var r = 3 + Math.sqrt(a[4] || 0) * 1.1;
            window.L.circleMarker([a[1], a[2]], { radius: Math.min(r, 34), color: "#7F1D1D", weight: 1, fillColor: col(a), fillOpacity: .62 }).addTo(layer)
              .bindPopup("<b>" + esc(a[0]) + "</b><br>" + (a[3] ? esc(a[3]) + "<br>" : "") + (a[4] != null ? nf(a[4]) + " killed" : "Deaths not recorded") + (a[5] != null ? ", " + nf(a[5]) + " injured" : "") +
                (a[7] ? "<br>Cause: " + esc(a[7]) : "") + '<br><a target="_blank" rel="noopener" href="' + esc(link(a)) + '">Read more</a>');
          });
          $(".otac-n", box).textContent = nf(list.length) + " accidents shown";
          if (c && list.length) map.fitBounds(window.L.latLngBounds(list.map(function (a) { return [a[1], a[2]]; })).pad(0.2), { maxZoom: 8 });
          var top = list.filter(function (a) { return a[4]; }).sort(function (a, b) { return b[4] - a[4]; }).slice(0, 15);
          $(".otac-list", box).innerHTML = top.map(function (a) { return '<li><a target="_blank" rel="noopener" href="' + esc(link(a)) + '">' + esc(a[0]) + "</a> <span>" + [a[3] ? a[3].slice(0, 4) : "", a[6] ? cname(a[6]) : "", nf(a[4]) + " killed"].filter(Boolean).join(" · ") + "</span></li>"; }).join("") || "<li>No accidents with a recorded death toll match these filters.</li>";
        }
        box.addEventListener("change", function (e) { if (e.target.matches("select")) draw(); });
        draw();
      }).catch(function () { box.innerHTML = '<p class="otac-wait">The accident map could not be loaded. Please try again later.</p>'; });
    });
  })();

  // ---------------------------------------------------------------- 40. every railway station in the world (.ot-allstations)
  // data/world/allstations/ (tools/wd_all_stations.py, Wikidata CC0): a world map of each country's station count; choose a
  // country, from the list or the map, to see all of its stations as points and a searchable list. Each station opens its
  // name, opening year and links to Wikipedia and Wikidata. The address remembers the country (#st=JP).
  (function () {
    var box = $(".ot-allstations"); if (!box) return;
    var SB = WROOT + "allstations/", nf = function (n) { return Number(n).toLocaleString("en-US"); };
    box.innerHTML = '<p class="otas-wait">Loading the stations of the world…</p>';
    whenNear(box, function () {
      Promise.all([fetch(SB + "index.json").then(function (r) { return r.json(); }), leaflet()]).then(function (res) {
        var I = res[0], C = I.countries, codes = Object.keys(C).sort(function (a, b) { return C[a][0].localeCompare(C[b][0]); });
        box.innerHTML = '<p class="otas-total"><b>' + nf(I.total) + "</b> railway stations in <b>" + codes.length + "</b> countries</p>" +
          '<div class="otas-bar"><select class="otas-c" aria-label="Country"><option value="">The whole world</option>' + codes.map(function (c) { return '<option value="' + c + '">' + esc(C[c][0]) + " (" + nf(C[c][1]) + ")</option>"; }).join("") + "</select>" +
          '<input type="search" class="otas-q" placeholder="Find a station" aria-label="Find a station" disabled></div>' +
          '<div class="otas-map" role="region" aria-label="Map of railway stations"></div><p class="otas-n" aria-live="polite"></p><ul class="otas-list"></ul><p><button type="button" class="btn otas-more" hidden>Show more stations</button></p>' +
          '<p class="otas-src"><small>Data: Wikidata (CC0), stations with a location; heavy rail stations and halts, not metro or tram stops. Built ' + esc(I.built) + ".</small></p>";
        var map = baseMap($(".otas-map", box)).setView([25, 10], 2);
        var world = window.L.layerGroup().addTo(map), pts = window.L.layerGroup().addTo(map), cur = [], rows = [], shown = 0, markers = {};
        codes.forEach(function (c) {
          var v = C[c]; window.L.circleMarker(v[2], { radius: Math.min(4 + Math.sqrt(v[1]) / 2.2, 40), color: "#9A4A00", weight: 1, fillColor: "#F47F00", fillOpacity: .55 })
            .addTo(world).bindTooltip(esc(v[0]) + ": " + nf(v[1]) + " stations").on("click", function () { pick(c); });
        });
        function row(s) { return '<li><button type="button" data-q="' + s[3] + '">' + esc(s[0]) + "</button>" + (s[4] ? " <small>opened " + s[4] + "</small>" : "") + "</li>"; }
        function filter() {
          var q = $(".otas-q", box).value.trim().toLowerCase();
          rows = q ? cur.filter(function (s) { return s[0].toLowerCase().indexOf(q) >= 0; }) : cur;
          shown = 0; $(".otas-list", box).innerHTML = ""; more();
        }
        function more() {
          var next = rows.slice(shown, shown + 200); $(".otas-list", box).insertAdjacentHTML("beforeend", next.map(row).join("")); shown += next.length;
          $(".otas-n", box).textContent = cur.length ? "Showing " + nf(shown) + " of " + nf(rows.length) + " stations" : "";
          $(".otas-more", box).hidden = shown >= rows.length;
        }
        function popup(s) {
          return "<b>" + esc(s[0]) + "</b>" + (s[4] ? "<br>Opened " + s[4] : "") + "<br>" + (s[5] ? '<a target="_blank" rel="noopener" href="https://en.wikipedia.org/wiki/' + esc(s[5]) + '">Wikipedia</a> · ' : "") +
            '<a target="_blank" rel="noopener" href="https://www.wikidata.org/wiki/' + s[3] + '">Wikidata</a> · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + s[1] + "&mlon=" + s[2] + "#map=16/" + s[1] + "/" + s[2] + '">Map</a>';
        }
        function pick(c) {
          $(".otas-c", box).value = c || "";
          if (history.replaceState) history.replaceState(null, "", c ? "#st=" + c : location.pathname);
          pts.clearLayers(); markers = {}; cur = []; filter();
          var q = $(".otas-q", box);
          if (!c) { q.disabled = true; map.addLayer(world); map.setView([25, 10], 2); $(".otas-n", box).textContent = "Choose a country on the map or in the list to see its stations."; return; }
          map.removeLayer(world); q.disabled = false; $(".otas-n", box).textContent = "Loading " + C[c][0] + "…";
          fetch(SB + c + ".json").then(function (r) { return r.json(); }).then(function (S) {
            cur = S;
            S.forEach(function (s) { markers[s[3]] = window.L.circleMarker([s[1], s[2]], { radius: 4, color: "#13202C", weight: 1, fillColor: "#F47F00", fillOpacity: .85 }).addTo(pts).bindPopup(popup(s)); });
            if (S.length) {                    // frame the middle 96% of the stations, so one stray point does not zoom the map out
              var la = S.map(function (s) { return s[1]; }).sort(function (x, y) { return x - y; }), lo = S.map(function (s) { return s[2]; }).sort(function (x, y) { return x - y; });
              var q = function (arr, f) { return arr[Math.min(arr.length - 1, Math.max(0, Math.round((arr.length - 1) * f)))]; };
              map.fitBounds([[q(la, .02), q(lo, .02)], [q(la, .98), q(lo, .98)]], { maxZoom: 11, padding: [20, 20] });
            }
            filter();
          });
        }
        box.addEventListener("change", function (e) { if (e.target.matches(".otas-c")) pick(e.target.value); });
        box.addEventListener("input", function (e) { if (e.target.matches(".otas-q")) filter(); });
        box.addEventListener("click", function (e) {
          if (e.target.closest(".otas-more")) { more(); return; }
          var b = e.target.closest("[data-q]"); if (!b) return;
          var m = markers[b.getAttribute("data-q")]; if (!m) return;
          map.setView(m.getLatLng(), 14); m.openPopup(); $(".otas-map", box).scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
        });
        var h = /st=([A-Z]{2})/.exec(location.hash); pick(h && C[h[1]] ? h[1] : (C.US ? "US" : ""));
      }).catch(function () { box.innerHTML = '<p class="otas-wait">The stations of the world are still being gathered. Please check back soon.</p>'; });
    });
  })();

  // ---------------------------------------------------------------- 41. a strip of four photos below every content area
  // Each text block and each in-depth article section on a page ends with four thumbnails that fit what it is about:
  // photos from fold-photos.json scored by how many of their tags the text uses, none repeated on the page (photos
  // already shown on the page are skipped too). Each links to its record and credits its photographer.
  (function () {
    if (window.self !== window.top) return;
    var areas = Array.prototype.slice.call(document.querySelectorAll("main section.text-block .prose, main .ot-deep, main .ot-article"))
      .filter(function (el) { return (el.textContent || "").trim().split(/\s+/).length > 40 && !el.querySelector(".ot-four"); });
    if (!areas.length) return;
    fetch(siteRoot() + "fold-photos.json").then(function (r) { return r.json(); }).then(function (P) {
      var used = {};
      document.querySelectorAll("main img").forEach(function (im) {
        var s = im.getAttribute("src") || "", m = /FilePath\/([^?]+)/.exec(s) || /\/thumb\/\w\/\w\w\/([^/]+)\//.exec(s);
        if (m) { try { used[decodeURIComponent(m[1]).replace(/_/g, " ")] = 1; } catch (e) {} }
      });
      var has = function (text, tag) { var i = text.indexOf(tag); while (i >= 0) { if (!/[a-z0-9-]/.test(text.charAt(i - 1)) && !/[a-z0-9-]/.test(text.charAt(i + tag.length))) return true; i = text.indexOf(tag, i + 1); } return false; };
      areas.forEach(function (el, ai) {
        var text = " " + el.textContent.toLowerCase().replace(/\s+/g, " ") + " ", sc = [];
        P.forEach(function (x, i) {
          if (used[x.f]) return;
          var s = 0; (x.g || []).forEach(function (t) { if (t.length > 3 && has(text, t)) s += t.indexOf(" ") > 0 ? 2 : 1; });
          if (s) sc.push([s + ((i * 7 + ai * 11) % 10) / 100, x]);
        });
        sc.sort(function (a, b) { return b[0] - a[0]; });
        var pick = sc.slice(0, 4).map(function (s) { return s[1]; });
        for (var k = (ai * 53) % P.length, n = 0; pick.length < 4 && n < P.length; n++) { var y = P[(k + n * 13) % P.length]; if (!used[y.f] && pick.indexOf(y) < 0) pick.push(y); }
        pick.forEach(function (x) { used[x.f] = 1; });
        var d = document.createElement("div"); d.className = "ot-four";
        d.innerHTML = pick.map(function (x) {
          return '<figure><a href="' + esc(x.h) + '"><img loading="lazy" alt="' + esc(x.t) + '" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(x.f) + '?width=330"></a><figcaption><b>' + esc(x.t) + "</b>Photo: " + esc(x.c) + "</figcaption></figure>";
        }).join("");
        d.addEventListener("error", function (e) { if (e.target.tagName === "IMG") { var f = e.target.closest("figure"); if (f) f.remove(); } }, true);
        // above any buttons that close the area ("Read more", calls to action)
        var before = null, last = el.lastElementChild;
        while (last && last !== d && last.querySelector && (last.matches("a.btn, .btn, button, .actions") || (last.matches("p, div") && last.querySelector("a.btn, .btn, button, .ot-readmore") && last.textContent.trim().length < 160))) { before = last; last = last.previousElementSibling; }
        if (before) el.insertBefore(d, before); else el.appendChild(d);
      });
    }).catch(function () { /* the text stays as it is */ });
  })();

  // ---------------------------------------------------------------- 42. world record pages: more to read and a gallery
  // data/world/deep/q/<last two digits of the Wikidata id>.json (tools/world_deep.py): the introduction of the record's
  // Wikipedia article (CC BY-SA 4.0, credited and linked) and up to ten freely licensed photos from that article.
  (function () {
    var e = $(".tw-entry"); if (!e) return;
    var m = /-(q\d+)\.html$/i.exec(location.pathname); if (!m) return;
    var qid = m[1].toUpperCase(), shard = qid.slice(-2).padStart(2, "0");
    fetch(WROOT + "deep/q/" + shard + ".json").then(function (r) { return r.ok ? r.json() : {}; }).then(function (D) {
      var d = D[qid]; if (!d || (!d.x && !(d.g || []).length)) return;
      var h = $("h1", e), name = h ? h.textContent.trim() : "this record";
      var sec = document.createElement("section"); sec.className = "ot-more-about";
      var html = "";
      if (d.x) html += "<h2>More about " + esc(name) + "</h2>" + d.x.split(/\n+/).filter(Boolean).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
        '<p class="ot-ma-src"><small>From the Wikipedia article <a target="_blank" rel="noopener" href="' + esc(d.u) + '">' + esc(decodeURIComponent((d.u || "").split("/wiki/")[1] || "").replace(/_/g, " ")) + "</a>, available under CC BY-SA 4.0.</small></p>";
      if ((d.g || []).length) html += '<h2>Gallery</h2><div class="ot-pics">' + d.g.map(function (g) {
        var cap = g[0].replace(/\.(jpe?g|png)$/i, "").replace(/_/g, " ").replace(/\s*\(\d{6,}\)\s*$/, "");
        return '<figure><a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(g[0].replace(/ /g, "_")) + '"><img loading="lazy" alt="' + esc(cap) + '" src="https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(g[0]) + '?width=500"><figcaption><b>' + esc(cap) + "</b>Photo: " + esc(g[1]) + ", " + esc(g[2]) + "</figcaption></a></figure>";
      }).join("") + "</div>";
      sec.innerHTML = html;
      sec.addEventListener("error", function (ev) { if (ev.target.tagName === "IMG") { var f = ev.target.closest("figure"); if (f) f.remove(); } }, true);
      e.appendChild(sec);
    }).catch(function () { /* the page keeps its facts */ });
  })();

  // ---------------------------------------------------------------- shared: the facts of a record page, by label
  function entryFacts() {
    var f = {}, e = $(".tw-entry"); if (!e) return f;
    [].forEach.call(e.querySelectorAll(".tw-entry-facts .tw-cl-f"), function (r) {
      var dt = r.querySelector("dt"), dd = r.querySelector("dd"); if (dt && dd) f[dt.textContent.trim()] = dd.textContent.trim();
    });
    return f;
  }
  var PAGE = (location.pathname.split("/").pop() || "index.html");

  // ---------------------------------------------------------------- 43. cards show the same facts in the same order
  // In every card grid, the facts cards commonly have (one in ten or more) appear on every card in one order, with a dash
  // where a fact isn't known yet; rarer facts follow where they exist. The summary becomes the card's opening line.
  (function () {
    [].forEach.call(document.querySelectorAll(".tw-cl.tw-cl-cards"), function (list) {
      var cards = [].slice.call(list.querySelectorAll(".tw-cl-item")); if (cards.length < 3) return;
      var order = [], count = {};
      cards.forEach(function (c) {
        var prev = -1;
        [].forEach.call(c.querySelectorAll(".tw-cl-meta > .tw-cl-f > dt"), function (dt) {
          var k = dt.textContent.trim(); if (k === "Summary") return;
          count[k] = (count[k] || 0) + 1;
          var i = order.indexOf(k);
          if (i < 0) { order.splice(prev + 1, 0, k); i = prev + 1; }
          prev = i;
        });
      });
      var common = order.filter(function (k) { return count[k] >= cards.length * 0.1; });
      cards.forEach(function (c) {
        var body = c.querySelector(".tw-cl-body"); if (!body) return;
        var dl = c.querySelector(".tw-cl-meta");
        if (!dl) { dl = document.createElement("dl"); dl.className = "tw-cl-meta"; body.appendChild(dl); }
        var rows = {};
        [].forEach.call(dl.children, function (r) { var dt = r.querySelector("dt"); if (dt) rows[dt.textContent.trim()] = r; });
        if (rows.Summary) {
          var p = document.createElement("p"); p.className = "ot-cl-sum"; p.innerHTML = rows.Summary.querySelector("dd").innerHTML;
          dl.parentNode.insertBefore(p, dl); rows.Summary.remove();
        }
        order.forEach(function (k) {
          var r = rows[k];
          if (!r && common.indexOf(k) >= 0) {
            r = document.createElement("div"); r.className = "tw-cl-f ot-cl-none";
            r.innerHTML = "<dt>" + esc(k) + '</dt><dd title="Not recorded yet">—</dd>';
          }
          if (r) dl.appendChild(r);
        });
      });
    });
  })();

  // ---------------------------------------------------------------- 44. trains passing here (station and spotting pages)
  // Station pages (by their Amtrak code) and pages with a latitude and longitude (the nearest Amtrak station within 40 km)
  // list the passenger trains due in the next 12 hours, live from Amtrak's public feed through Amtraker, with a small map
  // of where those trains are now. It refreshes every minute while the page is open. Freight trains publish no positions.
  (function () {
    if (window.self !== window.top || !$(".tw-entry")) return;
    var F = entryFacts();
    var code = /^stations-/.test(PAGE) && /^[A-Z]{3}$/.test(F["Station code"] || "") ? F["Station code"] : "";
    var lat = parseFloat(F.Latitude), lon = parseFloat(F.Longitude);
    if (!code && (isNaN(lat) || isNaN(lon))) return;
    var e = $(".tw-entry"), grid = $(".tw-entry-grid", e);
    var sec = document.createElement("section"); sec.className = "ot-passing";
    sec.innerHTML = '<h2>Trains passing here</h2><p class="ot-ps-note">Checking Amtrak’s live feed…</p>';
    (grid || e.firstElementChild).insertAdjacentElement("afterend", sec);
    var API = "https://api-v3.amtraker.com/v3/";
    var live = ($("a[href*='live-map']") || {}).getAttribute ? $("a[href*='live-map']").getAttribute("href").split("?")[0] : "live-map.html";
    var map = null, layer = null, st = null, timer = null;
    function km(a, b, c, d) { var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); }
    function hm(iso, tz) { try { return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone: tz || undefined }); } catch (x) { return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); } }
    function station() {
      if (st) return Promise.resolve(st);
      if (code) return fetch(API + "stations/" + code).then(function (r) { return r.json(); }).then(function (d) { st = d[code] || { code: code }; st.code = code; return st; });
      return fetch(API + "stations").then(function (r) { return r.json(); }).then(function (d) {
        var best = null;
        Object.keys(d).forEach(function (c) { var s = d[c]; if (typeof s.lat !== "number") return; var k = km(lat, lon, s.lat, s.lon); if (k < 40 && (!best || k < best.k)) best = { k: k, s: s, c: c }; });
        if (!best) throw new Error("none");
        st = best.s; st.code = best.c; st.km = best.k; return st;
      });
    }
    function draw(T) {
      var now = Date.now(), due = [];
      Object.keys(T).forEach(function (route) {
        (T[route] || []).forEach(function (t) {
          (t.stations || []).forEach(function (s) {
            if (s.code !== st.code || s.status === "Departed") return;
            var at = s.arr || s.dep || s.schArr || s.schDep, sch = s.schArr || s.schDep, ms = new Date(at).getTime();
            if (!(ms > now - 15 * 60000 && ms < now + 12 * 3600000)) return;
            due.push({ t: t, s: s, at: at, ms: ms, d: s.arr && s.schArr ? Math.round((new Date(s.arr) - new Date(s.schArr)) / 60000) : (sch && at ? Math.round((new Date(at) - new Date(sch)) / 60000) : null) });
          });
        });
      });
      due.sort(function (a, b) { return a.ms - b.ms; });
      var where = code ? "" : '<p class="ot-ps-near">Nearest Amtrak station: <b>' + esc(st.name) + "</b> (" + esc(st.code) + "), " + Math.round(st.km) + " km away.</p>";
      var rows = due.slice(0, 10).map(function (x) {
        var late = x.d == null ? "" : x.d > 1 ? '<em class="late">' + x.d + " min late</em>" : x.d < -1 ? '<em class="early">' + (-x.d) + " min early</em>" : '<em class="ok">On time</em>';
        var now2 = x.s.status === "Station" ? '<b class="ot-ps-at">At the station</b>' : "";
        return '<li><time>' + esc(hm(x.at, x.s.tz)) + "</time><span><b>" + esc(x.t.routeName) + " " + esc(x.t.trainNum) + "</b> " + (x.t.destCode === st.code ? "from " + esc(x.t.origName) : "to " + esc(x.t.destName)) + (x.t.providerShort && x.t.providerShort !== "AMTK" ? " · " + esc(x.t.provider) : "") + "</span>" + now2 + late + "</li>";
      }).join("");
      sec.innerHTML = "<h2>Trains passing here</h2>" + where +
        (rows ? '<div class="ot-ps-grid"><ol class="ot-ps-list">' + rows + '</ol><div class="ot-ps-map" role="img" aria-label="Where these trains are now"></div></div>'
              : '<p class="ot-ps-note">No Amtrak, Brightline or VIA trains are due at ' + esc(st.name || st.code) + " in the next 12 hours.</p>") +
        '<p class="ot-ps-src"><a class="ot-ps-live" href="' + esc(live) + "?at=" + (st.lat || lat).toFixed(3) + "," + (st.lon || lon).toFixed(3) + ',10">Watch them on the live map →</a>' +
        "<small>Live from Amtrak’s public feed through Amtraker; times are the station’s local time and update every minute. Freight railroads don’t publish train positions.</small></p>";
      var mel = $(".ot-ps-map", sec);
      if (!mel || typeof st.lat !== "number") return;
      leaflet().then(function () {
        map = baseMap(mel, { zoomControl: true });
        var pts = [[st.lat, st.lon]];
        window.L.circleMarker([st.lat, st.lon], { radius: 8, color: "#1C2B3A", weight: 3, fillColor: "#fff", fillOpacity: 1 }).bindTooltip(esc(st.name || st.code)).addTo(map);
        due.slice(0, 10).forEach(function (x) {
          if (typeof x.t.lat !== "number") return;
          pts.push([x.t.lat, x.t.lon]);
          window.L.circleMarker([x.t.lat, x.t.lon], { radius: 7, color: "#fff", weight: 2, fillColor: "#F47F00", fillOpacity: 1 })
            .bindTooltip(esc(x.t.routeName + " " + x.t.trainNum) + " · due " + esc(hm(x.at, x.s.tz))).addTo(map);
        });
        if (pts.length > 1) map.fitBounds(pts, { padding: [24, 24], maxZoom: 11 }); else map.setView(pts[0], 11);
      });
    }
    function load() {
      station().then(function () { return fetch(API + "trains").then(function (r) { return r.json(); }); }).then(function (T) {
        if (map) { map.remove(); map = null; }
        draw(T);
        clearTimeout(timer); timer = setTimeout(function () { if (!document.hidden) load(); else document.addEventListener("visibilitychange", function v() { document.removeEventListener("visibilitychange", v); load(); }); }, 60000);
      }).catch(function () { sec.remove(); });
    }
    whenNear(sec, load);
  })();

  // ---------------------------------------------------------------- 45. a railroad's family tree
  // Railroad pages draw who merged into the railroad (and who merged into them) and what it became part of (and what that
  // became), from the Predecessors and Became part of facts; every railroad with its own page is a link.
  (function () {
    if (!/^railroads-/.test(PAGE) || !$(".tw-entry")) return;
    var F = entryFacts(); if (!F.Predecessors && !F["Became part of"]) return;
    var me = ($(".tw-entry h1") || {}).textContent || "";
    function facts(doc) { var f = {}; [].forEach.call(doc.querySelectorAll(".tw-entry-facts .tw-cl-f"), function (r) { var dt = r.querySelector("dt"), dd = r.querySelector("dd"); if (dt && dd) f[dt.textContent.trim()] = dd.textContent.trim(); }); return f; }
    var SUFFIX = /(rail(way|road)s?|lines?|company|corporation|system|transportation|transit|line|co\.?|inc\.?|ltd\.?|authority|division)(\s*\([^)]*\))?$/i;
    function names(s, dict) {               // "Atchison, Topeka and Santa Fe Railway, Burlington Northern Railroad" → two names
      var tok = String(s || "").split(/,\s*/).filter(Boolean), out = [];
      for (var i = 0; i < tok.length;) {
        var took = 0;
        for (var j = tok.length; j >= i + 1 && !took; j--) { var cand = tok.slice(i, j).join(", "); if (dict[cand.toLowerCase()]) { out.push(cand); took = j - i; } }
        if (!took) {
          var n = tok[i], k = i + 1;
          while (k < tok.length && !SUFFIX.test(n.trim())) { n += ", " + tok[k]; k++; }
          if (!SUFFIX.test(n.trim()) && k - i > 1) { n = tok[i]; k = i + 1; }
          out.push(n); took = k - i;
        }
        i += took;
      }
      return out;
    }
    var sec = document.createElement("section"); sec.className = "ot-tree";
    sec.innerHTML = "<h2>Family tree</h2><p class=\"ot-ps-note\">Tracing the mergers…</p>";
    ($(".tw-entry-grid") || $(".tw-entry h1")).insertAdjacentElement("afterend", sec);
    whenNear(sec, function () {
      fetch("railroads.html").then(function (r) { return r.text(); }).then(function (html) {
        var dict = {};
        new DOMParser().parseFromString(html, "text/html").querySelectorAll("a[href^='railroads-']").forEach(function (a) { var t = a.textContent.trim(); if (t) dict[t.toLowerCase()] = a.getAttribute("href"); });
        var parents = names(F.Predecessors, dict), kids = names(F["Became part of"], dict);
        var get = function (n) { var h = dict[n.toLowerCase()]; return h ? fetch(h).then(function (r) { return r.text(); }).then(function (t) { return facts(new DOMParser().parseFromString(t, "text/html")); }).catch(function () { return {}; }) : Promise.resolve({}); };
        return Promise.all([Promise.all(parents.slice(0, 8).map(get)), Promise.all(kids.slice(0, 3).map(get))]).then(function (r) {
          var grand = [], later = [];
          r[0].forEach(function (f) { names(f.Predecessors, dict).forEach(function (n) { if (grand.indexOf(n) < 0 && parents.indexOf(n) < 0 && n !== me) grand.push(n); }); });
          r[1].forEach(function (f) { names(f["Became part of"], dict).forEach(function (n) { if (later.indexOf(n) < 0 && kids.indexOf(n) < 0 && n !== me) later.push(n); }); });
          var node = function (n, cls) { var h = dict[n.toLowerCase()]; return '<li class="' + (cls || "") + '">' + (h ? '<a href="' + esc(h) + '">' + esc(n) + "</a>" : "<span>" + esc(n) + "</span>") + "</li>"; };
          var row = function (label, list, cls) { return list.length ? '<div class="ot-tr-row ' + cls + '"><p class="ot-tr-l">' + label + '</p><ul>' + list.slice(0, 16).map(function (n) { return node(n); }).join("") + (list.length > 16 ? "<li><span>and " + (list.length - 16) + " more</span></li>" : "") + "</ul></div>" : ""; };
          sec.innerHTML = "<h2>Family tree</h2>" +
            row("Earlier railroads", grand, "g") + row("Merged to form it", parents, "p") +
            '<div class="ot-tr-row me"><ul>' + node(me, "me") + "</ul></div>" +
            row("Became part of", kids, "k") + row("Which became part of", later, "l") +
            '<p class="ot-ps-src"><small>From the railroads’ Wikidata records (“replaces” and “replaced by”). A missing link usually means the record hasn’t been written yet: <a href="improve.html">tell us</a>.</small></p>';
        });
      }).catch(function () { sec.remove(); });
    });
  })();

  // ---------------------------------------------------------------- 46. open in maps, and the station's address
  // Places (stations, spotting locations, museums, heritage railways, rail-trails) get one-tap Google Maps, Apple Maps
  // and directions buttons: by coordinates where the page has them, otherwise by name and town. Station pages also show
  // the street address from Amtrak's station list.
  (function () {
    if (!/^(stations|spotting|museums|heritage-railways|rail-trails)-/.test(PAGE) || !$(".tw-entry")) return;
    var F = entryFacts(), e = $(".tw-entry"), name = (($("h1", e) || {}).textContent || "").trim();
    var lat = parseFloat(F.Latitude), lon = parseFloat(F.Longitude);
    var osm = e.querySelector("a[href*='openstreetmap.org/?mlat=']");
    if (isNaN(lat) && osm) { var m = /mlat=([-\d.]+)&(?:amp;)?mlon=([-\d.]+)/.exec(osm.getAttribute("href")); if (m) { lat = +m[1]; lon = +m[2]; } }
    var q = [name, F["Town or place"], F.State].filter(Boolean).join(", ");
    var box = document.createElement("div"); box.className = "ot-mapsbtn";
    function draw(addr) {
      var at = !isNaN(lat) && !isNaN(lon) ? lat.toFixed(5) + "," + lon.toFixed(5) : "";
      var g = at ? "https://www.google.com/maps/search/?api=1&query=" + at : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr || q);
      var a = at ? "https://maps.apple.com/?ll=" + at + "&q=" + encodeURIComponent(name) : "https://maps.apple.com/?q=" + encodeURIComponent(addr || q);
      var d = "https://www.google.com/maps/dir/?api=1&destination=" + (at || encodeURIComponent(addr || q));
      box.innerHTML = (addr ? '<p class="ot-mb-addr"><b>Address</b> ' + esc(addr) + "</p>" : "") +
        '<a class="ot-mb" target="_blank" rel="noopener" href="' + esc(g) + '">Google Maps</a><a class="ot-mb" target="_blank" rel="noopener" href="' + esc(a) + '">Apple Maps</a><a class="ot-mb ot-mb-go" target="_blank" rel="noopener" href="' + esc(d) + '">Directions</a>' +
        (/^spotting-/.test(PAGE) ? '<p class="ot-mb-safe">Park only where it’s allowed, stay off the tracks and railroad property, and watch from public ground.</p>' : "");
    }
    draw("");
    var facts = $(".tw-entry-facts", e);
    if (facts) facts.insertAdjacentElement("afterend", box); else ($(".tw-entry-grid", e) || $("h1", e)).insertAdjacentElement("afterend", box);
    var code = /^stations-/.test(PAGE) && /^[A-Z]{3}$/.test(F["Station code"] || "") ? F["Station code"] : "";
    if (code) fetch("https://api-v3.amtraker.com/v3/stations/" + code).then(function (r) { return r.json(); }).then(function (d) {
      var s = d[code]; if (!s) return;
      if (isNaN(lat) && typeof s.lat === "number") { lat = s.lat; lon = s.lon; }
      var addr = s.hasAddress ? [s.address1, s.address2, s.city, [s.state, s.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "";
      draw(addr);
    }).catch(function () { /* the name search stays */ });
  })();

  // ---------------------------------------------------------------- drop caps and pull quotes on every page
  // The page's first real paragraph of running text opens with a drop cap. Every page with enough text gets a pull
  // quote: a sentence taken word for word from its own paragraphs (never written new), set large between paragraphs
  // with an orange rule. Long pages get a second one. The quote is decoration (aria-hidden), since the sentence is
  // already in the text. Containers: .prose (pages), .tw-article-body (blog posts), .tw-cl-long (records), .ot-deep.
  (function () {
    var main = $("main"); if (!main) return;
    var boxes = Array.prototype.slice.call(main.querySelectorAll(".tw-article-body, .prose, .tw-cl-long, .ot-deep"))
      .filter(function (b) { return !b.closest(".hero, .cta, footer, .ot-gloss, dl"); });
    var paras = function (b) { return Array.prototype.filter.call(b.children, function (p) { return p.tagName === "P" && p.textContent.trim().length > 90 && !p.querySelector("img, small:only-child"); }); };
    // drop cap: the first box (in page order) with a long opening paragraph
    for (var i = 0; i < boxes.length; i++) {
      var ps = paras(boxes[i]);
      if (ps.length && ps[0].textContent.trim().length >= 160 && /^[“"']?[A-Za-z]/.test(ps[0].textContent.trim())) { ps[0].classList.add("ot-dropcap"); break; }
    }
    // pull quotes: from the box with the most text
    var best = null, bestN = 0;
    boxes.forEach(function (b) { var n = paras(b).length; if (n > bestN) { best = b; bestN = n; } });
    if (!best || bestN < 2 || best.querySelector(".ot-pull")) return;
    var ps2 = paras(best);
    var META = /\b(you|your|we|us|our|please|submit|share|send|click|page|pages|site|database|record|records|credit|credits|license|licensed|wikidata|wikipedia|photograph|photo|photos|below|above|here|search|directory|explore|browse)\b/i;
    var pick = function (from, to, used, loose) {
      var top = null, score = -1;
      for (var k = from; k < to; k++) {
        var sents = ps2[k].textContent.replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]+["”’)]?(\s|$)/g) || [];
        sents.forEach(function (t) {
          t = t.trim();
          if (t.length < (loose ? 50 : 70) || t.length > (loose ? 220 : 180) || used.indexOf(t) >= 0 || META.test(t)) return;   // about the subject, not the site
          if (!/^[A-Z“"]/.test(t) || (!loose && /^(This|That|These|Those|It|They|He|She|Its|But|And|So|Also|However)\b/.test(t))) return;   // reads on its own
          if (/[()\[\]:;]|https?:|\d{4,}.*\d{4,}/.test(t)) return;
          var sc = 100 - Math.abs(t.length - 115) + (/[,—]/.test(t) ? 8 : 0);
          if (sc > score) { score = sc; top = { t: t, k: k }; }
        });
      }
      return top;
    };
    var want = bestN >= 10 ? 2 : 1, used = [];
    for (var q = 0; q < want; q++) {
      var span = Math.floor((bestN - 1) / want), from = 1 + q * span, to = Math.min(bestN, from + span);
      var hit = pick(from, to, used) || (q === 0 ? pick(0, bestN, used) || pick(0, bestN, used, true) : null); if (!hit) break;
      used.push(hit.t);
      var bq = document.createElement("aside"); bq.className = "ot-pull"; bq.setAttribute("aria-hidden", "true");
      bq.innerHTML = "<p>" + esc(hit.t.replace(/^[“"]|[”"]$/g, "")) + "</p>";
      // a paragraph away from the sentence it repeats, so it never sits right under its own words
      if (ps2[hit.k + 1]) ps2[hit.k + 1].insertAdjacentElement("afterend", bq);
      else if (ps2[hit.k - 1]) ps2[hit.k - 1].insertAdjacentElement("beforebegin", bq);
      else ps2[hit.k].insertAdjacentElement("afterend", bq);
    }
  })();

})();
