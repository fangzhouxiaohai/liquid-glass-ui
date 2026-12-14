/* ============================================================
 * liquid-glass-ui v1.1.1 — JS
 * iOS 液态玻璃动效 UI 组件库（构建产物，由 build.mjs 生成）
 * ============================================================ */

/**
 * 弹簧动效引擎（核心模块）
 * 提供 WAAPI 弹簧动画封装与减动效状态查询。
 * 减动效双通道：根节点 [data-lg-reduced="true"] 标记或系统 prefers-reduced-motion，
 * 任一生效时动画直接落到终态，不播放过程。
 */
(function (LG) {
  'use strict';

  var reducedQuery = null;
  try {
    reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch (e) {
    reducedQuery = null;
  }

  /** 当前是否处于减动效模式 */
  function isReduced() {
    if (document.documentElement.dataset.lgReduced === 'true') return true;
    return !!(reducedQuery && reducedQuery.matches);
  }

  /**
   * WAAPI 弹簧动画封装
   * @param {Element} el 目标元素
   * @param {Array} keyframes 关键帧数组
   * @param {Object} opts { duration, easing, fill }
   * @returns {Animation|null} 减动效模式下返回 null（调用方需自行落终态）
   */
  function animate(el, keyframes, opts) {
    opts = opts || {};
    if (!el || typeof el.animate !== 'function' || isReduced()) return null;
    var anim = el.animate(keyframes, {
      duration: opts.duration != null ? opts.duration : 340,
      easing: opts.easing || 'cubic-bezier(0.22, 1.4, 0.36, 1)',
      fill: opts.fill || 'none',
    });
    return anim;
  }

  /**
   * 按压回弹：pointerdown 轻微压缩，抬起时弹簧过冲回弹。
   * 用于未自带 :active 压缩样式的元素（卡片、玻璃块等）。
   */
  function pressify(el) {
    if (!el || el.__lgPressified) return;
    el.__lgPressified = true;
    el.addEventListener('pointerdown', function () {
      if (isReduced()) return;
      animate(el, [
        { transform: 'scale(1)' },
        { transform: 'scale(0.97)' },
      ], { duration: 120, easing: 'ease-out' });
    });
    var release = function () {
      if (isReduced()) return;
      animate(el, [
        { transform: 'scale(0.97)' },
        { transform: 'scale(1.012)' },
        { transform: 'scale(1)' },
      ], { duration: 420, easing: 'cubic-bezier(0.22, 1.4, 0.36, 1)' });
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  LG.spring = {
    isReduced: isReduced,
    animate: animate,
    pressify: pressify,
  };
})(window.LG = window.LG || {});

/**
 * 光源跟随模块（核心模块）
 * 为带 [data-lg-light] 标记的玻璃元素更新镜面高光坐标：
 *  - PC：pointermove 按指针在元素内的相对位置写入 --lg-light-x / --lg-light-y
 *  - 移动端：deviceorientation 陀螺仪倾角映射光源方向（iOS 需用户手势授权，静默处理）
 * 写入的是内联样式，优先级高于 :root 令牌默认值。
 */
(function (LG) {
  'use strict';

  var rafPending = null;
  var pendingEvents = [];

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /** 将事件批次写入对应元素的光源坐标 */
  function flush() {
    rafPending = null;
    var batch = pendingEvents;
    pendingEvents = [];
    for (var i = 0; i < batch.length; i++) {
      var item = batch[i];
      var el = item.el;
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      var x = clamp(((item.clientX - rect.left) / rect.width) * 100, -20, 120);
      var y = clamp(((item.clientY - rect.top) / rect.height) * 100, -20, 120);
      el.style.setProperty('--lg-light-x', x.toFixed(1) + '%');
      el.style.setProperty('--lg-light-y', y.toFixed(1) + '%');
    }
  }

  function onPointerMove(e) {
    var el = e.currentTarget;
    pendingEvents.push({ el: el, clientX: e.clientX, clientY: e.clientY });
    if (rafPending == null) {
      rafPending = window.requestAnimationFrame(flush);
    }
  }

  /** 陀螺仪：gamma 左右倾角映射横向光源，beta 前后倾角映射纵向光源 */
  function onDeviceOrientation(e) {
    if (e.gamma == null && e.beta == null) return;
    var gamma = clamp(e.gamma || 0, -45, 45);
    var beta = clamp((e.beta == null ? 45 : e.beta) - 45, -45, 45);
    var x = clamp(50 + gamma * 1.6, 0, 100);
    var y = clamp(20 + beta * 1.2, -20, 80);
    var els = document.querySelectorAll('[data-lg-light]');
    for (var i = 0; i < els.length; i++) {
      els[i].style.setProperty('--lg-light-x', x.toFixed(1) + '%');
      els[i].style.setProperty('--lg-light-y', y.toFixed(1) + '%');
    }
  }

  /** iOS 13+ 陀螺仪需要用户手势内请求授权，失败或不需要时静默跳过 */
  function requestGyroPermission() {
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().then(function (state) {
        if (state === 'granted') {
          window.addEventListener('deviceorientation', onDeviceOrientation);
        }
      }).catch(function () { /* 用户拒绝或不可用，保持默认光源 */ });
    }
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-lg-light]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.__lgLightBound) continue;
      el.__lgLightBound = true;
      el.addEventListener('pointermove', onPointerMove);
    }
    // 非 iOS 权限模型直接监听；iOS 在首次触摸时再请求授权
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', onDeviceOrientation);
    } else if (!window.__lgGyroGestureBound) {
      window.__lgGyroGestureBound = true;
      window.addEventListener('touchend', function onTouch() {
        window.removeEventListener('touchend', onTouch);
        requestGyroPermission();
      }, { once: true });
    }
  }

  LG.lightSource = { init: init };
})(window.LG = window.LG || {});

/**
 * 主题模块（核心模块）
 * 职责：
 *  1. 初始化 data-theme（localStorage 记忆 > 系统 prefers-color-scheme > 浅色）
 *  2. [data-lg-theme-toggle] 点击切换深浅主题并持久化
 *  3. [data-lg-reduced-toggle] 切换减动效标记 [data-lg-reduced="true"]（与系统偏好等效）
 *  4. [data-lg-accent] 切换强调色预设（data-accent）
 * 系统 prefers-reduced-motion 变化时同步根节点标记，保证 CSS 降级通道始终一致。
 */
