const { execFile } = require('node:child_process');
const { appendFile, readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { promisify } = require('node:util');
const { test, expect } = require('@playwright/test');
const { skipCinematic } = require('./fixtures/cinematics.cjs');
const { createReleaseWorkspace } = require('./fixtures/release-build.cjs');
const { serveBuild } = require('./fixtures/serve-build.cjs');

let workspace;
let original;
let update;
let local;

test.beforeAll(async () => {
  workspace = await createReleaseWorkspace();
  local = workspace.build({ local: true });
  original = workspace.build();
  const saved = join(workspace.root, 'original');
  await rename(original.site, saved);
  original.site = saved;
  await appendFile(join(workspace.root, 'web-game/game.css'), '\n:root { --fixture-release-update: applied; }\n');
  update = workspace.build();
});

test.afterAll(async () => {
  await workspace?.close();
});

async function expectVersion(page, version) {
  await expect(page.locator('meta[name="game-build"]')).toHaveAttribute('content', version);
  expect(await page.locator('#game-data').evaluate(script => JSON.parse(script.textContent).buildVersion)).toBe(version);
}

test('项目子路径统一版本化脚本、样式、预加载、游戏及过场画面和音频', async ({ page }) => {
  const server = await serveBuild(original.site, { cacheAssets: true });
  const errors = [];
  const assets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  page.on('response', response => {
    const url = new URL(response.url());
    if (/\.(js|css|webp|png|mp3|wav)$/.test(url.pathname) && response.ok()) assets.push(url.href);
  });
  const url = file => new URL(file + '?v=' + original.version, server.url).href;
  try {
    await page.goto(server.url);
    await expectVersion(page, original.version);
    const scripts = await page.locator('script[src]').evaluateAll(tags => tags.map(tag => tag.src));
    expect(scripts).toEqual(['audio.js', 'cinematics.js', 'game.js', 'engine.js'].map(url));
    expect(await page.evaluate(() => [...document.styleSheets].map(sheet => sheet.href))).toEqual([url('game.css')]);
    const preload = await page.locator('link[rel=preload][as=image]').evaluate(link => link.href);
    expect(preload).toBe(url('textures/home.webp'));
    expect(await page.locator('#home').evaluate(home => getComputedStyle(home).backgroundImage)).toContain(preload);

    await page.locator('#start').click();
    await expect(page.locator('.ej-cinema-caption')).not.toBeEmpty();
    await skipCinematic(page);
    await page.locator('#map-open').click();
    await page.locator('#map [data-world="ice"]').click();
    await page.locator('#map [data-level="i06"]').click();
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
    await expect(page.locator('#game')).toBeFocused();
    await page.keyboard.press('Space');

    const expected = ['game.css', 'engine.js', 'textures/home.webp', 'textures/jungle/j01.webp',
      'textures/ice/i06.webp', 'textures/hud/ice.webp', 'textures/effects/spell-flash.webp',
      'assets/characters/mage/mage-atlas.png', 'assets/worlds/ice/sprites/hanging-icicles.png',
      'assets/worlds/volcano/sprites/ember-treasure.png', 'assets/ui/game/assets/icons/ice.png',
      'assets/ui/home/assets/wordmark.png', 'assets/audio/bgm/bgm_shared_theme.mp3',
      'assets/audio/sfx/sfx_ui_click.wav', 'assets/audio/sfx/sfx_jump.wav'].map(url);
    await expect.poll(() => expected.filter(file => !assets.includes(file))).toEqual([]);
    const { origin, pathname } = new URL(server.url);
    for (const asset of assets) {
      const downloaded = new URL(asset);
      expect(downloaded.origin).toBe(origin);
      expect(downloaded.pathname.startsWith(pathname)).toBe(true);
      expect(downloaded.searchParams.getAll('v')).toEqual([original.version]);
    }
    expect(server.requests.filter(path => path.includes('/textures/home.webp')))
      .toEqual([pathname + 'textures/home.webp?v=' + original.version]);
    expect(server.requests.filter(path => path.includes('/bgm_shared_theme.mp3')))
      .toEqual([pathname + 'assets/audio/bgm/bgm_shared_theme.mp3?v=' + original.version]);
    expect((await page.request.get(server.url + 'review.html')).status()).toBe(404);
    expect((await page.request.get(server.url + 'cinematic-review.js')).status()).toBe(404);
    await expect(page.locator('[data-cinematic]')).toHaveCount(0);
    expect(errors).toEqual([]);

    await page.goto(new URL('stats.html', server.url).href);
    await expect(page.locator('link[rel="stylesheet"]')).toHaveJSProperty('href', url('game.css'));
    await expect(page.locator('.stats-page')).toBeVisible();
  } finally {
    await page.close();
    await server.close();
  }
});

async function traceOffline(page) {
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  page.on('request', request => requests.push(request.url()));
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    window.mediaPlays = [];
    HTMLMediaElement.prototype.play = function (...args) {
      window.mediaPlays.push(this);
      return play.apply(this, args);
    };
  });
  return { requests, errors };
}

