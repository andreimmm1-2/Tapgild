/* Charts (bars, line, pie), cards you can drag into any order, and an animated helper cursor. No libraries.
   Board.chart(box, o), Board.sortable(board, o), Board.ghost(root), Board.colours. Used by stand.html and plus.html. */
window.Board = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg", still = matchMedia("(prefers-reduced-motion: reduce)");
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function sv(t, a) { var e = document.createElementNS(NS, t); Object.keys(a || {}).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  /* ---- colours: each one reads clearly on the dark cards ---- */
  var colours = { gold: ["Gold", "#E8B94A"], violet: ["Violet", "#B79BFF"], blue: ["Blue", "#6FB1FF"], green: ["Green", "#5FD08A"], coral: ["Coral", "#FF8F73"], pink: ["Pink", "#FF8FC7"], cream: ["Cream", "#F4F1EA"] };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function contrast(h) { return (lum(h) + .05) / (lum("#111111") + .05); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return "#" + x.map(function (v, i) { return ("0" + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(""); }
  function readable(h) { if (!/^#[0-9a-f]{6}$/i.test(h || "")) return colours.gold[1]; for (var i = 0; i < 12 && contrast(h) < 5.5; i++) h = mix(h, "#ffffff", .15); return h; }
  function paint(node, hex) { var q = hex, i = 0; while (contrast(mix(q, "#111111", .06 * (i + 1))) > 3.1 && i < 8) i++; node.style.setProperty("--c", hex); node.style.setProperty("--cd", mix(hex, "#111111", .06 * i)); }

  /* ---- one tooltip for every chart ---- */
  var tip = null;
  function showTip(x, y, v, name) { if (!tip) { tip = el("div"); tip.id = "ctip"; tip.setAttribute("aria-hidden", "true"); document.body.appendChild(tip); } tip.textContent = ""; tip.appendChild(el("b", null, v)); tip.appendChild(document.createTextNode(name)); tip.hidden = false; var w = tip.offsetWidth / 2 + 8; tip.style.left = Math.min(innerWidth - w, Math.max(w, x)) + "px"; tip.style.top = Math.max(54, y) + "px"; }
  function hideTip() { if (tip) tip.hidden = true; }

  /* o: type bars|line|pie, vals, names (full), axis (labels under it), each (one label per bar), short (labels round the pie), hi (index to pick out), unit, what */
  function chart(box, o) {
    var v = o.vals, n = v.length, mx = Math.max.apply(null, v.concat([1])), tot = sum(v), marks = [], rows = [], root, at = -1, dot, hair;
    box.textContent = ""; box.className = "cht" + (o.quiet || still.matches ? "" : " go"); box.tabIndex = o.inert ? -1 : 0; box.setAttribute("role", "img");
    box.setAttribute("aria-label", o.what + ": " + v.map(function (x, i) { return o.names[i] + " " + x; }).join(", "));
    if (o.type === "pie") {
      root = el("div", "ch-p"); var s = sv("svg", { viewBox: "-78 -78 156 156", "aria-hidden": "true" }), ring = sv("g", { "class": "ring" }), a = 0, R = 46, C = 2 * Math.PI * R, gap = v.filter(Boolean).length > 1 ? 2 : 0;
      v.forEach(function (x, i) {
        var part = tot ? x / tot : 0, len = Math.max(0, part * C - gap), c = sv("circle", { r: R, "stroke-dasharray": len + " " + (C - len), "stroke-dashoffset": -(a * C + gap / 2), transform: "rotate(-90)" });
        if (i === o.hi) c.setAttribute("class", "hi"); if (!x) c.style.display = "none"; ring.appendChild(c); marks.push(c);
        if (part > .025) { var th = (a + part / 2) * 2 * Math.PI - Math.PI / 2, t = sv("text", { "class": "d", x: 68 * Math.cos(th), y: 68 * Math.sin(th) + 3 }); t.textContent = o.short[i]; ring.appendChild(t); } a += part;
      });
      s.appendChild(ring); var b1 = sv("text", { y: 3 }), b2 = sv("text", { y: 16, "class": "s" }); b1.textContent = tot; b2.textContent = "taps"; s.appendChild(b1); s.appendChild(b2); root.appendChild(s);
      var ol = el("ol"); ol.setAttribute("aria-hidden", "true"); v.forEach(function (x, i) { var li = el("li"); li.appendChild(el("span", null, o.names[i])); li.appendChild(el("b", null, x + (tot ? " (" + Math.round(x / tot * 100) + "%)" : ""))); ol.appendChild(li); rows.push(li); }); if (!o.nolist) root.appendChild(ol);
    } else if (o.type === "line") {
      root = el("div", "ch-l"); var X = function (i) { return n > 1 ? i / (n - 1) * 100 : 50; }, Y = function (x) { return 96 - x / mx * 90; }, d = v.map(function (x, i) { return (i ? "L" : "M") + X(i).toFixed(2) + " " + Y(x).toFixed(2); }).join(""), g = sv("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" });
      g.appendChild(sv("path", { "class": "ar", d: d + "L100 100L0 100Z" })); g.appendChild(sv("path", { "class": "ln2", d: d })); root.appendChild(g);
      hair = el("u"); root.appendChild(hair); dot = el("s", "at"); if (o.hi > -1) { var pk = el("s"); pk.style.left = X(o.hi) + "%"; pk.style.top = Y(v[o.hi]) + "%"; root.appendChild(pk); } root.appendChild(dot);
    } else {
      root = el("div", "ch-b"); v.forEach(function (x, i) { var b = el("i", x ? i === o.hi ? "hi" : "" : "zero"); b.style.height = Math.max(2, Math.round(x / mx * 100)) + "%"; b.style.animationDelay = Math.min(.35, i * .015) + "s"; root.appendChild(b); marks.push(b); });
    }
    box.appendChild(root);
    clearTimeout(box._go); box._go = setTimeout(function () { box.classList.remove("go"); }, 1000);   /* so it does not play again each time a card is dropped */
    if (o.type !== "pie" && o.axis) { var ax = el("div", "ch-x" + (o.each && o.type !== "line" ? " each" : "")); ax.setAttribute("aria-hidden", "true"); o.axis.forEach(function (x) { ax.appendChild(el("span", null, x)); }); box.appendChild(ax); }
    if (o.inert) return;
    function off() { if (at > -1) { if (marks[at]) marks[at].classList.remove("at"); if (rows[at]) rows[at].classList.remove("at"); } at = -1; if (hair) { hair.style.opacity = 0; dot.style.opacity = 0; } hideTip(); }
    function on(i, x, y) {
      if (i !== at) off(); at = i; var r = root.getBoundingClientRect(), k = marks[i];
      if (k) k.classList.add("at"); if (rows[i]) rows[i].classList.add("at");
      if (o.type === "line") { var px = n > 1 ? i / (n - 1) : .5, py = (96 - v[i] / mx * 90) / 100; hair.style.left = dot.style.left = px * 100 + "%"; dot.style.top = py * 100 + "%"; hair.style.opacity = dot.style.opacity = 1; x = r.left + px * r.width; y = r.top + py * r.height; }
      else if (o.type !== "pie") { var q = k.getBoundingClientRect(); x = q.left + q.width / 2; y = q.top; } else if (x == null) { var z = rows[i].getBoundingClientRect(); x = z.left + z.width / 2; y = z.top; }
      showTip(x, y, v[i] + (v[i] === 1 ? " tap" : " taps"), o.names[i]);
    }
    function find(e) {
      if (o.type === "pie") { var i = marks.indexOf(e.target); if (i < 0) { var li = e.target.closest && e.target.closest("li"); i = rows.indexOf(li); } return i < 0 ? off() : on(i, e.clientX, e.clientY); }
      var r = root.getBoundingClientRect(), f = (e.clientX - r.left) / r.width; if (e.clientY > r.bottom + 24) return off(); on(Math.max(0, Math.min(n - 1, o.type === "line" ? Math.round(f * (n - 1)) : Math.floor(f * n))));
    }
    box.onpointermove = box.onpointerdown = find; box.onpointerleave = box.onblur = off;
    box.onkeydown = function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (e.key === "Escape") return off(); if (!d) return; e.preventDefault(); on((at < 0 ? (d > 0 ? 0 : n - 1) : (at + d + n) % n)); };
  }

  /* ---- everything that isn't being held slides to its new place ---- */
  function slide(cards, change, skip, ms) {
    var was = cards.map(function (c) { return c === skip ? null : c.getBoundingClientRect(); }); change(); if (still.matches) return;
    cards.forEach(function (c, i) { if (!was[i] || !c.isConnected) return; c.getAnimations().forEach(function (a) { if (a.id === "slide") a.cancel(); }); var r = c.getBoundingClientRect(), x = was[i].left - r.left, y = was[i].top - r.top; if (Math.abs(x) + Math.abs(y) < 1) return; c.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], { duration: ms || 320, easing: "cubic-bezier(.2,.9,.25,1)" }).id = "slide"; });
  }

  /* Cards are moved with CSS order while held (so nothing is torn out from under a finger), then put in that order for real when let go. */
  function sortable(board, o) {
    var held = null;
    function cards() { return Array.prototype.slice.call(board.querySelectorAll(":scope > .wd")).sort(function (a, b) { return (+a.style.order || 0) - (+b.style.order || 0); }); }
    function number(list) { list.forEach(function (c, i) { c.style.order = i; }); }
    function commit(list) { list.forEach(function (c) { board.appendChild(c); c.style.order = ""; }); }
    function slot() { var c = held.c, s = held.slot; s.style.left = c.offsetLeft + "px"; s.style.top = c.offsetTop + "px"; s.style.width = c.offsetWidth + "px"; s.style.height = c.offsetHeight + "px"; }
    function place() { var h = held, b = board.getBoundingClientRect(); h.c.style.transform = "translate(" + (h.x - h.gx - b.left - h.c.offsetLeft - board.clientLeft) + "px," + (h.y - h.gy - b.top - h.c.offsetTop - board.clientTop) + "px) rotate(1.4deg) scale(1.02)"; }
    function over() {
      var h = held, b = board.getBoundingClientRect(), x = h.x - b.left, y = h.y - b.top, hit = null, list = cards();
      list.forEach(function (c) { if (c !== h.c && x >= c.offsetLeft && x <= c.offsetLeft + c.offsetWidth && y >= c.offsetTop && y <= c.offsetTop + c.offsetHeight) hit = c; });
      if (!hit) { h.last = null; return; } if (hit === h.last) return; h.last = hit;
      var i = list.indexOf(h.c), j = list.indexOf(hit); list.splice(i, 1); list.splice(j, 0, h.c); slide(list, function () { number(list); }, h.c); slot(); place();
    }
    function pick(c, x, y, fx, fy) {
      var list = cards(), r = c.getBoundingClientRect(); number(list); held = { c: c, x: x, y: y, gx: fx == null ? x - r.left : c.offsetWidth * fx, gy: fy == null ? y - r.top : fy, was: list.slice(), slot: el("div", "slot"), last: null };
      board.appendChild(held.slot); slot(); c.classList.add("up"); place();
    }
    function drag(x, y) { if (!held) return; held.x = x; held.y = y; place(); over(); }
    function drop(undo) {
      if (!held) return; var h = held, c = h.c, list = undo ? h.was : cards(), from = c.getBoundingClientRect(); held = null; h.slot.remove();
      slide(list, function () { number(list); commit(list); }, c); c.style.transform = ""; c.classList.remove("up"); var to = c.getBoundingClientRect();
      if (!still.matches) c.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) rotate(1.4deg)", zIndex: 30 }, { transform: "none", zIndex: 30 }], { duration: 260, easing: "cubic-bezier(.2,.9,.25,1)" });
      if (o.onchange && !undo) o.onchange();
    }
    /* hold with a mouse, pen or finger. make() lets a card start life outside the board. */
    function hold(e, c, make) {
      if (e.button || held) return; var x0 = e.clientX, y0 = e.clientY, going = false, id = e.pointerId, raf = 0, px = x0, py = y0;
      function scroll() { raf = requestAnimationFrame(scroll); if (!going) return; var s = py < 80 ? (py - 80) / 5 : py > innerHeight - 80 ? (py - innerHeight + 80) / 5 : 0; if (s) { scrollBy(0, s); drag(px, py); } }
      function mv(ev) { if (ev.pointerId !== id) return; px = ev.clientX; py = ev.clientY; if (!going) { if (Math.abs(px - x0) + Math.abs(py - y0) < 6) return; going = true; document.documentElement.classList.add("dragging"); if (make) { c = make(); pick(c, px, py, .5, 24); } else pick(c, x0, y0); } ev.preventDefault(); drag(px, py); }
      function end(undo) { cancelAnimationFrame(raf); removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", no); removeEventListener("keydown", key, true); document.documentElement.classList.remove("dragging"); if (going) { drop(undo); addEventListener("click", eat, true); setTimeout(function () { removeEventListener("click", eat, true); }, 0); } }
      function eat(ev) { ev.stopPropagation(); ev.preventDefault(); }
      function up(ev) { if (ev.pointerId === id) end(false); } function no(ev) { if (ev.pointerId === id) end(true); } function key(ev) { if (ev.key === "Escape" && going) { ev.stopPropagation(); end(true); } }
      addEventListener("pointermove", mv, { passive: false }); addEventListener("pointerup", up); addEventListener("pointercancel", no); addEventListener("keydown", key, true); scroll();
    }
    board.addEventListener("pointerdown", function (e) {
      if (!board.classList.contains("editing")) return; var c = e.target.closest(".wd"), b = e.target.closest("button"); if (!c || (b && !b.classList.contains("grip"))) return;
      if (e.pointerType === "touch" && !b) return;   /* fingers scroll the page, and drag by the handle */
      if (!b) e.preventDefault(); hold(e, c);
    });
    function nudge(c, by) { var list = cards(), i = list.indexOf(c), j = Math.max(0, Math.min(list.length - 1, i + by)); if (i === j) return i; list.splice(i, 1); list.splice(j, 0, c); slide(list, function () { commit(list); }); if (o.onchange) o.onchange(); return j; }
    return { hold: hold, pick: pick, drag: drag, drop: drop, nudge: nudge, cards: cards, get held() { return !!held; } };
  }

  /* ---- a cursor that shows how it's done ---- */
  function ghost(root) {
    var g = el("div", "gc"), s = sv("svg", { viewBox: "0 0 24 24" }), x = 0, y = 0, stop = false, raf = 0; g.setAttribute("aria-hidden", "true"); s.appendChild(sv("path", { d: "M4 2l15 11.2-6.6.9 3.8 7-3 1.5-3.7-7.1L4.6 20z", fill: "#fff", stroke: "#0b0b0b", "stroke-width": "1.4", "stroke-linejoin": "round" })); g.appendChild(s); root.appendChild(g);
    function put() { g.style.transform = "translate(" + x + "px," + y + "px)"; }
    function wait(ms) { return new Promise(function (ok, no) { setTimeout(function () { stop ? no(new Error("stopped")) : ok(); }, ms); }); }
    return {
      at: function (a, b) { x = a; y = b; put(); }, wait: wait,
      go: function (a, b, ms, each) { var x0 = x, y0 = y, t0 = performance.now(), arc = Math.min(40, Math.hypot(a - x0, b - y0) * .12); return new Promise(function (ok, no) { (function f(now) { if (stop) return no(new Error("stopped")); var t = Math.max(0, Math.min(1, (now - t0) / ms)), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; x = x0 + (a - x0) * e; y = y0 + (b - y0) * e - Math.sin(e * Math.PI) * arc; put(); if (each) each(x, y); if (t < 1) raf = requestAnimationFrame(f); else ok(); })(t0); }); },
      press: function (on) { g.classList.toggle("press", on !== false); }, click: function () { g.classList.add("press"); return wait(220).then(function () { g.classList.remove("press"); }); },
      end: function () { stop = true; cancelAnimationFrame(raf); g.remove(); }
    };
  }
  return { chart: chart, sortable: sortable, ghost: ghost, slide: slide, colours: colours, readable: readable, paint: paint, contrast: contrast, still: still };
})();
