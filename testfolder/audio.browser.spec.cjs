const { execFileSync } = require('node:child_process');
const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, join, resolve, sep } = require('node:path');
const { pathToFileURL } = require('node:url');
const { test, expect } = require('@playwright/test');
const manifest = require('../assets/audio/audio-manifest.json');

const site = resolve(__dirname, '../_site-audio');
const offlinePage = pathToFileURL(join(site, 'index.html')).href;

test.beforeAll(() => {
  execFileSync(process.execPath, [join(__dirname, '../scripts/build-pages.mjs'), '--local-audio']);
});

async function traceAudio(page, { rejectBgm = false, missingJump = false } = {}) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ rejectBgm, missingJump }) => {
    const trace = window.audioTrace = {
      media: [], bgm: [], requestedFiles: [], playedFiles: [], endedFiles: [],
      contexts: [], mediaSources: [], bufferSources: [],
    };
    const mediaPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      const file = this.src.split('/').at(-1);
      trace.media.push(this);
      trace.requestedFiles.push(file);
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
      createMediaElementSource(media) {
        const source = super.createMediaElementSource(media);
        trace.mediaSources.push(media);
        return source;
      }
    };
    const bufferStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const source = { duration: this.buffer.duration, looping: this.loop, ended: false };
      trace.bufferSources.push(source);
      this.addEventListener('ended', () => { source.ended = true; }, { once: true });
      return bufferStart.apply(this, args);
    };
  }, { rejectBgm, missingJump });
  return errors;
}

function requestedSfx(page) {
  return page.evaluate(() => audioTrace.requestedFiles.filter(file => file.endsWith('.wav')));
}

async function recordGameSounds(page) {
  await page.evaluate(() => {
    const audio = ElementalJourneyWeb.audio;
    const playSfx = audio.playSfx;
    audioTrace.gameRequests = [];
    audio.playSfx = id => {
      audioTrace.gameRequests.push(id);
      return playSfx(id);
    };
  });
  return () => page.evaluate(() => audioTrace.gameRequests);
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
  expect(errors).toEqual([]);
});

test('BGM 拒播和跳跃文件缺失时游戏仍可操作，失败音频请求不会按帧重试', async ({ page }) => {
  const errors = await traceAudio(page, { rejectBgm: true, missingJump: true });
  await page.goto(offlinePage);
  await page.locator('#start').click();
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

test('file:// 使用真实媒体播放单发与循环音效，并在结束或停止时释放资源', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  const firstManual = await page.evaluate(() => audioTrace.media.length);
  expect(await page.evaluate(async () => {
    const audio = ElementalJourneyWeb.audio;
    return [await audio.playSfx('SFX_01'), await audio.startLoop('SFX_16', 'cast'), await audio.startLoop('SFX_16', 'cast')];
  })).toEqual([true, true, false]);
  await page.waitForFunction(index => {
    const [oneShot, loop] = audioTrace.media.slice(index);
    return !oneShot.getAttribute('src') && loop.currentTime > .03;
  }, firstManual);
  expect(await page.evaluate(index => [audioTrace.media.length - index, audioTrace.media[index + 1].loop,
    audioTrace.contexts.length], firstManual)).toEqual([2, true, 0]);
  await page.evaluate(() => ElementalJourneyWeb.audio.stopAllLoops());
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

test('最终宝物只播放胜利音，结算暂停期间自然播完', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await page.locator('#map-open').click();
  await page.locator('#map [data-world="volcano"]').click();
  await page.locator('#map [data-level="v09"]').click();
  await page.evaluate(() => {
    const s = stage();
    const gem = s.features.find(feature => feature.kind === 'gem');
    Object.assign(player, { x: s.start + gem.x, y: gem.y + 22, grounded: false });
  });
  await expect(page.locator('#win')).toBeVisible();
  await page.waitForFunction(() => paused && audioTrace.endedFiles.includes('sfx_victory.wav'));
  expect((await requestedSfx(page)).filter(file => file !== 'sfx_ui_click.wav')).toEqual(['sfx_victory.wav']);
  expect(errors).toEqual([]);
});

test('localhost 下 22 个活动 WAV 可解码，移动音效仅在实际起跳时播放', async ({ page }) => {
  const errors = await traceAudio(page);
  const retiredRequests = [];
  page.on('request', request => {
    if (/\/(sfx_footstep|sfx_land)\.wav$/.test(request.url())) retiredRequests.push(request.url());
  });
  const project = '/No-Idea-project/';
  const mimeTypes = {
    '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp',
  };
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const file = resolve(site, pathname.slice(project.length));
    try {
      if (!pathname.startsWith(project) || !file.startsWith(site + sep)) throw new Error('Outside the test site');
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': mimeTypes[extname(file)], 'Content-Length': body.length });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}${project}index.html`);
    await page.locator('#start').click();
    await page.waitForFunction(() => audioTrace.contexts[0]?.state === 'running' &&
      audioTrace.bgm[0]?.currentTime > .02 && (audioTrace.playedFiles.includes('sfx_ui_click.wav') ||
        audioTrace.bufferSources.some(source => Math.abs(source.duration - .09) < .001)));
    const activeSfx = manifest.sfx.filter(asset => asset.integrationStatus !== 'retired');
    const decoded = await page.evaluate(async ids => Promise.all(ids.map(async id => {
      const buffer = await ElementalJourneyWeb.audio.load(id);
      return [id, buffer?.duration, buffer?.numberOfChannels];
    })), activeSfx.map(asset => asset.id));
    expect(decoded).toHaveLength(22);
    decoded.forEach(([id, duration, channels], index) => {
      expect(channels, id).toBe(1);
      expect(duration, id).toBeCloseTo(activeSfx[index].technical.durationSeconds, 3);
    });
    expect(await page.evaluate(async () => {
      const audio = ElementalJourneyWeb.audio;
      return Promise.all(['SFX_03', 'SFX_05'].map(async id => [
        await audio.load(id), await audio.playSfx(id), await audio.startLoop(id),
      ]));
    })).toEqual([[null, false, false], [null, false, false]]);
    const firstManual = await page.evaluate(() => audioTrace.bufferSources.length);
    expect(await page.evaluate(async () => {
      const audio = ElementalJourneyWeb.audio;
      return [await audio.playSfx('SFX_01'), await audio.startLoop('SFX_27', 'steam')];
    })).toEqual([true, true]);
    await page.waitForFunction(index => audioTrace.bufferSources[index]?.ended, firstManual);
    await page.evaluate(() => ElementalJourneyWeb.audio.stopLoop('steam'));
    await page.waitForFunction(index => audioTrace.bufferSources[index + 1]?.ended, firstManual);
    expect(await page.evaluate(index => [audioTrace.contexts.length, audioTrace.mediaSources.length,
      audioTrace.bgm.length, audioTrace.bufferSources.slice(index).map(source => source.looping)], firstManual))
      .toEqual([1, 1, 1, [false, true]]);

    await page.locator('#map-open').click();
    await page.locator('#map [data-world="ice"]').click();
    await page.locator('#map [data-level="i10"]').click();
    const gameSounds = await recordGameSounds(page);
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
    expect(retiredRequests).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await new Promise(resolve => server.close(resolve));
  }
});
