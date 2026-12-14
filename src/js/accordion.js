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