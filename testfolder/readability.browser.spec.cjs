const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { skipCinematic } = require('./fixtures/cinematics.cjs');
const { createReleaseWorkspace } = require('./fixtures/release-build.cjs');

let workspace;
let gameUrl;

test.beforeAll(async () => {
  workspace = await createReleaseWorkspace();
  gameUrl = pathToFileURL(join(workspace.build().site, 'index.html')).href;
});

test.afterAll(async () => {
  await workspace?.close();
});

async function chooseRoom(page, world, id) {
  await page.locator('#map-open').click();
  await page.locator(`#map [data-world="${world}"]`).click();
  await page.locator(`#map [data-level="${id}"]`).click();
  await expect(page.locator('#view')).toHaveAttribute('data-room', id);
}

async function playRoom(page, world, id) {
  await page.goto(gameUrl);
  await page.locator('#start').click();
  await skipCinematic(page);
  await chooseRoom(page, world, id);
}

async function holdKey(page, key, until) {
  await page.keyboard.down(key);
  try {
    await page.waitForFunction(until);
  } finally {
    await page.keyboard.up(key);
  }
}

const groundSpells = [
  { element: 'fire', x: 135, file: 'flame.webp', period: .8, gain: .2, fade: .8 },
  { element: 'grass', x: 205, file: 'seedling.webp', period: 1.1, gain: .15, fade: .65 },
  { element: 'earth', x: 276, file: 'earth-wall.webp', period: 1.2, gain: .1, fade: .6 },
];

async function releaseGroundSpells(page) {
  await page.evaluate(spells => {
    const room = stage();
    for (const { element, x } of spells) {
      arm(element);
      if (!startCast({ x: room.start + x, y: FLOOR - 6 }) || channel.target.kind !== 'groundElement') {
        throw new Error('Could not cast ' + element + ' on the ground');
      }
      const ticks = Math.ceil(channel.duration / STEP) + 1;
      for (let i = 0; i < ticks; i++) advance(STEP);
      stopCast();
    }
  }, groundSpells);
  await page.waitForFunction(files => files.every(file => window.spellDraws[file]), groundSpells.map(spell => spell.file));
}

for (const motion of ['no-preference', 'reduce']) {
  test(`临时元素的呼吸和淡出支持 ${motion}，过期、重试和选关后清理画面`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.addInitScript(() => {
      window.spellDraws = {};
      const context = CanvasRenderingContext2D.prototype;
      const { setTransform, drawImage } = context;
      context.setTransform = function (...args) {
        if (this.canvas.id === 'game') window.spellDraws = {};
        return setTransform.apply(this, args);
      };
      const tracked = new Set(['flame.webp', 'seedling.webp', 'earth-wall.webp', 'mage-atlas.png']);
      context.drawImage = function (image, ...bounds) {
        if (this.canvas.id === 'game' && image.src) {
          const file = new URL(image.src).pathname.split('/').at(-1);
          if (tracked.has(file)) window.spellDraws[file] = { bounds, filter: this.filter, alpha: this.globalAlpha };
        }
        return drawImage.call(this, image, ...bounds);
      };
    });
    await playRoom(page, 'jungle', 'j04');
    await releaseGroundSpells(page);

    const samples = await page.evaluate(spells => {
      const room = stage();
      const clock = room.time;
      const objects = {
        fire: room.state.fires.values().next().value,
        grass: room.state.plants.values().next().value,
        earth: [...room.state.surfaces.values()].find(item => item.kind === 'earthWall'),
      };
      const result = spells.map(({ element, file, period, fade }) => {
        const item = objects[element];
        const min = item.born + Math.ceil((clock + .4 - item.born) / period) * period;
        function at(time) {
          room.time = time;
          paint();
          return window.spellDraws[file];
        }
        return [at(min), at(min + period / 2), at(item.until - fade / 2)];
      });
      room.time = clock;
      paint();
      return { spells: result, mageFilter: window.spellDraws['mage-atlas.png'].filter };
    }, groundSpells);
    for (const [i, { element, gain }] of groundSpells.entries()) {
      const [low, high, fading] = samples.spells[i];
      const brightness = draw => Number(draw.filter.match(/brightness\(([^)]+)\)/)[1]);
      expect(brightness(low), element).toBeCloseTo(motion === 'reduce' ? 1 + gain / 2 : 1, 3);
      expect(brightness(high), element).toBeCloseTo(motion === 'reduce' ? 1 + gain / 2 : 1 + gain, 3);
      expect(low.alpha).toBe(1);
      expect(high.alpha).toBe(1);
      expect(fading.alpha).toBeCloseTo(.5);
      if (element === 'fire' && motion !== 'reduce') {
        expect(low.bounds[0]).toBe(high.bounds[0]);
        expect(low.bounds[2]).toBe(high.bounds[2]);
        expect(low.bounds[1] + low.bounds[3]).toBe(high.bounds[1] + high.bounds[3]);
      } else expect(low.bounds).toEqual(high.bounds);
    }
    expect(samples.mageFilter).toBe('none');

    const hasSpellDraw = () => page.evaluate(files => files.some(file => window.spellDraws[file]),
      groundSpells.map(spell => spell.file));
    await page.evaluate(() => {
      for (let i = 0; i < 21 / STEP; i++) advance(STEP);
    });
    await expect.poll(hasSpellDraw).toBe(false);
    await releaseGroundSpells(page);
    await page.locator('#retry').click();
    await expect.poll(hasSpellDraw).toBe(false);
    await releaseGroundSpells(page);
    await chooseRoom(page, 'ice', 'i01');
    await expect.poll(hasSpellDraw).toBe(false);
  });
}

