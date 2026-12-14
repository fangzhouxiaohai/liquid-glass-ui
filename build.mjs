/**
 * 零依赖构建脚本
 * 将 src/css 全部样式按层序拼接为 dist/liquid-glass.css，
 * 将 src/js 各模块按依赖序拼接为 dist/liquid-glass.js（剥离 ESM export 语法）。
 * 运行：node build.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC_CSS = join(ROOT, 'src', 'css');
const SRC_JS = join(ROOT, 'src', 'js');
const DIST = join(ROOT, 'dist');

/* 核心层顺序：令牌 → 主题 → 玻璃材质 → 动效 → 可访问性 */
const CORE_CSS = [
  '01-tokens.css',
  '02-themes.css',
  '03-glass.css',
  '04-motion.css',
  '05-a11y.css',
];

/* 组件层顺序（与单元测试清单一致） */
const COMPONENT_CSS = [
  'button', 'card', 'navbar', 'modal', 'sheet', 'tabs', 'segmented',
  'input', 'switch', 'slider', 'toast', 'badge', 'progress', 'spinner',
  'accordion', 'checkbox', 'radio', 'chip', 'tooltip',
  'textarea', 'avatar', 'divider', 'skeleton', 'kbd',
  'breadcrumbs', 'table', 'empty', 'pagination', 'alert',
  'snippet', 'list', 'autocomplete', 'otp', 'number-input',
  'carousel', 'rating', 'dropdown',
];

/* JS 模块拼接顺序：核心引擎在前，入口在后 */
const MODULE_JS = [
  'spring', 'light-source', 'theme',
  'tabs', 'segmented', 'switch', 'slider', 'modal', 'sheet', 'toast',
  'navbar', 'button',
  'accordion', 'chip', 'dropdown', 'pagination', 'rating', 'snippet',
  'list', 'autocomplete', 'otp', 'number-input', 'alert', 'carousel', 'tilt',
  'liquid-glass',
];

const read = (p) => readFileSync(p, 'utf8');

function banner(kind) {
  return [
    '/* ============================================================',
    ` * liquid-glass-ui v1.1.2 — ${kind}`,
    ' * iOS 液态玻璃动效 UI 组件库（构建产物，由 build.mjs 生成）',
    ' * ============================================================ */',
  ].join('\n');
}

/* ---------- CSS ---------- */
const cssParts = [banner('CSS')];
for (const file of CORE_CSS) {
  cssParts.push(read(join(SRC_CSS, file)));
}
for (const name of COMPONENT_CSS) {
  cssParts.push(read(join(SRC_CSS, 'components', name + '.css')));
}
/* 兜底：清单之外新增的组件文件也一并收入，避免遗漏 */
const extraCss = readdirSync(join(SRC_CSS, 'components'))
  .filter((f) => f.endsWith('.css') && !COMPONENT_CSS.includes(f.replace(/\.css$/, '')));
for (const file of extraCss) {
  console.warn(`[build] 提示：收入清单外组件样式 ${file}`);
  cssParts.push(read(join(SRC_CSS, 'components', file)));
}
const cssOut = cssParts.join('\n\n') + '\n';

/* ---------- JS ---------- */
/** 剥离 ESM 语法，使拼接产物可作为经典脚本运行 */
function stripEsm(code) {
  return code
    .replace(/^\s*import\s[^;]+;\s*$/gm, '')
    .replace(/^\s*export\s+default\s+/gm, '')
    .replace(/^\s*export\s+const\s+/gm, 'const ')
    .replace(/^\s*export\s+let\s+/gm, 'let ')
    .replace(/^\s*export\s+function\s+/gm, 'function ')
    .replace(/^\s*export\s+\{[^}]*\}\s*;?\s*$/gm, '');
}

const jsParts = [banner('JS')];
for (const name of MODULE_JS) {
  jsParts.push(stripEsm(read(join(SRC_JS, name + '.js'))));
}
/* 兜底：清单之外的模块文件收入并提示 */
const extraJs = readdirSync(SRC_JS)
  .filter((f) => f.endsWith('.js') && !MODULE_JS.includes(f.replace(/\.js$/, '')));
for (const file of extraJs) {
  console.warn(`[build] 提示：收入清单外模块 ${file}`);
  jsParts.push(stripEsm(read(join(SRC_JS, file))));
}
const jsOut = jsParts.join('\n\n') + '\n';

/* ---------- 输出 ---------- */
mkdirSync(DIST, { recursive: true });
writeFileSync(join(DIST, 'liquid-glass.css'), cssOut);
writeFileSync(join(DIST, 'liquid-glass.js'), jsOut);

console.log(`[build] dist/liquid-glass.css  ${(Buffer.byteLength(cssOut) / 1024).toFixed(1)} KB`);
console.log(`[build] dist/liquid-glass.js   ${(Buffer.byteLength(jsOut) / 1024).toFixed(1)} KB`);
console.log('[build] 构建完成');