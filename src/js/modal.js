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