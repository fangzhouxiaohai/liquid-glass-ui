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