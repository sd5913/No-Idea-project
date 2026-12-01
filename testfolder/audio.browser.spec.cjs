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

async function traceAudio(page, rejectBgm = false) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(rejectBgm => {
    const trace = window.audioTrace = { media: [], contexts: [], mediaSources: [], bufferSources: [] };
    const mediaPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      trace.media.push(this);
      if (rejectBgm && this.src.endsWith('/bgm_shared_theme.mp3')) {
        return Promise.reject(new DOMException('Test playback policy', 'NotAllowedError'));
      }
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
  }, rejectBgm);
  return errors;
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
  await page.waitForFunction(() => audioTrace.media[0]?.currentTime > .04);
  await page.keyboard.press('Escape');
  const startTime = await page.evaluate(() => audioTrace.media[0].currentTime);
  await page.locator('#start').click();
  await page.locator('#map-open').click();
  await page.waitForFunction(time => paused && audioTrace.media[0].currentTime > time + .1, startTime);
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
    return audioTrace.media[0].currentTime;
  });
  await page.waitForFunction(time => audioTrace.media[0].muted && audioTrace.media[0].currentTime > time + .1, beforeMute);
  expect(await page.evaluate(() => {
    ElementalJourneyWeb.audio.setMuted(false);
    const [music] = audioTrace.media;
    music.currentTime = music.duration - .25;
    return [audioTrace.media.length, audioTrace.contexts.length, music.loop, music.muted, music.paused];
  })).toEqual([1, 0, true, false, false]);
  await page.waitForFunction(() => {
    const [music] = audioTrace.media;
    return !music.seeking && music.currentTime > .02 && music.currentTime < 1;
  });
  expect(errors).toEqual([]);
});

test('浏览器拒播 BGM 时正式游戏仍可操作，且拒播请求不会按帧重试', async ({ page }) => {
  const errors = await traceAudio(page, true);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  await expect(page.locator('#game')).toBeVisible();
  const before = await page.evaluate(() => player.x);
  await page.keyboard.down('d');
  await page.waitForFunction(x => player.x > x + 20, before);
  await page.keyboard.up('d');
  expect(await page.evaluate(() => [audioTrace.media.length, audioTrace.media[0].paused])).toEqual([1, true]);
  expect(errors).toEqual([]);
});

test('file:// 使用真实媒体播放单发与循环音效，并在结束或停止时释放资源', async ({ page }) => {
  const errors = await traceAudio(page);
  await page.goto(offlinePage);
  await page.locator('#start').click();
  expect(await page.evaluate(async () => {
    const audio = ElementalJourneyWeb.audio;
    return [await audio.playSfx('SFX_01'), await audio.startLoop('SFX_16', 'cast'), await audio.startLoop('SFX_16', 'cast')];
  })).toEqual([true, true, false]);
  await page.waitForFunction(() => !audioTrace.media[1].getAttribute('src') && audioTrace.media[2].currentTime > .03);
  expect(await page.evaluate(() => [audioTrace.media.length, audioTrace.media[2].loop, audioTrace.contexts.length]))
    .toEqual([3, true, 0]);
  await page.evaluate(() => ElementalJourneyWeb.audio.stopAllLoops());
  await page.waitForFunction(() => audioTrace.media[2].paused && !audioTrace.media[2].getAttribute('src'));
  expect(errors).toEqual([]);
});

test('localhost 项目子目录使用真实 Web Audio，24 个 WAV 均可解码', async ({ page }) => {
  const errors = await traceAudio(page);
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
    await page.waitForFunction(() => audioTrace.contexts[0]?.state === 'running' && audioTrace.media[0]?.currentTime > .02);
    const decoded = await page.evaluate(async ids => Promise.all(ids.map(async id => {
      const buffer = await ElementalJourneyWeb.audio.load(id);
      return [id, buffer?.duration, buffer?.numberOfChannels];
    })), manifest.sfx.map(asset => asset.id));
    decoded.forEach(([id, duration, channels], index) => {
      expect(channels, id).toBe(1);
      expect(duration, id).toBeCloseTo(manifest.sfx[index].technical.durationSeconds, 3);
    });
    expect(await page.evaluate(async () => {
      const audio = ElementalJourneyWeb.audio;
      return [await audio.playSfx('SFX_01'), await audio.startLoop('SFX_27', 'steam')];
    })).toEqual([true, true]);
    await page.waitForFunction(() => audioTrace.bufferSources[0]?.ended);
    await page.evaluate(() => ElementalJourneyWeb.audio.stopLoop('steam'));
    await page.waitForFunction(() => audioTrace.bufferSources[1]?.ended);
    expect(await page.evaluate(() => [audioTrace.contexts.length, audioTrace.mediaSources.length,
      audioTrace.media.length, audioTrace.bufferSources.map(source => source.looping)])).toEqual([1, 1, 1, [false, true]]);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
    await new Promise(resolve => server.close(resolve));
  }
});
