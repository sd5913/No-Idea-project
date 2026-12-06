const { join } = require('node:path');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { skipCinematic } = require('./fixtures/cinematics.cjs');

const demoPath = '../process/demos/integrated/index.html';
const gameUrl = pathToFileURL(join(__dirname, demoPath)).href;
const imageDataUrl = (file, type) => `data:image/${type};base64,${readFileSync(join(__dirname, '..', file), 'base64')}`;

test('三个世界的相邻关卡贴图没有明显的边缘色差', async ({ page }) => {
  const packs = ['jungle', 'ice', 'volcano'].map(world => {
    const { levels } = require(`../assets/worlds/${world}/world.json`);
    return levels.map(({ id, collision }) => ({
      id,
      closedEntrance: collision.solids?.some(block => block.closedEntrance) ?? false,
      image: imageDataUrl(`web-game/textures/${world}/${id}.webp`, 'webp'),
    }));
  });
  const differences = await page.evaluate(async worlds => {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 528;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const samples = [];
    for (const rooms of worlds) {
      const images = await Promise.all(rooms.map(async room => {
        const image = new Image();
        image.src = room.image;
        await image.decode();
        return image;
      }));
      for (let i = 1; i < images.length; i++) {
        const a = images[i - 1], b = images[i];
        const pair = rooms[i - 1].id + '/' + rooms[i].id;
        // The two snow lines share a screen row only after the 249 px projection.
        const rightY = pair === 'i10/i12' ? 249 : 0;
        const height = canvas.height - rightY;
        ctx.drawImage(a, a.width - 1, 0, 1, height, 0, 0, 1, height);
        ctx.drawImage(b, 0, rightY, 1, height, 1, 0, 1, height);
        const { data } = ctx.getImageData(0, 0, 2, height);
        let delta = 0;
        for (let p = 0; p < data.length; p += 8) {
          for (let k = 0; k < 3; k++) delta += Math.abs(data[p + k] - data[p + 4 + k]);
        }
        samples.push({ pair, mean: delta / (height * 3), closedEntrance: rooms[i].closedEntrance });
      }
    }
    return samples;
  }, packs);
  expect(differences).toHaveLength(27);
  expect(differences.filter(sample => sample.closedEntrance).map(sample => sample.pair)).toEqual(['i05/i06']);
  for (const { pair, mean, closedEntrance } of differences) {
    if (closedEntrance) expect(mean, pair).toBeGreaterThan(10);
    else expect(mean, pair).toBeLessThan(3);
  }
});

test('井道右接缝的非重叠区域保留原画颜色', async ({ page }) => {
  const world = require('../assets/worlds/ice/world.json');
  const strips = [
    { id: 'i10', x: 835, y: 295 },
    { id: 'i12', x: 0, y: 0 },
  ].map(({ id, x, y }) => {
    const room = world.levels.find(level => level.id === id);
    return { id, x, y, webp: imageDataUrl(`web-game/textures/ice/${id}.webp`, 'webp'),
      layers: world.staticRenderOrder.filter(layer => room.layers[layer]).map(layer =>
        imageDataUrl('assets/worlds/ice/' + room.layers[layer], 'png')) };
  });
  const differences = await page.evaluate(async edges => {
    const width = 24;
    // Skip the codec's 16 px block next to the end of the overlap.
    const height = 233;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    async function drawStrip(sources, x, y) {
      const images = await Promise.all(sources.map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }));
      ctx.clearRect(0, 0, width, height);
      for (const image of images) ctx.drawImage(image, x, y, width, height, 0, 0, width, height);
      return ctx.getImageData(0, 0, width, height).data;
    }
    const samples = [];
    for (const { id, x, y, webp, layers } of edges) {
      const source = await drawStrip(layers, x, y);
      const texture = await drawStrip([webp], x, y);
      let delta = 0;
      for (let p = 0; p < source.length; p += 4) {
        for (let k = 0; k < 3; k++) delta += Math.abs(source[p + k] - texture[p + k]);
      }
      samples.push({ id, mean: delta / (width * height * 3) });
    }
    return samples;
  }, strips);
  for (const { id, mean } of differences) expect(mean, id).toBeLessThan(4);
});

test('井道正式地形的 Alpha 与冰崖、通廊及雪地碰撞逐像素一致', async ({ page }) => {
  const { levels } = require('../assets/worlds/ice/world.json');
  const { width, height, collision, layers } = levels.find(room => room.id === 'i10');
  const mismatches = await page.evaluate(async ({ width, height, solids, terrain }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const image = new Image();
    image.src = terrain;
    await image.decode();
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const { data } = ctx.getImageData(0, 0, width, height);
    let mismatches = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const solid = solids.some(rect => x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height);
        if (data[(y * width + x) * 4 + 3] !== (solid ? 255 : 0)) mismatches++;
      }
    }
    return mismatches;
  }, { width, height, solids: [...collision.ground, ...collision.solids], terrain: imageDataUrl('assets/worlds/ice/' + layers.terrain, 'png') });
  expect(mismatches).toBe(0);
});

