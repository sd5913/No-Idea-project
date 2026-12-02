const { execFileSync } = require('node:child_process');
const { copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { skipCinematic } = require('./fixtures/cinematics.cjs');
const { serveBuild } = require('./fixtures/serve-build.cjs');

const repo = resolve(__dirname, '..');
const titles = {
  opening: 'PROLOGUE · THE CALL',
  snow: 'CHAPTER II · BEYOND THE TREES',
  cave: 'INTO THE ICEBOUND CAVE',
  volcano: 'CHAPTER III · THE LAST EMBER',
  ending: 'EPILOGUE · THE LIGHT RETURNS',
};
let workspace;
let publicSite;
let localSite;
let offlinePage;

test.beforeAll(async () => {
  workspace = await mkdtemp(join(tmpdir(), 'elemental-cinematics-'));
  await Promise.all(['assets', 'web-game', 'analytics'].map(directory =>
    symlink(join(repo, directory), join(workspace, directory), 'dir')));
  await mkdir(join(workspace, 'scripts'));
  const script = join(workspace, 'scripts/build-pages.mjs');
  await copyFile(join(repo, 'scripts/build-pages.mjs'), script);
  for (const args of [[], ['--local-audio']]) {
    execFileSync(process.execPath, [script, ...args], { env: { ...process.env, PLAYTEST_API_URL: '' } });
  }
  publicSite = join(workspace, '_site');
  localSite = join(workspace, '_site-audio');
  offlinePage = pathToFileURL(join(publicSite, 'index.html')).href;
});

test.afterAll(async () => {
  if (workspace) await rm(workspace, { recursive: true, force: true });
});

async function expectCinematic(page, id) {
  await expect(page.locator('#ej-cinema')).toBeVisible();
  await expect(page.locator('#cinematic-chapter')).toHaveText(titles[id]);
}

async function startGame(page) {
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await skipCinematic(page);
}

async function selectRoom(page, world, id) {
  await page.locator('#map-open').click();
  await page.locator(`#map [data-world="${world}"]`).click();
  await page.locator(`#map [data-level="${id}"]`).click();
  await expect(page.locator('#view')).toHaveAttribute('data-room', id);
  await expect(page.locator('#ej-cinema')).toBeHidden();
}

// Put the mage within pickup distance. The real simulation handles collection and its events.
async function approachCore(page) {
  await page.evaluate(() => {
    const room = stage();
    const gem = room.features.find(feature => feature.kind === 'gem');
    Object.assign(player, { x: room.start + gem.x, y: gem.y + 22, grounded: false, vx: 0, vy: 0 });
  });
}

async function approachExit(page) {
  await page.evaluate(() => {
    const room = stage();
    const x = room.width - 16;
    const ground = room.ground.find(([left, , width]) => x >= left && x < left + width);
    Object.assign(player, { x: room.start + x, y: ground[1], grounded: true, vx: 0, vy: 0 });
  });
}

test('公开版在项目子路径自然播完开场，后台停表并隔离输入', async ({ page }) => {
  const server = await serveBuild(publicSite);
  try {
    const requests = [];
    const errors = [];
    page.on('response', response => {
      if (response.ok()) requests.push(response.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(server.url + '?review=1');
    await expect(page.locator('[data-cinematic]')).toHaveCount(0);
    await page.locator('#start').click();
    await expectCinematic(page, 'opening');
    const skip = page.locator('#cinematic-skip');
    await expect(skip).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();

    const snapshot = () => page.evaluate(() => [gameTime, stage().time, player.x, player.y,
      player.vx, player.jumpBuffer, keys.size, castHeld, activeElement, checkpointDelay]);
    const original = await snapshot();
    for (const key of ['d', 'w', 'e', '4', 'r', 'm', 'h']) await page.keyboard.press(key);
    const map = await page.locator('#map-open').boundingBox();
    await page.mouse.click(map.x + map.width / 2, map.y + map.height / 2);
    expect(await snapshot()).toEqual(original);
    await expect(page.locator('#map')).toBeHidden();
    await expect(page.locator('#hint')).toBeHidden();

    const caption = page.locator('.ej-cinema-caption');
    const progress = () => page.locator('.ej-cinema-progress i').evaluate(node => parseFloat(node.style.width));
    await expect(caption).toHaveText('Once, the elements lived in harmony.');
    const beforeHidden = await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
      return parseFloat(document.querySelector('.ej-cinema-progress i').style.width);
    });
    await page.waitForTimeout(300);
    expect(await progress()).toBe(beforeHidden);
    expect(await snapshot()).toEqual(original);
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(caption).toHaveText('With four elements as his guide, he set out into the wild.', { timeout: 18_000 });
    await expect(page.locator('#ej-cinema')).toBeHidden({ timeout: 7000 });
    await expect(page.locator('#game')).toBeFocused();
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'j01');
    expect(await page.evaluate(() => [paused, keys.size, castHeld])).toEqual([false, 0, false]);
    await page.keyboard.down('d');
    await page.waitForFunction(x => player.x > x + 12, original[2]);
    await page.keyboard.up('d');
    await page.locator('#retry').click();
    await expect(page.locator('#ej-cinema')).toBeHidden();
    const version = await page.locator('meta[name="game-build"]').getAttribute('content');
    for (const file of ['cinematics.js', 'textures/home.webp', 'textures/jungle/j01.webp',
      'assets/worlds/jungle/sprites/jungle-treasure.png', 'assets/worlds/ice/sprites/ice-treasure.png',
      'assets/worlds/volcano/sprites/ember-treasure.png']) {
      expect(requests).toContain(new URL(file + '?v=' + version, server.url).href);
    }
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
});

for (const natural of [true, false]) {
  test(`远距离鼠标融冰${natural ? '自然播完' : '跳过'}后只通关一次并进入 i06`, async ({ page }) => {
    await startGame(page);
    await selectRoom(page, 'ice', 'i05');
    await page.keyboard.press('1');
    const point = await page.evaluate(() => {
      const room = stage();
      window.caveEvents = [];
      window.caveSounds = [];
      reportPlaytest = (event, scene) => caveEvents.push([event, scene.id]);
      const playSfx = ElementalJourneyWeb.playSfx;
      ElementalJourneyWeb.playSfx = id => {
        caveSounds.push(id);
        playSfx(id);
      };
      player.x = room.start + 242;
      camera = cameraPosition(334);
      const gate = room.features.find(feature => feature.id === 'cave-entry');
      const canvas = document.querySelector('#game').getBoundingClientRect();
      return {
        x: canvas.left + (room.start + gate.x - camera) * canvas.width / VIEW_W,
        y: canvas.top + gate.y * canvas.height / VIEW_H,
        distance: castDistance(room, gate), autoRange: gate.autoRange,
      };
    });
    expect(point.distance).toBeGreaterThan(point.autoRange);
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.waitForFunction(() => channel?.target.id === 'cave-entry' && channel.t > .22);
    await page.mouse.up();
    expect(await page.evaluate(() => [stage().id, !!stage().state.open, channel, caveSounds]))
      .toEqual(['i05', false, null, []]);
    await expect(page.locator('#ej-cinema')).toBeHidden();

    await page.mouse.down();
    await expectCinematic(page, 'cave');
    await page.mouse.up();
    expect(await page.evaluate(() => [stage().id, !!stage().state.open, caveEvents, caveSounds, paused, travel]))
      .toEqual(['i05', true, [], ['SFX_17'], true, null]);
    if (natural) {
      await expect(page.locator('.ej-cinema-caption')).toContainText('The wind falls silent', { timeout: 6000 });
      await expect(page.locator('#ej-cinema')).toBeHidden({ timeout: 6000 });
    } else {
      await skipCinematic(page);
      // A second click already queued before the dialog closed has no completion to run.
      await page.locator('#cinematic-skip').evaluate(button => button.click());
    }
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
    await expect(page.locator('#game')).toBeFocused();
    expect(await page.evaluate(() => [caveEvents, caveSounds, cleared.size,
      player.x - stage().start, player.y, camera - stage().start, paused, travel])).toEqual([
      [['level_clear', 'i05'], ['level_enter', 'i06']], ['SFX_17'], 1, 83, 425, 0, false, null,
    ]);

    if (!natural) {
      await selectRoom(page, 'ice', 'i05');
      await page.evaluate(() => { player.x = stage().start + 390; });
      await page.keyboard.down('e');
      await page.waitForFunction(() => stage().state.open);
      await page.keyboard.up('e');
      await expect(page.locator('#ej-cinema')).toBeHidden();
      await approachExit(page);
      await page.keyboard.down('d');
      await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
      await page.keyboard.up('d');
      await expect(page.locator('#ej-cinema')).toBeHidden();
    }
  });
}

test('i06 永久岩壁和镜头在桌面及窄屏生效，重试、选关和从 i07 折返安全', async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    window.drawnDuring = {};
    const draw = levelArt;
    levelArt = (room, ...rest) => {
      (drawnDuring[stage().id] ??= new Set()).add(room.id);
      return draw(room, ...rest);
    };
  });

  await selectRoom(page, 'ice', 'i05');
  await page.evaluate(() => { player.x = stage().start + 390; });
  await page.waitForFunction(() => camera + VIEW_W === stage().end && drawnDuring.i05.has('i05'));
  expect(await page.evaluate(() => drawnDuring.i05.has('i06'))).toBe(false);
  await selectRoom(page, 'ice', 'i06');

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator('#retry').click();
    expect(await page.evaluate(() => [stage().id, player.x - stage().start, player.y, camera - stage().start]))
      .toEqual(['i06', 83, 425, 0]);
    await page.keyboard.press('1');
    await page.keyboard.down('e');
    await page.waitForFunction(() => !channel);
    await page.keyboard.up('e');
    await page.keyboard.down('a');
    await page.waitForFunction(() => player.x - stage().start === 60);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => player.y < 400);
    await page.waitForFunction(() => player.grounded);
    await page.keyboard.up('a');
    expect(await page.evaluate(() => [stage().id, player.x - stage().start, camera - stage().start,
      drawnDuring.i06.has('i05'), collisionSurfaces(stage()).some(block => block.x === 0 && block.w === 48 && block.solid)]))
      .toEqual(['i06', 60, 0, false, true]);
  }

  await selectRoom(page, 'ice', 'i07');
  await page.evaluate(() => {
    window.backtrackAt = null;
    const cross = crossRoom;
    crossRoom = index => {
      const previous = camera;
      cross(index);
      if (stage().id === 'i06') backtrackAt = { x: player.x - stage().start, previous, camera };
    };
  });
  await page.keyboard.down('a');
  await page.waitForFunction(() => backtrackAt !== null);
  await page.keyboard.up('a');
  await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
  const backtrack = await page.evaluate(() => backtrackAt);
  expect(backtrack.x).toBeGreaterThan(728);
  expect(backtrack.camera).toBe(backtrack.previous);
  await selectRoom(page, 'ice', 'i05');
});

