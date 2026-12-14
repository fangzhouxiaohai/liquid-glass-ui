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