/* 작가 커미션 사이트 - 아트머그 소개글용 연결 스크립트
 * 아트머그 소개글에 iframe과 함께 넣어 사용합니다.
 * - 페이지가 열린 뒤 iframe 높이를 내용에 맞게 늘립니다. ("내용 더 보기" 없이 전체 표시)
 * - 커스텀 메뉴(PC 오른쪽 / 모바일 하단)의 #momon-섹션 링크를 누르면 해당 섹션으로 이동합니다.
 * - 지금 보고 있는 섹션의 메뉴를 강조합니다.
 */
(function () {
  if (window.__momonEmbed) return;
  window.__momonEmbed = true;

  var OFFSET = 20; // 메뉴로 이동했을 때 섹션 위에 남길 여백(px)

  // 화면 위에 붙어 있는 상단 바(아트머그 헤더 등)가 있으면 그 높이만큼 더 내려서 가리지 않게 함
  function topBarHeight() {
    var h = 0, els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.offsetHeight === 0 || el.offsetHeight > 200) continue;
      var pos = getComputedStyle(el).position;
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      var r = el.getBoundingClientRect();
      if (r.top <= 1 && r.bottom > 0 && r.width > window.innerWidth * 0.6) h = Math.max(h, r.bottom);
    }
    return h;
  }
  var frame = null, childOrigin = '', contentHeight = 0, sections = {};
  var pageLoaded = document.readyState === 'complete', applied = false, ticking = false;

  function findFrame() {
    var list = document.querySelectorAll('iframe');
    for (var i = 0; i < list.length; i++) {
      if (/[?&]embed=artmug/.test(list[i].src)) return list[i];
    }
    return null;
  }

  function post(msg) {
    if (frame && frame.contentWindow) frame.contentWindow.postMessage(msg, childOrigin || '*');
  }

  function frameTop() {
    return frame.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop);
  }

  // 아트머그는 페이지가 열릴 때(load) 소개글 높이가 3000px 이상이면 접어 둡니다.
  // 그래서 load가 끝난 뒤에 높이를 적용합니다.
  function applyHeight() {
    if (!frame || !pageLoaded || !contentHeight) return;
    frame.style.height = contentHeight + 'px';
    frame.setAttribute('scrolling', 'no');
    frame.style.overflow = 'hidden';
    if (!applied) {
      applied = true;
      var box = frame.closest ? frame.closest('.detailinfo') : null;
      if (box && box.classList.contains('showstep1')) {
        box.classList.remove('showstep1');
        var more = document.querySelector('.btn_open');
        if (more) more.style.display = 'none';
      }
    }
    schedule();
  }

  function goTo(name) {
    if (name === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (name === 'ask') {                   // 문의하기: 아트머그 '작가에게 문의하기' 버튼을 대신 눌러서 그 자리에 문의 창 띄우기
      var qb = null, cs = document.querySelectorAll('[onclick*="qna_write"], .sBtn1');
      for (var q = 0; q < cs.length && !qb; q++) if (/작가에게\s*문의/.test(cs[q].textContent || '') || /qna_write/.test(cs[q].getAttribute('onclick') || '')) qb = cs[q];
      if (qb) { try { qb.click(); return; } catch (e) {} }
      // 버튼을 못 찾으면(모바일 등) 예전처럼 문의 칸으로 이동
      var box = document.getElementById('goodsOrder');
      if (!box) {
        var all = document.querySelectorAll('body *');
        for (var i = 0; i < all.length && !box; i++) {
          var t = (all[i].textContent || '').trim();
          if (all[i].children.length < 4 && t.length < 30 && (t.indexOf('가격 옵션') === 0 || t.indexOf('작가에게 문의') === 0) && all[i].offsetHeight) box = all[i];
        }
      }
      if (box) window.scrollTo({ top: Math.max(0, box.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - OFFSET - topBarHeight()), behavior: 'smooth' });
      return;
    }
    if (!frame) return;
    var y = frameTop() + (name === 'intro' ? 0 : (sections[name] || 0)) - OFFSET - topBarHeight();  // intro = 사이트 맨 위
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

  function highlight() {
    var links = document.querySelectorAll('a[href^="#momon-"]');
    if (!links.length || !frame) return;
    var base = frameTop(), mark = (window.pageYOffset || document.documentElement.scrollTop) + window.innerHeight * 0.4;
    var current = '';
    var order = Object.keys(sections).sort(function (a, b) { return sections[a] - sections[b]; });
    for (var j = 0; j < order.length; j++) if (order[j].indexOf('sub-') !== 0 && base + sections[order[j]] <= mark) current = order[j];
    if (base > mark) current = '';
    // 샘플 안의 작은 탭(LD/SD/썸네일): 샘플 구역에 있을 때만 펼치고, 지금 보는 창을 표시
    var currentSub = '';
    if (current === 'gallery') for (var k = 0; k < order.length; k++) if (order[k].indexOf('sub-') === 0 && base + sections[order[k]] <= mark) currentSub = order[k];
    var first = document.querySelector('a[href="#momon-sub-ld"]');
    var group = document.getElementById('momon-subs') || (first && first.parentNode);   // 아트머그가 id를 지워도 찾을 수 있게
    if (group) { group.setAttribute('data-momon-subs', ''); group.setAttribute('data-open', current === 'gallery' ? '1' : '0'); }
    for (var i = 0; i < links.length; i++) {
      var a = links[i], name = a.getAttribute('href').slice(7);
      if (name === 'top') continue;
      if (name.indexOf('sub-') === 0) {
        if (name === (currentSub || order.filter(function (x) { return x.indexOf('sub-') === 0; })[0])) a.setAttribute('data-momon-sub-on', '');
        else a.removeAttribute('data-momon-sub-on');
        continue;
      }
      if (name === current) a.setAttribute('data-momon-active', '');
      else a.removeAttribute('data-momon-active');
    }
  }

  function report() {
    ticking = false;
    if (!frame) return;
    var r = frame.getBoundingClientRect();
    post({ channel: 'momon-embed', type: 'viewport', top: Math.max(0, -r.top), height: window.innerHeight });
    highlight();
  }

  function schedule() {
    if (!ticking) { ticking = true; requestAnimationFrame(report); }
  }

  // 메뉴 마우스 오버 / 현재 섹션 강조 스타일
  function addStyle() {
    if (document.getElementById('momon-menu-style')) return;
    var st = document.createElement('style');
    st.id = 'momon-menu-style';
    st.textContent =
      'a[href^="#momon-"]{transition:background .2s,color .2s,transform .2s!important;cursor:pointer}' +
      'a[href^="#momon-"]:not([href="#momon-top"]):not([data-momon-active]):hover{background:#fff1f6!important;color:#3d3346!important;transform:translateX(-2px)}' +
      'a[href="#momon-top"]:hover{color:#3d3346!important}' +
      'a[href^="#momon-"][data-momon-active]{background:#f28db5!important;color:#ffffff!important}' +
      '[data-momon-subs]{display:grid!important;gap:3px;max-height:0!important;overflow:hidden!important;opacity:0!important;margin:0 4px!important;padding:0 5px!important;background:#fff1f6!important;border-radius:12px!important;transition:max-height .35s ease,opacity .25s,padding .3s,margin .3s}' +
      '[data-momon-subs][data-open="1"]{max-height:160px!important;opacity:1!important;padding:5px!important;margin:3px 4px 6px!important}' +
      '[data-momon-subs] a{transform:none!important}' +
      '[data-momon-subs] a:hover{background:#ffffff!important;color:#d65f8f!important}' +
      '[data-momon-subs] a[data-momon-sub-on]{background:#ffffff!important;color:#d65f8f!important;box-shadow:0 2px 8px rgba(214,95,143,.18)}' +
      '.momon-dock-bottom{top:auto!important;bottom:18px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:auto!important;max-width:calc(100vw - 24px)!important;display:flex!important;align-items:center;gap:2px;padding:6px!important;border-radius:999px!important;white-space:nowrap;overflow-x:auto}' +
      '.momon-dock-bottom>div{display:none!important}' +
      '.momon-dock-bottom a{display:inline-block!important;margin:0!important;padding:8px 14px!important;border-radius:999px!important}' +
      '.momon-dock-bottom a:hover{transform:none!important}' +
      'a[href="#momon-intro"]{transition:color .2s!important}' +
      'a[href="#momon-intro"]:hover{background:transparent!important;color:#343849!important;transform:none!important}' +
      '.momon-dock-bottom a[href="#momon-intro"]{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  // PC 오른쪽 메뉴를 광고 배너 오른쪽으로 옮겨 광고를 가리지 않게 함
  var GAP = 16, menuEl = null;
  function findMenu() {
    if (menuEl && document.documentElement.contains(menuEl)) return menuEl;
    var link = document.querySelector('#custom_code a[href^="#momon-"]') || document.querySelector('a[href="#momon-top"]');
    if (!link) return null;
    var m = link.parentElement;
    while (m && m !== document.body && getComputedStyle(m).position !== 'fixed') m = m.parentElement;
    if (!m || m === document.body) return null;
    menuEl = m;
    return m;
  }

  // PC 오른쪽 메뉴 자리 정하기: 사이트 오른쪽 → (광고가 겹치면 광고 오른쪽) → 사이트 왼쪽 → 그래도 없으면 화면 아래 가운데
  function placeMenu() {
    var menu = findMenu();
    if (!menu) return;
    menu.classList.remove('momon-dock-bottom');
    menu.style.left = '';
    menu.style.transform = '';
    if (menu.offsetWidth === 0) {           // 아트머그가 메뉴 칸을 숨긴 경우: 화면에 직접 띄움
      document.body.appendChild(menu);
      if (menu.offsetWidth === 0) return;
    }
    var W = window.innerWidth, w = menu.offsetWidth, h = menu.offsetHeight;
    if (W < 900) { menu.classList.add('momon-dock-bottom'); return; }
    var bandTop = window.innerHeight / 2 - h / 2 - 10, bandBot = window.innerHeight / 2 + h / 2 + 10;
    var blocks = [];                        // 메뉴가 겹치면 안 되는 것들 (사이트, 지금 화면에 보이는 광고)
    var fr = frame ? frame.getBoundingClientRect() : null;
    if (fr && fr.width) blocks.push(fr);
    var ads = document.querySelectorAll('[class*="ad_banner"]'), adRight = null;
    for (var i = 0; i < ads.length; i++) {
      var r = ads[i].getBoundingClientRect();
      if (r.width > 40 && r.height > 40 && r.left > W / 2 && r.bottom > bandTop && r.top < bandBot) { blocks.push(r); if (!adRight || r.right > adRight) adRight = r.right; }
    }
    function ok(l) {
      if (l < 8 || l + w > W - 8) return false;
      for (var k = 0; k < blocks.length; k++) if (l < blocks[k].right + 8 && l + w > blocks[k].left - 8) return false;
      return true;
    }
    var cands = [];
    if (fr && fr.width) { cands.push(fr.right + GAP); if (adRight) cands.push(adRight + GAP); cands.push(fr.left - GAP - w); }
    else { if (adRight) cands.push(adRight + GAP); cands.push(menu.getBoundingClientRect().left); }
    for (var c = 0; c < cands.length; c++) if (ok(cands[c])) { menu.style.left = Math.round(cands[c]) + 'px'; menu.style.transform = 'translateY(-50%)'; return; }
    menu.classList.add('momon-dock-bottom');
  }
  var placeQueued = false;
  function queuePlace() { if (placeQueued) return; placeQueued = true; requestAnimationFrame(function () { placeQueued = false; placeMenu(); }); }

  function init() {
    addStyle();
    placeMenu();
    window.addEventListener('resize', queuePlace);
    window.addEventListener('scroll', queuePlace, { passive: true });
    window.addEventListener('load', function () { placeMenu(); setTimeout(placeMenu, 1000); });
    frame = findFrame();
    if (!frame) return;
    try { childOrigin = new URL(frame.src, location.href).origin; } catch (e) { childOrigin = '*'; }

    window.addEventListener('message', function (e) {
      if (!frame || e.source !== frame.contentWindow) return;
      if (childOrigin !== '*' && e.origin !== childOrigin) return;
      var d = e.data;
      if (!d || d.channel !== 'momon-embed') return;
      if (d.type === 'size') {
        var h = Math.ceil(Number(d.height));
        if (h > 0 && h < 100000) contentHeight = h;
        if (d.sections && typeof d.sections === 'object') sections = d.sections;
        applyHeight();
      }
      if (d.type === 'goto' && typeof d.section === 'string') goTo(d.section);
    });

    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#momon-"]') : null;
      if (!a) return;
      e.preventDefault();
      goTo(a.getAttribute('href').slice(7));
    });

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    frame.addEventListener('load', function () { post({ channel: 'momon-embed', type: 'hello' }); schedule(); });
    post({ channel: 'momon-embed', type: 'hello' });
  }

  window.addEventListener('load', function () {
    // 아트머그의 높이 검사가 먼저 끝나도록 한 박자 늦게 적용
    setTimeout(function () { pageLoaded = true; applyHeight(); }, 50);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