test('美术版镜头贴齐世界边界，抬高后的崖壁可以沿藤蔓翻过', async ({ browser }) => {
  execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs')]);
  const page = await browser.newPage();
  try {
    await page.goto(pathToFileURL(join(__dirname, '../_site/index.html')).href);
    await page.locator('#start').click();
    await skipCinematic(page);

    for (const id of ['j03', 'i08']) {
      const wallTop = await page.evaluate(room => {
        selectLevel(levels.find(level => level.id === room).index);
        const [x, y] = stage().ground[1];
        player.x = stage().start + x - HALF;
        return y;
      }, id);
      expect(wallTop).toBeLessThan(110);
      await page.keyboard.press('4');
      await page.keyboard.down('e');
      await page.waitForFunction(() => [...stage().state.plants.values()].some(plant => plant.kind === 'vine'));
      await page.keyboard.up('e');
      await page.keyboard.down('w');
      await page.waitForFunction(y => player.y <= y + 1, wallTop);
      await page.keyboard.down('d');
      await page.waitForFunction(() => player.x >= stage().start + stage().ground[1][0] + 30);
      await page.keyboard.up('d');
      await page.keyboard.up('w');
    }

    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 800 });
      for (const [from, to] of [['j10', 'i01'], ['i15', 'v01']]) {
        await page.evaluate(id => {
          selectLevel(levels.find(level => level.id === id).index);
          player.x = stage().end - 50;
        }, from);
        await page.waitForFunction(() => camera + VIEW_W === stage().end);
        await page.evaluate(() => {
          treasures.add(stage().world);
          player.x = stage().end - 1;
        });
        await page.keyboard.down('d');
        await page.waitForFunction(id => stage().id === id && camera === stage().start, to);
        await page.keyboard.up('d');
        if (width === 1280) await skipCinematic(page);
      }
      await page.evaluate(() => {
        selectLevel(levels.length - 1);
        player.x = stage().end - 100;
      });
      await page.waitForFunction(() => camera + VIEW_W === stage().end);
    }
  } finally {
    await page.close();
  }
});

test('美术版离线启动，加载三世界关卡并保留机关反应', async ({ browser }) => {
  execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs')]);
  const page = await browser.newPage();
  try {
    const errors = [];
    const requested = new Set();
    page.on('request', request => requested.add(new URL(request.url()).pathname));
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', request => errors.push(request.url()));
    const { controls } = require('../assets/ui/home/guide-copy.json');
    const guideText = controls.entries.flatMap(({ input, action }) => [input, action]);
    expect(controls.entries.filter(entry => entry.input === 'S or ↓')).toEqual([
      { input: 'S or ↓', action: 'Climb down while beside a vine.' },
    ]);
    await page.goto(pathToFileURL(join(__dirname, '../assets/ui/home/index.html')).href);
    await page.getByRole('button', { name: 'Game Guide', exact: true }).click();
    await expect(page.locator('#controls dl :is(dt, dd)')).toHaveText(guideText);

    await page.goto(pathToFileURL(join(__dirname, '../_site/index.html')).href);
    await expect(page.locator('meta[name="game-edition"]')).toHaveAttribute('content', 'release');
    expect([...requested].some(path => path.includes('/textures/jungle/') || path.includes('/textures/effects/'))).toBe(false);
    await page.getByRole('button', { name: 'Game Guide', exact: true }).click();
    await expect(page.getByText('The Story')).toBeVisible();
    await expect(page.locator('#guide-copy dl > :is(dt, dd)')).toHaveText(guideText);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await skipCinematic(page);
    await expect(page.locator('#scene-title')).toHaveText('Bramble Path');
    await expect(page.locator('.game-controls, .keyboard-controls')).toHaveCount(0);
    const { width, height } = page.viewportSize();
    const canvas = await page.locator('#game').boundingBox();
    expect(canvas.width).toBeCloseTo(width, 0);
    expect(canvas.height).toBeCloseTo(height, 0);
    await expect(page.locator('#elements .element')).toHaveCount(4);
    await expect(page.locator('#active-element')).toHaveText('Fire');
    await expect(page.locator('#active-element')).toBeVisible();
    await expect.poll(() => [...requested].some(path => path.endsWith('/textures/jungle/j02.webp'))).toBe(true);
    expect([...requested].some(path => path.endsWith('/textures/jungle/j03.webp'))).toBe(false);
    expect([...requested].some(path => path.endsWith('/sprites/dry-bramble.png'))).toBe(true);
    await page.keyboard.press('4');
    await expect(page.locator('[data-element="grass"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#active-element')).toHaveText('Grass');
    const dock = await page.locator('#elements').boundingBox();
    expect(dock.x).toBeGreaterThan(width / 2);
    expect(dock.y).toBeGreaterThan(height / 2);
    await page.keyboard.press('1');
    await page.keyboard.press('q');
    await expect(page.locator('[data-element="fire"]')).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.down('d');
    await page.waitForFunction(() => player.x >= 198);
    await page.keyboard.up('d');
    await page.keyboard.down('e');
    await page.waitForFunction(() => stage().state.burned.has('thicket'));
    await page.keyboard.up('e');

    for (const [world, id, title] of [
      ['ice', 'i05', 'Icebound Cave Gate'],
      ['volcano', 'v01', 'Lava Stepping Stones'],
    ]) {
      await page.keyboard.press('m');
      const map = page.locator('#map');
      await expect(map).toBeInViewport({ ratio: 1 });
      await expect(map.locator('[data-world]')).toHaveCount(3);
      await map.locator(`[data-world="${world}"]`).click();
      await map.locator(`[data-level="${id}"]`).click();
      await expect(page.locator('#scene-title')).toHaveText(title);
      await expect(page.locator('#view')).toHaveAttribute('data-room', id);
    }
    expect(errors).toEqual([]);
  } finally {
    await page.close();
  }
});

