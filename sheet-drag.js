/* Drag-to-dismiss for detail sheets / filter panels (2026-12-16).
   Apple-design principles: 1:1 tracking from the grab point, velocity
   handoff on release, momentum projection to decide dismiss vs return,
   rubber-band resistance upward. Grab zone is the panel header area
   (top 84px, incl. the grabber bar this script inserts); when the panel
   itself scrolls, dragging only engages at scrollTop === 0 so normal
   scrolling is never hijacked. Existing close button / outside tap /
   Esc handling stays with each page; this only calls opts.close(). */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function rubberband(overshoot, dimension) {
    var c = 0.55;
    return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
  }
  /* Apple's momentum projection (decelerationRate 0.998). */
  function project(velocityPxPerSec) {
    var r = 0.998;
    return (velocityPxPerSec / 1000) * r / (1 - r);
  }

  function attach(panel, opts) {
    if (!panel || panel.dataset.dragDismiss) return;
    panel.dataset.dragDismiss = '1';
    var overlay = opts.overlay || null;
    var close = opts.close;

    /* Grabber bar is drawn by CSS ::before (panel innerHTML is rebuilt
       on every open, so a DOM node would not survive). */

    var drag = null;

    function clearInline() {
      panel.style.transition = '';
      panel.style.transform = '';
      if (overlay) overlay.style.opacity = '';
    }

    panel.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest('button, a, input, select, textarea, label')) return;
      var rect = panel.getBoundingClientRect();
      var relY = e.clientY - rect.top;
      if (relY > 84) return;               /* header / grabber zone only */
      if (panel.scrollTop > 0) return;     /* let it scroll instead */
      drag = {
        id: e.pointerId,
        startY: e.clientY,
        dy: 0,
        height: rect.height,
        active: false,
        history: [{ y: e.clientY, t: e.timeStamp }]
      };
    });

    panel.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.startY;
      if (!drag.active) {
        if (Math.abs(dy) < 4) return;      /* hysteresis before committing */
        drag.active = true;
        try { panel.setPointerCapture(e.pointerId); } catch (err) {}
        panel.style.transition = 'none';
      }
      e.preventDefault();
      drag.dy = dy;
      drag.history.push({ y: e.clientY, t: e.timeStamp });
      while (drag.history.length > 2 && e.timeStamp - drag.history[0].t > 120) {
        drag.history.shift();
      }
      var ty = dy >= 0 ? dy : -rubberband(-dy, drag.height);
      panel.style.transform = 'translateY(' + ty + 'px)';
      if (overlay && dy > 0) {
        overlay.style.opacity = String(Math.max(0.25, 1 - dy / (drag.height * 0.9)));
      }
    });

    function finish(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      if (!d.active) return;
      var h = d.history;
      var first = h[0], last = h[h.length - 1];
      var dt = Math.max(1, last.t - first.t);
      var velocity = ((last.y - first.y) / dt) * 1000; /* px/s */
      var projected = d.dy + project(Math.max(0, velocity));
      var dismiss = !cancelled && d.dy > 0 &&
        (d.dy > d.height * 0.32 || projected > d.height * 0.55 ||
         (d.dy > 48 && velocity > 650));
      if (dismiss) {
        panel.style.transition = reduced.matches
          ? 'transform .12s linear, opacity .12s linear'
          : 'transform .32s cubic-bezier(.32,.72,.24,1)';
        panel.style.transform = 'translateY(' + (d.height + 40) + 'px)';
        if (overlay) overlay.style.opacity = '0';
        setTimeout(function () { close(); clearInline(); }, reduced.matches ? 130 : 300);
      } else {
        panel.style.transition = reduced.matches
          ? 'transform .12s linear'
          : 'transform .55s var(--spring-sheet)';
        panel.style.transform = 'translateY(0)';
        if (overlay) overlay.style.opacity = '';
        setTimeout(clearInline, reduced.matches ? 140 : 580);
      }
    }
    panel.addEventListener('pointerup', function (e) { finish(e, false); });
    panel.addEventListener('pointercancel', function (e) { finish(e, true); });
  }

  window.attachSheetDrag = attach;
})();
