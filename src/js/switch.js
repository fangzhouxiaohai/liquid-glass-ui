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