test('正式版冰封洞门在冷加载、融化和重试时只绘制一个固定门框', async ({ browser }) => {
  execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs')]);
  const page = await browser.newPage();
  try {
    await page.addInitScript(() => {
      const gate = window.gateTest = { drawn: [], iceClip: null, frameReady: false, releaseIce: null };
      const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...src,
        set(value) {
          const path = new URL(value, document.baseURI).pathname;
          if (path.endsWith('/cave-entry-ice.png')) {
            gate.releaseIce = () => src.set.call(this, value);
            return;
          }
          if (path.endsWith('/open-cave-entry.png')) {
            this.addEventListener('load', () => { gate.frameReady = true; }, { once: true });
          }
          src.set.call(this, value);
        },
      });
      const context = CanvasRenderingContext2D.prototype;
      const { setTransform, drawImage, rect, clip } = context;
      const tracked = new Set(['ice-gate.png', 'open-cave-entry.png', 'cave-entry-ice.png']);
      let pendingIceClip;
      context.setTransform = function (...args) {
        if (this.canvas.id === 'game') {
          gate.drawn = [];
          gate.iceClip = null;
          pendingIceClip = null;
        }
        return setTransform.apply(this, args);
      };
      context.rect = function (x, y, w, h) {
        if (this.canvas.id === 'game' && x === 453 && w === 50) pendingIceClip = [x, y, w, h];
        return rect.call(this, x, y, w, h);
      };
      context.clip = function (...args) {
        if (this.canvas.id === 'game' && pendingIceClip) {
          gate.iceClip = pendingIceClip;
          pendingIceClip = null;
        }
        return clip.apply(this, args);
      };
      context.drawImage = function (image, ...args) {
        const file = image.src && new URL(image.src).pathname.split('/').at(-1);
        if (this.canvas.id === 'game' && tracked.has(file)) gate.drawn.push([file, ...args]);
        return drawImage.call(this, image, ...args);
      };
    });
    const draws = () => page.evaluate(() => window.gateTest.drawn);
    const iceClip = () => page.evaluate(() => window.gateTest.iceClip);
    const map = page.locator('#map');
    await page.goto(pathToFileURL(join(__dirname, '../_site/index.html')).href);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await skipCinematic(page);
    await page.keyboard.press('m');
    await map.locator('[data-world="ice"]').click();
    await map.locator('[data-level="i05"]').click();
    await page.waitForFunction(() => window.gateTest.frameReady && typeof window.gateTest.releaseIce === 'function');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    expect(await draws()).toEqual([]);

    await page.evaluate(() => window.gateTest.releaseIce());
    await expect.poll(async () => (await draws()).map(([file]) => file))
      .toEqual(['cave-entry-ice.png', 'open-cave-entry.png']);
    const closed = await draws();
    expect(await iceClip()).toEqual([453, 314, 50, 74]);
    await page.evaluate(() => { player.x = stage().start + 390; });
    await page.keyboard.press('1');
    await page.keyboard.down('e');
    await page.waitForFunction(() => reaction(stage(), 'cave-entry', 'fire') >= .49);
    await page.keyboard.up('e');
    expect(await page.evaluate(() => !!stage().state.open)).toBe(false);
    await expect.poll(draws).toEqual(closed);
    const [, cutTop, , cutHeight] = await iceClip();
    expect(cutTop).toBeGreaterThan(349);
    expect(cutHeight).toBeLessThan(39);
    expect(cutTop + cutHeight).toBeCloseTo(388);

    await page.keyboard.down('e');
    await expect(page.locator('#ej-cinema')).toBeVisible();
    await page.keyboard.up('e');
    await skipCinematic(page);
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
    await page.keyboard.press('m');
    await map.locator('[data-world="ice"]').click();
    await map.locator('[data-level="i05"]').click();
    await expect.poll(draws).toEqual(closed);

    await page.evaluate(() => { player.x = stage().start + 390; });
    await page.keyboard.down('e');
    await page.waitForFunction(() => stage().state.open);
    await page.keyboard.up('e');
    await expect(page.locator('#ej-cinema')).toBeHidden();
    await expect.poll(draws).toEqual([closed[1]]);
    expect(await iceClip()).toBeNull();
    await page.keyboard.press('r');
    await expect.poll(draws).toEqual(closed);
    expect(await iceClip()).toEqual([453, 314, 50, 74]);
  } finally {
    await page.close();
  }
});

