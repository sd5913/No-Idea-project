const { readFile } = require('node:fs/promises');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const { skipCinematic } = require('./fixtures/cinematics.cjs');
const { createReleaseWorkspace } = require('./fixtures/release-build.cjs');
const { serveBuild } = require('./fixtures/serve-build.cjs');
const manifest = require('../assets/audio/audio-manifest.json');

let workspace;
let site;
let offlinePage;
let publicSite;

test.beforeAll(async () => {
  // Give repeated workers their own build outputs so audio cleanup cannot race another build.
  workspace = await createReleaseWorkspace();
  site = workspace.build({ local: true }).site;
  offlinePage = pathToFileURL(join(site, 'index.html')).href;
  publicSite = workspace.build().site;
});

test.afterAll(async () => {
  await workspace?.close();
});

async function traceAudio(page, { rejectBgm = false, missingJump = false } = {}) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ rejectBgm, missingJump }) => {
    const trace = window.audioTrace = {
      media: [], bgm: [], requestedFiles: [], playedFiles: [], endedFiles: [],
      contexts: [], mediaSources: [], bufferSources: [], musicSources: [], gains: [], mediaLevels: [],
    };
    const mediaPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const file = new URL(this.src).pathname.split('/').at(-1);
      trace.media.push(this);
      trace.requestedFiles.push(file);
      trace.mediaLevels.push({ file, volume: this.volume, muted: this.muted });
      if (file === 'bgm_shared_theme.mp3') {
        trace.bgm.push(this);
        if (rejectBgm) return Promise.reject(new DOMException('Test playback policy', 'NotAllowedError'));
      }
      if (missingJump && file === 'sfx_jump.wav') {
        this.src = new URL('nonexistent_jump.wav', this.src).href;
      }
      this.addEventListener('playing', () => trace.playedFiles.push(file), { once: true });
      this.addEventListener('ended', () => trace.endedFiles.push(file), { once: true });
      return mediaPlay.apply(this, args);
    };
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args);
        trace.contexts.push(this);
      }
      createGain() {
        const gain = super.createGain();
        trace.gains.push(gain);
        return gain;
      }
      createMediaElementSource(media) {
        const source = super.createMediaElementSource(media);
        trace.mediaSources.push(media);
        return source;
      }
    };
    const bufferStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const source = { duration: this.buffer.duration, looping: this.loop, ended: false };
      if (this.buffer.numberOfChannels === 2) {
        const analyser = this.context.createAnalyser();
        analyser.fftSize = 1024;
        this.connect(analyser);
        trace.musicSources.push(Object.assign(source, { analyser, node: this, when: args[0], offset: args[1] }));
      } else trace.bufferSources.push(Object.assign(source, { buffer: this.buffer }));
      this.addEventListener('ended', () => { source.ended = true; }, { once: true });
      return bufferStart.apply(this, args);
    };
  }, { rejectBgm, missingJump });
  return errors;
}

function requestedSfx(page) {
  return page.evaluate(() => audioTrace.requestedFiles.filter(file => file.endsWith('.wav')));
}

function audioSettings(page) {
  const dialog = page.getByRole('dialog', { name: 'Audio Settings' });
  return {
    dialog,
    music: dialog.getByRole('slider', { name: 'Background Music' }),
    effects: dialog.getByRole('slider', { name: 'Sound Effects' }),
    mute: dialog.getByRole('checkbox', { name: 'Mute All' }),
    done: dialog.getByRole('button', { name: 'Done' }),
  };
}

async function expectMobileHudLayout(page) {
  const { width, height } = page.viewportSize();
  const { viewport, canvasTop, columnGap, commands } = await page.locator('.hud-tools button:visible').evaluateAll(buttons => ({
    viewport: {
      layout: [document.documentElement.clientWidth, document.documentElement.clientHeight],
      visual: [visualViewport.width, visualViewport.height],
    },
    canvasTop: document.querySelector('#game').getBoundingClientRect().top,
    columnGap: getComputedStyle(document.querySelector('.hud-tools')).columnGap,
    commands: buttons.map(button => ({ id: button.id, ...button.getBoundingClientRect().toJSON() })),
  }));
  const layout = `HUD at ${width}×${height}, ${JSON.stringify(viewport)}, canvas top ${canvasTop}, column gap ${columnGap}`;
  expect(viewport.layout[0], layout).toBe(width);
  expect(viewport.visual[0], layout).toBe(width);
  expect(commands.map(command => command.id), layout)
    .toEqual(['map-open', 'retry', 'hint-open', 'guide-open', 'audio-open', 'fullscreen']);
  for (const [index, command] of commands.entries()) {
    const previous = commands[index - 1];
    const bounds = `${layout}, #${command.id} bounds ${JSON.stringify(command)}`;
    expect(command.left, `${bounds} must follow ${previous ? '#' + previous.id : 'the left edge'}`)
      .toBeGreaterThanOrEqual(previous?.right ?? 0);
    expect(command.right, `${bounds} must fit within the viewport`).toBeLessThanOrEqual(width);
    expect(command.top, `${bounds} must be visible below the top edge`).toBeGreaterThanOrEqual(0);
    expect(command.bottom, `${bounds} must end above the scene`).toBeLessThanOrEqual(canvasTop);
  }
  const audio = commands.find(command => command.id === 'audio-open');
  expect(audio.width, `${layout}, Audio Settings touch width`).toBeGreaterThanOrEqual(44);
  expect(audio.height, `${layout}, Audio Settings touch height`).toBeGreaterThanOrEqual(44);
}

async function recordGameSounds(page) {
  await page.evaluate(() => {
    const audio = ElementalJourneyWeb.audio;
    const { playSfx, startLoop } = audio;
    audioTrace.gameRequests = [];
    audioTrace.gameLoopRequests = [];
    audio.playSfx = id => {
      audioTrace.gameRequests.push(id);
      return playSfx(id);
    };
    audio.startLoop = (id, ...args) => {
      audioTrace.gameLoopRequests.push([id, ...args]);
      return startLoop(id, ...args);
    };
  });
  return () => page.evaluate(() => audioTrace.gameRequests);
}