(function (LG) {
  'use strict';

  var KEY_THEME = 'lg-theme';
  var KEY_REDUCED = 'lg-reduced';
  var KEY_ACCENT = 'lg-accent';

  function store(key, value) {
    try {
      if (value == null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (e) { /* 隐私模式下忽略 */ }
  }

  function load(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function systemDark() {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {
      return false;
    }
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
  }

  function currentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function applyReduced(on) {
    document.documentElement.dataset.lgReduced = on ? 'true' : 'false';
  }

  function init(root) {
    root = root || document;

    /* 初始主题：记忆优先，其次系统偏好 */
    var saved = load(KEY_THEME);
    applyTheme(saved === 'dark' || saved === 'light' ? saved : systemDark() ? 'dark' : 'light');

    /* 减动效：系统偏好写入标记，应用内开关可覆盖并记忆 */
    var mq = null;
    try {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    } catch (e) {
      mq = null;
    }
    var savedReduced = load(KEY_REDUCED);
    if (savedReduced != null) {
      applyReduced(savedReduced === 'true');
    } else if (mq) {
      applyReduced(mq.matches);
    }
    if (mq) {
      var onSystemReduced = function (e) {
        if (load(KEY_REDUCED) == null) applyReduced(e.matches);
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSystemReduced);
      else if (typeof mq.addListener === 'function') mq.addListener(onSystemReduced);
    }

    /* 强调色预设 */
    var savedAccent = load(KEY_ACCENT);
    if (savedAccent) document.documentElement.dataset.accent = savedAccent;

    /* 主题切换按钮 */
    var toggles = root.querySelectorAll('[data-lg-theme-toggle]');
    for (var i = 0; i < toggles.length; i++) {
      if (toggles[i].__lgThemeBound) continue;
      toggles[i].__lgThemeBound = true;
      toggles[i].addEventListener('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        store(KEY_THEME, next);
      });
    }

    /* 减动效开关 */
    var reducedToggles = root.querySelectorAll('[data-lg-reduced-toggle]');
    for (var j = 0; j < reducedToggles.length; j++) {
      if (reducedToggles[j].__lgReducedBound) continue;
      reducedToggles[j].__lgReducedBound = true;
      reducedToggles[j].addEventListener('click', function () {
        var next = document.documentElement.dataset.lgReduced !== 'true';
        applyReduced(next);
        store(KEY_REDUCED, next ? 'true' : 'false');
      });
    }

    /* 强调色切换 */
    var accents = root.querySelectorAll('[data-lg-accent]');
    for (var k = 0; k < accents.length; k++) {
      if (accents[k].__lgAccentBound) continue;
      accents[k].__lgAccentBound = true;
      accents[k].addEventListener('click', function () {
        var name = this.getAttribute('data-lg-accent') || '';
        if (name) {
          document.documentElement.dataset.accent = name;
          store(KEY_ACCENT, name);
        } else {
          /* 空值表示恢复默认强调色 */
          delete document.documentElement.dataset.accent;
          store(KEY_ACCENT, null);
        }
      });
    }
  }

  LG.theme = {
    init: init,
    get current() { return currentTheme(); },
    set: function (theme) {
      applyTheme(theme === 'dark' ? 'dark' : 'light');
      store(KEY_THEME, theme === 'dark' ? 'dark' : 'light');
    },
    setReduced: function (on) {
      applyReduced(!!on);
      store(KEY_REDUCED, on ? 'true' : 'false');
    },
  };
})(window.LG = window.LG || {});

/**
 * 标签页行为模块
 * 点击 .lg-tabs__item 切换 aria-selected 与 --active 类，
 * 液态玻璃指示器 .lg-tabs__indicator 以 FLIP 方式弹簧滑动至目标项。
 * 键盘：左右方向键在标签间移动（roving tabindex）。
 */
(function (LG) {
  'use strict';

  var SPRING = 'cubic-bezier(0.22, 1.4, 0.36, 1)';

  /** 将指示器移动到目标项：先量后动（FLIP），WAAPI 弹簧过渡 */
  function moveIndicator(indicator, item, animated) {
    if (!indicator || !item) return;
    var left = item.offsetLeft;
    var width = item.offsetWidth;
    var prevTransform = indicator.style.transform || 'translateX(0px)';
    indicator.style.width = width + 'px';
    indicator.style.transform = 'translateX(' + left + 'px)';
    if (animated && LG.spring && !LG.spring.isReduced()) {
      LG.spring.animate(indicator, [
        { transform: prevTransform },
        { transform: 'translateX(' + left + 'px)' },
      ], { duration: 460, easing: SPRING });
    }
  }

  function activate(tabs, item, animated) {
    var items = tabs.querySelectorAll('.lg-tabs__item');
    for (var i = 0; i < items.length; i++) {
      var active = items[i] === item;
      items[i].classList.toggle('lg-tabs__item--active', active);
      items[i].setAttribute('aria-selected', active ? 'true' : 'false');
      items[i].setAttribute('tabindex', active ? '0' : '-1');
    }
    var panelId = item.getAttribute('aria-controls');
    if (panelId) {
      var panels = tabs.querySelectorAll('.lg-tabs__panel');
      for (var j = 0; j < panels.length; j++) {
        panels[j].hidden = panels[j].id !== panelId;
      }
    }
    moveIndicator(tabs.querySelector('.lg-tabs__indicator'), item, animated);
    tabs.dispatchEvent(new CustomEvent('lg-tabs-change', {
      detail: { index: Array.prototype.indexOf.call(items, item), item: item },
      bubbles: true,
    }));
  }

  function bindTabs(tabs) {
    if (tabs.__lgTabsBound) return;
    tabs.__lgTabsBound = true;

    var items = tabs.querySelectorAll('.lg-tabs__item');
    if (!items.length) return;

    /* 初始化：确保有且仅有一个激活项，指示器归位（不播放动画） */
    var activeItem = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].getAttribute('aria-selected') === 'true' ||
          items[i].classList.contains('lg-tabs__item--active')) {
        activeItem = items[i];
      }
    }
    if (!activeItem) activeItem = items[0];
    activate(tabs, activeItem, false);

    tabs.addEventListener('click', function (e) {
      var item = e.target.closest('.lg-tabs__item');
      if (!item || !tabs.contains(item)) return;
      if (item.classList.contains('lg-tabs__item--active')) return;
      activate(tabs, item, true);
    });

    /* 方向键切换（roving tabindex 惯例） */
    tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var current = e.target.closest('.lg-tabs__item');
      if (!current) return;
      var list = Array.prototype.slice.call(tabs.querySelectorAll('.lg-tabs__item'));
      var idx = list.indexOf(current);
      var next = e.key === 'ArrowRight'
        ? list[(idx + 1) % list.length]
        : list[(idx - 1 + list.length) % list.length];
      next.focus();
      activate(tabs, next, true);
      e.preventDefault();
    });

    /* 视口变化时指示器重新归位 */
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        var act = tabs.querySelector('.lg-tabs__item--active');
        moveIndicator(tabs.querySelector('.lg-tabs__indicator'), act, false);
      }, 150);
    });
  }

  function init(root) {
    root = root || document;
    var tabsList = root.querySelectorAll('.lg-tabs');
    for (var i = 0; i < tabsList.length; i++) bindTabs(tabsList[i]);
  }

  LG.tabs = { init: init };
})(window.LG = window.LG || {});

/**
 * 分段控制行为模块
 * 点击 .lg-segmented__option 切换 aria-pressed 与 --active 类，
 * 玻璃指示块 .lg-segmented__indicator 弹簧滑动至目标段。
 */
(function (LG) {
  'use strict';

  var SPRING = 'cubic-bezier(0.22, 1.4, 0.36, 1)';

  function moveIndicator(indicator, option, animated) {
    if (!indicator || !option) return;
    var left = option.offsetLeft;
    var width = option.offsetWidth;
    var prevTransform = indicator.style.transform || 'translateX(0px)';
    indicator.style.width = width + 'px';
    indicator.style.transform = 'translateX(' + left + 'px)';
    if (animated && LG.spring && !LG.spring.isReduced()) {
      LG.spring.animate(indicator, [
        { transform: prevTransform },
        { transform: 'translateX(' + left + 'px)' },
      ], { duration: 420, easing: SPRING });
    }
  }

  function activate(group, option, animated) {
    var options = group.querySelectorAll('.lg-segmented__option');
    for (var i = 0; i < options.length; i++) {
      var active = options[i] === option;
      options[i].classList.toggle('lg-segmented__option--active', active);
      options[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    moveIndicator(group.querySelector('.lg-segmented__indicator'), option, animated);
    group.dispatchEvent(new CustomEvent('lg-segmented-change', {
      detail: { value: option.getAttribute('data-value') || option.textContent.trim(), option: option },
      bubbles: true,
    }));
  }

  function bindGroup(group) {
    if (group.__lgSegmentedBound) return;
    group.__lgSegmentedBound = true;

    var options = group.querySelectorAll('.lg-segmented__option');
    if (!options.length) return;

    var activeOption = null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].getAttribute('aria-pressed') === 'true' ||
          options[i].classList.contains('lg-segmented__option--active')) {
        activeOption = options[i];
      }
    }
    if (!activeOption) activeOption = options[0];
    activate(group, activeOption, false);

    group.addEventListener('click', function (e) {
      var option = e.target.closest('.lg-segmented__option');
      if (!option || !group.contains(option)) return;
      if (option.classList.contains('lg-segmented__option--active')) return;
      activate(group, option, true);
    });
  }

  function init(root) {
    root = root || document;
    var groups = root.querySelectorAll('.lg-segmented');
    for (var i = 0; i < groups.length; i++) bindGroup(groups[i]);
  }

  LG.segmented = { init: init };
})(window.LG = window.LG || {});

