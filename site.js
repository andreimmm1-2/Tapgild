/* Shared by the home, Plus+, pricing and questions pages. */
(function () {
  "use strict";
  var S = window.SITE || {};
  var fco = document.getElementById("fco"); if (S.company) fco.textContent = S.company; else fco.hidden = true;
  if (S.orderLink && S.orderLink !== "order.html") Array.prototype.forEach.call(document.querySelectorAll(".js-order"), function (a) { a.setAttribute("href", S.orderLink); });
  var qas = document.querySelectorAll(".qa");
  Array.prototype.forEach.call(qas, function (qa) {
    var btn = qa.querySelector(".q");
    btn.addEventListener("click", function () {
      var open = !qa.classList.contains("open");
      Array.prototype.forEach.call(qas, function (o) { o.classList.remove("open"); o.querySelector(".q").setAttribute("aria-expanded", "false"); });
      if (open) { qa.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".chp"), function (c) {
    c.addEventListener("click", function () {
      var f = c.getAttribute("data-f");
      Array.prototype.forEach.call(document.querySelectorAll(".chp"), function (o) { o.classList.toggle("on", o === c); });
      Array.prototype.forEach.call(qas, function (qa) { qa.hidden = !(f === "all" || qa.getAttribute("data-cat") === f); });
    });
  });
  if (qas[0]) { qas[0].classList.add("open"); qas[0].querySelector(".q").setAttribute("aria-expanded", "true"); }
  /* phone menu closes when you press outside it or Escape */
  var mn = document.querySelector(".mnav");
  if (mn) { document.addEventListener("click", function (e) { if (mn.open && !mn.contains(e.target)) mn.open = false; }); document.addEventListener("keydown", function (e) { if (e.key === "Escape" && mn.open) { mn.open = false; mn.querySelector("summary").focus(); } }); }
})();
