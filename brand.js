/* Swaps the brand name on the page for SITE.brand (set in config.js).
   Leave brand as "Tapgild" and this does nothing. Loaded at the end of each page. */
(function () {
  var S = window.SITE || {}, b = S.brand, OLD = "Tapgild";
  if (!b || b === OLD) return;
  function rep(s) { return s.split(OLD).join(b); }
  document.title = rep(document.title);
  Array.prototype.forEach.call(document.querySelectorAll("meta[content], [alt], [aria-label]"), function (e) {
    ["content", "alt", "aria-label"].forEach(function (a) {
      var v = e.getAttribute(a);
      if (v && v.indexOf(OLD) > -1) e.setAttribute(a, rep(v));
    });
  });
  var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n, hits = [];
  while ((n = w.nextNode())) { if (n.nodeValue.indexOf(OLD) > -1 && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) hits.push(n); }
  hits.forEach(function (t) { t.nodeValue = rep(t.nodeValue); });
})();