test('file:// 正式版和独立审阅加载带版本号的画面并实际播放原生音频', async ({ page, context }) => {
  const gameTrace = await traceOffline(page);
  const game = pathToFileURL(join(original.site, 'index.html')).href;
  await page.goto(game);
  await expectVersion(page, original.version);
  await page.locator('#start').click();
  await expect(page.locator('.ej-cinema-caption')).not.toBeEmpty();
  await skipCinematic(page);
  await expect(page.locator('#game')).toBeFocused();
  const theme = 'assets/audio/bgm/bgm_shared_theme.mp3';
  const track = new URL(theme + '?v=' + original.version, game).href;
  await page.waitForFunction(src => mediaPlays.some(media => media.src === src && media.currentTime > .04), track);
  expect(gameTrace.requests).toContain(new URL('textures/jungle/j01.webp?v=' + original.version, game).href);
  expect(gameTrace.errors).toEqual([]);
  await page.close();

  const review = pathToFileURL(join(local.site, 'review.html')).href;
  const preview = await context.newPage();
  const reviewTrace = await traceOffline(preview);
  await preview.goto(review);
  await expectVersion(preview, local.version);
  await preview.locator('[data-cinematic="cave"]').click();
  await expect(preview.locator('.ej-cinema-caption')).not.toBeEmpty();
  for (const file of ['game.css', 'cinematic-review.js', 'textures/ice/i06.webp', 'assets/worlds/ice/sprites/open-cave-entry.png']) {
    expect(reviewTrace.requests).toContain(new URL(file + '?v=' + local.version, review).href);
  }
  const reviewTrack = new URL(theme + '?v=' + local.version, review).href;
  await preview.waitForFunction(src => mediaPlays.some(media => media.src === src && media.currentTime > .04), reviewTrack);
  await skipCinematic(preview);
  await expect(preview.locator('[data-cinematic="cave"]')).toBeFocused();
  expect(reviewTrace.errors).toEqual([]);
});

test('Chromium 保留旧缓存时从新 HTML 请求新 URL 并实际应用更新样式', async ({ page }) => {
  let directory = original.site;
  const server = await serveBuild(() => directory, { cacheAssets: true });
  const cssRequests = () => server.requests.filter(path => path.includes('/game.css'));
  const marker = () => page.evaluate(() => getComputedStyle(document.documentElement)
    .getPropertyValue('--fixture-release-update').trim());
  try {
    await page.goto(server.url);
    await expectVersion(page, original.version);
    expect(await marker()).toBe('');
    const first = new URL('game.css?v=' + original.version, server.url);
    expect(cssRequests()).toEqual([first.pathname + first.search]);
    await page.goto('about:blank');
    await page.goto(server.url);
    await expectVersion(page, original.version);
    expect(cssRequests()).toEqual([first.pathname + first.search]);

    directory = update.site;
    await page.goto('about:blank');
    await page.goto(server.url);
    await expectVersion(page, update.version);
    expect(update.version).not.toBe(original.version);
    const second = new URL('game.css?v=' + update.version, server.url);
    expect(second.pathname).toBe(first.pathname);
    expect(cssRequests()).toEqual([first.pathname + first.search, second.pathname + second.search]);
    expect(await marker()).toBe('applied');
    await expect(page.locator('#start')).toBeVisible();
  } finally {
    await page.close();
    await server.close();
  }
});

test('部署验证拒绝 HTTP 200 的旧入口和旧资源，并核对正确发布字节', async ({ request }) => {
  const { describePages, verifyPages } = await import('../scripts/verify-pages.mjs');
  const expected = await describePages(update.site);
  let directory = original.site;
  const server = await serveBuild(() => directory);
  try {
    expect((await request.get(server.url)).status()).toBe(200);
    const before = server.requests.length;
    await expect(verifyPages(server.url, expected, { attempts: 2, delay: 1 })).rejects.toThrow('Published build does not match');
    expect(server.requests.length - before).toBe(2);

    directory = update.site;
    const target = join(update.site, 'game.css');
    const current = await readFile(target);
    await writeFile(target, await readFile(join(original.site, 'game.css')));
    try {
      expect((await request.get(server.url + 'game.css?v=' + expected.version)).status()).toBe(200);
      await expect(verifyPages(server.url, expected, { attempts: 1 })).rejects.toThrow('Published bytes differ for game.css');
    } finally {
      await writeFile(target, current);
    }

    const { stdout } = await promisify(execFile)(process.execPath, [join(__dirname, '../scripts/verify-pages.mjs'), '--verify'], {
      env: { ...process.env, PAGE_URL: server.url, EXPECTED_RELEASE: JSON.stringify(expected) },
    });
    expect(stdout).toContain('Verified published game and dashboard for build ' + update.version);
    const prefix = new URL(server.url).pathname;
    for (const file of Object.keys(expected.resources)) expect(server.requests).toContain(prefix + file);
  } finally {
    await server.close();
  }
});