test('两个世界出口保留核心条件，三个核心的结局和重玩沿用真实进度', async ({ page }) => {
  await startGame(page);
  async function leave(world, from, to, scene) {
    await selectRoom(page, world, from);
    await approachExit(page);
    await page.keyboard.down('d');
    await page.waitForFunction(() => player.x === stage().end - 13);
    await page.keyboard.up('d');
    expect(await page.evaluate(() => [stage().id, treasures.has(stage().world)])).toEqual([from, false]);
    await expect(page.locator('#ej-cinema')).toBeHidden();

    await approachCore(page);
    await page.waitForFunction(() => treasures.has(stage().world));
    await approachExit(page);
    await page.keyboard.down('d');
    await expectCinematic(page, scene);
    await page.keyboard.up('d');
    await expect(page.locator('#view')).toHaveAttribute('data-room', to);
    expect(await page.evaluate(() => [camera - stage().start, travel, paused])).toEqual([0, null, true]);
    await page.keyboard.press('Escape');
    await expect(page.locator('#ej-cinema')).toBeHidden();
    await expect(page.locator('#game')).toBeFocused();
  }
  await leave('jungle', 'j10', 'i01', 'snow');
  await leave('ice', 'i15', 'v01', 'volcano');
  await selectRoom(page, 'volcano', 'v09');
  await approachCore(page);
  await expectCinematic(page, 'ending');
  await expect(page.locator('#win')).toBeHidden();
  await expect(page.locator('.ej-cinema-caption')).toHaveText('The cores answer one another. Their light joins as one.', { timeout: 6000 });
  await skipCinematic(page);
  await expect(page.locator('#win')).toBeVisible();
  await expect(page.locator('#win-replay')).toBeFocused();
  await expect(page.locator('#win-count')).toHaveText('3 of 3 treasures found · 3 of 30 rooms cleared');

  await page.locator('#win-replay').click();
  await expectCinematic(page, 'opening');
  await expect(page.locator('#view')).toHaveAttribute('data-room', 'j01');
  await skipCinematic(page);
  expect(await page.evaluate(() => [treasures.size, cleared.size])).toEqual([0, 0]);
  await leave('jungle', 'j10', 'i01', 'snow');
});