function waitForSustainedCast(page, element) {
  return page.waitForFunction(el => channel?.el === el && gameTime - channel.startedAt >= .2, element);
}

function waitForCastEnd(page) {
  return page.waitForFunction(() => !channel && !castHeld);
}

test('file:// 的真实 BGM 在可信交互后播放，跨菜单、世界和重试保持同一循环实例', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  expect(await page.evaluate(() => ElementalJourneyWeb.audio.startBgm())).toBe(false);
  await page.evaluate(() => document.querySelector('#home-guide').click());
  await expect(page.locator('#guide')).toBeVisible();
  expect(await page.evaluate(() => [audioTrace.media.length, audioTrace.contexts.length])).toEqual([0, 0]);
  await page.keyboard.press('Escape');

  await page.locator('#home-guide').click();
  await page.waitForFunction(() => audioTrace.bgm[0]?.currentTime > .04);
  await page.keyboard.press('Escape');
  const startTime = await page.evaluate(() => audioTrace.bgm[0].currentTime);
  await page.locator('#start').click();
  await page.waitForFunction(time => paused && audioTrace.bgm[0].currentTime > time + .1, startTime);
  await skipCinematic(page);
  await page.locator('#map-open').click();
  await page.waitForFunction(time => paused && audioTrace.bgm[0].currentTime > time + .1, startTime);
  await page.locator('#map [data-world="ice"]').click();
  await page.locator('#map [data-level="i15"]').click();
  await expect(page.locator('#view')).toHaveAttribute('data-room', 'i15');
  await page.evaluate(() => {
    treasures.add(stage().world);
    player.x = stage().end - 1;
  });
  await page.keyboard.down('d');
  await expect(page.locator('#view')).toHaveAttribute('data-room', 'v01');
  await page.keyboard.up('d');
  const timeAtTransition = await page.evaluate(() => audioTrace.bgm[0].currentTime);
  await page.waitForFunction(time => paused && audioTrace.bgm[0].currentTime > time + .1, timeAtTransition);
  await skipCinematic(page);
  await page.locator('#retry').click();
  const beforeMute = await page.evaluate(() => {
    ElementalJourneyWeb.audio.setMuted(true);
    return audioTrace.bgm[0].currentTime;
  });
  await page.waitForFunction(time => audioTrace.bgm[0].muted && audioTrace.bgm[0].currentTime > time + .1, beforeMute);
  expect(await page.evaluate(() => {
    ElementalJourneyWeb.audio.setMuted(false);
    const [music] = audioTrace.bgm;
    music.currentTime = music.duration - .25;
    return [audioTrace.bgm.length, audioTrace.contexts.length, music.loop, music.muted, music.paused];
  })).toEqual([1, 0, true, false, false]);
  await page.waitForFunction(() => {
    const [music] = audioTrace.bgm;
    return !music.seeking && music.currentTime > .02 && music.currentTime < 1;
  });
  const version = await page.locator('meta[name="game-build"]').getAttribute('content');
  expect(await page.evaluate(() => audioTrace.bgm[0].src))
    .toBe(new URL('assets/audio/bgm/bgm_shared_theme.mp3?v=' + version, offlinePage).href);
  expect(errors).toEqual([]);
});

test('标准构建在项目子路径解锁 BGM，切换世界后沿用同一声源并实际回绕', async ({ page }) => {
  const server = await serveBuild(publicSite);
  const errors = await traceAudio(page);
  const { file, loopRegion: { startSeconds, endSeconds } } = manifest.bgm[0];
  const downloads = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.endsWith('.mp3')) downloads.push(request.url());
  });
  try {
    await page.goto(server.url);
    expect(await page.evaluate(() => ElementalJourneyWeb.audio.startBgm())).toBe(false);
    expect(downloads).toHaveLength(0);
    await page.locator('#home-guide').click();
    await page.waitForFunction(() => {
      const analyser = audioTrace.musicSources[0]?.analyser;
      if (!analyser) return false;
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      return samples.some(sample => Math.abs(sample) > .01);
    });
    expect(await page.evaluate(() => {
      const { node, offset } = audioTrace.musicSources[0];
      return [node.loopStart, node.loopEnd, node.loop, offset];
    })).toEqual([startSeconds, endSeconds, true, startSeconds]);
    await page.keyboard.press('Escape');
    await page.locator('#start').click();
    await skipCinematic(page);
    for (const [world, room] of [['ice', 'i10'], ['volcano', 'v02']]) {
      await page.locator('#map-open').click();
      await page.locator(`#map [data-world="${world}"]`).click();
      await page.locator(`#map [data-level="${room}"]`).click();
      await expect(page.locator('#view')).toHaveAttribute('data-room', room);
    }
    await page.locator('#retry').click();
    await page.locator('#audio-open').click();
    await audioSettings(page).done.click();
    expect(await page.evaluate(() => [audioTrace.contexts.length, audioTrace.bgm.length,
      audioTrace.musicSources.length, audioTrace.musicSources[0].ended])).toEqual([1, 0, 1, false]);

    const offset = endSeconds - .3;
    expect(await page.evaluate(position => {
      const audio = ElementalJourneyWeb.audio;
      audio.stopBgm();
      return audio.startBgm(position);
    }, offset)).toBe(true);
    await page.waitForFunction(() => {
      const { node, analyser, when, offset } = audioTrace.musicSources[1];
      const afterWrap = node.context.currentTime - when - (node.loopEnd - offset);
      if (afterWrap < .12 || afterWrap > 1) return false;
      // The remainder of the original MP3 stays quiet for over three seconds here.
      const samples = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(samples);
      return samples.some(sample => Math.abs(sample) > .01);
    }, null, { timeout: 2200 });
    expect(await page.evaluate(() => {
      const [original, preview] = audioTrace.musicSources;
      return [audioTrace.musicSources.length, original.ended, preview.ended, preview.offset,
        original.node.buffer === preview.node.buffer, audioTrace.bgm.length];
    })).toEqual([2, true, false, offset, true, 0]);
    const version = await page.locator('meta[name="game-build"]').getAttribute('content');
    expect(downloads).toEqual([new URL(`assets/audio/${file}?v=${version}`, server.url).href]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});

