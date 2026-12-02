/* Elemental Journey — approved V1 storyboards, rendered with the release artwork. */
(() => {
  'use strict';

  const W = 960;
  const H = 540;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smooth = value => {
    const p = clamp(value);
    return p * p * (3 - 2 * p);
  };
  const mix = (from, to, t) => from + (to - from) * t;
  const random = seed => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const particleStyles = {
    forest: [66, 13, -7, '#e7e7a2', 2],
    snow: [115, -53, 39, '#e5f7ff', 2.5],
    cave: [46, 9, 12, '#bfeaff', 1.6],
    ember: [92, 21, -42, '#ffb873', 2.4],
    magic: [52, 8, -18, '#fce8a7', 2],
  };

  window.createElementalJourneyCinematics = function (data) {
    const root = document.getElementById('ej-cinema');
    const c = root.querySelector('canvas').getContext('2d');
    const chapter = document.getElementById('cinematic-chapter');
    const skip = document.getElementById('cinematic-skip');
    const caption = root.querySelector('.ej-cinema-caption');
    const translation = root.querySelector('.ej-cinema-cn');
    const progress = root.querySelector('.ej-cinema-progress i');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const frames = data.mage.manifest.frames;
    function roomTexture(world, id) {
      const file = data[world].world.levels.find(room => room.id === id)?.texture;
      if (file) return 'textures/' + file;
    }
    function spriteUrl(world, id) {
      const sprites = data[world].manifest.sprites;
      const entry = Array.isArray(sprites) ? sprites.find(sprite => sprite.id === id) : sprites[id];
      const file = entry?.path ?? entry?.file;
      if (file) return data[world].base + file;
    }

    const art = {
      home: 'textures/' + data.home.manifest.background.webTexture,
      forest: roomTexture('jungle', 'j01'),
      forestGate: roomTexture('jungle', 'j10'),
      snow: roomTexture('ice', 'i01'),
      gate: roomTexture('ice', 'i05'),
      cave: roomTexture('ice', 'i06'),
      iceGate: roomTexture('ice', 'i15'),
      volcano: roomTexture('volcano', 'v01'),
      final: roomTexture('volcano', 'v09'),
      mage: data.mage.base + data.mage.manifest.image,
      arch: spriteUrl('ice', 'open-cave-entry'),
      green: spriteUrl('jungle', 'jungle-treasure'),
      blue: spriteUrl('ice', 'ice-treasure'),
      red: spriteUrl('volcano', 'ember-treasure'),
    };
    const images = new Map();
    function load(id) {
      if (!art[id]) return;
      if (!images.has(id)) {
        const image = new Image();
        image.src = globalThis.elementalJourneyResourceUrl?.(art[id]) ?? art[id];
        images.set(id, { image, ready: image.decode().catch(() => {}) });
      }
      return images.get(id).ready;
    }
    function loaded(id) {
      const image = images.get(id)?.image;
      return image?.complete && image.naturalWidth ? image : null;
    }

    function rect(color, x = 0, y = 0, w = W, h = H) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }

    function glow(x, y, radius, color, alpha = 1) {
      c.save();
      c.globalAlpha = alpha;
      const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'transparent');
      rect(gradient, x - radius, y - radius, radius * 2, radius * 2);
      c.restore();
    }

    function drawImage(id, x, y, w, h, alpha = 1) {
      const image = loaded(id);
      if (!image) return;
      c.save();
      c.globalAlpha = clamp(alpha);
      c.drawImage(image, x, y, w, h);
      c.restore();
    }

    function landscape(id, { zoom = 1, cx = .5, cy = .52 } = {}) {
      const image = loaded(id);
      if (!image) return rect('#101e21');
      const scale = Math.max(W / image.width, H / image.height) * zoom;
      const w = image.width * scale;
      const h = image.height * scale;
      drawImage(id, clamp(W * .5 - w * cx, W - w, 0), clamp(H * .5 - h * cy, H - h, 0), w, h);
    }

    function room(id, { focus, ground = 425, zoom = 1, groundScreen = 420 }) {
      const image = loaded(id);
      if (!image) {
        rect('#101e21');
        return { x: value => value, y: value => value, scale: 1 };
      }
      const scale = Math.max(W / image.width, H / image.height) * zoom;
      const w = image.width * scale;
      const h = image.height * scale;
      const x = clamp(W * .5 - focus * scale, W - w, 0);
      const y = clamp(groundScreen - ground * scale, H - h, 0);
      drawImage(id, x, y, w, h);
      return { x: value => x + value * scale, y: value => y + value * scale, scale };
    }

    function sprite(pose, x, y, scale, alpha = 1) {
      const image = loaded('mage');
      if (!image || !frames[pose]) return;
      const { frame, pivot } = frames[pose];
      c.save();
      c.globalAlpha = clamp(alpha);
      c.imageSmoothingEnabled = false;
      c.drawImage(image, frame.x, frame.y, frame.w, frame.h,
        x - pivot.x * scale, y - pivot.y * scale, frame.w * scale, frame.h * scale);
      c.restore();
    }

    function mage(view, x, y, time, { walk = false, scale = .85, alpha = 1 } = {}) {
      const pose = walk ? (Math.floor(time * 6) % 2 ? 'run-right' : 'walk-right') : 'idle-side-right';
      const bob = walk ? Math.abs(Math.sin(time * 12)) * 2.1 : 0;
      sprite(pose, view.x(x), view.y(y) - bob, view.scale * scale, alpha);
    }

    function prop(id, x, y, height, alpha = 1) {
      const image = loaded(id);
      if (!image) return;
      const width = height * image.width / image.height;
      drawImage(id, x - width / 2, y - height / 2, width, height, alpha);
    }

    function particles(time, kind, strength = 1) {
      const [count, vx, vy, color, size] = particleStyles[kind];
      c.save();
      c.fillStyle = color;
      for (let i = 0; i < count; i++) {
        const x = (random(i + 11) * W + vx * time * (.45 + random(i + 21))) % W;
        const y = (random(i + 91) * H + vy * time * (.45 + random(i + 31))) % H;
        const radius = .65 + random(i + 53) * size;
        c.globalAlpha = (.17 + .62 * random(i + 15)) * strength;
        c.fillRect(Math.round((x + W) % W), Math.round((y + H) % H), radius, radius * (kind === 'snow' ? 1.4 : 1));
      }
      c.restore();
    }

    function vignette() {
      const edge = c.createRadialGradient(W * .5, H * .47, H * .24, W * .5, H * .47, W * .68);
      edge.addColorStop(0, 'transparent');
      edge.addColorStop(1, '#03090ec7');
      rect(edge);
      const top = c.createLinearGradient(0, 0, 0, 150);
      top.addColorStop(0, '#061013df');
      top.addColorStop(1, 'transparent');
      rect(top, 0, 0, W, 150);
      const bottom = c.createLinearGradient(0, H - 185, 0, H);
      bottom.addColorStop(0, 'transparent');
      bottom.addColorStop(1, '#060b10f5');
      rect(bottom, 0, H - 185, W, 185);
    }

    function cores(time, owned = ['green', 'blue', 'red'], x, y, scale) {
      const palette = { green: '#9cfa9b', blue: '#93e9ff', red: '#ff986e' };
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
      Object.entries(palette).forEach(([id, color], i) => {
        if (!owned.includes(id)) return;
        const px = (i - 1) * 178;
        const py = Math.sin(time * 1.7 + i * 1.4) * 7;
        glow(px, py, 102, color, .42);
        prop(id, px, py, 86);
        c.strokeStyle = color;
        c.globalAlpha = .37;
        c.beginPath();
        c.ellipse(px, py, 59, 65, 0, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = 1;
        for (let j = 0; j < 8; j++) {
          const angle = j * Math.PI / 4 + time * .7;
          rect(color, Math.cos(angle) * 72 + px, Math.sin(angle) * 68 + py, 2, 2);
        }
      });
      c.restore();
    }

    function gateLight(x, y, time, color, radius) {
      glow(x, y, radius * 1.35, color, .42);
      c.save();
      c.strokeStyle = color;
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const p = (time * .8 + i / 3) % 1;
        c.beginPath();
        c.ellipse(x, y, radius * (.4 + p * .5), radius * (.65 + p * .6), 0, 0, Math.PI * 2);
        c.globalAlpha = .55 * (1 - p);
        c.stroke();
      }
      c.restore();
    }

    const shot = (duration, en, zh, draw, alternate) => ({ duration, en, zh, draw, alternate });
    const story = {
      opening: {
        title: 'PROLOGUE · THE CALL',
        images: ['home', 'forest', 'mage', 'green', 'blue', 'red'],
        shots: [
          shot(4.2, 'Once, the elements lived in harmony.', '很久以前，四种元素相互维系，世界生生不息。', (p, t) => {
            landscape('home', { zoom: 1.05 + .10 * p, cx: .48 + .08 * p, cy: .46 });
            particles(t, 'forest');
            glow(720, 120, 220, '#e7edb7', .15);
          }),
          shot(4.1, 'A young mage discovered that the land’s light was fading.', '一位年轻法师发现，大地的光芒正逐渐消失。', (p, t) => {
            const view = room('forest', { zoom: 1.08 + .08 * p, focus: 290 });
            mage(view, 238, 425, t, { scale: 1.12 });
            glow(view.x(340), view.y(305), 115, '#f2df9f', .44);
            sprite('spellbook', view.x(340), view.y(305) + Math.sin(t * 2) * 5, view.scale * .9);
            particles(t, 'forest');
            rect('#18302522');
          }),
          shot(4.2, 'Three hidden cores could restore the balance.', '传说，找回三颗失落的核心，便能恢复元素的平衡。', (p, t) => {
            landscape('home', { zoom: 1.18, cx: .55, cy: .46 });
            rect('#06151dc9');
            glow(480, 245, 300, '#a2cbb2', .16);
            cores(t, undefined, 480, 241, 1.02);
            particles(t, 'magic', .8);
          }),
          shot(4.2, 'With four elements as his guide, he set out into the wild.', '带着火、水、土、草的力量，法师踏上了旅途。', (p, t) => {
            const x = mix(165, 355, smooth(p));
            const view = room('forest', { focus: x + 60, zoom: 1.03 });
            mage(view, x, 425, t, { walk: true });
            particles(t, 'forest');
            glow(720, 140, 180, '#edecaa', .18);
          }),
        ],
      },
      snow: {
        title: 'CHAPTER II · BEYOND THE TREES',
        images: ['forestGate', 'snow', 'mage', 'green'],
        shots: [
          shot(3.6, 'The forest core points beyond the ancient gate.', '森林核心指引着法师，穿过古树山门。', (p, t) => {
            const x = mix(812, 853, smooth(p));
            const view = room('forestGate', { ground: 267, groundScreen: 357, zoom: 1.15, focus: 840 });
            mage(view, x, 267, t, { walk: p < .75, alpha: 1 - smooth((p - .75) / .25) });
            gateLight(view.x(858), view.y(217), t, '#b6fac3', 63);
            prop('green', view.x(818), view.y(183), 35, .94);
            particles(t, 'forest');
          }),
          shot(3.8, 'Beyond the mist, an endless white wilderness awaits.', '穿过薄雾，眼前是一片无尽的冰雪世界。', (p, t) => {
            const x = mix(78, 210, smooth(p));
            const view = room('snow', { focus: 300, zoom: 1.02 });
            mage(view, x, 425, t, { walk: true });
            particles(t, 'snow', .8);
            rect(`rgba(213,239,250,${.48 * (1 - smooth(p * 2))})`);
          }),
        ],
      },
      cave: {
        title: 'INTO THE ICEBOUND CAVE',
        images: ['gate', 'cave', 'mage', 'arch'],
        shots: [
          shot(3.5, 'The ice yields to fire. A passage opens in the mountain.', '火焰融开冰封，山体深处的入口显露出来。', (p, t, { gateX = 365 }) => {
            const x = mix(gateX, 476, smooth(p));
            const view = room('gate', { groundScreen: 434, focus: 400, zoom: 1.03 });
            drawImage('arch', view.x(411), view.y(267), 130 * view.scale, 158 * view.scale);
            glow(view.x(476), view.y(348), 87, '#b6d9ef', .2);
            mage(view, x, 425, t, {
              walk: true, alpha: 1 - smooth((p - .78) / .22), scale: mix(.87, .69, smooth((p - .6) / .4)),
            });
            particles(t, 'cave');
            for (let i = 0; i < 17; i++) {
              const px = view.x(475) + (random(i + 77) - .5) * 65;
              const py = view.y(330) + random(i + 44) * 70 - (t * 22) % 45;
              glow(px, py, 9, '#e4f3fa', .15 * (1 - p));
            }
          }),
          shot(3.4, 'The wind falls silent. Inside, the ice has a voice of its own.', '风雪在身后止息，冰窟深处传来低沉的回响。', (p, t) => {
            const x = mix(83, 105, smooth(p));
            const view = room('cave', { focus: 290, zoom: 1.04 });
            rect('#03122544');
            mage(view, x, 425, t, { walk: true });
            glow(view.x(x + 25), view.y(375), 105, '#b7e8ff', .24);
            particles(t, 'cave');
          }),
        ],
      },
      volcano: {
        title: 'CHAPTER III · THE LAST EMBER',
        images: ['iceGate', 'volcano', 'mage', 'blue'],
        shots: [
          shot(3.7, 'The second core guides him to the edge of winter.', '冰雪核心指引法师，抵达冬日的尽头。', (p, t) => {
            const x = mix(465, 548, smooth(p));
            const view = room('iceGate', { focus: 547, zoom: 1.08 });
            mage(view, x, 425, t, { walk: true, alpha: 1 - smooth((p - .75) / .25) });
            gateLight(view.x(554), view.y(320), t, '#ffce9d', 77);
            prop('blue', view.x(490), view.y(280), 36, .9);
            particles(t, 'snow', .65);
            glow(780, 310, 210, '#ffae80', .19 * p);
          }),
          shot(3.9, 'Snow turns to ash. The last core lies within the fire.', '雪花化为灰烬，最后一颗核心藏在烈焰深处。', (p, t) => {
            const x = mix(64, 143, smooth(p));
            const view = room('volcano', { focus: 280, zoom: 1.04 });
            mage(view, x, 425, t, { walk: true });
            particles(t, 'ember');
            glow(520, 420, 270, '#ff8b48', .2);
          }),
        ],
      },
      ending: {
        title: 'EPILOGUE · THE LIGHT RETURNS',
        images: ['final', 'home', 'mage', 'green', 'blue', 'red'],
        shots: [
          shot(3.6, 'At last, the ember core is found.', '终于，法师找到了火山深处的红色核心。', (p, t) => {
            const view = room('final', { ground: 373, groundScreen: 398, focus: 909, zoom: 1.15 });
            mage(view, 900, 373, t);
            const x = view.x(918);
            const y = view.y(324) - smooth(p) * 65;
            glow(x, y, 143, '#ff9e65', .62);
            prop('red', x, y, 60 + 12 * p);
            particles(t, 'ember', .8);
          }),
          shot(4.2, 'The cores answer one another. Their light joins as one.', '核心彼此呼应，光芒汇聚成一股力量。', (p, t, { owned }) => {
            landscape('final', { zoom: 1.12, cx: .75 });
            rect('#160d18cf');
            cores(t, owned, 480, 237, 1 - .18 * smooth((p - .6) / .4));
            glow(480, 240, 280, '#ffde9e', .12 + .3 * p);
            particles(t, 'magic', .9);
            if (p > .7) rect(`rgba(255,239,192,${smooth((p - .7) / .3) * .32})`);
          }, ['The recovered light rises from the ember.', '火山核心的光芒再次升起。']),
          shot(4.2, 'Life returns to the land, one small spark at a time.', '光芒重新照亮大地，生机一点一点归来。', (p, t, { owned }) => {
            landscape('home', { zoom: 1.2 - .13 * smooth(p), cx: .52, cy: .48 });
            glow(700, 140, 300, '#fff0b5', .31);
            particles(t, 'forest', 1.15);
            if (owned?.length < 3) rect('#15262e35');
          }, ['The ember shines. Other secrets remain to be found.', '火山核心重新发光，其他秘密仍等待探索。']),
          shot(3.6, 'Every journey begins with a single spark.', '每一段旅途，都始于一束微光。', (p, t) => {
            landscape('home', { zoom: 1.08, cx: .55, cy: .47 });
            rect('#0518196f');
            glow(480, 235, 225, '#e9e4ab', .14);
            sprite('idle-back', 480, 365, 1.55);
            particles(t, 'magic', .8);
            c.fillStyle = '#f4e7b8';
            c.textAlign = 'center';
            c.font = '600 26px Georgia, serif';
            c.fillText('ELEMENTAL JOURNEY', 480, 166);
            c.font = '13px system-ui';
            c.fillStyle = '#ded7b8';
            c.fillText('THE END', 480, 192);
          }),
        ],
      },
    };

    const seen = new Set();
    let active = null;
    let frame = 0;

    function finish() {
      if (!active) return;
      const { id, done, loadTimeout } = active;
      active = null;
      seen.add(id);
      cancelAnimationFrame(frame);
      clearTimeout(loadTimeout);
      root.close();
      done?.();
    }

    function draw(now) {
      const scene = active;
      if (!scene || document.hidden) return;
      if (scene.lastFrame !== null) scene.time += (now - scene.lastFrame) / 1000;
      scene.lastFrame = now;
      if (scene.time >= scene.duration) return finish();

      let local = scene.time;
      let index = 0;
      while (index < scene.shots.length - 1 && local >= scene.shots[index].duration) {
        local -= scene.shots[index].duration;
        index++;
      }
      const current = scene.shots[index];
      const reduced = reducedMotion.matches;
      rect('#0a131a');
      current.draw(reduced ? .5 : clamp(local / current.duration), reduced ? 0 : scene.time, scene.options);
      vignette();
      if (!reduced) {
        const fade = Math.max(1 - smooth(local / .48), smooth((local - current.duration + .55) / .55));
        rect(`rgba(4,9,13,${clamp(fade)})`);
      }
      if (scene.index !== index) {
        scene.index = index;
        const alternate = scene.options.owned?.length < 3 ? current.alternate : null;
        caption.textContent = alternate?.[0] ?? current.en;
        translation.textContent = alternate?.[1] ?? current.zh;
      }
      progress.style.width = `${100 * scene.time / scene.duration}%`;
      frame = requestAnimationFrame(draw);
    }

    function play(id, done, options = {}) {
      const script = story[id];
      if (!script || active || seen.has(id)) return false;
      const scene = {
        id, done, options, shots: script.shots, duration: script.shots.reduce((sum, entry) => sum + entry.duration, 0),
        index: -1, time: 0, lastFrame: null, ready: false,
      };
      active = scene;
      chapter.textContent = script.title;
      caption.textContent = '';
      translation.textContent = '';
      progress.style.width = '0%';
      rect('#071016');
      root.showModal();
      skip.focus({ preventScroll: true });

      // Late or missing images can leave a shot dark, but cannot delay the story indefinitely.
      function start() {
        if (active !== scene || scene.ready) return;
        scene.ready = true;
        clearTimeout(scene.loadTimeout);
        if (!document.hidden) frame = requestAnimationFrame(draw);
      }
      scene.loadTimeout = setTimeout(start, 1500);
      void Promise.all(script.images.map(load)).then(start);
      return true;
    }

    skip.addEventListener('click', finish);
    root.addEventListener('cancel', event => {
      event.preventDefault();
      finish();
    });
    root.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      skip.focus({ preventScroll: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (!active) return;
      cancelAnimationFrame(frame);
      active.lastFrame = null;
      if (active.ready && !document.hidden) frame = requestAnimationFrame(draw);
    });
    return { play, get active() { return Boolean(active); }, reset: () => seen.clear() };
  };
})();