test('跳关获得红核使用双语缺失核心字幕，结算只记实际拾取', async ({ page }) => {
  await startGame(page);
  await selectRoom(page, 'volcano', 'v09');
  await approachCore(page);
  await expectCinematic(page, 'ending');
  await expect(page.locator('#win')).toBeHidden();
  await expect(page.locator('.ej-cinema-caption')).toHaveText('The recovered light rises from the ember.', { timeout: 6000 });
  await expect(page.locator('.ej-cinema-cn')).toHaveText('火山核心的光芒再次升起。');
  await skipCinematic(page);
  await expect(page.locator('#win-count')).toHaveText('1 of 3 treasures found · 1 of 30 rooms cleared');
  expect(await page.evaluate(() => [...treasures])).toEqual(['fire']);
});

test('320px 触屏防止点击背后控件，减少动态效果时字幕和跳过仍可用', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  });
  try {
    await page.goto(offlinePage);
    await page.locator('#start').tap();
    await expectCinematic(page, 'opening');
    await expect(page.locator('.ej-cinema-caption')).toBeVisible();
    const elements = ['.ej-cinema-top', '#ej-cinema canvas', '.ej-cinema-bottom', '#cinematic-skip'];
    for (const selector of elements) {
      const box = await page.locator(selector).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(320);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(640);
    }
    const skip = await page.locator('#cinematic-skip').boundingBox();
    expect(skip.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('.ej-cinema-caption')).toHaveText('Once, the elements lived in harmony.');
    const stationary = () => page.locator('#ej-cinema canvas').screenshot({ scale: 'css' });
    const image = await stationary();
    const timer = await page.evaluate(() => gameTime);
    const map = await page.locator('#map-open').boundingBox();
    const right = await page.locator('[data-hold="d"]').boundingBox();
    const canvas = await page.locator('#game').boundingBox();
    for (const box of [map, right, canvas]) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    expect((await stationary()).equals(image)).toBe(true);
    expect(await page.evaluate(() => [gameTime, keys.size, castHeld, player.jumpBuffer])).toEqual([timer, 0, false, 0]);
    await expect(page.locator('#map')).toBeHidden();
    await skipCinematic(page, 'tap');
    await expect(page.locator('#game')).toBeFocused();
    await page.locator('#map-open').tap();
    await expect(page.locator('#map')).toBeVisible();
  } finally {
    await page.close();
  }
});