test('标准构建解码失败时原 MP3 仍可通过单个媒体实例播放', async ({ page }) => {
  const server = await serveBuild(publicSite);
  const errors = await traceAudio(page);
  const decodeRequests = [];
  try {
    await page.route(url => url.pathname.endsWith('/bgm_shared_theme.mp3'), route => {
      if (route.request().resourceType() !== 'fetch') return route.continue();
      decodeRequests.push(route.request().url());
      return route.fulfill({ contentType: 'audio/mpeg', body: 'invalid MP3 bytes for decode test' });
    });
    await page.goto(server.url);
    await page.locator('#start').click();
    await skipCinematic(page);
    await page.waitForFunction(() => audioTrace.bgm[0]?.currentTime > .05);
    await page.locator('#audio-open').click();
    await audioSettings(page).done.click();
    await page.locator('#retry').click();
    expect(await page.evaluate(() => [audioTrace.contexts.length, audioTrace.musicSources.length, audioTrace.bgm.length,
      audioTrace.bgm[0].loop, audioTrace.bgm[0].paused])).toEqual([1, 0, 1, true, false]);
    const version = await page.locator('meta[name="game-build"]').getAttribute('content');
    const track = new URL('assets/audio/bgm/bgm_shared_theme.mp3?v=' + version, server.url).href;
    expect(decodeRequests).toEqual([track]);
    expect(await page.evaluate(() => audioTrace.bgm[0].src)).toBe(track);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});

test('本地文件的两处设置入口共用偏好，真实媒体响应调节、静音和重置', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  const { dialog, music, effects, mute, done } = audioSettings(page);
  const menu = page.getByRole('button', { name: 'Audio Settings', exact: true });
  await menu.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#play')).toBeHidden();
  await expect(music).toBeFocused();
  expect(await music.evaluate(input => getComputedStyle(input).outlineStyle)).toBe('solid');
  await expect(music).toHaveValue('60');
  await expect(effects).toHaveValue('65');
  await expect(mute).not.toBeChecked();
  await page.waitForFunction(() => audioTrace.bgm[0]?.currentTime > .05 && audioTrace.playedFiles.includes('sfx_ui_click.wav'));

  await music.press('Home');
  await expect(music).toHaveAttribute('aria-valuetext', '0%');
  await expect(page.locator('#audio-music-value')).toHaveText('0%');
  expect(await page.evaluate(() => [audioTrace.bgm[0].volume, audioTrace.bgm[0].muted])).toEqual([0, true]);
  expect(await requestedSfx(page)).toEqual(['sfx_ui_click.wav']);
  expect(await page.evaluate(() => ElementalJourneyWeb.audio.playSfx('SFX_02'))).toBe(true);
  expect(await page.evaluate(() => audioTrace.mediaLevels.at(-1))).toEqual({ file: 'sfx_element_select.wav', volume: .65, muted: false });

  await music.press('End');
  await effects.press('Home');
  expect(await page.evaluate(() => [audioTrace.bgm[0].volume, audioTrace.bgm[0].muted])).toEqual([1, false]);
  expect(await page.evaluate(() => ElementalJourneyWeb.audio.playSfx('SFX_02'))).toBe(true);
  expect(await page.evaluate(() => audioTrace.mediaLevels.at(-1))).toEqual({ file: 'sfx_element_select.wav', volume: 0, muted: true });
  await effects.press('End');
  await effects.press('ArrowLeft');
  await mute.check();
  const mutedAt = await page.evaluate(() => audioTrace.bgm[0].currentTime);
  await page.waitForFunction(at => audioTrace.bgm[0].muted && audioTrace.bgm[0].currentTime > at + .05, mutedAt);
  await expect(music).toHaveValue('100');
  await expect(effects).toHaveValue('99');
  await mute.uncheck();
  expect(await requestedSfx(page)).toEqual(['sfx_ui_click.wav', 'sfx_element_select.wav', 'sfx_element_select.wav']);
  await done.click();
  await expect(menu).toBeFocused();
  expect(await page.evaluate(() => paused)).toBe(true);
  expect(await page.evaluate(() => audioTrace.mediaLevels.at(-1))).toEqual({ file: 'sfx_ui_click.wav', volume: .99, muted: false });

  await page.locator('#start').click();
  await skipCinematic(page);
  await page.getByRole('button', { name: 'Audio Settings', exact: true }).click();
  await expect(music).toHaveValue('100');
  await expect(effects).toHaveValue('99');
  expect(await page.evaluate(() => [audioTrace.bgm.length, audioTrace.contexts.length, audioTrace.bgm[0].paused])).toEqual([1, 0, false]);
  await mute.check();
  await page.reload();
  await menu.click();
  await expect(music).toHaveValue('100');
  await expect(effects).toHaveValue('99');
  await expect(mute).toBeChecked();
  await dialog.getByRole('button', { name: 'Reset' }).click();
  await expect(music).toHaveValue('60');
  await expect(effects).toHaveValue('65');
  await expect(mute).not.toBeChecked();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('elemental-journey.audio.v1'))))
    .toEqual({ bgmVolume: .6, sfxVolume: .65, muted: false });
  expect(errors).toEqual([]);
});

