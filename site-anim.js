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

/* Header nav current-page marking (B1, 2026-12-26): page-level pages
   mark their nav item; index uses scrollspy over its sections so the
   underline/background follows the section in view. Done in JS so
   generated pages inheriting the news.html shell never carry a stale
   hard-coded current state. */
(function () {
  "use strict";
  var links = Array.prototype.slice.call(
    document.querySelectorAll(".nav-links a.nl"));
  if (!links.length) return;
  function keyOf(a) {
    var href = a.getAttribute("href") || "";
    if (/events\.html$/.test(href)) return "events";
    if (/music\.html$/.test(href)) return "music";
    if (/guide\.html$/.test(href)) return "guide";
    var i = href.indexOf("#");
    return i >= 0 ? href.slice(i + 1) : "";
  }
  function mark(key, current) {
    links.forEach(function (a) {
      var on = keyOf(a) === key;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", current);
      else a.removeAttribute("aria-current");
    });
  }
  var page = (location.pathname.split("/").pop() || "index.html");
  if (page === "news.html") { mark("news", "page"); return; }
  if (page === "events.html" || /^event-.*\.html$/.test(page)) {
    mark("events", "page"); return;
  }
  if (page === "music.html") { mark("music", "page"); return; }
  if (page === "guide.html") { mark("guide", "page"); return; }
  if (page !== "index.html" && page !== "") return;
  /* index scrollspy */
  var ids = ["news", "week", "term", "schedule", "upcoming",
             "youtube", "links", "contact", "about"];
  var sections = ids.map(function (id) {
    return document.getElementById(id);
  }).filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;
  var visible = {};
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
    for (var i = 0; i < sections.length; i++) {
      if (visible[sections[i].id]) { mark(sections[i].id, "location"); break; }
    }
  }, { rootMargin: "-30% 0px -55% 0px" });
  sections.forEach(function (s) { spy.observe(s); });
  if (location.hash) mark(location.hash.slice(1), "location");
})();

/* Motion P1 + UI parts proposal A (2026-12-31): sliding indicators
   (scope segment thumb, header nav, bottom nav), chip pop, filter-result
   stagger (first 12) and count roll. Progressive enhancement only;
   reduced-motion keeps everything instant. */
(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function place(ind, el, container) {
    if (!el || !container) { ind.style.opacity = "0"; return; }
    var cr = container.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!r.width) { ind.style.opacity = "0"; return; }
    ind.style.left = (r.left - cr.left + container.scrollLeft) + "px";
    ind.style.width = r.width + "px";
    ind.style.opacity = "1";
  }
  var watchers = [];
  function watch(container, ind, getActive) {
    var update = function () { place(ind, getActive(), container); };
    watchers.push(update);
    requestAnimationFrame(update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
    addEventListener("resize", update);
    new MutationObserver(update).observe(container,
      { subtree: true, attributes: true, attributeFilter: ["class"] });
    return update;
  }

  /* scope segment thumb (news 本人/作品, top + news + filter sheet) */
  document.querySelectorAll(".news-scope-seg").forEach(function (seg) {
    var thumb = document.createElement("span");
    thumb.className = "seg-thumb-u"; thumb.setAttribute("aria-hidden", "true");
    seg.insertBefore(thumb, seg.firstChild);
    seg.classList.add("has-thumb");
    watch(seg, thumb, function () { return seg.querySelector("button.on"); });
  });

  /* header nav indicator */
  var navLinks = document.querySelector(".nav-links");
  if (navLinks) {
    var nind = document.createElement("span");
    nind.className = "nav-ind"; nind.setAttribute("aria-hidden", "true");
    navLinks.appendChild(nind);
    navLinks.classList.add("has-ind");
    watch(navLinks, nind, function () { return navLinks.querySelector("a.nl.on"); });
    navLinks.addEventListener("scroll", function () {
      place(nind, navLinks.querySelector("a.nl.on"), navLinks);
    }, { passive: true });
  }

  /* bottom nav indicator */
  var bnav = document.querySelector(".bottom-nav");
  if (bnav) {
    var bind = document.createElement("span");
    bind.className = "bn-ind"; bind.setAttribute("aria-hidden", "true");
    bnav.appendChild(bind);
    bnav.classList.add("has-ind");
    watch(bnav, bind, function () { return bnav.querySelector("a.on"); });
  }

  /* indicators inside sheets/panels start hidden (zero size); re-place
     after any click once the opening transition has laid out */
  document.addEventListener("click", function () {
    requestAnimationFrame(function () {
      watchers.forEach(function (u) { u(); });
      setTimeout(function () { watchers.forEach(function (u) { u(); }); }, 350);
    });
  });

  /* chip pop + filter-result stagger + count roll */
  var ITEMS = ".news-list .news-item, .works-grid .work-tile, .cl-list .cl-row," +
    " .mu-grid .mu-card, .ev-rows .ev-row, .ev-list .ev-row, .dl-grid .dl-card," +
    " .sl-list .sl-card";
  var COUNTS = ".nf-count, .works-count, .mu-count, .cl-count, .result-count," +
    " .dl-count, .sl-count";
  var CONTROL = ".chip,.nf-chip,.cl-chip,.mu-chip,.sl-chip,.f-chip,.ev-q-chip," +
    ".sort-btn,.rank-btn,.news-scope-seg button,.mu-tab,.ev-tab,.cal-tab," +
    ".nf-apply,.seg button,.ev-seg button,.mode-seg button";
  function numOf(el) {
    var m = el.textContent.replace(/,/g, "").match(/\d+/);
    return m ? parseInt(m[0], 10) : null;
  }
  function rollCount(el, from) {
    var to = numOf(el);
    if (to === null || from === null || to === from || reduced) return;
    var tpl = el.textContent, t0 = performance.now();
    (function tick(t) {
      var p = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - p, 3);
      el.textContent = tpl.replace(/[\d,]+/, Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(tick); else el.textContent = tpl;
    })(t0);
  }
  document.addEventListener("click", function (ev) {
    var ctl = ev.target.closest ? ev.target.closest(CONTROL) : null;
    if (!ctl) return;
    if (!reduced && ctl.matches(".chip,.nf-chip,.cl-chip,.mu-chip,.sl-chip,.f-chip")) {
      ctl.classList.remove("chip-pop"); void ctl.offsetWidth;
      ctl.classList.add("chip-pop");
    }
    var before = Array.prototype.map.call(
      document.querySelectorAll(COUNTS), numOf);
    setTimeout(function () {
      document.querySelectorAll(COUNTS).forEach(function (el, i) {
        rollCount(el, before[i]);
      });
      if (reduced) return;
      var shown = 0;
      document.querySelectorAll(ITEMS).forEach(function (item) {
        if (shown >= 12) return;
        if (item.offsetParent === null) return;
        item.classList.remove("stg-in"); void item.offsetWidth;
        item.style.animationDelay = (shown * 35) + "ms";
        item.classList.add("stg-in");
        shown++;
        setTimeout(function () {
          item.classList.remove("stg-in"); item.style.animationDelay = "";
        }, 1100);
      });
    }, 40);
  }, true);
})();