/**
 * 开关行为模块
 * 点击（或键盘 Enter/Space，button 原生支持）翻转 aria-checked，
 * 轨道与拨块样式由 [aria-checked] 选择器驱动，JS 只维护状态并广播事件。
 */
(function (LG) {
  'use strict';

  function toggle(el) {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    var next = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', next ? 'true' : 'false');
    el.dispatchEvent(new CustomEvent('lg-switch-change', {
      detail: { checked: next },
      bubbles: true,
    }));
  }

  function bind(el) {
    if (el.__lgSwitchBound) return;
    el.__lgSwitchBound = true;
    /* 初始状态归一：无 aria-checked 时视为关闭 */
    if (el.getAttribute('aria-checked') == null) el.setAttribute('aria-checked', 'false');
    el.addEventListener('click', function () { toggle(el); });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-switch');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.switch = { init: init };
})(window.LG = window.LG || {});

/**
 * 滑块行为模块
 * 原生 input[type=range] 负责交互（鼠标拖拽、触控、键盘方向键），
 * 本模块同步液轨填充宽度、拨头位置与 .lg-slider__value 数值文本。
 */
(function (LG) {
  'use strict';

  function percent(input) {
    var min = parseFloat(input.min || '0');
    var max = parseFloat(input.max || '100');
    var val = parseFloat(input.value || '0');
    if (max === min) return 0;
    return ((val - min) / (max - min)) * 100;
  }

  function sync(group) {
    var input = group.querySelector('.lg-slider__input');
    if (!input) return;
    var pct = percent(input);
    var fill = group.querySelector('.lg-slider__fill');
    var thumb = group.querySelector('.lg-slider__thumb');
    var valueEl = group.querySelector('.lg-slider__value');
    if (fill) fill.style.width = pct + '%';
    if (thumb) thumb.style.left = pct + '%';
    if (valueEl) {
      var unit = input.getAttribute('data-unit') || '';
      valueEl.textContent = input.value + unit;
    }
  }

  function bind(group) {
    if (group.__lgSliderBound) return;
    group.__lgSliderBound = true;
    var input = group.querySelector('.lg-slider__input');
    if (!input) return;
    if (input.max == null || input.max === '') input.max = '100';
    if (input.min == null || input.min === '') input.min = '0';
    if (input.step == null || input.step === '') input.step = '1';

    input.addEventListener('input', function () {
      sync(group);
      group.dispatchEvent(new CustomEvent('lg-slider-change', {
        detail: { value: input.value },
        bubbles: true,
      }));
    });
    sync(group);
  }

  function init(root) {
    root = root || document;
    var groups = root.querySelectorAll('.lg-slider');
    for (var i = 0; i < groups.length; i++) bind(groups[i]);
  }

  LG.slider = { init: init };
})(window.LG = window.LG || {});

/**
 * 弹窗行为模块
 * [data-lg-modal-open="选择器"] 打开对应弹窗；
 * 关闭途径：面板外点击（遮罩）、[data-lg-modal-close]、ESC 键。
 * 打开时锁定页面滚动并将焦点移入面板，关闭后还原焦点。
 */
(function (LG) {
  'use strict';

  var openStack = [];

  function lockScroll(locked) {
    document.body.style.overflow = locked ? 'hidden' : '';
  }

  function open(modal) {
    if (!modal || modal.dataset.open === 'true') return;
    modal.__lgPrevFocus = document.activeElement;
    modal.dataset.open = 'true';
    lockScroll(true);
    var panel = modal.querySelector('.lg-modal__panel');
    if (panel) {
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      panel.focus({ preventScroll: true });
    }
    modal.dispatchEvent(new CustomEvent('lg-modal-open', { bubbles: true }));
    openStack.push(modal);
  }

  function close(modal) {
    if (!modal || modal.dataset.open !== 'true') return;
    modal.dataset.open = 'false';
    var idx = openStack.indexOf(modal);
    if (idx >= 0) openStack.splice(idx, 1);
    if (!openStack.length) lockScroll(false);
    if (modal.__lgPrevFocus && typeof modal.__lgPrevFocus.focus === 'function') {
      modal.__lgPrevFocus.focus({ preventScroll: true });
    }
    modal.dispatchEvent(new CustomEvent('lg-modal-close', { bubbles: true }));
  }

  function bindModal(modal) {
    if (modal.__lgModalBound) return;
    modal.__lgModalBound = true;

    /* 面板外点击关闭；面板内带 data-lg-modal-close 的按钮关闭 */
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-lg-modal-close]')) {
        close(modal);
        return;
      }
      if (e.target.closest('.lg-modal__panel')) return;
      close(modal);
    });
  }

  function init(root) {
    root = root || document;

    var modals = root.querySelectorAll('.lg-modal');
    for (var i = 0; i < modals.length; i++) bindModal(modals[i]);

    /* 打开触发器 */
    var openers = root.querySelectorAll('[data-lg-modal-open]');
    for (var j = 0; j < openers.length; j++) {
      if (openers[j].__lgModalOpenBound) continue;
      openers[j].__lgModalOpenBound = true;
      openers[j].addEventListener('click', function () {
        var sel = this.getAttribute('data-lg-modal-open');
        var modal = sel && sel !== '' ? document.querySelector(sel) : null;
        if (!modal) {
          modal = document.querySelectorAll('.lg-modal')[0] || null;
        }
        open(modal);
      });
    }

    /* ESC 关闭最上层弹窗 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !openStack.length) return;
      close(openStack[openStack.length - 1]);
    });
  }

  LG.modal = { init: init, open: open, close: close };
})(window.LG = window.LG || {});

/**
 * 底部抽屉行为模块
 * [data-lg-sheet-open="选择器"] 打开抽屉；
 * 关闭途径：点击遮罩、[data-lg-sheet-close]、ESC 键、拖拽指示条下滑。
 */
(function (LG) {
  'use strict';

  var activeSheet = null;

  function lockScroll(locked) {
    document.body.style.overflow = locked ? 'hidden' : '';
  }

  function open(sheet) {
    if (!sheet || sheet.dataset.open === 'true') return;
    sheet.__lgPrevFocus = document.activeElement;
    sheet.dataset.open = 'true';
    lockScroll(true);
    activeSheet = sheet;
    sheet.dispatchEvent(new CustomEvent('lg-sheet-open', { bubbles: true }));
  }

  function close(sheet) {
    if (!sheet || sheet.dataset.open !== 'true') return;
    sheet.dataset.open = 'false';
    if (activeSheet === sheet) activeSheet = null;
    lockScroll(false);
    if (sheet.__lgPrevFocus && typeof sheet.__lgPrevFocus.focus === 'function') {
      sheet.__lgPrevFocus.focus({ preventScroll: true });
    }
    sheet.dispatchEvent(new CustomEvent('lg-sheet-close', { bubbles: true }));
  }

  /** 拖拽指示条：下滑超过阈值关闭抽屉（触控与鼠标通用） */
  function bindGrabber(sheet) {
    var grabber = sheet.querySelector('.lg-sheet__grabber');
    var panel = sheet.querySelector('.lg-sheet__panel');
    if (!grabber || !panel) return;
    var startY = null;
    var currentDy = 0;

    grabber.addEventListener('pointerdown', function (e) {
      startY = e.clientY;
      currentDy = 0;
      panel.style.transition = 'none';
      grabber.setPointerCapture(e.pointerId);
    });
    grabber.addEventListener('pointermove', function (e) {
      if (startY == null) return;
      currentDy = Math.max(0, e.clientY - startY);
      panel.style.transform = 'translateY(' + currentDy + 'px)';
    });
    var finish = function () {
      if (startY == null) return;
      startY = null;
      panel.style.transition = '';
      panel.style.transform = '';
      if (currentDy > 90) close(sheet);
      currentDy = 0;
    };
    grabber.addEventListener('pointerup', finish);
    grabber.addEventListener('pointercancel', finish);
  }

  function bindSheet(sheet) {
    if (sheet.__lgSheetBound) return;
    sheet.__lgSheetBound = true;

    sheet.addEventListener('click', function (e) {
      if (e.target.closest('[data-lg-sheet-close]')) {
        close(sheet);
        return;
      }
      if (e.target.closest('.lg-sheet__panel')) return;
      close(sheet); /* 点击遮罩区域 */
    });

    bindGrabber(sheet);
  }

  function init(root) {
    root = root || document;

    var sheets = root.querySelectorAll('.lg-sheet');
    for (var i = 0; i < sheets.length; i++) bindSheet(sheets[i]);

    var openers = root.querySelectorAll('[data-lg-sheet-open]');
    for (var j = 0; j < openers.length; j++) {
      if (openers[j].__lgSheetOpenBound) continue;
      openers[j].__lgSheetOpenBound = true;
      openers[j].addEventListener('click', function () {
        var sel = this.getAttribute('data-lg-sheet-open');
        var sheet = sel && sel !== '' ? document.querySelector(sel) : null;
        if (!sheet) sheet = document.querySelectorAll('.lg-sheet')[0] || null;
        open(sheet);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activeSheet) close(activeSheet);
    });
  }

  LG.sheet = { init: init, open: open, close: close };
})(window.LG = window.LG || {});

/**
 * Toast 通知模块
 * LG.toast.show({ title, desc, type, duration }) 向 .lg-toast-stack 注入玻璃通知，
 * 到期自动播放退场动画并移除；超过上限时挤掉最旧一条。
 * [data-lg-toast-demo] 按钮点击触发演示通知（属性值可选 "标题|描述"）。
 */
(function (LG) {
  'use strict';

  var MAX_STACK = 4;
  var DEFAULT_DURATION = 2600;
  var EXIT_MS = 240;

  var ICONS = { success: '✓', error: '✕', warning: '!', info: 'i' };

  function getStack() {
    var stack = document.querySelector('.lg-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'lg-toast-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  function dismiss(toast) {
    if (!toast || toast.__lgToastOut) return;
    toast.__lgToastOut = true;
    if (toast.__lgTimer) clearTimeout(toast.__lgTimer);
    toast.classList.add('lg-toast--out');
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, LG.spring && LG.spring.isReduced() ? 20 : EXIT_MS);
  }

  function show(options) {
    options = options || {};
    var type = ICONS[options.type] ? options.type : 'success';
    var stack = getStack();

    /* 超出上限：移除最旧 */
    var existing = stack.querySelectorAll('.lg-toast');
    if (existing.length >= MAX_STACK) dismiss(existing[0]);

    var toast = document.createElement('div');
    toast.className = 'lg-toast lg-glass lg-toast--' + type;
    toast.setAttribute('role', 'status');

    var icon = document.createElement('span');
    icon.className = 'lg-toast__icon';
    icon.textContent = ICONS[type];
    icon.setAttribute('aria-hidden', 'true');

    var content = document.createElement('div');
    content.className = 'lg-toast__content';
    var title = document.createElement('div');
    title.className = 'lg-toast__title';
    title.textContent = options.title || '操作成功';
    content.appendChild(title);
    if (options.desc) {
      var desc = document.createElement('div');
      desc.className = 'lg-toast__desc';
      desc.textContent = options.desc;
      content.appendChild(desc);
    }

    var closeBtn = document.createElement('button');
    closeBtn.className = 'lg-toast__close';
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', '关闭通知');
    closeBtn.addEventListener('click', function () { dismiss(toast); });

    toast.appendChild(icon);
    toast.appendChild(content);
    toast.appendChild(closeBtn);
    stack.appendChild(toast);

    var duration = options.duration != null ? options.duration : DEFAULT_DURATION;
    if (duration > 0) {
      toast.__lgTimer = setTimeout(function () { dismiss(toast); }, duration);
    }
    return toast;
  }

  function init(root) {
    root = root || document;
    /* 确保页面存在通知容器（演示页通常已内置） */
    if (!document.querySelector('.lg-toast-stack')) getStack();

    var demos = root.querySelectorAll('[data-lg-toast-demo]');
    for (var i = 0; i < demos.length; i++) {
      if (demos[i].__lgToastDemoBound) continue;
      demos[i].__lgToastDemoBound = true;
      demos[i].addEventListener('click', function () {
        var raw = this.getAttribute('data-lg-toast-demo') || '';
        var parts = raw.split('|');
        show({
          title: parts[0] || '操作成功',
          desc: parts[1] || '',
          type: this.getAttribute('data-lg-toast-type') || 'success',
        });
      });
    }
  }

  LG.toast = { init: init, show: show, dismiss: dismiss };
})(window.LG = window.LG || {});

/**
 * 导航栏与底部标签栏行为模块
 * 导航栏：滚动超过阈值添加 .lg-navbar--scrolled 加浓玻璃；
 *         窄视口 [data-lg-navbar-toggle] 或 .lg-navbar__toggle 展开/收起玻璃菜单。
 * 标签栏：.lg-tabbar__item 点击切换 aria-selected 与 --active。
 */
(function (LG) {
  'use strict';

  var SCROLL_THRESHOLD = 8;

  function bindNavbar(navbar) {
    if (navbar.__lgNavbarBound) return;
    navbar.__lgNavbarBound = true;

    /* 滚动加浓：rAF 节流 */
    var ticking = false;
    var update = function () {
      ticking = false;
      navbar.classList.toggle('lg-navbar--scrolled', window.scrollY > SCROLL_THRESHOLD);
    };
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();

    /* 窄视口菜单开合 */
    var toggle = navbar.querySelector('.lg-navbar__toggle') ||
      document.querySelector('[data-lg-navbar-toggle]');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = navbar.classList.toggle('lg-navbar--menu-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    /* 点击菜单链接后自动收起 */
    navbar.addEventListener('click', function (e) {
      var link = e.target.closest('.lg-navbar__link');
      if (!link) return;
      var items = navbar.querySelectorAll('.lg-navbar__link');
      for (var i = 0; i < items.length; i++) {
        items[i].classList.toggle('lg-navbar__link--active', items[i] === link);
      }
      navbar.classList.remove('lg-navbar--menu-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  }

  function bindTabbar(tabbar) {
    if (tabbar.__lgTabbarBound) return;
    tabbar.__lgTabbarBound = true;

    var items = tabbar.querySelectorAll('.lg-tabbar__item');
    if (!items.length) return;

    tabbar.addEventListener('click', function (e) {
      var item = e.target.closest('.lg-tabbar__item');
      if (!item || !tabbar.contains(item)) return;
      for (var i = 0; i < items.length; i++) {
        var active = items[i] === item;
        items[i].classList.toggle('lg-tabbar__item--active', active);
        items[i].setAttribute('aria-selected', active ? 'true' : 'false');
      }
      tabbar.dispatchEvent(new CustomEvent('lg-tabbar-change', {
        detail: { index: Array.prototype.indexOf.call(items, item), item: item },
        bubbles: true,
      }));
    });
  }

  function init(root) {
    root = root || document;
    var navbars = root.querySelectorAll('.lg-navbar');
    for (var i = 0; i < navbars.length; i++) bindNavbar(navbars[i]);
    var tabbars = root.querySelectorAll('.lg-tabbar');
    for (var j = 0; j < tabbars.length; j++) bindTabbar(tabbars[j]);
  }

  LG.navbar = { init: init };
})(window.LG = window.LG || {});

/**
 * 按钮行为模块
 * [data-lg-loading-demo] 点击后进入加载态（文字隐去、中心旋转环），
 * 约 1.8 秒后自动还原；加载期间重复点击忽略。
 * 加载时长可用 data-lg-loading-duration 覆盖（毫秒）。
 */
(function (LG) {
  'use strict';

  var DEFAULT_DURATION = 1800;

  function startLoading(btn) {
    if (btn.classList.contains('lg-button--loading')) return;
    var duration = parseInt(btn.getAttribute('data-lg-loading-duration'), 10);
    if (!(duration > 0)) duration = DEFAULT_DURATION;

    btn.classList.add('lg-button--loading');
    btn.setAttribute('aria-busy', 'true');
    btn.dispatchEvent(new CustomEvent('lg-loading-start', { bubbles: true }));

    setTimeout(function () {
      btn.classList.remove('lg-button--loading');
      btn.setAttribute('aria-busy', 'false');
      btn.dispatchEvent(new CustomEvent('lg-loading-end', { bubbles: true }));
    }, duration);
  }

  function init(root) {
    root = root || document;
    var demos = root.querySelectorAll('[data-lg-loading-demo]');
    for (var i = 0; i < demos.length; i++) {
      if (demos[i].__lgLoadingDemoBound) continue;
      demos[i].__lgLoadingDemoBound = true;
      demos[i].addEventListener('click', function () {
        startLoading(this);
      });
    }
  }

  LG.button = { init: init, startLoading: startLoading };
})(window.LG = window.LG || {});

/**
 * 折叠面板行为模块
 * 点击 __header 切换所属 __item 的 data-open，并同步 aria-expanded；
 * 容器 data-lg-accordion="single" 时手风琴模式（同时只展开一项）。
 * 高度过渡由 CSS grid-template-rows 完成，JS 只维护状态并广播事件。
 */
(function (LG) {
  'use strict';

  function setOpen(item, open) {
    var header = item.querySelector('.lg-accordion__header');
    item.setAttribute('data-open', open ? 'true' : 'false');
    if (header) header.setAttribute('aria-expanded', open ? 'true' : 'false');
    item.dispatchEvent(new CustomEvent('lg-accordion-change', {
      detail: { open: open },
      bubbles: true,
    }));
  }

  function bind(root) {
    var single = root.getAttribute('data-lg-accordion') === 'single';
    var headers = root.querySelectorAll('.lg-accordion__header');
    for (var i = 0; i < headers.length; i++) {
      (function (header) {
        if (header.__lgAccordionBound) return;
        header.__lgAccordionBound = true;
        var item = header.closest('.lg-accordion__item');
        if (!item) return;
        /* 初始状态归一：未声明 data-open 视为收起 */
        if (item.getAttribute('data-open') == null) item.setAttribute('data-open', 'false');
        if (header.getAttribute('aria-expanded') == null) {
          header.setAttribute('aria-expanded', item.getAttribute('data-open') === 'true' ? 'true' : 'false');
        }
        header.addEventListener('click', function () {
          var open = item.getAttribute('data-open') !== 'true';
          if (single && open) {
            var others = root.querySelectorAll('.lg-accordion__item[data-open="true"]');
            for (var j = 0; j < others.length; j++) {
              if (others[j] !== item) setOpen(others[j], false);
            }
          }
          setOpen(item, open);
        });
      })(headers[i]);
    }
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-accordion');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.accordion = { init: init };
})(window.LG = window.LG || {});

/**
 * 标签行为模块
 * 点击 __close 后为标签附加移除动画类，动画结束移除节点并广播 lg-chip-remove；
 * 减动效模式下直接移除，不播放过程。
 */
(function (LG) {
  'use strict';

  function remove(chip) {
    var finish = function () {
      chip.dispatchEvent(new CustomEvent('lg-chip-remove', { bubbles: true }));
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    };
    if (LG.spring && LG.spring.isReduced()) {
      finish();
      return;
    }
    chip.classList.add('lg-chip--removing');
    chip.addEventListener('animationend', finish, { once: true });
    /* 兜底：动画事件缺失时超时移除 */
    setTimeout(finish, 400);
  }

  function init(root) {
    root = root || document;
    var closers = root.querySelectorAll('.lg-chip__close');
    for (var i = 0; i < closers.length; i++) {
      (function (btn) {
        if (btn.__lgChipBound) return;
        btn.__lgChipBound = true;
        btn.addEventListener('click', function () {
          var chip = btn.closest('.lg-chip');
          if (chip) remove(chip);
        });
      })(closers[i]);
    }
  }

  LG.chip = { init: init };
})(window.LG = window.LG || {});

/**
 * 下拉菜单行为模块
 * 触发器点击开合菜单并维护 aria-expanded；
 * 外部点击与 Escape 关闭；方向键在菜单项间循环移动高亮。
 * 菜单项点击后关闭菜单并广播 lg-dropdown-select。
 */
(function (LG) {
  'use strict';

  function items(menu) {
    var els = menu.querySelectorAll('.lg-dropdown__item');
    return Array.prototype.slice.call(els);
  }

  function setActive(menu, list, index) {
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('lg-dropdown__item--active', i === index);
    }
  }

  function open(dd) {
    dd.classList.add('lg-dropdown--open');
    var trigger = dd.querySelector('.lg-dropdown__trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    setActive(dd, items(dd.querySelector('.lg-dropdown__menu')), -1);
  }

  function close(dd) {
    dd.classList.remove('lg-dropdown--open');
    var trigger = dd.querySelector('.lg-dropdown__trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function bind(root) {
    if (root.__lgDropdownBound) return;
    root.__lgDropdownBound = true;
    var trigger = root.querySelector('.lg-dropdown__trigger');
    var menu = root.querySelector('.lg-dropdown__menu');
    if (!trigger || !menu) return;
    if (trigger.getAttribute('aria-expanded') == null) trigger.setAttribute('aria-expanded', 'false');

    trigger.addEventListener('click', function () {
      if (root.classList.contains('lg-dropdown--open')) close(root);
      else open(root);
    });

    /* 外部点击关闭 */
    document.addEventListener('pointerdown', function (ev) {
      if (root.classList.contains('lg-dropdown--open') && !root.contains(ev.target)) close(root);
    });

    root.addEventListener('keydown', function (ev) {
      var list = items(menu);
      if (!list.length) return;
      var activeIndex = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i].classList.contains('lg-dropdown__item--active')) activeIndex = i;
      }
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        setActive(root, list, (activeIndex + 1) % list.length);
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        setActive(root, list, (activeIndex - 1 + list.length) % list.length);
      } else if (ev.key === 'Escape') {
        close(root);
        trigger.focus();
      }
    });

    menu.addEventListener('click', function (ev) {
      var item = ev.target.closest('.lg-dropdown__item');
      if (!item) return;
      root.dispatchEvent(new CustomEvent('lg-dropdown-select', {
        detail: { text: (item.textContent || '').trim() },
        bubbles: true,
      }));
      close(root);
      trigger.focus();
    });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-dropdown');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.dropdown = { init: init };
})(window.LG = window.LG || {});

/**
 * 分页行为模块
 * 页码按钮 data-lg-page 为数字或 prev/next；点击后更新 aria-current
 * 并广播 lg-pagination-change（detail: { page }）。
 * 前后越界时按钮自动禁用。
 */
(function (LG) {
  'use strict';

  function pages(root) {
    var els = root.querySelectorAll('.lg-pagination__page[data-lg-page]');
    return Array.prototype.slice.call(els);
  }

  function render(root, current) {
    var list = pages(root);
    var max = 0;
    for (var i = 0; i < list.length; i++) {
      var v = list[i].getAttribute('data-lg-page');
      if (/^\d+$/.test(v)) max = Math.max(max, parseInt(v, 10));
    }
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      var val = el.getAttribute('data-lg-page');
      if (val === 'prev') el.disabled = current <= 1;
      else if (val === 'next') el.disabled = current >= max;
      else if (parseInt(val, 10) === current) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    }
  }

  function bind(root) {
    if (root.__lgPaginationBound) return;
    root.__lgPaginationBound = true;
    var list = pages(root);
    var current = 1;
    for (var i = 0; i < list.length; i++) {
      var v = list[i].getAttribute('data-lg-page');
      if (/^\d+$/.test(v) && list[i].hasAttribute('aria-current')) current = parseInt(v, 10);
    }
    render(root, current);

    root.addEventListener('click', function (ev) {
      var btn = ev.target.closest('.lg-pagination__page[data-lg-page]');
      if (!btn || btn.disabled) return;
      var val = btn.getAttribute('data-lg-page');
      var max = 0;
      for (var k = 0; k < list.length; k++) {
        var v2 = list[k].getAttribute('data-lg-page');
        if (/^\d+$/.test(v2)) max = Math.max(max, parseInt(v2, 10));
      }
      if (val === 'prev') current = Math.max(1, current - 1);
      else if (val === 'next') current = Math.min(max, current + 1);
      else if (/^\d+$/.test(val)) current = parseInt(val, 10);
      else return;
      render(root, current);
      root.dispatchEvent(new CustomEvent('lg-pagination-change', {
        detail: { page: current },
        bubbles: true,
      }));
    });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-pagination');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.pagination = { init: init };
})(window.LG = window.LG || {});

/**
 * 评分行为模块
 * 悬停时预览高亮（__star--hover），点击落定当前值并广播 lg-rating-change；
 * 当前值写入容器 data-lg-rating 并同步星星选中态。
 */
(function (LG) {
  'use strict';

  function stars(root) {
    var els = root.querySelectorAll('.lg-rating__star');
    return Array.prototype.slice.call(els);
  }

  function paint(root, value, previewClass) {
    var list = stars(root);
    for (var i = 0; i < list.length; i++) {
      var on = i < value;
      if (previewClass) list[i].classList.toggle(previewClass, on);
      else list[i].classList.toggle('lg-rating__star--on', on);
    }
  }

  function bind(root) {
    if (root.__lgRatingBound) return;
    root.__lgRatingBound = true;
    var list = stars(root);
    if (!list.length) return;
    var current = parseInt(root.getAttribute('data-lg-rating') || '0', 10);
    paint(root, current, null);

    root.addEventListener('pointerover', function (ev) {
      var star = ev.target.closest('.lg-rating__star');
      if (!star) return;
      var value = list.indexOf(star) + 1;
      paint(root, value, 'lg-rating__star--hover');
    });
    root.addEventListener('pointerleave', function () {
      paint(root, parseInt(root.getAttribute('data-lg-rating') || '0', 10), 'lg-rating__star--hover');
    });

    root.addEventListener('click', function (ev) {
      var star = ev.target.closest('.lg-rating__star');
      if (!star) return;
      current = list.indexOf(star) + 1;
      root.setAttribute('data-lg-rating', String(current));
      paint(root, current, null);
      root.dispatchEvent(new CustomEvent('lg-rating-change', {
        detail: { value: current },
        bubbles: true,
      }));
    });

    root.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return;
      ev.preventDefault();
      current = ev.key === 'ArrowRight'
        ? Math.min(list.length, current + 1)
        : Math.max(0, current - 1);
      root.setAttribute('data-lg-rating', String(current));
      paint(root, current, null);
      if (list[current - 1]) list[current - 1].focus();
      root.dispatchEvent(new CustomEvent('lg-rating-change', {
        detail: { value: current },
        bubbles: true,
      }));
    });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-rating');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.rating = { init: init };
})(window.LG = window.LG || {});

/**
 * 代码片段行为模块
 * 点击 __copy 复制 __code 文本：优先 navigator.clipboard，
 * 不可用时回退 textarea + execCommand；成功后按钮短暂显示“已复制”。
 */
(function (LG) {
  'use strict';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(ta);
    });
  }

  function bind(root) {
    if (root.__lgSnippetBound) return;
    root.__lgSnippetBound = true;
    var btn = root.querySelector('.lg-snippet__copy');
    var code = root.querySelector('.lg-snippet__code');
    if (!btn || !code) return;
    var original = btn.textContent;
    var revertTimer = null;

    btn.addEventListener('click', function () {
      copyText(code.textContent || '').then(function () {
        btn.textContent = '已复制';
        btn.classList.add('lg-snippet__copy--done');
        if (revertTimer) clearTimeout(revertTimer);
        revertTimer = setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove('lg-snippet__copy--done');
        }, 1600);
        root.dispatchEvent(new CustomEvent('lg-snippet-copy', { bubbles: true }));
      }).catch(function () {
        btn.textContent = '复制失败';
        if (revertTimer) clearTimeout(revertTimer);
        revertTimer = setTimeout(function () { btn.textContent = original; }, 1600);
      });
    });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-snippet');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.snippet = { init: init };
})(window.LG = window.LG || {});

/**
 * 列表行为模块
 * 为可点击列表项补齐键盘可达性：非按钮/链接元素补 tabindex 与 role，
 * Enter/Space 触发点击；点击广播 lg-list-item-click（detail: { index, text }）。
 */
(function (LG) {
  'use strict';

  function bind(el, index) {
    if (el.__lgListBound) return;
    el.__lgListBound = true;
    var tag = el.tagName;
    if (tag !== 'BUTTON' && tag !== 'A') {
      el.setAttribute('tabindex', '0');
      if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    }
    el.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      el.click();
    });
    el.addEventListener('click', function () {
      el.dispatchEvent(new CustomEvent('lg-list-item-click', {
        detail: {
          index: index,
          text: (el.textContent || '').trim(),
        },
        bubbles: true,
      }));
    });
  }

  function init(root) {
    root = root || document;
    var lists = root.querySelectorAll('.lg-list');
    for (var i = 0; i < lists.length; i++) {
      var items = lists[i].querySelectorAll('.lg-list__item--clickable');
      for (var j = 0; j < items.length; j++) bind(items[j], j);
    }
  }

  LG.list = { init: init };
})(window.LG = window.LG || {});

