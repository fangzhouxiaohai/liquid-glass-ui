/**
 * 按钮行为模块
 * [data-lg-loading-demo] 点击后进入加载态（文字隐去、中心旋转环），
 * 约 1.8 秒后自动还原；加载期间重复点击忽略。
 * 加载时长可用 data-lg-loading-duration 覆盖（毫秒）。
 */
(function (LG) {
  'use strict';

  var DEFAULT_DURATION = 1800;

  function startLoading(btn) {
    if (btn.classList.contains('lg-button--loading')) return;
    var duration = parseInt(btn.getAttribute('data-lg-loading-duration'), 10);
    if (!(duration > 0)) duration = DEFAULT_DURATION;

    btn.classList.add('lg-button--loading');
    btn.setAttribute('aria-busy', 'true');
    btn.dispatchEvent(new CustomEvent('lg-loading-start', { bubbles: true }));

    setTimeout(function () {
      btn.classList.remove('lg-button--loading');
      btn.setAttribute('aria-busy', 'false');
      btn.dispatchEvent(new CustomEvent('lg-loading-end', { bubbles: true }));
    }, duration);
  }

  function init(root) {
    root = root || document;
    var demos = root.querySelectorAll('[data-lg-loading-demo]');
    for (var i = 0; i < demos.length; i++) {
      if (demos[i].__lgLoadingDemoBound) continue;
      demos[i].__lgLoadingDemoBound = true;
      demos[i].addEventListener('click', function () {
        startLoading(this);
      });
    }
  }

  LG.button = { init: init, startLoading: startLoading };
})(window.LG = window.LG || {});