test('游戏内设置清理当前输入，拦截游戏快捷键和指针，Escape 恢复游戏和焦点', async ({ page }) => {
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await skipCinematic(page);
  await page.keyboard.down('d');
  await page.waitForFunction(() => player.x >= stage().start + 100);
  await page.keyboard.down('e');
  await page.waitForFunction(() => keys.has('d') && castHeld);
  const hud = page.getByRole('button', { name: 'Audio Settings', exact: true });
  const map = await page.locator('#map-open').boundingBox();
  await hud.click();
  await expect(audioSettings(page).dialog).toBeVisible();
  expect(await page.evaluate(() => [paused, keys.size, castHeld, channel, player.jumpBuffer])).toEqual([true, 0, false, null, 0]);
  const snapshot = () => page.evaluate(() => [gameTime, levelIndex, player.x, player.y, activeElement, keys.size, castHeld]);
  const frozen = await snapshot();
  for (const key of ['ArrowRight', 'ArrowUp', 'Space', 'e', '2', 'm', 'r', 'h', '?', 'Tab']) await page.keyboard.press(key);
  await page.mouse.click(map.x + map.width / 2, map.y + map.height / 2);
  await page.mouse.click(110, 430);
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  expect(await snapshot()).toEqual(frozen);
  await page.keyboard.up('e');
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  await expect(audioSettings(page).dialog).toBeHidden();
  await expect(page.locator('#game')).toBeFocused();
  await page.waitForFunction(t => !paused && gameTime > t, frozen[0]);
  await page.keyboard.down('a');
  await page.waitForFunction(x => player.x < x - 4, frozen[2]);
  await page.keyboard.up('a');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => !player.grounded && player.y < FLOOR - 10);
  await page.keyboard.press('m');
  await expect(page.getByRole('dialog', { name: 'World Map' })).toBeVisible();
});

test('窄屏可触控设置，媒体与存储受限时仍可修改当前偏好，游戏输入保持隔离', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const errors = await traceAudio(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage denied', 'SecurityError'); } });
      const volume = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
      Object.defineProperty(HTMLMediaElement.prototype, 'volume', { ...volume, set() {} });
    });
    await page.goto(offlinePage);
    const { dialog, music, effects, mute, done } = audioSettings(page);
    await page.locator('#home-audio').tap();
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(music).toHaveAccessibleDescription(/device volume for music/);
    await expect(effects).toHaveAccessibleDescription(/device volume for sound effects/);
    const slider = await effects.boundingBox();
    expect(slider.height).toBeGreaterThanOrEqual(44);
    await page.touchscreen.tap(slider.x + 4, slider.y + slider.height / 2);
    await expect(effects).toHaveValue('0');
    await mute.tap();
    await expect(mute).toBeChecked();
    await done.tap();
    await page.locator('#start').tap();
    await skipCinematic(page, 'tap');
    await expectMobileHudLayout(page);

    await page.setViewportSize({ width: 320, height: 640 });
    await expect(page.locator('.touch-controls button')).toHaveText(['W', 'A', 'S', 'D']);
    const elementKeys = page.locator('#elements kbd:visible');
    await expect(elementKeys).toHaveText(['1', '2', '3', '4']);
    await page.locator('[data-element="water"]').tap();
    await expect(page.locator('#active-element')).toHaveText('Water');
    await expectMobileHudLayout(page);
    await expect(page.getByRole('button', { name: 'Fullscreen', exact: true })).toBeVisible();
    const hud = page.getByRole('button', { name: 'Audio Settings', exact: true });
    const targets = await Promise.all(['#touch-cast', '[data-hold="d"]', '[data-hold="w"]', '#map-open']
      .map(selector => page.locator(selector).boundingBox()));
    await hud.tap();
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(effects).toHaveValue('0');
    await expect(mute).toBeChecked();
    const state = () => page.evaluate(() => [paused, gameTime, player.x, player.y, castHeld, keys.size, player.jumpBuffer]);
    const frozen = await state();
    for (const target of targets) await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
    expect(await state()).toEqual(frozen);
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await done.tap();
    await page.waitForFunction(() => !paused);
    await page.reload();
    await page.locator('#home-audio').tap();
    await expect(effects).toHaveValue('65');
    await expect(mute).not.toBeChecked();
    expect(errors).toEqual([]);
  } finally {
    await page.close();
  }
});

