# liquid-glass-ui

iOS 风格「液态玻璃」动效 UI 组件库。零依赖（纯 CSS + 原生 JS），框架无关，同时覆盖 PC 与移动端两种形态。

设计思路借鉴 HeroUI 的「组件 + 设计令牌 + 行为模块」分层架构，但材质系统完全重写为 iOS 26 液态玻璃：背景透色、镜面高光跟随光源、边缘折射光带、弹簧过冲曲线与液态形变。

在线文档与组件示例：[https://liquid-glass.xingmasoft.com/](https://liquid-glass.xingmasoft.com/)（站点源码见仓库 `website/` 目录，界面直接使用本库组件渲染）。

## 特性

- **三层玻璃材质**：`backdrop-filter` 模糊基体 + 跟随光源的镜面高光（`::before`）+ 边缘折射光带（`::after`，mask 挖空只留边框）
- **深浅双主题**：`data-theme="light|dark"`，颜色角色成对定义，一键切换并本地记忆
- **光源跟随**：指针移动或移动端陀螺仪驱动 `--lg-light-x/y`，玻璃高光实时跟随
- **iOS 弹簧动效**：cubic-bezier 过冲曲线 + WAAPI，标签页/分段控制指示器 FLIP 弹簧滑动
- **减动效降级**：系统 `prefers-reduced-motion` 与应用内开关双通道，任一生效即关闭全部过渡与动画
- **可访问性**：焦点环、`aria-selected/checked/pressed`、44px 触控目标、读屏工具类
- **37 类组件**：按钮、卡片、导航栏（含底部标签栏）、弹窗、底部抽屉、标签页、分段控制、输入框、开关、滑块、Toast、徽章、进度条、加载器、复选框、单选框、评分、标签、折叠面板、下拉菜单、提示气泡、多行文本域、自动补全、验证码输入、数字步进器、代码片段、头像（含头像组）、分割线、骨架屏、键帽、面包屑、表格、分页、列表、警告条、空状态、轮播

## 目录结构

```
liquid-glass-ui/
├── src/
│   ├── css/
│   │   ├── 01-tokens.css        设计令牌（颜色/圆角/间距/弹簧曲线/时长）
│   │   ├── 02-themes.css        深浅主题与强调色预设
│   │   ├── 03-glass.css         玻璃材质三层结构
│   │   ├── 04-motion.css        动效关键帧与液态形变
│   │   ├── 05-a11y.css          焦点环/减动效/触控目标
│   │   └── components/          37 个组件样式
│   └── js/
│       ├── spring.js            弹簧动效引擎（WAAPI 封装、按压回弹）
│       ├── light-source.js      光源跟随（指针 + 陀螺仪）
│       ├── theme.js             主题/减动效/强调色
│       ├── tabs.js / segmented.js / switch.js / slider.js
│       ├── modal.js / sheet.js / toast.js / navbar.js / button.js
│       ├── accordion.js / chip.js / dropdown.js / pagination.js / rating.js
│       ├── snippet.js / list.js / autocomplete.js / otp.js / number-input.js
│       ├── alert.js / carousel.js / tilt.js
│       └── liquid-glass.js      入口：汇总初始化，挂载 window.LiquidGlass
├── dist/                        构建产物（单文件 CSS + JS）
├── demos/                       演示页：pc.html / mobile.html / components.html
├── website/                     官网：快速接入文档与组件示例（部署于域名根目录）
├── tests/                       单元 / 浏览器验收 / 效果图截取 / 官网冒烟脚本
├── 效果图/                       25 张全状态效果图（含官网与线上首屏）
├── build.mjs                    零依赖构建脚本（拼接 + 剥离 ESM）
└── package.json
```

验收脚本位于仓库 `tests/`：`unit.test.mjs`（单元）、`run-acceptance.mjs`（浏览器验收）、`capture-shots.mjs`（效果图截取）、`website-smoke.mjs`（官网冒烟）。全部效果图存放于仓库 `效果图/` 目录。

## 快速开始

### 方式一：script 标签（经典脚本）

```html
<link rel="stylesheet" href="dist/liquid-glass.css" />
<script src="dist/liquid-glass.js"></script>
```

脚本加载后自动初始化页面内全部组件行为；也可手动 `window.LiquidGlass.init(container)` 对局部容器初始化（幂等）。

### 方式二：ESM 工程接入

`dist/liquid-glass.js` 为经典脚本（构建时已剥离 export），在打包器中以副作用方式引入后从 window 读取：

```js
import './dist/liquid-glass.js';
import './dist/liquid-glass.css';

const LiquidGlass = window.LiquidGlass;
LiquidGlass.init();               // 或 LiquidGlass.init(局部容器)
```

若需真正的 ESM 入口，可直接引源码模块 `src/js/liquid-glass.js`（保留 export，需打包器处理）。

### 手动调用 API

```js
window.LG.toast.show({ title: '已保存', desc: '配置已生效', type: 'success' });
window.LG.modal.open('#my-modal');
window.LG.sheet.open('#my-sheet');
window.LG.theme.set('dark');      // 切换主题
window.LG.theme.setReduced(true); // 强制减动效
```

## 数据属性契约

| 属性 | 作用 |
| --- | --- |
| `data-lg-light` | 元素启用光源跟随高光（配合指针/陀螺仪） |
| `data-lg-press` | 元素启用按压弹簧回弹 |
| `data-lg-theme-toggle` | 点击切换深浅主题 |
| `data-lg-reduced-toggle` | 点击切换减动效标记 |
| `data-lg-accent="violet"` | 点击切换强调色预设（空值恢复默认） |
| `data-lg-modal-open="#id"` | 点击打开弹窗 |
| `data-lg-modal-close` / `data-lg-sheet-close` | 点击关闭弹窗/抽屉 |
| `data-lg-sheet-open="#id"` | 点击打开底部抽屉 |
| `data-lg-toast-demo="标题|描述"` | 点击弹出 Toast（可加 `data-lg-toast-type`） |
| `data-lg-loading-demo` | 点击使按钮进入加载态（`data-lg-loading-duration` 毫秒） |

组件行为全部基于 ARIA 属性与 BEM 类名（`.lg-button`、`.lg-tabs__item`、`.lg-switch` 等），可直接手写标记接入，无需框架绑定层。

## 主题与令牌

所有可调参数均为 `--lg-*` CSS 变量，例如：

```css
:root {
  --lg-color-accent: #0a84ff;
  --lg-radius-lg: 22px;
  --lg-spring-base: cubic-bezier(0.34, 1.56, 0.64, 1);
  --lg-glass-blur: 24px;
}
```

强调色预设通过 `<html data-accent="violet|teal|rose">` 切换；深浅主题通过 `<html data-theme="dark">` 切换，`theme.js` 会读取 `localStorage` 记忆并跟随系统偏好。

## 减动效

两条等效通道，任一生效即关闭全部过渡与动画：

1. 系统偏好 `prefers-reduced-motion: reduce`
2. `<html data-lg-reduced="true">`（应用内开关 `[data-lg-reduced-toggle]` 或 `LG.theme.setReduced(true)`）

JS 弹簧引擎（`LG.spring.isReduced()`）同样读取该状态，WAAPI 动画直接跳过。

## 构建与测试

```bash
npm run build              # 拼接 src 生成 dist/liquid-glass.css 与 .js
npm test                   # node --test 单元测试
npm run test:acceptance    # Playwright 浏览器验收（需先 build）
npm run test:website       # 官网冒烟验证（渲染、交互、控制台零错误）
npm run capture            # 截取 22 张效果图到 效果图/
```

验收脚本内置零依赖静态服务器（端口 8123/8124），演示页需经 HTTP 打开（浏览器不支持 file: 下的模块与样式行为差异）。

## 浏览器支持

依赖 `backdrop-filter`、`color-mix()`、`:focus-visible`、WAAPI，覆盖 Chrome/Edge 105+、Safari 16+、Firefox 113+。不支持 `backdrop-filter` 的环境自动退化为半透明底色，组件仍可用。

## 效果图

全部截图存放于 `效果图/` 目录，以下按分组预览。

### 总览与玻璃材质

![封面：液态玻璃组件库](效果图/00-封面-液态玻璃组件库.png)

![组件画廊：浅色主题](效果图/01-组件画廊-浅色.png)

![组件画廊：深色主题](效果图/02-组件画廊-深色.png)

![玻璃材质与光源特写](效果图/05-玻璃材质与光源特写.png)

### PC 端

![PC 仪表盘：浅色主题](效果图/03-PC仪表盘-浅色.png)

![PC 仪表盘：深色主题](效果图/04-PC仪表盘-深色.png)

![导航栏滚动加浓](效果图/14-导航栏-滚动加浓.png)

![键盘焦点可见](效果图/15-键盘焦点可见.png)

![窄视口响应式](效果图/16-窄视口响应式.png)

### 移动端

![移动端首页：浅色主题](效果图/10-移动端首页-浅色.png)

![移动端首页：深色主题](效果图/11-移动端首页-深色.png)

![底部抽屉：移动端](效果图/12-底部抽屉-移动端.png)

![移动端开关与滑块](效果图/13-移动端开关与滑块.png)

### 组件状态与交互

![按钮全部状态](效果图/06-按钮全部状态.png)

![标签页与分段控制](效果图/07-标签页与分段控制.png)

![弹窗展开](效果图/08-弹窗展开.png)

![Toast 通知](效果图/09-Toast通知.png)

### 更多组件

![选择控件：复选、单选、评分、标签](效果图/17-选择控件-复选单选评分标签.png)

![披露控件：折叠、下拉、气泡](效果图/18-披露控件-折叠下拉气泡.png)

![增强表单：补全、验证码、步进器](效果图/19-增强表单-补全验证码步进.png)

![数据展示：表格、分页、列表](效果图/20-数据展示-表格分页列表.png)

![杂项组件：轮播、警告条、空状态](效果图/21-杂项组件-轮播警告空态.png)

### 官网

![官网首页：浅色](效果图/23-官网首页-浅色.png)

![官网组件总览：深色](效果图/24-官网组件总览-深色.png)

![线上官网首屏](效果图/25-线上官网-首屏.png)