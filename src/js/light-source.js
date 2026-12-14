/**
 * 光源跟随模块（核心模块）
 * 为带 [data-lg-light] 标记的玻璃元素更新镜面高光坐标：
 *  - PC：pointermove 按指针在元素内的相对位置写入 --lg-light-x / --lg-light-y
 *  - 移动端：deviceorientation 陀螺仪倾角映射光源方向（iOS 需用户手势授权，静默处理）
 * 写入的是内联样式，优先级高于 :root 令牌默认值。
 */
(function (LG) {
  'use strict';

  var rafPending = null;
  var pendingEvents = [];

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /** 将事件批次写入对应元素的光源坐标 */
  function flush() {
    rafPending = null;
    var batch = pendingEvents;
    pendingEvents = [];
    for (var i = 0; i < batch.length; i++) {
      var item = batch[i];
      var el = item.el;
      var rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      var x = clamp(((item.clientX - rect.left) / rect.width) * 100, -20, 120);
      var y = clamp(((item.clientY - rect.top) / rect.height) * 100, -20, 120);
      el.style.setProperty('--lg-light-x', x.toFixed(1) + '%');
      el.style.setProperty('--lg-light-y', y.toFixed(1) + '%');
    }
  }

  function onPointerMove(e) {
    var el = e.currentTarget;
    pendingEvents.push({ el: el, clientX: e.clientX, clientY: e.clientY });
    if (rafPending == null) {
      rafPending = window.requestAnimationFrame(flush);
    }
  }

  /** 陀螺仪：gamma 左右倾角映射横向光源，beta 前后倾角映射纵向光源 */
  function onDeviceOrientation(e) {
    if (e.gamma == null && e.beta == null) return;
    var gamma = clamp(e.gamma || 0, -45, 45);
    var beta = clamp((e.beta == null ? 45 : e.beta) - 45, -45, 45);
    var x = clamp(50 + gamma * 1.6, 0, 100);
    var y = clamp(20 + beta * 1.2, -20, 80);
    var els = document.querySelectorAll('[data-lg-light]');
    for (var i = 0; i < els.length; i++) {
      els[i].style.setProperty('--lg-light-x', x.toFixed(1) + '%');
      els[i].style.setProperty('--lg-light-y', y.toFixed(1) + '%');
    }
  }

  /** iOS 13+ 陀螺仪需要用户手势内请求授权，失败或不需要时静默跳过 */
  function requestGyroPermission() {
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().then(function (state) {
        if (state === 'granted') {
          window.addEventListener('deviceorientation', onDeviceOrientation);
        }
      }).catch(function () { /* 用户拒绝或不可用，保持默认光源 */ });
    }
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('[data-lg-light]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.__lgLightBound) continue;
      el.__lgLightBound = true;
      el.addEventListener('pointermove', onPointerMove);
    }
    // 非 iOS 权限模型直接监听；iOS 在首次触摸时再请求授权
    var DOE = window.DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', onDeviceOrientation);
    } else if (!window.__lgGyroGestureBound) {
      window.__lgGyroGestureBound = true;
      window.addEventListener('touchend', function onTouch() {
        window.removeEventListener('touchend', onTouch);
        requestGyroPermission();
      }, { once: true });
    }
  }

  LG.lightSource = { init: init };
})(window.LG = window.LG || {});