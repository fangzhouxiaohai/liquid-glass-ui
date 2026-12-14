/**
 * 验证码输入行为模块
 * 每格仅容一枚字符：输入后自动跳下一格，退格在空格时回跳上一格，
 * 粘贴按字符顺序分发；全部填满时广播 lg-otp-complete（detail: { value }）。
 */
(function (LG) {
  'use strict';

  function cells(root) {
    var els = root.querySelectorAll('.lg-otp__cell');
    return Array.prototype.slice.call(els);
  }

  function valueOf(root) {
    var list = cells(root);
    var s = '';
    for (var i = 0; i < list.length; i++) s += list[i].value || '';
    return s;
  }

  function maybeComplete(root) {
    var list = cells(root);
    if (list.length && valueOf(root).length === list.length) {
      root.dispatchEvent(new CustomEvent('lg-otp-complete', {
        detail: { value: valueOf(root) },
        bubbles: true,
      }));
    }
  }

  function bind(root) {
    if (root.__lgOtpBound) return;
    root.__lgOtpBound = true;
    var list = cells(root);
    if (!list.length) return;

    for (var i = 0; i < list.length; i++) {
      (function (cell, index) {
        cell.setAttribute('inputmode', 'numeric');
        cell.setAttribute('maxlength', '1');
        cell.setAttribute('autocomplete', 'one-time-code');

        cell.addEventListener('input', function () {
          /* 仅保留末位字符，其余丢弃 */
          cell.value = (cell.value || '').slice(-1);
          if (cell.value && list[index + 1]) list[index + 1].focus();
          maybeComplete(root);
        });

        cell.addEventListener('keydown', function (ev) {
          if (ev.key === 'Backspace' && !cell.value && list[index - 1]) {
            ev.preventDefault();
            list[index - 1].value = '';
            list[index - 1].focus();
          } else if (ev.key === 'ArrowLeft' && list[index - 1]) {
            ev.preventDefault();
            list[index - 1].focus();
          } else if (ev.key === 'ArrowRight' && list[index + 1]) {
            ev.preventDefault();
            list[index + 1].focus();
          }
        });

        cell.addEventListener('paste', function (ev) {
          ev.preventDefault();
          var text = (ev.clipboardData ? ev.clipboardData.getData('text') : '') || '';
          var chars = text.replace(/\s/g, '').split('');
          for (var k = 0; k < chars.length && index + k < list.length; k++) {
            list[index + k].value = chars[k];
          }
          var next = Math.min(index + chars.length, list.length - 1);
          list[next].focus();
          maybeComplete(root);
        });
      })(list[i], i);
    }
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-otp');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.otp = { init: init };
})(window.LG = window.LG || {});