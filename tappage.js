/* The shop's own tap page: one tap opens a page with all their buttons.
   Used by 404.html (the real thing), and by the order page, My stand and the admin (building and previewing it).
   A page is { items: [{k,l,u}], look: {bg,accent,text,font} }. Everything is checked here and only ever set as text, so a page can't inject anything. */
(function () {
  "use strict";
  var MAX = 30, HEX = /^#[0-9a-fA-F]{6}$/, HTTP = /^https?:\/\/[^\s"'<>\\]{3,300}$/i, TEL = /^tel:\+?\d{6,15}$/;
  var FAM = { bold: "'Bricolage Grotesque','Arial Black',system-ui,sans-serif", classic: "'Instrument Serif',Georgia,serif", mono: "'JetBrains Mono',Consolas,monospace" };

  function web(v) { v = v.trim(); if (/^https?:\/\//i.test(v)) return HTTP.test(v) && /^https?:\/\/[^\s\/.]+\.[^\s]+/i.test(v) ? v : ""; return /^[a-z0-9-]+(\.[a-z0-9-]+)+([\/?#]\S*)?$/i.test(v) && HTTP.test("https://" + v) ? "https://" + v : ""; }
  function handle(base, re) { return function (v) { v = v.trim(); if (/[\/]|\.(com|co|uk)\b/i.test(v)) return web(v); v = v.replace(/^@/, ""); return re.test(v) ? base + v : ""; }; }
  function digits(v) { return v.replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^0044/, "44").replace(/^440/, "44").replace(/^0/, "44"); }
  /* name, what we ask for, example, how to turn it into a link, what to say when it's wrong */
  var KINDS = {
    instagram: ["Instagram", "Your Instagram name", "@cornerbarbers", handle("https://instagram.com/", /^[A-Za-z0-9._]{1,30}$/), "Just your Instagram name, or paste the full link."],
    menu: ["Menu", "Link to your menu", "yourshop.co.uk/menu", web, "That doesn't look like a web link yet."],
    reviews: ["Leave a review", "Your business name on Google, or your review link", "Corner Barbers, Oldbury", web, "Type your business name as it is on Google."],
    booking: ["Book now", "Link to your booking page", "fresha.com/your-shop", web, "That doesn't look like a web link yet."],
    whatsapp: ["WhatsApp us", "Your WhatsApp number", "07123 456789", function (v) { if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(v)) return web(v); var d = digits(v); return /^447\d{9}$/.test(d) ? "https://wa.me/" + d : ""; }, "That should be a UK mobile number, starting 07."],
    call: ["Call us", "Your phone number", "0121 496 0000", function (v) { if (TEL.test(v)) return v; var d = digits(v); return /^44\d{9,10}$/.test(d) ? "tel:+" + d : ""; }, "That should be a UK phone number."],
    directions: ["Find us", "Your shop address, or a Google Maps link", "12 High Street, Oldbury", function (v) { v = v.trim(); if (/^https?:/i.test(v)) return web(v); return v.length > 5 ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(v).replace(/'/g, "%27") : ""; }, "Type the full address."],
    wifi: ["Guest Wi-Fi", "Wi-Fi name", "Corner Guest", null, "Type the Wi-Fi name."],
    facebook: ["Facebook", "Your Facebook page name or link", "cornerbarbers", handle("https://facebook.com/", /^[A-Za-z0-9.]{3,60}$/), "Paste the link to your Facebook page."],
    tiktok: ["TikTok", "Your TikTok name", "@cornerbarbers", function (v) { return handle("https://www.tiktok.com/@", /^[A-Za-z0-9._]{2,30}$/)(v); }, "Just your TikTok name, or paste the full link."],
    offer: ["Today's offer", "Link to your offer", "yourshop.co.uk/offer", web, "That doesn't look like a web link yet."],
    website: ["Website", "Your website", "yourshop.co.uk", web, "That doesn't look like a web link yet."]
  };
  function known(k) { return Object.prototype.hasOwnProperty.call(KINDS, k); }
  function str(v, n) { return String(v == null ? "" : v).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, n); }

  /* Keep only what we understand. drafts = keep unfinished ones too (for the admin to complete). */
  function clean(p, drafts) {
    var out = { items: [] }; if (!p || typeof p !== "object") return out;
    (Array.isArray(p.items) ? p.items : []).forEach(function (i) {
      if (!i || !known(i.k) || out.items.length >= MAX) return; var o = { k: i.k, l: str(i.l, 28) || KINDS[i.k][0] };
      if (i.k === "wifi") { o.n = str(i.n, 32); o.p = str(i.p, 63); if (o.n) out.items.push(o); return; }
      var u = str(i.u, 320); if (HTTP.test(u) || i.k === "call" && TEL.test(u)) { o.u = u; out.items.push(o); } else if (drafts && str(i.v, 120)) { o.v = str(i.v, 120); out.items.push(o); }
    });
    var k = p.look; if (k && HEX.test(k.bg) && HEX.test(k.accent) && HEX.test(k.text)) out.look = { bg: k.bg, accent: k.accent, text: k.text, font: Object.prototype.hasOwnProperty.call(FAM, k.font) ? k.font : "bold" };
    return out;
  }
  function names(p) { return clean(p, true).items.map(function (i) { return i.l; }).join(", "); }
  function firstLink(p) { var a = clean(p).items.filter(function (i) { return HTTP.test(i.u || ""); }); return a.length ? a[0].u : ""; }
  function guess(u) { if (!HTTP.test(u || "")) return null; var k = /instagram\.com/i.test(u) ? "instagram" : /tiktok\.com/i.test(u) ? "tiktok" : /facebook\.com|fb\.com/i.test(u) ? "facebook" : /wa\.me|whatsapp/i.test(u) ? "whatsapp" : /google\.[a-z.]+\/maps|maps\.app/i.test(u) ? "directions" : /g\.page|review/i.test(u) ? "reviews" : /menu|deliveroo|ubereats|just-?eat/i.test(u) ? "menu" : /book|fresha|treatwell|calendly/i.test(u) ? "booking" : "website"; return { k: k, l: KINDS[k][0], u: u }; }
  function lookOf(d) { d = d || {}; return { bg: d.bg, accent: d.accent, text: d.text, font: d.font }; }

  var ICON = {
    instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM17.2 6.8v.01",
    menu: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3", reviews: "M12 3l2.8 5.7l6.2.9l-4.5 4.4l1.1 6.2L12 17.3l-5.6 2.9l1.1-6.2L3 9.6l6.2-.9z",
    booking: "M4 6h16v15H4zM4 10.5h16M8 3v5M16 3v5", whatsapp: "M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.3A9 9 0 1 0 12 3zM8.5 11.5h7M8.5 14.5h4",
    call: "M6 3h3.5l1.5 5l-2.3 1.6a13 13 0 0 0 5.7 5.7L16 13l5 1.5V18a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
    directions: "M12 21s7-6.5 7-11.5a7 7 0 0 0-14 0C5 14.5 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z", wifi: "M2.5 9a14 14 0 0 1 19 0M6 12.8a9 9 0 0 1 12 0M9.3 16.4a4 4 0 0 1 5.4 0M12 20v.01",
    facebook: "M14.5 21v-8h3l.5-3.5h-3.5V7.5c0-1.2.5-2 2-2H18V2.5h-2.5C12.5 2.5 11 4.3 11 7v2.5H8V13h3v8", tiktok: "M13 3v12.5a3.5 3.5 0 1 1-3.5-3.5M13 3c.3 3 2.2 5 5 5.2",
    offer: "M3 12V4a1 1 0 0 1 1-1h8l9 9l-9 9zM7.5 7.5v.01", website: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"
  };
  function icon(k) { var N = "http://www.w3.org/2000/svg", s = document.createElementNS(N, "svg"), p = document.createElementNS(N, "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", ICON[k] || ICON.website); s.appendChild(p); return s; }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }

  /* .tp is a container, so the same page fits a phone, a wide screen and the small previews */
  var CSS = ".tp,.tp *{box-sizing:border-box;margin:0}.tp{--b:#141414;--a:#f2c230;--t:#f2f0ea;container-type:inline-size;position:relative;overflow:hidden;overflow:clip;width:100%;min-height:100%;background:var(--b);color:var(--t);font:400 16px/1.4 " + FAM.bold + ";display:flex;text-align:left}" +
    ".tp-in{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;gap:26px;padding:24px 18px 16px}" +
    ".tp-top{position:relative;flex:1;min-height:200px;display:grid;place-items:center;text-align:center;padding:20px 6px}" +
    ".tp .tp-n{position:relative;margin:0;max-width:100%;font-family:var(--f);font-weight:var(--w);font-size:var(--s);font-size:clamp(30px,calc((100cqi - 48px)/var(--n)),84px);line-height:1;letter-spacing:-.035em;color:var(--t);overflow-wrap:anywhere;text-wrap:balance}" +
    ".tp-g{position:absolute;left:50%;top:50%;width:0;height:0}.tp-g i{position:absolute;left:0;top:0;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border:2px solid var(--a);border-radius:50%;opacity:var(--o);animation:tp-ring .9s cubic-bezier(.2,.7,.2,1) backwards;animation-delay:var(--e)}@keyframes tp-ring{from{transform:scale(.35);opacity:0}}" +
    ".tp ul{position:relative;list-style:none;padding:0;display:grid;gap:10px}.tp li{display:flex;flex-direction:column;min-width:0;margin:0;padding:0;border-radius:20px;overflow:hidden;background:var(--l)}.tp li:first-child{background:var(--a);color:var(--b)}" +
    ".tp a.tp-b,.tp button.tp-b{appearance:none;display:flex;align-items:center;gap:15px;width:100%;flex:1 0 auto;min-height:68px;margin:0;padding:13px 18px;border:0;border-radius:20px;background:transparent;color:inherit;font:700 18px/1.2 " + FAM.bold + ";text-decoration:none;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s}" +
    ".tp li:first-child .tp-b{min-height:84px;font-size:22px}.tp .tp-b:active{transform:scale(.975)}.tp .tp-b:hover .tp-l{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}.tp :focus-visible{outline:3px solid var(--t);outline-offset:-5px}.tp-x{min-width:0;flex:1}.tp-l{display:block;overflow-wrap:anywhere}.tp-b small{display:block;margin-top:3px;font:400 14px/1.25 " + FAM.bold + ";letter-spacing:0;opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".tp svg{width:26px;height:26px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.tp ul.tp-2{grid-auto-flow:dense;grid-template-columns:repeat(2,minmax(0,1fr))}.tp-2 li:first-child,.tp-2 li.tp-o,.tp-2:not(.tp-op) li:last-child:nth-child(even),.tp-2.tp-op li:last-child:nth-child(odd){grid-column:1/-1}.tp-2 li:not(:first-child) .tp-b{padding:13px 14px;gap:11px;font-size:16px}" +
    ".tp-w{padding:2px 18px 6px;font-size:16px}.tp-w[hidden]{display:none}.tp-w p{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 10px;margin:0 0 12px;color:inherit}.tp-w span{grid-column:1/-1;opacity:.82;font-size:14px}.tp-w b{font-family:" + FAM.mono + ";font-weight:500;font-size:18px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}" +
    ".tp-w button{font:700 15px/1 " + FAM.bold + ";color:var(--b);background:var(--a);border:0;border-radius:99px;margin:0;padding:12px 18px;cursor:pointer;flex:none}.tp li:first-child .tp-w button{color:var(--a);background:var(--b)}.tp-f{margin:0;text-align:center;font-size:13px}.tp .tp-f a{color:var(--t);opacity:.75;text-underline-offset:3px}" +
    "@container (min-width:760px){.tp-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);grid-template-rows:1fr auto;align-items:center;gap:20px clamp(32px,6cqi,110px);max-width:1240px;margin:0 auto;padding:32px clamp(32px,5cqi,72px) 22px}.tp-top{align-self:start;height:min(100%,calc(100vh - 110px));position:sticky;top:0}.tp .tp-n{font-size:clamp(34px,calc(min(38cqi,500px)/var(--n)),136px)}.tp-g{--z:1.6}.tp ul{gap:12px;width:100%;max-width:28rem}.tp-f{grid-column:1/-1}}" +
    "@media (prefers-reduced-motion:reduce){.tp *{transition:none!important;animation:none!important}}" +
    ".tpe{display:grid;gap:12px}.tpe-add{display:flex;flex-wrap:wrap;gap:7px}.tpe button{font:700 14px/1 " + FAM.bold + ";color:inherit;background:transparent;border:1.5px solid var(--line,#8885);border-radius:99px;padding:9px 13px;margin:0;cursor:pointer;display:inline-flex;align-items:center;gap:7px;width:auto}.tpe button:hover:not(:disabled){border-color:var(--accent,var(--gold,#e8b94a))}.tpe button:disabled{opacity:.35;cursor:default}" +
    ".tpe svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.tpe-row{border:1.5px solid var(--line,#8885);border-radius:16px;padding:12px 14px}.tpe-row.bad{border-color:#e8745a}.tpe-h{display:flex;align-items:center;gap:6px;font:800 16px/1.2 " + FAM.bold + "}.tpe-h>span{flex:1;display:flex;align-items:center;gap:9px}.tpe-h button{padding:8px;min-width:34px;min-height:34px;justify-content:center}" +
    ".tpe-g{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:10px;margin-top:10px}.tpe label{display:block;margin:0;font:400 13px/1.35 system-ui,sans-serif;color:var(--muted,#888)}.tpe input{display:block;width:100%;margin:4px 0 0;font:400 16px/1.3 system-ui,sans-serif;color:var(--ink,inherit);background:var(--field,#141414);border:1px solid var(--line,#8885);border-radius:10px;padding:10px 11px}.tpe input:focus{outline:0;border-color:var(--accent,var(--gold,#e8b94a))}" +
    ".tpe small{display:block;margin-top:7px;font:400 13px/1.4 system-ui,sans-serif;color:var(--muted,#888);overflow-wrap:anywhere}.tpe-row.bad small{color:#e8745a}.tpe small a{color:inherit}@media (max-width:560px){.tpe-g{grid-template-columns:1fr}}";
  function style() { if (document.getElementById("tp-css")) return; var s = document.createElement("style"); s.id = "tp-css"; s.textContent = CSS; document.head.appendChild(s); }

  /* the small line on a button: who or where it goes, so people know before they press */
  function under(i) {
    if (i.k === "wifi") return i.p ? "See password" : "See network"; var t = typed(i);
    if (i.k === "instagram" || i.k === "tiktok") return t.charAt(0) === "@" ? t : ""; if (i.k === "call" || i.k === "whatsapp") return /^0\d{9,10}$/.test(t) ? t.replace(/^(02\d)(\d{4})(\d{4})$|^(01(?:1\d|\d1))(\d{3})(\d{4})$|^(0\d{4})(\d+)$/, function (m, a, b, c, d, e, f, g, h) { return a ? a + " " + b + " " + c : d ? d + " " + e + " " + f : g + " " + h; }) : "";
    if (i.k === "directions") return /^https?:/i.test(t) ? "" : t; if (i.k === "website" || i.k === "menu" || i.k === "offer") { var m = /^https?:\/\/(?:www\.)?([^\/?#:]+)/i.exec(i.u || ""); return m ? m[1] : ""; } return "";
  }
  /* The page a customer sees. */
  function render(page, info) {
    style(); info = info || {}; var p = clean(page), k = p.look || { bg: "#141414", accent: "#f2c230", text: "#f2f0ea", font: "bold" }, name = str(info.shop, 60) || "Welcome", root = el("div", null, "tp"), box = el("div", null, "tp-in"), ul = el("ul");
    /* the name is sized to fill the width: --n is roughly how many letters wide the widest line is */
    var wide = Math.max(Math.min(name.length, 11), Math.max.apply(null, name.split(/\s+/).map(function (w) { return Math.min(w.length, 18); })), 3) * (k.font === "mono" ? .62 : k.font === "bold" ? .57 : .48);
    [["--b", k.bg], ["--a", k.accent], ["--t", k.text], ["--l", k.text + "21"], ["--f", FAM[k.font]], ["--w", k.font === "bold" ? 800 : k.font === "mono" ? 500 : 400], ["--n", wide.toFixed(2)], ["--s", (name.length > 18 ? 34 : name.length > 11 ? 42 : 50) + "px"]].forEach(function (v) { root.style.setProperty(v[0], v[1]); });
    var top = el("div", null, "tp-top"), rings = el("div", null, "tp-g"), h = el(info.preview ? "div" : "h1", name, "tp-n"); if (info.preview) { h.setAttribute("role", "heading"); h.setAttribute("aria-level", "2"); }
    rings.setAttribute("aria-hidden", "true"); [[230, .34], [370, .22], [530, .13], [710, .07], [910, .04]].forEach(function (r, n) { var c = el("i"); c.style.cssText = "--d:calc(" + r[0] + "px*var(--z,1));--o:" + r[1] + ";--e:" + n * 90 + "ms"; rings.appendChild(c); });
    top.appendChild(rings); top.appendChild(h); box.appendChild(top); if (p.items.length > 4) ul.className = "tp-2";
    function face(b, i) { var x = el("span", null, "tp-x"), d = under(i); x.appendChild(el("span", i.l, "tp-l")); if (d && d !== i.l) x.appendChild(el("small", d)); b.appendChild(icon(i.k)); b.appendChild(x); }
    p.items.forEach(function (i) {
      var li = el("li"), b;
      if (i.k === "wifi") {
        b = el("button", null, "tp-b"); b.type = "button"; b.setAttribute("aria-expanded", "false"); var w = el("div", null, "tp-w"); w.hidden = true;
        var r1 = el("p"); r1.appendChild(el("span", "Network")); r1.appendChild(el("b", i.n)); w.appendChild(r1);
        if (i.p) { var r2 = el("p"), cp = el("button", "Copy"); cp.type = "button"; r2.appendChild(el("span", "Password")); var pw = el("b", i.p); r2.appendChild(pw); r2.appendChild(cp); w.appendChild(r2);
          cp.addEventListener("click", function () { function sel() { var g = getSelection(), r = document.createRange(); r.selectNodeContents(pw); g.removeAllRanges(); g.addRange(r); cp.textContent = "Selected"; } if (navigator.clipboard) navigator.clipboard.writeText(i.p).then(function () { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy"; }, 2500); }, sel); else sel(); }); }
        else w.appendChild(el("p", "No password needed."));
        b.addEventListener("click", function () { w.hidden = !w.hidden; li.className = w.hidden ? "" : "tp-o"; ul.classList.toggle("tp-op", !w.hidden); b.setAttribute("aria-expanded", w.hidden ? "false" : "true"); });
        face(b, i); li.appendChild(b); li.appendChild(w);
      } else { b = el("a", null, "tp-b"); b.href = i.u; b.rel = "noopener noreferrer"; if (info.preview) b.target = "_blank"; face(b, i); li.appendChild(b); }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (info.home) { var f = el("p", null, "tp-f"), a = el("a", "Tap stand by " + (info.brand || "Tapgild")); a.href = info.home; if (info.preview) a.target = "_blank"; f.appendChild(a); box.appendChild(f); }
    root.appendChild(box); return root;
  }

  /* Turn a saved link back into what the person typed */
  function typed(i) {
    var u = i.u || i.v || ""; if (i.k === "instagram") return u.replace(/^https?:\/\/(www\.)?instagram\.com\/([A-Za-z0-9._]+)\/?$/i, "@$2"); if (i.k === "tiktok") return u.replace(/^https?:\/\/(www\.)?tiktok\.com\/@([A-Za-z0-9._]+)\/?$/i, "@$2");
    if (i.k === "call") return u.replace(/^tel:\+44/, "0"); if (i.k === "whatsapp") return u.replace(/^https:\/\/wa\.me\/44/, "0");
    if (i.k === "directions") { var m = /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=(.+)$/.exec(u); if (m) try { return decodeURIComponent(m[1]); } catch (e) {} } return u;
  }
  /* The builder: pick buttons, fill in one box each. opt: items, onchange, strict (reviews must be a real link, for the admin) */
  function editor(box, opt) {
    style(); opt = opt || {}; var rows = [], root = el("div", null, "tpe"), list = el("div", null, "tpe"), add = el("div", null, "tpe-add"), touched = false; add.setAttribute("role", "group"); add.setAttribute("aria-label", "Add a button");
    root.appendChild(list); root.appendChild(add); box.textContent = ""; box.appendChild(root);
    function change() { touched = true; if (opt.onchange) opt.onchange(api); }
    function item(r) {
      var o = { k: r.k, l: str(r.l, 28) || KINDS[r.k][0] }, v = str(r.v, 300);
      if (r.k === "wifi") { if (!v) return null; o.n = str(v, 32); o.p = str(r.p, 63); return o; }
      if (!v) return null; o.u = KINDS[r.k][3](v); if (o.u && !(HTTP.test(o.u) || TEL.test(o.u))) o.u = ""; if (o.u) { if (!str(r.l, 28) && rows.some(function (x) { return x !== r && x.k === r.k && rows.indexOf(x) < rows.indexOf(r); })) o.l = str(under(o), 28) || o.l; return o; }   /* a second website with no words of its own says its address, not "Website" twice */
      if (r.k === "reviews" && !opt.strict && v.length > 2 && !/^https?:/i.test(v)) return { k: r.k, l: o.l, v: str(v, 120) }; return null;
    }
    function status(r) {
      var o = item(r), s = r.sm; s.textContent = ""; r.box.classList.toggle("bad", !o && (r.seen || !!r.v));
      if (!o) { s.textContent = r.v ? KINDS[r.k][4] : r.seen ? "Fill this in, or remove it." : ""; if (r.k === "reviews" && opt.strict && r.v) { s.textContent = "This needs their real review link. "; var g = el("a", "Look them up on Google"); g.href = "https://www.google.com/search?q=" + encodeURIComponent(r.v + " reviews"); g.target = "_blank"; g.rel = "noopener noreferrer"; s.appendChild(g); } return; }
      if (r.k === "wifi") { s.textContent = "Anyone who taps can see this, so only use your guest Wi-Fi."; return; }
      if (!o.u) { s.textContent = "We'll find your review page and set it up for you."; return; }
      if (r.k === "call") { s.textContent = "Calls " + o.u.replace("tel:", ""); return; } var a = el("a", "Check it works"); a.href = o.u; a.target = "_blank"; a.rel = "noopener noreferrer"; s.appendChild(a);
    }
    function field(r, key, name, ph, max) { var l = el("label", name), i = document.createElement("input"); i.type = "text"; i.maxLength = max; i.placeholder = ph; i.value = r[key] || ""; i.autocomplete = "off"; i.spellcheck = false; if (key !== "l") i.setAttribute("autocapitalize", "none"); i.addEventListener("input", function () { r[key] = i.value; status(r); change(); }); if (key === "v") { i.addEventListener("blur", function () { if (r.v) r.seen = true; status(r); }); r.inp = i; } l.appendChild(i); return l; }
    function paint(focus) {
      list.textContent = ""; list.hidden = !rows.length;
      rows.forEach(function (r, n) {
        var K = KINDS[r.k], b = r.box = el("div", null, "tpe-row"), h = el("div", null, "tpe-h"), t = el("span"), g = el("div", null, "tpe-g"); t.appendChild(icon(r.k)); t.appendChild(document.createTextNode(K[0])); h.appendChild(t);
        [["\u2191", "Move " + K[0] + " up", n === 0, function () { rows.splice(n - 1, 0, rows.splice(n, 1)[0]); }], ["\u2193", "Move " + K[0] + " down", n === rows.length - 1, function () { rows.splice(n + 1, 0, rows.splice(n, 1)[0]); }], ["\u00d7", "Remove " + K[0], false, function () { rows.splice(n, 1); }]].forEach(function (x) { var c = el("button", x[0]); c.type = "button"; c.setAttribute("aria-label", x[1]); c.disabled = x[2]; c.addEventListener("click", function () { x[3](); paint(); change(); }); h.appendChild(c); });
        g.appendChild(field(r, "v", K[1], "e.g. " + K[2], 300)); g.appendChild(r.k === "wifi" ? field(r, "p", "Password (empty if none)", "", 63) : field(r, "l", "Words on the button", K[0], 28));
        r.sm = el("small"); r.sm.setAttribute("role", "status"); b.appendChild(h); b.appendChild(g); b.appendChild(r.sm); list.appendChild(b); status(r);
      });
      add.textContent = ""; Object.keys(KINDS).forEach(function (k) { var b = el("button"); b.type = "button"; b.appendChild(icon(k)); b.appendChild(document.createTextNode((rows.some(function (r) { return r.k === k; }) ? "Another " : "Add ") + KINDS[k][0])); b.disabled = rows.length >= MAX; b.addEventListener("click", function () { var r = { k: k, l: "", v: "", p: "" }; rows.push(r); paint(); change(); r.inp.focus({ preventScroll: false }); }); add.appendChild(b); }); if (rows.length >= MAX) add.appendChild(el("small", "That's " + MAX + " buttons, the most a page can hold."));
    }
    var api = {
      set: function (page) { rows = clean(page, true).items.map(function (i) { return { k: i.k, l: i.l === KINDS[i.k][0] ? "" : i.l, v: i.k === "wifi" ? i.n : typed(i), p: i.p || "" }; }); paint(); touched = false; return api; },
      get: function () { return { items: rows.map(item).filter(Boolean) }; },
      count: function () { return rows.length; },
      check: function () { var bad = null; rows.forEach(function (r) { r.seen = true; status(r); if (!item(r) && !bad) bad = r; }); if (bad && bad.inp) bad.inp.focus(); return rows.length > 0 && !bad; },
      get touched() { return touched; }
    };
    return api.set({ items: opt.items || [] });
  }
  window.TapPage = { kinds: KINDS, max: MAX, clean: clean, names: names, firstLink: firstLink, lookOf: lookOf, guess: guess, render: render, editor: editor };
})();
