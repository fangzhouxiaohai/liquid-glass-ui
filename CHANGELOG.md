# 变更记录

## v1.1.2 — 2026-12-14

移动端弹窗关闭按钮与导航菜单按钮适配。

### 修复

- `(pointer: coarse)` 下 `.lg-modal__close`、`.lg-navbar__toggle` 被 `min-height: 44px` 撑高后，固定尺寸的图标按钮变形成椭圆/畸变圆角矩形；改为保持视觉尺寸（32px 圆形、40px 圆角方形），触控热区由 `::after` 伪元素向外扩出 44×44，圆形观感与 PC 端一致
- `tests/run-acceptance.mjs` 增加移动端弹窗关闭按钮几何回归断言（圆形 32px、伪元素热区 ≥44px），验收共 33 项

### 调整

- README 增加效果图预览分区，打开仓库主页即可直观查看 25 张截图
- 新增 `公众号文章.md` 微信公众号推广文稿
- 版本号升至 1.1.2

## v1.1.1 — 2026-12-14

移动端开关适配修复。

### 修复

- `(pointer: coarse)` 下 `.lg-switch` 的 `min-height: 44px` 扩大按钮热区后，轨道因 `inset: 0` 被撑成 52×44 的宽短形状、拨块因 `top: 2.5px` 绝对定位整体上移、偏离垂直中线 6.5px，真机上开关错位不协调；改为轨道与拨块均以按钮垂直中线居中（`top: 50%` 配 `translateY(-50%)` / 负 `margin-top`），触控设备保持 52×31 视觉比例与拨块居中，44px 触控热区保留
- `tests/run-acceptance.mjs` 增加移动端开关几何回归断言（热区 ≥44px、轨道高 31px、拨块与轨道中线偏移 ≤1px），验收共 32 项

### 调整

- 版本号升至 1.1.1（package.json、构建 banner、官网徽标、演示页页脚）

## v1.1.0 — 2026-12-14

组件扩充至 37 类，官网同步上线。

### 新增

- 23 类新组件样式：复选框、单选框、评分、标签、折叠面板、下拉菜单、提示气泡、多行文本域、自动补全、验证码输入、数字步进器、代码片段、头像（含头像组）、分割线、骨架屏、键帽、面包屑、表格、分页、列表、警告条、空状态、轮播
- 13 个新 JS 行为模块：accordion、chip、dropdown、pagination、rating、snippet、list、autocomplete、otp、number-input、alert、carousel、tilt；均以 CustomEvent 广播变更（如 `lg-accordion-change`、`lg-otp-complete`）
- `demos/components.html` 新增 5 个分区：选择控件、披露控件、增强表单、数据展示、杂项组件
- 官网 `website/`：快速接入文档与全部组件示例，界面直接使用本库渲染；部署于 https://liquid-glass.xingmasoft.com/
- 新主题令牌 `--lg-field-fill`、`--lg-skeleton-base`、`--lg-skeleton-shine`：凹槽控件与骨架屏在深浅主题下均形成清晰边界
- `tests/run-acceptance.mjs` 增加 9 项画廊交互检查（共 31 项）；`tests/capture-shots.mjs` 增加 5 张截图（共 22 张）
- `tests/website-smoke.mjs` 官网冒烟脚本（20 项检查）；官网截图 2 张与线上首屏 1 张入 `效果图/`（共 25 张）

### 调整

- 输入框、多行文本域、验证码格、步进器容器填充由 `--lg-color-surface` 混值改为 `--lg-field-fill` 主题令牌，修复浅色主题下凹槽控件无边界、深色主题下骨架屏不可见的问题
- 版本号升至 1.1.0（package.json、构建 banner、演示页页脚）

### 验证结果

- 单元测试 9/9 通过
- 浏览器验收 31/31 通过（含新组件交互与画廊控制台零错误）
- 效果图 22/22 张生成于 `效果图/`，抽查新增 5 张与修复后的表单、骨架屏分区渲染正常

## v1.0.0 — 2026-12-14

首个版本：iOS 液态玻璃动效 UI 组件库完整落地。

### 新增

- 设计令牌体系 `01-tokens.css`：颜色角色、圆角、间距、字号、弹簧曲线、时长、触控目标、光源坐标全部 `--lg-*` 变量化
- 深浅双主题与强调色预设 `02-themes.css`：`data-theme` / `data-accent` 切换，localStorage 记忆，跟随系统偏好
- 三层玻璃材质 `03-glass.css`：模糊基体、光源跟随镜面高光、边缘折射光带（mask 挖空只留边框）
- 动效层 `04-motion.css`：弹簧过冲关键帧、液态形变、微光扫描
- 可访问性层 `05-a11y.css`：键盘焦点环、减动效双通道降级、44px 触控目标、读屏工具类
- 14 类组件样式：按钮、卡片、导航栏（含底部标签栏）、弹窗、底部抽屉、标签页、分段控制、输入框、开关、滑块、Toast、徽章、进度条、加载器
- JS 行为模块 13 个：弹簧引擎、光源跟随（指针 + 陀螺仪）、主题、标签页、分段控制、开关、滑块、弹窗、抽屉（含拖拽下滑关闭）、Toast、导航栏、加载按钮、入口汇总初始化
- 零依赖构建脚本 `build.mjs`：按层序拼接 CSS、剥离 ESM 后拼接 JS，产出单文件 `dist/`
- 三个演示页：`demos/components.html`（组件画廊）、`demos/pc.html`（PC 仪表盘）、`demos/mobile.html`（移动端控制面板）
- 验收脚本：`tests/unit.test.mjs`（单元 9 项）、`tests/run-acceptance.mjs`（浏览器验收 22 项）、`tests/capture-shots.mjs`（效果图 17 张）
- `README.md` 中文使用文档与本变更记录

### 修复与调整

- `build.mjs` 中 `SRC_JS` 路径三元表达式笔误清理为明确写法
- `theme.js` 强调色空值（`data-lg-accent=""`）由无操作改为恢复默认强调色并清除记忆
- `tests/run-acceptance.mjs` 减动效时长断言改为数值解析，兼容 Chromium 将 `0.01ms` 序列化为 `1e-05s` 的写法（阈值 1ms）

### 验证结果

- 单元测试 9/9 通过
- 浏览器验收 22/22 通过（PC 交互、移动端交互、减动效降级、双端控制台零错误）
- 效果图 17/17 张生成于 `../效果图/`，抽查封面、玻璃特写、移动端首页、抽屉、Toast、焦点环、深色画廊渲染正常