/**
 * 自动补全行为模块
 * 候选项来自容器 data-lg-options（JSON 数组字符串）；
 * 输入时过滤并渲染菜单（匹配片段以 <mark> 高亮），--open 展开；
 * 方向键移动 __item--active，Enter 选中回填输入框，Escape 或外部点击关闭。
 */
(function (LG) {
  'use strict';

  function parseOptions(root) {
    try {
      var raw = root.getAttribute('data-lg-options') || '[]';
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list.map(String) : [];
    } catch (e) {
      return [];
    }
  }

  function render(root, query) {
    var menu = root.querySelector('.lg-autocomplete__menu');
    if (!menu) return;
    var options = parseOptions(root);
    var q = (query || '').trim().toLowerCase();
    var matched = options.filter(function (opt) {
      return !q || opt.toLowerCase().indexOf(q) !== -1;
    });
    menu.innerHTML = '';
    for (var i = 0; i < matched.length; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-autocomplete__item';
      btn.setAttribute('data-lg-value', matched[i]);
      var opt = matched[i];
      var pos = q ? opt.toLowerCase().indexOf(q) : -1;
      if (pos !== -1) {
        btn.innerHTML = escapeHtml(opt.slice(0, pos)) +
          '<mark>' + escapeHtml(opt.slice(pos, pos + q.length)) + '</mark>' +
          escapeHtml(opt.slice(pos + q.length));
      } else {
        btn.textContent = opt;
      }
      menu.appendChild(btn);
    }
    root.classList.toggle('lg-autocomplete--open', matched.length > 0);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function close(root) {
    root.classList.remove('lg-autocomplete--open');
  }

  function bind(root) {
    if (root.__lgAutocompleteBound) return;
    root.__lgAutocompleteBound = true;
    var input = root.querySelector('.lg-autocomplete__input');
    var menu = root.querySelector('.lg-autocomplete__menu');
    if (!input || !menu) return;

    input.setAttribute('autocomplete', 'off');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'false');

    var syncExpanded = function () {
      input.setAttribute('aria-expanded', root.classList.contains('lg-autocomplete--open') ? 'true' : 'false');
    };

    input.addEventListener('input', function () {
      render(root, input.value);
      syncExpanded();
    });
    input.addEventListener('focus', function () {
      render(root, input.value);
      syncExpanded();
    });

    document.addEventListener('pointerdown', function (ev) {
      if (!root.contains(ev.target)) {
        close(root);
        syncExpanded();
      }
    });

    input.addEventListener('keydown', function (ev) {
      var items = menu.querySelectorAll('.lg-autocomplete__item');
      if (!items.length) return;
      var active = -1;
      for (var i = 0; i < items.length; i++) {
        if (items[i].classList.contains('lg-autocomplete__item--active')) active = i;
      }
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        var next = ev.key === 'ArrowDown'
          ? (active + 1) % items.length
          : (active - 1 + items.length) % items.length;
        for (var j = 0; j < items.length; j++) {
          items[j].classList.toggle('lg-autocomplete__item--active', j === next);
        }
      } else if (ev.key === 'Enter' && active !== -1) {
        ev.preventDefault();
        choose(root, items[active].getAttribute('data-lg-value'));
      } else if (ev.key === 'Escape') {
        close(root);
        syncExpanded();
      }
    });

    menu.addEventListener('click', function (ev) {
      var item = ev.target.closest('.lg-autocomplete__item');
      if (!item) return;
      choose(root, item.getAttribute('data-lg-value'));
    });
  }

  function choose(root, value) {
    var input = root.querySelector('.lg-autocomplete__input');
    if (input) input.value = value || '';
    close(root);
    root.dispatchEvent(new CustomEvent('lg-autocomplete-select', {
      detail: { value: value || '' },
      bubbles: true,
    }));
    if (input) input.focus();
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-autocomplete');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.autocomplete = { init: init };
})(window.LG = window.LG || {});

