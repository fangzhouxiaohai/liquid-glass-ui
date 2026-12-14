/**
 * 分段控制行为模块
 * 点击 .lg-segmented__option 切换 aria-pressed 与 --active 类，
 * 玻璃指示块 .lg-segmented__indicator 弹簧滑动至目标段。
 */
(function (LG) {
  'use strict';

  var SPRING = 'cubic-bezier(0.22, 1.4, 0.36, 1)';

  function moveIndicator(indicator, option, animated) {
    if (!indicator || !option) return;
    var left = option.offsetLeft;
    var width = option.offsetWidth;
    var prevTransform = indicator.style.transform || 'translateX(0px)';
    indicator.style.width = width + 'px';
    indicator.style.transform = 'translateX(' + left + 'px)';
    if (animated && LG.spring && !LG.spring.isReduced()) {
      LG.spring.animate(indicator, [
        { transform: prevTransform },
        { transform: 'translateX(' + left + 'px)' },
      ], { duration: 420, easing: SPRING });
    }
  }

  function activate(group, option, animated) {
    var options = group.querySelectorAll('.lg-segmented__option');
    for (var i = 0; i < options.length; i++) {
      var active = options[i] === option;
      options[i].classList.toggle('lg-segmented__option--active', active);
      options[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    moveIndicator(group.querySelector('.lg-segmented__indicator'), option, animated);
    group.dispatchEvent(new CustomEvent('lg-segmented-change', {
      detail: { value: option.getAttribute('data-value') || option.textContent.trim(), option: option },
      bubbles: true,
    }));
  }

  function bindGroup(group) {
    if (group.__lgSegmentedBound) return;
    group.__lgSegmentedBound = true;

    var options = group.querySelectorAll('.lg-segmented__option');
    if (!options.length) return;

    var activeOption = null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].getAttribute('aria-pressed') === 'true' ||
          options[i].classList.contains('lg-segmented__option--active')) {
        activeOption = options[i];
      }
    }
    if (!activeOption) activeOption = options[0];
    activate(group, activeOption, false);

    group.addEventListener('click', function (e) {
      var option = e.target.closest('.lg-segmented__option');
      if (!option || !group.contains(option)) return;
      if (option.classList.contains('lg-segmented__option--active')) return;
      activate(group, option, true);
    });
  }

  function init(root) {
    root = root || document;
    var groups = root.querySelectorAll('.lg-segmented');
    for (var i = 0; i < groups.length; i++) bindGroup(groups[i]);
  }

  LG.segmented = { init: init };
})(window.LG = window.LG || {});