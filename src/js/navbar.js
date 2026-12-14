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