/**
 * 弹簧动效引擎（核心模块）
 * 提供 WAAPI 弹簧动画封装与减动效状态查询。
 * 减动效双通道：根节点 [data-lg-reduced="true"] 标记或系统 prefers-reduced-motion，
 * 任一生效时动画直接落到终态，不播放过程。
 */
(function (LG) {
  'use strict';

  var reducedQuery = null;
  try {
    reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch (e) {
    reducedQuery = null;
  }

  /** 当前是否处于减动效模式 */
  function isReduced() {
    if (document.documentElement.dataset.lgReduced === 'true') return true;
    return !!(reducedQuery && reducedQuery.matches);
  }

  /**
   * WAAPI 弹簧动画封装
   * @param {Element} el 目标元素
   * @param {Array} keyframes 关键帧数组
   * @param {Object} opts { duration, easing, fill }
   * @returns {Animation|null} 减动效模式下返回 null（调用方需自行落终态）
   */
  function animate(el, keyframes, opts) {
    opts = opts || {};
    if (!el || typeof el.animate !== 'function' || isReduced()) return null;
    var anim = el.animate(keyframes, {
      duration: opts.duration != null ? opts.duration : 340,
      easing: opts.easing || 'cubic-bezier(0.22, 1.4, 0.36, 1)',
      fill: opts.fill || 'none',
    });
    return anim;
  }

  /**
   * 按压回弹：pointerdown 轻微压缩，抬起时弹簧过冲回弹。
   * 用于未自带 :active 压缩样式的元素（卡片、玻璃块等）。
   */
  function pressify(el) {
    if (!el || el.__lgPressified) return;
    el.__lgPressified = true;
    el.addEventListener('pointerdown', function () {
      if (isReduced()) return;
      animate(el, [
        { transform: 'scale(1)' },
        { transform: 'scale(0.97)' },
      ], { duration: 120, easing: 'ease-out' });
    });
    var release = function () {
      if (isReduced()) return;
      animate(el, [
        { transform: 'scale(0.97)' },
        { transform: 'scale(1.012)' },
        { transform: 'scale(1)' },
      ], { duration: 420, easing: 'cubic-bezier(0.22, 1.4, 0.36, 1)' });
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  LG.spring = {
    isReduced: isReduced,
    animate: animate,
    pressify: pressify,
  };
})(window.LG = window.LG || {});