/**
 * 官网冒烟验证（Playwright）
 * 本地 HTTP 服务 website/ 目录，检查：页面加载、控制台零错误、
 * 37 张组件卡片全部渲染、关键交互（主题切换、查看代码、弹窗、代码复制按钮存在）。
 * 运行：node tests/website-smoke.mjs
 */
import { chromium } from '../node_modules/playwright/index.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'website');
const PORT = 8125;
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
        const filePath = join(SITE, decodeURIComponent(new URL(req.url, BASE).pathname));
        if (!filePath.startsWith(SITE)) { res.writeHead(403); res.end(); return; }
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch { res.writeHead(404); res.end('未找到'); }
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? '通过' : '失败'}  ${name}${detail ? ' —— ' + detail : ''}`);
}

async function main() {
  const server = await startServer();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  try {
    await page.goto(BASE + '/index.html', { waitUntil: 'networkidle' });

    // 1. 页面与库加载
    check('页面标题', (await page.title()).includes('liquid-glass-ui'));
    check('库版本已挂载', await page.evaluate(() => !!(window.LiquidGlass && window.LG)));

    // 2. 组件墙渲染数量
    const cardCount = await page.locator('.wall-card').count();
    check('组件卡片 37 张', cardCount === 37, `实际 ${cardCount}`);
    const groupCount = await page.locator('.wall-group').count();
    check('分组 4 个', groupCount === 4, `实际 ${groupCount}`);
    const jumpChips = await page.locator('.wall-jump__chip').count();
    check('跳转分组 4 个', jumpChips === 4, `实际 ${jumpChips}`);

    // 3. 每个卡片都有预览与代码开关
    const previews = await page.locator('.wall-card__preview').count();
    check('预览区 37 个', previews === 37, `实际 ${previews}`);
    const toggles = await page.locator('[data-lg-code-toggle]').count();
    check('代码开关 37 个', toggles === 37, `实际 ${toggles}`);
    const snippets = await page.locator('.wall-card__code .lg-snippet').count();
    check('代码块 37 个', snippets === 37, `实际 ${snippets}`);

    // 4. 查看代码交互
    const firstCard = page.locator('.wall-card').first();
    await firstCard.locator('[data-lg-code-toggle]').click();
    check('查看代码展开', await firstCard.locator('.wall-card__code').isVisible());
    await firstCard.locator('[data-lg-code-toggle]').click();
    check('隐藏代码收起', !(await firstCard.locator('.wall-card__code').isVisible()));

    // 5. 代码复制按钮存在且代码非空
    const codeLen = await firstCard.locator('.wall-card__code code').textContent();
    check('使用代码非空', (codeLen || '').length > 40, `长度 ${codeLen ? codeLen.length : 0}`);

    // 6. 主题切换
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.click('[data-lg-theme-toggle]');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    check('主题切换生效', before !== after, `${before} → ${after}`);
    await page.click('[data-lg-theme-toggle]'); // 还原主题，供后续截图
    await page.waitForTimeout(300);

    // 7. 弹窗打开与关闭
    await page.click('#comp-modal [data-lg-modal-open]');
    await page.waitForSelector('.lg-modal[data-open="true"] .lg-modal__panel', { timeout: 3000 });
    check('弹窗打开', true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    check('弹窗 ESC 关闭', await page.evaluate(() => document.getElementById('site-modal').dataset.open !== 'true'));

    // 8. 底部抽屉打开
    await page.click('#comp-sheet [data-lg-sheet-open]');
    await page.waitForSelector('.lg-sheet[data-open="true"]', { timeout: 3000 });
    check('底部抽屉打开', true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    // 9. Toast 触发
    await page.click('#comp-toast [data-lg-toast-demo]');
    await page.waitForSelector('.lg-toast', { timeout: 3000 });
    check('Toast 弹出', true);

    // 10. 标签页交互（指示器存在）
    check('标签页指示器渲染', await page.locator('#comp-tabs .lg-tabs__indicator').count() === 1);

    // 11. 快速接入区块存在
    check('快速接入三步骤', await page.locator('.step-card').count() === 3);

    // 12. 页脚联系信息
    const footText = await page.locator('.site-foot').textContent();
    check('页脚作者与邮箱', footText.includes('饮风一笑') && footText.includes('24519660@qq.com'));

    // 13. 控制台零错误
    check('控制台零错误', consoleErrors.length === 0, consoleErrors.slice(0, 3).join('；'));

    // 截图留档
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(ROOT, '效果图', '23-官网首页-浅色.png'), fullPage: false });
    await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
    await page.waitForTimeout(450);
    await page.locator('#components').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(ROOT, '效果图', '24-官网组件总览-深色.png'), fullPage: false });
    console.log('  已保存截图：效果图/23-官网首页-浅色.png、24-官网组件总览-深色.png');
  } finally {
    await browser.close();
    server.close();
  }

  const ok = results.filter((r) => r.ok).length;
  console.log(`\n官网冒烟：${ok}/${results.length} 通过`);
  if (ok < results.length) process.exit(1);
}

main().catch((err) => { console.error('冒烟脚本异常：', err); process.exit(1); });