test('标准构建设置驱动两路增益，BGM 保持连续，16 个单发音效可播放', async ({ page }) => {
  const errors = await traceAudio(page);
  const server = await serveBuild(publicSite);
  try {
    await page.goto(server.url);
    await page.locator('#home-audio').click();
    const { music, effects, mute, dialog } = audioSettings(page);
    await page.waitForFunction(() => {
      const source = audioTrace.musicSources[0];
      return source && source.node.context.currentTime > source.when + .05;
    });
    await expect(page.locator('#audio-music-note')).toBeHidden();
    const gains = () => page.evaluate(() => audioTrace.gains.map(node => Math.round(node.gain.value * 100)));
    expect(await gains()).toEqual([60, 65]);
    await music.press('Home');
    expect(await gains()).toEqual([0, 65]);
    await music.press('End');
    await effects.press('Home');
    expect(await gains()).toEqual([100, 0]);
    await effects.press('End');
    expect(await gains()).toEqual([100, 100]);
    await effects.press('Home');
    await effects.press('ArrowRight');
    await mute.check();
    expect(await gains()).toEqual([0, 0]);
    const mutedAt = await page.evaluate(() => audioTrace.contexts[0].currentTime);
    await page.waitForFunction(at => audioTrace.contexts[0].currentTime > at + .05 &&
      !audioTrace.musicSources[0].ended, mutedAt);
    await mute.uncheck();
    expect(await gains()).toEqual([100, 1]);
    await dialog.getByRole('button', { name: 'Reset' }).click();
    expect(await gains()).toEqual([60, 65]);
    expect(await page.evaluate(() => [audioTrace.bgm.length, audioTrace.contexts.length, audioTrace.musicSources.length,
      audioTrace.musicSources[0].ended, audioTrace.musicSources[0].looping])).toEqual([0, 1, 1, false, true]);
    const activeSfx = manifest.sfx.filter(sound => sound.integrationStatus === 'integrated');
    expect(activeSfx).toHaveLength(16);
    for (const sound of activeSfx) {
      const index = await page.evaluate(async id => {
        const next = audioTrace.bufferSources.length;
        const played = await ElementalJourneyWeb.audio.playSfx(id);
        return played && audioTrace.bufferSources.length === next + 1 ? next : -1;
      }, sound.id);
      expect(index, sound.id).toBeGreaterThanOrEqual(0);
      await page.waitForFunction(i => audioTrace.bufferSources[i]?.ended, index);
      expect(await page.evaluate(i => audioTrace.bufferSources[i].looping, index), sound.id).toBe(false);
    }
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});

test('清单缺少 BGM 时保留历史音乐偏好并可独立调节及播放 SFX', async ({ page }) => {
  const server = await serveBuild(publicSite);
  try {
    const html = await readFile(join(publicSite, 'index.html'), 'utf8');
    const withoutBgm = html.replace(/(<script id="game-data" type="application\/json">)([\s\S]*?)(<\/script>)/,
      (_, open, json, close) => {
        const data = JSON.parse(json);
        data.audio.manifest.bgm = [];
        return open + JSON.stringify(data).replaceAll('<', '\\u003c') + close;
      });
    await page.route(server.url, route => route.fulfill({ contentType: 'text/html', body: withoutBgm }));
    const errors = await traceAudio(page);
    const mp3Requests = [];
    page.on('request', request => { if (new URL(request.url()).pathname.endsWith('.mp3')) mp3Requests.push(request.url()); });
    await page.goto(server.url);
    await page.evaluate(() => localStorage.setItem('elemental-journey.audio.v1', JSON.stringify({ bgmVolume: .35, sfxVolume: .41, muted: false })));
    await page.reload();
    const { music, effects, done } = audioSettings(page);
    await page.locator('#home-audio').click();
    await expect(page.getByText('Background music is unavailable in this build.', { exact: false })).toBeVisible();
    await expect(music).toHaveValue('35');
    await expect(effects).toHaveValue('41');
    await effects.press('End');
    await expect(music).toHaveValue('35');
    await music.press('ArrowRight');
    await done.click();
    await page.waitForFunction(() => audioTrace.bufferSources.some(source => Math.abs(source.duration - .09) < .001) ||
      audioTrace.playedFiles.includes('sfx_ui_click.wav'));
    await page.reload();
    await page.locator('#home-audio').click();
    await expect(music).toHaveValue('36');
    await expect(effects).toHaveValue('100');
    expect(await page.evaluate(() => audioTrace.bgm.length + audioTrace.musicSources.length)).toBe(0);
    expect(mp3Requests).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});

test('标准构建的 MP3 缺失时仍能操作游戏和调节音效', async ({ page }) => {
  const server = await serveBuild(publicSite);
  const errors = await traceAudio(page);
  try {
    await page.route(url => url.pathname.endsWith('/bgm_shared_theme.mp3'), route => route.fulfill({ status: 404 }));
    await page.goto(server.url);
    await page.locator('#start').click();
    await skipCinematic(page);
    await page.waitForFunction(() => Boolean(audioTrace.bgm[0]?.error));
    const start = await page.evaluate(() => player.x);
    await page.keyboard.down('d');
    await page.waitForFunction(x => player.x > x + 12, start);
    await page.keyboard.up('d');
    expect(await page.evaluate(() => [audioTrace.bgm.length, audioTrace.musicSources.length])).toEqual([1, 0]);

    await page.locator('#audio-open').click();
    const { effects, done } = audioSettings(page);
    await effects.press('End');
    await expect(effects).toHaveValue('100');
    await done.click();
    await page.waitForFunction(() => audioTrace.bufferSources.some(source => Math.abs(source.duration - .09) < .001) ||
      audioTrace.playedFiles.includes('sfx_ui_click.wav'));
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});

test('BGM 拒播和跳跃文件缺失时游戏仍可操作，失败音频请求不会按帧重试', async ({ page }) => {
  const errors = await traceAudio(page, { rejectBgm: true, missingJump: true });
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await skipCinematic(page);
  await expect(page.locator('#game')).toBeVisible();
  const before = await page.evaluate(() => player.x);
  await page.keyboard.down('d');
  await page.waitForFunction(x => player.x > x + 20, before);
  await page.keyboard.up('d');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => player.y < FLOOR - 20 && !player.grounded);
  await page.waitForFunction(() => player.grounded && player.y === FLOOR);
  expect(await page.evaluate(() => [audioTrace.bgm.length, audioTrace.bgm[0].paused])).toEqual([1, true]);
  expect(await requestedSfx(page)).toEqual(['sfx_ui_click.wav', 'sfx_jump.wav']);
  expect(await page.evaluate(() => audioTrace.playedFiles)).not.toContain('sfx_jump.wav');
  expect(errors).toEqual([]);
});

test('file:// 播放正式单发音效及独立循环测试素材，并及时释放资源', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.evaluate(() => {
    const fixture = createElementalJourneyAudio({
      base: 'assets/audio/',
      manifest: { bgm: [], sfx: [{ id: 'test-loop', file: 'sfx/sfx_ui_click.wav', playback: 'loop' }] },
    });
    window.loopFixture = fixture;
    document.querySelector('#start').addEventListener('click', event => fixture.unlock(event), { once: true });
  });
  await page.locator('#start').click();
  await skipCinematic(page);
  const firstManual = await page.evaluate(() => audioTrace.media.length);
  expect(await page.evaluate(async () => {
    const audio = ElementalJourneyWeb.audio;
    return [await audio.playSfx('SFX_01'), await loopFixture.startLoop('test-loop'), await loopFixture.startLoop('test-loop')];
  })).toEqual([true, true, false]);
  await page.waitForFunction(index => {
    const [oneShot, loop] = audioTrace.media.slice(index);
    return !oneShot.getAttribute('src') && loop.currentTime > .03;
  }, firstManual);
  expect(await page.evaluate(index => [audioTrace.media.length - index, audioTrace.media[index + 1].loop,
    audioTrace.contexts.length], firstManual)).toEqual([2, true, 0]);
  await page.evaluate(() => loopFixture.stopAllLoops());
  await page.waitForFunction(index => {
    const loop = audioTrace.media[index + 1];
    return loop.paused && !loop.getAttribute('src');
  }, firstManual);
  expect(errors).toEqual([]);
});

test('file:// 界面操作各请求一次音效，首击实际播放，自动开关与禁用按钮静默', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  const gameSounds = await recordGameSounds(page);
  let accepted = 0;
  async function checkClick(action) {
    await action();
    expect(await gameSounds()).toEqual(Array(++accepted).fill('SFX_01'));
  }
  const click = selector => () => page.locator(selector).click();
  const key = value => () => page.keyboard.press(value);

  expect(await requestedSfx(page)).toEqual([]);
  await checkClick(click('#home-guide'));
  await page.waitForFunction(() => audioTrace.playedFiles.includes('sfx_ui_click.wav'));
  await checkClick(key('Escape'));
  await checkClick(click('#start'));
  await skipCinematic(page);
  await checkClick(key('m'));
  await checkClick(click('#map [data-world="ice"]'));
  await checkClick(click('#map-back'));
  await checkClick(click('#map [data-world="jungle"]'));
  await checkClick(click('#map [data-level="j03"]'));
  await expect(page.locator('#map')).toBeHidden();
  await expect(page.locator('#view')).toHaveAttribute('data-room', 'j03');
  await checkClick(key('h'));
  await checkClick(click('#hint button[type="submit"]'));
  await checkClick(click('#guide-open'));
  await checkClick(click('#guide button[type="submit"]'));
  await checkClick(click('#retry'));
  await checkClick(key('r'));

  await page.evaluate(() => openDialog(hintDialog));
  await expect(page.locator('#hint')).toBeVisible();
  await page.evaluate(() => hintDialog.close());
  await expect(page.locator('#hint')).toBeHidden();
  await page.evaluate(() => { document.querySelector('#retry').disabled = true; });
  const retry = await page.locator('#retry').boundingBox();
  await page.mouse.click(retry.x + retry.width / 2, retry.y + retry.height / 2);
  expect(await gameSounds()).toEqual(Array(accepted).fill('SFX_01'));
  expect(errors).toEqual([]);
});

