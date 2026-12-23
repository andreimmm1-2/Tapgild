/* One thing at a time: shows a form as steps with Back and Next.
   Guide(form, { steps: [{ name, els, check, when }], submit, onshow }) */
(function () {
  "use strict";
  var CSS = ".gd-h{margin:1.1rem 0 1.4rem}.gd-c{font:600 .95rem var(--display,inherit);margin:0 0 .55rem}.gd-b{display:flex;gap:.4rem;list-style:none;padding:0;margin:0}.gd-b li{flex:1;min-width:0}.gd-b button{all:unset;box-sizing:border-box;display:block;width:100%;height:.45rem;border-radius:9px;background:var(--line,#333)}.gd-b button.on{background:var(--gold,var(--accent,#E8B94A))}.gd-b button:enabled{cursor:pointer}.gd-b button:focus-visible{outline:3px solid var(--gold,var(--accent,#E8B94A));outline-offset:3px}.gd-n{display:flex;gap:.7rem;flex-wrap:wrap;align-items:center;margin-top:1.6rem}.gd-n button{margin:0}.gd-f .gd-b button{height:auto;background:none;border:1px solid var(--line,#333);text-align:center;padding:.5rem .3rem;font-size:.92rem}.gd-f .gd-b button.at{border-color:var(--gold,var(--accent,#E8B94A));font-weight:700}";
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  window.Guide = function (form, opt) {
    if (!document.getElementById("gd-css")) { var s = el("style", CSS); s.id = "gd-css"; document.head.appendChild(s); }
    var at = 0, free = false, head = el("div", null, "gd-h"), cap = el("p", null, "gd-c"), bar = el("ol", null, "gd-b"), nav = el("div", null, "gd-n"), back = el("button", "Back", opt.backClass || ""), next = el("button", "Next", opt.nextClass || "");
    cap.tabIndex = -1; cap.style.outline = "0"; back.type = next.type = "button"; head.appendChild(cap); head.appendChild(bar); form.insertBefore(head, form.firstChild); nav.appendChild(back); nav.appendChild(next); nav.appendChild(opt.submit); (opt.end || form).appendChild(nav);
    function live() { return opt.steps.filter(function (x) { return !x.when || x.when(); }); }
    function paint() {
      var L = live(); at = Math.max(0, Math.min(at, L.length - 1));
      opt.steps.forEach(function (x) { x.els.forEach(function (e) { e.hidden = x !== L[at]; }); });
      form.classList.toggle("gd-f", free); cap.hidden = free; cap.textContent = "Step " + (at + 1) + " of " + L.length + ": " + L[at].name; bar.textContent = "";
      L.forEach(function (x, i) { var li = el("li"), b = el("button", free ? x.name : null, (i <= at ? "on" : "") + (i === at ? " at" : "")); b.type = "button"; if (!free) b.setAttribute("aria-label", "Step " + (i + 1) + ": " + x.name); if (i === at) b.setAttribute("aria-current", "step"); b.disabled = !free && i >= at; b.addEventListener("click", function () { go(i); }); li.appendChild(b); bar.appendChild(li); });
      back.hidden = free || at === 0; next.hidden = free || at === L.length - 1 || !!L[at].pick; opt.submit.hidden = !free && at !== L.length - 1; if (opt.onshow) opt.onshow(L[at], at);
    }
    function go(i, quiet) { at = i; paint(); if (quiet) return; var r = form.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) form.scrollIntoView({ block: "start" }); if (!free) cap.focus({ preventScroll: true }); }
    function ok() { var x = live()[at]; return !x.check || x.check(); }
    function forward() { if (ok()) go(at + 1); }
    back.addEventListener("click", function () { go(at - 1); }); next.addEventListener("click", forward);
    var api = { go: go, next: forward, repaint: paint, start: function (f) { free = !!f; go(0, true); },
      /* call first in the form's submit handler: true = every step is fine, go ahead and send */
      ready: function () { var L = live(); if (!free && at < L.length - 1) { if (!L[at].pick) forward(); return false; } for (var i = 0; i < L.length; i++) if (L[i].check && !L[i].check()) { if (i !== at) { go(i); L[i].check(); } return false; } return true; } };
    paint(); return api;
  };
})();
