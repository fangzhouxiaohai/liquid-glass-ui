/**
 * 自动补全行为模块
 * 候选项来自容器 data-lg-options（JSON 数组字符串）；
 * 输入时过滤并渲染菜单（匹配片段以 <mark> 高亮），--open 展开；
 * 方向键移动 __item--active，Enter 选中回填输入框，Escape 或外部点击关闭。
 */
(function (LG) {
  'use strict';

  function parseOptions(root) {
    try {
      var raw = root.getAttribute('data-lg-options') || '[]';
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list.map(String) : [];
    } catch (e) {
      return [];
    }
  }

  function render(root, query) {
    var menu = root.querySelector('.lg-autocomplete__menu');
    if (!menu) return;
    var options = parseOptions(root);
    var q = (query || '').trim().toLowerCase();
    var matched = options.filter(function (opt) {
      return !q || opt.toLowerCase().indexOf(q) !== -1;
    });
    menu.innerHTML = '';
    for (var i = 0; i < matched.length; i++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-autocomplete__item';
      btn.setAttribute('data-lg-value', matched[i]);
      var opt = matched[i];
      var pos = q ? opt.toLowerCase().indexOf(q) : -1;
      if (pos !== -1) {
        btn.innerHTML = escapeHtml(opt.slice(0, pos)) +
          '<mark>' + escapeHtml(opt.slice(pos, pos + q.length)) + '</mark>' +
          escapeHtml(opt.slice(pos + q.length));
      } else {
        btn.textContent = opt;
      }
      menu.appendChild(btn);
    }
    root.classList.toggle('lg-autocomplete--open', matched.length > 0);
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function close(root) {
    root.classList.remove('lg-autocomplete--open');
  }

  function bind(root) {
    if (root.__lgAutocompleteBound) return;
    root.__lgAutocompleteBound = true;
    var input = root.querySelector('.lg-autocomplete__input');
    var menu = root.querySelector('.lg-autocomplete__menu');
    if (!input || !menu) return;

    input.setAttribute('autocomplete', 'off');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'false');

    var syncExpanded = function () {
      input.setAttribute('aria-expanded', root.classList.contains('lg-autocomplete--open') ? 'true' : 'false');
    };

    input.addEventListener('input', function () {
      render(root, input.value);
      syncExpanded();
    });
    input.addEventListener('focus', function () {
      render(root, input.value);
      syncExpanded();
    });

    document.addEventListener('pointerdown', function (ev) {
      if (!root.contains(ev.target)) {
        close(root);
        syncExpanded();
      }
    });

    input.addEventListener('keydown', function (ev) {
      var items = menu.querySelectorAll('.lg-autocomplete__item');
      if (!items.length) return;
      var active = -1;
      for (var i = 0; i < items.length; i++) {
        if (items[i].classList.contains('lg-autocomplete__item--active')) active = i;
      }
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        var next = ev.key === 'ArrowDown'
          ? (active + 1) % items.length
          : (active - 1 + items.length) % items.length;
        for (var j = 0; j < items.length; j++) {
          items[j].classList.toggle('lg-autocomplete__item--active', j === next);
        }
      } else if (ev.key === 'Enter' && active !== -1) {
        ev.preventDefault();
        choose(root, items[active].getAttribute('data-lg-value'));
      } else if (ev.key === 'Escape') {
        close(root);
        syncExpanded();
      }
    });

    menu.addEventListener('click', function (ev) {
      var item = ev.target.closest('.lg-autocomplete__item');
      if (!item) return;
      choose(root, item.getAttribute('data-lg-value'));
    });
  }

  function choose(root, value) {
    var input = root.querySelector('.lg-autocomplete__input');
    if (input) input.value = value || '';
    close(root);
    root.dispatchEvent(new CustomEvent('lg-autocomplete-select', {
      detail: { value: value || '' },
      bubbles: true,
    }));
    if (input) input.focus();
  }

  function init(root) {
    root = root || document;
    var els = root.querySelectorAll('.lg-autocomplete');
    for (var i = 0; i < els.length; i++) bind(els[i]);
  }

  LG.autocomplete = { init: init };
})(window.LG = window.LG || {});