/**
 * 验证码输入行为模块
 * 每格仅容一枚字符：输入后自动跳下一格，退格在空格时回跳上一格，
 * 粘贴按字符顺序分发；全部填满时广播 lg-otp-complete（detail: { value }）。
 */
(function (LG) {
  'use strict';

  function cells(root) {
    var els = root.querySelectorAll('.lg-otp__cell');
    return Array.prototype.slice.call(els);
  }

  function valueOf(root) {
    var list = cells(root);
    var s = '';
    for (var i = 0; i < list.length; i++) s += list[i].value || '';
    return s;
  }

  function maybeComplete(root) {
    var list = cells(root);
    if (list.length && valueOf(root).length === list.length) {
      root.dispatchEvent(new CustomEvent('lg-otp-complete', {
        detail: { value: valueOf(root) },
        bubbles: true,
      }));
    }
  }

  function bind(root) {
    if (root.__lgOtpBound) return;
    root.__lgOtpBound = true;
    var list = cells(root);
    if (!list.length) return;

    for (var i = 0; i < list.length; i++) {
      (function (cell, index) {
        cell.setAttribute('inputmode', 'numeric');
        cell.setAttribute('maxlength', '1');
        cell.setAttribute('autocomplete', 'one-time-code');

        cell.addEventListener('input', function () {
          /* 仅保留末位字符，其余丢弃 */
          cell.value = (cell.value || '').slice(-1);
          if (cell.value && list[index + 1]) list[index + 1].focus();
          maybeComplete(root);
        });

        cell.addEventListener('keydown', function (ev) {
          if (ev.key === 'Backspace' && !cell.value && list[index - 1]) {
            ev.preventDefault();
            list[index - 1].value = '';
            list[index - 1].focus();
          } else if (ev.key === 'ArrowLeft' && list[index - 1]) {
            ev.preventDefault();
            list[index - 1].focus();
          } else if (ev.key === 'ArrowRight' && list[index + 1]) {
            ev.preventDefault();
            list[index + 1].focus();
          }
        });

        cell.addEventListener('paste', function (ev) {
          ev.preventDefault();
          var text = (ev.clipboardData ? ev.clipboardData.getData('text') : '') || '';
          var chars = text.replace(/\s/g, '').split('');
          for (var k = 0; k < chars.length && index + k < list.length; k++) {
            list[index + k].value = chars[k];
          }
          var next = Math.min(index + chars.length, list.length - 1);
          list[next].focus();
          maybeComplete(root);
        });
      })(list[i], i);
    }
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-otp');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.otp = { init: init };
})(window.LG = window.LG || {});

/**
 * 数字步进器行为模块
 * __step 按钮按 data-lg-step（dec/inc）与 input 的 min/max/step 调整数值；
 * 长按 500ms 后连发；输入框方向键同样增减；变更广播 lg-number-change。
 */
(function (LG) {
  'use strict';

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function bind(root) {
    if (root.__lgNumberBound) return;
    root.__lgNumberBound = true;
    var input = root.querySelector('.lg-number-input__value');
    var dec = root.querySelector('.lg-number-input__step[data-lg-step="dec"]');
    var inc = root.querySelector('.lg-number-input__step[data-lg-step="inc"]');
    if (!input) return;
    if (input.getAttribute('type') == null) input.setAttribute('type', 'number');

    var min = parseFloat(input.getAttribute('min'));
    var max = parseFloat(input.getAttribute('max'));
    var step = parseFloat(input.getAttribute('step'));
    if (!isFinite(min)) min = -Infinity;
    if (!isFinite(max)) max = Infinity;
    if (!isFinite(step) || step <= 0) step = 1;

    function current() {
      var v = parseFloat(input.value);
      return isFinite(v) ? v : min === -Infinity ? 0 : min;
    }

    function apply(next) {
      next = Math.round(next / step) * step;
      next = clamp(next, min, max);
      /* 消除浮点尾差 */
      next = parseFloat(next.toFixed(6));
      if (String(next) === input.value) return;
      input.value = String(next);
      if (dec) dec.disabled = next <= min;
      if (inc) inc.disabled = next >= max;
      root.dispatchEvent(new CustomEvent('lg-number-change', {
        detail: { value: next },
        bubbles: true,
      }));
    }

    function stepBy(dir) {
      apply(current() + dir * step);
    }

    /* 单击 + 长按连发 */
    function holdify(btn, dir) {
      if (!btn) return;
      var timer = null;
      var delay = null;
      var stop = function () {
        if (timer) clearInterval(timer);
        if (delay) clearTimeout(delay);
        timer = delay = null;
      };
      btn.addEventListener('pointerdown', function () {
        stepBy(dir);
        delay = setTimeout(function () {
          timer = setInterval(function () { stepBy(dir); }, 90);
        }, 500);
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('click', function (ev) {
        /* 键盘触发的 click 不重复 pointerdown 的首次步进 */
        if (ev.detail === 0) stepBy(dir);
      });
    }
    holdify(dec, -1);
    holdify(inc, 1);

    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowUp') { ev.preventDefault(); stepBy(1); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); stepBy(-1); }
    });
    input.addEventListener('change', function () { apply(current()); });

    apply(current());
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-number-input');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.numberInput = { init: init };
})(window.LG = window.LG || {});

/**
 * 警告条行为模块
 * 点击 __close 后附加隐藏动画类，动画结束移除节点并广播 lg-alert-close；
 * 减动效模式下直接移除。
 */
(function (LG) {
  'use strict';

  function init(root) {
    root = root || document;
    var closers = root.querySelectorAll('.lg-alert__close');
    for (var i = 0; i < closers.length; i++) {
      (function (btn) {
        if (btn.__lgAlertBound) return;
        btn.__lgAlertBound = true;
        btn.addEventListener('click', function () {
          var alert = btn.closest('.lg-alert');
          if (!alert) return;
          var finish = function () {
            alert.dispatchEvent(new CustomEvent('lg-alert-close', { bubbles: true }));
            if (alert.parentNode) alert.parentNode.removeChild(alert);
          };
          if (LG.spring && LG.spring.isReduced()) {
            finish();
            return;
          }
          alert.classList.add('lg-alert--hiding');
          alert.addEventListener('animationend', finish, { once: true });
          setTimeout(finish, 500);
        });
      })(closers[i]);
    }
  }

  LG.alert = { init: init };
})(window.LG = window.LG || {});

/**
 * 轮播行为模块
 * 箭头与圆点切换幻灯片：轨道以 translateX 平移，圆点同步 __dot--active；
 * data-lg-loop="false" 时到头回弹；支持指针拖拽滑动切换。
 * 切换广播 lg-carousel-change（detail: { index }）。
 */
(function (LG) {
  'use strict';

  function bind(root) {
    if (root.__lgCarouselBound) return;
    root.__lgCarouselBound = true;
    var track = root.querySelector('.lg-carousel__track');
    if (!track) return;
    var slides = track.querySelectorAll('.lg-carousel__slide');
    if (!slides.length) return;
    var loop = root.getAttribute('data-lg-loop') !== 'false';
    var index = 0;

    var dotsWrap = root.querySelector('.lg-carousel__dots');
    var dots = [];
    if (!dotsWrap) {
      dotsWrap = document.createElement('div');
      dotsWrap.className = 'lg-carousel__dots';
      root.appendChild(dotsWrap);
    }
    if (!dotsWrap.children.length) {
      for (var d = 0; d < slides.length; d++) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'lg-carousel__dot';
        dot.setAttribute('aria-label', '第 ' + (d + 1) + ' 张');
        dotsWrap.appendChild(dot);
      }
    }
    dots = Array.prototype.slice.call(dotsWrap.querySelectorAll('.lg-carousel__dot'));

    function render() {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('lg-carousel__dot--active', i === index);
      }
    }

    function go(next) {
      if (next < 0 || next >= slides.length) {
        if (!loop) {
          /* 到头回弹：先弹到边界再返回 */
          if (LG.spring && !LG.spring.isReduced()) {
            track.animate([
              { transform: 'translateX(' + (-index * 100) + '%)' },
              { transform: 'translateX(' + (-index * 100 + (next < 0 ? 6 : -6)) + '%)' },
              { transform: 'translateX(' + (-index * 100) + '%)' },
            ], { duration: 320, easing: 'ease-out' });
          }
          return;
        }
        next = (next + slides.length) % slides.length;
      }
      if (next === index) return;
      index = next;
      render();
      root.dispatchEvent(new CustomEvent('lg-carousel-change', {
        detail: { index: index },
        bubbles: true,
      }));
    }

    var prev = root.querySelector('.lg-carousel__nav--prev');
    var nextBtn = root.querySelector('.lg-carousel__nav--next');
    if (prev) prev.addEventListener('click', function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); });
    for (var i = 0; i < dots.length; i++) {
      (function (dot, idx) {
        dot.addEventListener('click', function () { go(idx); });
      })(dots[i], i);
    }

    /* 指针拖拽：水平位移超过阈值切换 */
    var startX = null;
    track.addEventListener('pointerdown', function (ev) {
      startX = ev.clientX;
    });
    track.addEventListener('pointerup', function (ev) {
      if (startX == null) return;
      var dx = ev.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 48) return;
      go(dx < 0 ? index + 1 : index - 1);
    });
    track.addEventListener('pointercancel', function () { startX = null; });

    render();
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-carousel');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.carousel = { init: init };
})(window.LG = window.LG || {});