test('v02 增强的热裂缝仍可施水启动蒸汽并到达高台', async ({ page }) => {
  await playRoom(page, 'volcano', 'v02');
  expect(await page.evaluate(() => stage().state.lifts.size)).toBe(0);
  await holdKey(page, 'd', () => player.x - stage().start >= 370);
  await page.keyboard.press('2');
  await holdKey(page, 'e', () => isLiftOn(stage(), 'first-vent'));
  await page.waitForFunction(() => player.y === 218);
  await holdKey(page, 'd', () => player.x - stage().start >= 470);
  await page.waitForFunction(() => player.grounded && player.y === 255);
  expect(await page.evaluate(() => checkpointDelay)).toBe(0);
});

for (const mobile of [false, true]) {
  test.describe(mobile ? '窄屏触控' : '桌面键盘', () => {
    if (mobile) test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test('j04 仅用右侧热石的蒸汽登台并进入 j05', async ({ page }) => {
      await playRoom(page, 'jungle', 'j04');
      const hint = page.locator('#hint');
      await page.locator('#hint-open').click();
      await expect(page.locator('#hint-copy')).toContainText('Cast Water on the hot rock');
      await hint.locator('button[type="submit"]').click();
      await expect(page.locator('#game')).toBeFocused();

      const input = mobile ? await page.context().newCDPSession(page) : null;
      async function holdControl(key, selector, until) {
        if (!input) return holdKey(page, key, until);
        const button = page.locator(selector);
        await button.scrollIntoViewIfNeeded();
        const { x, y, width, height } = await button.boundingBox();
        await input.send('Input.dispatchTouchEvent', {
          type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
        });
        try {
          await page.waitForFunction(until);
        } finally {
          await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
      }

      try {
        await holdControl('d', '[data-hold="d"]', () => player.x - stage().start >= 274);
        await page.locator('[data-element="water"]').click();
        await holdControl('e', '#touch-cast', () => isLiftOn(stage(), 'hot-rock'));
        expect(await page.evaluate(() => [...stage().state.lifts.keys()])).toEqual(['hot-rock']);
        await page.waitForFunction(() => player.y === 243);
        await holdControl('d', '[data-hold="d"]', () => player.x - stage().start >= 427);
        await page.waitForFunction(() => player.grounded && player.y === 247);
        await holdControl('d', '[data-hold="d"]', () => stage().id === 'j05');
        expect(await page.evaluate(() => cleared.has(levels.find(room => room.id === 'j04').index))).toBe(true);
      } finally {
        await input?.detach();
      }
    });
  });
}
