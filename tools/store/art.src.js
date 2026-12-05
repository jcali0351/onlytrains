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
