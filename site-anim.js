/* Site animations adopted from the joshi.works transfer prototype
   (2026-12-16): English section labels rise straight up from a mask,
   character by character at their correct letter-spacing, with faint
   purple guide lines shown only while they settle; big stat numbers
   count up once when they enter the viewport. Vanilla JS, no library.
   Both run once via IntersectionObserver and are instant under
   prefers-reduced-motion. */
(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- heading rise ---- */
  var labels = document.querySelectorAll(
    ".sec-head .en, .ncb-head .en, .next-head .en, .hero .en");
  labels.forEach(function (el) {
    var text = el.textContent.trim();
    if (!text || el.dataset.ha) return;
    el.dataset.ha = "1";
    el.setAttribute("aria-label", text);
    el.classList.add("ha");
    var html = "";
    Array.prototype.forEach.call(text, function (c, i) {
      var delay = Math.min(i * 40, 640);
      var ch = c === " " ? "\u00a0" : c.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      html += '<span class="ha-ch" aria-hidden="true"><i style="transition-delay:' +
        delay + 'ms">' + ch + "</i></span>";
    });
    el.innerHTML = html +
      '<span class="ha-guide ha-cap" aria-hidden="true"></span>' +
      '<span class="ha-guide ha-base" aria-hidden="true"></span>';
    el._haChars = text.length;
  });
  function playLabel(el) {
    if (reduced) { el.classList.add("ha-play"); return; }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.classList.add("ha-play", "ha-guiding");
        var last = Math.min((el._haChars - 1) * 40, 640);
        setTimeout(function () { el.classList.remove("ha-guiding"); }, last + 850);
      });
    });
  }

  /* ---- count-up ---- */
  function countUp(el) {
    var target = parseInt(el.textContent.replace(/[^0-9]/g, ""), 10);
    if (!isFinite(target)) return;
    if (reduced) { el.textContent = target; return; }
    var t0 = performance.now();
    (function tick(t) {
      var p = Math.min(1, (t - t0) / 1600);
      var e = 1 - Math.pow(1 - p, 3); /* easeOutCubic */
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      if (entry.target.classList.contains("ha")) playLabel(entry.target);
      else countUp(entry.target);
    });
  }, { threshold: 0.5 });
  labels.forEach(function (el) { if (el.dataset.ha) io.observe(el); });
  document.querySelectorAll("[data-countup]").forEach(function (el) { io.observe(el); });
})();
