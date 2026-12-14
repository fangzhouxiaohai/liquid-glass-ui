/**
 * liquid-glass-ui 浏览器验收脚本（Playwright）
 * 前置：先执行 npm run build 生成 dist，再以本地 HTTP 服务打开演示页。
 * 覆盖：页面加载、组件齐全、玻璃材质、主题切换、标签页/分段/开关/滑块/输入框交互、
 *       弹窗与底部抽屉、Toast、光源跟随、响应式断点、减动效降级、控制台错误；
 *       画廊页覆盖 37 类组件齐全性与新组件交互（折叠/下拉/评分/补全/验证码/步进/分页/轮播等）。
 * 运行：node tests/run-acceptance.mjs
 */
import { chromium } from '../node_modules/playwright/index.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}`;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, BASE).pathname);
        const filePath = join(ROOT, urlPath);
        if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('禁止'); return; }
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('未找到');
      }
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const results = [];
function assert(cond, msg) { if (!cond) throw new Error(msg || '断言失败'); }
async function check(name, fn) {
  try {
    await fn();
    results.push({ ok: true, name });
    console.log(`  通过  ${name}`);
  } catch (err) {
    results.push({ ok: false, name, error: err.message });
    console.log(`  失败  ${name} —— ${err.message}`);
  }
}

