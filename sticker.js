/* Draws the sticker as an SVG from a small "design" object.
   Used by the order page (live preview + confirmation) and the admin page (what to print).
   Text is only ever set with textContent and colours are checked, so a design can't inject anything. */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var HEX = /^#[0-9a-fA-F]{6}$/;

  /* Filament colours. The list comes from config.js (window.SITE.colours); this is the fallback. */
  var FALLBACK = [["Black", "#141414", true], ["White", "#F2F0EA", true], ["Grey", "#8A8D91", true], ["Yellow", "#F2C230", true], ["Orange", "#E87A1E", true], ["Red", "#C0281E", true], ["Green", "#2A7A4B", true], ["Blue", "#1F4E9E", false], ["Purple", "#6B3FA0", false], ["Pink", "#E86FA0", false]];
  function colours() {
    var c = window.SITE && window.SITE.colours, out = [];
    if (c && c.length) c.forEach(function (x) { if (x && HEX.test(x.hex || "") && x.name) out.push({ name: String(x.name).slice(0, 20), hex: x.hex.toLowerCase(), stock: x.stock !== false }); });
    if (!out.length) FALLBACK.forEach(function (x) { out.push({ name: x[0], hex: x[1].toLowerCase(), stock: x[2] }); });
    return out;
  }
  var COLS = colours();
  function H(name, dflt) { for (var i = 0; i < COLS.length; i++) if (COLS[i].name === name) return COLS[i].hex; return dflt; }
  function colourName(hex) { hex = String(hex || "").toLowerCase(); for (var i = 0; i < COLS.length; i++) if (COLS[i].hex === hex) return COLS[i].name; return hex; }
  function inStock(hex) { hex = String(hex || "").toLowerCase(); for (var i = 0; i < COLS.length; i++) if (COLS[i].hex === hex) return COLS[i].stock; return false; }
  var K = H("Black", "#141414"), W = H("White", "#f2f0ea"), Y = H("Yellow", "#f2c230");
  var PRESETS = {
    "Black and yellow": { bg: K, accent: Y, text: W },
    "Black and white": { bg: K, accent: W, text: W },
    "White and black": { bg: W, accent: K, text: K },
    "Red and white": { bg: H("Red", "#c0281e"), accent: W, text: W },
    "Green and white": { bg: H("Green", "#2a7a4b"), accent: W, text: W },
    "Orange and black": { bg: H("Orange", "#e87a1e"), accent: K, text: K }
  };
  function presetReady(p) { return inStock(p.bg) && inStock(p.accent) && inStock(p.text); }
  var FONTS = {
    bold:    { label: "Bold",    family: "'Bricolage Grotesque','Arial Black',system-ui,sans-serif", weight: 800, w: 0.58, k: 1 },
    classic: { label: "Classic", family: "'Instrument Serif',Georgia,'Times New Roman',serif",        weight: 400, w: 0.46, k: 1.18 },
    mono:    { label: "Mono",    family: "'JetBrains Mono',Consolas,'Courier New',monospace",         weight: 500, w: 0.62, k: 0.9 }
  };
  var BORDERS = ["none", "thin", "double", "bold"];
  var ICONS = ["phone", "ripple", "none"];
  var CORNERS = ["round", "square"];

  function defaults() {
    var p = PRESETS["Black and yellow"];
    return { preset: "Black and yellow", bg: p.bg, accent: p.accent, text: p.text, font: "bold", border: "thin", corners: "round",
             icon: "phone", headline: "", sub: "Follow · Menu · Reviews", cta: "Tap your phone here" };
  }
  function clean(d) {
    var o = defaults(); d = d || {};
    ["bg", "accent", "text"].forEach(function (k) { if (HEX.test(d[k] || "")) o[k] = d[k]; });
    if (Object.prototype.hasOwnProperty.call(FONTS, d.font)) o.font = d.font;
    if (BORDERS.indexOf(d.border) > -1) o.border = d.border;
    if (ICONS.indexOf(d.icon) > -1) o.icon = d.icon;
    if (CORNERS.indexOf(d.corners) > -1) o.corners = d.corners;
    if (Object.prototype.hasOwnProperty.call(PRESETS, d.preset)) o.preset = d.preset;
    o.headline = String(d.headline == null ? "" : d.headline).slice(0, 28);
    o.sub = String(d.sub == null ? o.sub : d.sub).slice(0, 40);
    o.cta = String(d.cta == null ? o.cta : d.cta).slice(0, 28);
    return o;
  }

  function mk(tag, attrs, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function split(s, max) {               // one line, or two lines split near the middle
    if (s.length <= max) return [s];
    var mid = Math.round(s.length / 2), best = -1, i;
    for (i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    return best < 0 ? [s] : [s.slice(0, best), s.slice(best + 1)];
  }

  function render(design) {
    var d = clean(design), F = FONTS[d.font], svg = mk("svg", { viewBox: "0 0 300 360", role: "img", "aria-label": "Stand preview" });
    var hasIcon = d.icon !== "none", r = d.corners === "round" ? 22 : 0;
    /* A plate with rounded top corners and a square bottom, like the printed stand. */
    function plateD(x, y, w, h, rt) { rt = Math.max(0, Math.min(rt, w / 2, h / 2)); return "M" + x + " " + (y + h) + " L" + x + " " + (y + rt) + (rt ? " Q" + x + " " + y + " " + (x + rt) + " " + y : "") + " L" + (x + w - rt) + " " + y + (rt ? " Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + rt) : "") + " L" + (x + w) + " " + (y + h) + " Z"; }
    function frame(x, y, w, h, rt, sw) { return mk("path", { d: plateD(x, y, w, h, rt), fill: "none", stroke: d.accent, "stroke-width": sw, "stroke-linejoin": "round" }); }
    r = d.corners === "round" ? 34 : 0;
    svg.appendChild(mk("path", { "data-part": "bg", d: plateD(0, 0, 300, 360, r), fill: d.bg }));
    var defs = mk("defs"), pat = mk("pattern", { id: "tg-layers", width: 4, height: 3, patternUnits: "userSpaceOnUse" });   // faint 3D print layer lines
    pat.appendChild(mk("rect", { width: 4, height: 1, fill: "#000", opacity: 0.08 })); defs.appendChild(pat); svg.appendChild(defs);
    if (d.border === "thin") svg.appendChild(frame(10, 10, 280, 340, Math.max(0, r - 8), 1.6));
    if (d.border === "double") {
      svg.appendChild(frame(9, 9, 282, 342, Math.max(0, r - 7), 2.4));
      svg.appendChild(frame(16, 16, 268, 328, Math.max(0, r - 13), 0.9));
    }
    if (d.border === "bold") svg.appendChild(frame(12, 12, 276, 336, Math.max(0, r - 9), 6));

    var shift = hasIcon ? 0 : -34;
    if (d.icon === "phone") {
      var g = mk("g", { "data-part": "icon" });
      g.appendChild(mk("rect", { x: 128, y: 40, width: 44, height: 74, rx: 9, fill: "none", stroke: d.accent, "stroke-width": 3 }));
      g.appendChild(mk("line", { x1: 142, y1: 49, x2: 158, y2: 49, stroke: d.accent, "stroke-width": 2.5, "stroke-linecap": "round" }));
      g.appendChild(mk("circle", { cx: 150, cy: 84, r: 4.5, fill: d.accent }));
      g.appendChild(mk("circle", { cx: 150, cy: 84, r: 12, fill: "none", stroke: d.accent, "stroke-width": 1.6, opacity: 0.7 }));
      g.appendChild(mk("circle", { cx: 150, cy: 84, r: 19, fill: "none", stroke: d.accent, "stroke-width": 1.2, opacity: 0.4 }));
      svg.appendChild(g);
    } else if (d.icon === "ripple") {
      var g2 = mk("g", { "data-part": "icon" });
      g2.appendChild(mk("circle", { cx: 150, cy: 78, r: 7, fill: d.accent }));
      [16, 26, 36].forEach(function (rr, i) { g2.appendChild(mk("circle", { cx: 150, cy: 78, r: rr, fill: "none", stroke: d.accent, "stroke-width": 2 - i * 0.4, opacity: 0.85 - i * 0.25 })); });
      svg.appendChild(g2);
    }

    var text = d.headline || "Your shop name", lines = split(text, 14), longest = Math.max.apply(null, lines.map(function (l) { return l.length; }));
    var size = Math.max(16, Math.min(50 * F.k, 236 / (longest * F.w)));
    var cy = 196 + shift - (lines.length - 1) * size * 0.5;
    var h = mk("text", { "data-part": "headline", x: 150, "text-anchor": "middle", fill: d.text, "font-family": F.family, "font-weight": F.weight, "font-size": size.toFixed(1) });
    lines.forEach(function (l, i) { var t = mk("tspan", { x: 150, y: (cy + i * size * 1.05).toFixed(1) }, l); h.appendChild(t); });
    svg.appendChild(h);
    var ruleY = cy + (lines.length - 1) * size * 1.05 + 22;
    svg.appendChild(mk("line", { x1: 126, y1: ruleY, x2: 174, y2: ruleY, stroke: d.accent, "stroke-width": 2, "stroke-linecap": "round" }));
    if (d.sub) svg.appendChild(mk("text", { "data-part": "sub", x: 150, y: (ruleY + 28).toFixed(1), "text-anchor": "middle", fill: d.text, opacity: 0.85, "font-family": FONTS.mono.family, "font-size": Math.min(13, 250 / (d.sub.length * 0.62)).toFixed(1) }, d.sub));
    if (d.cta) {
      var s = Math.min(13, 200 / (d.cta.length * 0.6)), w = Math.min(250, d.cta.length * s * 0.64 + 34);
      svg.appendChild(mk("rect", { "data-part": "cta", x: (150 - w / 2).toFixed(1), y: 296, width: w.toFixed(1), height: 32, rx: 16, fill: d.accent }));
      svg.appendChild(mk("text", { "data-part": "cta", x: 150, y: 316, "text-anchor": "middle", fill: d.bg, "font-family": FONTS.bold.family, "font-weight": 800, "font-size": s.toFixed(1) }, d.cta));
    }
    svg.appendChild(mk("rect", { x: 0, y: 0, width: 300, height: 360, rx: r, fill: "url(#tg-layers)", "pointer-events": "none" }));
    return svg;
  }

  function lum(hex) {
    var c = [1, 3, 5].map(function (i) { var v = parseInt(hex.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  /* Draws a design onto any canvas area (used by the 3D view and pictures). Same shapes as the SVG, in solid print colours. */
  function num(e, k, dflt) { var v = parseFloat(e.getAttribute(k)); return isFinite(v) ? v : dflt; }
  function drawNode(c, e) {
    var tag = e.tagName.toLowerCase(), fill = e.getAttribute("fill"), stroke = e.getAttribute("stroke"), i;
    if (tag === "defs" || (fill && fill.indexOf("url(") === 0)) return;
    if (tag === "g") { for (i = 0; i < e.children.length; i++) drawNode(c, e.children[i]); return; }
    var F = !!fill && fill !== "none", K = !!stroke && stroke !== "none", x = num(e, "x", 0), y = num(e, "y", 0);
    if (F) c.fillStyle = fill; if (K) c.strokeStyle = stroke;
    c.lineWidth = Math.max(num(e, "stroke-width", 1), 1.9); c.lineCap = e.getAttribute("stroke-linecap") || "butt"; c.lineJoin = e.getAttribute("stroke-linejoin") || "miter";
    if (tag === "text") {
      c.font = (e.getAttribute("font-weight") || 400) + " " + num(e, "font-size", 12) + "px " + e.getAttribute("font-family"); c.textAlign = "center"; c.textBaseline = "alphabetic";
      var sp = e.querySelectorAll("tspan"); if (sp.length) for (i = 0; i < sp.length; i++) c.fillText(sp[i].textContent, num(sp[i], "x", x), num(sp[i], "y", y)); else c.fillText(e.textContent, x, y);
      return;
    }
    if (tag === "path") { var p = new Path2D(e.getAttribute("d")); if (F) c.fill(p); if (K) c.stroke(p); return; }
    c.beginPath();
    if (tag === "rect") { var w = num(e, "width", 0), h = num(e, "height", 0), r = Math.min(num(e, "rx", 0), w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    else if (tag === "circle") c.arc(num(e, "cx", 0), num(e, "cy", 0), num(e, "r", 0), 0, 7);
    else if (tag === "line") { c.moveTo(num(e, "x1", 0), num(e, "y1", 0)); c.lineTo(num(e, "x2", 0), num(e, "y2", 0)); }
    if (F) c.fill(); if (K) c.stroke();
  }
  function draw(c, design, x, y, w, h) {
    var s = render(design); c.save(); c.translate(x, y); c.scale(w / 300, h / 360);
    for (var i = 0; i < s.children.length; i++) drawNode(c, s.children[i]);
    c.restore();
  }
  function fontsReady() {
    try { return Promise.all(['800 20px "Bricolage Grotesque"', '700 20px "Bricolage Grotesque"', '400 20px "Instrument Serif"', '500 20px "JetBrains Mono"'].map(function (f) { return document.fonts.load(f); })).catch(function () {}); } catch (e) { return Promise.resolve(); }
  }

  window.StickerArt = { draw: draw, fontsReady: fontsReady, render: render, clean: clean, defaults: defaults, presets: PRESETS, fonts: FONTS, borders: BORDERS, icons: ICONS, corners: CORNERS, contrast: contrast, HEX: HEX, colours: COLS, colourName: colourName, inStock: inStock, presetReady: presetReady };
})();
