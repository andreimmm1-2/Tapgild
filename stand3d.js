/* Builds a ready-to-slice 3MF for one Tapgild stand from an order's design.
   Shape: a tall plate (the face, rounded top corners) with a foot wall that leans 15 degrees over it, so the face leans back
   when the stand sits on a table. It prints FACE DOWN on the bed: the text, border and symbol are inlaid flush in the first
   0.8 mm (4 layers), so no supports are needed, the face is as smooth as the bed, and there are only a few colour changes.
   The front is drawn smoothly with the browser's own font engine, then turned into 0.2 mm cells (finer than the 0.4 mm nozzle),
   so the lettering is a real font, not blocks. Three colour parts: "Stand", "Detail" (border, symbol, tap line), "Text".
   Browser only (needs a canvas). No libraries. Used by admin.html. */
(function () {
  "use strict";
  var P = { W: 78, H: 93.6, T: 1.6, FOOT: 28, FOOTW: 50, ANG: 75, R: 10, INL: 0.6, RES: 0.1, BED: 250, GAP: 5, MINFONT: 5 };
  var FAMILY = '"Bricolage Grotesque", "Arial Black", Arial, sans-serif';

  function ready() { try { return Promise.all([document.fonts.load('800 20px "Bricolage Grotesque"'), document.fonts.load('700 20px "Bricolage Grotesque"'), document.fonts.load('400 20px "Instrument Serif"'), document.fonts.load('500 20px "JetBrains Mono"')]).catch(function () {}); } catch (e) { return Promise.resolve(); } }
  function clean(s) { return String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim(); }

  /* ---- draw the front, top-down, in millimetres ---- */
  function wrap(ctx, text, maxW, maxLines) {
    var words = text.split(" "), lines = [], cur = "";
    for (var i = 0; i < words.length; i++) {
      var t = cur ? cur + " " + words[i] : words[i];
      if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = words[i]; } else cur = t;
    }
    if (cur) lines.push(cur);
    if (lines.length === 2 && words.length > 2) {   /* balance the two lines so a single word isn't left alone */
      var best = lines, bw = Math.max(ctx.measureText(lines[0]).width, ctx.measureText(lines[1]).width);
      for (var k = 1; k < words.length; k++) { var l0 = words.slice(0, k).join(" "), l1 = words.slice(k).join(" "), w = Math.max(ctx.measureText(l0).width, ctx.measureText(l1).width); if (w < bw - 1e-6) { bw = w; best = [l0, l1]; } }
      lines = best;
    }
    if (lines.length > maxLines) return null;
    for (var j = 0; j < lines.length; j++) if (ctx.measureText(lines[j]).width > maxW) return null;
    return lines;
  }
  function fitText(ctx, text, weight, maxW, maxSize, maxLines) {
    var size, lines;
    for (size = maxSize; size >= P.MINFONT - 1e-9; size -= 0.25) { ctx.font = weight + " " + size + "px " + FAMILY; lines = wrap(ctx, text, maxW, maxLines); if (lines) return { lines: lines, size: size, ok: true, weight: weight }; }
    ctx.font = weight + " " + P.MINFONT + "px " + FAMILY; var w = text.split(" "), l = []; /* too long: shorten with a dot */
    while (text.length > 1 && !(l = wrap(ctx, text, maxW, maxLines))) text = text.slice(0, -1);
    return { lines: l || [text], size: P.MINFONT, ok: false, weight: weight };
  }
  function blockH(f) { return f.lines.length * f.size * 1.12; }
  function plate(ctx, inset, R) {   /* top corners rounded, bottom square */
    var Wd = P.W, H = P.H, r = Math.max(0, R - inset);
    ctx.beginPath(); ctx.moveTo(inset, H - inset); ctx.lineTo(inset, inset + r);
    if (r > 0) ctx.arc(inset + r, inset + r, r, Math.PI, 1.5 * Math.PI); else ctx.lineTo(inset, inset);
    ctx.lineTo(Wd - inset - r, inset);
    if (r > 0) ctx.arc(Wd - inset - r, inset + r, r, 1.5 * Math.PI, 2 * Math.PI); else ctx.lineTo(Wd - inset, inset);
    ctx.lineTo(Wd - inset, H - inset); ctx.closePath();
  }
  function paint(d) {
    var W = P.W, H = P.H, res = P.RES, nx = Math.round(W / res), ny = Math.round(H / res), warn = [];
    function mk() { var c = document.createElement("canvas"); c.width = nx; c.height = ny; var x = c.getContext("2d", { willReadFrequently: true }); x.setTransform(1 / res, 0, 0, 1 / res, 0, 0); return { c: c, x: x }; }
    var M = mk(), A = mk(), T = mk(), inner = W - 20;
    M.x.fillStyle = "#000"; plate(M.x, 0, P.R); M.x.fill();
    A.x.fillStyle = A.x.strokeStyle = "#000";
    if (d.border !== "none") { A.x.lineWidth = 1.2; A.x.lineJoin = "miter"; plate(A.x, 4.6, P.R); A.x.stroke(); }
    if (d.icon !== "none") { A.x.lineWidth = 1.3; A.x.beginPath(); A.x.arc(W / 2, 17, 8.2, 0, 2 * Math.PI); A.x.stroke(); A.x.beginPath(); A.x.arc(W / 2, 17, 3.8, 0, 2 * Math.PI); A.x.fill(); }
    var head = clean(d.headline), sub = clean(d.sub), cta = clean(d.cta), cap = { h: 15, s: 7.5, c: 6.5 }, h, s, c, tries = 0;
    for (;;) {
      var tmp = T.x; h = head ? fitText(tmp, head, 800, inner, cap.h, 2) : null; s = sub ? fitText(tmp, sub, 700, inner, cap.s, 2) : null; c = cta ? fitText(tmp, cta, 700, inner, cap.c, 2) : null;
      var top = 31, ctaTop = H - 10 - (c ? blockH(c) : 0), need = (h ? blockH(h) : 0) + (h && s ? 2.5 : 0) + (s ? blockH(s) : 0);
      if (need <= ctaTop - 4 - top || tries++ > 40 || (h && h.size <= P.MINFONT && (!s || s.size <= P.MINFONT))) break;
      if (h && (!s || cap.h / 15 >= cap.s / 7.5)) cap.h *= 0.94; else cap.s *= 0.94;
    }
    if ((h && !h.ok) || (s && !s.ok) || (c && !c.ok)) warn.push("A line of text is too long to print clearly, so it was shortened");
    if (need > ctaTop - 4 - top + 0.01) warn.push("There is too much text to fit, shorten the name or small line");
    function put(f, ctx, yTop) { ctx.font = f.weight + " " + f.size + "px " + FAMILY; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; f.lines.forEach(function (l, i) { ctx.fillText(l, W / 2, yTop + i * f.size * 1.12 + f.size * 0.84); }); }
    T.x.fillStyle = "#000";
    var y = top + Math.max(0, (ctaTop - 4 - top - need) / 2 - 1);
    if (h) { put(h, T.x, y); y += blockH(h) + 2.5; }
    if (s) put(s, T.x, y);
    if (c) put(c, A.x, ctaTop);
    var m = M.x.getImageData(0, 0, nx, ny).data, a = A.x.getImageData(0, 0, nx, ny).data, t = T.x.getImageData(0, 0, nx, ny).data, L = new Int8Array(nx * ny), i;
    for (i = 0; i < nx * ny; i++) L[i] = m[i * 4 + 3] < 128 ? -1 : t[i * 4 + 3] >= 128 ? 2 : a[i * 4 + 3] >= 128 ? 1 : 0;
    return { L: L, nx: nx, ny: ny, warn: warn };
  }


  /* ---- 1:1 with the design: draw the same picture the customer designed, then turn it into cells ---- */
  function hexRgb(h) { h = String(h).replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function num(e, k, dflt) { var v = parseFloat(e.getAttribute(k)); return isFinite(v) ? v : dflt; }
  function drawNode(ctx, el, minSW) {
    var tag = el.tagName.toLowerCase(), fill = el.getAttribute("fill"), stroke = el.getAttribute("stroke"), i;
    if (tag === "defs" || tag === "title") return;
    if (tag === "g") { for (i = 0; i < el.children.length; i++) drawNode(ctx, el.children[i], minSW); return; }
    if (fill && fill.indexOf("url(") === 0) return;                      /* the faint layer-line overlay: not part of the print */
    var sw = Math.max(num(el, "stroke-width", 1), minSW);
    ctx.fillStyle = fill && fill !== "none" ? fill : "transparent"; ctx.strokeStyle = stroke && stroke !== "none" ? stroke : "transparent"; ctx.lineWidth = sw;
    ctx.lineCap = el.getAttribute("stroke-linecap") || "butt"; ctx.lineJoin = el.getAttribute("stroke-linejoin") || "miter";
    var doFill = !!fill && fill !== "none", doStroke = !!stroke && stroke !== "none";
    if (tag === "path") { var p = new Path2D(el.getAttribute("d")); if (doFill) ctx.fill(p); if (doStroke) ctx.stroke(p); }
    else if (tag === "rect") {
      var x = num(el, "x", 0), y = num(el, "y", 0), w = num(el, "width", 0), h = num(el, "height", 0), rx = Math.min(num(el, "rx", 0), w / 2, h / 2);
      ctx.beginPath(); if (rx > 0 && ctx.roundRect) ctx.roundRect(x, y, w, h, rx); else ctx.rect(x, y, w, h);
      if (doFill) ctx.fill(); if (doStroke) ctx.stroke();
    } else if (tag === "circle") { ctx.beginPath(); ctx.arc(num(el, "cx", 0), num(el, "cy", 0), num(el, "r", 0), 0, 2 * Math.PI); if (doFill) ctx.fill(); if (doStroke) ctx.stroke(); }
    else if (tag === "line") { ctx.beginPath(); ctx.moveTo(num(el, "x1", 0), num(el, "y1", 0)); ctx.lineTo(num(el, "x2", 0), num(el, "y2", 0)); if (doStroke) ctx.stroke(); }
    else if (tag === "text") {
      ctx.font = (el.getAttribute("font-weight") || 400) + " " + num(el, "font-size", 12) + "px " + (el.getAttribute("font-family") || "sans-serif");
      ctx.textAlign = el.getAttribute("text-anchor") === "middle" ? "center" : "left"; ctx.textBaseline = "alphabetic";
      if ("letterSpacing" in ctx) ctx.letterSpacing = el.getAttribute("letter-spacing") ? parseFloat(el.getAttribute("letter-spacing")) + "px" : "0px";
      ctx.fillStyle = fill || "#000";
      var spans = el.querySelectorAll("tspan");
      if (spans.length) { for (i = 0; i < spans.length; i++) ctx.fillText(spans[i].textContent, num(spans[i], "x", num(el, "x", 0)), num(spans[i], "y", num(el, "y", 0))); }
      else ctx.fillText(el.textContent, num(el, "x", 0), num(el, "y", 0));
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    }
  }
  function boxR(m, nx, ny, r, grow) {   /* square grow (or shrink) of a mask by r cells, done one direction at a time so it stays fast */
    var t = new Uint8Array(m.length), o = new Uint8Array(m.length), i, j, k;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var h = grow ? 0 : 1;
      for (k = -r; k <= r; k++) { var x = i + k, v = x < 0 || x >= nx ? 0 : m[j * nx + x]; if (grow ? v : !v) { h = grow ? 1 : 0; break; } }
      t[j * nx + i] = h;
    }
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
      var h2 = grow ? 0 : 1;
      for (k = -r; k <= r; k++) { var y = j + k, v2 = y < 0 || y >= ny ? 0 : t[y * nx + i]; if (grow ? v2 : !v2) { h2 = grow ? 1 : 0; break; } }
      o[j * nx + i] = h2;
    }
    return o;
  }
  function thicken(m, nx, ny) {      /* thin lines (under about 0.7 mm) get fatter so the printer can lay them down; thick parts are left alone */
    var ro = Math.round(0.3 / P.RES), rg = Math.round(0.2 / P.RES);
    var opened = boxR(boxR(m, nx, ny, ro, false), nx, ny, ro, true), thin = new Uint8Array(m.length), i;
    for (i = 0; i < m.length; i++) thin[i] = m[i] && !opened[i] ? 1 : 0;
    var g = boxR(thin, nx, ny, rg, true), out = new Uint8Array(m.length);
    for (i = 0; i < m.length; i++) out[i] = m[i] || g[i] ? 1 : 0;
    return out;
  }
  function paintDesign(d) {
    var W = P.W, H = P.H, res = P.RES, nx = Math.round(W / res), ny = Math.round(H / res), warn = [];
    if (!window.StickerArt) throw new Error("sticker.js is missing");
    var svg = window.StickerArt.render(d), c = document.createElement("canvas"); c.width = nx; c.height = ny;
    var ctx = c.getContext("2d", { willReadFrequently: true }), sc = nx / 300, minSW = 0.5 / (W / 300);
    ctx.setTransform(sc, 0, 0, ny / 360, 0, 0);
    for (var i = 0; i < svg.children.length; i++) drawNode(ctx, svg.children[i], minSW);
    var px = ctx.getImageData(0, 0, nx, ny).data, cols = [hexRgb(d.bg), hexRgb(d.accent), hexRgb(d.text)], L = new Int8Array(nx * ny), m1 = new Uint8Array(nx * ny), m2 = new Uint8Array(nx * ny), k;
    for (k = 0; k < nx * ny; k++) {
      if (px[k * 4 + 3] < 128) { L[k] = -1; continue; }
      var best = 0, bd = 1e12;
      [0, 2, 1].forEach(function (ci) { var cc = cols[ci], dd = Math.pow(px[k * 4] - cc[0], 2) + Math.pow(px[k * 4 + 1] - cc[1], 2) + Math.pow(px[k * 4 + 2] - cc[2], 2); if (dd < bd - 1e-6) { bd = dd; best = ci; } });
      L[k] = best; if (best === 1) m1[k] = 1; else if (best === 2) m2[k] = 1;
    }
    var t1 = thicken(m1, nx, ny), t2 = thicken(m2, nx, ny);
    for (k = 0; k < nx * ny; k++) if (L[k] >= 0) L[k] = t2[k] ? 2 : t1[k] ? 1 : 0;
    var n1 = 0, n2 = 0; for (k = 0; k < nx * ny; k++) { if (L[k] === 1) n1++; else if (L[k] === 2) n2++; }
    if (!n1 && !n2) warn.push("The design has no detail or text colour showing: check the colours");
    return { L: L, nx: nx, ny: ny, warn: warn };
  }

  /* ---- mesh builder ---- */
  function Mesh() { this.v = []; this.t = []; }
  Mesh.prototype.box = function (x0, y0, z0, x1, y1, z1) {
    var b = this.v.length / 3;
    this.v.push(x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
    this.t.push(b, b + 2, b + 1, b, b + 3, b + 2, b + 4, b + 5, b + 6, b + 4, b + 6, b + 7, b, b + 1, b + 5, b, b + 5, b + 4, b + 1, b + 2, b + 6, b + 1, b + 6, b + 5, b + 2, b + 3, b + 7, b + 2, b + 7, b + 6, b + 3, b, b + 4, b + 3, b + 4, b + 7);
  };
  Mesh.prototype.hex = function (q) {   /* a convex 8 corner solid; every triangle is turned to face outwards */
    var b = this.v.length / 3, i, cx = 0, cy = 0, cz = 0, v = this.v;
    q.forEach(function (p) { v.push(p[0], p[1], p[2]); cx += p[0] / 8; cy += p[1] / 8; cz += p[2] / 8; });
    var quads = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], t = this.t;
    quads.forEach(function (f) { [[f[0], f[1], f[2]], [f[0], f[2], f[3]]].forEach(function (tr) {
      var A = q[tr[0]], B = q[tr[1]], C = q[tr[2]], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      var n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = [(A[0] + B[0] + C[0]) / 3 - cx, (A[1] + B[1] + C[1]) / 3 - cy, (A[2] + B[2] + C[2]) / 3 - cz];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) t.push(b + tr[0], b + tr[1], b + tr[2]); else t.push(b + tr[0], b + tr[2], b + tr[1]); }); });
  };
  Mesh.prototype.volume = function () {
    var s = 0, v = this.v, t = this.t;
    for (var i = 0; i < t.length; i += 3) { var a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3; s += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]); }
    return s / 6;
  };

  /* one box per run of cells, merging identical runs of neighbouring rows so the file stays small */
  function boxes(R, pred, z0, z1, mesh) {
    var nx = R.nx, ny = R.ny, res = P.RES, H = P.H, open = {}, r, i;
    function close(k, endRow) { var o = open[k]; mesh.box(P.W - o.b * res, H - endRow * res, z0, P.W - o.a * res, H - o.r0 * res, z1)   /* x is mirrored: the face is seen from the bed side, so it reads correctly when you flip the stand over */; delete open[k]; }
    for (r = 0; r <= ny; r++) {
      var runs = {}, a = -1;
      if (r < ny) for (i = 0; i <= nx; i++) {
        var on = i < nx && pred(R.L[r * nx + i]);
        if (on && a < 0) a = i; else if (!on && a >= 0) { runs[a + "," + i] = { a: a, b: i, r0: r }; a = -1; }
      }
      Object.keys(open).forEach(function (k) { if (!runs[k]) close(k, r); });
      Object.keys(runs).forEach(function (k) { if (!open[k]) open[k] = runs[k]; });
    }
  }
  function build(d) {
    var R = paintDesign(d), W = P.W, T = P.T, zi = P.INL, body = new Mesh(), detail = new Mesh(), text = new Mesh();
    boxes(R, function (v) { return v === 0; }, 0, zi, body);        /* front layer of the stand colour */
    boxes(R, function (v) { return v >= 0; }, zi, T, body);         /* the rest of the plate, same outline */
    boxes(R, function (v) { return v === 1; }, 0, zi, detail);
    boxes(R, function (v) { return v === 2; }, 0, zi, text);
    var a = P.ANG * Math.PI / 180, sy = P.FOOT * Math.cos(a), sz = P.FOOT * Math.sin(a), tw = T / Math.sin(a);
    var yz = [[0, T], [tw, T], [tw + sy, T + sz], [sy, T + sz]], hp = [];
    [(W - P.FOOTW) / 2, (W + P.FOOTW) / 2].forEach(function (x) { yz.forEach(function (p) { hp.push([x, p[0], p[1]]); }); });   /* the foot is narrower than the plate to save plastic */
    body.hex(hp);                                  /* the foot leans 15 degrees over the face, so the face leans back when it stands */
    return { parts: [body, detail, text], warn: R.warn };
  }

  /* ---- 3MF (a zip with three small text files) ---- */
  var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var parts = [], central = [], off = 0;
    function u16(n) { return [n & 255, (n >> 8) & 255]; } function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = utf8(f.name), data = utf8(f.data), crc = crc32(data);
      var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += head.length + name.length + data.length;
    });
    var csize = 0; central.forEach(function (c) { csize += c.length; });
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(csize), u32(off), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: "model/3mf" });
  }
  function esc(s) { return String(s).replace(/[<>&"']/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]; }); }
  function meshXml(m) {
    var v = [], t = [], i;
    for (i = 0; i < m.v.length; i += 3) v.push('<vertex x="' + m.v[i].toFixed(3) + '" y="' + m.v[i + 1].toFixed(3) + '" z="' + m.v[i + 2].toFixed(3) + '"/>');
    for (i = 0; i < m.t.length; i += 3) t.push('<triangle v1="' + m.t[i] + '" v2="' + m.t[i + 1] + '" v3="' + m.t[i + 2] + '"/>');
    return "<mesh><vertices>" + v.join("") + "</vertices><triangles>" + t.join("") + "</triangles></mesh>";
  }
  function plan(copies) {
    var per = Math.max(1, Math.floor((P.BED + P.GAP) / (P.W + P.GAP))) * Math.max(1, Math.floor((P.BED + P.GAP) / (P.H + P.GAP)));
    var cols = Math.max(1, Math.floor((P.BED + P.GAP) / (P.W + P.GAP)));
    return { per: per, cols: cols, plates: Math.max(1, Math.ceil(copies / per)) };
  }
  /* design: a cleaned StickerArt design. names: {bg, accent, text} colour names. copies: how many stands on this file. */
  function make3mf(d, names, copies, opts) {
    var B = build(d), colours = [d.bg, d.accent, d.text], labels = ["Stand colour " + names.bg, "Detail colour " + names.accent, "Text colour " + names.text];
    var base = colours.map(function (c, i) { return '<base name="' + esc(labels[i]) + '" displaycolor="' + c.toUpperCase() + 'FF"/>'; }).join("");
    var meshes = B.parts.map(meshXml);
    var pl = plan(copies), n = Math.max(1, Math.min(copies, pl.per)), objs = "", items = "", cfgObjs = "", k;
    for (k = 0; k < n; k++) {   /* every copy is its own object, so each one keeps its three colour parts in the slicer */
      var b0 = k * 4 + 1, asm = b0 + 3;
      B.parts.forEach(function (m, i) { objs += '<object id="' + (b0 + i) + '" type="model" pid="10" pindex="' + i + '" name="' + esc(labels[i]) + '">' + meshes[i] + "</object>"; });
      objs += '<object id="' + asm + '" type="model" name="Tapgild stand ' + (k + 1) + '"><components><component objectid="' + b0 + '"/><component objectid="' + (b0 + 1) + '"/><component objectid="' + (b0 + 2) + '"/></components></object>';
      var col = k % pl.cols, row = Math.floor(k / pl.cols);
      items += '<item objectid="' + asm + '" transform="1 0 0 0 1 0 0 0 1 ' + (8 + col * (P.W + P.GAP)).toFixed(1) + " " + (8 + row * (P.H + P.GAP)).toFixed(1) + ' 0"/>';
      cfgObjs += '<object id="' + asm + '"><metadata key="name" value="Tapgild stand ' + (k + 1) + '"/><metadata key="extruder" value="1"/>' + labels.map(function (l, i) { return '<part id="' + (b0 + i) + '" subtype="normal_part"><metadata key="name" value="' + esc(l) + '"/><metadata key="extruder" value="' + (i + 1) + '"/></part>'; }).join("") + "</object>";
    }
    var model = '<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">Tapgild stand</metadata><resources><basematerials id="10">' + base + "</basematerials>" + objs + "</resources><build>" + items + "</build></model>";
    var ct = '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
    var rel = '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
    /* Slicer settings (Bambu / Orca style, which Elegoo Slicer reads): each colour part goes on its own filament, 1 = stand, 2 = detail, 3 = text. */
    var cfg = '<?xml version="1.0" encoding="UTF-8"?><config>' + cfgObjs + "</config>";
    return { blob: zip([{ name: "[Content_Types].xml", data: ct }, { name: "_rels/.rels", data: rel }, { name: "3D/3dmodel.model", data: model }, { name: "Metadata/model_settings.config", data: cfg }].concat([{ name: "Metadata/project_settings.config", data: JSON.stringify({ filament_colour: colours.map(function (c) { return c.toUpperCase(); }), filament_type: ["PLA", "PLA", "PLA"], layer_height: "0.2", initial_layer_print_height: "0.2", wall_loops: "2", top_shell_layers: "3", bottom_shell_layers: "3", sparse_infill_density: "10%" }) }])), warn: B.warn, onFile: n, perPlate: pl.per, mesh: B, model: model };
  }
  var api = { make3mf: make3mf, build: build, params: P, plan: plan, ready: ready };
  if (typeof window !== "undefined") window.Stand3D = api; if (typeof module !== "undefined") module.exports = api;
})();