test('两种构建共享正式过场模块，独立审阅入口只在本地且可单段重播', async ({ page }) => {
  const official = await readdir(publicSite);
  const local = await readdir(localSite);
  expect(local.filter(name => !official.includes(name)).sort()).toEqual(['cinematic-review.js', 'review.html']);
  for (const site of [publicSite, localSite]) {
    const html = await readFile(join(site, 'index.html'), 'utf8');
    const version = html.match(/<meta name="game-build" content="([a-f0-9]{32})">/)[1];
    const scripts = [...html.matchAll(/<script src="([^"]+)">/g)].map(match => match[1]);
    expect(scripts).toEqual(['audio.js', 'cinematics.js', 'game.js', 'engine.js'].map(file => file + '?v=' + version));
    expect(html).not.toContain('data-cinematic=');
    const sprite = await readFile(join(site, 'textures/ice/i06.webp'));
    expect(sprite.equals(await readFile(join(repo, 'web-game/textures/ice/i06.webp')))).toBe(true);
  }

  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(request.url()));
  await page.goto(pathToFileURL(join(localSite, 'review.html')).href);
  await expect(page.locator('time')).toHaveText(['16.7 s', '7.4 s', '6.9 s', '7.6 s', '15.6 s']);
  for (const id of [...Object.keys(titles), 'cave']) {
    const button = page.locator(`[data-cinematic="${id}"]`);
    await button.click();
    await expectCinematic(page, id);
    await expect(page.locator('.ej-cinema-caption')).not.toBeEmpty();
    await expect(page.locator('.ej-cinema-cn')).not.toBeEmpty();
    await skipCinematic(page);
    await expect(button).toBeFocused();
  }
  expect(errors).toEqual([]);
});

test('项目子路径缺少开场图时剧情仍继续，跳过后可移动且无公开审阅页', async ({ page }) => {
  const server = await serveBuild(publicSite);
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const review = await page.request.get(server.url + 'review.html');
    expect(review.status()).toBe(404);
    await page.route(url => url.pathname.endsWith('/textures/jungle/j01.webp'), route => route.fulfill({ status: 404 }));
    await page.goto(server.url);
    await page.locator('#start').click();
    await expectCinematic(page, 'opening');
    await expect(page.locator('.ej-cinema-caption')).toContainText('A young mage discovered', { timeout: 7000 });
    await skipCinematic(page);
    const previousX = await page.evaluate(() => player.x);
    await page.keyboard.down('d');
    await page.waitForFunction(x => player.x > x + 12, previousX);
    await page.keyboard.up('d');
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
});
