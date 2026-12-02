const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { test } = require('node:test');
const { createAudioManager } = require('../web-game/audio.js');
const manifest = require('../assets/audio/audio-manifest.json');

const pack = { base: 'assets/audio/', manifest };
const gesture = { isTrusted: true };
const retiredIds = ['SFX_03', 'SFX_05', 'SFX_06', 'SFX_07', 'SFX_08', 'SFX_09', 'SFX_16', 'SFX_27'];
const loopId = 'test-loop';
const loopPack = {
  base: pack.base,
  manifest: { bgm: [], sfx: [{ id: loopId, file: 'test-loop.wav', playback: 'loop' }] },
};

function fakeBrowser({ baseURI = 'http://localhost/No-Idea-project/index.html', stored = null } = {}) {
  const media = [], contexts = [], sources = [], buses = [], requests = [];
  const state = { stored, rejectPlay: false, rejectDecode: false, decoded: {} };
  function node() {
    return {
      connect(destination) { this.destination = destination; },
      disconnect() { this.disconnected = true; },
    };
  }
  const runtime = {
    document: { baseURI }, navigator: { userActivation: { isActive: true } },
    localStorage: {
      getItem() { return state.stored; },
      setItem(key, value) { state.stored = value; },
    },
    Audio: class {
      constructor() {
        Object.assign(this, { paused: true, currentTime: 0, volume: 1, plays: 0 });
        media.push(this);
      }
      async play() {
        this.plays++;
        if (state.rejectPlay) throw new Error('Playback rejected');
        this.paused = false;
      }
      pause() { this.paused = true; }
      removeAttribute(name) { delete this[name]; }
      load() {}
    },
    AudioContext: class {
      constructor() {
        Object.assign(this, { state: 'suspended', currentTime: 10, destination: {} });
        contexts.push(this);
      }
      async resume() { this.state = 'running'; }
      createGain() {
        const automation = [];
        const record = (value, time) => automation.push([value, time]);
        const gain = {
          value: 1, automation, setValueAtTime: record, linearRampToValueAtTime: record, cancelAndHoldAtTime() {},
        };
        const bus = { ...node(), gain };
        buses.push(bus);
        return bus;
      }
      createMediaElementSource() { return node(); }
      async decodeAudioData() {
        if (state.rejectDecode) throw new Error('Decode failed');
        return state.decoded;
      }
      createBufferSource() {
        const source = {
          ...node(),
          start(...args) { this.started = true; this.startArgs = args; },
          stop(time) { this.stopped = true; this.stopAt = time; },
        };
        sources.push(source);
        return source;
      }
    },
    async fetch(url) {
      requests.push(url.href);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
    },
  };
  return { runtime, state, media, contexts, sources, buses, requests };
}

test('音频解锁需要可信用户交互，BGM 启停沿用同一个媒体实例和播放位置', async () => {
  const { runtime, media, contexts, requests } = fakeBrowser({ baseURI: 'file:///game/index.html' });
  const audio = createAudioManager(pack, runtime);
  assert.equal(audio.unlock({ isTrusted: false }), false);
  runtime.navigator.userActivation.isActive = false;
  assert.equal(audio.unlock(gesture), false);
  assert.equal(await audio.startBgm(), false);
  assert.equal(await audio.playSfx('SFX_01'), false);
  assert.equal(media.length + contexts.length, 0);
  runtime.navigator.userActivation.isActive = true;
  assert.equal(audio.unlock(gesture), true);
  assert.deepEqual(await Promise.all([audio.startBgm(), audio.startBgm()]), [true, true]);
  const [bgm] = media;
  assert.equal(bgm.src, 'file:///game/assets/audio/bgm/bgm_shared_theme.mp3');
  assert.equal(bgm.loop, true);
  assert.equal(bgm.plays, 1);
  bgm.currentTime = 19;
  audio.stopBgm();
  assert.equal(bgm.paused, true);
  audio.unlock(gesture);
  assert.equal(await audio.startBgm(), true);
  assert.equal(bgm.currentTime, 19);
  assert.equal(media.length, 1);
  assert.equal(contexts.length + requests.length, 0);
});