test.describe('正式版冰锥施法', () => {
  const approach = [[270, 'icicles'], [230, 'icicles'], [220, 'terrain-fire'], [83, 'terrain-fire']];

  test.beforeAll(() => {
    execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs')]);
  });

  async function openIcicleRoom(page) {
    await page.goto(pathToFileURL(join(__dirname, '../_site/index.html')).href);
    await page.locator('#start').click();
    await skipCinematic(page);
    await page.locator('#map-open').click();
    const map = page.locator('#map');
    await map.locator('[data-world="ice"]').click();
    await map.locator('[data-level="i06"]').click();
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'i06');
    await page.locator('[data-element="fire"]').click();
  }

  const position = (page, x) => page.evaluate(x => {
    Object.assign(player, { x: stage().start + x, y: FLOOR, facing: 1 });
    camera = cameraPosition(334);
  }, x);
  const target = page => page.evaluate(() => channel?.target.id);
  const screen = (page, x, y) => page.evaluate(({ x, y }) => {
    const box = document.querySelector('#game').getBoundingClientRect();
    return {
      x: box.left + (stage().start + x - camera) * box.width / VIEW_W,
      y: box.top + y * box.height / VIEW_H
    };
  }, { x, y });

  test('键盘与鼠标覆盖靠近范围、冰尖、空白、超距和续融重试', async ({ browser }) => {
    const page = await browser.newPage();
    try {
      await openIcicleRoom(page);
      for (const [x, expected] of approach) {
        await position(page, x);
        await page.keyboard.down('e');
        expect(await target(page), 'E at x=' + x).toBe(expected);
        await page.keyboard.up('e');
      }
      const pointAt = async (x, y) => {
        const point = await screen(page, x, y);
        await page.mouse.move(point.x, point.y);
        await page.mouse.down();
      };
      await page.keyboard.press('r');
      await position(page, 137);
      await pointAt(369, 406);
      expect(await target(page)).toBe('terrain-fire');
      await page.mouse.up();
      await position(page, 180);
      await pointAt(415, 319);
      expect(await target(page)).toBe('air');
      await page.mouse.up();
      await pointAt(435, 365);
      expect(await target(page)).toBe('icicles');
      await page.mouse.up();

      await page.keyboard.press('r');
      await position(page, 180);
      await pointAt(369, 406);
      expect(await target(page)).toBe('icicles');
      await page.waitForFunction(() => reaction(stage(), 'icicles', 'fire') >= .45);
      await page.mouse.up();
      const tipY = await page.evaluate(() => 145 + (406 - 145) * (1 - .93 * reaction(stage(), 'icicles', 'fire')));
      await pointAt(369, 406);
      expect(await target(page)).toBe('terrain-fire');
      await page.mouse.up();
      await pointAt(369, tipY);
      expect(await target(page)).toBe('icicles');
      await page.waitForFunction(() => stage().state.melted);
      await page.mouse.up();

      await page.keyboard.press('r');
      expect(await page.evaluate(() => ({
        x: player.x - stage().start, melted: !!stage().state.melted, progress: reaction(stage(), 'icicles', 'fire')
      }))).toEqual({ x: 83, melted: false, progress: 0 });
    } finally {
      await page.close();
    }
  });

  test('窄屏 Cast 和直接触按画布可分别锁定冰锥', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      await openIcicleRoom(page);
      const cast = page.locator('#touch-cast');
      await expect(cast).toBeVisible();
      const input = await page.context().newCDPSession(page);
      const release = () => input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const hold = (x, y) => input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      try {
        const box = await cast.boundingBox();
        for (const [x, expected] of approach) {
          await position(page, x);
          await hold(box.x + box.width / 2, box.y + box.height / 2);
          expect(await target(page), 'touch Cast at x=' + x).toBe(expected);
          await release();
        }
        await page.locator('#retry').tap();
        await position(page, 180);
        const tip = await screen(page, 369, 406);
        await hold(tip.x, tip.y);
        expect(await target(page)).toBe('icicles');
        await release();
        const empty = await screen(page, 415, 319);
        await hold(empty.x, empty.y);
        expect(await target(page)).toBe('air');
      } finally {
        await release();
        await input.detach();
      }
    } finally {
      await page.close();
    }
  });
});

