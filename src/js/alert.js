/**
 * 警告条行为模块
 * 点击 __close 后附加隐藏动画类，动画结束移除节点并广播 lg-alert-close；
 * 减动效模式下直接移除。
 */
(function (LG) {
  'use strict';

  function init(root) {
    root = root || document;
    var closers = root.querySelectorAll('.lg-alert__close');
    for (var i = 0; i < closers.length; i++) {
      (function (btn) {
        if (btn.__lgAlertBound) return;
        btn.__lgAlertBound = true;
        btn.addEventListener('click', function () {
          var alert = btn.closest('.lg-alert');
          if (!alert) return;
          var finish = function () {
            alert.dispatchEvent(new CustomEvent('lg-alert-close', { bubbles: true }));
            if (alert.parentNode) alert.parentNode.removeChild(alert);
          };
          if (LG.spring && LG.spring.isReduced()) {
            finish();
            return;
          }
          alert.classList.add('lg-alert--hiding');
          alert.addEventListener('animationend', finish, { once: true });
          setTimeout(finish, 500);
        });
      })(closers[i]);
    }
  }

  LG.alert = { init: init };
})(window.LG = window.LG || {});