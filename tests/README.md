# liquid-glass-ui 验收测试

本目录存放液态玻璃组件库的验收脚本（TDD 先行编写）。

## 文件说明

| 文件 | 类型 | 作用 |
| --- | --- | --- |
| `unit.test.mjs` | 单元测试（node:test） | 校验设计令牌完整性、动效曲线合法性、14 类组件覆盖、零外部依赖、主题成对、减动效降级、构建产物 |
| `run-acceptance.mjs` | 浏览器验收（Playwright） | 内置静态服务器，实测 PC/移动/减动效三套场景：加载、组件齐全、玻璃材质、主题切换、各组件交互、光源跟随、响应式断点、控制台零错误 |
| `capture-shots.mjs` | 效果图截取（Playwright） | 将演示页多主题、多视口、多交互状态画面截取到工作区 `效果图/` 目录 |

## 运行顺序

```bash
cd liquid-glass-ui
npm install          # 安装 playwright 开发依赖
npm run build        # 生成 dist/ 单文件产物
npm test             # 单元测试
npm run test:acceptance   # 浏览器验收（自动起 8123 端口服务）
npm run capture      # 截取效果图到 ../效果图/
```

验收脚本自带零依赖静态服务器（端口 8123/8124），无需手动起服务。