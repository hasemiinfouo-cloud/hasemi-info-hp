/* News small thumbnail + detail sheet (2026-12-09)
   Shared by index.html and news.html. Each .news-item may carry
   <img class="news-thumb" src="..."> as its last child; items without
   one get a genre-coloured placeholder. Clicking an item opens a
   detail sheet with the large image; the source link lives in the
   sheet (modifier/middle click still follows the link directly).
   The sheet also shows the image credit (画像出典) under the image:
   an explicit data-img-source attribute on the img wins, otherwise
   it is derived from the image/link hosts (see imageSourceOf).
   本人／作品 classification (2026-12-25): items carry
   data-scope="person|work"; the list row and the sheet show a
   本人 (filled purple) / 作品 (white outline) badge. On the top
   page a segmented switch （すべて／本人／作品） filters the latest
   10, fetching news.html for the full pool (embedded 10 as
   fallback). The 運営より pinned item has no data-scope.
   Individual URLs (2026-12-26): items carry a stable id
   (nYYYYMMDD-<hash6>, never renamed once assigned);
   news.html#<id> opens that item's sheet, and the sheet has
   share / copy-link buttons pointing at the individual URL. */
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

  /* Genre icons for items that arrive without them (the top page
     fetches news.html and imports items; the inline icon scripts in
     index/news only cover the static markup). Keep in sync with the
     P/C maps in those inline scripts. */
  var GENRE_ICONS = {
    '映画':'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M8 4.5v15M16 4.5v15M3.5 9h4.5M3.5 15h4.5M16 9h4.5M16 15h4.5"/>','円盤':'<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3.8a8.2 8.2 0 0 1 5.8 2.4"/>','ラジオ':'<path d="M6.5 9.5 17.5 3.5"/><rect x="3" y="9.5" width="18" height="10" rx="2"/><circle cx="8.2" cy="14.5" r="2.1"/><path d="M13.5 12.3h5M13.5 15.8h5"/>',
    'アニメ':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 3.5 12 7l3.5-3.5"/>',
    'チケット':'<path d="M2.5 9a3 3 0 0 1 0 6v1.5a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V15a3 3 0 0 1 0-6V7.5a2 2 0 0 0-2-2h-15a2 2 0 0 0-2 2Z"/><path d="M13.5 6.5v1.6M13.5 11.2v1.6M13.5 15.9v1.6"/>',
    'ゲーム':'<path d="M6.8 7.5h10.4a4.8 4.8 0 0 1 4.7 5.9l-.8 2.9a2.9 2.9 0 0 1-4.9 1.4L14.6 16h-5.2l-1.6 1.7a2.9 2.9 0 0 1-4.9-1.4l-.8-2.9A4.8 4.8 0 0 1 6.8 7.5Z"/><path d="M7.6 10.9v3.4M5.9 12.6h3.4"/><circle cx="16.3" cy="10.9" r="1" fill="currentColor" stroke="none"/><circle cx="18.2" cy="13.3" r="1" fill="currentColor" stroke="none"/>',
    'ライブ':'<rect x="9" y="2.8" width="6" height="11" rx="3"/><path d="M5.8 11.2a6.2 6.2 0 0 0 12.4 0"/><path d="M12 17.6V21M8.6 21h6.8"/>',
    'キャンペーン':'<rect x="4" y="10" width="16" height="10"/><path d="M3 6.5h18V10H3z"/><path d="M12 6.5V20"/><path d="M12 6.5c-4.6 0-5-3.2-2.9-3.6C11 2.5 12 4 12 6.5Zm0 0c4.6 0 5-3.2 2.9-3.6C13 2.5 12 4 12 6.5Z"/>',
    'イベント':'<path d="M12 2.8v2.4"/><path d="M12 2.8l3.8 1.2-3.8 1.2"/><path d="M12 5.2 21 14.2H3Z"/><path d="M3 14.2c1.5 1.7 3 1.7 4.5 0 1.5 1.7 3 1.7 4.5 0 1.5 1.7 3 1.7 4.5 0 1.5 1.7 3 1.7 4.5 0 1.5 1.7 3 1.7 4.5 0"/><path d="M5.4 15.6V20h13.2v-4.4"/><path d="M12 20v-4.4L9.9 20M12 15.6l2.1 4.4"/>', '配信':'<rect x="3" y="5.8" width="18" height="12.4" rx="3"/><path d="M10.3 9.6v4.8l4.2-2.4Z" fill="currentColor" stroke="none"/>', '音楽':'<path d="M9 18V6l10-2v14"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', '雑誌':'<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 3v18M12 8h4M12 12h4"/>','発売':'<path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5Z"/><path d="M4 8.5 12 13l8-4.5M12 13v7"/>','グッズ':'<path d="M5 8h14l-1.2 12H6.2Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/>', '運営より':'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.8h.01" stroke-width="2.6"/>', '音声作品':'<path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3" y="14.5" width="4.5" height="6" rx="1.8"/><rect x="16.5" y="14.5" width="4.5" height="6" rx="1.8"/>'
  };
  var GENRE_COLORS = {'アニメ':'#4f7ec2','チケット':'#d98a00','ゲーム':'#7c5cbf','ライブ':'#cf4f7e','キャンペーン':'#3f9e63','イベント':'#9874a0','配信':'#d1603d','音楽':'#d1603d','雑誌':'#a67c3d','発売':'#71808f','グッズ':'#b0528c','映画':'#44579e','円盤':'#5b7a99','ラジオ':'#2e8f86','運営より':'#9874a0','音声作品':'#8e6cc8'};
  function genreIcon(g) {
    if (!GENRE_ICONS[g]) return null;
    var s = document.createElement('span');
    s.className = 'n-ic';
    s.setAttribute('aria-hidden', 'true');
    if (GENRE_COLORS[g]) { s.style.color = GENRE_COLORS[g]; s.style.borderColor = GENRE_COLORS[g]; }
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + GENRE_ICONS[g] + '</svg>';
    return s;
  }

  function scopeOf(item) {
    var s = item.getAttribute('data-scope');
    return s === 'person' || s === 'work' ? s : '';
  }
  function scopeBadge(item) {
    var s = scopeOf(item);
    if (!s) return null;
    var b = document.createElement('span');
    b.className = 'scope-badge ' + s;
    b.textContent = s === 'person' ? '本人' : '作品';
    return b;
  }

  /* Idempotent per-item setup: genre icons, tag row + scope badge,
     thumbnail placeholder, event pill, sheet click binding. Runs on
     the static items and on items imported by the top-page fetch. */
  function enhance(item) {
    if (item.dataset.newsEnhanced) return;
    item.dataset.newsEnhanced = '1';
    Array.prototype.forEach.call(item.querySelectorAll('.news-tag'), function (tag) {
      if (!tag.querySelector('.n-ic')) {
        var ic = genreIcon(tag.textContent.trim());
        if (ic) tag.insertBefore(ic, tag.firstChild);
      }
    });
    /* Wrap the genre tags in one flex row (2026-12-20, 案C) so items
       with multiple genres show every tag side by side instead of the
       tags overlapping in the same grid cell (PC) or stacking into
       extra rows (mobile). Single-tag items look unchanged. The
       本人／作品 badge sits at the right end of the same row. */
    var tags = Array.prototype.filter.call(item.children, function (el) {
      return el.classList && el.classList.contains('news-tag');
    });
    var badge = scopeBadge(item);
    if (tags.length) {
      var tagRow = document.createElement('span');
      tagRow.className = 'news-tags';
      item.insertBefore(tagRow, tags[0]);
      tags.forEach(function (tag) { tagRow.appendChild(tag); });
      if (badge) tagRow.appendChild(badge);
    } else if (badge) {
      item.appendChild(badge);
    }
    var thumb = item.querySelector('.news-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'news-thumb news-thumb-none';
      thumb.setAttribute('aria-hidden', 'true');
      item.appendChild(thumb);
    }
    if (thumb.classList.contains('news-thumb-none') && !thumb.firstChild) fillPlaceholder(thumb, item);
    var slug = evSlugOf(item);
    var titleEl = item.querySelector('.news-title');
    if (slug && titleEl && !titleEl.querySelector('.news-ev-pill')) {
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
  }
  items.forEach(enhance);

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
    if (/^#n\d{8}-[0-9a-f]{6}$/.test(window.location.hash)) {
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
    }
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
    if (item.id) {
      btns.push('<button type="button" class="btn-sub news-share" data-news-id="' + esc(item.id) + '">このニュースを共有</button>');
      btns.push('<button type="button" class="btn-sub news-copy" data-news-id="' + esc(item.id) + '">リンクをコピー</button>');
    }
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
    var sheetScope = scopeOf(item);
    if (tagEls.length || sheetScope) {
      html += '<span class="news-sheet-tags">' + Array.prototype.map.call(tagEls, function (t) {
        return '<span class="' + esc(t.className) + ' news-sheet-tag">' + t.innerHTML + '</span>';
      }).join('')
        + (sheetScope ? '<span class="scope-badge ' + sheetScope + '">' + (sheetScope === 'person' ? '本人' : '作品') + '</span>' : '')
        + '</span>';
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
    function individualUrl(id) {
      return window.location.origin + window.location.pathname.replace(/[^/]*$/, '') + 'news.html#' + id;
    }
    var shareBtn = box.querySelector('.news-share');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var url = individualUrl(shareBtn.dataset.newsId);
      var title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : document.title;
      if (navigator.share) {
        navigator.share({ title: title, url: url }).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { shareBtn.textContent = 'リンクをコピーしました'; });
      }
    });
    var copyBtn = box.querySelector('.news-copy');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var url = individualUrl(copyBtn.dataset.newsId);
      function done() { copyBtn.textContent = 'コピーしました'; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { window.prompt('このリンクをコピーしてください', url); });
      } else window.prompt('このリンクをコピーしてください', url);
    });
    if (item.id) {
      try { history.replaceState(null, '', '#' + item.id); } catch (e) {}
    }
    document.getElementById('newsSheetClose').focus();
  }

  /* Individual URL: #nYYYYMMDD-<hash6> opens that item's sheet. */
  function openFromHash(poolItems) {
    var m = /^#(n\d{8}-[0-9a-f]{6})$/.exec(window.location.hash || '');
    if (!m) return false;
    var target = (poolItems || items).filter(function (el) { return el.id === m[1]; })[0]
      || document.getElementById(m[1]);
    if (target && target.classList.contains('news-item')) { openSheet(target); return true; }
    return false;
  }
  openFromHash(items);
  window.addEventListener('hashchange', function () { openFromHash(items); });

  /* Top page only: 本人／作品 segmented switch over the latest news.
     The embedded 10 items are the fallback pool; news.html is fetched
     so 本人／作品 can each show their own latest 10 (the embedded 10
     alone do not reach 10 of either). Default is すべて. */
  var onIndex = /(^|\/)index\.html$/.test(window.location.pathname) || /\/$/.test(window.location.pathname);
  var list = document.querySelector('#news .news-list');
  if (onIndex && list) {
    var pool = items.slice();
    var curScope = '';
    var seg = document.createElement('div');
    seg.className = 'news-scope-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'ニュース分類');
    [['', 'すべて'], ['person', '本人'], ['work', '作品']].forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = pair[1];
      b.dataset.scope = pair[0];
      if (!pair[0]) b.classList.add('on');
      b.setAttribute('aria-pressed', pair[0] ? 'false' : 'true');
      seg.appendChild(b);
    });
    list.parentNode.insertBefore(seg, list);
    function renderTop() {
      var shown = pool.filter(function (el) {
        return !curScope || scopeOf(el) === curScope;
      }).slice(0, 10);
      /* Remove only news items, never other children (e.g. a
         "ニュース一覧を見る" link must survive scope switches). */
      Array.prototype.slice.call(list.querySelectorAll('.news-item'))
        .forEach(function (el) { el.remove(); });
      shown.forEach(function (el) { list.appendChild(el); });
    }
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      curScope = b.dataset.scope;
      Array.prototype.forEach.call(seg.querySelectorAll('button'), function (x) {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      renderTop();
    });
    if (window.fetch && window.DOMParser) {
      fetch('news.html').then(function (r) {
        if (!r.ok) throw new Error('news.html ' + r.status);
        return r.text();
      }).then(function (htmlText) {
        var doc = new DOMParser().parseFromString(htmlText, 'text/html');
        var fetched = Array.prototype.slice.call(
          doc.querySelectorAll('.news-list .news-item[data-scope]')
        ).map(function (el) {
          var node = document.importNode(el, true);
          enhance(node);
          return node;
        });
        if (fetched.length) {
          pool = fetched;
          renderTop();
          openFromHash(pool);
        }
      }).catch(function () { /* keep the embedded 10 as the pool */ });
    }
  }
})();
