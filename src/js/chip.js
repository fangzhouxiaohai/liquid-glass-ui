/**
 * 标签行为模块
 * 点击 __close 后为标签附加移除动画类，动画结束移除节点并广播 lg-chip-remove；
 * 减动效模式下直接移除，不播放过程。
 */
(function (LG) {
  'use strict';

  function remove(chip) {
    var finish = function () {
      chip.dispatchEvent(new CustomEvent('lg-chip-remove', { bubbles: true }));
      if (chip.parentNode) chip.parentNode.removeChild(chip);
    };
    if (LG.spring && LG.spring.isReduced()) {
      finish();
      return;
    }
    chip.classList.add('lg-chip--removing');
    chip.addEventListener('animationend', finish, { once: true });
    /* 兜底：动画事件缺失时超时移除 */
    setTimeout(finish, 400);
  }

  function init(root) {
    root = root || document;
    var closers = root.querySelectorAll('.lg-chip__close');
    for (var i = 0; i < closers.length; i++) {
      (function (btn) {
        if (btn.__lgChipBound) return;
        btn.__lgChipBound = true;
        btn.addEventListener('click', function () {
          var chip = btn.closest('.lg-chip');
          if (chip) remove(chip);
        });
      })(closers[i]);
    }
  }

  LG.chip = { init: init };
})(window.LG = window.LG || {});