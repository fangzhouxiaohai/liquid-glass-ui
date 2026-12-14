/**
 * liquid-glass-ui 入口
 * 汇总初始化：主题 → 光源跟随 → 弹簧按压 → 各组件行为。
 * 自动初始化：脚本加载时若 DOM 已就绪立即执行，否则等待 DOMContentLoaded。
 * 也可手动调用 LiquidGlass.init(container) 对局部容器初始化（幂等，可重复调用）。
 *
 * 对外 API：
 *   window.LiquidGlass.version  版本号
 *   window.LiquidGlass.init()   初始化/重新初始化
 *   window.LG.toast.show()      手动弹出通知
 *   window.LG.modal.open()      手动打开弹窗
 */

/* ESM 入口依赖：副作用引入各行为模块（build.mjs 拼接时自动剥离这些行） */
import './spring.js';
import './light-source.js';
import './theme.js';
import './tabs.js';
import './segmented.js';
import './switch.js';
import './slider.js';
import './modal.js';
import './sheet.js';
import './toast.js';
import './navbar.js';
import './button.js';
import './accordion.js';
import './chip.js';
import './dropdown.js';
import './pagination.js';
import './rating.js';
import './snippet.js';
import './list.js';
import './autocomplete.js';
import './otp.js';
import './number-input.js';
import './alert.js';
import './carousel.js';
import './tilt.js';

(function (LG) {
  'use strict';

  var version = '1.1.0';

  var MODULES = [
    'theme',         // 主题与减动效标记（需最先，决定后续动效开关）
    'lightSource',   // 光源跟随
    'navbar',        // 导航栏滚动加浓与移动菜单、底部标签栏
    'tabs',
    'segmented',
    'switch',
    'slider',
    'modal',
    'sheet',
    'toast',
    'button',        // 加载态按钮
    'accordion',     // 折叠面板
    'chip',          // 标签关闭
    'dropdown',      // 下拉菜单
    'pagination',    // 分页
    'rating',        // 评分
    'snippet',       // 代码复制
    'list',          // 列表键盘可达性
    'autocomplete',  // 自动补全
    'otp',           // 验证码输入
    'numberInput',   // 数字步进器
    'alert',         // 警告条关闭
    'carousel',      // 轮播
    'tilt',          // 卡片 3D 倾斜
  ];

  /** 对交互玻璃元素附加按压回弹（opt-in：[data-lg-press]） */
  function pressifyGlass(root) {
    var els = root.querySelectorAll('[data-lg-press]');
    for (var i = 0; i < els.length; i++) {
      if (LG.spring) LG.spring.pressify(els[i]);
    }
  }

  function init(root) {
    root = root || document;
    for (var i = 0; i < MODULES.length; i++) {
      var mod = LG[MODULES[i]];
      if (mod && typeof mod.init === 'function') {
        try {
          mod.init(root);
        } catch (err) {
          console.error('[liquid-glass] 模块 ' + MODULES[i] + ' 初始化失败', err);
        }
      }
    }
    pressifyGlass(root);
  }

  LG.version = version;
  LG.init = init;

  /* 自动初始化 */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(); });
  } else {
    init();
  }

  window.LiquidGlass = {
    version: version,
    init: init,
  };
})(window.LG = window.LG || {});

export const version = window.LG.version;
export const init = window.LG.init;
export default window.LiquidGlass;