/**
 * Toast 通知模块
 * LG.toast.show({ title, desc, type, duration }) 向 .lg-toast-stack 注入玻璃通知，
 * 到期自动播放退场动画并移除；超过上限时挤掉最旧一条。
 * [data-lg-toast-demo] 按钮点击触发演示通知（属性值可选 "标题|描述"）。
 */
(function (LG) {
  'use strict';

  var MAX_STACK = 4;
  var DEFAULT_DURATION = 2600;
  var EXIT_MS = 240;

  var ICONS = { success: '✓', error: '✕', warning: '!', info: 'i' };

  function getStack() {
    var stack = document.querySelector('.lg-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'lg-toast-stack';
      document.body.appendChild(stack);
    }
    return stack;
  }

  function dismiss(toast) {
    if (!toast || toast.__lgToastOut) return;
    toast.__lgToastOut = true;
    if (toast.__lgTimer) clearTimeout(toast.__lgTimer);
    toast.classList.add('lg-toast--out');
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, LG.spring && LG.spring.isReduced() ? 20 : EXIT_MS);
  }

  function show(options) {
    options = options || {};
    var type = ICONS[options.type] ? options.type : 'success';
    var stack = getStack();

    /* 超出上限：移除最旧 */
    var existing = stack.querySelectorAll('.lg-toast');
    if (existing.length >= MAX_STACK) dismiss(existing[0]);

    var toast = document.createElement('div');
    toast.className = 'lg-toast lg-glass lg-toast--' + type;
    toast.setAttribute('role', 'status');

    var icon = document.createElement('span');
    icon.className = 'lg-toast__icon';
    icon.textContent = ICONS[type];
    icon.setAttribute('aria-hidden', 'true');

    var content = document.createElement('div');
    content.className = 'lg-toast__content';
    var title = document.createElement('div');
    title.className = 'lg-toast__title';
    title.textContent = options.title || '操作成功';
    content.appendChild(title);
    if (options.desc) {
      var desc = document.createElement('div');
      desc.className = 'lg-toast__desc';
      desc.textContent = options.desc;
      content.appendChild(desc);
    }

    var closeBtn = document.createElement('button');
    closeBtn.className = 'lg-toast__close';
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', '关闭通知');
    closeBtn.addEventListener('click', function () { dismiss(toast); });

    toast.appendChild(icon);
    toast.appendChild(content);
    toast.appendChild(closeBtn);
    stack.appendChild(toast);

    var duration = options.duration != null ? options.duration : DEFAULT_DURATION;
    if (duration > 0) {
      toast.__lgTimer = setTimeout(function () { dismiss(toast); }, duration);
    }
    return toast;
  }

  function init(root) {
    root = root || document;
    /* 确保页面存在通知容器（演示页通常已内置） */
    if (!document.querySelector('.lg-toast-stack')) getStack();

    var demos = root.querySelectorAll('[data-lg-toast-demo]');
    for (var i = 0; i < demos.length; i++) {
      if (demos[i].__lgToastDemoBound) continue;
      demos[i].__lgToastDemoBound = true;
      demos[i].addEventListener('click', function () {
        var raw = this.getAttribute('data-lg-toast-demo') || '';
        var parts = raw.split('|');
        show({
          title: parts[0] || '操作成功',
          desc: parts[1] || '',
          type: this.getAttribute('data-lg-toast-type') || 'success',
        });
      });
    }
  }

  LG.toast = { init: init, show: show, dismiss: dismiss };
})(window.LG = window.LG || {});