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