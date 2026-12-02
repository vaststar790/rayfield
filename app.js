/* ============================================================
   RAYFIELD INTERNATIONAL — 交互脚本（多页面版）
   零依赖 / 零构建 / 双击任意 HTML 即可运行
   架构：全局守卫 + data-page 页面模块分发
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var slice = Array.prototype.slice;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 安全绑定助手：元素缺失时一律 no-op，绝不误绑全文档 ---------- */
  function $all(sel, ctx) {
    if (!ctx) { return []; }
    return slice.call(ctx.querySelectorAll(sel));
  }
  function on(sel, evt, fn, ctx) {
    var el = $(sel, ctx);
    if (!el) { return null; }
    el.addEventListener(evt, fn);
    return el;
  }
  function onAll(sel, evt, fn, ctx) {
    var list = ctx ? $all(sel, ctx) : $$(sel);
    list.forEach(function (el) { el.addEventListener(evt, fn); });
    return list;
  }

  function scrollToEl(el) {
    if (!el) { return; }
    el.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  var lightbox = $('#lightbox');
  var drawer = $('#navDrawer');

  /* 浮层用 .is-open class 驱动过渡；hidden 属性由 CSS 覆盖为不隐藏，
     仅保留可访问性语义，避免 display:none 掐断 transition 的起始帧。 */
  function isOpen(el) { return !!(el && el.classList.contains('is-open')); }
  function setOpen(el, open) {
    if (!el) { return; }
    el.classList.toggle('is-open', open);
    el.hidden = !open;
    el.setAttribute('aria-hidden', String(!open));
  }
  function syncOverlayLock() {
    document.body.classList.toggle('lightbox-open', isOpen(lightbox) || isOpen(drawer));
  }

  /* ---------- 预约：跳转独立页（不再使用弹窗） ---------- */
  function goReserve(modelKey) {
    var q = modelKey ? ('?model=' + encodeURIComponent(modelKey)) : '';
    window.location.href = 'reserve.html' + q;
  }

  /* ============================================================
     全局模块
     ============================================================ */

  /* ---------- header 滚动加深 ---------- */
  function initHeader() {
    var header = $('.site-header');
    if (!header) { return; }
    var onScroll = function () { header.classList.toggle('is-scrolled', window.pageYOffset > 24); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 导航抽屉 ---------- */
  function initDrawer() {
    var menuBtn = $('#menuToggle');
    if (!menuBtn || !drawer) { return; }
    var lastTrigger = null;

    function setDrawer(open) {
      setOpen(drawer, open);
      menuBtn.classList.toggle('is-active', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
      syncOverlayLock();
      if (open) {
        var first = $('a', $('.nav-drawer-panel', drawer));
        if (first) { first.focus(); }
      }
    }

    menuBtn.addEventListener('click', function () {
      lastTrigger = menuBtn;
      setDrawer(!isOpen(drawer));
    });
    onAll('[data-drawer-close]', 'click', function () { setDrawer(false); }, drawer);
    onAll('.drawer-links a', 'click', function () { setDrawer(false); }, drawer);

    /* 焦点陷阱：Tab 限制在抽屉内 */
    drawer.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') { return; }
      var items = $all('a[href], button', drawer).filter(function (el) {
        return el.offsetParent !== null && !el.disabled;
      });
      if (!items.length) { return; }
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    /* Esc 由全局键盘处理，这里暴露关闭方法 */
    drawer._close = function () {
      setDrawer(false);
      if (lastTrigger && lastTrigger.offsetParent !== null) { lastTrigger.focus(); }
    };

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && isOpen(drawer)) { setDrawer(false); }
    });
  }

  /* ---------- 预约跳转按钮（所有页面） ---------- */
  function initReserveLinks() {
    onAll('[data-reserve]', 'click', function (e) {
      e.preventDefault();
      var el = e.currentTarget;
      var model = el.getAttribute('data-model') || '';
      if (!model && el.href) {
        var m = String(el.href).match(/[?&]model=([^&]+)/);
        if (m) { model = m[1]; }
      }
      goReserve(model);
    });
  }

  /* ---------- 入场动画 ---------- */
  function initReveal() {
    var revealEls = $$('.reveal');
    revealEls.forEach(function (el) {
      var peers = $all(':scope > .reveal', el.parentElement);
      var idx = peers.indexOf(el);
      if (idx > 0) { el.style.transitionDelay = Math.min(idx, 5) * 60 + 'ms'; }
    });

    function showReveal(el) { el.classList.add('is-visible'); }
    function inViewport(el) {
      var r = el.getBoundingClientRect();
      return r.top < window.innerHeight + 140 && r.bottom > 0;
    }
    if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { showReveal(en.target); io.unobserve(en.target); }
        });
      }, { threshold: 0, rootMargin: '0px 0px 140px 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
      revealEls.forEach(function (el) { if (inViewport(el)) { showReveal(el); } });
      window.setTimeout(function () {
        revealEls.forEach(function (el) {
          if (!el.classList.contains('is-visible') && inViewport(el)) { showReveal(el); }
        });
      }, 800);
    } else {
      revealEls.forEach(showReveal);
    }
  }

  /* ============================================================
     页面级模块
     ============================================================ */

  /* ---------- 车型页：Tabs + 参数双向跳转 + URL 预选 ---------- */
  function initModels() {
    var tabs = $$('[role="tab"]');
    if (!tabs.length) { return; }

    function activateTab(tab, moveFocus) {
      if (!tab) { return; }
      tabs.forEach(function (t) {
        var active = t === tab;
        t.setAttribute('aria-selected', String(active));
        t.tabIndex = active ? 0 : -1;
        t.classList.toggle('is-active', active);
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) { return; }
        panel.hidden = !active;
        panel.classList.toggle('is-active', active);
        if (active) {
          panel.classList.add('is-visible');
          $all('.reveal', panel).forEach(function (el) { el.classList.add('is-visible'); });
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
          $all('img[loading="lazy"]', panel).forEach(function (img) {
            if (img.complete) { return; }
            var preload = new Image();
            preload.src = img.getAttribute('src');
          });
        }
      });
      if (moveFocus) { tab.focus(); }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { activateTab(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var target = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { target = (i + 1) % tabs.length; }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { target = (i - 1 + tabs.length) % tabs.length; }
        else if (e.key === 'Home') { target = 0; }
        else if (e.key === 'End') { target = tabs.length - 1; }
        if (target !== null) { e.preventDefault(); activateTab(tabs[target], true); }
      });
    });

    $all('.model-panel').forEach(function (panel) {
      panel.addEventListener('animationend', function (e) {
        if (e.animationName === 'panel-in') { panel.classList.remove('is-entering'); }
      });
    });

    /* 参数列高亮 */
    var focusTimer = null;
    function focusSpecColumn(key) {
      $$('.spec-table [data-col]').forEach(function (el) { el.classList.remove('is-focus-col'); });
      if (!key) { return; }
      $$('.spec-table [data-col="' + key + '"]').forEach(function (el) { el.classList.add('is-focus-col'); });
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(function () {
        $$('.spec-table [data-col]').forEach(function (el) { el.classList.remove('is-focus-col'); });
      }, 3600);
    }
    onAll('[data-spec-jump]', 'click', function (e) {
      focusSpecColumn(e.currentTarget.getAttribute('data-spec-jump'));
    });
    /* 同页表头跳回车型 tab */
    onAll('.spec-table [data-goto-tab]', 'click', function (e) {
      e.preventDefault();
      activateTab(document.getElementById(e.currentTarget.getAttribute('data-goto-tab')), false);
      scrollToEl($('#models'));
    });

    /* URL ?model= 激活对应 tab */
    var m = window.location.search.match(/[?&]model=([^&]+)/);
    if (m) {
      var key = '';
      try { key = decodeURIComponent(m[1]); } catch (e) { /* ignore */ }
      if (/^(excalibur|aerondight|caliburn)$/.test(key)) {
        activateTab(document.getElementById('tab-' + key), false);
      }
    }
  }

  /* ---------- 车型页：影像查阅 lightbox ---------- */
  function initLightbox() {
    if (!lightbox) { return; }
    var lbImg = $('#lightboxImg');
    var lbCaption = $('#lightboxCaption');
    var lbNav = $('#lightboxNav');
    var lbCount = $('#lightboxCount');
    var lbClose = $('.lightbox-close', lightbox);
    if (!lbImg || !lbCaption || !lbClose) { return; }

    var gallery = [], current = 0, lastTrigger = null, lbToken = 0;

    function render() {
      var item = gallery[current];
      if (!item) { return; }
      var token = ++lbToken;
      lbImg.classList.add('is-swapping');
      lbImg.alt = item.alt;
      lbCaption.textContent = item.caption;
      var multi = gallery.length > 1;
      if (lbNav) { lbNav.hidden = !multi; }
      if (multi && lbCount) { lbCount.textContent = (current + 1) + ' / ' + gallery.length; }
      var done = function () { if (token === lbToken) { lbImg.classList.remove('is-swapping'); } };
      window.setTimeout(done, 260);
      lbImg.src = item.src;
      if (lbImg.complete && lbImg.naturalWidth) { window.requestAnimationFrame(done); }
      else if (typeof lbImg.decode === 'function') { lbImg.decode().then(done)['catch'](done); }
      else { lbImg.onload = done; lbImg.onerror = done; }
    }

    function open(btn) {
      if (isOpen(drawer)) { return; }
      var srcs = (btn.getAttribute('data-images') || '').split('|').filter(Boolean);
      var caps = (btn.getAttribute('data-captions') || '').split('|');
      var img = $('img', btn);
      if (!srcs.length && img) { srcs = [img.getAttribute('src')]; }
      if (!srcs.length) { return; }
      gallery = srcs.map(function (s, i) {
        return { src: s, alt: img ? img.alt : '', caption: caps[i] || caps[0] || '' };
      });
      current = 0;
      lastTrigger = btn;
      render();
      setOpen(lightbox, true);
      syncOverlayLock();
      lbClose.focus();
    }

    function close() {
      if (!isOpen(lightbox)) { return; }
      setOpen(lightbox, false);
      syncOverlayLock();
      lbToken++;
      lbImg.classList.remove('is-swapping');
      lbImg.removeAttribute('src');
      gallery = [];
      if (lastTrigger && lastTrigger.offsetParent !== null) { lastTrigger.focus(); }
    }

    function step(delta) {
      if (gallery.length < 2) { return; }
      current = (current + delta + gallery.length) % gallery.length;
      render();
    }

    onAll('.model-zoom', 'click', function (e) { open(e.currentTarget); });
    onAll('[data-lightbox-close]', 'click', close, lightbox);
    on('#lightboxPrev', 'click', function () { step(-1); });
    on('#lightboxNext', 'click', function () { step(1); });

    lightbox.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') { return; }
      var items = $all('button', lightbox).filter(function (b) { return b.offsetParent !== null; });
      if (!items.length) { return; }
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    lightbox._close = close;
    lightbox._step = step;
    lightbox._isOpen = function () { return isOpen(lightbox); };
  }

  /* ---------- 品牌页：FAQ 折叠 ---------- */
  function initFaq() {
    onAll('.faq-q', 'click', function (e) {
      var btn = e.currentTarget;
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      var answer = document.getElementById(btn.getAttribute('aria-controls'));
      if (!answer) { return; }
      if (reduceMotion) {
        answer.hidden = open;
        answer.classList.toggle('is-open', !open);
        answer.style.maxHeight = open ? '0px' : 'none';
        return;
      }
      window.clearTimeout(answer._faqTimer);
      if (!open) {
        answer.hidden = false;
        answer.classList.add('is-open');
        var target = answer.scrollHeight;
        answer.style.maxHeight = '0px';
        void answer.offsetWidth;
        answer.style.maxHeight = target + 'px';
        answer._faqTimer = window.setTimeout(function () {
          if (btn.getAttribute('aria-expanded') === 'true') { answer.style.maxHeight = 'none'; }
        }, 420);
      } else {
        if (answer.style.maxHeight === 'none' || !answer.style.maxHeight) {
          answer.style.maxHeight = answer.scrollHeight + 'px';
        }
        void answer.offsetWidth;
        answer.style.maxHeight = '0px';
        answer.classList.remove('is-open');
        answer._faqTimer = window.setTimeout(function () {
          if (btn.getAttribute('aria-expanded') !== 'true') { answer.hidden = true; }
        }, 420);
      }
    });
  }

  /* ---------- 预约页：表单校验 + URL 预选 ---------- */
  function initReserve() {
    var form = $('#reserveForm');
    var success = $('#formSuccess');
    var submitBtn = $('#submitBtn');
    if (!form || !success || !submitBtn) { return; }

    var fieldEls = $all('input, select', form);
    var sent = false;

    var validators = {
      'f-name': function (v) {
        return v.trim().length >= 2 ? true : '请填写至少 2 个字符的称呼';
      },
      'f-contact': function (v) {
        var t = v.trim();
        var email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        var phone = /^[+\d][\d\s()\-]{5,}$/;
        return (email.test(t) || phone.test(t)) ? true : '请填写有效的邮箱或电话号码';
      },
      'f-model': function (v) { return v ? true : '请选择意向车型'; }
    };

    function validateField(el) {
      var check = validators[el.id] ? validators[el.id](el.value) : true;
      var wrap = el.closest('.field');
      var err = wrap ? $('.field-error', wrap) : null;
      if (check === true) {
        if (wrap) { wrap.classList.remove('is-invalid'); }
        if (err) { err.textContent = ''; }
        el.removeAttribute('aria-invalid');
        return true;
      }
      if (wrap) { wrap.classList.add('is-invalid'); }
      if (err) { err.textContent = check; }
      el.setAttribute('aria-invalid', 'true');
      return false;
    }

    function resetSentState() {
      sent = false;
      submitBtn.disabled = false;
      submitBtn.textContent = '提交预约申请';
      success.hidden = true;
      success.textContent = '';
    }

    fieldEls.forEach(function (el) {
      el.addEventListener('blur', function () { validateField(el); });
      el.addEventListener('input', function () {
        var wrap = el.closest('.field');
        if (wrap && wrap.classList.contains('is-invalid')) { validateField(el); }
        if (sent) { resetSentState(); }
      });
      el.addEventListener('change', function () { validateField(el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      fieldEls.forEach(function (el) {
        if (!validateField(el) && !firstInvalid) { firstInvalid = el; }
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var name = $('#f-name').value.trim();
      var modelSelect = $('#f-model');
      var modelLabel = modelSelect.options[modelSelect.selectedIndex].text;
      success.textContent = '已收到，' + name + '。您对「' + modelLabel + '」的品鉴申请已登记，'
        + '专属顾问将在两个工作日内与您确认到访安排。';
      success.hidden = false;
      sent = true;
      submitBtn.disabled = true;
      submitBtn.textContent = '已提交 · 感谢';
      success.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    function preselectModel(key) {
      var select = $('#f-model');
      if (!select || !key) { return; }
      select.value = key;
      var wrap = select.closest('.field');
      if (wrap) { wrap.classList.remove('is-invalid'); }
      var err = $('.field-error', wrap);
      if (err) { err.textContent = ''; }
      select.removeAttribute('aria-invalid');
    }

    var m = window.location.search.match(/[?&]model=([^&]+)/);
    if (m) {
      var key = '';
      try { key = decodeURIComponent(m[1]); } catch (e) { /* ignore */ }
      if (/^(excalibur|aerondight|caliburn)$/.test(key)) { preselectModel(key); }
    }
  }

  /* ---------- 返回顶部 ---------- */
  /* 原来只靠 href="#top" 锚点跳转，而 #top 是 position:sticky 的 header，
     浏览器对 sticky 锚点目标的定位计算会落空（点击后页面纹丝不动）。
     改为 JS 显式滚动，行为确定；href 保留作为无 JS 时的降级。 */
  function initToTop() {
    onAll('.to-top', 'click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ============================================================
     全局键盘 + 分发
     ============================================================ */
  function initGlobalKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (isOpen(drawer) && drawer._close) { e.preventDefault(); drawer._close(); }
        else if (isOpen(lightbox) && lightbox._close) { e.preventDefault(); lightbox._close(); }
        return;
      }
      if (!isOpen(lightbox) || isOpen(drawer)) { return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); lightbox._step && lightbox._step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); lightbox._step && lightbox._step(1); }
    });
  }

  /* ---------- 手机客户端下载页 ---------- */
  function initDownload() {
    var meta = $('#apkVersion');
    if (meta) {
      var fields = {
        version: 'v' + (meta.getAttribute('data-version') || '1.0.0'),
        size: meta.getAttribute('data-size') || '—',
        date: meta.getAttribute('data-date') || '—'
      };
      $$('[data-field]', meta).forEach(function (el) {
        var key = el.getAttribute('data-field');
        if (fields[key]) { el.textContent = fields[key]; }
      });
      var sticky = $('#dlStickyVersion');
      if (sticky) { sticky.textContent = fields.version; }
      var qrUrl = meta.getAttribute('data-qr-url');
      var qrLink = $('#dlQrLink');
      if (qrUrl && qrLink) { qrLink.href = qrUrl; }
    }

    var toggle = $('#dlQrToggle');
    var panel = $('#dlQrPanel');
    if (toggle && panel) {
      toggle.addEventListener('click', function () {
        var willOpen = panel.hidden;
        panel.hidden = !willOpen;
        toggle.setAttribute('aria-expanded', String(willOpen));
        var img = $('img', panel);
        if (willOpen && img && img.complete && img.naturalWidth === 0) {
          panel.classList.add('dl-qr--fallback');
        }
      });
    }

    var btn = $('#dlBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        if (btn.classList.contains('is-downloading')) { return; }
        btn.classList.add('is-downloading');
        var label = btn.firstChild;
        var original = label && label.nodeType === 3 ? label.nodeValue : '';
        if (label && label.nodeType === 3) { label.nodeValue = ' 正在准备下载… '; }
        window.setTimeout(function () {
          btn.classList.remove('is-downloading');
          if (label && label.nodeType === 3) { label.nodeValue = original; }
        }, 900);
      });
    }
  }

  var page = document.body.getAttribute('data-page') || 'home';
  var registry = {
    home: [initReveal],
    models: [initReveal, initModels, initLightbox],
    technology: [initReveal],
    heritage: [initReveal, initFaq],
    reserve: [initReveal, initReserve],
    download: [initReveal, initDownload]
  };

  [initHeader, initDrawer, initReserveLinks, initGlobalKeys, initToTop].forEach(function (fn) {
    try { fn(); } catch (e) { /* 单模块失败不拖垮全页 */ }
  });
  (registry[page] || []).forEach(function (fn) {
    try { fn(); } catch (e) { /* 单模块失败不拖垮全页 */ }
  });
})();