test.describe('正式版蒸汽井道', () => {
  test.beforeAll(() => {
    execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs')]);
  });

  async function openIceRoom(page, id) {
    await page.goto(pathToFileURL(join(__dirname, '../_site/index.html')).href);
    await page.locator('#start').click();
    await skipCinematic(page);
    await page.locator('#map-open').click();
    const map = page.locator('#map');
    await map.locator('[data-world="ice"]').click();
    await map.locator(`[data-level="${id}"]`).click();
    await expect(page.locator('#view')).toHaveAttribute('data-room', id);
  }

  async function trackShaftDraws(page) {
    await page.addInitScript(() => {
      const context = CanvasRenderingContext2D.prototype;
      const { setTransform, drawImage } = context;
      const tracked = new Set(['i10.webp', 'ice-well.png', 'steam.webp']);
      context.setTransform = function (...args) {
        if (this.canvas.id === 'game') {
          window.shaftDraws = [];
          window.shaftMargins = [];
        }
        return setTransform.apply(this, args);
      };
      context.drawImage = function (image, ...args) {
        const file = image.src && new URL(image.src).pathname.split('/').at(-1);
        if (this.canvas.id === 'game') {
          if (tracked.has(file)) window.shaftDraws.push([file, ...args]);
          if (image instanceof HTMLCanvasElement) window.shaftMargins.push([image.width, image.height, args[1]]);
        }
        return drawImage.call(this, image, ...args);
      };
    });
    return () => page.evaluate(() => window.shaftDraws);
  }

  async function expectProjectedMargins(page) {
    expect(await page.evaluate(() => window.shaftMargins)).toEqual([[859, 249, -249], [871, 249, 528]]);
  }

  test('键盘从 i08 攀藤入井，乘蒸汽上平雪地后走入 i12 并折返', async ({ browser }) => {
    const page = await browser.newPage();
    try {
      const draws = await trackShaftDraws(page);
      const requested = new Set();
      page.on('request', request => requested.add(new URL(request.url()).pathname));
      const texture = 'textures/ice/i10.webp';
      expect(readFileSync(join(__dirname, '../_site', texture)).equals(readFileSync(join(__dirname, '../web-game', texture)))).toBe(true);
      await openIceRoom(page, 'i08');
      await page.evaluate(() => {
        const drawRoom = webEdition.drawRoom;
        window.drawnSnow = {};
        webEdition.drawRoom = (ctx, scene, offsetY) => {
          if (scene.surfaceJoin) {
            const floor = scene.index === scene.surfaceJoin.leftIndex ? scene.surfaceJoin.leftY : scene.surfaceJoin.rightY;
            window.drawnSnow[scene.id] = floor + ctx.getTransform().f / dpr;
          }
          return drawRoom(ctx, scene, offsetY);
        };
      });
      await expect(page.locator('#scene-title')).toHaveText('Vine Climb');
      await page.keyboard.down('d');
      await page.waitForFunction(() => player.x - stage().start >= 395);
      await page.keyboard.up('d');
      await page.keyboard.press('4');
      await page.keyboard.down('e');
      await page.waitForFunction(() => stage().state.grown);
      await page.keyboard.up('e');
      await page.keyboard.down('w');
      await page.waitForFunction(() => player.y <= 105);
      await page.keyboard.down('d');
      await page.waitForFunction(() => stage().id === 'i10');
      await page.keyboard.up('w');
      await page.waitForFunction(() => player.x - stage().start >= 395 && player.grounded);
      await page.keyboard.up('d');
      await expect.poll(async () => (await draws()).map(([file]) => file)).toEqual(['i10.webp', 'ice-well.png']);
      const [backdrop, well] = await draws();
      const [, , artY, artWidth, artHeight] = backdrop;
      expect([artY, artHeight]).toEqual([0, 528]);
      expect(Math.abs(artWidth - 859)).toBeLessThan(1);
      expect(well).toEqual(['ice-well.png', 378, 396, 76, 29]);
      expect([...requested].some(path => path.endsWith('/' + texture))).toBe(true);
      expect([...requested].filter(path => path.includes('/maps/i10/'))).toEqual([]);
      await page.keyboard.press('1');
      await page.keyboard.down('e');
      await page.waitForFunction(() => stage().state.heated);
      await page.keyboard.up('e');
      await page.keyboard.press('2');
      await page.keyboard.down('e');
      await page.waitForFunction(() => stage().state.lifts.has('steam-well'));
      await page.keyboard.up('e');
      await page.waitForFunction(() => player.y <= 136);
      await expect.poll(async () => (await draws()).filter(([file]) => file === 'steam.webp'))
        .toEqual([['steam.webp', 357.5, 136, 100, 289]]);
      expect(await page.evaluate(() => {
        const { width, height } = canvas.getBoundingClientRect();
        return Math.abs(width / height - VIEW_W / VIEW_H) < .01 &&
          player.x >= camera && player.x <= camera + VIEW_W && player.y - BODY >= 0;
      })).toBe(true);

      await page.keyboard.down('a');
      await page.waitForFunction(() => player.x - stage().start === 362);
      await page.keyboard.press('Space');
      await page.waitForFunction(() => player.y < 90);
      expect(await page.evaluate(() => player.x - stage().start)).toBe(362);
      await page.waitForFunction(() => player.y === 136);
      await page.keyboard.up('a');

      await page.keyboard.down('d');
      await page.waitForFunction(() => player.y === 176 && player.grounded);
      await page.waitForFunction(() => player.x - stage().start >= 775 && stage().id === 'i10');
      expect(await page.evaluate(() => Math.abs(window.drawnSnow.i10 - window.drawnSnow.i12))).toBeLessThan(.01);
      await expectProjectedMargins(page);
      await page.waitForFunction(() => stage().id === 'i12' && player.x - stage().start >= 92);
      await page.keyboard.up('d');
      await expect(page.locator('#scene-title')).toHaveText('Tundra Vine Bridge');
      expect(await page.evaluate(() => [player.y, player.grounded, checkpointDelay, cleared.has(stage().index - 1)])).toEqual([425, true, 0, true]);
      await page.keyboard.down('a');
      await page.waitForFunction(() => stage().id === 'i10');
      await page.keyboard.up('a');
      await expect(page.locator('#scene-title')).toHaveText('Steam Shaft');
      expect(await page.evaluate(() => [player.y, player.grounded, !!stage().state.heated])).toEqual([176, true, true]);
      expect(await page.evaluate(() => Math.abs(window.drawnSnow.i10 - window.drawnSnow.i12))).toBeLessThan(.01);
      await expectProjectedMargins(page);

      await page.waitForFunction(() => player.vx === 0);
      const ground = await page.evaluate(() => {
        const box = canvas.getBoundingClientRect();
        return {
          x: box.left + (player.x - 24 - camera) * box.width / VIEW_W,
          y: box.top + (176 - 8 + surfaceViewOffset(levelIndex)) * box.height / VIEW_H
        };
      });
      await page.keyboard.press('1');
      await page.mouse.move(ground.x, ground.y);
      await page.mouse.down();
      expect(await page.evaluate(() => channel?.target.id)).toBe('terrain-fire');
      await page.mouse.up();
    } finally {
      await page.close();
    }
  });

  test('窄屏触控升井、平雪地往返与重试均可操作', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const touch = await page.context().newCDPSession(page);
    let touching = false;
    const release = async () => {
      if (!touching) return;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      touching = false;
    };
    const hold = async target => {
      await expect(target).toBeVisible();
      const { x, y, width, height } = await target.boundingBox();
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }]
      });
      touching = true;
    };
    const inView = () => page.evaluate(() => {
      const s = stage();
      return VIEW_W === 620 && VIEW_H === 528 && s.start + 350 >= camera &&
        s.start + 520 <= camera + VIEW_W && player.x - HALF >= camera && player.x + HALF <= camera + VIEW_W &&
        player.y - BODY >= 0 && player.y <= VIEW_H;
    });
    try {
      const draws = await trackShaftDraws(page);
      await openIceRoom(page, 'i10');
      const moveRight = page.getByRole('button', { name: 'Move right', exact: true });
      const moveLeft = page.getByRole('button', { name: 'Move left', exact: true });
      const cast = page.locator('#touch-cast');
      await hold(moveRight);
      await page.waitForFunction(() => player.x - stage().start >= 395);
      await release();
      await page.locator('[data-element="fire"]').tap();
      await hold(cast);
      await page.waitForFunction(() => stage().state.heated);
      await release();
      await page.locator('[data-element="water"]').tap();
      await hold(cast);
      await page.waitForFunction(() => stage().state.lifts.has('steam-well'));
      await release();
      await page.waitForFunction(() => player.y < 305 && player.y > 176);
      expect(await inView()).toBe(true);
      expect((await draws()).map(([file]) => file)).toEqual(['i10.webp', 'ice-well.png', 'steam.webp']);
      await page.waitForFunction(() => player.y === 136);
      expect(await inView()).toBe(true);

      await hold(moveLeft);
      await page.waitForFunction(() => player.x - stage().start === 362 && player.y === 136);
      await release();

      await hold(moveRight);
      await page.waitForFunction(() => player.x - stage().start >= 492);
      await release();
      await page.waitForFunction(() => player.y === 176 && player.grounded);
      expect(await inView()).toBe(true);
      await hold(moveRight);
      await page.waitForFunction(() => stage().id === 'i12' && player.x - stage().start > 86);
      await release();
      expect(await page.evaluate(() => [player.y, player.grounded, checkpointDelay])).toEqual([425, true, 0]);
      await hold(moveLeft);
      await page.waitForFunction(() => stage().id === 'i10');
      await release();
      expect(await page.evaluate(() => [player.y, player.grounded, checkpointDelay])).toEqual([176, true, 0]);
      await page.locator('#retry').tap();
      expect(await page.evaluate(() => [
        player.x - stage().start, player.y, !!stage().state.heated, stage().state.lifts.size
      ])).toEqual([83, 425, false, 0]);
    } finally {
      await release();
      await touch.detach();
      await page.close();
    }
  });
});

