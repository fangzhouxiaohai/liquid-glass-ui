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