test('键盘与触屏共用元素切换音效，重复选择和加载关卡时静默', async ({ browser }) => {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    const errors = await traceAudio(page);
    await page.goto(offlinePage);
    await page.locator('#start').tap();
    await skipCinematic(page, 'tap');
    const elementSounds = async () => (await requestedSfx(page)).filter(file => file === 'sfx_element_select.wav');
    expect(await elementSounds()).toHaveLength(0);
    await page.keyboard.press('2');
    await expect(page.locator('#elements [data-element="water"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await elementSounds()).toHaveLength(1);
    await page.keyboard.press('2');
    expect(await elementSounds()).toHaveLength(1);
    await page.locator('#elements [data-element="fire"]').tap();
    await expect(page.locator('#elements [data-element="fire"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await elementSounds()).toHaveLength(2);
    await page.locator('#elements [data-element="fire"]').tap();
    await page.locator('#map-open').tap();
    await page.locator('#map [data-world="ice"]').tap();
    await page.locator('#map [data-level="i10"]').tap();
    await expect(page.locator('#view')).toHaveAttribute('data-room', 'i10');
    expect(await elementSounds()).toHaveLength(2);
    await page.waitForFunction(() => audioTrace.playedFiles.includes('sfx_element_select.wav'));
    expect(errors).toEqual([]);
  } finally {
    await page.close();
  }
});

test('file:// 的 E 键和鼠标施法保持静默，暂停、失去捕获、重试和失焦仍结束施法', async ({ page }) => {
  await page.clock.install({ time: 0 });
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  const gameSounds = await recordGameSounds(page);
  await page.locator('#start').click();
  await skipCinematic(page);
  await page.clock.pauseAt(60_000);

  // Advance the real simulation for 250 ms, then keep the channel active while sending the interrupt.
  async function expectSustainedCast(element, target = {}) {
    await page.clock.runFor(250);
    const cast = await page.evaluate(() => channel && ({
      element: channel.el, held: castHeld, elapsed: gameTime - channel.startedAt,
      kind: channel.target.kind, id: channel.target.id,
    }));
    expect(cast).toMatchObject({ element, held: true, ...target });
    expect(cast.elapsed).toBeGreaterThanOrEqual(.2);
  }

  const expectCastEnded = () => expect.poll(() => page.evaluate(() => !channel && !castHeld)).toBe(true);
  const canvas = page.locator('#game');
  await page.evaluate(() => { player.x = stage().start + 193; });
  await page.keyboard.press('e');
  await expectCastEnded();
  expect(await gameSounds()).toEqual(['SFX_01']);
  await page.keyboard.down('e');
  await page.keyboard.down('e');
  await expectSustainedCast('fire', { id: 'thicket' });
  expect(await gameSounds()).toEqual(['SFX_01']);
  await page.keyboard.press('m');
  await expect(page.locator('#map')).toBeVisible();
  await expectCastEnded();
  await page.keyboard.up('e');
  await page.keyboard.press('e');
  expect(await gameSounds()).toEqual(['SFX_01', 'SFX_01']);
  await page.keyboard.press('Escape');
  await expect(page.locator('#map')).toBeHidden();
  await expect(canvas).toBeFocused();
  await expect.poll(() => page.evaluate(() => paused)).toBe(false);

  await page.keyboard.press('2');
  await canvas.evaluate(element => {
    element.addEventListener('gotpointercapture', event => {
      if (event.isTrusted) audioTrace.capturedPointer = event.pointerId;
    }, { once: true });
  });
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width * .37, box.y + box.height * .67);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .38, box.y + box.height * .67);
  await expect.poll(() => canvas.evaluate(element => audioTrace.capturedPointer !== undefined &&
    element.hasPointerCapture(audioTrace.capturedPointer))).toBe(true);
  await expectSustainedCast('water', { kind: 'air' });
  expect(await gameSounds()).toEqual(['SFX_01', 'SFX_01', 'SFX_01', 'SFX_02']);
  await canvas.evaluate(element => {
    const pointer = audioTrace.capturedPointer;
    let activeAtLoss;
    element.addEventListener('lostpointercapture', event => {
      activeAtLoss = event.isTrusted && event.pointerId === pointer && channel?.el === 'water' && castHeld;
    }, { capture: true, once: true });
    element.addEventListener('lostpointercapture', () => {
      audioTrace.captureLoss = { activeAtLoss, stopped: channel === null && !castHeld };
    }, { once: true });
    element.releasePointerCapture(pointer);
  });
  await page.mouse.move(box.x + box.width * .39, box.y + box.height * .67);
  await expect.poll(() => page.evaluate(() => audioTrace.captureLoss)).toEqual({ activeAtLoss: true, stopped: true });
  await expectCastEnded();
  await page.mouse.up();

  await page.keyboard.down('e');
  await expectSustainedCast('water');
  await page.keyboard.press('r');
  await expectCastEnded();
  expect(await page.evaluate(() => player.x - stage().start)).toBe(83);
  await page.keyboard.up('e');
  await page.keyboard.down('e');
  await expectSustainedCast('water');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expectCastEnded();
  await page.keyboard.up('e');
  expect(await gameSounds()).toEqual(['SFX_01', 'SFX_01', 'SFX_01', 'SFX_02', 'SFX_01']);
  expect(await page.evaluate(() => audioTrace.gameLoopRequests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('触屏 Cast 与直接触按画布仍可持续施法，取消与松手全程静默', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const errors = await traceAudio(page);
    await page.goto(offlinePage);
    const gameSounds = await recordGameSounds(page);
    await page.locator('#start').tap();
    await skipCinematic(page, 'tap');
    const input = await page.context().newCDPSession(page);
    let touching = false;
    const hold = async (x, y) => {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      touching = true;
    };
    const release = async type => {
      if (!touching) return;
      await input.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
      touching = false;
    };
    try {
      await page.locator('[data-element="earth"]').tap();
      const cast = await page.locator('#touch-cast').boundingBox();
      await hold(cast.x + cast.width / 2, cast.y + cast.height / 2);
      await waitForSustainedCast(page, 'earth');
      expect(await gameSounds()).toEqual(['SFX_01', 'SFX_02']);
      await release('touchCancel');
      await waitForCastEnd(page);

      await page.locator('[data-element="grass"]').tap();
      const canvas = await page.locator('#game').boundingBox();
      await hold(canvas.x + canvas.width * .37, canvas.y + canvas.height * .67);
      await waitForSustainedCast(page, 'grass');
      await release('touchEnd');
      await waitForCastEnd(page);
      expect(await gameSounds()).toEqual(['SFX_01', 'SFX_02', 'SFX_02']);
      expect(await page.evaluate(() => audioTrace.gameLoopRequests)).toEqual([]);
      expect(errors).toEqual([]);
    } finally {
      await release('touchEnd');
      await input.detach();
    }
  } finally {
    await page.close();
  }
});

test('file:// 融冰进度保持静默，雪堆完全融开后实际播放融冰声', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await skipCinematic(page);
  await page.locator('#map-open').click();
  await page.locator('#map [data-world="ice"]').click();
  await page.locator('#map [data-level="i01"]').click();
  await page.evaluate(() => { player.x = stage().start + 210; });
  const gameSounds = await recordGameSounds(page);
  await page.keyboard.down('e');
  await waitForSustainedCast(page, 'fire');
  expect(await page.evaluate(() => channel.target.id)).toBe('mound');
  expect(await gameSounds()).toEqual([]);
  await page.waitForFunction(() => stage().state.melted);
  await page.keyboard.up('e');
  await page.waitForFunction(() => audioTrace.playedFiles.includes('sfx_ice_melt.wav'));
  expect(await gameSounds()).toEqual(['SFX_17']);
  expect(await page.evaluate(() => audioTrace.gameLoopRequests)).toEqual([]);
  expect(errors).toEqual([]);
});

test('最终宝物只播放胜利音，结算暂停期间自然播完', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await skipCinematic(page);
  await page.locator('#map-open').click();
  await page.locator('#map [data-world="volcano"]').click();
  await page.locator('#map [data-level="v09"]').click();
  await page.evaluate(() => {
    const s = stage();
    const gem = s.features.find(feature => feature.kind === 'gem');
    Object.assign(player, { x: s.start + gem.x, y: gem.y + 22, grounded: false });
  });
  await expect(page.locator('#ej-cinema')).toBeVisible();
  await expect(page.locator('#win')).toBeHidden();
  await skipCinematic(page);
  await expect(page.locator('#win')).toBeVisible();
  await page.waitForFunction(() => paused && audioTrace.endedFiles.includes('sfx_victory.wav'));
  expect((await requestedSfx(page)).filter(file => file !== 'sfx_ui_click.wav')).toEqual(['sfx_victory.wav']);
  expect(errors).toEqual([]);
});

test('localhost 可解码 16 个活动 WAV，蒸汽生成时单播，续时、恢复与搭乘静默', async ({ page }) => {
  const errors = await traceAudio(page);
  const retiredSfx = manifest.sfx.filter(asset => asset.integrationStatus === 'retired');
  const retiredFiles = new Set(retiredSfx.map(asset => asset.file.split('/').at(-1)));
  const retiredRequests = [];
  page.on('request', request => {
    const filename = new URL(request.url()).pathname.split('/').at(-1);
    if (retiredFiles.has(filename)) retiredRequests.push(request.url());
  });
  const server = await serveBuild(site);
  try {
    await page.goto(server.url);
    await page.locator('#start').click();
    await skipCinematic(page);
    await page.waitForFunction(() => audioTrace.contexts[0]?.state === 'running' &&
      audioTrace.musicSources.length === 1 && (audioTrace.playedFiles.includes('sfx_ui_click.wav') ||
        audioTrace.bufferSources.some(source => Math.abs(source.duration - .09) < .001)));
    expect(retiredSfx).toHaveLength(8);
    expect(await page.evaluate(async ids => {
      const audio = ElementalJourneyWeb.audio;
      return Promise.all(ids.map(async id => [
        await audio.load(id), await audio.playSfx(id), await audio.startLoop(id),
      ]));
    }, retiredSfx.map(asset => asset.id))).toEqual(retiredSfx.map(() => [null, false, false]));

    const activeSfx = manifest.sfx.filter(asset => asset.integrationStatus !== 'retired');
    const decoded = await page.evaluate(async ids => Promise.all(ids.map(async id => {
      const buffer = await ElementalJourneyWeb.audio.load(id);
      if (id === 'SFX_11') audioTrace.steamStartBuffer = buffer;
      return [id, buffer?.duration, buffer?.numberOfChannels];
    })), activeSfx.map(asset => asset.id));
    expect(decoded).toHaveLength(16);
    decoded.forEach(([id, duration, channels], index) => {
      expect(channels, id).toBe(1);
      expect(duration, id).toBeCloseTo(activeSfx[index].technical.durationSeconds, 3);
    });

    await page.locator('#map-open').click();
    await page.locator('#map [data-world="volcano"]').click();
    await page.locator('#map [data-level="v02"]').click();
    await page.keyboard.press('2');
    await page.evaluate(() => { player.x = stage().start + 300; });
    const gameSounds = await recordGameSounds(page);
    await page.keyboard.down('e');
    await waitForSustainedCast(page, 'water');
    expect(await gameSounds()).toEqual([]);
    await page.waitForFunction(() => stage().state.lifts.has('first-vent'));
    await page.keyboard.up('e');
    await page.waitForFunction(() => audioTrace.bufferSources.some(source =>
      source.buffer === audioTrace.steamStartBuffer && source.ended));
    expect(await gameSounds()).toEqual(['SFX_11']);
    const expires = await page.evaluate(() => stage().state.lifts.get('first-vent').until);
    await page.keyboard.down('e');
    await page.waitForFunction(until => stage().state.lifts.get('first-vent')?.until > until, expires);
    await page.keyboard.up('e');
    expect(await gameSounds()).toEqual(['SFX_11']);
    await page.locator('#map-open').click();
    await expect(page.locator('#map')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !paused && stage().state.lifts.has('first-vent'));
    await page.evaluate(() => { player.x = stage().start + 391; });
    await page.waitForFunction(() => player.y < FLOOR - 25);
    await page.keyboard.press('r');
    expect(await page.evaluate(() => [player.x - stage().start, stage().state.lifts.size])).toEqual([83, 0]);
    expect(await gameSounds()).toEqual(['SFX_11', 'SFX_01', 'SFX_01', 'SFX_01']);
    const steam = await page.evaluate(() => ({
      contextRate: audioTrace.contexts[0].sampleRate,
      sources: audioTrace.bufferSources.filter(source => source.buffer === audioTrace.steamStartBuffer)
        .map(({ buffer, duration, looping, ended }) => ({
          duration, looping, ended, sampleRate: buffer.sampleRate, frames: buffer.length,
        })),
    }));
    expect(steam.sources, 'SFX_11 playback count').toHaveLength(1);
    const [source] = steam.sources;
    expect(source).toMatchObject({ looping: false, ended: true, sampleRate: steam.contextRate });
    const expectedDuration = manifest.sfx.find(asset => asset.id === 'SFX_11').technical.durationSeconds;
    const delta = Math.abs(source.duration - expectedDuration);
    // Chromium resampling can change the decoded length by one output frame.
    expect(delta, `SFX_11 decoded ${source.frames} frames at ${source.sampleRate} Hz`)
      .toBeLessThanOrEqual(1 / source.sampleRate + Number.EPSILON);
    expect(await page.evaluate(() => [audioTrace.contexts.length, audioTrace.musicSources.length, audioTrace.bgm.length,
      audioTrace.musicSources[0].looping, audioTrace.musicSources[0].ended])).toEqual([1, 1, 0, true, false]);

    await page.locator('#map-open').click();
    await page.locator('#map [data-world="ice"]').click();
    await page.locator('#map [data-level="i10"]').click();
    await page.evaluate(() => { audioTrace.gameRequests.length = 0; });
    await page.keyboard.down('d');
    await page.waitForFunction(() => player.x === stage().start + 465 - HALF);
    const wallTime = await page.evaluate(() => gameTime);
    await page.waitForFunction(time => gameTime >= time + .2 && player.x === stage().start + 465 - HALF, wallTime);
    await page.keyboard.up('d');
    expect(await gameSounds()).toEqual([]);
    await page.keyboard.press('r');
    expect(await page.evaluate(() => player.x - stage().start)).toBe(83);
    expect(await gameSounds()).toEqual(['SFX_01']);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => player.y < FLOOR - 20 && !player.grounded);
    expect(await gameSounds()).toEqual(['SFX_01', 'SFX_04']);
    await page.waitForFunction(() => player.grounded && player.y === FLOOR && player.vy === 0 &&
      audioTrace.bufferSources.some(source => Math.abs(source.duration - .18) < .001 && source.ended));
    expect(await gameSounds()).toEqual(['SFX_01', 'SFX_04']);
    expect(await page.evaluate(() => audioTrace.gameLoopRequests)).toEqual([]);
    expect(await page.evaluate(() => audioTrace.bufferSources.filter(source => source.looping))).toEqual([]);
    expect(retiredRequests).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await server.close();
  }
});