test.beforeEach(async ({ page }) => {
  await page.goto(gameUrl);
  await expect(page.locator('#scene-title')).toHaveText('荆棘小径');
});

test('启动无脚本异常，地图显示 30 关并能从三个世界选关', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.reload();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#scene-title')).toHaveText('荆棘小径');
  await expect(page.locator('#playtest-settings')).toBeHidden();

  for (const [id, region, number] of [
    ['j05', '丛林世界', '05'],
    ['i01', '冰雪世界 · 雪原', '01'],
    ['v01', '火山世界', '01'],
  ]) {
    await page.keyboard.press('m');
    const map = page.locator('#map');
    await expect(map).toBeVisible();
    await expect(map.locator('.map-card')).toHaveCount(30);
    await expect(map.locator('.jungle .map-card')).toHaveCount(10);
    await expect(map.locator('.ice .map-card')).toHaveCount(11);
    await expect(map.locator('.fire .map-card')).toHaveCount(9);
    const card = map.locator(`[data-level="${id}"]`);
    const title = await card.locator('span').nth(1).innerText();
    await card.click();
    await expect(map).toBeHidden();
    await expect(page.locator('#scene-number')).toHaveText(number);
    await expect(page.locator('#scene-region')).toHaveText(region);
    await expect(page.locator('#scene-title')).toHaveText(title);
  }
  expect(errors).toEqual([]);
});

