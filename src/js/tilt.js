/**
 * 3D 倾斜行为模块（opt-in：[data-lg-tilt]）
 * 指针在元素上移动时按偏移量计算 rotateX/rotateY（上限约 6 度），
 * 离开时以过渡回正；减动效模式下不倾斜。
 * card.css 中 .lg-card--tilt 的注释即指向本模块。
 */
(function (LG) {
  'use strict';

  var MAX_DEG = 6;

  function bind(el) {
    if (el.__lgTiltBound) return;
    el.__lgTiltBound = true;

    el.addEventListener('pointermove', function (ev) {
      if (LG.spring && LG.spring.isReduced()) return;
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = (ev.clientX - rect.left) / rect.width - 0.5;
      var py = (ev.clientY - rect.top) / rect.height - 0.5;
      el.style.transition = 'transform 80ms linear';
      el.style.transform =
        'perspective(700px) rotateX(' + (-py * MAX_DEG * 2).toFixed(2) + 'deg)' +
        ' rotateY(' + (px * MAX_DEG * 2).toFixed(2) + 'deg)';
    });

    var reset = function () {
      el.style.transition = 'transform 420ms cubic-bezier(0.22, 1.4, 0.36, 1)';
      el.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
    };
    el.addEventListener('pointerleave', reset);
    el.addEventListener('pointercancel', reset);
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-lg-tilt]');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.tilt = { init: init };
})(window.LG = window.LG || {});