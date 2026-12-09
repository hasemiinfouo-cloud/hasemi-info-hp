/* News small thumbnail + detail sheet (2026-12-09)
   Shared by index.html and news.html. Each .news-item may carry
   <img class="news-thumb" src="..."> as its last child; items without
   one get a genre-coloured placeholder. Clicking an item opens a
   detail sheet with the large image; the source link lives in the
   sheet (modifier/middle click still follows the link directly). */
(function () {
  var C = { 'アニメ': '#4f7ec2', 'チケット': '#d98a00', 'ゲーム': '#7c5cbf', 'ライブ': '#cf4f7e', 'キャンペーン': '#3f9e63', 'イベント': '#9874a0', '配信': '#d1603d', '音楽配信': '#d1603d', '発売': '#71808f', '誕生日': '#e58bb1', '舞台': '#a83e6e', '朗読劇': '#a83e6e', 'TV': '#4f7ec2', '書籍・雑誌': '#a67c3d', '映画': '#44579e', '音声作品': '#8e6cc8', 'ラジオ': '#2e8f86' };
  var items = Array.prototype.slice.call(document.querySelectorAll('.news-list .news-item'));
  if (!items.length) return;

  function genreOf(item) {
    var t = item.querySelector('.news-tag');
    return t ? t.textContent.trim() : '';
  }
  function fillPlaceholder(el, item) {
    var g = genreOf(item);
    var col = C[g] || '#9874a0';
    el.style.background = col + '22';
    el.style.color = col;
    var ic = item.querySelector('.news-tag .n-ic');
    if (ic) {
      var clone = ic.cloneNode(true);
      clone.classList.add('news-thumb-ic');
      el.appendChild(clone);
    } else if (g) {
      var s = document.createElement('span');
      s.className = 'news-thumb-initial';
      s.textContent = g.charAt(0);
      el.appendChild(s);
    }
  }

  items.forEach(function (item) {
    var thumb = item.querySelector('.news-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'news-thumb news-thumb-none';
      thumb.setAttribute('aria-hidden', 'true');
      item.appendChild(thumb);
    }
    if (thumb.classList.contains('news-thumb-none')) fillPlaceholder(thumb, item);
    if (item.tagName !== 'A') {
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'button');
      item.setAttribute('aria-haspopup', 'dialog');
    }
  });

  var overlay = document.createElement('div');
  overlay.className = 'sheet-overlay';
  overlay.id = 'newsSheetOverlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'ニュースの詳細');
  overlay.innerHTML = '<div class="sheet" id="newsSheetBox"></div>';
  document.body.appendChild(overlay);
  var box = overlay.querySelector('.sheet');
  var lastFocus = null;

  function closeSheet() {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeSheet();
  });

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function openSheet(item) {
    var dateEl = item.querySelector('.news-date');
    var tagEl = item.querySelector('.news-tag');
    var titleEl = item.querySelector('.news-title');
    var img = item.querySelector('img.news-thumb');
    var href = item.tagName === 'A' ? item.getAttribute('href') : null;
    var titleHtml = titleEl ? titleEl.innerHTML.replace(/\s*↗\s*$/, '') : '';
    var html = '<div class="sheet-head">';
    if (tagEl) html += '<span class="' + esc(tagEl.className) + ' news-sheet-tag">' + tagEl.innerHTML + '</span>';
    else html += '<span></span>';
    html += '<button type="button" class="sheet-close" id="newsSheetClose" aria-label="閉じる">×</button></div>';
    if (img && img.getAttribute('src')) {
      html += '<img class="news-sheet-img" src="' + esc(img.getAttribute('src')) + '" alt="" referrerpolicy="no-referrer">';
    } else {
      html += '<div class="news-sheet-img news-thumb-none" aria-hidden="true"></div>';
    }
    if (dateEl) html += '<p class="news-sheet-date">' + esc(dateEl.textContent.trim()) + '</p>';
    html += '<h3>' + titleHtml + '</h3>';
    if (href) {
      html += '<a class="btn-main" href="' + esc(href) + '" target="_blank" rel="noopener">出典を開く ↗</a>';
    }
    box.innerHTML = html;
    var ph = box.querySelector('.news-sheet-img.news-thumb-none');
    if (ph) fillPlaceholder(ph, item);
    var sheetImg = box.querySelector('img.news-sheet-img');
    if (sheetImg) {
      sheetImg.addEventListener('error', function () {
        var d = document.createElement('div');
        d.className = 'news-sheet-img news-thumb-none';
        d.setAttribute('aria-hidden', 'true');
        sheetImg.replaceWith(d);
        fillPlaceholder(d, item);
      });
    }
    lastFocus = item;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    document.getElementById('newsSheetClose').addEventListener('click', closeSheet);
    document.getElementById('newsSheetClose').focus();
  }

  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
      e.preventDefault();
      openSheet(item);
    });
    item.addEventListener('keydown', function (e) {
      if (item.tagName !== 'A' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openSheet(item);
      }
    });
  });
})();
