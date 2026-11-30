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
   Everything runs in the visitor's browser; nothing is sent anywhere. */
(function () {
  "use strict";
  function $(s, el) { return (el || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Search</span>';
    var cta = $(".tc-cta, .btn", menu); menu.insertBefore(a, cta || null);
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
})();
