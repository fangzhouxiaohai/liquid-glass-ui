/**
 * 代码片段行为模块
 * 点击 __copy 复制 __code 文本：优先 navigator.clipboard，
 * 不可用时回退 textarea + execCommand；成功后按钮短暂显示“已复制”。
 */
(function (LG) {
  'use strict';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(ta);
    });
  }

  function bind(root) {
    if (root.__lgSnippetBound) return;
    root.__lgSnippetBound = true;
    var btn = root.querySelector('.lg-snippet__copy');
    var code = root.querySelector('.lg-snippet__code');
    if (!btn || !code) return;
    var original = btn.textContent;
    var revertTimer = null;

    btn.addEventListener('click', function () {
      copyText(code.textContent || '').then(function () {
        btn.textContent = '已复制';
        btn.classList.add('lg-snippet__copy--done');
        if (revertTimer) clearTimeout(revertTimer);
        revertTimer = setTimeout(function () {
          btn.textContent = original;
          btn.classList.remove('lg-snippet__copy--done');
        }, 1600);
        root.dispatchEvent(new CustomEvent('lg-snippet-copy', { bubbles: true }));
      }).catch(function () {
        btn.textContent = '复制失败';
        if (revertTimer) clearTimeout(revertTimer);
        revertTimer = setTimeout(function () { btn.textContent = original; }, 1600);
      });
    });
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-snippet');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.snippet = { init: init };
})(window.LG = window.LG || {});