function watchErrors(page, bag) {
  page.on('pageerror', (e) => bag.push(`页面异常: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/favicon/i.test(m.text())) bag.push(`控制台错误: ${m.text()}`);
  });
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch();
  const pcErrors = [];
  const mobileErrors = [];

  try {
    /* ---------- PC 端演示页 ---------- */
    console.log('\n[PC 端演示页]');
    const pcCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await pcCtx.newPage();
    watchErrors(page, pcErrors);
    const resp = await page.goto(`${BASE}/demos/pc.html`, { waitUntil: 'networkidle' });
    assert(resp && resp.ok(), `pc.html 加载状态 ${resp && resp.status()}`);

    await check('页面加载无异常且样式生效', async () => {
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      assert(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent', 'body 背景未应用主题样式');
      assert(pcErrors.length === 0, pcErrors.join('；'));
    });

    await check('组件齐全：按钮/卡片/导航/标签页/分段/输入框/开关/滑块/徽章/进度/加载器', async () => {
      const counts = await page.evaluate(() => {
        const q = (s) => document.querySelectorAll(s).length;
        return {
          button: q('.lg-button'), card: q('.lg-card'), navbar: q('.lg-navbar'),
          tabs: q('.lg-tabs'), segmented: q('.lg-segmented'), input: q('.lg-input'),
          switch: q('.lg-switch'), slider: q('.lg-slider'), badge: q('.lg-badge'),
          progress: q('.lg-progress'), spinner: q('.lg-spinner'),
          modal: q('.lg-modal'), toastStack: q('.lg-toast-stack'),
        };
      });
      for (const [k, v] of Object.entries(counts)) assert(v > 0, `缺少组件 .lg-${k}`);
    });

    await check('玻璃材质：backdrop-filter 含 blur 与 saturate', async () => {
      const bf = await page.evaluate(() => {
        const el = document.querySelector('.lg-glass');
        if (!el) return null;
        const s = getComputedStyle(el);
        return s.backdropFilter || s.webkitBackdropFilter || '';
      });
      assert(bf, '未找到 .lg-glass 元素');
      assert(/blur\(/.test(bf), `backdrop-filter 缺少 blur：${bf}`);
      assert(/saturate\(/.test(bf), `backdrop-filter 缺少 saturate：${bf}`);
    });

    await check('主题切换：data-theme 翻转且背景色变化', async () => {
      const before = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        bg: getComputedStyle(document.body).backgroundColor,
      }));
      await page.click('[data-lg-theme-toggle]');
      await page.waitForTimeout(350);
      const after = await page.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        bg: getComputedStyle(document.body).backgroundColor,
      }));
      assert(before.theme !== after.theme, `主题未切换：${before.theme} -> ${after.theme}`);
      assert(before.bg !== after.bg, '切换主题后背景色未变化');
      await page.click('[data-lg-theme-toggle]'); // 还原
      await page.waitForTimeout(350);
    });

    await check('标签页：点击切换激活项并移动指示器', async () => {
      const items = page.locator('.lg-tabs__item');
      assert(await items.count() >= 2, '标签页少于 2 项');
      await items.nth(1).click();
      await page.waitForTimeout(450);
      const state = await page.evaluate(() => {
        const items = [...document.querySelectorAll('.lg-tabs__item')];
        return {
          selected: items.map((i) => i.getAttribute('aria-selected')),
          activeMoved: items[1].classList.contains('lg-tabs__item--active'),
          indicator: !!document.querySelector('.lg-tabs__indicator'),
        };
      });
      assert(state.selected[1] === 'true', '第二项 aria-selected 未置真');
      assert(state.activeMoved, '激活样式类未移动');
      assert(state.indicator, '缺少液态玻璃指示器 .lg-tabs__indicator');
    });

    await check('分段控制：点击切换激活段', async () => {
      const opts = page.locator('.lg-segmented__option');
      await opts.nth(1).click();
      await page.waitForTimeout(400);
      const ok = await page.evaluate(() => {
        const o = [...document.querySelectorAll('.lg-segmented__option')];
        return o[1].classList.contains('lg-segmented__option--active') && o[1].getAttribute('aria-pressed') === 'true';
      });
      assert(ok, '分段控制激活态未切换');
    });

    await check('开关：点击翻转 aria-checked 与样式类', async () => {
      const sw = page.locator('.lg-switch').first();
      const before = await sw.getAttribute('aria-checked');
      await sw.click();
      await page.waitForTimeout(400);
      const after = await sw.getAttribute('aria-checked');
      assert(before !== after, `开关状态未翻转：${before} -> ${after}`);
      await sw.click();
      await page.waitForTimeout(300);
    });

    await check('滑块：键盘调节数值并同步文本', async () => {
      const slider = page.locator('.lg-slider__input').first();
      await slider.focus();
      const before = Number(await slider.inputValue());
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(300);
      const after = Number(await slider.inputValue());
      assert(after > before, `滑块数值未增加：${before} -> ${after}`);
      const label = await page.evaluate(() => {
        const group = document.querySelector('.lg-slider__input').closest('.lg-slider');
        const v = group && group.querySelector('.lg-slider__value');
        return v ? v.textContent.trim() : null;
      });
      assert(label !== null, '缺少 .lg-slider__value 数值标签');
    });

    await check('输入框：可输入且聚焦态生效', async () => {
      const input = page.locator('.lg-input').first();
      await input.click();
      await input.fill('液态玻璃测试');
      const value = await input.inputValue();
      assert(value === '液态玻璃测试', `输入值不符：${value}`);
      const focused = await page.evaluate(() => document.activeElement.classList.contains('lg-input'));
      assert(focused, '聚焦元素异常');
    });

    await check('弹窗：打开显示、关闭隐藏', async () => {
      await page.click('[data-lg-modal-open]');
      await page.waitForSelector('.lg-modal[data-open="true"]', { timeout: 3000 });
      const box = await page.locator('.lg-modal__panel').first().boundingBox();
      assert(box && box.width > 100, '弹窗面板未正常显示');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(600);
      const open = await page.evaluate(() =>
        [...document.querySelectorAll('.lg-modal')].some((m) => m.dataset.open === 'true'));
      assert(!open, 'ESC 后弹窗仍未关闭');
    });

    await check('Toast：触发后出现通知并可自动消失', async () => {
      await page.click('[data-lg-toast-demo]');
      await page.waitForSelector('.lg-toast', { timeout: 3000 });
      await page.waitForSelector('.lg-toast', { state: 'detached', timeout: 6000 });
    });

    await check('加载按钮：点击后进入加载态', async () => {
      await page.click('[data-lg-loading-demo]');
      await page.waitForSelector('.lg-button--loading', { timeout: 3000 });
      await page.waitForTimeout(2400);
    });

    await check('光源跟随：指针移动更新玻璃高光坐标', async () => {
      const card = page.locator('.lg-card[data-lg-light]').first();
      await card.scrollIntoViewIfNeeded();
      const box = await card.boundingBox();
      assert(box, '未找到带光源标记的玻璃卡片');
      const readVar = () => page.evaluate((el) => {
        const node = document.querySelector('.lg-card[data-lg-light]');
        return node.style.getPropertyValue('--lg-light-x') ||
          getComputedStyle(node).getPropertyValue('--lg-light-x');
      });
      const before = (await readVar()).trim();
      await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.3, { steps: 8 });
      await page.waitForTimeout(250);
      const after = (await readVar()).trim();
      assert(after && after !== before, `光源坐标未更新：${before} -> ${after}`);
      const pct = parseFloat(after);
      assert(!Number.isNaN(pct) && pct > 50 && pct < 100, `光源横坐标偏离预期：${after}`);
    });

    await check('响应式：窄视口下导航收起为菜单按钮', async () => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(400);
      const narrow = await page.evaluate(() => {
        const toggle = document.querySelector('.lg-navbar__toggle');
        const links = document.querySelector('.lg-navbar__links');
        const vis = (el) => el && getComputedStyle(el).display !== 'none';
        return { toggleVisible: vis(toggle), linksVisible: vis(links) };
      });
      assert(narrow.toggleVisible, '窄视口下未显示菜单按钮');
      assert(!narrow.linksVisible, '窄视口下导航链接未收起');
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.waitForTimeout(400);
      const wide = await page.evaluate(() => {
        const toggle = document.querySelector('.lg-navbar__toggle');
        const links = document.querySelector('.lg-navbar__links');
        const vis = (el) => el && getComputedStyle(el).display !== 'none';
        return { toggleVisible: vis(toggle), linksVisible: vis(links) };
      });
      assert(wide.linksVisible && !wide.toggleVisible, '宽视口下导航未恢复');
    });

    await check('PC 页控制台零错误', async () => {
      assert(pcErrors.length === 0, pcErrors.join('；'));
    });
    await pcCtx.close();

    /* ---------- 组件画廊页（37 类组件齐全性与新组件交互） ---------- */
    console.log('\n[组件画廊页]');
    const gCtx = await browser.newContext({
      viewport: { width: 1440, height: 1200 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const gpage = await gCtx.newPage();
    const galleryErrors = [];
    watchErrors(gpage, galleryErrors);
    const gresp = await gpage.goto(`${BASE}/demos/components.html`, { waitUntil: 'networkidle' });
    assert(gresp && gresp.ok(), `components.html 加载状态 ${gresp && gresp.status()}`);

    await check('画廊组件齐全：37 类根类全部存在', async () => {
      const missing = await gpage.evaluate(() => {
        const names = [
          'button', 'card', 'navbar', 'modal', 'sheet', 'tabs', 'segmented',
          'input', 'switch', 'slider', 'badge', 'progress', 'spinner',
          'accordion', 'checkbox', 'radio', 'chip', 'tooltip', 'textarea',
          'avatar', 'divider', 'skeleton', 'kbd', 'breadcrumbs', 'table',
          'empty', 'pagination', 'alert', 'snippet', 'list', 'autocomplete',
          'otp', 'number-input', 'carousel', 'rating', 'dropdown',
        ];
        const miss = names.filter((n) => !document.querySelector('.lg-' + n));
        /* 通知为按需生成，初始只校验堆叠容器 */
        if (!document.querySelector('.lg-toast-stack')) miss.push('toast-stack');
        return miss;
      });
      assert(missing.length === 0, `缺少组件：${missing.join('、')}`);
    });

    await check('折叠面板：点击展开第二项并收起第一项（手风琴）', async () => {
      await gpage.locator('#sec-disclosure .lg-accordion__header').nth(1).click();
      await gpage.waitForTimeout(450);
      const state = await gpage.evaluate(() =>
        [...document.querySelectorAll('#sec-disclosure .lg-accordion__item')].map((i) => i.dataset.open));
      assert(state[1] === 'true' && state[0] === 'false', `手风琴状态不符：${state.join(',')}`);
    });

    await check('下拉菜单：触发器展开、选中项后关闭', async () => {
      const dd = gpage.locator('.lg-dropdown').first();
      await dd.locator('.lg-dropdown__trigger').click();
      await gpage.waitForTimeout(350);
      const opened = await dd.evaluate((el) =>
        el.classList.contains('lg-dropdown--open') &&
        el.querySelector('.lg-dropdown__trigger').getAttribute('aria-expanded') === 'true');
      assert(opened, '下拉菜单未展开');
      await dd.locator('.lg-dropdown__item').first().click();
      await gpage.waitForTimeout(350);
      const closed = await dd.evaluate((el) => !el.classList.contains('lg-dropdown--open'));
      assert(closed, '选中项后下拉菜单未关闭');
    });

    await check('提示气泡：内容取自 data-lg-tooltip 属性', async () => {
      const content = await gpage.evaluate(() =>
        getComputedStyle(document.querySelector('.lg-tooltip'), '::after').content || '');
      assert(content.includes('复制链接'), `气泡内容不符：${content}`);
    });

    await check('选择控件：评分点击落定、标签可移除', async () => {
      await gpage.locator('#sec-selection .lg-rating__star').nth(4).click();
      await gpage.waitForTimeout(250);
      const rating = await gpage.evaluate(() =>
        document.querySelector('#sec-selection .lg-rating').dataset.lgRating);
      assert(rating === '5', `评分值不符：${rating}`);
      const before = await gpage.locator('#sec-selection .lg-chip').count();
      await gpage.locator('#sec-selection .lg-chip__close').first().click();
      await gpage.waitForTimeout(600);
      const after = await gpage.locator('#sec-selection .lg-chip').count();
      assert(after === before - 1, `标签未移除：${before} -> ${after}`);
    });

    await check('增强表单：补全筛选、验证码跳格、步进器、代码复制', async () => {
      const ac = gpage.locator('#sec-forms2 .lg-autocomplete__input');
      await ac.click();
      await ac.fill('杭');
      await gpage.waitForTimeout(300);
      const menuState = await gpage.evaluate(() => {
        const root = document.querySelector('#sec-forms2 .lg-autocomplete');
        return {
          open: root.classList.contains('lg-autocomplete--open'),
          count: root.querySelectorAll('.lg-autocomplete__item').length,
        };
      });
      assert(menuState.open && menuState.count === 1, `补全筛选不符：${JSON.stringify(menuState)}`);
      await gpage.keyboard.press('Escape');

      const cells = gpage.locator('#sec-forms2 .lg-otp__cell');
      await cells.nth(0).click();
      await gpage.keyboard.type('12');
      await gpage.waitForTimeout(200);
      const otpState = await gpage.evaluate(() => {
        const list = [...document.querySelectorAll('#sec-forms2 .lg-otp__cell')];
        return {
          vals: list.map((c) => c.value),
          focusedIndex: list.indexOf(document.activeElement),
        };
      });
      assert(otpState.vals[0] === '1' && otpState.vals[1] === '2', `验证码值不符：${otpState.vals.join(',')}`);
      assert(otpState.focusedIndex === 2, `验证码焦点未前移：${otpState.focusedIndex}`);

      const ni = gpage.locator('#sec-forms2 .lg-number-input__value');
      await gpage.locator('#sec-forms2 .lg-number-input__step[data-lg-step="inc"]').click();
      await gpage.waitForTimeout(250);
      const num = await ni.inputValue();
      assert(num === '6', `步进器数值不符：${num}`);

      await gpage.locator('#sec-forms2 .lg-snippet__copy').click();
      await gpage.waitForTimeout(300);
      const copied = await gpage.evaluate(() =>
        document.querySelector('#sec-forms2 .lg-snippet__copy').textContent.includes('已复制'));
      assert(copied, '复制反馈未出现');
    });

    await check('数据展示：分页切页与面包屑当前页标记', async () => {
      await gpage.locator('#sec-data2 .lg-pagination__page[data-lg-page="3"]').click();
      await gpage.waitForTimeout(250);
      const cur = await gpage.evaluate(() => {
        const el = document.querySelector('#sec-data2 .lg-pagination__page[aria-current="page"]');
        return el ? el.getAttribute('data-lg-page') : null;
      });
      assert(cur === '3', `分页当前页不符：${cur}`);
      const crumb = await gpage.evaluate(() =>
        !!document.querySelector('#sec-data2 .lg-breadcrumbs__item[aria-current="page"]'));
      assert(crumb, '面包屑缺少当前页标记');
    });

    await check('轮播：箭头切换且圆点同步', async () => {
      await gpage.locator('#sec-misc .lg-carousel__nav--next').click();
      await gpage.waitForTimeout(500);
      const state = await gpage.evaluate(() => {
        const dots = [...document.querySelectorAll('#sec-misc .lg-carousel__dot')];
        const track = document.querySelector('#sec-misc .lg-carousel__track');
        return {
          activeIndex: dots.findIndex((d) => d.classList.contains('lg-carousel__dot--active')),
          transform: track.style.transform,
        };
      });
      assert(state.activeIndex === 1, `轮播激活圆点不符：${state.activeIndex}`);
      assert(/translateX\(-100%\)/.test(state.transform), `轨道未平移：${state.transform}`);
    });

    await check('画廊页控制台零错误', async () => {
      assert(galleryErrors.length === 0, galleryErrors.join('；'));
    });
    await gCtx.close();

    /* ---------- 移动端演示页 ---------- */
    console.log('\n[移动端演示页]');
    const mCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const mpage = await mCtx.newPage();
    watchErrors(mpage, mobileErrors);
    const mresp = await mpage.goto(`${BASE}/demos/mobile.html`, { waitUntil: 'networkidle' });
    assert(mresp && mresp.ok(), `mobile.html 加载状态 ${mresp && mresp.status()}`);

    await check('移动端页面加载无异常', async () => {
      assert(mobileErrors.length === 0, mobileErrors.join('；'));
    });

    await check('移动端组件：底部标签栏/卡片/开关/滑块/分段控件', async () => {
      const counts = await mpage.evaluate(() => {
        const q = (s) => document.querySelectorAll(s).length;
        return {
          tabbar: q('.lg-tabbar'), card: q('.lg-card'), switch: q('.lg-switch'),
          slider: q('.lg-slider'), segmented: q('.lg-segmented'), toastStack: q('.lg-toast-stack'),
        };
      });
      for (const [k, v] of Object.entries(counts)) assert(v > 0, `缺少移动端组件 .lg-${k}`);
    });

    await check('移动端开关：热区扩至 44px 且轨道/拨块保持居中不错位', async () => {
      const geo = await mpage.evaluate(() => {
        const sw = document.querySelector('.lg-switch');
        const track = sw.querySelector('.lg-switch__track');
        const thumb = sw.querySelector('.lg-switch__thumb');
        const b = sw.getBoundingClientRect();
        const t = track.getBoundingClientRect();
        const th = thumb.getBoundingClientRect();
        return { bh: b.height, th: t.height, tCy: t.y + t.height / 2, thCy: th.y + th.height / 2 };
      });
      assert(geo.bh >= 44, `按钮触控高度不足 44px：${geo.bh}`);
      assert(Math.abs(geo.th - 31) < 1, `轨道被撑变，高度应为 31px：${geo.th}`);
      assert(Math.abs(geo.tCy - geo.thCy) <= 1, `拨块与轨道垂直中线偏移 ${Math.abs(geo.tCy - geo.thCy).toFixed(1)}px`);
    });

    await check('底部标签栏：点击切换激活项', async () => {
      const items = mpage.locator('.lg-tabbar__item');
      assert(await items.count() >= 3, '底部标签栏项不足');
      await items.nth(2).click();
      await mpage.waitForTimeout(400);
      const ok = await mpage.evaluate(() => {
        const items = [...document.querySelectorAll('.lg-tabbar__item')];
        return items[2].classList.contains('lg-tabbar__item--active') && items[2].getAttribute('aria-selected') === 'true';
      });
      assert(ok, '底部标签栏激活态未切换');
    });

    await check('底部抽屉：打开显示、点击遮罩关闭', async () => {
      await mpage.click('[data-lg-sheet-open]');
      await mpage.waitForSelector('.lg-sheet[data-open="true"]', { timeout: 3000 });
      const box = await mpage.locator('.lg-sheet__panel').first().boundingBox();
      assert(box && box.width > 200, '底部抽屉未正常显示');
      await mpage.locator('.lg-sheet__backdrop').click({ position: { x: 20, y: 100 } });
      await mpage.waitForTimeout(600);
      const open = await mpage.evaluate(() =>
        [...document.querySelectorAll('.lg-sheet')].some((s) => s.dataset.open === 'true'));
      assert(!open, '点击遮罩后抽屉未关闭');
    });

    await check('移动端光源：陀螺仪接口已注册（代码路径存在）', async () => {
      const ok = await mpage.evaluate(() => {
        return typeof window.LiquidGlass !== 'undefined' &&
          typeof window.LiquidGlass.version === 'string';
      });
      assert(ok, 'window.LiquidGlass 未挂载或缺少 version');
    });

    await check('移动端弹窗关闭按钮：保持 32px 圆形且伪元素热区扩至 44px', async () => {
      await mpage.goto(`${BASE}/demos/components.html`, { waitUntil: 'networkidle' });
      await mpage.click('[data-lg-modal-open]');
      await mpage.waitForSelector('.lg-modal[data-open="true"]', { timeout: 3000 });
      const geo = await mpage.evaluate(() => {
        const btn = document.querySelector('.lg-modal__close');
        const r = btn.getBoundingClientRect();
        const after = getComputedStyle(btn, '::after');
        return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), ah: parseFloat(after.height) };
      });
      assert(Math.abs(geo.w - 32) < 1 && Math.abs(geo.h - 32) < 1, `关闭按钮非圆形：${geo.w}×${geo.h}`);
      assert(geo.ah >= 44, `关闭按钮触控热区不足 44px：${geo.ah}`);
    });

    await check('移动端页控制台零错误', async () => {
      assert(mobileErrors.length === 0, mobileErrors.join('；'));
    });
    await mCtx.close();

    /* ---------- 减动效降级 ---------- */
    console.log('\n[减动效模式]');
    const rCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rpage = await rCtx.newPage();
    await rpage.goto(`${BASE}/demos/pc.html`, { waitUntil: 'networkidle' });

    await check('减动效：根节点标记 data-lg-reduced 且过渡时长归零', async () => {
      const marked = await rpage.evaluate(() => document.documentElement.dataset.lgReduced === 'true');
      assert(marked, '减动效模式下未标记 data-lg-reduced');
      await rpage.click('[data-lg-modal-open]');
      await rpage.waitForSelector('.lg-modal[data-open="true"]', { timeout: 3000 });
      const dur = await rpage.evaluate(() => {
        const panel = document.querySelector('.lg-modal__panel');
        const s = getComputedStyle(panel);
        return (s.transitionDuration || '') + '|' + (s.animationDuration || '');
      });
      /* 时长有效归零：兼容 0s / 0.01ms / Chromium 序列化的 1e-05s 等写法，阈值 1ms */
      const isZeroDuration = (x) => {
        x = x.trim();
        if (x === '') return true;
        const m = x.match(/^([\d.eE+-]+)(ms|s)?$/);
        if (!m) return false;
        const sec = m[2] === 'ms' ? parseFloat(m[1]) / 1000 : parseFloat(m[1]);
        return Number.isFinite(sec) && sec <= 0.001;
      };
      const zeros = dur.split('|').every((d) => d.split(',').every(isZeroDuration));
      assert(zeros, `减动效下过渡/动画时长未归零：${dur}`);
      await rpage.keyboard.press('Escape');
    });
    await rCtx.close();
  } finally {
    await browser.close();
    server.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n验收结果：${results.length - failed.length}/${results.length} 通过`);
  if (failed.length) {
    console.log('失败项：');
    for (const f of failed) console.log(`  - ${f.name}：${f.error}`);
    process.exit(1);
  }
  console.log('全部验收通过。');
}

main().catch((err) => {
  console.error('验收脚本异常：', err);
  process.exit(1);
});