/**
 * 数字步进器行为模块
 * __step 按钮按 data-lg-step（dec/inc）与 input 的 min/max/step 调整数值；
 * 长按 500ms 后连发；输入框方向键同样增减；变更广播 lg-number-change。
 */
(function (LG) {
  'use strict';

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function bind(root) {
    if (root.__lgNumberBound) return;
    root.__lgNumberBound = true;
    var input = root.querySelector('.lg-number-input__value');
    var dec = root.querySelector('.lg-number-input__step[data-lg-step="dec"]');
    var inc = root.querySelector('.lg-number-input__step[data-lg-step="inc"]');
    if (!input) return;
    if (input.getAttribute('type') == null) input.setAttribute('type', 'number');

    var min = parseFloat(input.getAttribute('min'));
    var max = parseFloat(input.getAttribute('max'));
    var step = parseFloat(input.getAttribute('step'));
    if (!isFinite(min)) min = -Infinity;
    if (!isFinite(max)) max = Infinity;
    if (!isFinite(step) || step <= 0) step = 1;

    function current() {
      var v = parseFloat(input.value);
      return isFinite(v) ? v : min === -Infinity ? 0 : min;
    }

    function apply(next) {
      next = Math.round(next / step) * step;
      next = clamp(next, min, max);
      /* 消除浮点尾差 */
      next = parseFloat(next.toFixed(6));
      if (String(next) === input.value) return;
      input.value = String(next);
      if (dec) dec.disabled = next <= min;
      if (inc) inc.disabled = next >= max;
      root.dispatchEvent(new CustomEvent('lg-number-change', {
        detail: { value: next },
        bubbles: true,
      }));
    }

    function stepBy(dir) {
      apply(current() + dir * step);
    }

    /* 单击 + 长按连发 */
    function holdify(btn, dir) {
      if (!btn) return;
      var timer = null;
      var delay = null;
      var stop = function () {
        if (timer) clearInterval(timer);
        if (delay) clearTimeout(delay);
        timer = delay = null;
      };
      btn.addEventListener('pointerdown', function () {
        stepBy(dir);
        delay = setTimeout(function () {
          timer = setInterval(function () { stepBy(dir); }, 90);
        }, 500);
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('click', function (ev) {
        /* 键盘触发的 click 不重复 pointerdown 的首次步进 */
        if (ev.detail === 0) stepBy(dir);
      });
    }
    holdify(dec, -1);
    holdify(inc, 1);

    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowUp') { ev.preventDefault(); stepBy(1); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); stepBy(-1); }
    });
    input.addEventListener('change', function () { apply(current()); });

    apply(current());
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-number-input');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.numberInput = { init: init };
})(window.LG = window.LG || {});