/* Compact share / copy-link icon buttons (2026-12-30).
   Usage: <span data-share></span> optionally with data-share-title /
   data-share-url. Web Share API when available, clipboard fallback. */
(function () {
  'use strict';
  var SHARE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4.2M8.6 13.4l6.8 4.2"/></svg>';
  var LINK_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 14a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 0 0-7.1 0L4.5 12.4a5 5 0 0 0 7.1 7.1L13 18.1"/></svg>';
  var X_IC = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z"/></svg>';
  var CHECK_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m4.5 12.5 5 5 10-11"/></svg>';

  var SITE_NAME = '長谷川育美情報局(非公式)ファンサイト';
  function cleanTitle(t){return String(t||'').replace(/\s*\|\s*長谷川育美情報（非公式）ホームページ\s*$/,'').trim();}
  function shareText(t){var c=cleanTitle(t);return c?c+' - '+SITE_NAME:SITE_NAME;}
  function copyText(title,url){return shareText(title)+'\n'+url;}
  function copyUrl(url, btn) {
    function done() {
      var orig = btn.innerHTML;
      btn.innerHTML = CHECK_IC;
      btn.classList.add('is-done');
      btn.setAttribute('aria-label', 'リンクをコピーしました');
      setTimeout(function () {
        btn.innerHTML = orig;
        btn.classList.remove('is-done');
        btn.setAttribute('aria-label', btn.dataset.label || 'リンクをコピー');
      }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        window.prompt('このリンクをコピーしてください', url);
      });
    } else {
      window.prompt('このリンクをコピーしてください', url);
    }
  }

  document.querySelectorAll('[data-share]').forEach(function (slot) {
    if (slot.dataset.shareDone) return;
    slot.dataset.shareDone = '1';
    slot.classList.add('share-row');
    var title = slot.getAttribute('data-share-title') || document.title;
    function url() {
      return slot.getAttribute('data-share-url') || window.location.href;
    }
    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'share-ic-btn';
    shareBtn.dataset.label = 'このページを共有';
    shareBtn.setAttribute('aria-label', 'このページを共有');
    shareBtn.title = '共有';
    shareBtn.innerHTML = SHARE_IC;
    shareBtn.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: cleanTitle(title), text: shareText(title), url: url() }).catch(function () {});
      } else {
        copyUrl(copyText(title,url()), shareBtn);
      }
    });
    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'share-ic-btn';
    copyBtn.dataset.label = 'リンクをコピー';
    copyBtn.setAttribute('aria-label', 'リンクをコピー');
    copyBtn.title = 'リンクをコピー';
    copyBtn.innerHTML = LINK_IC;
    copyBtn.addEventListener('click', function () { copyUrl(copyText(title,url()), copyBtn); });
    var xBtn = document.createElement('a');
    xBtn.className = 'share-ic-btn';
    xBtn.target = '_blank';
    xBtn.rel = 'noopener';
    xBtn.setAttribute('aria-label', 'Xで共有');
    xBtn.title = 'Xで共有';
    xBtn.innerHTML = X_IC;
    function xHref() {
      return 'https://x.com/intent/tweet?text=' + encodeURIComponent(shareText(title)) +
        '&url=' + encodeURIComponent(url());
    }
    xBtn.href = xHref();
    xBtn.addEventListener('click', function () { xBtn.href = xHref(); });
    slot.appendChild(shareBtn);
    slot.appendChild(copyBtn);
    slot.appendChild(xBtn);
  });
})();
