/* 胡贤燊 · 申请材料页 —— 交互 */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 4); };

  /* ---------------- 开场 ---------------- */
  var loader = $('#loader'), loaderNum = $('#loaderNum');
  function ready() {
    if (document.body.classList.contains('is-ready')) return;
    document.body.classList.add('is-ready');
  }
  if (reduce || !loader) {
    if (loader) loader.classList.add('is-hidden');
    ready();
  } else {
    var t0 = performance.now(), DUR = 900;
    (function tick(now) {
      var p = clamp((now - t0) / DUR, 0, 1);
      var stepped = Math.min(100, Math.round(easeOut(p) * 100 / 5) * 5);
      loaderNum.textContent = stepped;
      if (p < 1) { requestAnimationFrame(tick); return; }
      loaderNum.textContent = '100';
      setTimeout(function () { loader.classList.add('is-done'); ready(); }, 180);
      setTimeout(function () { loader.classList.add('is-hidden'); }, 1400);
    })(t0);
    setTimeout(ready, 2200); /* 保险：无论如何 2.2s 后放行 */
  }

  /* ---------------- 页脚高度 ---------------- */
  var footer = $('#footer');
  function syncFooter() {
    if (!footer) return;
    document.documentElement.style.setProperty('--footer-h', footer.offsetHeight + 'px');
  }
  syncFooter();
  window.addEventListener('resize', syncFooter);

  /* ---------------- 导航：下滑隐藏 / 上滑回来 / 进度线 ---------------- */
  var nav = $('#nav'), navProgress = $('#navProgress');
  var darkSecs = $$('.dark');
  var lastY = window.scrollY, ticking = false;
  function navTheme() {
    var probe = 28, on = false;
    for (var i = 0; i < darkSecs.length; i++) {
      var r = darkSecs[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom >= probe) { on = true; break; }
    }
    nav.classList.toggle('on-dark', on);
  }
  function onScrollNav() {
    var y = window.scrollY;
    nav.classList.toggle('is-solid', y > 12);
    if (performance.now() < navHold) { nav.classList.remove('is-up'); }
    else if (y > 120 && y > lastY + 4) nav.classList.add('is-up');
    else if (y < lastY - 4 || y <= 120) nav.classList.remove('is-up');
    lastY = y;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    navProgress.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
    navTheme();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScrollNav); }
  }, { passive: true });
  onScrollNav();

  /* 平滑跳转 */
  var navHold = 0;
  $$('[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id.charAt(0) !== '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      navHold = performance.now() + 1400; /* 跳转过程中别把导航收起来 */
      nav.classList.remove('is-up');
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', id);
    });
  });

  /* ---------------- 入场 ---------------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- 数字滚动 ---------------- */
  function fmt(v, dec, sep) {
    var s = v.toFixed(dec);
    if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s;
  }
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseFloat(el.dataset.to);
    var dec = parseInt(el.dataset.dec || '0', 10);
    var sep = el.dataset.sep === '1';
    if (reduce || el.dataset.noroll === '1') { el.textContent = fmt(to, dec, sep); return; }
    var t0 = performance.now(), DUR = 1300;
    (function tick(now) {
      var p = clamp((now - t0) / DUR, 0, 1);
      el.textContent = fmt(to * easeOut(p), dec, sep);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(to, dec, sep);
    })(t0);
  }
  var counts = $$('.count');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counts.forEach(function (el) { cio.observe(el); });
  } else { counts.forEach(countUp); }

  /* ---------------- 时间线：滚动点亮 ---------------- */
  var tl = $('#tl'), tlFill = $('#tlFill');
  function onScrollTl() {
    if (!tl || !tlFill) return;
    var r = tl.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = clamp((vh * 0.66 - r.top) / r.height, 0, 1);
    tlFill.style.transform = 'scaleY(' + p + ')';
  }

  /* ---------------- 句子随滚动填色 ---------------- */
  var finding = $('#finding');
  var chars = [];
  if (finding) {
    var fp = $('p', finding);
    var text = fp.textContent;
    fp.textContent = '';
    Array.prototype.forEach.call(text, function (ch) {
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch;
      fp.appendChild(s);
      chars.push(s);
    });
  }
  function onScrollFinding() {
    if (!finding || !chars.length) return;
    var r = finding.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = clamp((vh * 0.8 - r.top) / (r.height + vh * 0.22), 0, 1);
    var n = Math.round(p * chars.length);
    for (var i = 0; i < chars.length; i++) chars[i].classList.toggle('on', i < n);
  }

  /* ---------------- 目录 + 阅读进度 ---------------- */
  var tocList = $('#tocList'), tocRing = $('#tocRing'), tocPct = $('#tocPct');
  var sopArticle = $('#sopArticle');
  var tocItems = [];
  if (tocList && sopArticle) {
    var secs = $$('.sop-sec', sopArticle);
    var marker = document.createElement('span');
    marker.className = 'toc-marker';
    tocList.appendChild(marker);
    secs.forEach(function (sec, i) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + sec.id;
      a.textContent = sec.dataset.toc || ('第 ' + (i + 1) + ' 段');
      a.addEventListener('click', function (e) {
        e.preventDefault();
        sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + sec.id);
      });
      li.appendChild(a);
      tocList.appendChild(li);
      tocItems.push({ li: li, sec: sec });
    });
  }
  function onScrollToc() {
    if (!tocItems.length) return;
    var vh = window.innerHeight;
    var cur = 0;
    tocItems.forEach(function (it, i) {
      var r = it.sec.getBoundingClientRect();
      if (r.top < vh * 0.42) cur = i;
    });
    tocItems.forEach(function (it, i) { it.li.classList.toggle('is-current', i === cur); });
    var active = tocItems[cur];
    if (active) {
      var li = active.li;
      var markerEl = tocList.querySelector('.toc-marker');
      if (markerEl) {
        markerEl.style.height = li.offsetHeight + 'px';
        markerEl.style.transform = 'translateY(' + li.offsetTop + 'px)';
      }
    }
    var ar = sopArticle.getBoundingClientRect();
    var p = clamp((vh * 0.55 - ar.top) / ar.height, 0, 1);
    if (tocRing) tocRing.style.strokeDashoffset = String(113.1 * (1 - p));
    if (tocPct) tocPct.textContent = Math.round(p * 100) + '%';
  }

  /* 统一滚动回调 */
  function onScrollAll() { onScrollTl(); onScrollFinding(); onScrollToc(); }
  window.addEventListener('scroll', onScrollAll, { passive: true });
  window.addEventListener('resize', onScrollAll);
  onScrollAll();

  /* ---------------- 导航当前区块 ---------------- */
  var navLinks = $$('.nav-links a');
  var secIds = navLinks.map(function (a) { return a.getAttribute('href'); }).filter(function (h) { return h && h.charAt(0) === '#'; });
  var secEls = secIds.map(function (h) { return document.querySelector(h); });
  function onScrollSpy() {
    var y = window.scrollY + window.innerHeight * 0.35;
    var idx = -1;
    secEls.forEach(function (el, i) { if (el && el.offsetTop <= y) idx = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle('is-active', i === idx); });
  }
  window.addEventListener('scroll', onScrollSpy, { passive: true });
  onScrollSpy();

  /* ---------------- 四组对照：变形柱状图 ---------------- */
  var AB = {
    map: { unit: '单位：%', max: 100, vals: [93.5, 92.2, 93.4, 95.5] },
    prec: { unit: '单位：%', max: 100, vals: [97.3, 85.4, 87.6, 98.2] },
    flops: { unit: '单位：GFLOPs', max: 10, vals: [8.9, 7.2, 8.5, 8.6] }
  };
  var abChart = $('#abChart'), abUnit = $('#abUnit'), segPill = $('#segPill');
  var abCols = abChart ? $$('.ab-col', abChart) : [];
  var currentVals = abCols.map(function (c) { return parseFloat($('.roll', c).textContent); });
  var currentMetric = 'map';

  function rollNumber(el, from, to, dec) {
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    var t0 = performance.now(), DUR = 750;
    (function tick(now) {
      var p = clamp((now - t0) / DUR, 0, 1);
      el.textContent = (from + (to - from) * easeOut(p)).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = to.toFixed(dec);
    })(t0);
  }
  function paintBars(metric, animate) {
    var d = AB[metric];
    if (!d) return;
    var min = Math.min.apply(null, d.vals);
    abCols.forEach(function (col, i) {
      var bar = $('.ab-bar', col), roll = $('.roll', col);
      var v = d.vals[i];
      bar.style.height = (v / d.max * 100) + '%';
      col.classList.toggle('is-low', v === min);
      if (animate) rollNumber(roll, currentVals[i], v, 1); else roll.textContent = v.toFixed(1);
      currentVals[i] = v;
    });
    if (abUnit) abUnit.textContent = d.unit;
  }
  function movePill(btn) {
    if (!segPill || !btn) return;
    segPill.style.width = btn.offsetWidth + 'px';
    segPill.style.transform = 'translateX(' + (btn.offsetLeft - 4) + 'px)';
  }
  var segBtns = $$('.seg button');
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var m = btn.dataset.metric;
      if (m === currentMetric) return;
      currentMetric = m;
      segBtns.forEach(function (b) { b.setAttribute('aria-selected', String(b === btn)); });
      movePill(btn);
      paintBars(m, true);
    });
  });
  function initChart() {
    if (!abChart) return;
    paintBars(currentMetric, false);
    movePill($('.seg button[aria-selected="true"]'));
  }
  if ('IntersectionObserver' in window) {
    var abio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          abCols.forEach(function (col, i) {
            setTimeout(function () {
              var bar = $('.ab-bar', col);
              var v = AB[currentMetric].vals[i];
              bar.style.height = (v / AB[currentMetric].max * 100) + '%';
            }, 90 * i);
          });
          abio.unobserve(en.target);
        }
      });
    }, { threshold: 0.3 });
    abio.observe(abChart);
  } else {
    initChart();
  }
  window.addEventListener('load', initChart);
  window.addEventListener('resize', function () { movePill($('.seg button[aria-selected="true"]')); });

  /* ---------------- 复制 ---------------- */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var v = btn.dataset.copy;
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '已复制';
        btn.classList.add('done');
        setTimeout(function () { btn.textContent = old; btn.classList.remove('done'); }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });

  /* ---------------- 光标气泡（文档卡） ---------------- */
  var bubble = $('#cursorBubble');
  var bubbleOn = false;
  if (bubble && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.addEventListener('mousemove', function (e) {
      if (!bubbleOn) return;
      bubble.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) scale(1)';
    }, { passive: true });
    $$('.doc-card').forEach(function (card) {
      card.addEventListener('mouseenter', function () {
        bubbleOn = true;
        bubble.classList.add('on');
      });
      card.addEventListener('mouseleave', function () {
        bubbleOn = false;
        bubble.classList.remove('on');
      });
    });
  }

  /* ---------------- 首屏光晕跟随 ---------------- */
  var heroGlow = $('#heroGlow');
  if (heroGlow && !reduce) {
    var hero = $('.hero');
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var dx = (e.clientX - r.width / 2) / r.width * 60;
      var dy = (e.clientY - r.height / 2) / r.height * 40;
      heroGlow.style.transform = 'translate(calc(-50% + ' + dx + 'px),' + dy + 'px)';
    }, { passive: true });
  }

  /* ================= 文档预览器 ================= */
  var viewer = $('#viewer'), vScroll = $('#vScroll'), vWrap = $('#vPagesWrap');
  var vTitle = $('#vTitle'), vMeta = $('#vMeta'), vDownload = $('#vDownload'), vOpenNew = $('#vOpenNew');
  var vPageNow = $('#vPageNow'), vPageAll = $('#vPageAll'), vZoomVal = $('#vZoomVal');
  var vPrev = $('#vPrev'), vNext = $('#vNext'), vZoomIn = $('#vZoomIn'), vZoomOut = $('#vZoomOut'), vClose = $('#vClose');
  var openKey = null, zoom = 1, lastThumb = null, isAnimating = false;

  function buildPages(doc) {
    vWrap.innerHTML = '';
    doc.pages.forEach(function (src, i) {
      var img = document.createElement('img');
      img.src = 'assets/pages/' + src;
      img.alt = doc.title + ' 第 ' + (i + 1) + ' 页';
      img.loading = i === 0 ? 'eager' : 'lazy';
      img.addEventListener('dblclick', function () { setZoom(zoom > 1.01 ? 1 : 1.75); });
      vWrap.appendChild(img);
    });
  }

  function setZoom(z) {
    zoom = clamp(Math.round(z * 100) / 100, 0.6, 2.5);
    vWrap.style.setProperty('--z', zoom);
    vWrap.classList.toggle('is-zoomed', zoom > 1.01);
    if (vZoomVal) vZoomVal.textContent = Math.round(zoom * 100) + '%';
  }

  function currentPage() {
    var imgs = $$('img', vWrap);
    if (!imgs.length) return 0;
    var top = vScroll.getBoundingClientRect().top;
    var best = 0, bestD = Infinity;
    imgs.forEach(function (im, i) {
      var r = im.getBoundingClientRect();
      var d = Math.abs(r.top - top - 26);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }
  function gotoPage(i) {
    var imgs = $$('img', vWrap);
    if (!imgs.length) return;
    i = clamp(i, 0, imgs.length - 1);
    var target = imgs[i];
    var top = vScroll.scrollTop + target.getBoundingClientRect().top - vScroll.getBoundingClientRect().top - 26;
    vScroll.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }
  function syncPageLabel() {
    if (!vPageNow) return;
    vPageNow.textContent = String(currentPage() + 1);
  }
  if (vScroll) vScroll.addEventListener('scroll', syncPageLabel, { passive: true });

  function openViewer(key, thumbEl) {
    var doc = window.DOCS && window.DOCS[key];
    if (!doc || !viewer) return;
    openKey = key;
    lastThumb = thumbEl || null;
    vTitle.textContent = doc.title;
    vMeta.textContent = doc.meta;
    vDownload.href = 'assets/docs/' + doc.file;
    vDownload.setAttribute('download', doc.file);
    vOpenNew.href = 'assets/docs/' + doc.file;
    vPageAll.textContent = String(doc.pages.length);
    vPageNow.textContent = '1';
    buildPages(doc);
    setZoom(1);
    viewer.hidden = false;
    vScroll.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    void viewer.offsetWidth;
    viewer.classList.add('is-open');

    /* 从缩略图位置展开 */
    var first = $('img', vWrap);
    var others = $$('img', vWrap).slice(1);
    others.forEach(function (im) { im.style.opacity = '0'; im.style.transition = 'opacity .5s ease'; });
    if (first && lastThumb && !reduce) {
      var t = lastThumb.getBoundingClientRect();
      var r = first.getBoundingClientRect();
      var sx = t.width / r.width, sy = t.height / r.height;
      var dx = t.left - r.left, dy = t.top - r.top;
      first.style.transformOrigin = '0 0';
      first.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
      first.style.transition = 'none';
      first.style.borderRadius = '14px';
      void first.offsetWidth;
      first.style.transition = 'transform .62s cubic-bezier(.16,1,.3,1), border-radius .62s ease';
      first.style.transform = 'none';
      first.style.borderRadius = '6px';
      isAnimating = true;
      setTimeout(function () {
        isAnimating = false;
        others.forEach(function (im) { im.style.opacity = ''; im.style.transition = ''; });
      }, 620);
    } else {
      others.forEach(function (im) { im.style.opacity = ''; });
    }
    setTimeout(function () { if (vClose) vClose.focus({ preventScroll: true }); }, 80);
  }

  function closeViewer() {
    if (!viewer || viewer.hidden) return;
    var first = $('img', vWrap);
    var canFlip = first && lastThumb && !reduce && vScroll.scrollTop < 40 && !isAnimating;
    function finish() {
      viewer.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(function () {
        viewer.hidden = true;
        vWrap.innerHTML = '';
        if (lastThumb && lastThumb.focus) lastThumb.focus({ preventScroll: true });
      }, 340);
    }
    if (canFlip) {
      var t = lastThumb.getBoundingClientRect();
      var r = first.getBoundingClientRect();
      first.style.transformOrigin = '0 0';
      first.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1), border-radius .5s ease';
      first.style.transform = 'translate(' + (t.left - r.left) + 'px,' + (t.top - r.top) + 'px) scale(' + (t.width / r.width) + ',' + (t.height / r.height) + ')';
      first.style.borderRadius = '14px';
      $$('img', vWrap).slice(1).forEach(function (im) { im.style.opacity = '0'; });
      setTimeout(finish, 480);
    } else {
      finish();
    }
    openKey = null;
  }

  $$('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var thumb = $('.doc-thumb img', btn) || $('.doc-thumb', btn) || btn;
      openViewer(btn.dataset.open, thumb);
    });
  });
  if (vClose) vClose.addEventListener('click', closeViewer);
  var vBack = $('#vBack');
  if (vBack) vBack.addEventListener('click', function () { closeViewer(); setTimeout(function(){ var m=document.querySelector('#materials'); if(m) m.scrollIntoView({behavior:'smooth'}); }, 60); });
  if (vPrev) vPrev.addEventListener('click', function () { gotoPage(currentPage() - 1); });
  if (vNext) vNext.addEventListener('click', function () { gotoPage(currentPage() + 1); });
  if (vZoomIn) vZoomIn.addEventListener('click', function () { setZoom(zoom + 0.25); });
  if (vZoomOut) vZoomOut.addEventListener('click', function () { setZoom(zoom - 0.25); });
  if (viewer) {
    viewer.addEventListener('click', function (e) {
      if (e.target === vScroll || e.target === vWrap) closeViewer();
    });
  }

  /* ================= 命令面板 ================= */
  var cmd = $('#cmd'), cmdInput = $('#cmdInput'), cmdList = $('#cmdList');
  var cmdItems = [], cmdActive = 0, cmdOpen = false;

  function jumpTo(sel) {
    var el = document.querySelector(sel);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function openDoc(key) { openViewer(key, null); }

  var IS_EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  function T(cn, en) { return IS_EN ? en : cn; }
  function dl(file) { return function () { var a = document.createElement('a'); a.href = 'assets/docs/' + file; a.download = file; document.body.appendChild(a); a.click(); a.remove(); }; }
  function jump(sel) { return function () { jumpTo(sel); }; }
  function doc(key) { return function () { openDoc(key); }; }

  var CMDS = [
    { ico: 'CV', main: T('简历 CV（英文）', 'CV (English)'), sub: T('2 页', '2 pages'), run: doc('cv-en') },
    { ico: 'SOP', main: T('个人陈述 SOP', 'Statement of Purpose (Chinese)'), sub: T('2 页', '2 pages'), run: doc('sop-cn') },
    { ico: 'PDF', main: T('已发表论文', 'Published paper'), sub: T('7 页', '7 pages'), run: doc('paper') },
    { ico: 'PDF', main: T('成绩单（英文）', 'Transcript (English)'), sub: T('2 页', '2 pages'), run: doc('transcript-en') },
    { ico: 'PDF', main: T('成绩排名证明', 'Ranking Certificate'), sub: T('1 页', '1 page'), run: doc('ranking') },
    { ico: 'PDF', main: T('在读证明（英文）', 'Schooling Certificate'), sub: T('1 页', '1 page'), run: doc('enroll-en') },
    { ico: 'PDF', main: T('CET-6 成绩证明', 'CET-6 Score Report'), sub: '427', run: doc('cet6') },
    { ico: T('奖', 'A'), main: T('蓝桥杯 · Python 省三', 'Lanqiao Cup · Python, 3rd Prize'), sub: '2024.04', run: doc('lanqiao-py') },
    { ico: T('奖', 'A'), main: T('蓝桥杯 · C/C++ 省二', 'Lanqiao Cup · C/C++, 2nd Prize'), sub: T('省级', 'Provincial'), run: doc('lanqiao-cpp') },
    { ico: T('奖', 'A'), main: T('蓝桥杯 · Java 省二', 'Lanqiao Cup · Java, 2nd Prize'), sub: T('省级', 'Provincial'), run: doc('lanqiao-java') },
    { ico: T('奖', 'A'), main: T('中国机器人及人工智能大赛', 'China Robot and AI Competition'), sub: T('国赛三等奖', 'National 3rd Prize'), run: doc('craic') },
    { ico: '↓', main: T('下载 CV PDF', 'Download CV PDF'), sub: 'cv-en.pdf', run: dl('cv-en.pdf') },
    { ico: 'GH', main: 'GitHub · phenomenoy', sub: T('外链', 'External'), run: function () { window.open('https://github.com/phenomenoy', '_blank', 'noopener'); } },
    { ico: '#', main: T('跳到：我是谁', 'Go to: About'), sub: T('区块', 'Section'), run: jump('#about') },
    { ico: '#', main: T('跳到：这几年', 'Go to: Timeline'), sub: T('区块', 'Section'), run: jump('#path') },
    { ico: '#', main: T('跳到：做过的事', 'Go to: Work'), sub: T('区块', 'Section'), run: jump('#work') },
    { ico: '#', main: T('跳到：材料', 'Go to: Materials'), sub: T('区块', 'Section'), run: jump('#materials') },
    { ico: '#', main: T('跳到：个人陈述全文', 'Go to: Statement of Purpose'), sub: T('区块', 'Section'), run: jump('#sop') },
    { ico: '#', main: T('跳到：工作之外', 'Go to: Outside work'), sub: T('区块', 'Section'), run: jump('#life') },
    { ico: '#', main: T('跳到：联系', 'Go to: Contact'), sub: T('区块', 'Section'), run: jump('#contact') },
    { ico: '@', main: T('写邮件给胡贤燊', 'Email Xianshen Hu'), sub: 'hxs0096@gmail.com', run: function () { location.href = 'mailto:hxs0096@gmail.com'; } }
  ];

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function highlight(text, q) {
    if (!q) return esc(text);
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }
  function renderCmd() {
    var q = (cmdInput.value || '').trim();
    cmdItems = CMDS.filter(function (c) {
      if (!q) return true;
      return (c.main + ' ' + c.sub + ' ' + c.ico).toLowerCase().indexOf(q.toLowerCase()) > -1;
    });
    cmdActive = 0;
    if (!cmdItems.length) {
      cmdList.innerHTML = '<li class="cmd-empty">' + T('没有匹配的材料', 'No matching items') + '</li>';
      return;
    }
    cmdList.innerHTML = cmdItems.map(function (c, i) {
      return '<li class="cmd-item' + (i === 0 ? ' is-active' : '') + '" data-i="' + i + '" role="option">' +
        '<span class="ci-ico">' + esc(c.ico) + '</span>' +
        '<span class="ci-main">' + highlight(c.main, q) + '</span>' +
        '<span class="ci-sub">' + esc(c.sub) + '</span></li>';
    }).join('');
  }
  function setCmdActive(i) {
    var els = $$('.cmd-item', cmdList);
    if (!els.length) return;
    cmdActive = clamp(i, 0, els.length - 1);
    els.forEach(function (el, k) { el.classList.toggle('is-active', k === cmdActive); });
    els[cmdActive].scrollIntoView({ block: 'nearest' });
  }
  function openCmd() {
    if (!cmd) return;
    cmd.hidden = false;
    cmdOpen = true;
    cmdInput.value = '';
    renderCmd();
    void cmd.offsetWidth;
    cmd.classList.add('is-open');
    setTimeout(function () { cmdInput.focus(); }, 40);
  }
  function closeCmd() {
    if (!cmd || !cmdOpen) return;
    cmdOpen = false;
    cmd.classList.remove('is-open');
    setTimeout(function () { cmd.hidden = true; }, 260);
  }
  function runCmd(i) {
    var c = cmdItems[i];
    if (!c) return;
    closeCmd();
    setTimeout(function () { c.run(); }, 120);
  }
  if (cmdInput) {
    cmdInput.addEventListener('input', renderCmd);
    cmdInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setCmdActive(cmdActive + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdActive(cmdActive - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdActive); }
    });
  }
  if (cmdList) {
    cmdList.addEventListener('click', function (e) {
      var li = e.target.closest('.cmd-item');
      if (li) runCmd(parseInt(li.dataset.i, 10));
    });
  }
  $$('[data-cmd]').forEach(function (b) { b.addEventListener('click', openCmd); });
  $$('[data-cmd-close]').forEach(function (b) { b.addEventListener('click', closeCmd); });

  /* 全局键盘 */
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdOpen) closeCmd(); else openCmd();
      return;
    }
    if (e.key === 'Escape') {
      if (cmdOpen) { closeCmd(); return; }
      if (viewer && !viewer.hidden) { closeViewer(); return; }
    }
    if (viewer && !viewer.hidden && !cmdOpen) {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); gotoPage(currentPage() + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); gotoPage(currentPage() - 1); }
      else if (e.key === '+' || e.key === '=') { setZoom(zoom + 0.25); }
      else if (e.key === '-') { setZoom(zoom - 0.25); }
    }
  });

  /* 暴露给调试/验证 */
  window.__openViewer = openViewer;
  window.__closeViewer = closeViewer;
})();
