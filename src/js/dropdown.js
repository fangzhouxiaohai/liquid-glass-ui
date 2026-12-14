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