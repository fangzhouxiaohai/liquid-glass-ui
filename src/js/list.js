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