test('真实键盘输入可移动、跳跃和切换元素，地图弹窗暂停模拟', async ({ page }) => {
  const initialX = await page.evaluate(() => player.x);
  await page.keyboard.down('d');
  await expect.poll(() => page.evaluate(() => player.x)).toBeGreaterThan(initialX + 20);
  await page.keyboard.up('d');

  const groundY = await page.evaluate(() => player.y);
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => player.y)).toBeLessThan(groundY - 20);

  const fire = page.locator('[data-element="fire"]');
  const water = page.locator('[data-element="water"]');
  await page.keyboard.press('1');
  await expect(fire).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await expect(water).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('q');
  await expect(fire).toHaveAttribute('aria-pressed', 'true');
  await expect(water).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('m');
  const map = page.locator('#map');
  await expect(map).toBeVisible();
  const readTimeAndPosition = () => page.evaluate(() => ({ gameTime, x: player.x, y: player.y }));
  const before = await readTimeAndPosition();
  await page.keyboard.down('d');
  await page.evaluate(async () => {
    for (let frame = 0; frame < 8; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  });
  await page.keyboard.up('d');
  expect(await readTimeAndPosition()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(map).toBeHidden();
  await expect.poll(() => page.evaluate(() => gameTime)).toBeGreaterThan(before.gameTime);
});

test('实际长按 E 烧掉枯藤，R 重试恢复机关和起点并保留本局记录', async ({ page }) => {
  const start = await page.evaluate(() => {
    const initial = player.x;
    player.x = stage().start + 193;
    cleared.add(1);
    treasures.add('jungle');
    return initial;
  });
  const thicketBurned = () => page.evaluate(() => stage().state.burned.has('thicket'));
  expect(await thicketBurned()).toBe(false);
  await page.keyboard.press('1');
  await page.keyboard.down('e');
  await expect.poll(thicketBurned).toBe(true);
  await page.keyboard.up('e');
  await page.keyboard.press('r');

  await expect(page.locator('#scene-title')).toHaveText('荆棘小径');
  expect(await thicketBurned()).toBe(false);
  expect(await page.evaluate(() => ({ x: player.x, cleared: [...cleared], treasures: [...treasures] })))
    .toEqual({ x: start, cleared: [1], treasures: ['jungle'] });
  await page.keyboard.press('m');
  await expect(page.locator('#map [data-level="j02"] .map-check')).toBeVisible();
});

test('从新游戏起点通过枯藤关并进入下一关', async ({ page }) => {
  await page.keyboard.down('d');
  await expect.poll(() => page.evaluate(() => player.x)).toBeGreaterThan(190);
  await page.keyboard.up('d');
  await page.keyboard.press('1');
  await page.keyboard.down('e');
  await expect.poll(() => page.evaluate(() => stage().state.burned.has('thicket'))).toBe(true);
  await page.keyboard.up('e');

  await page.keyboard.down('d');
  await expect(page.locator('#scene-title')).toHaveText('雨后的种槽');
  await page.keyboard.up('d');
  await page.keyboard.press('m');
  await expect(page.locator('#map [data-level="j01"] .map-check')).toBeVisible();
});

