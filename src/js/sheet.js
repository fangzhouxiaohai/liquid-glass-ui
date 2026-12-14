/**
 * 底部抽屉行为模块
 * [data-lg-sheet-open="选择器"] 打开抽屉；
 * 关闭途径：点击遮罩、[data-lg-sheet-close]、ESC 键、拖拽指示条下滑。
 */
(function (LG) {
  'use strict';

  var activeSheet = null;

  function lockScroll(locked) {
    document.body.style.overflow = locked ? 'hidden' : '';
  }

  function open(sheet) {
    if (!sheet || sheet.dataset.open === 'true') return;
    sheet.__lgPrevFocus = document.activeElement;
    sheet.dataset.open = 'true';
    lockScroll(true);
    activeSheet = sheet;
    sheet.dispatchEvent(new CustomEvent('lg-sheet-open', { bubbles: true }));
  }

  function close(sheet) {
    if (!sheet || sheet.dataset.open !== 'true') return;
    sheet.dataset.open = 'false';
    if (activeSheet === sheet) activeSheet = null;
    lockScroll(false);
    if (sheet.__lgPrevFocus && typeof sheet.__lgPrevFocus.focus === 'function') {
      sheet.__lgPrevFocus.focus({ preventScroll: true });
    }
    sheet.dispatchEvent(new CustomEvent('lg-sheet-close', { bubbles: true }));
  }

  /** 拖拽指示条：下滑超过阈值关闭抽屉（触控与鼠标通用） */
  function bindGrabber(sheet) {
    var grabber = sheet.querySelector('.lg-sheet__grabber');
    var panel = sheet.querySelector('.lg-sheet__panel');
    if (!grabber || !panel) return;
    var startY = null;
    var currentDy = 0;

    grabber.addEventListener('pointerdown', function (e) {
      startY = e.clientY;
      currentDy = 0;
      panel.style.transition = 'none';
      grabber.setPointerCapture(e.pointerId);
    });
    grabber.addEventListener('pointermove', function (e) {
      if (startY == null) return;
      currentDy = Math.max(0, e.clientY - startY);
      panel.style.transform = 'translateY(' + currentDy + 'px)';
    });
    var finish = function () {
      if (startY == null) return;
      startY = null;
      panel.style.transition = '';
      panel.style.transform = '';
      if (currentDy > 90) close(sheet);
      currentDy = 0;
    };
    grabber.addEventListener('pointerup', finish);
    grabber.addEventListener('pointercancel', finish);
  }

  function bindSheet(sheet) {
    if (sheet.__lgSheetBound) return;
    sheet.__lgSheetBound = true;

    sheet.addEventListener('click', function (e) {
      if (e.target.closest('[data-lg-sheet-close]')) {
        close(sheet);
        return;
      }
      if (e.target.closest('.lg-sheet__panel')) return;
      close(sheet); /* 点击遮罩区域 */
    });

    bindGrabber(sheet);
  }

  function init(root) {
    root = root || document;

    var sheets = root.querySelectorAll('.lg-sheet');
    for (var i = 0; i < sheets.length; i++) bindSheet(sheets[i]);

    var openers = root.querySelectorAll('[data-lg-sheet-open]');
    for (var j = 0; j < openers.length; j++) {
      if (openers[j].__lgSheetOpenBound) continue;
      openers[j].__lgSheetOpenBound = true;
      openers[j].addEventListener('click', function () {
        var sel = this.getAttribute('data-lg-sheet-open');
        var sheet = sel && sel !== '' ? document.querySelector(sel) : null;
        if (!sheet) sheet = document.querySelectorAll('.lg-sheet')[0] || null;
        open(sheet);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activeSheet) close(activeSheet);
    });
  }

  LG.sheet = { init: init, open: open, close: close };
})(window.LG = window.LG || {});