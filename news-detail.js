/* News small thumbnail + detail sheet (2026-12-09)
   Shared by index.html and news.html. Each .news-item may carry
   <img class="news-thumb" src="..."> as its last child; items without
   one get a genre-coloured placeholder. Clicking an item opens a
   detail sheet with the large image; the source link lives in the
   sheet (modifier/middle click still follows the link directly).
   The sheet also shows the image credit (画像出典) under the image:
   an explicit data-img-source attribute on the img wins, otherwise
   it is derived from the image/link hosts (see imageSourceOf). */
(function () {
  var C = { 'アニメ': '#4f7ec2', 'チケット': '#d98a00', 'ゲーム': '#7c5cbf', 'ライブ': '#cf4f7e', 'キャンペーン': '#3f9e63', 'イベント': '#9874a0', '配信': '#d1603d', '音楽配信': '#d1603d', '発売': '#71808f', 'グッズ': '#b0528c', '円盤': '#5b7a99', '誕生日': '#e58bb1', '舞台': '#a83e6e', '朗読劇': '#a83e6e', 'TV': '#4f7ec2', '書籍・雑誌': '#a67c3d', '映画': '#44579e', '音声作品': '#8e6cc8', 'ラジオ': '#2e8f86' };
  var items = Array.prototype.slice.call(document.querySelectorAll('.news-list .news-item'));
  if (!items.length) return;

  function genreOf(item) {
    var t = item.querySelector('.news-tag');
    return t ? t.textContent.trim() : '';
  }

  /* Event detail link (2026-12-18): items about an event that has a
     detail page (event-<slug>.html) carry data-ev="<slug>". The list
     shows an 「イベント詳細 →」 pill (same look as the 今期欄 pill) and
     the sheet gets an internal-link button before the external source
     buttons. The item itself is an <a> to the source, so the pill is a
     span whose click navigates internally instead of opening the sheet. */
  function evSlugOf(item) {
    var slug = item.getAttribute('data-ev');
    return slug && /^[a-z0-9][a-z0-9-]*$/.test(slug) ? slug : '';
  }
  var EV_ARROW = '<svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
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
    /* Wrap the genre tags in one flex row (2026-12-20, 案C) so items
       with multiple genres show every tag side by side instead of the
       tags overlapping in the same grid cell (PC) or stacking into
       extra rows (mobile). Single-tag items look unchanged. */
    var tags = Array.prototype.filter.call(item.children, function (el) {
      return el.classList && el.classList.contains('news-tag');
    });
    if (tags.length) {
      var tagRow = document.createElement('span');
      tagRow.className = 'news-tags';
      item.insertBefore(tagRow, tags[0]);
      tags.forEach(function (t) { tagRow.appendChild(t); });
    }
    var thumb = item.querySelector('.news-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'news-thumb news-thumb-none';
      thumb.setAttribute('aria-hidden', 'true');
      item.appendChild(thumb);
    }
    if (thumb.classList.contains('news-thumb-none')) fillPlaceholder(thumb, item);
    var slug = evSlugOf(item);
    var titleEl = item.querySelector('.news-title');
    if (slug && titleEl) {
      var pill = document.createElement('span');
      pill.className = 'news-ev-pill';
      pill.innerHTML = 'イベント詳細 ' + EV_ARROW;
      pill.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = 'event-' + slug + '.html';
      });
      var extIcon = titleEl.querySelector('svg.ui-ic');
      if (extIcon) titleEl.insertBefore(pill, extIcon);
      else titleEl.appendChild(pill);
    }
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

  var closeTimer = null;
  function closeSheet() {
    overlay.classList.remove('shown');
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }, 320);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeSheet(); });
  if (window.attachSheetDrag) attachSheetDrag(box, { overlay: overlay, close: closeSheet });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeSheet();
  });

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Host -> media/platform name for the image credit. Keys match the
     host itself or any subdomain of it (longest key wins, so t.pia.jp
     beats a broader entry). Add a line here when a new outlet shows up. */
  var SOURCE_NAMES = {
    'ytimg.com': 'YouTube',
    'youtube.com': 'YouTube',
    'youtu.be': 'YouTube',
    'twimg.com': 'X（旧Twitter）投稿',
    'x.com': 'X（旧Twitter）投稿',
    'twitter.com': 'X（旧Twitter）投稿',
    'mantan-web.jp': 'まんたんウェブ',
    'natalie.mu': 'コミックナタリー',
    '4gamer.net': '4Gamer.net',
    'gamebiz.jp': 'gamebiz',
    'excite.co.jp': 'エキサイトニュース',
    'eximg.jp': 'エキサイトニュース',
    'l-tike.com': 'ローソンチケット',
    't.pia.jp': 'チケットぴあ',
    'news.jp': 'NEWSjp',
    'ekkowassets.com': 'NEWSjp',
    'openrec.tv': 'OPENREC.tv',
    'spotify.com': 'Spotify',
    'onsen.ag': '音泉',
    'hibiki-radio.jp': 'HiBiKi Radio Station',
    'audee-membership.jp': 'AuDee',
    'audee.jp': 'AuDee',
    'bs11.jp': 'BS11',
    'mond.how': 'Mond',
    'toei-anim.co.jp': '東映アニメーション'
  };

  function hostOf(url) {
    if (!url || !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url)) return '';
    try {
      return new URL(url, window.location.href).hostname.toLowerCase().replace(/^www\./, '');
    } catch (e) {
      var m = /^(?:[a-z][a-z0-9+.-]*:)?\/\/([^/?#]+)/i.exec(url);
      return m ? m[1].split('@').pop().split(':')[0].toLowerCase().replace(/^www\./, '') : '';
    }
  }
  function isHost(host, domain) {
    return host === domain || host.slice(-(domain.length + 1)) === '.' + domain;
  }
  function mediaNameOf(host) {
    if (!host) return '';
    var best = '', bestLen = -1;
    for (var domain in SOURCE_NAMES) {
      if (isHost(host, domain) && domain.length > bestLen) {
        best = SOURCE_NAMES[domain];
        bestLen = domain.length;
      }
    }
    return best;
  }
  /* Image credit, in priority order:
     1. data-img-source on the img (explicit, e.g. 公式サイト)
     2. image host: i.ytimg.com -> YouTube, pbs.twimg.com -> X post
     3. otherwise the source article: media name from the link host
        (falling back to the image host), else 出典記事（host）. */
  function imageSourceOf(img, href) {
    var declared = img.getAttribute('data-img-source');
    if (declared && declared.trim()) return declared.trim();
    var imgHost = hostOf(img.getAttribute('src'));
    var linkHost = hostOf(href);
    if (isHost(imgHost, 'ytimg.com')) return 'YouTube';
    if (isHost(imgHost, 'twimg.com')) return 'X（旧Twitter）投稿';
    var name = mediaNameOf(linkHost) || mediaNameOf(imgHost);
    if (name) return name;
    if (linkHost) return '出典記事（' + linkHost + '）';
    if (imgHost) return '出典記事（' + imgHost + '）';
    return '出典記事';
  }



  /* Source button label by destination site. */
  function sourceLabelOf(href) {
    var host = hostOf(href);
    if (!host) return '出典を開く';
    if (isHost(host, 'x.com') || isHost(host, 'twitter.com')) return 'Xポストを見る';
    if (isHost(host, 'dlsite.com')) return 'DLsiteを見る';
    if (isHost(host, 'youtube.com') || isHost(host, 'youtu.be')) return 'YouTubeで見る';
    if (isHost(host, 't.pia.jp') || isHost(host, 'pia.jp')) return 'チケットぴあを見る';
    if (isHost(host, 'l-tike.com')) return 'ローチケを見る';
    if (isHost(host, 'eplus.jp')) return 'e+を見る';
    if (isHost(host, 'amazon.co.jp') || isHost(host, 'amazon.com')) return 'Amazonを見る';
    var name = mediaNameOf(host);
    if (name) return name + 'の記事を見る';
    return '公式サイトを見る';
  }

  /* Key points / summary / extra links (2026-12-12).
     Items may carry:
       data-keys='[["発売日","2026年12月25日（金）","2026-12-25"],["役名","織本千弦"],...]'
         (3rd element optional ISO date; may include time "2026-12-14T23:59")
       data-summary="1〜2文の要約"
       data-links='[["公式サイト","https://..."],["動画を見る","https://..."]]'
     Items without them keep the plain sheet. */
  function parseJsonAttr(item, name) {
    var raw = item.getAttribute(name);
    if (!raw) return null;
    try {
      var v = JSON.parse(raw);
      return Array.isArray(v) ? v : null;
    } catch (e) { return null; }
  }
  function countdownLabel(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
    if (!m) return '';
    var hasTime = m[4] != null;
    var dt = new Date(+m[1], +m[2] - 1, +m[3], hasTime ? +m[4] : 23, hasTime ? +m[5] : 59);
    var diff = dt - new Date();
    if (diff <= 0) return '';
    if (diff < 86400000) {
      var mins = Math.round(diff / 60000);
      if (mins >= 60) return 'あと' + Math.floor(mins / 60) + '時間' + (mins % 60 ? (mins % 60) + '分' : '');
      return 'あと' + Math.max(mins, 1) + '分';
    }
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var day = new Date(+m[1], +m[2] - 1, +m[3]);
    var n = Math.round((day - today) / 86400000);
    return n === 0 ? '本日' : 'あと' + n + '日';
  }
  function keysHtml(item) {
    var keys = parseJsonAttr(item, 'data-keys');
    if (!keys || !keys.length) return '';
    var cells = keys.filter(function (k) { return k && k[0] && k[1]; }).map(function (k) {
      var cd = countdownLabel(k[2]);
      return '<div class="news-key"><p class="news-key-k">' + esc(String(k[0])) + '</p>'
        + '<p class="news-key-v">' + esc(String(k[1]))
        + (cd ? '<span class="news-key-cd">' + esc(cd) + '</span>' : '') + '</p></div>';
    }).join('');
    return cells ? '<div class="news-keys">' + cells + '</div>' : '';
  }
  function linksHtml(item, href) {
    var links = parseJsonAttr(item, 'data-links') || [];
    var btns = [];
    var slug = evSlugOf(item);
    if (slug) btns.push('<a class="btn-ev" href="event-' + slug + '.html">イベント詳細ページを見る ' + EV_ARROW + '</a>');
    if (href) btns.push('<a class="btn-main" href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(sourceLabelOf(href)) + ' <svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8"/></svg></a>');
    links.forEach(function (l) {
      if (l && l[0] && l[1] && l[1] !== href) {
        btns.push('<a class="btn-sub" href="' + esc(String(l[1])) + '" target="_blank" rel="noopener">' + esc(String(l[0])) + ' <svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8"/></svg></a>');
      }
    });
    var onIndex = /(^|\/)index\.html$/.test(window.location.pathname) || /\/$/.test(window.location.pathname);
    btns.push('<a class="btn-sub" href="' + (onIndex ? '#schedule' : 'index.html#schedule') + '">月間スケジュールへ</a>');
    return '<div class="news-sheet-links">' + btns.join('') + '</div>';
  }

  function openSheet(item) {
    var dateEl = item.querySelector('.news-date');
    var tagEls = item.querySelectorAll('.news-tag');
    var titleEl = item.querySelector('.news-title');
    var img = item.querySelector('img.news-thumb');
    var href = item.tagName === 'A' ? item.getAttribute('href') : null;
    var titleHtml = titleEl ? titleEl.innerHTML
      .replace(/<span class="news-ev-pill">[\s\S]*?<\/span>/, '')
      .replace(/\s*<svg class="ui-ic"[\s\S]*?<\/svg>\s*$/, '') : '';
    var html = '<div class="sheet-head">';
    if (tagEls.length) {
      html += '<span class="news-sheet-tags">' + Array.prototype.map.call(tagEls, function (t) {
        return '<span class="' + esc(t.className) + ' news-sheet-tag">' + t.innerHTML + '</span>';
      }).join('') + '</span>';
    } else html += '<span></span>';
    html += '<button type="button" class="sheet-close" id="newsSheetClose" aria-label="閉じる"><svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    if (img && img.getAttribute('src')) {
      html += '<img class="news-sheet-img" src="' + esc(img.getAttribute('src')) + '" alt="" referrerpolicy="no-referrer">';
      html += '<p class="news-sheet-source">画像出典：' + esc(imageSourceOf(img, href)) + '</p>';
    } else {
      html += '<div class="news-sheet-img news-thumb-none" aria-hidden="true"></div>';
    }
    if (dateEl) html += '<p class="news-sheet-date">' + esc(dateEl.textContent.trim()) + '</p>';
    html += '<h3>' + titleHtml + '</h3>';
    html += keysHtml(item);
    var summary = item.getAttribute('data-summary');
    if (summary && summary.trim()) html += '<p class="news-sheet-summary">' + esc(summary.trim()).replace(/\n/g,'<br>') + '</p>';
    var extraImgs = parseJsonAttr(item, 'data-imgs') || [];
    extraImgs.forEach(function (im) {
      if (!im || !im[0]) return;
      html += '<img class="news-sheet-img" src="' + esc(String(im[0])) + '" alt="" loading="lazy" referrerpolicy="no-referrer">';
      html += '<p class="news-sheet-source">' + esc(String(im[1] || '')) + (im[2] ? '／画像出典：' + esc(String(im[2])) : '') + '</p>';
    });
    html += linksHtml(item, href);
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
        var srcEl = box.querySelector('.news-sheet-source');
        if (srcEl) srcEl.remove();
      });
    }
    lastFocus = item;
    clearTimeout(closeTimer);
    overlay.classList.add('open');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { overlay.classList.add('shown'); });
    });
    document.body.style.overflow = 'hidden';
    document.getElementById('newsSheetClose').addEventListener('click', closeSheet);
    var schedLink = box.querySelector('.news-sheet-links a[href="#schedule"]');
    if (schedLink) schedLink.addEventListener('click', closeSheet);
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
