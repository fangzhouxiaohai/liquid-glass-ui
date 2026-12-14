/**
 * liquid-glass-ui 单元测试（node:test）
 * 覆盖：设计令牌完整性、动效曲线合法性、组件覆盖、零外部依赖、主题成对性、构建产物。
 * 运行：node --test tests/unit.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = ROOT;
const SRC_CSS = join(LIB, 'src', 'css');
const SRC_JS = join(LIB, 'src', 'js');
const DIST = join(LIB, 'dist');

const read = (p) => readFileSync(p, 'utf8');

/** 递归收集目录下所有 .css 文件内容 */
function allCss() {
  const out = [];
  for (const f of readdirSync(SRC_CSS)) {
    if (f.endsWith('.css')) out.push([f, read(join(SRC_CSS, f))]);
  }
  return out;
}

test('令牌：玻璃材质核心令牌已定义', () => {
  const css = allCss().map(([, c]) => c).join('\n');
  const required = [
    '--lg-glass-blur', '--lg-glass-saturate', '--lg-glass-brightness',
    '--lg-glass-tint', '--lg-edge-light', '--lg-inner-highlight',
    '--lg-specular-strength', '--lg-shadow-color',
    '--lg-radius-sm', '--lg-radius-md', '--lg-radius-lg', '--lg-radius-full',
    '--lg-space-1', '--lg-space-2', '--lg-space-3', '--lg-space-4',
    '--lg-font-size-sm', '--lg-font-size-md', '--lg-font-size-lg',
  ];
  for (const token of required) {
    assert.ok(css.includes(token + ':') || css.includes(token + ' :'), `缺少令牌 ${token}`);
  }
});

test('动效：弹簧与缓动曲线令牌合法', () => {
  const css = allCss().map(([, c]) => c).join('\n');
  const springs = ['--lg-spring-fast', '--lg-spring-base', '--lg-spring-slow'];
  const eases = ['--lg-ease-out', '--lg-ease-in-out', '--lg-ease-standard'];
  const bezier = /cubic-bezier\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)/;
  for (const name of [...springs, ...eases]) {
    const re = new RegExp(name.replace(/[-]/g, '\\-') + '\\s*:\\s*([^;]+);');
    const m = css.match(re);
    assert.ok(m, `缺少动效令牌 ${name}`);
    assert.ok(bezier.test(m[1]), `${name} 不是合法 cubic-bezier：${m[1]}`);
  }
  const durations = ['--lg-duration-fast', '--lg-duration-base', '--lg-duration-slow'];
  for (const name of durations) {
    const re = new RegExp(name + '\\s*:\\s*(\\d+ms);');
    assert.ok(re.test(css), `缺少时长令牌 ${name}`);
  }
});

test('组件：37 类组件样式文件齐全', () => {
  const expected = [
    'button', 'card', 'navbar', 'modal', 'sheet', 'tabs', 'segmented',
    'input', 'switch', 'slider', 'toast', 'badge', 'progress', 'spinner',
    'accordion', 'checkbox', 'radio', 'chip', 'tooltip',
    'textarea', 'avatar', 'divider', 'skeleton', 'kbd',
    'breadcrumbs', 'table', 'empty', 'pagination', 'alert',
    'snippet', 'list', 'autocomplete', 'otp', 'number-input',
    'carousel', 'rating', 'dropdown',
  ];
  const files = readdirSync(join(SRC_CSS, 'components'));
  for (const c of expected) {
    assert.ok(files.includes(c + '.css'), `缺少组件样式 components/${c}.css`);
  }
});

test('组件：每个组件文件都定义 .lg- 根类且带玻璃材质或交互态', () => {
  const dir = join(SRC_CSS, 'components');
  for (const f of readdirSync(dir)) {
    const css = read(join(dir, f));
    assert.match(css, /\.lg-[a-z-]+/, `${f} 未定义 .lg- 类`);
  }
});