/**
 * 3D 倾斜行为模块（opt-in：[data-lg-tilt]）
 * 指针在元素上移动时按偏移量计算 rotateX/rotateY（上限约 6 度），
 * 离开时以过渡回正；减动效模式下不倾斜。
 * card.css 中 .lg-card--tilt 的注释即指向本模块。
 */
(function (LG) {
  'use strict';

  var MAX_DEG = 6;

  function bind(el) {
    if (el.__lgTiltBound) return;
    el.__lgTiltBound = true;

    el.addEventListener('pointermove', function (ev) {
      if (LG.spring && LG.spring.isReduced()) return;
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = (ev.clientX - rect.left) / rect.width - 0.5;
      var py = (ev.clientY - rect.top) / rect.height - 0.5;
      el.style.transition = 'transform 80ms linear';
      el.style.transform =
        'perspective(700px) rotateX(' + (-py * MAX_DEG * 2).toFixed(2) + 'deg)' +
        ' rotateY(' + (px * MAX_DEG * 2).toFixed(2) + 'deg)';
    });

    var reset = function () {
      el.style.transition = 'transform 420ms cubic-bezier(0.22, 1.4, 0.36, 1)';
      el.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
    };
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointercancel', reset);
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-lg-tilt]');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.tilt = { init: init };
})(window.LG = window.LG || {});