test('BGM 拒播可恢复，清单缺少 BGM 时保持静默', async () => {
  const { runtime, state, media, requests } = fakeBrowser();
  const audio = createAudioManager(pack, runtime);
  audio.unlock(gesture);
  state.rejectDecode = state.rejectPlay = true;
  assert.equal(await audio.startBgm(), false);
  state.rejectPlay = false;
  assert.equal(await audio.startBgm(), true);
  const audioWithoutBgm = createAudioManager({ ...pack, manifest: { ...manifest, bgm: [] } }, runtime);
  audioWithoutBgm.unlock(gesture);
  assert.equal(await audioWithoutBgm.startBgm(), false);
  assert.equal(media.length, 1);
  assert.equal(requests.length, 1);
});

test('Web Audio 共用解码和播放请求，显式暂停后从循环内的原位置恢复', async () => {
  const { runtime, state, sources, media, contexts, buses, requests } = fakeBrowser();
  const { startSeconds, endSeconds } = manifest.bgm[0].loopRegion;
  state.decoded = { duration: 222.12 };
  const audio = createAudioManager(pack, runtime);
  assert.equal(await audio.startBgm(), false);
  audio.unlock(gesture);
  const pending = audio.startBgm();
  assert.equal(audio.startBgm(), pending);
  assert.equal(await pending, true);
  const [source] = sources;
  assert.deepEqual([source.loop, source.loopStart, source.loopEnd], [true, startSeconds, endSeconds]);
  assert.deepEqual(source.startArgs, [10, startSeconds]);
  assert.equal(source.destination, buses[0]);
  audio.setMuted(true);
  audio.setBgmVolume(.8);
  assert.equal(await audio.startBgm(endSeconds - .1), true);
  assert.equal(sources.length, 1);
  contexts[0].currentTime += endSeconds - startSeconds + .5;
  audio.stopBgm();
  assert.equal(source.stopped && source.disconnected, true);
  assert.equal(await audio.startBgm(), true);
  assert(Math.abs(sources[1].startArgs[1] - (startSeconds + .5)) < 1e-8);
  assert.equal(contexts.length, 1);
  assert.equal(requests.length, 1);
  assert.equal(media.length, 0);
});

test('解码期间停止会取消旧 BGM 启动，新的试听请求复用解码', async () => {
  const { runtime, state, sources, media, requests } = fakeBrowser();
  let finishDecode;
  state.decoded = new Promise(resolve => { finishDecode = resolve; });
  const audio = createAudioManager(pack, runtime);
  audio.unlock(gesture);
  const original = audio.startBgm();
  audio.stopBgm();
  const offset = manifest.bgm[0].loopRegion.endSeconds - .3;
  const preview = audio.startBgm(offset);
  finishDecode({ duration: 222.12 });
  assert.deepEqual(await Promise.all([original, preview]), [false, true]);
  assert.deepEqual(sources.map(source => source.startArgs[1]), [offset]);
  assert.equal(requests.length, 1);
  assert.equal(media.length, 0);
});

test('音量与静音偏好分组生效且可恢复，损坏偏好使用默认值', async () => {
  const { runtime, media, buses } = fakeBrowser({ stored: '{"bgmVolume":1.7,"sfxVolume":0.4,"muted":"false"}' });
  const audio = createAudioManager(pack, runtime);
  assert.deepEqual(audio.getPreferences(), { bgmVolume: .6, sfxVolume: .4, muted: false });
  audio.unlock(gesture);
  await audio.startBgm();
  media[0].currentTime = 7;
  audio.setBgmVolume(.22);
  audio.setSfxVolume(.5);
  audio.setMuted(true);
  assert.deepEqual(buses.map(bus => bus.gain.value), [0, 0]);
  assert.equal(media[0].paused, false);
  audio.setMuted(false);
  audio.setSfxVolume(NaN);
  assert.deepEqual(buses.map(bus => bus.gain.value), [.22, .5]);
  assert.deepEqual(createAudioManager(pack, runtime).getPreferences(), { bgmVolume: .22, sfxVolume: .5, muted: false });
  assert.equal(media[0].currentTime, 7);
});

