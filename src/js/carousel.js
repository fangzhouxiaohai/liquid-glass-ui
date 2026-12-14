/**
 * 轮播行为模块
 * 箭头与圆点切换幻灯片：轨道以 translateX 平移，圆点同步 __dot--active；
 * data-lg-loop="false" 时到头回弹；支持指针拖拽滑动切换。
 * 切换广播 lg-carousel-change（detail: { index }）。
 */
(function (LG) {
  'use strict';

  function bind(root) {
    if (root.__lgCarouselBound) return;
    root.__lgCarouselBound = true;
    var track = root.querySelector('.lg-carousel__track');
    if (!track) return;
    var slides = track.querySelectorAll('.lg-carousel__slide');
    if (!slides.length) return;
    var loop = root.getAttribute('data-lg-loop') !== 'false';
    var index = 0;

    var dotsWrap = root.querySelector('.lg-carousel__dots');
    var dots = [];
    if (!dotsWrap) {
      dotsWrap = document.createElement('div');
      dotsWrap.className = 'lg-carousel__dots';
      root.appendChild(dotsWrap);
    }
    if (!dotsWrap.children.length) {
      for (var d = 0; d < slides.length; d++) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'lg-carousel__dot';
        dot.setAttribute('aria-label', '第 ' + (d + 1) + ' 张');
        dotsWrap.appendChild(dot);
      }
    }
    dots = Array.prototype.slice.call(dotsWrap.querySelectorAll('.lg-carousel__dot'));

    function render() {
      track.style.transform = 'translateX(' + (-index * 100) + '%)';
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('lg-carousel__dot--active', i === index);
      }
    }

    function go(next) {
      if (next < 0 || next >= slides.length) {
        if (!loop) {
          /* 到头回弹：先弹到边界再返回 */
          if (LG.spring && !LG.spring.isReduced()) {
            track.animate([
              { transform: 'translateX(' + (-index * 100) + '%)' },
              { transform: 'translateX(' + (-index * 100 + (next < 0 ? 6 : -6)) + '%)' },
              { transform: 'translateX(' + (-index * 100) + '%)' },
            ], { duration: 320, easing: 'ease-out' });
          }
          return;
        }
        next = (next + slides.length) % slides.length;
      }
      if (next === index) return;
      index = next;
      render();
      root.dispatchEvent(new CustomEvent('lg-carousel-change', {
        detail: { index: index },
        bubbles: true,
      }));
    }

    var prev = root.querySelector('.lg-carousel__nav--prev');
    var nextBtn = root.querySelector('.lg-carousel__nav--next');
    if (prev) prev.addEventListener('click', function () { go(index - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(index + 1); });
    for (var i = 0; i < dots.length; i++) {
      (function (dot, idx) {
        dot.addEventListener('click', function () { go(idx); });
      })(dots[i], i);
    }

    /* 指针拖拽：水平位移超过阈值切换 */
    var startX = null;
    track.addEventListener('pointerdown', function (ev) {
      startX = ev.clientX;
    });
    track.addEventListener('pointerup', function (ev) {
      if (startX == null) return;
      var dx = ev.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 48) return;
      go(dx < 0 ? index + 1 : index - 1);
    });
    track.addEventListener('pointercancel', function () { startX = null; });

    render();
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-carousel');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.carousel = { init: init };
})(window.LG = window.LG || {});