test.describe('窄屏触控', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('触控按钮可跳跃和长按施法，地图可选关', async ({ page }) => {
    const initialY = await page.evaluate(() => player.y);
    await page.getByRole('button', { name: '跳跃 / 攀爬' }).tap();
    await expect.poll(() => page.evaluate(() => player.y)).toBeLessThan(initialY - 15);

    await page.waitForFunction(() => player.grounded);
    await page.evaluate(() => { player.x = stage().start + 193; });
    await page.locator('[data-element="fire"]').tap();
    const button = await page.locator('#touch-cast').boundingBox();
    const input = await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2 }],
      });
      await expect.poll(() => page.evaluate(() => stage().state.burned.has('thicket'))).toBe(true);
    } finally {
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await input.detach();
    }
    await page.locator('#map-open').tap();
    await expect(page.locator('#map .map-card')).toHaveCount(30);
    await page.locator('#map [data-level="v01"]').tap();
    await expect(page.locator('#scene-title')).toHaveText('岩浆踏石');
  });
});

test('拾取火山宝物显示结算，从丛林重玩会清空进度', async ({ page }) => {
  await page.keyboard.press('m');
  await page.locator('#map [data-level="v09"]').click();
  await page.evaluate(() => {
    const s = stage();
    const gem = s.features.find(feature => feature.kind === 'gem');
    cleared.add(0);
    treasures.add('jungle');
    treasures.add('ice');
    Object.assign(player, { x: s.start + gem.x, y: gem.y + 22, grounded: false });
  });

  await expect(page.locator('#win')).toBeVisible();
  await expect(page.locator('#win-count')).toHaveText('已获得 3 / 3 件宝物，已通过 2 / 30 关。');
  await page.locator('#win-replay').click();
  await expect(page.locator('#win')).toBeHidden();
  await expect(page.locator('#scene-title')).toHaveText('荆棘小径');
  expect(await page.evaluate(() => ({ cleared: cleared.size, treasures: treasures.size })))
    .toEqual({ cleared: 0, treasures: 0 });
  await page.keyboard.press('m');
  await expect(page.locator('#map .map-check')).toHaveCount(0);
});

test('玩家主动参与后上报，两个会话出现在看板上，退出同意后停止发送', async ({ page, browser }) => {
  const origin = 'https://game.test';
  const api = 'https://api.test';
  const { default: worker } = await import('../analytics/worker.mjs');
  const { createPlaytestDatabase } = await import('./fixtures/playtest-db.mjs');
  const { sqlite, db } = createPlaytestDatabase();
  const second = await browser.newPage();
  let eventRequests = 0;
  async function openGame(client) {
    await client.route(origin + '/**', async route => {
      const dashboard = new URL(route.request().url()).pathname === '/stats.html';
      const file = dashboard ? '../analytics/stats.html' : demoPath;
      const html = readFileSync(join(__dirname, file), 'utf8')
        .replace('<meta name="playtest-api" content="">', `<meta name="playtest-api" content="${api}">`);
      await route.fulfill({ contentType: 'text/html', body: html });
    });
    await client.route(api + '/**', async route => {
      const request = route.request();
      if (request.method() === 'POST') eventRequests++;
      const response = await worker.fetch(new Request(request.url(), {
        method: request.method(),
        headers: await request.allHeaders(),
        body: request.postData() ?? undefined,
      }), { DB: db, SITE_ORIGIN: origin });
      await route.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: await response.text(),
      });
    });
    await client.goto(origin + '/');
    await client.locator('#playtest-settings summary').click();
  }

  try {
    await openGame(page);
    await openGame(second);
    await page.keyboard.press('r');
    expect(eventRequests).toBe(0);
    await page.locator('#playtest-consent').check();
    await second.locator('#playtest-consent').check();
    await expect.poll(() => sqlite.prepare('SELECT COUNT(*) AS total FROM presence').get().total).toBe(2);
    await expect.poll(() => sqlite.prepare("SELECT COUNT(*) AS total FROM events WHERE kind = 'visit'").get().total).toBe(2);
    await page.keyboard.press('m');
    await page.locator('#map [data-level="v01"]').click();
    await expect.poll(() => sqlite.prepare("SELECT COUNT(*) AS total FROM events WHERE level_id = 'v01' AND mode = 'map'").get().total).toBe(1);
    await page.locator('#playtest-consent').uncheck();
    const before = eventRequests;
    await page.keyboard.press('r');
    await expect(page.locator('#toast')).toContainText('已回到本关起点');
    expect(eventRequests).toBe(before);
    await second.goto(origin + '/stats.html');
    await expect(second.locator('#online')).toHaveText('2');
    await expect(second.locator('#visits')).toHaveText('2');
    await expect(second.locator('#levels')).toContainText('使用选关');
  } finally {
    await second.close();
    await page.unrouteAll({ behavior: 'wait' });
    sqlite.close();
  }
});