test('保留原来保存的 35% 音量，Reset 同时恢复分组增益和持久化偏好', async () => {
  const original = { bgmVolume: .35, sfxVolume: .8, muted: true };
  const { runtime, state, buses, media } = fakeBrowser({ stored: JSON.stringify(original) });
  const audio = createAudioManager(pack, runtime);
  assert.deepEqual(audio.getPreferences(), original);
  audio.unlock(gesture);
  await audio.startBgm();
  media[0].currentTime = 19;
  audio.setMuted(false);
  assert.deepEqual(buses.map(bus => bus.gain.value), [.35, .8]);
  audio.setBgmVolume(0);
  assert.deepEqual(buses.map(bus => bus.gain.value), [0, .8]);
  audio.setBgmVolume(1);
  audio.setSfxVolume(0);
  assert.deepEqual(buses.map(bus => bus.gain.value), [1, 0]);
  audio.setMuted(true);
  audio.resetPreferences();
  const restored = { bgmVolume: .6, sfxVolume: .65, muted: false };
  assert.deepEqual(audio.getPreferences(), restored);
  assert.deepEqual(JSON.parse(state.stored), restored);
  assert.deepEqual(buses.map(bus => bus.gain.value), [.6, .65]);
  assert.deepEqual(media.map(({ currentTime, plays, paused }) => [currentTime, plays, paused]), [[19, 1, false]]);
});

