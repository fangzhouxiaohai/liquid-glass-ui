/**
 * liquid-glass-ui 官网脚本
 * 渲染组件总览卡片墙（37 类组件）：实时预览 + 可复制的使用代码。
 * 依赖 assets/liquid-glass.js 提供的 window.LG / window.LiquidGlass。
 * 预览标记与 demos/components.html 的 BEM 契约一致；渲染完成后重新初始化以绑定行为（幂等）。
 */
(function () {
  'use strict';

  /** HTML 转义：预览字符串转为代码块文本 */
  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ===== 37 类组件定义：id / 名称 / 说明 / 预览标记（可选代码覆盖、宽预览、标签栏预览） ===== */
  var GROUPS = [
    {
      id: 'ops',
      name: '操作与反馈',
      items: [
        {
          id: 'button',
          name: '按钮',
          desc: '四种变体、三种尺寸；悬停扫光、按压弹簧压缩、加载旋转环、禁用置灰。',
          preview:
            '<button type="button" class="lg-button lg-button--solid"><span class="lg-button__label">主要操作</span><span class="lg-button__spinner" aria-hidden="true"></span></button>\n' +
            '<button type="button" class="lg-button lg-button--tinted"><span class="lg-button__label">染色玻璃</span><span class="lg-button__spinner" aria-hidden="true"></span></button>\n' +
            '<button type="button" class="lg-button lg-button--ghost"><span class="lg-button__label">纯玻璃</span><span class="lg-button__spinner" aria-hidden="true"></span></button>\n' +
            '<button type="button" class="lg-button lg-button--solid lg-button--sm"><span class="lg-button__label">小号</span><span class="lg-button__spinner" aria-hidden="true"></span></button>',
        },
        {
          id: 'modal',
          name: '弹窗',
          desc: '厚玻璃浮层，弹簧凝聚入场；遮罩点击与 ESC 关闭。触发器绑定 data-lg-modal-open。',
          preview:
            '<button type="button" class="lg-button lg-button--solid" data-lg-modal-open="#site-modal"><span class="lg-button__label">打开弹窗</span><span class="lg-button__spinner" aria-hidden="true"></span></button>',
          code:
            '<button type="button" class="lg-button lg-button--solid" data-lg-modal-open="#my-modal">\n' +
            '  <span class="lg-button__label">打开弹窗</span>\n' +
            '  <span class="lg-button__spinner" aria-hidden="true"></span>\n' +
            '</button>\n\n' +
            '<div class="lg-modal" id="my-modal" role="dialog" aria-modal="true">\n' +
            '  <div class="lg-modal__backdrop"></div>\n' +
            '  <div class="lg-modal__panel lg-glass lg-glass--thick">\n' +
            '    <div class="lg-modal__header">\n' +
            '      <h3 class="lg-modal__title">标题</h3>\n' +
            '      <button type="button" class="lg-modal__close" data-lg-modal-close aria-label="关闭">✕</button>\n' +
            '    </div>\n' +
            '    <div class="lg-modal__body">内容区</div>\n' +
            '    <div class="lg-modal__footer">\n' +
            '      <button type="button" class="lg-button lg-button--ghost" data-lg-modal-close><span class="lg-button__label">取消</span></button>\n' +
            '    </div>\n' +
            '  </div>\n' +
            '</div>',
        },
        {
          id: 'sheet',
          name: '底部抽屉',
          desc: '移动端风格的底部操作面板，支持拖拽下滑关闭；触发器绑定 data-lg-sheet-open。',
          preview:
            '<button type="button" class="lg-button lg-button--tinted" data-lg-sheet-open="#site-sheet"><span class="lg-button__label">打开底部抽屉</span><span class="lg-button__spinner" aria-hidden="true"></span></button>',
          code:
            '<button type="button" class="lg-button lg-button--tinted" data-lg-sheet-open="#my-sheet">\n' +
            '  <span class="lg-button__label">打开底部抽屉</span>\n' +
            '</button>\n\n' +
            '<div class="lg-sheet" id="my-sheet" role="dialog" aria-modal="true">\n' +
            '  <div class="lg-sheet__backdrop"></div>\n' +
            '  <div class="lg-sheet__panel lg-glass lg-glass--thick">\n' +
            '    <div class="lg-sheet__grabber" aria-hidden="true"></div>\n' +
            '    <h3 class="lg-sheet__title">更多操作</h3>\n' +
            '    <div class="lg-sheet__body">\n' +
            '      <button type="button" class="lg-sheet__action" data-lg-sheet-close>分享到…</button>\n' +
            '      <button type="button" class="lg-sheet__action lg-sheet__action--danger" data-lg-sheet-close>删除</button>\n' +
            '    </div>\n' +
            '  </div>\n' +
            '</div>',
        },
        {
          id: 'toast',
          name: 'Toast 通知',
          desc: '玻璃通知自动堆叠与退场；data-lg-toast-demo="标题|描述" 即可触发，亦可调用 LG.toast.show()。',
          preview:
            '<button type="button" class="lg-button lg-button--ghost" data-lg-toast-demo="操作成功|数据已同步至所有设备"><span class="lg-button__label">成功通知</span></button>\n' +
            '<button type="button" class="lg-button lg-button--ghost" data-lg-toast-demo="网络异常|请检查连接后重试" data-lg-toast-type="error"><span class="lg-button__label">错误通知</span></button>',
        },
        {
          id: 'alert',
          name: '警告条',
          desc: '内嵌提示条，四种语义色仅作用于图标与描边；关闭按钮由 alert 模块接管。',
          preview:
            '<div class="lg-alert lg-alert--info">\n' +
            '  <span class="lg-alert__icon" aria-hidden="true">i</span>\n' +
            '  <div class="lg-alert__body">\n' +
            '    <div class="lg-alert__title">新版本可用</div>\n' +
            '    <div class="lg-alert__desc">v1.1.0 新增 23 类组件。</div>\n' +
            '  </div>\n' +
            '  <button type="button" class="lg-alert__close" aria-label="关闭">✕</button>\n' +
            '</div>',
        },
        {
          id: 'badge',
          name: '徽章',
          desc: '计数与语义徽章；在线状态为呼吸脉冲圆点。',
          preview:
            '<span class="lg-badge lg-badge--count">12</span>\n' +
            '<span class="lg-badge lg-badge--success">运行中</span>\n' +
            '<span class="lg-badge lg-badge--warning">待审核</span>\n' +
            '<span class="lg-badge lg-badge--danger">已停止</span>\n' +
            '<span class="lg-badge lg-badge--dot lg-badge--pulse" title="在线" aria-label="在线"></span>',
        },
        {
          id: 'progress',
          name: '进度条',
          desc: '确定进度带微光流动；--indeterminate 修饰为不定态。',
          wide: true,
          preview:
            '<div class="lg-progress" style="width: 100%;">\n' +
            '  <div class="lg-progress__head"><span>下载中</span><span>68%</span></div>\n' +
            '  <div class="lg-progress__track"><div class="lg-progress__fill" style="width: 68%;"></div></div>\n' +
            '</div>\n' +
            '<div class="lg-progress lg-progress--indeterminate" style="width: 100%;">\n' +
            '  <div class="lg-progress__head"><span>不确定进度</span><span></span></div>\n' +
            '  <div class="lg-progress__track"><div class="lg-progress__fill"></div></div>\n' +
            '</div>',
        },
        {
          id: 'spinner',
          name: '加载器',
          desc: '液态玻璃旋转环，两种尺寸与玻璃变体。',
          preview:
            '<span class="lg-spinner" role="status" aria-label="加载中"></span>\n' +
            '<span class="lg-spinner lg-spinner--sm" role="status" aria-label="加载中"></span>\n' +
            '<span class="lg-spinner lg-spinner--lg" role="status" aria-label="加载中"></span>\n' +
            '<span class="lg-spinner lg-spinner--glass" role="status" aria-label="加载中"></span>',
        },
        {
          id: 'empty',
          name: '空状态',
          desc: '无数据占位：图标、标题、说明与引导操作。',
          preview:
            '<div class="lg-empty" style="width: 100%;">\n' +
            '  <span class="lg-empty__icon" aria-hidden="true">◎</span>\n' +
            '  <div class="lg-empty__title">暂无结果</div>\n' +
            '  <div class="lg-empty__desc">调整筛选条件或关键词后再试。</div>\n' +
            '  <button type="button" class="lg-button lg-button--tinted"><span class="lg-button__label">清除筛选</span></button>\n' +
            '</div>',
        },
      ],
    },
    {
      id: 'input',
      name: '输入控件',
      items: [
        {
          id: 'input',
          name: '输入框',
          desc: '玻璃凹槽输入框：聚焦时强调色边框与柔光光环，支持错误态。',
          wide: true,
          preview:
            '<div class="lg-input-group" style="width: 100%;">\n' +
            '  <label class="lg-input-group__label" for="site-demo-input">账户名称</label>\n' +
            '  <input class="lg-input" id="site-demo-input" type="text" placeholder="请输入账户名称" />\n' +
            '  <span class="lg-input-group__hint">支持中英文与数字</span>\n' +
            '</div>',
        },
        {
          id: 'switch',
          name: '开关',
          desc: 'iOS 开关，液面拨块弹簧滑动；role="switch" 携带 aria-checked。',
          preview:
            '<div class="lg-setting-row" style="width: 100%;">\n' +
            '  <div>\n' +
            '    <div class="lg-setting-row__label">推送通知</div>\n' +
            '    <div class="lg-setting-row__desc">接收系统级通知</div>\n' +
            '  </div>\n' +
            '  <button type="button" class="lg-switch" role="switch" aria-checked="true" aria-label="推送通知">\n' +
            '    <span class="lg-switch__track" aria-hidden="true"></span>\n' +
            '    <span class="lg-switch__thumb" aria-hidden="true"></span>\n' +
            '  </button>\n' +
            '</div>',
        },
        {
          id: 'slider',
          name: '滑块',
          desc: '液轨填充与数值实时同步；data-unit 指定单位后缀。',
          wide: true,
          preview:
            '<div class="lg-slider" style="width: 100%;">\n' +
            '  <div class="lg-slider__head">\n' +
            '    <span class="lg-slider__label">屏幕亮度</span>\n' +
            '    <span class="lg-slider__value">62%</span>\n' +
            '  </div>\n' +
            '  <div class="lg-slider__track">\n' +
            '    <input class="lg-slider__input" type="range" min="0" max="100" step="1" value="62" data-unit="%" aria-label="屏幕亮度" />\n' +
            '    <span class="lg-slider__rail" aria-hidden="true"></span>\n' +
            '    <span class="lg-slider__fill" aria-hidden="true"></span>\n' +
            '    <span class="lg-slider__thumb" aria-hidden="true"></span>\n' +
            '  </div>\n' +
            '</div>',
        },
        {
          id: 'checkbox',
          name: '复选框',
          desc: '原生控件保留键盘与读屏能力，玻璃视觉层独立绘制。',
          preview:
            '<label class="lg-checkbox">\n' +
            '  <input type="checkbox" class="lg-checkbox__input" checked />\n' +
            '  <span class="lg-checkbox__box"></span>\n' +
            '  <span class="lg-checkbox__label">自动同步到云端</span>\n' +
            '</label>\n' +
            '<label class="lg-checkbox">\n' +
            '  <input type="checkbox" class="lg-checkbox__input" />\n' +
            '  <span class="lg-checkbox__box"></span>\n' +
            '  <span class="lg-checkbox__label">接收更新通知</span>\n' +
            '</label>',
        },
        {
          id: 'radio',
          name: '单选框',
          desc: '与复选框同族的原生单选组，同 name 互斥。',
          preview:
            '<label class="lg-radio">\n' +
            '  <input type="radio" name="site-demo-radio" class="lg-radio__input" checked />\n' +
            '  <span class="lg-radio__dot"></span>\n' +
            '  <span class="lg-radio__label">按月订阅</span>\n' +
            '</label>\n' +
            '<label class="lg-radio">\n' +
            '  <input type="radio" name="site-demo-radio" class="lg-radio__input" />\n' +
            '  <span class="lg-radio__dot"></span>\n' +
            '  <span class="lg-radio__label">按年订阅（省 20%）</span>\n' +
            '</label>',
        },
        {
          id: 'rating',
          name: '评分',
          desc: '五角星评分，支持悬停预览与键盘操作，data-lg-rating 为初始值。',
          preview:
            '<div class="lg-rating" data-lg-rating="3" role="group" aria-label="评分">\n' +
            '  <button type="button" class="lg-rating__star" aria-label="1 星">★</button>\n' +
            '  <button type="button" class="lg-rating__star" aria-label="2 星">★</button>\n' +
            '  <button type="button" class="lg-rating__star" aria-label="3 星">★</button>\n' +
            '  <button type="button" class="lg-rating__star" aria-label="4 星">★</button>\n' +
            '  <button type="button" class="lg-rating__star" aria-label="5 星">★</button>\n' +
            '</div>',
        },
        {
          id: 'textarea',
          name: '多行文本域',
          desc: '玻璃凹槽多行输入，附带字数计数器。',
          wide: true,
          preview:
            '<textarea class="lg-textarea" maxlength="200" placeholder="备注内容，最多 200 字…" style="width: 100%;"></textarea>\n' +
            '<span class="lg-textarea-counter">0 / 200</span>',
        },
        {
          id: 'autocomplete',
          name: '自动补全',
          desc: '输入即筛选候选项；data-lg-options 为 JSON 数组。',
          wide: true,
          preview:
            '<div class="lg-autocomplete" data-lg-options=\'["北京","上海","广州","深圳","杭州","成都","武汉"]\' style="width: 100%;">\n' +
            '  <input type="text" class="lg-input lg-autocomplete__input" placeholder="输入城市名筛选…" aria-label="城市" />\n' +
            '  <div class="lg-autocomplete__menu"></div>\n' +
            '</div>',
        },
        {
          id: 'otp',
          name: '验证码输入',
          desc: '多格验证码：自动跳格、退格回退、粘贴分发，完成后广播 lg-otp-complete。',
          preview:
            '<div class="lg-otp">\n' +
            '  <input type="text" class="lg-otp__cell" aria-label="第 1 位" />\n' +
            '  <input type="text" class="lg-otp__cell" aria-label="第 2 位" />\n' +
            '  <input type="text" class="lg-otp__cell" aria-label="第 3 位" />\n' +
            '  <input type="text" class="lg-otp__cell" aria-label="第 4 位" />\n' +
            '</div>',
        },
        {
          id: 'number-input',
          name: '数字步进器',
          desc: '加减步进与长按连发；min/max 约束由 numberInput 模块处理。',
          preview:
            '<div class="lg-number-input">\n' +
            '  <button type="button" class="lg-number-input__step" data-lg-step="dec" aria-label="减少">−</button>\n' +
            '  <input type="number" class="lg-number-input__value" value="5" min="0" max="20" step="1" aria-label="数量" />\n' +
            '  <button type="button" class="lg-number-input__step" data-lg-step="inc" aria-label="增加">＋</button>\n' +
            '</div>',
        },
      ],
    },
    {
      id: 'nav',
      name: '导航与披露',
      items: [
        {
          id: 'navbar',
          name: '导航栏与标签栏',
          desc: '顶部导航滚动加浓、窄视口收起菜单；底部标签栏为厚玻璃悬浮岛。',
          wide: true,
          tabbar: true,
          preview:
            '<nav class="lg-tabbar" aria-label="底部导航示例">\n' +
            '  <button type="button" class="lg-tabbar__item lg-tabbar__item--active" role="tab" aria-selected="true">\n' +
            '    <svg class="lg-tabbar__icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h5v-6h4v6h5V9.5" /></svg>\n' +
            '    首页\n' +
            '  </button>\n' +
            '  <button type="button" class="lg-tabbar__item" role="tab" aria-selected="false">\n' +
            '    <svg class="lg-tabbar__icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m14.8 9.2-1.9 4.7-4.7 1.9 1.9-4.7z" /></svg>\n' +
            '    发现\n' +
            '  </button>\n' +
            '  <button type="button" class="lg-tabbar__item" role="tab" aria-selected="false">\n' +
            '    <svg class="lg-tabbar__icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H3.8l2.1-3.2A8.5 8.5 1 1 1 21 11.5z" /></svg>\n' +
            '    消息\n' +
            '  </button>\n' +
            '</nav>',
        },
        {
          id: 'tabs',
          name: '标签页',
          desc: '玻璃指示器以 FLIP 弹簧滑动；支持左右方向键切换。',
          wide: true,
          preview:
            '<div class="lg-tabs" style="width: 100%;">\n' +
            '  <div class="lg-tabs__list" role="tablist" aria-label="示例标签页">\n' +
            '    <button type="button" class="lg-tabs__item lg-tabs__item--active" role="tab" aria-selected="true" aria-controls="site-tab-panel-a" id="site-tab-a" tabindex="0">概览</button>\n' +
            '    <button type="button" class="lg-tabs__item" role="tab" aria-selected="false" aria-controls="site-tab-panel-b" id="site-tab-b" tabindex="-1">数据</button>\n' +
            '    <button type="button" class="lg-tabs__item" role="tab" aria-selected="false" aria-controls="site-tab-panel-c" id="site-tab-c" tabindex="-1">日志</button>\n' +
            '    <span class="lg-tabs__indicator" aria-hidden="true"></span>\n' +
            '  </div>\n' +
            '  <div class="lg-tabs__panel lg-glass lg-glass--thin" id="site-tab-panel-a" role="tabpanel" aria-labelledby="site-tab-a">概览面板：指示器为独立玻璃滑块，随激活项弹簧滑动。</div>\n' +
            '  <div class="lg-tabs__panel lg-glass lg-glass--thin" id="site-tab-panel-b" role="tabpanel" aria-labelledby="site-tab-b" hidden>数据面板：点击或按方向键切换观察指示器动画。</div>\n' +
            '  <div class="lg-tabs__panel lg-glass lg-glass--thin" id="site-tab-panel-c" role="tabpanel" aria-labelledby="site-tab-c" hidden>日志面板。</div>\n' +
            '</div>',
        },
        {
          id: 'segmented',
          name: '分段控制',
          desc: 'iOS Segmented Control 风格，玻璃块弹簧滑动。',
          preview:
            '<div class="lg-segmented" role="group" aria-label="视图切换">\n' +
            '  <button type="button" class="lg-segmented__option lg-segmented__option--active" aria-pressed="true" data-value="day">日</button>\n' +
            '  <button type="button" class="lg-segmented__option" aria-pressed="false" data-value="week">周</button>\n' +
            '  <button type="button" class="lg-segmented__option" aria-pressed="false" data-value="month">月</button>\n' +
            '  <button type="button" class="lg-segmented__option" aria-pressed="false" data-value="year">年</button>\n' +
            '  <span class="lg-segmented__indicator" aria-hidden="true"></span>\n' +
            '</div>',
        },
        {
          id: 'accordion',
          name: '折叠面板',
          desc: '以 grid 行高过渡展开任意高度内容；data-lg-accordion="single" 为手风琴模式。',
          wide: true,
          preview:
            '<div class="lg-accordion" data-lg-accordion="single" style="width: 100%;">\n' +
            '  <div class="lg-accordion__item" data-open="true">\n' +
            '    <button type="button" class="lg-accordion__header" aria-expanded="true">什么是液态玻璃？<span class="lg-accordion__chevron" aria-hidden="true">▾</span></button>\n' +
            '    <div class="lg-accordion__panel"><div class="lg-accordion__body">以 backdrop-filter 模糊提纯背景色，叠加镜面高光与边缘折射光带，模拟 iOS 材质的透光与厚度感。</div></div>\n' +
            '  </div>\n' +
            '  <div class="lg-accordion__item" data-open="false">\n' +
            '    <button type="button" class="lg-accordion__header" aria-expanded="false">支持哪些平台？<span class="lg-accordion__chevron" aria-hidden="true">▾</span></button>\n' +
            '    <div class="lg-accordion__panel"><div class="lg-accordion__body">PC 与移动端双形态：指针设备启用光源跟随与悬停态，触控设备启用 44px 触达与抽屉手势。</div></div>\n' +
            '  </div>\n' +
            '</div>',
        },
        {
          id: 'dropdown',
          name: '下拉菜单',
          desc: '厚玻璃悬浮菜单，外部点击与 ESC 关闭。',
          preview:
            '<div class="lg-dropdown">\n' +
            '  <button type="button" class="lg-dropdown__trigger" aria-expanded="false">更多操作<span class="lg-dropdown__caret" aria-hidden="true">▾</span></button>\n' +
            '  <div class="lg-dropdown__menu">\n' +
            '    <button type="button" class="lg-dropdown__item">复制副本</button>\n' +
            '    <button type="button" class="lg-dropdown__item">导出为…</button>\n' +
            '    <div class="lg-dropdown__sep"></div>\n' +
            '    <button type="button" class="lg-dropdown__item lg-dropdown__item--danger">删除</button>\n' +
            '  </div>\n' +
            '</div>',
        },
        {
          id: 'tooltip',
          name: '提示气泡',
          desc: '悬停或聚焦弹出的厚玻璃提示；--bottom 修饰向下弹出。',
          preview:
            '<span class="lg-tooltip" data-lg-tooltip="复制链接到剪贴板">\n' +
            '  <button type="button" class="lg-button lg-button--tinted"><span class="lg-button__label">悬停或聚焦看提示</span></button>\n' +
            '</span>',
        },
        {
          id: 'breadcrumbs',
          name: '面包屑',
          desc: '层级导航，当前页携带 aria-current。',
          wide: true,
          preview:
            '<nav class="lg-breadcrumbs" aria-label="面包屑">\n' +
            '  <a class="lg-breadcrumbs__item" href="#components">首页</a>\n' +
            '  <span class="lg-breadcrumbs__sep" aria-hidden="true">/</span>\n' +
            '  <a class="lg-breadcrumbs__item" href="#components">组件库</a>\n' +
            '  <span class="lg-breadcrumbs__sep" aria-hidden="true">/</span>\n' +
            '  <span class="lg-breadcrumbs__item" aria-current="page">导航与披露</span>\n' +
            '</nav>',
        },
        {
          id: 'pagination',
          name: '分页',
          desc: '页码按钮组，data-lg-page 驱动页码切换。',
          preview:
            '<nav class="lg-pagination" aria-label="分页">\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="prev" aria-label="上一页">‹</button>\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="1" aria-current="page">1</button>\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="2">2</button>\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="3">3</button>\n' +
            '  <span class="lg-pagination__ellipsis" aria-hidden="true">…</span>\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="12">12</button>\n' +
            '  <button type="button" class="lg-pagination__page" data-lg-page="next" aria-label="下一页">›</button>\n' +
            '</nav>',
        },
        {
          id: 'carousel',
          name: '轮播',
          desc: '支持拖拽切换与圆点导航，圆点由 carousel 模块自动生成。',
          wide: true,
          preview:
            '<div class="lg-carousel" style="width: 100%;">\n' +
            '  <div class="lg-carousel__track">\n' +
            '    <div class="lg-carousel__slide">第 1 张 · 玻璃材质总览</div>\n' +
            '    <div class="lg-carousel__slide">第 2 张 · 移动端形态</div>\n' +
            '    <div class="lg-carousel__slide">第 3 张 · 深色主题</div>\n' +
            '  </div>\n' +
            '  <button type="button" class="lg-carousel__nav lg-carousel__nav--prev" aria-label="上一张">‹</button>\n' +
            '  <button type="button" class="lg-carousel__nav lg-carousel__nav--next" aria-label="下一张">›</button>\n' +
            '  <div class="lg-carousel__dots"></div>\n' +
            '</div>',
        },
        {
          id: 'list',
          name: '列表',
          desc: '分组列表，可点击项携带键盘可达性；--danger 为危险语义。',
          wide: true,
          preview:
            '<div class="lg-list" style="width: 100%;">\n' +
            '  <div class="lg-list__section">最近使用</div>\n' +
            '  <button type="button" class="lg-list__item lg-list__item--clickable">\n' +
            '    <span class="lg-list__icon" aria-hidden="true">◷</span>\n' +
            '    <span class="lg-list__text">设计规范 2026 年版.pdf</span>\n' +
            '    <span class="lg-list__meta">2.4 MB</span>\n' +
            '    <span class="lg-list__chevron" aria-hidden="true">›</span>\n' +
            '  </button>\n' +
            '  <button type="button" class="lg-list__item lg-list__item--clickable lg-list__item--danger">\n' +
            '    <span class="lg-list__icon" aria-hidden="true">✕</span>\n' +
            '    <span class="lg-list__text">清理临时缓存</span>\n' +
            '    <span class="lg-list__meta">1.1 GB</span>\n' +
            '  </button>\n' +
            '</div>',
        },
      ],
    },
    {
      id: 'display',
      name: '展示组件',
      items: [
        {
          id: 'card',
          name: '卡片',
          desc: '标准玻璃卡片与交互卡片：悬停上浮、光斑增强、光源跟随（data-lg-light / data-lg-press）。',
          wide: true,
          preview:
            '<div class="lg-card lg-glass lg-glass--interactive" data-lg-light data-lg-press style="width: 100%; padding: var(--lg-space-4);">\n' +
            '  <h3 class="lg-card__title">交互玻璃卡片</h3>\n' +
            '  <p class="lg-card__subtitle">悬停上浮 2px，光斑增强</p>\n' +
            '  <p class="lg-card__body">移动指针到卡片上方，观察高光跟随与按压缩放。</p>\n' +
            '</div>',
        },
        {
          id: 'chip',
          name: '标签',
          desc: '圆点、强调色、实心变体与可移除标签；关闭由 chip 模块接管。',
          preview:
            '<span class="lg-chip"><span class="lg-chip__dot"></span>设计系统</span>\n' +
            '<span class="lg-chip lg-chip--accent">玻璃材质</span>\n' +
            '<span class="lg-chip lg-chip--solid">已发布</span>\n' +
            '<span class="lg-chip">可移除标签<button type="button" class="lg-chip__close" aria-label="移除">✕</button></span>',
        },
        {
          id: 'snippet',
          name: '代码片段',
          desc: '带语言标签与一键复制按钮的代码块。',
          wide: true,
          preview:
            '<div class="lg-snippet" style="width: 100%;">\n' +
            '  <div class="lg-snippet__bar">\n' +
            '    <span class="lg-snippet__lang">bash</span>\n' +
            '    <button type="button" class="lg-snippet__copy">复制</button>\n' +
            '  </div>\n' +
            '  <pre class="lg-snippet__code"><code>npm install liquid-glass-ui</code></pre>\n' +
            '</div>',
        },
        {
          id: 'avatar',
          name: '头像',
          desc: '文字头像三种尺寸与在线状态角标；头像组自动叠压。',
          preview:
            '<span class="lg-avatar">林</span>\n' +
            '<span class="lg-avatar lg-avatar--sm lg-avatar--online">陈</span>\n' +
            '<span class="lg-avatar lg-avatar--xl lg-avatar--busy">周</span>\n' +
            '<span class="lg-avatar-group">\n' +
            '  <span class="lg-avatar lg-avatar--sm">A</span>\n' +
            '  <span class="lg-avatar lg-avatar--sm">B</span>\n' +
            '  <span class="lg-avatar lg-avatar--sm">C</span>\n' +
            '</span>',
        },
        {
          id: 'divider',
          name: '分割线',
          desc: '文字分割线与虚线变体。',
          wide: true,
          preview:
            '<div class="lg-divider" style="width: 100%;">或</div>\n' +
            '<div class="lg-divider lg-divider--dashed" style="width: 100%;"></div>',
        },
        {
          id: 'skeleton',
          name: '骨架屏',
          desc: '滑动高光暗示加载；圆形、文本、缩略图三种形态。',
          wide: true,
          preview:
            '<div style="display: flex; gap: 12px; align-items: flex-start; width: 100%;">\n' +
            '  <span class="lg-skeleton lg-skeleton--circle" style="width: 44px;"></span>\n' +
            '  <div style="flex: 1; display: flex; flex-direction: column; gap: 8px;">\n' +
            '    <span class="lg-skeleton lg-skeleton--text" style="width: 82%;"></span>\n' +
            '    <span class="lg-skeleton lg-skeleton--text" style="width: 64%;"></span>\n' +
            '  </div>\n' +
            '</div>\n' +
            '<span class="lg-skeleton lg-skeleton--thumb" style="width: 100%;"></span>',
        },
        {
          id: 'kbd',
          name: '键帽',
          desc: '快捷键提示；--ghost 为弱化了底色的变体。',
          preview:
            '<span><kbd class="lg-kbd">Ctrl</kbd> <kbd class="lg-kbd">K</kbd> 打开搜索</span>\n' +
            '<span><kbd class="lg-kbd lg-kbd--ghost">Esc</kbd> 关闭</span>',
        },
        {
          id: 'table',
          name: '表格',
          desc: '玻璃容器承载表格；--striped 为斑马纹，--scroll 包裹横向滚动。',
          wide: true,
          preview:
            '<div class="lg-table-wrap lg-table-wrap--scroll" style="width: 100%;">\n' +
            '  <table class="lg-table lg-table--striped">\n' +
            '    <thead><tr><th>项目</th><th>负责人</th><th>状态</th></tr></thead>\n' +
            '    <tbody>\n' +
            '      <tr><td>液态玻璃材质 v2</td><td>林</td><td>进行中</td></tr>\n' +
            '      <tr><td>移动端抽屉手势</td><td>陈</td><td>待评审</td></tr>\n' +
            '      <tr><td>减动效降级通道</td><td>周</td><td>已发布</td></tr>\n' +
            '    </tbody>\n' +
            '  </table>\n' +
            '</div>',
        },
      ],
    },
  ];

  /** 生成单张组件卡片 HTML */
  function cardHtml(item) {
    var code = item.code || item.preview;
    var previewCls = 'wall-card__preview' + (item.wide ? ' wall-card__preview--wide' : '') + (item.tabbar ? ' wall-card__preview--tabbar' : '');
    return (
      '<article class="lg-card lg-glass wall-card" id="comp-' + item.id + '">' +
        '<header>' +
          '<h4 class="wall-card__name">' + item.name + '</h4>' +
          '<p class="wall-card__desc">' + item.desc + '</p>' +
        '</header>' +
        '<div class="' + previewCls + '">' + item.preview + '</div>' +
        '<div class="wall-card__foot">' +
          '<button type="button" class="lg-button lg-button--ghost lg-button--sm" data-lg-code-toggle aria-expanded="false">' +
            '<span class="lg-button__label">查看代码</span>' +
          '</button>' +
        '</div>' +
        '<div class="wall-card__code" hidden>' +
          '<div class="lg-snippet">' +
            '<div class="lg-snippet__bar">' +
              '<span class="lg-snippet__lang">html</span>' +
              '<button type="button" class="lg-snippet__copy">复制</button>' +
            '</div>' +
            '<pre class="lg-snippet__code"><code>' + escapeHtml(code) + '</code></pre>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /** 渲染跳转分组与卡片墙 */
  function render() {
    var jump = document.getElementById('wall-jump');
    var wall = document.getElementById('component-wall');
    if (!jump || !wall) return;

    var jumpHtml = '';
    var wallHtml = '';
    var total = 0;

    for (var i = 0; i < GROUPS.length; i++) {
      var group = GROUPS[i];
      total += group.items.length;
      jumpHtml += '<a class="wall-jump__chip" href="#wall-' + group.id + '">' + group.name + '（' + group.items.length + '）</a>';

      var cards = '';
      for (var j = 0; j < group.items.length; j++) cards += cardHtml(group.items[j]);
      wallHtml +=
        '<section class="wall-group" id="wall-' + group.id + '">' +
          '<h3 class="wall-group__title">' + group.name + '<span class="wall-group__count">' + group.items.length + ' 类</span></h3>' +
          '<div class="wall-grid">' + cards + '</div>' +
        '</section>';
    }

    jump.innerHTML = jumpHtml;
    wall.innerHTML = wallHtml;
    wall.dataset.count = String(total);
  }

  /** 查看代码 / 隐藏代码 切换（事件委托） */
  function bindToggles() {
    var wall = document.getElementById('component-wall');
    if (!wall) return;
    wall.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-lg-code-toggle]');
      if (!btn) return;
      var card = btn.closest('.wall-card');
      var codeBox = card && card.querySelector('.wall-card__code');
      if (!codeBox) return;
      var willOpen = codeBox.hidden;
      codeBox.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      var label = btn.querySelector('.lg-button__label');
      if (label) label.textContent = willOpen ? '隐藏代码' : '查看代码';
    });
  }

  render();
  bindToggles();

  /* 对动态注入的组件重新初始化（各模块按元素幂等守卫，静态部分不受影响） */
  if (window.LiquidGlass && typeof window.LiquidGlass.init === 'function') {
    window.LiquidGlass.init();
  }
})();