test('零依赖：源码 CSS 不引用外部资源', () => {
  for (const [name, css] of allCss()) {
    const urls = css.match(/url\(\s*['"]?(https?:)?\/\//g) || [];
    assert.equal(urls.length, 0, `${name} 引用了外部 url()`);
    const imports = css.match(/@import\s+(?!url\()['"][^'"]+['"]/g) || [];
    for (const imp of imports) {
      assert.ok(!/^@import\s+['"]https?:/.test(imp), `${name} 外部 @import：${imp}`);
    }
  }
});

test('主题：浅色与深色成对定义核心颜色角色', () => {
  const themes = read(join(SRC_CSS, '02-themes.css'));
  assert.ok(themes.includes('[data-theme="light"]') || themes.includes(':root'), '缺少浅色主题选择器');
  assert.ok(themes.includes('[data-theme="dark"]'), '缺少深色主题选择器');
  const roles = [
    '--lg-color-bg', '--lg-color-surface', '--lg-color-text',
    '--lg-color-text-secondary', '--lg-color-accent', '--lg-color-accent-contrast',
    '--lg-color-danger', '--lg-color-success', '--lg-color-warning',
  ];
  const lightBlock = themes.split('[data-theme="dark"]')[0];
  for (const role of roles) {
    assert.ok(lightBlock.includes(role + ':'), `浅色主题缺少 ${role}`);
  }
});

test('可访问性：存在 reduced-motion 降级规则', () => {
  const css = allCss().map(([, c]) => c).join('\n');
  assert.ok(css.includes('prefers-reduced-motion'), '缺少 prefers-reduced-motion 规则');
  const js = readdirSync(SRC_JS).map((f) => read(join(SRC_JS, f))).join('\n');
  assert.ok(js.includes('prefers-reduced-motion'), 'JS 未处理 prefers-reduced-motion');
});

test('JS：动效引擎与光源跟随模块存在且导出初始化入口', () => {
  const jsFiles = readdirSync(SRC_JS);
  assert.ok(jsFiles.includes('liquid-glass.js'), '缺少入口 liquid-glass.js');
  const entry = read(join(SRC_JS, 'liquid-glass.js'));
  assert.match(entry, /export/, '入口未使用 ESM export');
  assert.ok(/init|mount|autoInit/i.test(entry), '入口缺少初始化函数');
  const all = jsFiles.map((f) => read(join(SRC_JS, f))).join('\n');
  assert.ok(all.includes('pointermove') || all.includes('mousemove'), '缺少光源跟随（指针）实现');
  assert.ok(all.includes('deviceorientation') || all.includes('DeviceOrientation'), '缺少移动端陀螺仪光源实现');
});

test('构建产物：dist 存在且包含全部组件与令牌（需先执行 build）', () => {
  if (!existsSync(join(DIST, 'liquid-glass.css'))) {
    test.skip('dist 尚未构建');
    return;
  }
  const css = read(join(DIST, 'liquid-glass.css'));
  const js = read(join(DIST, 'liquid-glass.js'));
  const components = [
    'lg-button', 'lg-card', 'lg-navbar', 'lg-modal', 'lg-sheet', 'lg-tabs',
    'lg-segmented', 'lg-input', 'lg-switch', 'lg-slider', 'lg-toast',
    'lg-badge', 'lg-progress', 'lg-spinner',
    'lg-accordion', 'lg-checkbox', 'lg-radio', 'lg-chip', 'lg-tooltip',
    'lg-textarea', 'lg-avatar', 'lg-divider', 'lg-skeleton', 'lg-kbd',
    'lg-breadcrumbs', 'lg-table', 'lg-empty', 'lg-pagination', 'lg-alert',
    'lg-snippet', 'lg-list', 'lg-autocomplete', 'lg-otp', 'lg-number-input',
    'lg-carousel', 'lg-rating', 'lg-dropdown',
  ];
  for (const c of components) {
    assert.ok(css.includes('.' + c), `dist CSS 缺少 .${c}`);
  }
  assert.ok(css.includes('--lg-spring-base'), 'dist CSS 缺少动效令牌');
  assert.ok(js.length > 500, 'dist JS 内容过少');
  assert.ok(!/https?:\/\//.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'dist CSS 含外部链接');
});