test('存储访问受限与音频 API 缺失时保持可用', async () => {
  const { runtime } = fakeBrowser();
  Object.defineProperty(runtime, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  delete runtime.Audio;
  delete runtime.AudioContext;
  const audio = createAudioManager(pack, runtime);
  assert.deepEqual(audio.getPreferences(), { bgmVolume: .6, sfxVolume: .65, muted: false });
  audio.setMuted(true);
  assert.equal(audio.getPreferences().muted, true);
  audio.setBgmVolume(1);
  assert.equal(audio.getPreferences().bgmVolume, 1);
  audio.resetPreferences();
  assert.deepEqual(audio.getPreferences(), { bgmVolume: .6, sfxVolume: .65, muted: false });
  audio.unlock(gesture);
  assert.equal(await audio.startBgm(), false);
  assert.equal(await audio.playSfx('SFX_01'), false);
  assert.equal(await audio.playSfx('SFX_missing'), false);
});

test('单发音效共用解码缓存，到达并发上限后在播放结束时回收声部', async () => {
  const { runtime, sources, requests } = fakeBrowser();
  const audio = createAudioManager(pack, runtime);
  audio.unlock(gesture);
  const results = await Promise.all(Array.from({ length: 9 }, () => audio.playSfx('SFX_01')));
  assert.deepEqual(results, [true, true, true, true, true, true, true, true, false]);
  assert.deepEqual(requests, ['http://localhost/No-Idea-project/assets/audio/sfx/sfx_ui_click.wav']);
  assert(sources.every(source => source.started && !source.loop));
  sources[0].onended();
  assert.equal(sources[0].disconnected, true);
  assert.equal(await audio.playSfx('SFX_01'), true);
  assert.equal(await audio.startLoop('SFX_01'), false);
});

test('源清单中的八个归档音效无法注册、预加载或播放', async () => {
  const { runtime, media, sources, requests } = fakeBrowser();
  const audio = createAudioManager(pack, runtime);
  assert.equal(audio.unlock(gesture), true);
  for (const id of retiredIds) {
    assert.equal(await audio.load(id), null, id);
    assert.equal(await audio.playSfx(id), false, id);
    assert.equal(await audio.startLoop(id), false, id);
  }
  assert.deepEqual([media.length, sources.length, requests.length], [0, 0, 0]);
});

test('循环按身份去重，限制并发并在约 50 ms 淡出后清理', async () => {
  const { runtime, sources, buses } = fakeBrowser();
  const audio = createAudioManager(loopPack, runtime);
  audio.unlock(gesture);
  assert.equal(await audio.playSfx(loopId), false);
  assert.equal(await audio.startLoop(loopId, 'invalid-gain', 1.1), false);
  assert.deepEqual(await Promise.all([
    audio.startLoop(loopId, 'first', .4), audio.startLoop(loopId, 'first', .4),
    audio.startLoop(loopId, 'second'), audio.startLoop(loopId, 'third'),
  ]), [true, false, true, false]);
  assert(sources.every(source => source.loop));
  assert.deepEqual(buses[2].gain.automation, [[0, 10], [.4, 10.05]]);
  assert.deepEqual(buses[3].gain.automation, [[0, 10], [1, 10.05]]);
  assert.equal(buses[1].gain.value, .65);
  audio.stopLoop('first');
  assert.equal(sources[0].stopAt, 10.05);
  assert.deepEqual(buses[2].gain.automation.at(-1), [0, 10.05]);
  sources[0].onended();
  assert(sources[0].disconnected && buses[2].disconnected);
  audio.stopAllLoops();
  assert.equal(sources[1].stopAt, 10.05);
  sources[1].onended();
  assert.equal(await audio.startLoop(loopId, 'second'), true);
});

test('解码期间停止循环会取消旧声部，新一轮启动保持独立', async () => {
  const { runtime, sources } = fakeBrowser();
  let resolveFetch;
  runtime.fetch = () => new Promise(resolve => { resolveFetch = resolve; });
  const audio = createAudioManager(loopPack, runtime);
  audio.unlock(gesture);
  const cancelled = audio.startLoop(loopId, 'fixture', .4);
  audio.stopLoop('fixture');
  const restarted = audio.startLoop(loopId, 'fixture', .4);
  resolveFetch({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
  assert.deepEqual(await Promise.all([cancelled, restarted]), [false, true]);
  assert.equal(sources.length, 1);
});

test('离线循环叠乘相对增益，取消加载中的媒体会释放声部', async () => {
  const { runtime, media } = fakeBrowser({ baseURI: 'file:///offline/index.html' });
  const audio = createAudioManager(loopPack, runtime);
  audio.unlock(gesture);
  assert.equal(await audio.startLoop(loopId, 'fixture', .4), true);
  assert.equal(media[0].volume, 0);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(media[0].volume, .65 * .4);
  audio.stopLoop('fixture');
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(media[0].src, undefined);

  let resolvePlay;
  runtime.Audio.prototype.play = () => new Promise(resolve => { resolvePlay = resolve; });
  const cancelled = audio.startLoop(loopId, 'fixture', .4);
  audio.stopLoop('fixture');
  assert.equal(media[1].src, undefined);
  resolvePlay();
  assert.equal(await cancelled, false);
  assert.equal(media[1].paused, true);
});

test('本地文件使用媒体音量与静音，解码和媒体加载失败可安全清理', async () => {
  const file = fakeBrowser({ baseURI: 'file:///offline/index.html' });
  const audio = createAudioManager(pack, file.runtime);
  audio.unlock(gesture);
  assert.equal(await audio.startBgm(), true);
  assert.equal(await audio.playSfx('SFX_01'), true);
  assert.equal(file.contexts.length + file.requests.length, 0);
  assert.deepEqual(file.media.map(media => media.volume), [.6, .65]);
  audio.setSfxVolume(.3);
  audio.setMuted(true);
  assert.deepEqual(file.media.map(media => [media.volume, media.muted]), [[.6, true], [.3, true]]);
  assert(file.media.every(media => !media.paused));
  file.media[1].onended();
  assert.equal(file.media[1].src, undefined);

  const http = fakeBrowser();
  http.state.rejectDecode = http.state.rejectPlay = true;
  const fallback = createAudioManager(loopPack, http.runtime);
  fallback.unlock(gesture);
  assert.equal(await fallback.startLoop(loopId), false);
  assert.equal(http.media[0].src, undefined);
  http.state.rejectPlay = false;
  assert.equal(await fallback.startLoop(loopId), true);
  fallback.stopAllLoops();
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(http.media[1].src, undefined);
});

test('媒体设备限制音量时检测回退能力，0% 和全局静音仍生效', async () => {
  const { runtime, media, requests } = fakeBrowser({ baseURI: 'file:///game/index.html' });
  runtime.Audio = class extends runtime.Audio {
    get volume() { return 1; }
    set volume(value) {}
  };
  const audio = createAudioManager(pack, runtime);
  assert.deepEqual(audio.getVolumeSupport(), {
    hasBgm: true, bgmVolumeAdjustable: false, sfxUsesWebAudio: false, mediaVolumeAdjustable: false,
  });
  assert.deepEqual(media.map(element => element.src), [undefined]);
  assert.deepEqual(requests, []);
  audio.unlock(gesture);
  assert.equal(await audio.startBgm(), true);
  assert.equal(await audio.playSfx('SFX_01'), true);
  const [, bgm, sfx] = media;
  audio.setBgmVolume(0);
  assert.deepEqual([bgm.muted, sfx.muted], [true, false]);
  audio.setBgmVolume(.4);
  audio.setSfxVolume(0);
  assert.deepEqual([bgm.muted, sfx.muted], [false, true]);
  audio.setMuted(true);
  assert.deepEqual([bgm.muted, sfx.muted, bgm.paused], [true, true, false]);
  audio.setMuted(false);
  assert.deepEqual([bgm.muted, sfx.muted, bgm.plays], [false, true, 1]);
});

test('两种构建均打包 16 个单发音效和 1 个 BGM，并排除归档音效和私有测试输出', t => {
  const repo = join(__dirname, '..');
  const workspace = mkdtempSync(join(tmpdir(), 'elemental-audio-build-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const directory of ['assets', 'web-game', 'analytics']) {
    symlinkSync(join(repo, directory), join(workspace, directory), 'dir');
  }
  mkdirSync(join(workspace, 'scripts'));
  const script = join(workspace, 'scripts/build-pages.mjs');
  copyFileSync(join(repo, 'scripts/build-pages.mjs'), script);
  const build = (...args) => execFileSync(process.execPath, [script, ...args], {
    env: { ...process.env, PLAYTEST_API_URL: '' },
  });
  const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
  const archived = manifest.sfx.filter(sound => sound.integrationStatus === 'retired');
  assert.deepEqual(archived.map(sound => sound.id), retiredIds);
  for (const sound of archived) {
    assert.equal(hash(join(repo, pack.base, sound.file)), sound.technical.sha256, sound.id);
  }
  const sfx = manifest.sfx.filter(sound => sound.integrationStatus !== 'retired');
  assert.deepEqual(sfx.map(sound => sound.id),
    ['SFX_01', 'SFX_02', 'SFX_04', 'SFX_10', 'SFX_11', 'SFX_12', 'SFX_13', 'SFX_14',
      'SFX_17', 'SFX_18', 'SFX_19', 'SFX_20', 'SFX_21', 'SFX_22', 'SFX_23', 'SFX_24']);
  assert.ok(sfx.every(sound => sound.integrationStatus === 'integrated' && sound.playback === 'one-shot'));
  assert.deepEqual(manifest.bgm.map(sound => [sound.id, sound.playback, sound.integrationStatus]),
    [['BGM_01', 'loop', 'integrated']]);
  const [theme] = manifest.bgm;
  assert.deepEqual(theme.publicRelease, { status: 'approved', confirmedBy: 'project-owner' });
  const entries = [...sfx, theme];
  function checkBuild(directory) {
    const output = join(workspace, directory);
    const html = readFileSync(join(output, 'index.html'), 'utf8');
    const data = JSON.parse(html.match(/<script id="game-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(data.audio, { ...pack, manifest: { ...manifest, sfx } });
    const scripts = [...html.matchAll(/<script src="([^"]+)">/g)].map(match => match[1]);
    assert.deepEqual(scripts, ['audio.js', 'cinematics.js', 'game.js', 'engine.js'].map(file => file + '?v=' + data.buildVersion));
    const audioDirectory = join(output, data.audio.base);
    const files = readdirSync(audioDirectory, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name)).sort();
    assert.deepEqual(files, entries.map(entry => join(audioDirectory, entry.file)).sort());
    for (const entry of entries) {
      const sourceHash = hash(join(repo, pack.base, entry.file));
      assert.equal(hash(join(audioDirectory, entry.file)), sourceHash, entry.id);
      assert.equal(sourceHash, entry.technical.sha256, entry.id);
    }
  }
  for (const directory of ['_site-audio', '_site']) {
    for (const sound of archived) {
      const staleFile = join(workspace, directory, pack.base, sound.file);
      mkdirSync(dirname(staleFile), { recursive: true });
      copyFileSync(join(repo, pack.base, sound.file), staleFile);
    }
    const staleTrack = join(workspace, directory, pack.base, theme.file);
    mkdirSync(dirname(staleTrack), { recursive: true });
    writeFileSync(staleTrack, 'stale audio');
  }
  for (const file of ['_site-audio/review/private.png', 'testfolder/test-results/audio-debug.txt']) {
    const privateFile = join(workspace, file);
    mkdirSync(dirname(privateFile), { recursive: true });
    writeFileSync(privateFile, 'private test fixture');
  }
  build('--local-audio');
  build();
  checkBuild('_site');
  checkBuild('_site-audio');
  const publicFiles = readdirSync(join(workspace, '_site'), { recursive: true });
  assert.ok(publicFiles.every(file => !/(^|[\\/])(?:review|testfolder|test-results|_site-audio)([\\/]|$)/.test(file)));
});
