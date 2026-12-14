/**
 * 滑块行为模块
 * 原生 input[type=range] 负责交互（鼠标拖拽、触控、键盘方向键），
 * 本模块同步液轨填充宽度、拨头位置与 .lg-slider__value 数值文本。
 */
(function (LG) {
  'use strict';

  function percent(input) {
    var min = parseFloat(input.min || '0');
    var max = parseFloat(input.max || '100');
    var val = parseFloat(input.value || '0');
    if (max === min) return 0;
    return ((val - min) / (max - min)) * 100;
  }

  function sync(group) {
    var input = group.querySelector('.lg-slider__input');
    if (!input) return;
    var pct = percent(input);
    var fill = group.querySelector('.lg-slider__fill');
    var thumb = group.querySelector('.lg-slider__thumb');
    var valueEl = group.querySelector('.lg-slider__value');
    if (fill) fill.style.width = pct + '%';
    if (thumb) thumb.style.left = pct + '%';
    if (valueEl) {
      var unit = input.getAttribute('data-unit') || '';
      valueEl.textContent = input.value + unit;
    }
  }

  function bind(group) {
    if (group.__lgSliderBound) return;
    group.__lgSliderBound = true;
    var input = group.querySelector('.lg-slider__input');
    if (!input) return;
    if (input.max == null || input.max === '') input.max = '100';
    if (input.min == null || input.min === '') input.min = '0';
    if (input.step == null || input.step === '') input.step = '1';

    input.addEventListener('input', function () {
      sync(group);
      group.dispatchEvent(new CustomEvent('lg-slider-change', {
        detail: { value: input.value },
        bubbles: true,
      }));
    });
    sync(group);
  }

  function init(root) {
    root = root || document;
    var groups = root.querySelectorAll('.lg-slider');
    for (var i = 0; i < groups.length; i++) bind(groups[i]);
  }

  LG.slider = { init: init };
})(window.LG = window.LG || {});