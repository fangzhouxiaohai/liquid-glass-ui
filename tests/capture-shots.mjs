/**
 * liquid-glass-ui 效果图截取脚本（Playwright）
 * 将三个演示页在多种主题、视口、交互状态下的画面截取到 效果图/ 目录。
 * 运行：node tests/capture-shots.mjs
 */
import { chromium } from '../node_modules/playwright/index.mjs';
import http from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, '效果图');
const PORT = 8124;
const BASE = `http://127.0.0.1:${PORT}`;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const filePath = join(ROOT, decodeURIComponent(new URL(req.url, BASE).pathname));
        if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch { res.writeHead(404); res.end('未找到'); }
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const PAGE_URL = {
  pc: `${BASE}/demos/pc.html`,
  mobile: `${BASE}/demos/mobile.html`,
  gallery: `${BASE}/demos/components.html`,
};

/**
 * 截图清单。
 * page: 演示页；viewport: 视口；theme: 主题；fullPage: 整页；
 * clipSelector: 按元素裁剪；clip: 固定区域；prepare: 截图前交互钩子。
 */
const SHOTS = [
  { file: '00-封面-液态玻璃组件库.png', page: 'pc', viewport: [1440, 900], theme: 'light' },
  { file: '01-组件画廊-浅色.png', page: 'gallery', viewport: [1440, 1200], theme: 'light', fullPage: true },
  { file: '02-组件画廊-深色.png', page: 'gallery', viewport: [1440, 1200], theme: 'dark', fullPage: true },
  { file: '03-PC仪表盘-浅色.png', page: 'pc', viewport: [1440, 900], theme: 'light', fullPage: true },
  { file: '04-PC仪表盘-深色.png', page: 'pc', viewport: [1440, 900], theme: 'dark', fullPage: true },
  {
    file: '05-玻璃材质与光源特写.png', page: 'pc', viewport: [1440, 900], theme: 'light',
    clipSelector: '.lg-card--hero',
    prepare: async (page) => {
      const box = await page.locator('.lg-card--hero').first().boundingBox();
      if (box) await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.25, { steps: 10 });
      await page.waitForTimeout(400);
    },
  },
  {
    file: '06-按钮全部状态.png', page: 'gallery', viewport: [1440, 1200], theme: 'light',
    clipSelector: '#sec-button',
    prepare: async (page) => {
      await page.locator('.lg-button[data-lg-hover-demo]').first().hover();
      await page.waitForTimeout(300);
    },
  },
  { file: '07-标签页与分段控制.png', page: 'gallery', viewport: [1440, 1200], theme: 'light', clipSelector: '#sec-tabs' },
  {
    file: '08-弹窗展开.png', page: 'pc', viewport: [1440, 900], theme: 'light',
    clipSelector: '.lg-modal__panel',
    prepare: async (page) => {
      await page.click('[data-lg-modal-open]');
      await page.waitForSelector('.lg-modal[data-open="true"] .lg-modal__panel');
      await page.waitForTimeout(700);
    },
  },
  {
    file: '09-Toast通知.png', page: 'pc', viewport: [1440, 900], theme: 'light',
    clipSelector: '.lg-toast-stack',
    prepare: async (page) => {
      await page.click('[data-lg-toast-demo]');
      await page.waitForSelector('.lg-toast');
      await page.waitForTimeout(450);
    },
  },
  { file: '10-移动端首页-浅色.png', page: 'mobile', viewport: [390, 844], theme: 'light' },
  { file: '11-移动端首页-深色.png', page: 'mobile', viewport: [390, 844], theme: 'dark' },
  {
    file: '12-底部抽屉-移动端.png', page: 'mobile', viewport: [390, 844], theme: 'light',
    prepare: async (page) => {
      await page.click('[data-lg-sheet-open]');
      await page.waitForSelector('.lg-sheet[data-open="true"]');
      await page.waitForTimeout(700);
    },
  },
  { file: '13-移动端开关与滑块.png', page: 'mobile', viewport: [390, 844], theme: 'light', clipSelector: '#sec-settings' },
  {
    file: '14-导航栏-滚动加浓.png', page: 'pc', viewport: [1440, 900], theme: 'light',
    clipSelector: '.lg-navbar',
    prepare: async (page) => {
      await page.evaluate(() => window.scrollTo({ top: 480 }));
      await page.waitForTimeout(500);
    },
  },
  {
    file: '15-键盘焦点可见.png', page: 'pc', viewport: [1440, 900], theme: 'light',
    clipSelector: '#sec-actions',
    prepare: async (page) => {
      await page.locator('#sec-actions .lg-button').first().focus();
      await page.keyboard.press('Tab'); // 触发 :focus-visible 键盘焦点环
      await page.waitForTimeout(300);
    },
  },
  { file: '16-窄视口响应式.png', page: 'pc', viewport: [390, 844], theme: 'light' },
  {
    file: '17-选择控件-复选单选评分标签.png', page: 'gallery', viewport: [1440, 1600], theme: 'light',
    clipSelector: '#sec-selection',
    prepare: async (page) => {
      await page.locator('#sec-selection .lg-rating__star').nth(2).hover();
      await page.waitForTimeout(300);
    },
  },
  {
    file: '18-披露控件-折叠下拉气泡.png', page: 'gallery', viewport: [1440, 1600], theme: 'light',
    clipSelector: '#sec-disclosure',
    prepare: async (page) => {
      await page.locator('#sec-disclosure .lg-dropdown__trigger').first().click();
      await page.waitForTimeout(400);
    },
  },
  {
    file: '19-增强表单-补全验证码步进.png', page: 'gallery', viewport: [1440, 1600], theme: 'light',
    clipSelector: '#sec-forms2',
    prepare: async (page) => {
      const input = page.locator('#sec-forms2 .lg-autocomplete__input');
      await input.click();
      await input.fill('杭');
      await page.waitForTimeout(400);
    },
  },
  {
    file: '20-数据展示-表格分页列表.png', page: 'gallery', viewport: [1440, 1600], theme: 'light',
    clipSelector: '#sec-data2',
    prepare: async (page) => {
      await page.locator('#sec-data2 .lg-pagination__page[data-lg-page="2"]').click();
      await page.waitForTimeout(300);
    },
  },
  {
    file: '21-杂项组件-轮播警告空态.png', page: 'gallery', viewport: [1440, 1800], theme: 'dark',
    clipSelector: '#sec-misc',
    prepare: async (page) => {
      await page.locator('#sec-misc .lg-carousel__nav--next').click();
      await page.waitForTimeout(600);
    },
  },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch();
  let ok = 0;
  const failed = [];

  for (const shot of SHOTS) {
    const isMobile = shot.page === 'mobile';
    const ctx = await browser.newContext({
      viewport: { width: shot.viewport[0], height: shot.viewport[1] },
      isMobile, hasTouch: isMobile, deviceScaleFactor: isMobile ? 2 : 1.5,
    });
    const page = await ctx.newPage();
    try {
      await page.goto(PAGE_URL[shot.page], { waitUntil: 'networkidle' });
      if (shot.theme === 'dark') {
        await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
        await page.waitForTimeout(450);
      }
      if (shot.prepare) await shot.prepare(page);
      let clip;
      if (shot.clipSelector) {
        const el = page.locator(shot.clipSelector).first();
        const box = await el.boundingBox();
        if (box) {
          const pad = 16;
          clip = {
            x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad),
            width: Math.min(box.width + pad * 2, shot.viewport[0]),
            height: Math.min(box.height + pad * 2, shot.viewport[1]),
          };
        }
      }
      await page.screenshot({ path: join(OUT, shot.file), fullPage: shot.fullPage || false, clip });
      const s = await stat(join(OUT, shot.file));
      if (s.size < 8 * 1024) throw new Error(`文件过小（${s.size} 字节），可能截取失败`);
      ok++;
      console.log(`  完成  ${shot.file}（${(s.size / 1024).toFixed(0)} KB）`);
    } catch (err) {
      failed.push([shot.file, err.message]);
      console.log(`  失败  ${shot.file} —— ${err.message}`);
    } finally {
      await ctx.close();
    }
  }

  await browser.close();
  server.close();
  console.log(`\n效果图截取：${ok}/${SHOTS.length} 完成，输出目录 ${OUT}`);
  if (failed.length) {
    for (const [f, e] of failed) console.log(`  - ${f}：${e}`);
    process.exit(1);
  }
}

main().catch((err) => { console.error('截图脚本异常：', err); process.exit(1); });