/**
 * liquid-glass-ui 入口
 * 汇总初始化：主题 → 光源跟随 → 弹簧按压 → 各组件行为。
 * 自动初始化：脚本加载时若 DOM 已就绪立即执行，否则等待 DOMContentLoaded。
 * 也可手动调用 LiquidGlass.init(container) 对局部容器初始化（幂等，可重复调用）。
 *
 * 对外 API：
 *   window.LiquidGlass.version  版本号
 *   window.LiquidGlass.init()   初始化/重新初始化
 *   window.LG.toast.show()      手动弹出通知
 *   window.LG.modal.open()      手动打开弹窗
 */

/* ESM 入口依赖：副作用引入各行为模块（build.mjs 拼接时自动剥离这些行） */

























(function (LG) {
  'use strict';

  var version = '1.1.0';

  var MODULES = [
    'theme',         // 主题与减动效标记（需最先，决定后续动效开关）
    'lightSource',   // 光源跟随
    'navbar',        // 导航栏滚动加浓与移动菜单、底部标签栏
    'tabs',
    'segmented',
    'switch',
    'slider',
    'modal',
    'sheet',
    'toast',
    'button',        // 加载态按钮
    'accordion',     // 折叠面板
    'chip',          // 标签关闭
    'dropdown',      // 下拉菜单
    'pagination',    // 分页
    'rating',        // 评分
    'snippet',       // 代码复制
    'list',          // 列表键盘可达性
    'autocomplete',  // 自动补全
    'otp',           // 验证码输入
    'numberInput',   // 数字步进器
    'alert',         // 警告条关闭
    'carousel',      // 轮播
    'tilt',          // 卡片 3D 倾斜
  ];

  /** 对交互玻璃元素附加按压回弹（opt-in：[data-lg-press]） */
  function pressifyGlass(root) {
    var els = root.querySelectorAll('[data-lg-press]');
    for (var i = 0; i < els.length; i++) {
      if (LG.spring) LG.spring.pressify(els[i]);
    }
  }

  function init(root) {
    root = root || document;
    for (var i = 0; i < MODULES.length; i++) {
      var mod = LG[MODULES[i]];
      if (mod && typeof mod.init === 'function') {
        try {
          mod.init(root);
        } catch (err) {
          console.error('[liquid-glass] 模块 ' + MODULES[i] + ' 初始化失败', err);
        }
      }
    }
    pressifyGlass(root);
  }

  LG.version = version;
  LG.init = init;

  /* 自动初始化 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }

  window.LiquidGlass = {
    version: version,
    init: init,
  };
})(window.LG = window.LG || {});
const version = window.LG.version;
const init = window.LG.init;
window.LiquidGlass;
