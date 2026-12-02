(() => {
  'use strict';

  const preferenceKey = 'elemental-journey.audio.v1';
  const defaults = { bgmVolume: .60, sfxVolume: .65, muted: false };
  const fadeSeconds = .05;
  const maxVoices = 8;
  const maxLoops = 2;
  const isVolume = value => Number.isFinite(value) && value >= 0 && value <= 1;

  function readPreferences(runtime) {
    try {
      const stored = JSON.parse(runtime.localStorage?.getItem(preferenceKey) ?? 'null');
      return {
        bgmVolume: isVolume(stored?.bgmVolume) ? stored.bgmVolume : defaults.bgmVolume,
        sfxVolume: isVolume(stored?.sfxVolume) ? stored.sfxVolume : defaults.sfxVolume,
        muted: typeof stored?.muted === 'boolean' ? stored.muted : defaults.muted,
      };
    } catch {
      return { ...defaults };
    }
  }

  function mediaLevel(media, volume, muted) {
    if (!media) return;
    media.muted = muted;
    // Some mobile browsers keep media volume under hardware control.
    try { media.volume = volume; } catch {}
  }

  async function requestPlayback(media) {
    try {
      await media.play();
      return true;
    } catch {
      return false;
    }
  }

  function loopPosition(seconds, { loopStart, loopEnd }) {
    if (seconds < loopEnd) return seconds;
    return loopStart + (seconds - loopStart) % (loopEnd - loopStart);
  }

  function createAudioManager(pack, runtime = globalThis) {
    const base = pack?.base && new URL(pack.base, runtime.document.baseURI);
    const audioUrl = asset => new URL(runtime.elementalJourneyResourceUrl?.(asset.file) ?? asset.file, base);
    const theme = pack?.manifest.bgm.find(asset => asset.id === 'BGM_01');
    const sounds = new Map(pack?.manifest.sfx
      .filter(asset => asset.integrationStatus !== 'retired')
      .map(asset => [asset.id, asset]));
    const preferences = readPreferences(runtime);
    const buffers = new Map();
    const voices = new Set();
    const loops = new Map();
    let unlocked = false;
    let context;
    let contextRequest;
    let bgmGain;
    let sfxGain;
    let bgm;
    let bgmSource;
    let bgmPlayback;
    let bgmBuffer;
    let bgmOffset;
    let bgmRequest;
    let mediaVolumeAdjustable;

    function applyVoiceLevel(voice) {
      mediaLevel(voice.media, preferences.sfxVolume * voice.level, preferences.muted || preferences.sfxVolume === 0);
    }

    function applyPreferences() {
      if (sfxGain) sfxGain.gain.value = preferences.muted ? 0 : preferences.sfxVolume;
      if (bgmGain) bgmGain.gain.value = preferences.muted ? 0 : preferences.bgmVolume;
      if (!bgmSource) mediaLevel(bgm, preferences.bgmVolume, preferences.muted || preferences.bgmVolume === 0);
      for (const voice of voices) applyVoiceLevel(voice);
    }

    function applyAndSavePreferences() {
      applyPreferences();
      try { runtime.localStorage?.setItem(preferenceKey, JSON.stringify(preferences)); } catch {}
    }

    function setPreference(key, value) {
      if (preferences[key] === value) return;
      preferences[key] = value;
      applyAndSavePreferences();
    }

    function getVolumeSupport() {
      if (mediaVolumeAdjustable === undefined) {
        // An unloaded probe avoids changing the level of anything already playing.
        try {
          const probe = new runtime.Audio();
          probe.volume = .5;
          mediaVolumeAdjustable = probe.volume === .5;
        } catch { mediaVolumeAdjustable = false; }
      }
      return {
        hasBgm: Boolean(theme),
        bgmVolumeAdjustable: Boolean(theme) && (Boolean(bgmPlayback || bgmSource) || mediaVolumeAdjustable),
        sfxUsesWebAudio: Boolean(sfxGain),
        mediaVolumeAdjustable,
      };
    }

    function initializeContext() {
      if (context !== undefined) return;
      context = null;
      const AudioContext = runtime.AudioContext ?? runtime.webkitAudioContext;
      // Local files can play through media elements even when fetch/Web Audio cannot read them.
      if (!base || !['http:', 'https:'].includes(base.protocol) || !AudioContext) return;
      try {
        context = new AudioContext();
        bgmGain = context.createGain();
        sfxGain = context.createGain();
        bgmGain.connect(context.destination);
        sfxGain.connect(context.destination);
        applyPreferences();
      } catch {
        context = bgmGain = sfxGain = null;
      }
    }

    function unlock(event) {
      if (!event?.isTrusted || runtime.navigator?.userActivation?.isActive === false) return false;
      unlocked = true;
      initializeContext();
      if (context && context.state !== 'running' && !contextRequest) {
        try {
          contextRequest = Promise.resolve(context.resume()).catch(() => {}).finally(() => { contextRequest = null; });
        } catch {}
      }
      return true;
    }

    function createMedia(asset) {
      if (!base || typeof runtime.Audio !== 'function') return null;
      try {
        const media = new runtime.Audio();
        media.preload = 'none';
        media.src = audioUrl(asset).href;
        return media;
      } catch {
        return null;
      }
    }

    async function playMediaBgm(offset) {
      if (!bgm) {
        bgm = createMedia(theme);
        if (!bgm) return false;
        bgm.loop = theme.playback === 'loop';
        if (context?.state === 'running') {
          try {
            bgmSource = context.createMediaElementSource(bgm);
            bgmSource.connect(bgmGain);
          } catch { bgmSource = null; }
        }
        applyPreferences();
      }
      if (offset !== undefined) {
        try { bgm.currentTime = offset; } catch {}
      }
      bgmOffset = undefined;
      return await requestPlayback(bgm) && !bgm.paused;
    }

    function playBufferedBgm(buffer, { startSeconds, endSeconds }, offset) {
      if (!(startSeconds >= 0 && endSeconds > startSeconds && endSeconds <= buffer.duration)) return false;
      let source;
      try {
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = startSeconds;
        source.loopEnd = endSeconds;
        const position = loopPosition(offset ?? startSeconds, source);
        source.connect(bgmGain);
        const startedAt = context.currentTime;
        source.start(startedAt, position);
        bgmPlayback = { source, position, startedAt };
        return true;
      } catch {
        source?.disconnect();
        return false;
      }
    }

    function startBgm(offsetSeconds) {
      if (!unlocked || !theme) return Promise.resolve(false);
      if (bgmRequest) return bgmRequest;
      if (bgmPlayback || (bgm && !bgm.paused)) return Promise.resolve(true);
      const offset = Number.isFinite(offsetSeconds) && offsetSeconds >= 0 ? offsetSeconds : bgmOffset;
      const request = beginBgm().then(playing => playing && bgmRequest === request)
        .finally(() => { if (bgmRequest === request) bgmRequest = null; });
      bgmRequest = request;
      return request;

      async function beginBgm() {
        // Once media fallback begins, keep its playback position for this session.
        if (!bgm && theme.loopRegion && context && typeof runtime.fetch === 'function') {
          const track = await (bgmBuffer ??= decode(theme));
          if (bgmRequest !== request) return false;
          if (track && context.state === 'running' && playBufferedBgm(track, theme.loopRegion, offset)) return true;
          bgmBuffer = Promise.resolve(null);
        }
        return playMediaBgm(offset);
      }
    }

    function stopBgm() {
      bgmRequest = null;
      if (bgmPlayback) {
        const { source, position, startedAt } = bgmPlayback;
        bgmOffset = loopPosition(position + (context.currentTime - startedAt), source);
        source.stop();
        source.disconnect();
        bgmPlayback = null;
      } else bgm?.pause();
    }

    async function decode(asset) {
      try {
        const response = await runtime.fetch(audioUrl(asset));
        if (response.ok) return await context.decodeAudioData(await response.arrayBuffer());
      } catch {}
      return null;
    }

    function load(id) {
      const asset = sounds.get(id);
      if (!asset || !context || typeof runtime.fetch !== 'function') return Promise.resolve(null);
      if (!buffers.has(id)) buffers.set(id, decode(asset));
      return buffers.get(id);
    }

    function releaseVoice(voice) {
      if (!voices.delete(voice)) return;
      if (loops.get(voice.identity) === voice) loops.delete(voice.identity);
      clearInterval(voice.fadeTimer);
      if (voice.source) {
        voice.source.onended = null;
        voice.source.disconnect();
        voice.gain?.disconnect();
      }
      if (voice.media) {
        const media = voice.media;
        media.onended = media.onerror = null;
        media.pause();
        media.removeAttribute('src');
        media.load();
      }
    }

    function fadeMedia(voice, target, onComplete) {
      clearInterval(voice.fadeTimer);
      const start = voice.level;
      const startedAt = performance.now();
      voice.fadeTimer = setInterval(() => {
        const progress = Math.min(1, (performance.now() - startedAt) / (fadeSeconds * 1000));
        voice.level = start + (target - start) * progress;
        applyVoiceLevel(voice);
        if (progress === 1) {
          clearInterval(voice.fadeTimer);
          onComplete?.();
        }
      }, 10);
    }

    async function playMediaVoice(voice, asset) {
      const media = createMedia(asset);
      if (!media) {
        releaseVoice(voice);
        return false;
      }
      voice.media = media;
      media.loop = voice.identity !== null;
      media.onended = media.onerror = () => releaseVoice(voice);
      applyVoiceLevel(voice);
      const played = await requestPlayback(media);
      if (!played || !voices.has(voice)) {
        releaseVoice(voice);
        return false;
      }
      voice.playing = true;
      if (media.loop) fadeMedia(voice, voice.volume);
      return true;
    }

    function playBufferedVoice(voice, buffer) {
      const source = voice.source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = voice.identity !== null;
      source.onended = () => releaseVoice(voice);
      if (source.loop) {
        const gain = voice.gain = context.createGain();
        source.connect(gain);
        gain.connect(sfxGain);
        gain.gain.setValueAtTime(0, context.currentTime);
        gain.gain.linearRampToValueAtTime(voice.volume, context.currentTime + fadeSeconds);
      } else source.connect(sfxGain);
      source.start();
      voice.playing = true;
      return true;
    }

    async function playVoice(id, identity, volume = 1) {
      const asset = sounds.get(id);
      const looping = identity !== null;
      if (!unlocked || asset?.playback !== (looping ? 'loop' : 'one-shot')) return false;
      if (looping) {
        if (typeof identity !== 'string' || !identity) return false;
        const existing = loops.get(identity);
        if (existing && !existing.stopping) return false;
        if (existing) releaseVoice(existing);
        if (loops.size >= maxLoops) return false;
      }
      if (voices.size >= maxVoices) return false;
      const voice = { identity, volume, level: looping ? 0 : 1, playing: false, stopping: false };
      voices.add(voice);
      if (looping) loops.set(identity, voice);
      try {
        const buffer = context?.state === 'running' ? await load(id) : null;
        if (!voices.has(voice)) return false;
        if (buffer && context.state === 'running') return playBufferedVoice(voice, buffer);
        return await playMediaVoice(voice, asset);
      } catch {
        releaseVoice(voice);
        return false;
      }
    }

    function stopLoop(identity) {
      const voice = loops.get(identity);
      if (!voice || voice.stopping) return;
      voice.stopping = true;
      if (!voice.playing) {
        releaseVoice(voice);
      } else if (voice.media) {
        fadeMedia(voice, 0, () => releaseVoice(voice));
      } else if (context.state === 'running') {
        const now = context.currentTime;
        const gain = voice.gain.gain;
        if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
        else {
          const value = gain.value;
          gain.cancelScheduledValues(now);
          gain.setValueAtTime(value, now);
        }
        gain.linearRampToValueAtTime(0, now + fadeSeconds);
        voice.source.stop(now + fadeSeconds);
      } else {
        voice.source.stop();
        releaseVoice(voice);
      }
    }

    return {
      unlock, load, startBgm, stopBgm,
      playSfx: id => playVoice(id, null),
      startLoop: (id, identity = id, volume = 1) =>
        identity === null || !isVolume(volume) ? Promise.resolve(false) : playVoice(id, identity, volume),
      stopLoop,
      stopAllLoops: () => { for (const identity of loops.keys()) stopLoop(identity); },
      getPreferences: () => ({ ...preferences }),
      getVolumeSupport,
      setBgmVolume: value => { if (isVolume(value)) setPreference('bgmVolume', value); },
      setSfxVolume: value => { if (isVolume(value)) setPreference('sfxVolume', value); },
      setMuted: value => { if (typeof value === 'boolean') setPreference('muted', value); },
      resetPreferences() {
        Object.assign(preferences, defaults);
        applyAndSavePreferences();
      },
    };
  }

  if (typeof module === 'object' && module.exports) module.exports = { createAudioManager };
  else globalThis.createElementalJourneyAudio = createAudioManager;
})();
