/* Only Trains shop artwork, built by tools/build_store.py from tools/store/art.src.js: edit that file, not this one. */
(function () {
/* The train shop's artwork: every design is drawn here from a train's data (its kind, name, operator, country, year,
   wheel arrangement, top speed, builder), as plain SVG lines in the Hershey stroke font, so the same code makes the
   previews in the browser (cms/shop-art.js) and the print files Printful prints (tools/shop-worker/store-art.js).
   Built by tools/build_store.py. Ported from the Only Bridges shop: same pen, lettering, sizes and three styles.

   ART.design({ b: { key, name, form, year, wheels, speed, operator, country, builder, place, e },
                kind: "shirt" | "mug" | "magnet" | "poster" | "wide" | "cover", style: "blueprint" | "line" | "badge",
                bg: "#hex" (shirt colour), dark })
     -> { svg, w, h }   (print size: shirt 12×16 in, mug wrap 9×3.5 in, magnet 6×6 in, poster 24×32 in, wide/cover 10.8×8.4 in)
   ART.FORMS: steam, tank, diesel, cab, electric, highspeed, unit, tram; ART.STYLES; ART.label(form); ART.fromRow(catalogue row) */
function makeArt(FONT) {
  var CAP = 662, PI = Math.PI;
  var SIZE = { shirt: [1800, 2400, "12in", "16in"], mug: [2700, 1050, "9in", "3.5in"], magnet: [1800, 1800, "6in", "6in"], poster: [3600, 4800, "24in", "32in"], wide: [3240, 2520, "10.8in", "8.4in"], cover: [3240, 2520, "10.8in", "8.4in"] };
  var LABEL = { steam: "Steam locomotive", tank: "Tank locomotive", diesel: "Diesel locomotive", cab: "Diesel cab unit", electric: "Electric locomotive",
    highspeed: "High-speed train", unit: "Multiple unit", tram: "Tram" };
  var C = { ink: "#14202C", cream: "#F4EFE6", amber: "#F7A33C", rust: "#D9661A", navy: "#0E3A6E", navyGrid: "#24548A", paleBlue: "#DCEBFA", green: "#1E3B30" };

  function r1(v) { return Math.round(v * 10) / 10; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  function clean(s, n) { return String(s == null ? "" : s).replace(/[^\x20-\x7e°]/g, "").replace(/\s+/g, " ").trim().slice(0, n || 80); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function lum(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return 1; var v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; }

  // ------------------------------------------------------------------ the pen: strokes grouped by width, colour and fill
  function Pen() { this.els = []; }
  Pen.prototype.path = function (d, w, c, fill, evenodd) { if (d) this.els.push([d, r1(w), c || "none", fill || "none", !!evenodd]); return this; };
  Pen.prototype.line = function (x1, y1, x2, y2, w, c) { return this.path("M" + r1(x1) + " " + r1(y1) + "L" + r1(x2) + " " + r1(y2), w, c); };
  Pen.prototype.poly = function (pts, w, c, close, fill) {
    if (pts.length < 2) return this;
    var d = "M" + pts.map(function (p) { return r1(p[0]) + " " + r1(p[1]); }).join("L") + (close ? "Z" : "");
    return this.path(d, w, c, fill);
  };
  function circ(cx, cy, r) { return "M" + r1(cx - r) + " " + r1(cy) + "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(2 * r) + " 0a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-2 * r) + " 0Z"; }
  Pen.prototype.circle = function (cx, cy, r, w, c, fill) { return this.path(circ(cx, cy, r), w, c, fill); };
  Pen.prototype.ring = function (cx, cy, r1_, r2, fill) { return this.path(circ(cx, cy, r1_) + circ(cx, cy, r2), 0, "none", fill, true); };
  Pen.prototype.rect = function (x, y, w, h, sw, c, fill, rx) {
    if (!rx) return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], sw, c, true, fill);
    var d = "M" + r1(x + rx) + " " + r1(y) + "H" + r1(x + w - rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + w) + " " + r1(y + rx) + "V" + r1(y + h - rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + w - rx) + " " + r1(y + h) +
      "H" + r1(x + rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x) + " " + r1(y + h - rx) + "V" + r1(y + rx) + "A" + rx + " " + rx + " 0 0 1 " + r1(x + rx) + " " + r1(y) + "Z";
    return this.path(d, sw, c, fill);
  };
  Pen.prototype.star = function (cx, cy, r, fill) {
    var p = []; for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.42 : r; p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
    return this.poly(p, 0, "none", true, fill);
  };
  Pen.prototype.svg = function (W, H, wIn, hIn, bg) {
    var groups = [], last = null;
    this.els.forEach(function (e) {
      var k = e[1] + "|" + e[2] + "|" + e[3] + "|" + e[4];
      if (last && last.k === k) last.d += e[0]; else { last = { k: k, d: e[0], e: e }; groups.push(last); }
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + wIn + '" height="' + hIn + '" viewBox="0 0 ' + W + " " + H + '">' + (bg ? '<rect width="' + W + '" height="' + H + '" fill="' + bg + '"/>' : "") +
      '<g stroke-linecap="round" stroke-linejoin="round">' + groups.map(function (g) {
        var e = g.e; return '<path d="' + g.d + '" fill="' + e[3] + '"' + (e[4] ? ' fill-rule="evenodd"' : "") + (e[2] !== "none" && e[1] > 0 ? ' stroke="' + e[2] + '" stroke-width="' + e[1] + '"' : ' stroke="none"') + "/>";
      }).join("") + "</g></svg>";
  };

  // ------------------------------------------------------------------ lettering (Hershey stroke font, cap height = size)
  var GL = {};
  Object.keys(FONT).forEach(function (f) {
    GL[f] = {};
    Object.keys(FONT[f]).forEach(function (ch) {
      var g = FONT[f][ch], xs = [];
      var strokes = g[1] ? g[1].split(";").map(function (s) { var n = s.split(" ").map(Number), p = []; for (var i = 0; i + 1 < n.length; i += 2) { p.push([n[i], n[i + 1]]); xs.push(n[i]); } return p; }) : [];
      GL[f][ch] = { adv: g[0], strokes: strokes };
    });
  });
  function glyph(font, ch) { return GL[font][ch] || GL[font]["?"] || { adv: 400, strokes: [] }; }
  function deg(font) { return { adv: 330, strokes: [], deg: true }; }
  function measure(str, size, o) {
    var s = size / CAP, font = o.font || "sans", t = (o.track || 0) * size, w = 0;
    for (var i = 0; i < str.length; i++) w += (str[i] === "°" ? 330 : glyph(font, str[i]).adv) * s + (i ? t : 0);
    return w;
  }
  // draws str with its baseline at y; anchor start|middle|end; o.max shrinks it to fit; returns the width used
  Pen.prototype.text = function (str, x, y, size, o) {
    o = o || {}; str = clean(str, 120); if (!str) return 0;
    var font = o.font || "sans", w = measure(str, size, o);
    if (o.max && w > o.max) { size *= o.max / w; w = o.max; }
    var s = size / CAP, t = (o.track || 0) * size, cx = o.anchor === "middle" ? x - w / 2 : o.anchor === "end" ? x - w : x, d = "", sw = o.w || Math.max(1, size * 0.085);
    for (var i = 0; i < str.length; i++) {
      if (str[i] === "°") { d += circ(cx + 120 * s, y - 600 * s, 70 * s); cx += 330 * s + t; continue; }
      var g = glyph(font, str[i]);
      g.strokes.forEach(function (p) { d += "M" + p.map(function (q) { return r1(cx + q[0] * s) + " " + r1(y - q[1] * s); }).join("L"); });
      cx += g.adv * s + t;
    }
    this.path(d, sw, o.c || C.ink);
    return w;
  };
  // text around a circle: on top reading clockwise, or (bottom) along the bottom with the letters upright
  Pen.prototype.arcText = function (str, cx, cy, r, size, o) {
    o = o || {}; str = clean(str, 80); if (!str) return;
    var font = o.font || "sans", s = size / CAP, t = (o.track || 0) * size, w = measure(str, size, o), maxA = o.maxAngle || PI * 0.9;
    if (w / r > maxA) { var k = maxA * r / w; size *= k; s = size / CAP; t *= k; w *= k; }
    var bottom = !!o.bottom, rb = bottom ? r + size : r, span = w / rb, a0 = bottom ? PI / 2 + span / 2 : -PI / 2 - span / 2, cur = 0, d = "", sw = o.w || Math.max(1, size * 0.085);
    for (var i = 0; i < str.length; i++) {
      var g = str[i] === "°" ? { adv: 330, strokes: [] } : glyph(font, str[i]), adv = g.adv * s, ac = bottom ? a0 - (cur + adv / 2) / rb : a0 + (cur + adv / 2) / rb;
      var th = bottom ? ac - PI / 2 : ac + PI / 2, ct = Math.cos(th), st = Math.sin(th), gx = cx + rb * Math.cos(ac), gy = cy + rb * Math.sin(ac);
      g.strokes.forEach(function (p) { d += "M" + p.map(function (q) { var lx = q[0] * s - adv / 2, ly = -q[1] * s; return r1(gx + lx * ct - ly * st) + " " + r1(gy + lx * st + ly * ct); }).join("L"); });
      cur += adv + t;
    }
    this.path(d, sw, o.c || C.ink);
  };

  // ------------------------------------------------------------------ the trains, in elevation (side view) and end view
  // Each form is laid out in metres (x from the front, left; y up from the top of the rail), then fitted into a box.
  function Model(pen, ox, ry, s, w, c) { this.pen = pen; this.ox = ox; this.ry = ry; this.s = s; this.w = w; this.c = c; }
  Model.prototype.X = function (x) { return this.ox + x * this.s; };
  Model.prototype.Y = function (y) { return this.ry - y * this.s; };
  Model.prototype.P = function (x, y) { return r1(this.X(x)) + " " + r1(this.Y(y)); };
  Model.prototype.path = function (d, k, fill) { this.pen.path(d, this.w * (k || 1), this.c, fill); return this; };
  Model.prototype.line = function (x1, y1, x2, y2, k) { this.pen.line(this.X(x1), this.Y(y1), this.X(x2), this.Y(y2), this.w * (k || 1), this.c); return this; };
  Model.prototype.poly = function (pts, k, close) { var m = this; return this.path("M" + pts.map(function (p) { return m.P(p[0], p[1]); }).join("L") + (close ? "Z" : ""), k); };
  Model.prototype.rect = function (x, y, w, h, k, rx) { this.pen.rect(this.X(x), this.Y(y + h), w * this.s, h * this.s, this.w * (k || 1), this.c, null, rx ? r1(rx * this.s) : 0); return this; };
  Model.prototype.circle = function (x, y, r, k) { this.pen.circle(this.X(x), this.Y(y), r * this.s, this.w * (k || 1), this.c); return this; };
  // a box with each corner rounded on its own: r = [top left, top right, bottom right, bottom left] in metres
  Model.prototype.box = function (x0, y0, x1, y1, r, k) {
    var m = this, a = r[0], b = r[1], c = r[2], d = r[3], A = function (rr, x, y) { return rr ? "A" + r1(rr * m.s) + " " + r1(rr * m.s) + " 0 0 1 " + m.P(x, y) : "L" + m.P(x, y); };
    return this.path("M" + m.P(x0 + a, y1) + "L" + m.P(x1 - b, y1) + A(b, x1, y1 - b) + "L" + m.P(x1, y0 + c) + A(c, x1 - c, y0) + "L" + m.P(x0 + d, y0) + A(d, x0, y0 + d) + "L" + m.P(x0, y1 - a) + A(a, x0 + a, y1) + "Z", k);
  };
  // a wheel standing on the rail: tyre, rim, hub and spokes (or a plain disc); counterweight for steam drivers
  Model.prototype.wheel = function (x, r, o) {
    o = o || {}; var m = this, d = "";
    this.circle(x, r, r, 1.1); this.circle(x, r, r * 0.84, 0.6); this.circle(x, r, r * 0.17, 0.7);
    if (o.spokes) {
      var n = Math.max(8, Math.round(r * 16));
      for (var i = 0; i < n; i++) { var a = 2 * PI * i / n + 0.2; d += "M" + m.P(x + r * 0.17 * Math.cos(a), r + r * 0.17 * Math.sin(a)) + "L" + m.P(x + r * 0.84 * Math.cos(a), r + r * 0.84 * Math.sin(a)); }
      this.path(d, 0.4);
    } else if (r > 0.4) { this.circle(x, r, r * 0.55, 0.35); }
    if (o.weight) { var wa = o.angle + PI, p1 = [x + r * 0.8 * Math.cos(wa - 0.9), r + r * 0.8 * Math.sin(wa - 0.9)], p2 = [x + r * 0.8 * Math.cos(wa + 0.9), r + r * 0.8 * Math.sin(wa + 0.9)]; this.line(p1[0], p1[1], p2[0], p2[1], 0.8); }
  };
  // a bogie (truck): n axles about xc, its frame, springs and axle boxes
  Model.prototype.bogie = function (xc, n, r, pitch, o) {
    o = o || {}; var x0 = xc - pitch * (n - 1) / 2, i, m = this;
    for (i = 0; i < n; i++) this.wheel(x0 + i * pitch, r, { spokes: o.spokes });
    var fl = x0 - r * 1.05, fr = x0 + pitch * (n - 1) + r * 1.05, fy0 = r * 0.7, fy1 = r * 1.55;
    this.box(fl, fy0, fr, fy1, [0.12, 0.12, 0.25, 0.25], 0.9);
    for (i = 0; i < n; i++) this.rect(x0 + i * pitch - r * 0.3, r * 0.82, r * 0.6, r * 0.42, 0.5);
    var z = "", zx = xc - r * 0.4, zn = 6; for (i = 0; i <= zn; i++) z += (i ? "L" : "M") + m.P(zx + (i % 2 ? r * 0.8 : 0), fy1 + (o.springTop || 0.42) * i / zn);
    this.path(z, 0.5);
  };
  Model.prototype.coupler = function (x, dir, y) { y = y || 0.95; this.line(x, y, x + dir * 0.45, y, 1.4); this.rect(dir > 0 ? x + 0.3 : x - 0.55, y - 0.14, 0.25, 0.28, 0.8); };
  Model.prototype.buffer = function (x, dir) { var bx = dir > 0 ? x : x - 0.55; this.rect(bx, 0.98, 0.55, 0.22, 0.7); this.line(dir > 0 ? x + 0.55 : x - 0.55, 0.88, dir > 0 ? x + 0.55 : x - 0.55, 1.3, 1.2); };
  // a single-arm pantograph standing at x on a roof at roofY, reaching up to the wire (or raised a little)
  Model.prototype.panto = function (x, roofY, head, down) {
    this.rect(x - 0.75, roofY, 0.22, 0.22, 0.6); this.rect(x + 0.55, roofY, 0.22, 0.22, 0.6); this.line(x - 0.85, roofY + 0.24, x + 0.85, roofY + 0.24, 1);
    var hy = down ? roofY + 0.5 : head, by = roofY + 0.3, ex = x + (down ? 1.0 : 0.7), ey = down ? roofY + 0.42 : by + (hy - by) * 0.52, hx = x - (down ? 0.6 : 0.15);
    this.line(x - 0.6, by, ex, ey, 1.1); this.line(x - 0.45, by, ex - 0.08, ey - 0.05, 0.5); this.line(ex, ey, hx, hy - 0.12, 1);
    this.line(hx - 0.85, hy, hx + 0.85, hy, 1.3); this.line(hx - 0.85, hy, hx - 1.05, hy - 0.15, 0.8); this.line(hx + 0.85, hy, hx + 1.05, hy - 0.15, 0.8); this.line(hx, hy, hx, hy - 0.12, 0.8);
  };

  function wheelsOf(str, tank) {
    var m = /^(\d{1,2}(?:-\d{1,2}){2,3})/.exec(String(str || "")), p = (m ? m[1] : tank ? "0-6-0" : "4-6-2").split("-").map(Number);
    return { lead: p[0] >> 1, trail: p[p.length - 1] >> 1, groups: p.slice(1, -1).map(function (n) { return Math.max(1, n >> 1); }) };
  }
  var AMERICAS = /United States|Canada|Mexico/;
  function american(b) { return !b.country ? !/^(DB|DR|SNCF|SBB|LNER|GWR|LMS|SR|BR|British|Deutsche|Prussian|Bavarian|Saxon|kk|NS|SJ|NSB|VR|FS|RENFE|CP |PKP|CSD|MAV|JNR|Indian|Soviet)/i.test(b.operator + " " + b.name) : AMERICAS.test(b.country); }

  var FORM = {
    // ---- steam: a tender engine laid out from its wheel arrangement (Whyte notation); tank engines carry their water
    steam: function (b, tank) {
      var W = wheelsOf(b.wheels, tank), old = b.year && b.year < 1860, am = american(b), nd = W.groups.reduce(function (a, n) { return a + n; }, 0), big = Math.max.apply(null, W.groups);
      var rd = old ? 0.72 : big >= 5 ? 0.78 : big >= 4 ? 0.82 : big === 3 ? 0.9 : big === 2 ? 1.0 : 1.05;
      var cur = 1.25, leadX = [], trailX = [], drv = [], cyl = [], i, g;
      for (i = 0; i < W.lead; i++) leadX.push(cur + 0.45 + i * 1.05);
      if (W.lead) cur = leadX[W.lead - 1] + 0.45;
      var cyl0 = W.lead ? leadX[0] - 0.25 : cur, cyl1 = cyl0 + 1.55;
      cyl.push([cyl0, cyl1]); cur = Math.max(cur, cyl1 + 0.15);
      for (g = 0; g < W.groups.length; g++) {
        if (g) { var c0 = cur + 0.2; cyl.push([c0, c0 + 1.55]); cur = c0 + 1.7; }
        var grp = []; for (i = 0; i < W.groups[g]; i++) grp.push(cur + rd + i * (2 * rd + 0.18));
        drv.push(grp); cur = grp[grp.length - 1] + rd;
      }
      for (i = 0; i < W.trail; i++) trailX.push(cur + 0.5 + 0.55 + i * 1.25);
      var cab0 = W.trail ? trailX[0] - 0.9 : cur - rd * 0.6, cab1 = cab0 + (old ? 2.2 : 3.0);
      var cy = old ? 1.9 : Math.max(2.55, 2 * rd + 1.0), br = old ? 0.6 : nd >= 8 ? 1.0 : nd >= 4 ? 0.92 : 0.82, bx0 = am ? 0.85 : 0.55, yr = Math.min(cy - br * 0.7, 2 * rd + 0.12);
      var top = old ? 4.3 : 4.65, TL = tank ? 0 : old ? 4.2 : nd >= 6 ? 12.5 : nd >= 4 ? 10 : 7, tx0 = cab1 + 0.5, L = tank ? cab1 + 2.0 : tx0 + TL + 0.5;
      var ang = -0.55;
      return { L: L, H: top + 0.05, draw: function (M, o) {
        var d1 = o.detail > 1;
        // frame and front end
        M.line(0.5, 1.05, tank ? cab1 + 1.6 : cab1, 1.05, 1.4);
        if (am) { M.poly([[0.05, 0.15], [1.25, 0.15], [1.25, 1.3], [0.75, 1.3]], 1, true); if (d1) for (i = 1; i < 5; i++) M.line(0.05 + 0.24 * i * 0.5 + 0.06 * i, 0.15, 0.75 + 0.1 * i, 1.3, 0.4); M.coupler(0.75, -1, 0.95); }
        else { M.rect(0.45, 0.85, 0.35, 0.65, 1); M.buffer(0.45, -1); }
        // boiler, smokebox, chimney, domes, bands
        M.line(bx0, cy + br, cab0, cy + br, 1.2); M.line(bx0, cy - br, cab0, cy - br, 1);
        M.path("M" + M.P(bx0, cy - br) + "Q" + M.P(bx0 - 0.25, cy) + " " + M.P(bx0, cy + br), 1.2);
        M.line(bx0 + (old ? 0.6 : 1.6), cy - br, bx0 + (old ? 0.6 : 1.6), cy + br, 0.7);
        var sx = bx0 + (old ? 0.3 : 0.75); M.rect(sx, cy + br - 0.05, old ? 0.36 : 0.52, top - 0.2 - (cy + br - 0.05), 1); M.rect(sx - 0.08, top - 0.2, (old ? 0.36 : 0.52) + 0.16, 0.2, 1);
        if (!old) {
          [[0.36, 0.8, 0.38], [0.58, 1.0, 0.48]].forEach(function (dm) { var dx = bx0 + (cab0 - bx0) * dm[0]; M.path("M" + M.P(dx - dm[1] / 2, cy + br - 0.02) + "Q" + M.P(dx - dm[1] / 2, cy + br + dm[2]) + " " + M.P(dx, cy + br + dm[2]) + "Q" + M.P(dx + dm[1] / 2, cy + br + dm[2]) + " " + M.P(dx + dm[1] / 2, cy + br - 0.02), 1); });
          if (d1) { var bd = ""; for (var bxx = bx0 + 3.0; bxx < cab0 - 0.4; bxx += 1.5) bd += "M" + M.P(bxx, cy - br) + "L" + M.P(bxx, cy + br); M.path(bd, 0.4); }
          if (am) { M.rect(bx0 - 0.05, cy + br - 0.1, 0.5, 0.5, 0.9); M.circle(bx0 + 0.2, cy + br + 0.15, 0.13, 0.6); M.poly([[bx0 + (cab0 - bx0) * 0.22 - 0.2, cy + br], [bx0 + (cab0 - bx0) * 0.22 - 0.12, cy + br + 0.35], [bx0 + (cab0 - bx0) * 0.22 + 0.12, cy + br + 0.35], [bx0 + (cab0 - bx0) * 0.22 + 0.2, cy + br]], 0.7); }
        }
        // running board, firebox, cab
        M.line(bx0 + 0.2, yr, cab0, yr, 1.1); if (d1) M.line(bx0 + 0.2, yr - 0.16, cab0, yr - 0.16, 0.5);
        if (W.trail && !old) M.rect(cab0 - 1.7, 1.15, 1.7, cy - br - 1.15, 0.8);
        if (old) { M.line(cab0, yr, cab1, yr, 1.1); M.line(cab0 + 0.1, yr, cab0 + 0.1, 3.4, 0.9); M.line(cab1 - 0.1, yr, cab1 - 0.1, 3.4, 0.9); M.line(cab0 - 0.2, 3.4, cab1 + 0.2, 3.4, 1.1); }
        else {
          M.rect(cab0, yr, cab1 - cab0, top - 0.2 - yr, 1.1);
          M.path("M" + M.P(cab0 - 0.2, top - 0.2) + "Q" + M.P((cab0 + cab1) / 2, top + 0.05) + " " + M.P(cab1 + 0.2, top - 0.2), 1.1);
          M.rect(cab0 + 0.4, (yr + top) / 2 + 0.05, 1.0, 0.95, 0.8, 0.12);
          if (d1) M.line(cab1 - 0.9, yr, cab1 - 0.9, top - 0.6, 0.5);
        }
        // tank engines: side tank, bunker, rear buffers
        if (tank) {
          M.rect(bx0 + (old ? 0.8 : 1.6), yr, cab0 - bx0 - (old ? 0.8 : 1.6), cy + br * 0.45 - yr, 1);
          M.rect(cab1, yr, 1.5, Math.min(top - 1.1, cy + br * 0.5) - yr, 1);
          if (am) M.coupler(cab1 + 1.5, 1, 0.95); else { M.rect(cab1 + 1.5, 0.85, 0.3, 0.65, 1); M.buffer(cab1 + 1.8, 1); }
        }
        // cylinders and valve chests
        cyl.forEach(function (c) { M.rect(c[0], 0.72, c[1] - c[0], 0.85, 1.1, 0.12); M.rect(c[0] + 0.15, 1.57, c[1] - c[0] - 0.3, 0.38, 0.8); if (d1) M.line(c[0] + 0.35, 0.72, c[0] + 0.35, 1.57, 0.4); });
        // wheels and rods
        leadX.forEach(function (x) { M.wheel(x, 0.45, { spokes: d1 }); });
        trailX.forEach(function (x) { M.wheel(x, 0.55, { spokes: d1 }); });
        drv.forEach(function (grp, gi) {
          var pins = grp.map(function (x) { return [x + rd * 0.45 * Math.cos(ang), rd + rd * 0.45 * Math.sin(ang)]; });
          grp.forEach(function (x) { M.wheel(x, rd, { spokes: d1, weight: true, angle: ang }); });
          pins.forEach(function (p) { M.circle(p[0], p[1], 0.07, 0.8); });
          if (pins.length > 1) M.poly(pins, 1.7);
          var c = cyl[Math.min(gi, cyl.length - 1)], ch = [c[1] + 0.45, 1.15];
          M.line(c[1], 1.15, c[1] + 0.9, 1.15, 0.9); M.rect(ch[0] - 0.18, 1.02, 0.36, 0.26, 0.6);
          var tgt = pins[Math.min(1, pins.length - 1)]; M.line(ch[0], ch[1], tgt[0], tgt[1], 1.5);
        });
        // the tender
        if (!tank) {
          var tt = old ? 2.6 : 3.85;
          M.line(cab1, 1.0, tx0, 1.0, 1.2);
          M.rect(tx0, 1.25, TL, tt - 1.25, 1.1);
          if (!old) { M.line(tx0, tt - 0.25, tx0 + TL, tt - 0.25, 0.5); M.path("M" + M.P(tx0 + 0.3, tt) + "Q" + M.P(tx0 + TL * 0.3, tt + 0.6) + " " + M.P(tx0 + TL * 0.55, tt), 0.8); }
          var na = old ? 1 : nd >= 6 ? 3 : 2;
          if (old) { M.wheel(tx0 + TL * 0.25, 0.45, {}); M.wheel(tx0 + TL * 0.75, 0.45, {}); }
          else { M.bogie(tx0 + TL * 0.22, na, 0.45, 1.05, { spokes: false, springTop: 0.1 }); M.bogie(tx0 + TL * 0.78, na, 0.45, 1.05, { springTop: 0.1 }); }
          M.line(tx0, 1.12, tx0 + TL, 1.12, 1.2);
          if (am) M.coupler(tx0 + TL, 1, 0.95); else M.buffer(tx0 + TL, 1);
        }
        return { roof: top };
      } };
    },
    tank: function (b) { return FORM.steam(b, true); },

    // ---- diesel: an American hood unit (road switcher), or a full-width carbody engine elsewhere
    diesel: function (b) {
      var t = b.name + " " + b.builder, hood = AMERICAS.test(b.country) || /\bEMD\b|\bGE\b|ALCO|\bGP\d|\bSD\d|\bRS-?\d|Baldwin|\bMLW\b|\bU\d\d|Dash|Electro-Motive|General Electric|American Locomotive/i.test(t);
      if (!hood) return FORM.electric(b, true);
      var dd = /dda40|dd35|u50|c855/i.test(b.name), six = dd || /\bSD\d|\bC\d\d|\bC-\d|AC\d|ES44|Dash 9|\bU\d\dC|six|Co-Co/i.test(b.name), n = dd ? 4 : six ? 3 : 2;
      var L = dd ? 30 : six ? 21 : 17.5, deck = 1.75, ch = 5.9, top = 4.55;
      return { L: L, H: top + 0.25, draw: function (M, o) {
        var d1 = o.detail > 1, i;
        M.rect(0.35, 1.35, L - 0.7, deck - 1.35, 1.2);
        M.poly([[0.35, 1.35], [0.15, 0.4], [1.0, 0.4], [1.2, 1.35]], 0.8); M.poly([[L - 0.35, 1.35], [L - 0.15, 0.4], [L - 1.0, 0.4], [L - 1.2, 1.35]], 0.8);
        M.coupler(0.25, -1, 0.95); M.coupler(L - 0.25, 1, 0.95);
        M.box(1.0, deck, 3.2, 3.35, [0.25, 0.25, 0, 0], 1); M.rect(1.3, 3.35, 0.4, 0.22, 0.7);
        M.rect(3.2, deck, 2.7, top - deck, 1.1); M.rect(3.45, 3.25, 0.95, 0.85, 0.7, 0.08); M.rect(4.7, 3.25, 0.95, 0.85, 0.7, 0.08);
        M.line(3.2, top - 0.05, 3.2, top + 0.2, 0.6); M.poly([[4.0, top], [4.0, top + 0.22], [4.6, top + 0.22]], 0.6);
        M.box(ch, deck, L - 0.9, 3.95, [0.18, 0.18, 0, 0], 1.1);
        if (d1) { var dr = ""; for (var x = ch + 1.1; x < L - 4.8; x += 1.1) dr += "M" + M.P(x, deck + 0.15) + "L" + M.P(x, 3.8); M.path(dr, 0.4); }
        M.rect(L - 4.6, 3.0, 3.4, 0.8, 0.7); var gr = ""; for (var gx = L - 4.45; gx < L - 1.3; gx += 0.22) gr += "M" + M.P(gx, 3.05) + "L" + M.P(gx, 3.75); M.path(gr, 0.35);
        M.rect(ch + (L - ch) * 0.42, 3.95, (L - ch) * 0.16, 0.25, 0.8); M.rect(ch + 1.4, 3.95, 0.35, 0.3, 0.7);
        var hr = ""; [[0.5, 3.1], [ch + 0.2, L - 0.5]].forEach(function (s) { hr += "M" + M.P(s[0], deck + 1.0) + "L" + M.P(s[1], deck + 1.0); for (var x = s[0]; x <= s[1] + 0.01; x += Math.max(0.8, (s[1] - s[0]) / Math.max(1, Math.round((s[1] - s[0]) / 1.5)))) hr += "M" + M.P(x, deck) + "L" + M.P(x, deck + 1.0); });
        M.path(hr, 0.45);
        var pitch = n === 2 ? 2.7 : n === 3 ? 2.0 : 1.75;
        M.bogie(L * 0.22, n, 0.52, pitch); M.bogie(L * 0.78, n, 0.52, pitch);
        M.rect(L * 0.36, 0.55, L * 0.28, 0.8, 1, 0.3);
        if (d1) for (i = 0; i < 3; i++) M.line(0.55 + i * 0.12, 0.45 + i * 0.3, 0.75 + i * 0.12, 0.45 + i * 0.3, 0.4);
        return { roof: top };
      } };
    },

    // ---- the streamlined "bulldog nose" cab unit (EMD F and E units and their cousins)
    cab: function (b) {
      var e = /E-unit|\bE\d\b|\bE\d[A-B]?\b/i.test(b.name), L = e ? 21.5 : 15.5, n = e ? 3 : 2, top = 4.5, bot = 1.25;
      return { L: L, H: top + 0.1, draw: function (M, o) {
        var d1 = o.detail > 1;
        M.path("M" + M.P(0.45, bot) + "C" + M.P(0.0, 2.3) + " " + M.P(0.45, 3.2) + " " + M.P(2.0, 3.6) + "L" + M.P(3.1, top) + "L" + M.P(L - 0.6, top) + "Q" + M.P(L - 0.15, top) + " " + M.P(L - 0.15, top - 0.5) + "L" + M.P(L - 0.15, bot) + "Z", 1.2);
        M.line(0.6, 0.95, L - 0.3, 0.95, 0.8); M.line(0.45, bot, 0.6, 0.95, 0.8); M.line(L - 0.15, bot, L - 0.3, 0.95, 0.8);
        M.poly([[2.05, 3.62], [2.95, 4.36], [3.6, 4.36], [3.6, 3.62]], 0.8, true);
        M.circle(0.75, 2.95, 0.22, 0.8); M.rect(3.9, 1.45, 0.75, 2.4, 0.7);
        [0.38, 0.55, 0.72].forEach(function (f) { M.circle(L * f + (e ? 0 : 0.6), 3.35, 0.28, 0.8); });
        M.rect(5.6, 3.85, L - 6.8, 0.45, 0.7); if (d1) { var g = ""; for (var x = 5.8; x < L - 1.3; x += 0.25) g += "M" + M.P(x, 3.9) + "L" + M.P(x, 4.25); M.path(g, 0.3); }
        M.line(0.9, 2.15, L - 0.15, 2.15, 0.5);
        M.coupler(0.4, -1, 0.95); M.coupler(L - 0.15, 1, 0.95);
        M.bogie(3.7, n, 0.5, n === 2 ? 2.75 : 1.95); M.bogie(L - 3.7, n, 0.5, n === 2 ? 2.75 : 1.95);
        return { roof: top };
      } };
    },

    // ---- electric locomotive (and, with diesel true, a full-width diesel): a box body with sloped cab ends
    electric: function (b, diesel) {
      var co = /\bCo|6\/6|VL8|VL10|VL11|Iore|Class 9[0-2]|\bE\.?6[0-9]{2}|Class 47|M62|V 200|Rc\b|Dm\b|Ae 6/i.test(b.name), gg = /GG1/.test(b.name), eu = !american(b);
      var L = gg ? 24 : co ? 20.5 : 18.5, top = 4.05, bot = 1.4;
      return { L: L, H: top + (diesel ? 0.35 : 0.5), panto: diesel ? [] : [L * 0.24, L * 0.76], draw: function (M, o) {
        var d1 = o.detail > 1, i;
        if (gg) {
          M.path("M" + M.P(0.4, bot) + "L" + M.P(0.4, 2.0) + "Q" + M.P(0.5, 3.3) + " " + M.P(5.5, 3.45) + "L" + M.P(9.2, 3.45) + "L" + M.P(9.2, top) + "L" + M.P(L - 9.2, top) + "L" + M.P(L - 9.2, 3.45) + "L" + M.P(L - 5.5, 3.45) + "Q" + M.P(L - 0.5, 3.3) + " " + M.P(L - 0.4, 2.0) + "L" + M.P(L - 0.4, bot) + "Z", 1.2);
          M.rect(9.6, 2.7, 0.9, 0.85, 0.7, 0.1); M.rect(L - 10.5, 2.7, 0.9, 0.85, 0.7, 0.1);
          if (d1) { var st = ""; for (i = 0; i < 5; i++) st += "M" + M.P(1.4 + i * 0.2, 1.75 + i * 0.05) + "L" + M.P(8.8, 1.75 + i * 0.05); M.path(st, 0.3); }
          [3.3, 7.6, L - 7.6, L - 3.3].forEach(function (x, k) { M.bogie(x, k % 3 === 0 ? 1 : 3, k % 3 === 0 ? 0.45 : 0.72, 1.85); });
          M.coupler(0.4, -1, 0.95); M.coupler(L - 0.4, 1, 0.95);
          return { roof: top };
        }
        M.poly([[0.3, bot], [0.3, 2.6], [0.95, top], [L - 0.95, top], [L - 0.3, 2.6], [L - 0.3, bot]], 1.2, true);
        M.line(0.55, bot - 0.25, L - 0.55, bot - 0.25, 0.8); M.line(0.3, bot, 0.55, bot - 0.25, 0.7); M.line(L - 0.3, bot, L - 0.55, bot - 0.25, 0.7);
        [[0.62, 1], [L - 0.62, -1]].forEach(function (c) {
          var x = c[0], s = c[1];
          M.poly([[x, 2.75], [x + s * 0.48, 3.75], [x + s * 1.05, 3.75], [x + s * 1.05, 2.75]], 0.7, true);
          M.rect(s > 0 ? x + 1.25 : x - 2.0, 1.6, 0.75, 2.05, 0.7, 0.06);
        });
        var gx0 = 3.4, gx1 = L - 3.4, np = Math.max(3, Math.round((gx1 - gx0) / 1.6)), pw = (gx1 - gx0) / np;
        for (i = 0; i < np; i++) { M.rect(gx0 + i * pw + 0.08, 2.75, pw - 0.16, 0.85, 0.6); if (d1) { var lv = ""; for (var k = 1; k < 5; k++) lv += "M" + M.P(gx0 + i * pw + 0.2, 2.75 + 0.17 * k) + "L" + M.P(gx0 + (i + 1) * pw - 0.2, 2.75 + 0.17 * k); M.path(lv, 0.3); } }
        M.line(0.3, 2.2, L - 0.3, 2.2, 0.5);
        if (diesel) { M.rect(L * 0.42, top, 0.6, 0.25, 0.7); M.rect(L * 0.55, top, 1.3, 0.18, 0.7); M.rect(L * 0.3, top, 1.3, 0.18, 0.7); }
        else { M.rect(L * 0.4, top, L * 0.2, 0.25, 0.8); }
        var n = co ? 3 : 2, pitch = co ? 1.9 : 2.8;
        M.bogie(L * 0.25, n, 0.6, pitch); M.bogie(L * 0.75, n, 0.6, pitch);
        if (eu) { M.buffer(0.3, -1); M.buffer(L - 0.3, 1); } else { M.coupler(0.3, -1, 0.95); M.coupler(L - 0.3, 1, 0.95); }
        return { roof: top };
      } };
    },

    // ---- high-speed train: the leading car with its long nose, and part of the second car (cut with a break line)
    highspeed: function (b) {
      var nm = b.name, mag = /maglev|L0 Series|Transrapid/i.test(nm), bullet = /^0 Series|\b0 series/i.test(nm), long = /L0|E5|E6|E7|H5|N700|500 Series|700 Series|ALFA|E2|Fastech/i.test(nm);
      var Ln = bullet ? 4.8 : long ? 11 : 8, car = 26, L = car + 0.6 + 5.5, top = 3.65, bot = mag ? 0.45 : 0.85;
      return { L: L, H: top + 0.4, panto: mag ? [] : [car - 6], draw: function (M, o) {
        var d1 = o.detail > 1;
        var nose = bullet ? "C" + M.P(0.0, 2.6) + " " + M.P(Ln * 0.35, top) + " " + M.P(Ln, top) : "C" + M.P(Ln * 0.08, 2.3) + " " + M.P(Ln * 0.5, top) + " " + M.P(Ln + 0.5, top);
        M.path("M" + M.P(0.0, bot + 0.35) + nose + "L" + M.P(car, top) + "L" + M.P(car, bot) + "L" + M.P(Ln * 0.3, bot) + "Q" + M.P(0.05, bot) + " " + M.P(0.0, bot + 0.35), 1.2);
        if (bullet) { M.poly([[Ln * 0.18, 2.75], [Ln * 0.5, 3.4], [Ln * 0.95, 3.5], [Ln * 0.95, 2.75]], 0.8, true); M.circle(0.35, 1.7, 0.2, 0.7); }
        else { M.poly([[Ln * 0.42, 2.85], [Ln * 0.66, 3.42], [Ln * 0.92, 3.52], [Ln * 0.84, 2.85]], 0.8, true); M.line(Ln * 0.04, 1.4, Ln * 0.35, 1.4, 0.6); }
        M.line(Ln * 0.12, 1.75, car, 1.75, 0.6); M.line(Ln * 0.2, 1.95, car, 1.95, 0.4);
        M.rect(Ln + 0.4, bot + 0.15, 0.8, 2.3, 0.7, 0.06);
        var wx = Ln + 1.8, ws = ""; M.rect(wx, 2.3, car - 1.2 - wx, 0.6, 0.7, 0.2);
        for (var x = wx + 1.25; x < car - 1.3; x += 1.25) ws += "M" + M.P(x, 2.3) + "L" + M.P(x, 2.9); M.path(ws, 0.4);
        M.rect(car, bot + 0.35, 0.6, 2.4, 0.7);
        var c2 = car + 0.6; M.line(c2, top, L, top, 1.2); M.line(c2, bot, L, bot, 1.2); M.line(c2, top, c2, bot, 1.2);
        M.rect(c2 + 0.8, bot + 0.15, 0.8, 2.3, 0.7, 0.06); M.line(c2, 1.75, L, 1.75, 0.6);
        var w2 = ""; M.line(c2 + 2.2, 2.3, L, 2.3, 0.7); M.line(c2 + 2.2, 2.9, L, 2.9, 0.7); M.line(c2 + 2.2, 2.3, c2 + 2.2, 2.9, 0.7);
        for (x = c2 + 3.45; x < L; x += 1.25) w2 += "M" + M.P(x, 2.3) + "L" + M.P(x, 2.9); M.path(w2, 0.4);
        M.poly([[L, bot - 0.1], [L, 1.9], [L - 0.25, 2.1], [L + 0.25, 2.35], [L, 2.55], [L, top + 0.1]], 0.8);
        if (!mag) { M.bogie(Math.max(Ln * 0.62, 4.2), 2, 0.46, 2.5); M.bogie(car - 2.9, 2, 0.46, 2.5); M.bogie(c2 + 2.9, 2, 0.46, 2.5); }
        else { M.line(0.6, 0.18, L, 0.18, 0.8); }
        return { roof: top };
      } };
    },

    // ---- multiple unit (commuter, regional, metro): the leading car and part of the next
    unit: function (b) {
      var metro = /metro|underground|subway|stock\b|rapid transit|\bS-?Bahn/i.test(b.name), car = 20, L = car + 0.6 + 5.5, top = metro ? 3.6 : 3.95, bot = metro ? 0.95 : 1.1;
      return { L: L, H: top + 0.3, panto: b.e && !metro ? [car - 5.5] : [], draw: function (M, o) {
        var d1 = o.detail > 1, i;
        M.path("M" + M.P(0.15, bot) + "L" + M.P(0.15, top - 0.8) + "Q" + M.P(0.2, top) + " " + M.P(0.9, top) + "L" + M.P(car, top) + "L" + M.P(car, bot) + "Z", 1.2);
        M.poly([[0.3, top - 1.35], [0.3, top - 0.85], [0.55, top - 0.25], [1.25, top - 0.25], [1.25, top - 1.35]], 0.7, true);
        M.circle(0.45, bot + 0.45, 0.13, 0.6);
        function car_(x0, x1, cut) {
          var doors = cut ? [x0 + 3.2] : [x0 + (x1 - x0) * 0.27, x0 + (x1 - x0) * 0.7], k;
          doors.forEach(function (dx) { M.rect(dx - 0.7, bot + 0.08, 1.4, top - bot - 0.6, 0.8, 0.05); M.line(dx, bot + 0.08, dx, top - 0.52, 0.5); M.rect(dx - 0.55, bot + 1.35, 0.4, 0.9, 0.4); M.rect(dx + 0.15, bot + 1.35, 0.4, 0.9, 0.4); });
          var y0 = bot + 1.3, y1 = top - 0.65, xs = [x0 + 1.6].concat(doors.map(function (d) { return d - 0.95; })), xe = doors.map(function (d) { return d + 0.95; }).concat([x1 - 0.6]);
          var spans = [[x0 + 1.6, doors[0] - 0.95]]; for (k = 0; k < doors.length; k++) spans.push([doors[k] + 0.95, k + 1 < doors.length ? doors[k + 1] - 0.95 : x1 - (cut ? 0 : 0.6)]);
          spans.forEach(function (sp) { var n = Math.max(1, Math.round((sp[1] - sp[0]) / 1.7)), ww = (sp[1] - sp[0]) / n; for (var j = 0; j < n; j++) M.rect(sp[0] + j * ww + 0.12, y0, ww - 0.24, y1 - y0, 0.6, 0.12); });
          return xs.concat(xe);
        }
        car_(0.15, car, false);
        var c2 = car + 0.6; M.line(c2, top, L, top, 1.2); M.line(c2, bot, L, bot, 1.2); M.line(c2, top, c2, bot, 1.2); car_(c2, L + 3, true);
        M.rect(car, bot + 0.3, 0.6, top - bot - 0.7, 0.7);
        M.poly([[L, bot - 0.1], [L, 1.9], [L - 0.25, 2.1], [L + 0.25, 2.35], [L, 2.55], [L, top + 0.1]], 0.8);
        if (d1) for (i = 0; i < 3; i++) M.rect(6.0 + i * 2.8, bot - 0.42, 2.3, 0.38, 0.5);
        M.bogie(2.9, 2, 0.43, 2.4); M.bogie(car - 2.9, 2, 0.43, 2.4); M.bogie(c2 + 2.9, 2, 0.43, 2.4);
        M.coupler(0.15, -1, 0.9);
        return { roof: top };
      } };
    },

    // ---- tram (streetcar): one car, or two or three articulated sections, with rounded ends and a pantograph
    tram: function (b) {
      var nm = b.name, old = /tatra|pcc|\bT[1-6]|KT8|\bK[1-5]\b/i.test(nm) || (b.year && b.year < 1985);
      var ns = /KT4|KT8|\bK2\b|articulated/i.test(nm) ? 2 : /citadis|combino|flexity|low-floor|variobahn|avenio|15 ?T|forcity|urbos|incentro/i.test(nm) ? 3 : 1;
      var sec = ns === 1 ? 14.5 : ns === 2 ? 10.5 : 9.5, L = sec * ns + 0.3 * (ns - 1), top = 3.3, bot = old ? 0.95 : 0.55;
      var pan = ns === 1 ? L / 2 : ns === 2 ? sec + 0.15 : sec * 1.5 + 0.3;
      return { L: L, H: top + 0.35, panto: [pan], draw: function (M, o) {
        var d1 = o.detail > 1;
        for (var s = 0; s < ns; s++) {
          var x0 = s * (sec + 0.3), x1 = x0 + sec, first = s === 0, last = s === ns - 1;
          M.box(x0, bot, x1, top, [first ? 0.6 : 0, last ? 0.6 : 0, last ? 0.25 : 0, first ? 0.25 : 0], 1.2);
          M.line(x0 + (first ? 0.2 : 0), 1.6, x1 - (last ? 0.2 : 0), 1.6, 0.5);
          var wy0 = 1.85, wy1 = 2.85, doors = ns === 1 ? [x0 + 2.0, x0 + sec / 2, x1 - 2.0] : [x0 + sec * (first ? 0.62 : last ? 0.38 : 0.5)];
          doors.forEach(function (dx) { M.rect(dx - 0.65, bot + 0.05, 1.3, top - bot - 0.55, 0.8, 0.05); M.line(dx, bot + 0.05, dx, top - 0.5, 0.45); });
          var edges = [x0 + (first ? 1.0 : 0.3)]; doors.forEach(function (dx) { edges.push(dx - 0.8); edges.push(dx + 0.8); }); edges.push(x1 - (last ? 1.0 : 0.3));
          for (var k = 0; k + 1 < edges.length; k += 2) { var a = edges[k], z = edges[k + 1], n = Math.max(1, Math.round((z - a) / 1.3)), ww = (z - a) / n; for (var j = 0; j < n; j++) M.rect(a + j * ww + 0.08, wy0, ww - 0.16, wy1 - wy0, 0.6, 0.1); }
          if (first) { M.poly([[x0 + 0.12, 1.8], [x0 + 0.12, 2.7], [x0 + 0.45, 3.05], [x0 + 0.85, 3.05], [x0 + 0.85, 1.8]], 0.6, true); M.circle(x0 + 0.3, bot + 0.45, 0.12, 0.6); }
          if (last && ns > 1) M.circle(x1 - 0.3, bot + 0.45, 0.12, 0.6);
          if (s < ns - 1) M.rect(x1, bot + 0.3, 0.3, top - bot - 0.6, 0.6);
          if (d1 && !(ns > 1 && s === 1 && ns === 3)) M.rect(x0 + sec * 0.3, top, sec * 0.25, 0.2, 0.6);
        }
        var r = old ? 0.34 : 0.3;
        if (ns === 1) { M.bogie(3.2, 2, r, 1.9); M.bogie(L - 3.2, 2, r, 1.9); }
        else if (ns === 2) { M.bogie(3.0, 2, r, 1.8); M.bogie(sec + 0.15, 2, r, 1.8); M.bogie(L - 3.0, 2, r, 1.8); }
        else { M.bogie(sec * 0.5, 2, r, 1.8); M.bogie(L - sec * 0.5, 2, r, 1.8); }
        return { roof: top };
      } };
    }
  };
  function layout(b) { var f = FORM[b.form] || FORM.diesel; return f(b); }

  // the track under the train: rail, sleepers and ballast across the whole box
  function track(pen, x0, x1, ry, s, w, c, detail) {
    pen.line(x0, ry, x1, ry, w * 1.3, c); pen.line(x0, ry + 0.16 * s, x1, ry + 0.16 * s, w * 0.6, c);
    var d = "", step = 0.65 * s; for (var x = x0 + step / 2; x < x1; x += step) d += "M" + r1(x - 0.13 * s) + " " + r1(ry + 0.17 * s) + "h" + r1(0.26 * s) + "v" + r1(0.17 * s) + "h" + r1(-0.26 * s) + "Z";
    pen.path(d, w * 0.45, c);
    pen.line(x0 - 0.3 * s, ry + 0.34 * s, x1 + 0.3 * s, ry + 0.34 * s, w * 0.9, c);
    if (detail > 1) { var g = ""; for (x = x0 + 0.4 * s; x < x1; x += 0.9 * s) g += "M" + r1(x) + " " + r1(ry + 0.42 * s) + "l" + r1(-0.22 * s) + " " + r1(0.22 * s); pen.path(g, w * 0.4, c); }
  }
  // overhead line: messenger and contact wires with droppers, held by a mast at each end
  function catenary(pen, x0, x1, ry, s, w, c, h) {
    var yc = ry - h * s, ym = ry - (h + 0.95) * s, d = "";
    pen.line(x0, yc, x1, yc, w * 0.7, c);
    pen.path("M" + r1(x0) + " " + r1(ym) + "Q" + r1((x0 + x1) / 2) + " " + r1(yc - 0.15 * s) + " " + r1(x1) + " " + r1(ym), w * 0.6, c);
    for (var x = x0 + 2.5 * s; x < x1 - s; x += 2.5 * s) { var u = (x - x0) / (x1 - x0), yy = ym + (yc - 0.15 * s - ym) * 4 * u * (1 - u) * 0.5 * 2; d += "M" + r1(x) + " " + r1(yy) + "L" + r1(x) + " " + r1(yc); }
    pen.path(d, w * 0.35, c);
    [x0, x1].forEach(function (mx, k) { pen.line(mx, ry + 0.3 * s, mx, ym - 0.7 * s, w * 1.2, c); pen.line(mx, ym - 0.3 * s, mx + (k ? -1 : 1) * 1.4 * s, ym - 0.3 * s, w * 0.8, c); pen.line(mx, yc + 0.4 * s, mx + (k ? -1 : 1) * 1.4 * s, yc, w * 0.6, c); });
  }
  // draws the train fitted into box; returns where it went
  function drawTrain(pen, b, box, o) {
    var G = layout(b), wired = (G.panto || []).length && o.wire !== false, below = 0.62, s = Math.min(box.w / (G.L + 1.2), box.h / (G.H + below));
    var catH = b.form === "tram" ? 5.6 : 5.75, withWire = wired && (catH + 1.0 + below) * s <= box.h;
    var tot = ((withWire ? catH + 1.7 : G.H) + below) * s, top = box.y + (box.h - tot) / 2, ry = top + (withWire ? catH + 1.7 : G.H) * s, ox = box.x + (box.w - G.L * s) / 2;
    track(pen, box.x, box.x + box.w, ry, s, o.w, o.c, o.detail);
    if (withWire) catenary(pen, box.x + 0.4 * s, box.x + box.w - 0.4 * s, ry, s, o.w, o.c, catH);
    var M = new Model(pen, ox, ry, s, o.w, o.c), r = G.draw(M, o);
    (G.panto || []).forEach(function (x, i) { M.panto(x, r.roof, withWire ? catH : r.roof + 0.55, i > 0); });
    return { from: ox, to: ox + G.L * s, rail: ry, top: ry - (withWire ? catH + 1.7 : G.H) * s, bottom: ry + below * s, s: s };
  }

  // ---- the end view (front elevation), for the blueprint style
  function endView(pen, b, box, o) {
    var f = b.form, steam = f === "steam" || f === "tank", H = steam ? 4.7 : f === "tram" ? 3.4 : f === "highspeed" ? 3.7 : f === "unit" ? 4.0 : 4.6, half = f === "tram" ? 1.2 : 1.5;
    var s = Math.min(box.w / 4.0, box.h / (H + 1.2)), ry = box.y + (box.h + (H + 0.6) * s) / 2 - 0.6 * s, cx = box.x + box.w / 2, M = new Model(pen, cx, ry, s, o.w, o.c), am = american(b);
    pen.line(box.x + 0.1 * s, ry + 0.34 * s, box.x + box.w - 0.1 * s, ry + 0.34 * s, o.w * 0.9, o.c);
    [-0.72, 0.72].forEach(function (x) { M.rect(x - 0.04, -0.16, 0.08, 0.16, 0.8); M.rect(x - 0.13, -0.2, 0.26, 0.04, 0.6); });
    M.rect(-1.25, -0.34, 2.5, 0.14, 0.5);
    if (steam) {
      var cy = 2.7, br = 0.95;
      M.box(-1.45, 2.2, 1.45, 4.45, [0.5, 0.5, 0, 0], 0.8);
      M.circle(0, cy, br, 1.2); M.circle(0, cy, br * 0.78, 0.8); M.line(-0.25, cy, 0.25, cy, 0.8); M.line(0, cy - 0.25, 0, cy + 0.25, 0.8);
      M.rect(-0.28, cy + br - 0.05, 0.56, 4.5 - (cy + br), 1); M.rect(-0.36, 4.35, 0.72, 0.2, 1);
      M.rect(-1.4, 0.95, 2.8, 0.5, 1); [-1.25, 1.25].forEach(function (x) { M.circle(x, 1.2, 0.38, 1); });
      if (am) { M.poly([[-1.3, 0.95], [-0.9, 0.15], [0.9, 0.15], [1.3, 0.95]], 0.9, true); M.rect(-0.28, cy + br - 0.15, 0.56, 0.5, 0.8); M.circle(0, cy + br + 0.1, 0.14, 0.6); }
      else { [-1.0, 1.0].forEach(function (x) { M.circle(x, 1.15, 0.2, 0.9); }); }
      [-0.72, 0.72].forEach(function (x) { M.rect(x - 0.07, 0, 0.14, 0.9, 0.7); });
      return;
    }
    var bot = f === "tram" ? 0.7 : f === "highspeed" ? 0.85 : f === "unit" ? 1.1 : 1.4, roof = H - 0.15;
    if (f === "diesel" && am) {
      M.rect(-1.55, 1.35, 3.1, 0.4, 1); M.box(-1.45, 1.75, 1.45, 4.55, [0.15, 0.15, 0, 0], 1.1); M.box(-0.9, 1.75, 0.9, 3.35, [0.25, 0.25, 0, 0], 1);
      M.rect(-1.3, 3.5, 1.05, 0.8, 0.7, 0.08); M.rect(0.25, 3.5, 1.05, 0.8, 0.7, 0.08); M.circle(-0.25, 3.05, 0.11, 0.6); M.circle(0.25, 3.05, 0.11, 0.6);
      M.poly([[-1.5, 1.35], [-1.3, 0.4], [1.3, 0.4], [1.5, 1.35]], 0.9, true); M.rect(-0.18, 0.75, 0.36, 0.35, 0.8);
      [-1.2, 1.2].forEach(function (x) { M.line(x, 1.75, x, 2.75, 0.5); }); return;
    }
    if (f === "highspeed") {
      M.path("M" + M.P(-1.45, bot) + "L" + M.P(-1.5, 2.6) + "Q" + M.P(-1.45, roof) + " " + M.P(0, roof) + "Q" + M.P(1.45, roof) + " " + M.P(1.5, 2.6) + "L" + M.P(1.45, bot) + "Z", 1.2);
      M.path("M" + M.P(-1.15, 2.75) + "Q" + M.P(0, 3.55) + " " + M.P(1.15, 2.75) + "Q" + M.P(0, 2.45) + " " + M.P(-1.15, 2.75) + "Z", 0.8);
      M.poly([[-1.2, 1.45], [-0.6, 1.3]], 0.9); M.poly([[1.2, 1.45], [0.6, 1.3]], 0.9); M.path("M" + M.P(-0.9, bot) + "Q" + M.P(0, 0.35) + " " + M.P(0.9, bot), 0.8);
    } else {
      M.box(-half, bot, half, roof, [0.45, 0.45, 0.1, 0.1], 1.2);
      var wy0 = f === "tram" ? 1.75 : f === "unit" ? 2.4 : 2.65, wy1 = roof - 0.35;
      if (f === "cab") { M.rect(-1.2, 3.55, 1.0, 0.65, 0.8, 0.1); M.rect(0.2, 3.55, 1.0, 0.65, 0.8, 0.1); M.circle(0, 2.95, 0.28, 0.8); M.rect(-0.4, 3.35, 0.8, 0.18, 0.5); }
      else if (f === "electric" || f === "diesel") { M.rect(-1.25, wy0, 1.15, wy1 - wy0, 0.8, 0.08); M.rect(0.1, wy0, 1.15, wy1 - wy0, 0.8, 0.08); }
      else M.rect(-half + 0.2, wy0, 2 * half - 0.4, wy1 - wy0, 0.8, 0.12);
      if (f === "unit" || f === "tram") M.rect(-0.45, roof - 0.32, 0.9, 0.22, 0.5);
      [-1, 1].forEach(function (k) { M.circle(k * (half - 0.35), bot + 0.5, 0.12, 0.7); M.circle(k * (half - 0.35), wy1 + 0.15, 0.07, 0.6); });
      if (f === "electric" && !american(b)) [-1.05, 1.05].forEach(function (x) { M.circle(x, 1.15, 0.22, 0.9); });
      else M.rect(-0.18, f === "tram" ? 0.5 : 0.75, 0.36, 0.35, 0.8);
      if (f !== "tram") M.poly([[-half + 0.1, bot], [-half + 0.4, 0.3], [half - 0.4, 0.3], [half - 0.1, bot]], 0.7);
    }
    if (f === "electric" || f === "highspeed" || f === "tram" || (f === "unit" && b.e)) {
      var py = roof + 0.15; M.rect(-0.5, roof, 1.0, 0.15, 0.6); M.poly([[-0.4, py], [0, py + 0.7], [0.4, py]], 0.8); M.line(-0.8, py + 0.75, 0.8, py + 0.75, 1.1);
    }
  }

  // ------------------------------------------------------------------ words about the train
  function placeText(b) { return [b.operator, b.place, b.country].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(", ").toUpperCase(); }
  function kmh(b) { return b.speed ? b.speed + " KM/H" : ""; }
  function hero(b) { return b.wheels || kmh(b) || (b.year ? String(b.year) : ""); }
  function builtBy(b) { return b.builder ? "BUILT BY " + b.builder.toUpperCase() : ""; }
  function drawingNo(b) { return "OT-" + (hash(b.key || b.name) % 1679616).toString(36).toUpperCase().padStart(4, "0"); }
  function dimLabel(b) { return b.speed ? "TOP SPEED " + b.speed + " KM/H  ·  " + Math.round(b.speed / 1.609) + " MPH" : b.wheels ? "WHEEL ARRANGEMENT " + b.wheels : "GENERAL ARRANGEMENT, NOT TO SCALE"; }
  function cells(b, label) {
    var c = [["TYPE", label.replace(" LOCOMOTIVE", "").replace(" TRAIN", "")], ["BUILT", b.year ? String(b.year) : "-"]];
    c.push(b.wheels ? ["WHEELS", b.wheels] : b.speed ? ["TOP SPEED", kmh(b)] : ["COUNTRY", (b.country || "-").toUpperCase()]);
    return c;
  }
  function wrap(str, max) {
    var words = String(str).split(" "), lines = [""];
    words.forEach(function (wd) { var l = lines[lines.length - 1]; if (l && (l + " " + wd).length > max) lines.push(wd); else lines[lines.length - 1] = l ? l + " " + wd : wd; });
    return lines.slice(0, 3);
  }
  function dimension(pen, x0, x1, y, size, c, w, label) {
    pen.line(x0, y, x1, y, w * 0.6, c);
    pen.line(x0, y - size * 0.6, x0, y + size * 0.6, w * 0.6, c); pen.line(x1, y - size * 0.6, x1, y + size * 0.6, w * 0.6, c);
    pen.line(x0 - size * 0.3, y + size * 0.3, x0 + size * 0.3, y - size * 0.3, w * 0.8, c); pen.line(x1 - size * 0.3, y + size * 0.3, x1 + size * 0.3, y - size * 0.3, w * 0.8, c);
    if (label) pen.text(label, (x0 + x1) / 2, y - size * 0.55, size, { anchor: "middle", track: 0.15, c: c, max: (x1 - x0) * 0.8 });
  }
  function corners(pen, x, y, w, h, k, c, sw) {
    [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(function (q) { pen.poly([[q[0] + q[2] * k, q[1]], [q[0], q[1]], [q[0], q[1] + q[3] * k]], sw, c); });
  }
  // the spec table stacked in a column (blueprint style): label above a big value
  function specColumn(pen, b, label, x, y0, step, size, L, A, maxW) {
    cells(b, label).forEach(function (cell, i) {
      pen.text(cell[0], x, y0 + i * step, size * 0.36, { track: 0.3, c: L });
      pen.text(cell[1], x, y0 + i * step + size * 1.4, size, { track: 0.06, c: A, max: maxW, w: size * 0.095 });
    });
  }

  // ------------------------------------------------------------------ the badge (an emblem used by the badge style)
  function badge(pen, cx, cy, R, b, o) {
    var ink = o.ink, knock = o.knock, accent = o.accent, inner = R * 0.78;
    if (o.disc) pen.circle(cx, cy, R, 0, "none", o.disc);
    pen.ring(cx, cy, R, inner, ink);
    pen.circle(cx, cy, R * 0.955, R * 0.008, knock); pen.circle(cx, cy, inner * 1.035, R * 0.006, knock);
    pen.arcText(clean(b.name).toUpperCase(), cx, cy, R * 0.835, R * 0.092, { track: 0.12, c: knock, maxAngle: PI * 0.8, w: R * 0.0095 });
    pen.arcText(b.year ? "EST. " + b.year : "ONLY TRAINS", cx, cy, R * 0.82, R * 0.075, { bottom: true, track: 0.25, c: knock, maxAngle: PI * 0.5, w: R * 0.01 });
    pen.star(cx - R * 0.89, cy + R * 0.01, R * 0.05, knock); pen.star(cx + R * 0.89, cy + R * 0.01, R * 0.05, knock);
    var hn = hero(b);
    if (hn) pen.text(hn, cx, cy - inner * 0.28, inner * 0.2, { anchor: "middle", track: 0.08, c: accent, max: inner * 1.2, w: R * 0.014 });
    pen.line(cx - inner * 0.3, cy - inner * 0.17, cx + inner * 0.3, cy - inner * 0.17, R * 0.006, accent);
    drawTrain(pen, b, { x: cx - inner * 0.86, y: cy - inner * 0.1, w: inner * 1.72, h: inner * 0.56 }, { c: ink, w: R * 0.0075, detail: 1, wire: false });
    var pt = placeText(b);
    if (pt) pen.text(pt, cx, cy + inner * 0.64, R * 0.05, { anchor: "middle", track: 0.18, c: ink, max: inner * 1.05, w: R * 0.0045 });
    pen.line(cx - inner * 0.35, cy + inner * 0.74, cx + inner * 0.35, cy + inner * 0.74, R * 0.006, accent);
  }

  // ------------------------------------------------------------------ the designs
  function design(spec) {
    var b = spec.b || {}, kind = SIZE[spec.kind] ? spec.kind : "shirt", style = spec.style === "line" || spec.style === "badge" ? spec.style : "blueprint";
    b = { key: b.key || "", name: clean(b.name, 60) || "A train", form: FORM[b.form] ? b.form : "diesel", year: (b.year | 0) > 1700 && (b.year | 0) < 2100 ? b.year | 0 : 0,
      wheels: /^\d{1,2}(-\d{1,2}){2,3}T?$/.test(b.wheels || "") ? b.wheels : "", speed: (b.speed | 0) > 0 && (b.speed | 0) < 700 ? b.speed | 0 : 0,
      operator: clean(b.operator, 40), country: clean(b.country, 40), builder: clean(b.builder, 48), place: clean(b.place, 40), e: !!b.e };
    var S = SIZE[kind], W = S[0], H = S[1], pen = new Pen(), bg = null;
    var dark = kind === "shirt" ? lum(spec.bg) < 0.5 : !!spec.dark;
    var ink = dark ? C.cream : C.ink, accent = dark ? C.amber : C.rust, name = b.name.toUpperCase(), label = (LABEL[b.form] || "Train").toUpperCase();
    var specs = [b.year ? "BUILT " + b.year : "", label, b.wheels || kmh(b)].filter(Boolean).join("  ·  ");
    var T = function (box, c, w, detail) { return drawTrain(pen, b, box, { c: c, w: w, detail: detail }); };

    // landscape (puzzles, calendar months) and the calendar cover: 10.8 x 8.4 in
    if (kind === "wide" || kind === "cover") {
      var cover = kind === "cover", yr = spec.year || 2027;
      if (style === "blueprint") {
        bg = C.navy;
        var wg = ""; for (var wx = 90; wx < W; wx += 90) wg += "M" + wx + " 90V" + (H - 90); for (var wy = 90; wy < H; wy += 90) wg += "M90 " + wy + "H" + (W - 90);
        pen.path(wg, 2, C.navyGrid); pen.rect(80, 80, W - 160, H - 160, 9, C.paleBlue); pen.rect(115, 115, W - 230, H - 230, 3, C.paleBlue);
        if (cover) {
          pen.text(String(yr), W / 2, 640, 400, { anchor: "middle", track: 0.08, c: "#FFFFFF", w: 32 });
          pen.text("TRAINS OF THE WORLD", W / 2, 820, 100, { anchor: "middle", track: 0.3, c: C.paleBlue, max: 2700 });
          T({ x: 300, y: 1000, w: 2640, h: 950 }, C.paleBlue, 8, 2);
          pen.text(name, W / 2, 2200, 90, { anchor: "middle", track: 0.15, c: "#FFFFFF", max: 2600, w: 9 });
          pen.text("ONLY TRAINS  ·  TWELVE TRAINS, TWELVE MONTHS", W / 2, 2330, 46, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 2600 });
        } else {
          pen.text("GENERAL ARRANGEMENT", 220, 290, 56, { track: 0.3, c: C.paleBlue });
          pen.text(drawingNo(b), W - 220, 290, 56, { anchor: "end", track: 0.2, c: C.paleBlue });
          endView(pen, b, { x: 240, y: 380, w: 640, h: 800 }, { c: C.paleBlue, w: 7 });
          pen.text("END VIEW", 560, 1250, 42, { anchor: "middle", track: 0.3, c: C.paleBlue });
          cells(b, label).forEach(function (cell, i) { var cx = 1080 + i * 660; pen.text(cell[0], cx, 640, 46, { track: 0.3, c: C.paleBlue }); pen.text(cell[1], cx, 820, 120, { track: 0.06, c: "#FFFFFF", max: 600, w: 12 }); });
          pen.line(1080, 960, 3000, 960, 4, C.paleBlue);
          var gw = T({ x: 240, y: 1330, w: 2760, h: 500 }, C.paleBlue, 8, 3);
          corners(pen, 200, 1300, 2840, gw.bottom - 1300 + 40, 70, C.paleBlue, 4);
          dimension(pen, gw.from, gw.to, gw.bottom + 120, 50, C.paleBlue, 7, dimLabel(b));
          pen.text(name, W / 2, 2160, 150, { anchor: "middle", track: 0.1, c: "#FFFFFF", max: 2800, w: 15 });
          pen.text(placeText(b), W / 2, 2280, 56, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 2700 });
          pen.text(builtBy(b) || specs, W / 2, 2375, 44, { anchor: "middle", track: 0.2, c: C.paleBlue, max: 2700 });
        }
      } else if (style === "line") {
        bg = C.cream;
        if (cover) {
          pen.text(String(yr), W / 2, 540, 360, { anchor: "middle", track: 0.12, c: C.ink, font: "serif", w: 20 });
          pen.line(W / 2 - 200, 625, W / 2 + 200, 625, 8, C.rust);
          pen.text("TRAINS OF THE WORLD", W / 2, 790, 90, { anchor: "middle", track: 0.35, c: C.ink, font: "serif", max: 2700 });
          T({ x: 300, y: 950, w: 2640, h: 1000 }, C.ink, 6, 2);
          pen.text(name, W / 2, 2230, 80, { anchor: "middle", track: 0.2, c: C.ink, font: "serif", max: 2600 });
          pen.text("ONLY TRAINS", W / 2, 2370, 40, { anchor: "middle", track: 0.5, c: "#9AA5B1" });
        } else {
          pen.circle(2700, 420, 110, 5, C.rust);
          T({ x: 220, y: 560, w: 2800, h: 1150 }, C.ink, 6, 2);
          pen.text(name, W / 2, 2000, 140, { anchor: "middle", track: 0.18, c: C.ink, font: "serif", max: 2800, w: 10 });
          pen.line(W / 2 - 180, 2090, W / 2 + 180, 2090, 7, C.rust);
          pen.text(placeText(b), W / 2, 2220, 62, { anchor: "middle", track: 0.3, c: C.ink, font: "serif", max: 2700 });
          pen.text(specs, W / 2, 2340, 46, { anchor: "middle", track: 0.25, c: "#52514e", max: 2700 });
        }
      } else {
        bg = C.green;
        badge(pen, 900, H / 2, 860, b, { ink: C.cream, knock: C.green, accent: C.amber });
        if (cover) {
          pen.text(String(yr), 2420, 1150, 400, { anchor: "middle", track: 0.06, c: C.cream, w: 32, max: 1300 });
          pen.text("TRAINS OF", 2420, 1400, 110, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text("THE WORLD", 2420, 1560, 110, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text("ONLY TRAINS", 2420, 1800, 46, { anchor: "middle", track: 0.5, c: C.cream });
        } else {
          var wl = wrap(name, 14), wy0 = 1160 - (wl.length - 1) * 95;
          wl.forEach(function (ln, i) { pen.text(ln, 2420, wy0 + i * 190, 150, { anchor: "middle", track: 0.08, c: C.cream, max: 1300, w: 15 }); });
          pen.text(label, 2420, wy0 + wl.length * 190 + 20, 60, { anchor: "middle", track: 0.3, c: C.amber, max: 1300 });
          pen.text(builtBy(b), 2420, wy0 + wl.length * 190 + 140, 42, { anchor: "middle", track: 0.22, c: C.cream, max: 1300 });
          pen.star(2420 - 260, wy0 + wl.length * 190 + 260, 26, C.amber); pen.star(2420, wy0 + wl.length * 190 + 260, 26, C.amber); pen.star(2420 + 260, wy0 + wl.length * 190 + 260, 26, C.amber);
        }
      }
      return { svg: pen.svg(W, H, S[2], S[3], bg), w: W, h: H };
    }

    if (style === "blueprint") {
      var paper = !dark && kind !== "shirt";   // paper and white mugs: a blueprint field; shirts and black mugs: lines only
      var L = paper ? C.paleBlue : ink, A = paper ? "#FFFFFF" : accent;
      if (kind === "poster") {
        bg = C.navy;
        var g = ""; for (var gx = 120; gx < W; gx += 120) g += "M" + gx + " 120V" + (H - 120); for (var gy = 120; gy < H; gy += 120) g += "M120 " + gy + "H" + (W - 120);
        pen.path(g, 2, C.navyGrid);
        pen.rect(110, 110, W - 220, H - 220, 10, L); pen.rect(150, 150, W - 300, H - 300, 3, L);
        pen.text("GENERAL ARRANGEMENT", 300, 470, 64, { track: 0.3, c: L });
        pen.text(drawingNo(b), W - 300, 470, 64, { anchor: "end", track: 0.2, c: L });
        endView(pen, b, { x: 300, y: 600, w: 1000, h: 1250 }, { c: L, w: 10 });
        pen.text("END VIEW", 800, 1950, 50, { anchor: "middle", track: 0.3, c: L });
        specColumn(pen, b, label, 1500, 760, 420, 170, L, A, 1750);
        var gb = T({ x: 300, y: 2120, w: 3000, h: 620 }, L, 10, 3);
        corners(pen, 260, 2080, 3080, gb.bottom - 2080 + 50, 90, L, 5);
        dimension(pen, gb.from, gb.to, gb.bottom + 190, 70, L, 9, dimLabel(b));
        pen.text(name, W / 2, 3350, 230, { anchor: "middle", track: 0.12, c: A, max: 3000, w: 22 });
        pen.text(placeText(b), W / 2, 3540, 86, { anchor: "middle", track: 0.25, c: L, max: 2800 });
        pen.line(300, 3700, 3300, 3700, 5, L);
        pen.text(builtBy(b), W / 2, 3880, 70, { anchor: "middle", track: 0.25, c: L, max: 2900 });
        pen.text(specs, W / 2, 4030, 60, { anchor: "middle", track: 0.2, c: L, max: 2900 });
        pen.line(300, 4180, 3300, 4180, 5, L);
        pen.text("WIKIDATA " + b.key, 300, 4430, 54, { track: 0.15, c: L });
        pen.text("ONLY TRAINS  ·  DRAWN FROM PUBLIC DATA  ·  SHEET 1 OF 1", W - 300, 4430, 44, { anchor: "end", track: 0.2, c: L, max: 1900 });
      } else if (kind === "shirt") {
        pen.text("GENERAL ARRANGEMENT", 100, 440, 42, { track: 0.3, c: L, max: 1000 });
        pen.text(drawingNo(b), 1700, 440, 46, { anchor: "end", track: 0.25, c: L });
        endView(pen, b, { x: 100, y: 500, w: 520, h: 640 }, { c: L, w: 6 });
        specColumn(pen, b, label, 720, 620, 230, 100, L, A, 960);
        var gs = T({ x: 110, y: 1240, w: 1580, h: 330 }, L, 6, 2);
        corners(pen, 80, 1210, 1640, gs.bottom - 1210 + 30, 55, L, 4);
        dimension(pen, gs.from, gs.to, gs.bottom + 120, 42, L, 6, dimLabel(b));
        pen.text(name, 900, 1880, 150, { anchor: "middle", track: 0.1, c: A, max: 1640, w: 15 });
        pen.text(placeText(b), 900, 2000, 56, { anchor: "middle", track: 0.25, c: L, max: 1600 });
        pen.text(specs, 900, 2110, 46, { anchor: "middle", track: 0.2, c: L, max: 1600 });
        pen.text(builtBy(b), 900, 2210, 40, { anchor: "middle", track: 0.2, c: L, max: 1600 });
      } else if (kind === "mug") {
        if (paper) { bg = C.navy; var mg = ""; for (var mx = 75; mx < W; mx += 75) mg += "M" + mx + " 0V" + H; for (var my = 75; my < H; my += 75) mg += "M0 " + my + "H" + W; pen.path(mg, 1.5, C.navyGrid); }
        pen.text("GENERAL ARRANGEMENT", 120, 200, 36, { track: 0.3, c: L });
        var gm = T({ x: 120, y: 260, w: 1300, h: 460 }, L, 5, 2);
        corners(pen, 90, 240, 1360, gm.bottom - 240 + 30, 45, L, 3);
        dimension(pen, gm.from, gm.to, gm.bottom + 110, 36, L, 5, dimLabel(b));
        var lines = wrap(name, 16), ly = 420 - (lines.length - 1) * 75;
        lines.forEach(function (ln, i) { pen.text(ln, 2100, ly + i * 150, 110, { anchor: "middle", track: 0.08, c: A, max: 920, w: 11 }); });
        pen.text(placeText(b), 2100, ly + lines.length * 150 + 10, 46, { anchor: "middle", track: 0.25, c: L, max: 900 });
        pen.text(specs, 2100, ly + lines.length * 150 + 100, 40, { anchor: "middle", track: 0.18, c: L, max: 900 });
        pen.text(drawingNo(b) + "  ·  ONLY TRAINS", 2100, 990, 32, { anchor: "middle", track: 0.25, c: L, max: 900 });
      } else {   // magnet: a rounded blueprint card
        pen.rect(30, 30, W - 60, H - 60, 0, "none", C.navy, 150);
        var mg2 = ""; for (var m2 = 120; m2 < W - 60; m2 += 100) mg2 += "M" + m2 + " 80V" + (H - 80) + "M80 " + m2 + "H" + (W - 80); pen.path(mg2, 2, C.navyGrid);
        pen.rect(80, 80, W - 160, H - 160, 6, C.paleBlue, "none", 110);
        pen.text("GENERAL ARRANGEMENT", 200, 280, 40, { track: 0.3, c: C.paleBlue });
        var hn = hero(b); if (hn) pen.text(hn, 900, 520, 150, { anchor: "middle", track: 0.08, c: "#FFFFFF", max: 1300, w: 14 });
        T({ x: 170, y: 620, w: 1460, h: 520 }, C.paleBlue, 8, 2);
        pen.text(name, 900, 1370, 125, { anchor: "middle", track: 0.08, c: "#FFFFFF", max: 1440, w: 13 });
        pen.text(placeText(b), 900, 1490, 52, { anchor: "middle", track: 0.25, c: C.paleBlue, max: 1400 });
        pen.text(specs, 900, 1590, 42, { anchor: "middle", track: 0.2, c: C.paleBlue, max: 1400 });
      }
    } else if (style === "line") {
      if (kind === "poster") {
        bg = C.cream;
        pen.circle(2850, 1050, 120, 6, C.rust);
        T({ x: 300, y: 1250, w: 3000, h: 1350 }, C.ink, 7, 2);
        pen.text(name, W / 2, 3250, 200, { anchor: "middle", track: 0.18, c: C.ink, font: "serif", max: 3000, w: 14 });
        pen.line(W / 2 - 220, 3380, W / 2 + 220, 3380, 8, C.rust);
        pen.text(placeText(b), W / 2, 3560, 80, { anchor: "middle", track: 0.3, c: C.ink, font: "serif", max: 2800 });
        pen.text(specs, W / 2, 3720, 56, { anchor: "middle", track: 0.25, c: "#52514e", max: 2800 });
        if (b.builder) pen.text(builtBy(b), W / 2, 3880, 50, { anchor: "middle", track: 0.3, c: "#52514e", max: 2800 });
        pen.text("ONLY TRAINS", W / 2, 4500, 40, { anchor: "middle", track: 0.5, c: "#9AA5B1" });
      } else if (kind === "shirt") {
        pen.circle(1430, 760, 60, 5, accent);
        T({ x: 120, y: 880, w: 1560, h: 640 }, ink, 6, 2);
        pen.text(name, 900, 1760, 120, { anchor: "middle", track: 0.18, c: ink, font: "serif", max: 1600, w: 9 });
        pen.line(800, 1840, 1000, 1840, 6, accent);
        pen.text(placeText(b), 900, 1960, 52, { anchor: "middle", track: 0.3, c: ink, font: "serif", max: 1600 });
        pen.text(specs, 900, 2070, 42, { anchor: "middle", track: 0.25, c: ink, max: 1600 });
      } else if (kind === "mug") {
        T({ x: 110, y: 230, w: 1330, h: 620 }, ink, 5, 2);
        var ml = wrap(name, 18), my2 = 470 - (ml.length - 1) * 65;
        ml.forEach(function (ln, i) { pen.text(ln, 2100, my2 + i * 130, 95, { anchor: "middle", track: 0.16, c: ink, font: "serif", max: 900, w: 7 }); });
        pen.line(2000, my2 + ml.length * 130 - 50, 2200, my2 + ml.length * 130 - 50, 5, accent);
        pen.text(placeText(b), 2100, my2 + ml.length * 130 + 50, 44, { anchor: "middle", track: 0.28, c: ink, font: "serif", max: 900 });
        pen.text(specs, 2100, my2 + ml.length * 130 + 140, 34, { anchor: "middle", track: 0.25, c: ink, max: 900 });
      } else {
        pen.circle(900, 900, 860, 0, "none", "#FFFFFF");
        pen.circle(900, 900, 820, 6, C.ink);
        T({ x: 230, y: 520, w: 1340, h: 620 }, C.ink, 7, 2);
        pen.text(name, 900, 1300, 100, { anchor: "middle", track: 0.15, c: C.ink, font: "serif", max: 1150, w: 8 });
        pen.line(820, 1360, 980, 1360, 6, C.rust);
        pen.text(placeText(b), 900, 1450, 46, { anchor: "middle", track: 0.25, c: C.ink, font: "serif", max: 1050 });
        if (b.year) pen.text("EST. " + b.year, 900, 1540, 42, { anchor: "middle", track: 0.35, c: "#52514e" });
      }
    } else {   // badge
      if (kind === "poster") {
        bg = C.green;
        badge(pen, W / 2, 2100, 1350, b, { ink: C.cream, knock: C.green, accent: C.amber });
        pen.text(builtBy(b), W / 2, 3820, 66, { anchor: "middle", track: 0.25, c: C.cream, max: 3000 });
        pen.text(label, W / 2, 3990, 70, { anchor: "middle", track: 0.35, c: C.amber, max: 3000 });
        pen.text("ONLY TRAINS", W / 2, 4520, 44, { anchor: "middle", track: 0.5, c: C.cream });
      } else if (kind === "shirt") {
        var shirtBg = /^#[0-9a-f]{6}$/i.test(spec.bg || "") ? spec.bg : (dark ? "#0c0c0c" : "#ffffff");
        badge(pen, 900, 1000, 820, b, { ink: ink, knock: shirtBg, accent: accent });
        pen.text(builtBy(b), 900, 2000, 44, { anchor: "middle", track: 0.25, c: ink, max: 1600 });
        pen.text(label, 900, 2110, 52, { anchor: "middle", track: 0.3, c: accent, max: 1600 });
      } else if (kind === "mug") {
        badge(pen, 700, 525, 470, b, { ink: ink, knock: dark ? "#111111" : "#FFFFFF", accent: accent });
        var bl = wrap(name, 16), by = 430 - (bl.length - 1) * 70;
        bl.forEach(function (ln, i) { pen.text(ln, 1950, by + i * 140, 100, { anchor: "middle", track: 0.1, c: ink, max: 950, w: 10 }); });
        pen.text(label, 1950, by + bl.length * 140 + 10, 46, { anchor: "middle", track: 0.3, c: accent, max: 950 });
        pen.text(builtBy(b), 1950, by + bl.length * 140 + 100, 34, { anchor: "middle", track: 0.22, c: ink, max: 950 });
        pen.star(1950 - 330, 860, 22, accent); pen.star(1950, 860, 22, accent); pen.star(1950 + 330, 860, 22, accent);
      } else {
        badge(pen, 900, 900, 870, b, { ink: C.navy, knock: C.cream, accent: C.rust, disc: C.cream });
      }
    }
    return { svg: pen.svg(W, H, S[2], S[3], bg), w: W, h: H };
  }

  // a catalogue row [key, name, form, year, wheels, speed, operator, country, page, builder, place, e] as a design's train
  function fromRow(c) { return { key: c[0], name: c[1], form: c[2], year: c[3], wheels: c[4], speed: c[5], operator: c[6], country: c[7], page: c[8], builder: c[9], place: c[10], e: !!c[11] }; }

  return { design: design, FORMS: Object.keys(FORM), STYLES: ["blueprint", "line", "badge"], label: function (f) { return LABEL[f] || "Train"; }, SIZE: SIZE, lum: lum, clean: clean, fromRow: fromRow };
}

window.OTART = makeArt({"sans":{" ":[378,""],"!":[315,"315 662 315 220;315 63 284 32 315 0 346 32 315 63"],"\"":[504,"220 662 220 441;472 662 472 441"],"#":[662,"441 788 220 -220;630 788 410 -220;220 378 662 378;189 189 630 189"],"$":[630,"346 788 346 -126;472 788 472 -126;630 567 567 630 472 662 346 662 252 630 189 567 189 504 220 441 252 410 315 378 504 315 567 284 598 252 630 189 630 94 567 32 472 0 346 0 252 32 189 94"],"%":[756,"756 662 189 0;346 662 410 598 410 536 378 472 315 441 252 441 189 504 189 567 220 630 284 662 346 662 410 630 504 598 598 598 693 630 756 662;630 220 567 189 536 126 536 63 598 0 662 0 724 32 756 94 756 158 693 220 630 220"],"&":[819,"819 378 819 410 788 441 756 441 724 410 693 346 630 189 567 94 504 32 441 0 315 0 252 32 220 63 189 126 189 189 220 252 252 284 472 410 504 441 536 504 536 567 504 630 441 662 378 630 346 567 346 504 378 410 441 315 598 94 662 32 724 0 788 0 819 32 819 63"],"'":[315,"252 598 220 630 252 662 284 630 284 567 252 504 220 472"],"(":[441,"441 788 378 724 315 630 252 504 220 346 220 220 252 63 315 -63 378 -158 441 -220"],")":[441,"189 788 252 724 315 630 378 504 410 346 410 220 378 63 315 -63 252 -158 189 -220"],"*":[504,"346 472 346 94;189 378 504 189;504 378 189 189"],"+":[819,"504 567 504 0;220 284 788 284"],",":[252,"252 126 220 94 189 126 220 158 252 126 252 63 189 0"],"-":[819,"220 284 788 284"],".":[252,"220 158 189 126 220 94 252 126 220 158"],"/":[693,"724 788 158 -220"],"0":[630,"378 662 284 630 220 536 189 378 189 284 220 126 284 32 378 0 441 0 536 32 598 126 630 284 630 378 598 536 536 630 441 662 378 662"],"1":[630,"284 536 346 567 441 662 441 0"],"2":[630,"220 504 220 536 252 598 284 630 346 662 472 662 536 630 567 598 598 536 598 472 567 410 504 315 189 0 630 0"],"3":[630,"252 662 598 662 410 410 504 410 567 378 598 346 630 252 630 189 598 94 536 32 441 0 346 0 252 32 220 63 189 126"],"4":[630,"504 662 189 220 662 220;504 662 504 0"],"5":[630,"567 662 252 662 220 378 252 410 346 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 346 0 252 32 220 63 189 126"],"6":[630,"598 567 567 630 472 662 410 662 315 630 252 536 220 378 220 220 252 94 315 32 410 0 441 0 536 32 598 94 630 189 630 220 598 315 536 378 441 410 410 410 315 378 252 315 220 220"],"7":[630,"630 662 315 0;189 662 630 662"],"8":[630,"346 662 252 630 220 567 220 504 252 441 315 410 441 378 536 346 598 284 630 220 630 126 598 63 567 32 472 0 346 0 252 32 220 63 189 126 189 220 220 284 284 346 378 378 504 410 567 441 598 504 598 567 567 630 472 662 346 662"],"9":[630,"598 441 567 346 504 284 410 252 378 252 284 284 220 346 189 441 189 472 220 567 284 630 378 662 410 662 504 630 567 567 598 441 598 284 567 126 504 32 410 0 346 0 252 32 220 94"],":":[252,"220 378 189 346 220 315 252 346 220 378;220 158 189 126 220 94 252 126 220 158"],";":[252,"220 378 189 346 220 315 252 346 220 378;252 126 220 94 189 126 220 158 252 126 252 63 189 0"],"<":[756,"724 567 220 284 724 0"],"=":[819,"220 378 788 378;220 189 788 189"],">":[756,"220 567 724 284 220 0"],"?":[567,"189 504 189 536 220 598 252 630 315 662 441 662 504 630 536 598 567 536 567 472 536 410 504 378 378 315 378 220;378 63 346 32 378 0 410 32 378 63"],"@":[850,"662 410 630 472 567 504 472 504 410 472 378 441 346 346 346 252 378 189 441 158 536 158 598 189 630 252;472 504 410 441 378 346 378 252 410 189 441 158;662 504 630 252 630 189 693 158 756 158 819 220 850 315 850 378 819 472 788 536 724 598 662 630 567 662 472 662 378 630 315 598 252 536 220 472 189 378 189 284 220 189 252 126 315 63 378 32 472 0 567 0 662 32 724 63 756 94;693 504 662 252 662 189 693 158"],"A":[567,"378 662 126 0;378 662 630 0;220 220 536 220"],"B":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346;220 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 220 0"],"C":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158"],"D":[662,"220 662 220 0;220 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 220 0"],"E":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0"],"F":[567,"220 662 220 0;220 662 630 662;220 346 472 346"],"G":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 662 252;504 252 662 252"],"H":[693,"220 662 220 0;662 662 662 0;220 346 662 346"],"I":[252,"220 662 220 0"],"J":[504,"472 662 472 158 441 63 410 32 346 0 284 0 220 32 189 63 158 158 158 220"],"K":[662,"220 662 220 0;662 662 220 220;378 378 662 0"],"L":[536,"220 662 220 0;220 0 598 0"],"M":[756,"220 662 220 0;220 662 472 0;724 662 472 0;724 662 724 0"],"N":[693,"220 662 220 0;220 662 662 0;662 662 662 0"],"O":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662"],"P":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 441 630 378 598 346 504 315 220 315"],"Q":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;472 126 662 -63"],"R":[662,"220 662 220 0;220 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346 220 346;441 346 662 0"],"S":[630,"630 567 567 630 472 662 346 662 252 630 189 567 189 504 220 441 252 410 315 378 504 315 567 284 598 252 630 189 630 94 567 32 472 0 346 0 252 32 189 94"],"T":[504,"346 662 346 0;126 662 567 662"],"U":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662"],"V":[567,"126 662 378 0;630 662 378 0"],"W":[756,"158 662 315 0;472 662 315 0;472 662 630 0;788 662 630 0"],"X":[630,"189 662 630 0;630 662 189 0"],"Y":[567,"126 662 378 346 378 0;630 662 378 346"],"Z":[630,"630 662 189 0;189 662 630 662;189 0 630 0"],"[":[441,"220 788 220 -220;252 788 252 -220;220 788 441 788;220 -220 441 -220"],"\\":[441,"94 662 536 -94"],"]":[441,"378 788 378 -220;410 788 410 -220;189 788 410 788;189 -220 410 -220"],"^":[504,"346 724 94 284;346 724 598 284"],"_":[567,"94 -220 662 -220"],"`":[252,"252 504 189 441 189 378 220 346 252 378 220 410 189 378"],"a":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"b":[598,"220 662 220 0;220 346 284 410 346 441 441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0 346 0 284 32 220 94"],"c":[567,"567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"d":[598,"567 662 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"e":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"f":[378,"410 662 346 662 284 630 252 536 252 0;158 441 378 441"],"g":[598,"567 441 567 -63 536 -158 504 -189 441 -220 346 -220 284 -189;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"h":[598,"220 662 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0"],"i":[252,"189 662 220 630 252 662 220 693 189 662;220 441 220 0"],"j":[315,"252 662 284 630 315 662 284 693 252 662;284 441 284 -94 252 -189 189 -220 126 -220"],"k":[536,"220 662 220 0;536 441 220 126;346 252 567 0"],"l":[252,"220 662 220 0"],"m":[945,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0;567 315 662 410 724 441 819 441 882 410 914 315 914 0"],"n":[598,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0"],"o":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441"],"p":[598,"220 441 220 -220;220 346 284 410 346 441 441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0 346 0 284 32 220 94"],"q":[598,"567 441 567 -220;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"r":[410,"220 441 220 0;220 252 252 346 315 410 378 441 472 441"],"s":[536,"536 346 504 410 410 441 315 441 220 410 189 346 220 284 284 252 441 220 504 189 536 126 536 94 504 32 410 0 315 0 220 32 189 94"],"t":[378,"252 662 252 126 284 32 346 0 410 0;158 441 378 441"],"u":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0"],"v":[504,"158 441 346 0;536 441 346 0"],"w":[693,"189 441 315 0;441 441 315 0;441 441 567 0;693 441 567 0"],"x":[536,"189 441 536 0;536 441 189 0"],"y":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220"],"z":[536,"536 441 189 0;189 441 536 441;189 0 536 0"],"{":[441,"378 788 315 756 284 724 252 662 252 598 284 536 315 504 346 441 346 378 284 315;315 756 284 693 284 630 315 567 346 536 378 472 378 410 346 346 220 284 346 220 378 158 378 94 346 32 315 0 284 -63 284 -126 315 -189;284 252 346 189 346 126 315 63 284 32 252 -32 252 -94 284 -158 315 -189 378 -220"],"|":[252,"220 788 220 -220"],"}":[441,"252 788 315 756 346 724 378 662 378 598 346 536 315 504 284 441 284 378 346 315;315 756 346 693 346 630 315 567 284 536 252 472 252 410 284 346 410 284 284 220 252 158 252 94 284 32 315 0 346 -63 346 -126 315 -189;346 252 284 189 284 126 315 63 346 32 378 -32 378 -94 346 -158 315 -189 252 -220"],"~":[756,"189 189 189 252 220 346 284 378 346 378 410 346 536 252 598 220 662 220 724 252 756 315;189 252 220 315 284 346 346 346 410 315 536 220 598 189 662 189 724 220 756 315 756 378"],"\u00a0":[378,""],"\u00a1":[315,"252 0 252 441;252 598 284 630 252 662 220 630 252 598"],"\u00a2":[176,"567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;375 551 375 -154"],"\u00a5":[567,"126 662 378 346 378 0;630 662 378 346;236 158 520 158;236 252 520 252"],"\u00a6":[76,"236 236 236 -66;236 709 236 406"],"\u00a8":[567,"284 693 253 662 284 630 316 662 284 693;535 693 503 662 535 630 566 662 535 693"],"\u00a9":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;551 410 536 441 504 472 472 488 410 488 378 472 346 441 331 410 315 362 315 284 331 236 346 205 378 173 410 158 472 158 504 173 536 205 551 236"],"\u00aa":[299,"410 850 410 630;410 803 378 835 346 850 299 850 268 835 236 803 220 756 220 724 236 677 268 646 299 630 346 630 378 646 410 677"],"\u00ab":[454,"290 454 88 227 290 0;416 454 214 227 416 0"],"\u00ae":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;331 488 331 158;331 488 472 488 520 472 536 457 551 425 551 394 536 362 520 346 472 331 331 331;441 331 551 158"],"\u00b0":[249,"236 765 217 756 198 737 189 718 180 690 180 643 189 614 198 595 217 576 236 567 274 567 293 576 312 595 321 614 331 643 331 690 321 718 312 737 293 756 274 765 236 765"],"\u00b1":[655,"630 38 1084 38;857 643 857 189;630 416 1084 416"],"\u00b2":[315,"236 882 236 898 252 929 268 945 299 961 362 961 394 945 410 929 425 898 425 866 410 835 378 788 220 630 441 630"],"\u00b3":[315,"252 961 425 961 331 835 378 835 410 819 425 803 441 756 441 724 425 677 394 646 346 630 299 630 252 646 236 662 220 693"],"\u00b4":[378,"421 807 295 637"],"\u00b7":[363,"340 416 302 378 340 340 378 378 340 416"],"\u00b9":[315,"268 898 299 914 346 961 346 630"],"\u00ba":[249,"236 765 217 756 198 737 189 718 180 690 180 643 189 614 198 595 217 576 236 567 274 567 293 576 312 595 321 614 331 643 331 690 321 718 312 737 293 756 274 765 236 765"],"\u00bb":[454,"88 454 290 227 88 0;214 454 416 227 214 0"],"\u00bc":[680,"170 699 208 718 265 775 265 378;756 788 189 -220;775 397 586 132 869 132;775 397 775 0"],"\u00bd":[680,"170 699 208 718 265 775 265 378;756 788 189 -220;605 302 605 321 624 359 643 378 680 397 756 397 794 378 813 359 832 321 832 284 813 246 775 189 586 0 850 0"],"\u00be":[680,"151 775 359 775 246 624 302 624 340 605 359 586 378 529 378 491 359 435 321 397 265 378 208 378 151 397 132 416 113 454;756 788 189 -220;775 397 586 132 869 132;775 397 775 0"],"\u00bf":[567,"567 158 567 126 536 63 504 32 441 0 315 0 252 32 220 63 189 126 189 189 220 252 252 284 378 346 378 441;378 598 410 630 378 662 346 630 378 598"],"\u00c0":[567,"378 662 126 0;378 662 630 0;220 220 536 220;315 1024 406 901"],"\u00c1":[567,"378 662 126 0;378 662 630 0;220 220 536 220;515 989 389 819"],"\u00c2":[567,"378 662 126 0;378 662 630 0;220 220 536 220;274 810 381 910 488 810"],"\u00c3":[567,"378 662 126 0;378 662 630 0;220 220 536 220;227 775 227 813 246 869 284 888 321 888 359 869 435 813 472 794 510 794 548 813 567 850;227 813 246 850 284 869 321 869 359 850 435 794 472 775 510 775 548 794 567 850 567 888"],"\u00c4":[567,"378 662 126 0;378 662 630 0;220 220 536 220;291 914 260 882 291 850 323 882 291 914;528 914 496 882 528 850 559 882 528 914"],"\u00c5":[567,"378 662 126 0;378 662 630 0;220 220 536 220;359 1049 340 1040 321 1021 312 1002 302 973 302 926 312 898 321 879 340 860 359 850 397 850 416 860 435 879 444 898 454 926 454 973 444 1002 435 1021 416 1040 397 1049 359 1049"],"\u00c8":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;331 1024 422 901"],"\u00c9":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;517 1003 391 833"],"\u00ca":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;290 810 397 910 504 810"],"\u00cb":[598,"220 662 220 0;220 662 630 662;220 346 472 346;220 0 630 0;268 914 237 882 268 850 300 882 268 914;519 914 488 882 519 850 551 882 519 914"],"\u00cc":[252,"220 662 220 0;158 1024 249 901"],"\u00cd":[252,"220 662 220 0;366 1026 240 856"],"\u00ce":[252,"220 662 220 0;117 810 224 910 331 810"],"\u00cf":[252,"220 662 220 0;126 914 95 882 126 850 158 882 126 914;378 914 346 882 378 850 409 882 378 914"],"\u00d0":[662,"110 252 394 252;220 662 220 0;220 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 220 0"],"\u00d1":[693,"220 662 220 0;220 662 662 0;662 662 662 0;252 775 252 813 271 869 309 888 346 888 384 869 460 813 498 794 535 794 573 813 592 850;252 813 271 850 309 869 346 869 384 850 460 794 498 775 535 775 573 794 592 850 592 888"],"\u00d2":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;378 1024 469 901"],"\u00d3":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;580 996 454 826"],"\u00d4":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;337 810 444 910 551 810"],"\u00d5":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;252 775 252 813 271 869 309 888 346 888 384 869 460 813 498 794 535 794 573 813 592 850;252 813 271 850 309 869 346 869 384 850 460 794 498 775 535 775 573 794 592 850 592 888"],"\u00d6":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;316 914 285 882 316 850 348 882 316 914;566 914 534 882 566 850 597 882 566 914"],"\u00d7":[536,"189 441 536 0;536 441 189 0"],"\u00d8":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;680 765 170 -142"],"\u00d9":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;378 1024 469 901"],"\u00da":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;578 999 452 829"],"\u00db":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;337 810 444 910 551 810"],"\u00dc":[693,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;310 914 279 882 310 850 342 882 310 914;572 914 540 882 572 850 603 882 572 914"],"\u00dd":[567,"126 662 378 346 378 0;630 662 378 346;503 1020 377 850"],"\u00e0":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;331 740 422 617"],"\u00e1":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;545 799 419 628"],"\u00e2":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;290 621 397 721 504 621"],"\u00e3":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00e4":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;301 693 270 662 301 630 333 662 301 693;549 693 518 662 549 630 581 662 549 693"],"\u00e5":[598,"567 441 567 0;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;397 860 378 850 359 832 350 813 340 784 340 737 350 709 359 690 378 671 397 662 435 662 454 671 472 690 482 709 491 737 491 784 482 813 472 832 454 850 435 860 397 860"],"\u00e8":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;315 740 406 617"],"\u00e9":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;516 780 390 610"],"\u00ea":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;274 621 381 721 488 621"],"\u00eb":[567,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94;279 693 248 662 279 630 311 662 279 693;540 693 508 662 540 630 571 662 540 693"],"\u00ec":[252,"220 441 220 0;158 740 249 617"],"\u00ed":[252,"220 441 220 0;373 802 247 632"],"\u00ee":[252,"220 441 220 0;117 621 224 721 331 621"],"\u00ef":[252,"220 441 220 0;119 693 87 662 119 630 150 662 119 693;385 693 354 662 385 630 417 662 385 693"],"\u00f1":[598,"220 441 220 0;220 315 315 410 378 441 472 441 536 410 567 315 567 0;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00f2":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;331 740 422 617"],"\u00f3":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;546 817 420 646"],"\u00f4":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;290 621 397 721 504 621"],"\u00f5":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;233 586 233 624 252 680 290 699 328 699 365 680 441 624 479 605 517 605 554 624 573 662;233 624 252 662 290 680 328 680 365 662 441 605 479 586 517 586 554 605 573 662 573 699"],"\u00f6":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;302 693 271 662 302 630 334 662 302 693;548 693 517 662 548 630 580 662 548 693"],"\u00f7":[614,"378 567 346 536 378 504 410 536 378 567;378 252 346 220 378 189 410 220 378 252;165 378 591 378"],"\u00f8":[598,"346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94 598 189 598 252 567 346 504 410 441 441 346 441;573 573 176 -132"],"\u00f9":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;331 740 422 617"],"\u00fa":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;537 758 411 588"],"\u00fb":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;290 621 397 721 504 621"],"\u00fc":[598,"220 441 220 126 252 32 315 0 410 0 472 32 567 126;567 441 567 0;293 693 262 662 293 630 325 662 293 693;557 693 526 662 557 630 589 662 557 693"],"\u00fd":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220;493 811 367 641"],"\u00ff":[504,"158 441 346 0;536 441 346 0 284 -126 220 -189 158 -220 126 -220;258 693 226 662 258 630 289 662 258 693;498 693 467 662 498 630 530 662 498 693"],"\u2013":[614,"165 284 591 284"],"\u2014":[819,"220 284 788 284"],"\u201c":[402,"213 652 184 595 184 539 198 510 213 539 198 567 184 539;354 652 326 595 326 539 340 510 354 539 340 567 326 539"],"\u201d":[402,"184 567 170 595 184 624 198 595 198 539 184 482 170 454;326 567 312 595 326 624 340 595 340 539 326 482 312 454"],"\u2039":[302,"290 454 88 227 290 0"],"\u203a":[302,"88 454 290 227 88 0"],"\u20ac":[662,"662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158;142 236 425 236;142 331 425 331"],"\u0178":[567,"126 662 378 346 378 0;630 662 378 346;278 914 247 882 278 850 310 882 278 914;541 914 509 882 541 850 572 882 541 914"],"\u00df":[662,"360 0 504 0 598 32 630 63 662 126 662 220 630 284 598 315 504 346 669 433 660 631 488 662 441 670 378 685 289 596 200 507 220 430 220 342 220 197 220 -80 220 -80"],"\u00b8":[662,"446 -2 438 -58 476 -48 523 -57 538 -152 450 -136 373 -153"],"\u00e7":[567,"397 1 395 -74 391 -46 438 -55 442 -122 418 -108 366 -109;567 346 504 410 441 441 346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0 441 0 504 32 567 94"],"\u00c7":[662,"446 -2 438 -58 476 -48 523 -57 538 -152 450 -136 373 -153;662 504 630 567 567 630 504 662 378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158"],"\u00a3":[536,"150 252 434 252;220 0 598 0;220 0 220 471 220 611 277 662 355 662 433 662 492 605 492 471"]},"serif":{" ":[378,""],"!":[315,"284 662 252 598 284 220 315 598 284 662;284 598 284 410;284 63 252 32 284 0 315 32 284 63"],"\"":[567,"220 662 189 630 189 441;220 630 189 441;220 662 252 630 189 441;504 662 472 630 472 441;504 630 472 441;504 662 536 630 472 441"],"#":[662,"410 788 189 -220;598 788 378 -220;189 378 630 378;158 189 598 189"],"$":[630,"315 788 315 -126;441 788 441 -126;567 567 536 536 567 504 598 536 598 567 536 630 441 662 315 662 220 630 158 567 158 504 189 441 220 410 284 378 472 315 536 284 598 220;158 504 220 441 284 410 472 346 536 315 567 284 598 220 598 94 536 32 441 0 315 0 220 32 158 94 158 126 189 158 220 126 189 94"],"%":[756,"724 662 158 0;315 662 378 598 378 536 346 472 284 441 220 441 158 504 158 567 189 630 252 662 315 662 378 630 472 598 567 598 662 630 724 662;598 220 536 189 504 126 504 63 567 0 630 0 693 32 724 94 724 158 662 220 598 220"],"&":[788,"724 410 693 378 724 346 756 378 756 410 724 441 693 441 662 410 630 346 567 189 504 94 441 32 378 0 284 0 189 32 158 94 158 189 189 252 378 378 441 441 472 504 472 567 441 630 378 662 315 630 284 567 284 504 315 410 378 315 536 94 598 32 693 0 724 0 756 32 756 63;284 0 220 32 189 94 189 189 220 252 284 315;284 504 315 441 567 94 630 32 693 0"],"'":[252,"189 662 158 441;220 662 158 441"],"(":[441,"410 788 346 724 284 630 220 504 189 346 189 220 220 63 284 -63 346 -158 410 -220;346 724 284 598 252 504 220 346 220 220 252 63 284 -32 346 -158"],")":[441,"158 788 220 724 284 630 346 504 378 346 378 220 346 63 284 -63 220 -158 158 -220;220 724 284 598 315 504 346 346 346 220 315 63 284 -32 220 -158"],"*":[504,"315 472 315 94;158 378 472 189;472 378 158 189"],"+":[819,"472 567 472 0;189 284 756 284"],",":[252,"220 126 189 94 158 126 189 158 220 126 220 63 158 0"],"-":[819,"189 284 756 284"],".":[252,"189 158 158 126 189 94 220 126 189 158"],"/":[693,"693 788 126 -220"],"0":[630,"346 662 252 630 189 536 158 378 158 284 189 126 252 32 346 0 410 0 504 32 567 126 598 284 598 378 567 536 504 630 410 662 346 662;346 662 284 630 252 598 220 536 189 378 189 284 220 126 252 63 284 32 346 0;410 0 472 32 504 63 536 126 567 284 567 378 536 536 504 598 472 630 410 662"],"1":[630,"252 536 315 567 410 662 410 0;378 630 378 0;252 0 536 0"],"2":[630,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 315 662 441 662 536 630 567 598 598 536 598 472 567 410 472 346 315 284 252 252 189 189 158 94 158 0;441 662 504 630 536 598 567 536 567 472 536 410 441 346 315 284;158 63 189 94 252 94 410 32 504 32 567 63 598 94;252 94 410 0 536 0 567 32 598 94 598 158"],"3":[630,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 315 662 441 662 536 630 567 567 567 472 536 410 441 378 346 378;441 662 504 630 536 567 536 472 504 410 441 378;441 378 504 346 567 284 598 220 598 126 567 63 536 32 441 0 315 0 220 32 189 63 158 126 158 158 189 189 220 158 189 126;536 315 567 220 567 126 536 63 504 32 441 0"],"4":[630,"441 598 441 0;472 662 472 0;472 662 126 189 630 189;346 0 567 0"],"5":[630,"220 662 158 346;158 346 220 410 315 441 410 441 504 410 567 346 598 252 598 189 567 94 504 32 410 0 315 0 220 32 189 63 158 126 158 158 189 189 220 158 189 126;410 441 472 410 536 346 567 252 567 189 536 94 472 32 410 0;220 662 536 662;220 630 378 630 536 662"],"6":[630,"536 567 504 536 536 504 567 536 567 567 536 630 472 662 378 662 284 630 220 567 189 504 158 378 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 220 567 315 504 378 410 410 378 410 284 378 220 315 189 220;378 662 315 630 252 567 220 504 189 378 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 220 536 315 472 378 410 410"],"7":[630,"158 662 158 472;158 536 189 598 252 662 315 662 472 567 536 567 567 598 598 662;189 598 252 630 315 630 472 567;598 662 598 567 567 472 441 315 410 252 378 158 378 0;567 472 410 315 378 252 346 158 346 0"],"8":[630,"315 662 220 630 189 567 189 472 220 410 315 378 441 378 536 410 567 472 567 567 536 630 441 662 315 662;315 662 252 630 220 567 220 472 252 410 315 378;441 378 504 410 536 472 536 567 504 630 441 662;315 378 220 346 189 315 158 252 158 126 189 63 220 32 315 0 441 0 536 32 567 63 598 126 598 252 567 315 536 346 441 378;315 378 252 346 220 315 189 252 189 126 220 63 252 32 315 0;441 0 504 32 536 63 567 126 567 252 536 315 504 346 441 378"],"9":[630,"567 441 536 346 472 284 378 252 346 252 252 284 189 346 158 441 158 472 189 567 252 630 346 662 410 662 504 630 567 567 598 472 598 284 567 158 536 94 472 32 378 0 284 0 220 32 189 94 189 126 220 158 252 126 220 94;346 252 284 284 220 346 189 441 189 472 220 567 284 630 346 662;410 662 472 630 536 567 567 472 567 284 536 158 504 94 441 32 378 0"],":":[252,"189 378 158 346 189 315 220 346 189 378;189 158 158 126 189 94 220 126 189 158"],";":[252,"189 378 158 346 189 315 220 346 189 378;220 126 189 94 158 126 189 158 220 126 220 63 158 0"],"<":[756,"693 567 189 284 693 0"],"=":[819,"189 378 756 378;189 189 756 189"],">":[756,"189 567 693 284 189 0"],"?":[567,"189 536 220 504 189 472 158 504 158 536 189 598 220 630 284 662 378 662 472 630 504 598 536 536 536 472 504 410 472 378 346 315 346 220;378 662 441 630 472 598 504 536 504 472 472 410 410 346;346 63 315 32 346 0 378 32 346 63"],"@":[850,"630 410 598 472 536 504 441 504 378 472 346 441 315 346 315 252 346 189 410 158 504 158 567 189 598 252;441 504 378 441 346 346 346 252 378 189 410 158;630 504 598 252 598 189 662 158 724 158 788 220 819 315 819 378 788 472 756 536 693 598 630 630 536 662 441 662 346 630 284 598 220 536 189 472 158 378 158 284 189 189 220 126 284 63 346 32 441 0 536 0 630 32 693 63 724 94;662 504 630 252 630 189 662 158"],"A":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0"],"B":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346;504 662 567 630 598 598 630 536 630 472 598 410 567 378 504 346;252 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 126 0;504 346 567 315 598 284 630 220 630 126 598 63 567 32 504 0"],"C":[662,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0"],"D":[693,"220 662 220 0;252 662 252 0;126 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 126 0;441 662 504 630 567 567 598 504 630 410 630 252 598 158 567 94 504 32 441 0"],"E":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0"],"F":[630,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 346 0"],"G":[724,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0;598 252 598 0;630 252 630 0;504 252 724 252"],"H":[756,"220 662 220 0;252 662 252 0;630 662 630 0;662 662 662 0;126 662 346 662;536 662 756 662;252 346 630 346;126 0 346 0;536 0 756 0"],"I":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0"],"J":[472,"378 662 378 126 346 32 284 0 220 0 158 32 126 94 126 158 158 189 189 158 158 126;346 662 346 126 315 32 284 0;252 662 472 662"],"K":[693,"220 662 220 0;252 662 252 0;662 662 252 252;410 378 662 0;378 378 630 0;126 662 346 662;536 662 724 662;126 0 346 0;536 0 724 0"],"L":[567,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 598 0 598 189 567 0"],"M":[788,"220 662 220 0;252 662 441 94;220 662 441 0;662 662 441 0;662 662 662 0;693 662 693 0;126 662 252 662;662 662 788 662;126 0 315 0;567 0 788 0"],"N":[724,"220 662 220 0;252 662 630 63;252 598 630 0;630 662 630 0;126 662 252 662;536 662 724 662;126 0 315 0"],"O":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662"],"P":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 441 630 378 598 346 504 315 252 315;504 662 567 630 598 598 630 536 630 441 598 378 567 346 504 315;126 0 346 0"],"Q":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 63 284 94 315 158 378 189 410 189 472 158 504 94 536 -126 567 -158 630 -158 662 -94 662 -63;504 94 536 -32 567 -94 598 -126 630 -126 662 -94"],"R":[693,"220 662 220 0;252 662 252 0;126 662 504 662 598 630 630 598 662 536 662 472 630 410 598 378 504 346 252 346;504 662 567 630 598 598 630 536 630 472 598 410 567 378 504 346;126 0 346 0;410 346 472 315 504 284 598 63 630 32 662 32 693 63;472 315 504 252 567 32 598 0 662 0 693 63 693 94"],"S":[630,"567 567 598 662 598 472 567 567 504 630 410 662 315 662 220 630 158 567 158 504 189 441 220 410 284 378 472 315 536 284 598 220;158 504 220 441 284 410 472 346 536 315 567 284 598 220 598 94 536 32 441 0 346 0 252 32 189 94 158 189 158 0 189 94"],"T":[598,"346 662 346 0;378 662 378 0;158 662 126 472 126 662 598 662 598 472 567 662;252 0 472 0"],"U":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662"],"V":[630,"158 662 378 0;189 662 378 94;598 662 378 0;94 662 284 662;472 662 662 662"],"W":[756,"189 662 315 0;220 662 315 158;441 662 315 0;441 662 567 0;472 662 567 158;693 662 567 0;94 662 315 662;598 662 788 662"],"X":[630,"158 662 567 0;189 662 598 0;598 662 158 0;94 662 284 662;472 662 662 662;94 0 284 0;472 0 662 0"],"Y":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0"],"Z":[630,"567 662 158 0;598 662 189 0;189 662 158 472 158 662 598 662;158 0 598 0 598 189 567 0"],"[":[441,"189 788 189 -220;220 788 220 -220;189 788 410 788;189 -220 410 -220"],"\\":[441,"63 662 504 -94"],"]":[441,"346 788 346 -220;378 788 378 -220;158 788 378 788;158 -220 378 -220"],"^":[693,"158 220 410 378 662 220;158 220 410 346 662 220"],"_":[630,"63 -220 693 -220"],"`":[378,"189 662 346 472;189 662 158 630 346 472"],"a":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0"],"b":[662,"220 662 220 0;252 662 252 0;252 346 315 410 378 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 378 0 315 32 252 94;441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0;126 662 252 662"],"c":[598,"536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"d":[662,"536 662 536 0;567 662 567 0;536 346 472 410 410 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 472 32 536 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;441 662 567 662;536 0 662 0"],"e":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"f":[410,"378 630 346 598 378 567 410 598 410 630 378 662 315 662 252 630 220 567 220 0;315 662 284 630 252 567 252 0;126 441 378 441;126 0 346 0"],"g":[598,"315 441 252 410 220 378 189 315 189 252 220 189 252 158 315 126 378 126 441 158 472 189 504 252 504 315 472 378 441 410 378 441 315 441;252 410 220 346 220 220 252 158;441 158 472 220 472 346 441 410;472 378 504 410 567 441 567 410 504 410;220 189 189 158 158 94 158 63 189 0 284 -32 441 -32 536 -63 567 -94;158 63 189 32 284 0 441 0 536 -32 567 -94 567 -126 536 -189 441 -220 252 -220 158 -189 126 -126 126 -94 158 -32 252 0"],"h":[693,"220 662 220 0;252 662 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 662 252 662;126 0 346 0;472 0 693 0"],"i":[346,"220 662 189 630 220 598 252 630 220 662;220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0"],"j":[346,"252 662 220 630 252 598 284 630 252 662;284 441 284 -126 252 -189 189 -220 126 -220 94 -189 94 -158 126 -126 158 -158 126 -189;252 441 252 -126 220 -189 189 -220;158 441 284 441"],"k":[662,"220 662 220 0;252 662 252 0;567 441 252 126;410 252 598 0;378 252 567 0;126 662 252 662;472 441 662 441;126 0 346 0;472 0 662 0"],"l":[346,"220 662 220 0;252 662 252 0;126 662 252 662;126 0 346 0"],"m":[1040,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;598 346 662 410 756 441 819 441 914 410 945 346 945 0;819 441 882 410 914 346 914 0;126 441 252 441;126 0 346 0;472 0 693 0;819 0 1040 0"],"n":[693,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 441 252 441;126 0 346 0;472 0 693 0"],"o":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441"],"p":[662,"220 441 220 -220;252 441 252 -220;252 346 315 410 378 441 441 441 536 410 598 346 630 252 630 189 598 94 536 32 441 0 378 0 315 32 252 94;441 441 504 410 567 346 598 252 598 189 567 94 504 32 441 0;126 441 252 441;126 -220 346 -220"],"q":[630,"536 441 536 -220;567 441 567 -220;536 346 472 410 410 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 472 32 536 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;441 -220 662 -220"],"r":[536,"220 441 220 0;252 441 252 0;252 252 284 346 346 410 410 441 504 441 536 410 536 378 504 346 472 378 504 410;126 441 252 441;126 0 346 0"],"s":[536,"472 378 504 441 504 315 472 378 441 410 378 441 252 441 189 410 158 378 158 315 189 284 252 252 410 189 472 158 504 126;158 346 189 315 252 284 410 220 472 189 504 158 504 63 472 32 410 0 284 0 220 32 189 63 158 126 158 0 189 63"],"t":[472,"220 662 220 126 252 32 315 0 378 0 441 32 472 94;252 662 252 126 284 32 315 0;126 441 378 441"],"u":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0"],"v":[567,"158 441 346 0;189 441 346 63;536 441 346 0;94 441 284 441;410 441 598 441"],"w":[756,"189 441 315 0;220 441 315 94;441 441 315 0;441 441 567 0;472 441 567 94;693 441 567 0;94 441 315 441;598 441 788 441"],"x":[630,"189 441 536 0;220 441 567 0;567 441 189 0;126 441 315 441;441 441 630 441;126 0 315 0;441 0 630 0"],"y":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441"],"z":[567,"504 441 158 0;536 441 189 0;189 441 158 315 158 441 536 441;158 0 536 0 536 126 504 0"],"{":[441,"346 788 284 756 252 724 220 662 220 598 252 536 284 504 315 441 315 378 252 315;284 756 252 693 252 630 284 567 315 536 346 472 346 410 315 346 189 284 315 220 346 158 346 94 315 32 284 0 252 -63 252 -126 284 -189;252 252 315 189 315 126 284 63 252 32 220 -32 220 -94 252 -158 284 -189 346 -220"],"|":[252,"189 788 189 -220"],"}":[441,"220 788 284 756 315 724 346 662 346 598 315 536 284 504 252 441 252 378 315 315;284 756 315 693 315 630 284 567 252 536 220 472 220 410 252 346 378 284 252 220 220 158 220 94 252 32 284 0 315 -63 315 -126 284 -189;315 252 252 189 252 126 284 63 315 32 346 -32 346 -94 315 -158 284 -189 220 -220"],"~":[756,"158 189 158 252 189 346 252 378 315 378 378 346 504 252 567 220 630 220 693 252 724 315;158 252 189 315 252 346 315 346 378 315 504 220 567 189 630 189 693 220 724 315 724 378"],"\u00a0":[378,""],"\u00a1":[315,"220 0 252 63 220 441 189 63 220 0;220 63 220 252;220 598 252 630 220 662 189 630 220 598"],"\u00a2":[151,"536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;340 510 340 -94"],"\u00a5":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;227 170 567 170;227 246 567 246"],"\u00a6":[76,"227 236 227 -66;227 709 227 406"],"\u00a8":[567,"256 724 224 693 256 662 287 693 256 724;500 724 469 693 500 662 532 693 500 724"],"\u00a9":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;410 630 315 598 252 504 220 410 220 252 252 158 315 63 410 32 472 32 567 63 630 158 662 252 662 410 630 504 567 598 472 630 410 630;551 410 536 441 504 472 472 488 410 488 378 472 346 441 331 410 315 362 315 284 331 236 346 205 378 173 410 158 472 158 504 173 536 205 551 236;551 410 536 410 520 441 504 457 472 472 410 472 378 457 346 410 331 362 331 284 346 236 378 189 410 173 472 173 504 189 520 205 536 236 551 236"],"\u00aa":[315,"236 819 236 803 220 803 220 819 236 835 268 850 331 850 362 835 378 819 394 788 394 677 410 646 425 630;378 819 378 677 394 646 425 630 441 630;378 788 362 772 268 756 220 740 205 709 205 677 220 646 268 630 315 630 346 646 378 677;268 756 236 740 220 709 220 677 236 646 268 630"],"\u00ab":[454,"277 454 76 227 277 0;403 454 202 227 403 0"],"\u00ae":[693,"378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0 504 0 567 32 630 94 662 158 693 252 693 410 662 504 630 567 567 630 504 662 378 662;410 630 315 598 252 504 220 410 220 252 252 158 315 63 410 32 472 32 567 63 630 158 662 252 662 410 630 504 567 598 472 630 410 630;331 488 331 158;346 472 346 158 331 158;331 488 457 488 504 472 520 457 536 425 536 378 520 346 504 331 457 315 346 315;346 472 457 472 504 457 520 425 520 378 504 346 457 331 346 331;425 315 520 158 536 158;441 315 536 158"],"\u00b0":[249,"236 765 208 756 189 737 180 718 170 680 170 652 180 614 189 595 208 576 236 567 255 567 284 576 302 595 312 614 321 652 321 680 312 718 302 737 284 756 255 765 236 765;236 765 217 756 198 737 189 718 180 680 180 652 189 614 198 595 217 576 236 567;255 567 274 576 293 595 302 614 312 652 312 680 302 718 293 737 274 756 255 765"],"\u00b1":[655,"605 38 1058 38;832 643 832 189;605 416 1058 416"],"\u00b2":[315,"220 898 236 882 220 866 205 882 205 898 220 929 236 945 284 961 346 961 394 945 410 929 425 898 425 866 410 835 362 803 284 772 252 756 220 724 205 677 205 630;346 961 378 945 394 929 410 898 410 866 394 835 346 803 284 772;205 662 220 677 252 677 331 646 378 646 410 662 425 677;252 677 331 630 394 630 410 646 425 677 425 709"],"\u00b3":[315,"220 898 236 882 220 866 205 882 205 898 220 929 236 945 284 961 346 961 394 945 410 914 410 866 394 835 346 819 299 819;346 961 378 945 394 914 394 866 378 835 346 819;346 819 378 803 410 772 425 740 425 693 410 662 394 646 346 630 284 630 236 646 220 662 205 693 205 709 220 724 236 709 220 693;394 788 410 740 410 693 394 662 378 646 346 630"],"\u00b4":[378,"410 788 252 598;410 788 441 756 252 598"],"\u00b7":[302,"302 378 265 340 302 302 340 340 302 378"],"\u00b9":[315,"252 898 284 914 331 961 331 630;315 945 315 630;252 630 394 630"],"\u00ba":[249,"236 765 208 756 189 737 180 718 170 680 170 652 180 614 189 595 208 576 236 567 255 567 284 576 302 595 312 614 321 652 321 680 312 718 302 737 284 756 255 765 236 765;236 765 217 756 198 737 189 718 180 680 180 652 189 614 198 595 217 576 236 567;255 567 274 576 293 595 302 614 312 652 312 680 302 718 293 737 274 756 255 765"],"\u00bb":[454,"76 454 277 227 76 0;202 454 403 227 202 0"],"\u00bc":[680,"151 699 189 718 246 775 246 378;227 756 227 378;151 378 321 378;724 788 158 -220;737 340 737 -19;756 378 756 -19;756 378 548 94 850 94;680 -19 813 -19"],"\u00bd":[680,"151 699 189 718 246 775 246 378;227 756 227 378;151 378 321 378;724 788 158 -220;586 302 605 284 586 265 567 284 567 302 586 340 605 359 662 378 737 378 794 359 813 340 832 302 832 265 813 227 756 189 662 151 624 132 586 94 567 38 567 -19;737 378 775 359 794 340 813 302 813 265 794 227 737 189 662 151;567 19 586 38 624 38 718 0 775 0 813 19 832 38;624 38 718 -19 794 -19 813 0 832 38 832 76"],"\u00be":[680,"113 699 132 680 113 662 94 680 94 699 113 737 132 756 189 775 265 775 321 756 340 718 340 662 321 624 265 605 208 605;265 775 302 756 321 718 321 662 302 624 265 605;265 605 302 586 340 548 359 510 359 454 340 416 321 397 265 378 189 378 132 397 113 416 94 454 94 472 113 491 132 472 113 454;321 567 340 510 340 454 321 416 302 397 265 378;724 788 158 -220;737 340 737 -19;756 378 756 -19;756 378 548 94 850 94;680 -19 813 -19"],"\u00bf":[567,"504 126 472 158 504 189 536 158 536 126 504 63 472 32 410 0 315 0 220 32 189 63 158 126 158 189 189 252 220 284 346 346 346 441;315 0 252 32 220 63 189 126 189 189 220 252 284 315;346 598 378 630 346 662 315 630 346 598"],"\u00c0":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;252 1040 410 850;252 1040 220 1008 410 850"],"\u00c1":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;693 1071 536 882;693 1071 724 1040 536 882"],"\u00c2":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;268 788 394 866 520 788;268 788 394 850 520 788"],"\u00c3":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;220 813 220 850 239 907 277 926 315 926 353 907 428 850 466 832 504 832 542 850 561 888;220 850 239 888 277 907 315 907 353 888 428 832 466 813 504 813 542 832 561 888 561 926"],"\u00c4":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;288 945 256 914 288 882 319 914 288 945;531 945 500 914 531 882 563 914 531 945"],"\u00c5":[630,"378 662 158 0;378 662 598 0;378 567 567 0;220 189 504 189;94 0 284 0;472 0 662 0;350 1049 321 1040 302 1021 293 1002 284 964 284 936 293 898 302 879 321 860 350 850 369 850 397 860 416 879 425 898 435 936 435 964 425 1002 416 1021 397 1040 369 1049 350 1049;350 1049 331 1040 312 1021 302 1002 293 964 293 936 302 898 312 879 331 860 350 850;369 850 387 860 406 879 416 898 425 936 425 964 416 1002 406 1021 387 1040 369 1049"],"\u00c8":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;268 1040 425 850;268 1040 236 1008 425 850"],"\u00c9":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;646 1071 488 882;646 1071 677 1040 488 882"],"\u00ca":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;276 788 402 866 528 788;276 788 402 850 528 788"],"\u00cb":[662,"220 662 220 0;252 662 252 0;441 472 441 220;126 662 630 662 630 472 598 662;252 346 441 346;126 0 630 0 630 189 598 0;298 945 267 914 298 882 330 914 298 945;552 945 521 914 552 882 584 914 552 945"],"\u00cc":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;110 1040 268 850;110 1040 79 1008 268 850"],"\u00cd":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;488 1071 331 882;488 1071 520 1040 331 882"],"\u00ce":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;118 788 244 866 370 788;118 788 244 850 370 788"],"\u00cf":[346,"220 662 220 0;252 662 252 0;126 662 346 662;126 0 346 0;136 945 105 914 136 882 168 914 136 945;399 945 368 914 399 882 431 914 399 945"],"\u00d0":[693,"94 252 378 252;220 662 220 0;252 662 252 0;126 662 441 662 536 630 598 567 630 504 662 410 662 252 630 158 598 94 536 32 441 0 126 0;441 662 504 630 567 567 598 504 630 410 630 252 598 158 567 94 504 32 441 0"],"\u00d1":[724,"220 662 220 0;252 662 630 63;252 598 630 0;630 662 630 0;126 662 252 662;536 662 724 662;126 0 315 0;239 813 239 850 258 907 296 926 334 926 372 907 447 850 485 832 523 832 561 850 580 888;239 850 258 888 296 907 334 907 372 888 447 832 485 813 523 813 561 832 580 888 580 926"],"\u00d2":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 1040 441 850;284 1040 252 1008 441 850"],"\u00d3":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;662 1071 504 882;662 1071 693 1040 504 882"],"\u00d4":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;284 788 410 866 536 788;284 788 410 850 536 788"],"\u00d5":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;233 813 233 850 252 907 290 926 328 926 365 907 441 850 479 832 517 832 554 850 573 888;233 850 252 888 290 907 328 907 365 888 441 832 479 813 517 813 554 832 573 888 573 926"],"\u00d6":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;313 945 282 914 313 882 345 914 313 945;569 945 537 914 569 882 600 914 569 945"],"\u00d7":[567,"189 441 536 0 567 0;189 441 220 441 567 0;567 441 536 441 189 0;567 441 220 0 189 0"],"\u00d8":[693,"378 662 284 630 220 567 189 504 158 378 158 284 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158 662 284 662 378 630 504 598 567 536 630 441 662 378 662;378 662 315 630 252 567 220 504 189 378 189 284 220 158 252 94 315 32 378 0;441 0 504 32 567 94 598 158 630 284 630 378 598 504 567 567 504 630 441 662;652 737 142 -170"],"\u00d9":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;315 1040 472 850;315 1040 284 1008 472 850"],"\u00da":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;693 1071 536 882;693 1071 724 1040 536 882"],"\u00db":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;299 788 425 866 551 788;299 788 425 850 551 788"],"\u00dc":[756,"220 662 220 189 252 94 315 32 410 0 472 0 567 32 630 94 662 189 662 662;252 662 252 189 284 94 346 32 410 0;126 662 346 662;567 662 756 662;348 945 316 914 348 882 379 914 348 945;597 945 566 914 597 882 629 914 597 945"],"\u00dd":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;646 1071 488 882;646 1071 677 1040 488 882"],"\u00e0":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;220 819 378 630;220 819 189 788 378 630"],"\u00e1":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;536 788 378 598;536 788 567 756 378 598"],"\u00e2":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;268 536 394 614 520 536;268 536 394 598 520 536"],"\u00e3":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;202 605 202 643 220 699 258 718 296 718 334 699 410 643 447 624 485 624 523 643 542 680;202 643 220 680 258 699 296 699 334 680 410 624 447 605 485 605 523 624 542 680 542 718"],"\u00e4":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;279 724 248 693 279 662 311 693 279 724;540 724 508 693 540 662 571 693 540 724"],"\u00e5":[630,"220 378 220 346 189 346 189 378 220 410 284 441 410 441 472 410 504 378 536 315 536 94 567 32 598 0;504 378 504 94 536 32 598 0 630 0;504 315 472 284 284 252 189 220 158 158 158 94 189 32 284 0 378 0 441 32 504 94;284 252 220 220 189 158 189 94 220 32 284 0;331 860 302 850 284 832 274 813 265 775 265 747 274 709 284 690 302 671 331 662 350 662 378 671 397 690 406 709 416 747 416 775 406 813 397 832 378 850 350 860 331 860;331 860 312 850 293 832 284 813 274 775 274 747 284 709 293 690 312 671 331 662;350 662 369 671 387 690 397 709 406 747 406 775 397 813 387 832 369 850 350 860"],"\u00e8":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;205 819 362 630;205 819 173 788 362 630"],"\u00e9":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;520 788 362 598;520 788 551 756 362 598"],"\u00ea":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;260 536 386 614 512 536;260 536 386 598 512 536"],"\u00eb":[598,"189 252 567 252 567 315 536 378 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;536 252 536 346 504 410;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;263 724 231 693 263 662 294 693 263 724;525 724 493 693 525 662 556 693 525 724"],"\u00ec":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;79 819 236 630;79 819 47 788 236 630"],"\u00ed":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;394 788 236 598;394 788 425 756 236 598"],"\u00ee":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;118 536 244 614 370 536;118 536 244 598 370 536"],"\u00ef":[346,"220 441 220 0;252 441 252 0;126 441 252 441;126 0 346 0;148 724 116 693 148 662 179 693 148 724;388 724 356 693 388 662 419 693 388 724"],"\u00f1":[693,"220 441 220 0;252 441 252 0;252 346 315 410 410 441 472 441 567 410 598 346 598 0;472 441 536 410 567 346 567 0;126 441 252 441;126 0 346 0;472 0 693 0;214 605 214 643 233 699 271 718 309 718 346 699 422 643 460 624 498 624 535 643 554 680;214 643 233 680 271 699 309 699 346 680 422 624 460 605 498 605 535 624 554 680 554 718"],"\u00f2":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;220 819 378 630;220 819 189 788 378 630"],"\u00f3":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;536 788 378 598;536 788 567 756 378 598"],"\u00f4":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;268 536 394 614 520 536;268 536 394 598 520 536"],"\u00f5":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;202 605 202 643 220 699 258 718 296 718 334 699 410 643 447 624 485 624 523 643 542 680;202 643 220 680 258 699 296 699 334 680 410 624 447 605 485 605 523 624 542 680 542 718"],"\u00f6":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;280 724 249 693 280 662 312 693 280 724;539 724 507 693 539 662 570 693 539 724"],"\u00f7":[614,"346 567 315 536 346 504 378 536 346 567;346 252 315 220 346 189 378 220 346 252;142 378 567 378"],"\u00f8":[630,"346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94 598 189 598 252 567 346 504 410 410 441 346 441;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0;410 0 472 32 536 94 567 189 567 252 536 346 472 410 410 441;551 551 154 -154"],"\u00f9":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;252 819 410 630;252 819 220 788 410 630"],"\u00fa":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;567 788 410 598;567 788 598 756 410 598"],"\u00fb":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;284 536 410 614 536 536;284 536 410 598 536 536"],"\u00fc":[693,"220 441 220 94 252 32 346 0 410 0 504 32 567 94;252 441 252 94 284 32 346 0;567 441 567 0;598 441 598 0;126 441 252 441;472 441 598 441;567 0 693 0;320 724 289 693 320 662 352 693 320 724;562 724 530 693 562 662 593 693 562 724"],"\u00fd":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441;520 788 362 598;520 788 551 756 362 598"],"\u00ff":[598,"189 441 378 0;220 441 378 63;567 441 378 0 315 -126 252 -189 189 -220 158 -220 126 -189 158 -158 189 -189;126 441 315 441;441 441 630 441;271 724 240 693 271 662 303 693 271 724;516 724 485 693 516 662 548 693 516 724"],"\u2013":[614,"142 284 567 284"],"\u2014":[819,"189 284 756 284"],"\u201c":[472,"198 709 269 539;198 709 184 680 269 539;340 709 411 539;340 709 326 680 411 539"],"\u201d":[472,"170 652 99 482;170 652 184 624 99 482;312 652 241 482;312 652 326 624 241 482"],"\u2039":[302,"277 454 76 227 277 0"],"\u203a":[302,"76 454 277 227 76 0"],"\u20ac":[662,"598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0;94 227 435 227;94 302 435 302"],"\u0178":[662,"158 662 378 315 378 0;189 662 410 315 410 0;630 662 410 315;94 662 284 662;504 662 693 662;284 0 504 0;301 945 270 914 301 882 333 914 301 945;549 945 518 914 549 882 581 914 549 945"],"\u00b8":[662,"412 2 -5 410 -17 411 -33 411 -33 464 -63 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 0"],"\u00e7":[598,"401 -46 454 -76 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 -2 -5 386 -25 391 -30 401 -46;536 346 504 315 536 284 567 315 567 346 504 410 441 441 346 441 252 410 189 346 158 252 158 189 189 94 252 32 346 0 410 0 504 32 567 94;346 441 284 410 220 346 189 252 189 189 220 94 284 32 346 0"],"\u00a3":[567,"174 252 458 252;126 0 598 0 598 189 567 0;220 0 220 465 220 620 260 662 398 662 438 500 438 662 403 662;252 0 252 0 252 369 252 465 252 560 273 643 393 656"],"\u00df":[693,"468 662 531 630 562 598 594 536 594 472 562 410 531 378 468 346;250 0 126 0;504 346 567 315 598 284 630 220 630 126 598 63 567 32 504 0;464 346 504 346 598 315 630 284 662 220 662 126 630 63 598 32 504 0 382 0 382 110;468 346 562 378 594 410 626 472 626 536 594 598 562 630 468 662 416 662 378 662 284 630 252 598 220 536 220 447 220 0;378 662 315 630 284 598 252 536 252 457 252 0"],"\u00c7":[662,"412 2 -5 410 -17 411 -33 411 -33 464 -63 441 -172 304 -110 346 -110 394 -124 404 -97 416 -60 377 -51 378 0;598 567 630 472 630 662 598 567 536 630 441 662 378 662 284 630 220 567 189 504 158 410 158 252 189 158 220 94 284 32 378 0 441 0 536 32 598 94 630 158;378 662 315 630 252 567 220 504 189 410 189 252 220 158 252 94 315 32 378 0"]}});
})();
