/* Elemental Journey — approved V2.2 storyboards, rendered with the release artwork. */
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
      fern: spriteUrl('jungle', 'fern'),
      frost: spriteUrl('ice', 'frost-crystals'),
      icicles: spriteUrl('ice', 'hanging-icicles'),
      basalt: spriteUrl('volcano', 'basalt-outcrop'),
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

    function shade(color, amount) {
      c.save();
      c.globalAlpha = clamp(amount);
      rect(color);
      c.restore();
    }

    function edgeProp(id, x, y, height, time, alpha) {
      prop(id, x + Math.sin(time * .7) * 5, y, height, alpha);
    }

    function beam(x, y, endX, endY, color, alpha) {
      c.save();
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.globalAlpha = alpha;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(endX, endY);
      c.stroke();
      c.restore();
    }

    function star(x, y, radius, color, alpha) {
      c.save();
      c.globalAlpha = clamp(alpha);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y - radius);
      c.lineTo(x + radius * .18, y - radius * .18);
      c.lineTo(x + radius, y);
      c.lineTo(x + radius * .18, y + radius * .18);
      c.lineTo(x, y + radius);
      c.lineTo(x - radius * .18, y + radius * .18);
      c.lineTo(x - radius, y);
      c.lineTo(x - radius * .18, y - radius * .18);
      c.closePath();
      c.fill();
      c.restore();
    }

    function lightMotifs(time, power) {
      for (let i = 0; i < 19; i++) {
        const x = 90 + random(i + 222) * 800;
        const y = 145 + random(i + 331) * 240;
        const alpha = clamp(power * 2 - random(i + 81)) * (.65 + .35 * Math.sin(time * 2 + i));
        glow(x, y, 24 + random(i + 11) * 24, '#e7f6ad', alpha * .23);
        star(x, y, 2 + random(i + 7) * 3, '#f1f3b8', alpha * .8);
      }
    }

    function forestVista(p, time, power) {
      landscape('home', { zoom: 1.015 + .045 * p, cx: .49 + .02 * p, cy: .5 });
      shade('#18323b', .32 * (1 - power));
      glow(735, 80, 330, '#f7e5a2', .33 * power);
      lightMotifs(time, power);
      particles(time, 'forest', .35 + .6 * power);
      edgeProp('fern', 45 - 18 * p, 505, 170, time, .88);
      edgeProp('fern', 933 + 17 * p, 517, 135, time, .75);
    }

    function coreGlyph(id, x, y, height, time, alpha = 1) {
      const color = { green: '#abf8a2', blue: '#90deff', red: '#ffb17b' }[id];
      glow(x, y, height * 1.45, color, .48 * alpha);
      prop(id, x, y + Math.sin(time * 2) * 3, height, alpha);
      star(x + height * .6, y - height * .3, height * .10, color, alpha * .7);
    }

    function tunnel(p, time) {
      // Move through the open i05 arch, masking the cut to the cavern with its dark interior.
      const step = smooth(p);
      const view = room('gate', {
        focus: mix(420, 476, step), groundScreen: mix(433, 590, step), zoom: mix(1.03, 3.9, step),
      });
      drawImage('arch', view.x(411), view.y(267), 130 * view.scale, 158 * view.scale);
      mage(view, mix(461, 476, step), 425, time, {
        walk: true, scale: mix(.87, .57, step), alpha: 1 - smooth((p - .38) / .45),
      });
      const x = view.x(476);
      const y = view.y(350);
      glow(x, y, 80 * view.scale, '#9fc3df', .14);
      const radius = mix(450, 1, smooth((p - .24) / .76));
      const centerY = clamp(y, 0, H);
      const mask = c.createRadialGradient(x, centerY, radius * .55, x, centerY, Math.max(1, radius));
      mask.addColorStop(0, '#050c1300');
      mask.addColorStop(1, '#050c13');
      rect(mask);
      if (p > .84) shade('#050c13', smooth((p - .84) / .16));
    }

    function caveInterior(p, time) {
      const step = smooth(p);
      const view = room('cave', { focus: mix(180, 290, step), zoom: mix(1.10, 1.015, step) });
      // The wall is in the room texture. The hanging hazard is a separate live-game sprite.
      drawImage('icicles', view.x(297), view.y(145), 236 * view.scale, 263 * view.scale);
      mage(view, 83, 425, time, { scale: mix(.78, .57, step) });
      shade('#0a1d30', .14 + .20 * (1 - step));
      glow(view.x(100), view.y(360), 130, '#b9ddff', .17 * (1 - step) + .08);
      particles(time, 'cave', .63);
      edgeProp('frost', 946 + 15 * p, 495, 120, time, .75);
      shade('#050c13', 1 - smooth(p * 2.3));
    }

    function resonate(time, p, owned = ['green', 'blue', 'red']) {
      const palette = { green: '#a2f6a2', blue: '#8bdcff', red: '#ffad70' };
      const cores = Object.keys(palette).filter(id => owned.includes(id));
      const x = 480;
      const y = 235;
      const rotation = smooth(p);
      const gather = smooth((p - .48) / .45);
      const rx = mix(182, 91, gather);
      const ry = rx * .66;
      const fade = 1 - smooth((p - .84) / .16);
      glow(x, y, mix(95, 235, gather), '#ffe4a9', .13 + .43 * gather);
      if (cores.length > 1) {
        c.save();
        c.strokeStyle = '#f6e3af';
        c.lineWidth = 1.3;
        c.globalAlpha = (.24 + .10 * gather) * fade;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();

        const points = cores.map((id, index) => {
          const angle = -Math.PI / 2 + index * 2 * Math.PI / cores.length + rotation * 1.12;
          return { id, x: x + Math.cos(angle) * rx, y: y + Math.sin(angle) * ry };
        });
        points.sort((a, b) => a.y - b.y);
        for (const point of points) {
          const height = mix(72, 47, gather);
          const color = palette[point.id];
          glow(point.x, point.y, height * 1.4, color, .45 * fade);
          prop(point.id, point.x, point.y, height, fade);
          star(point.x + height * .64, point.y - height * .32, height * .09, color, .68 * fade);
        }
      } else if (cores.length === 1) {
        coreGlyph(cores[0], x, y, mix(77, 84, rotation), time);
      }
      particles(time, 'magic', .55 + .4 * p);
    }

    function forestToSnowGate(time, particlesTime) {
      // The first two captions sample the same camera path and actor positions.
      const approach = smooth(clamp(time / 4.5));
      const step = smooth((time - 1.25) / 2.6);
      const disappear = smooth((time - 3.25) / 1.1);
      const fog = smooth((time - 3.18) / 1.32);
      const x = mix(812, 858, step);
      const view = room('forestGate', {
        ground: 267, groundScreen: 370, focus: mix(840, 858, approach), zoom: mix(1.12, 1.28, approach),
      });
      mage(view, x, 267, particlesTime, { walk: time > 1.25 && time < 3.85, scale: .94, alpha: 1 - disappear });
      coreGlyph('green', view.x(834 + 24 * step), view.y(176 + 24 * step), 55, particlesTime, 1 - smooth((time - 1.45) / 1.65));
      glow(view.x(858), view.y(217), 85, '#c4e9dc', .26 + .16 * step);
      particles(particlesTime, 'forest', .6 * (1 - fog));
      particles(particlesTime, 'snow', fog * .85);
      shade('#d8e9f2', fog);
    }

    const shot = (duration, en, zh, draw, alternate) => ({ duration, en, zh, draw, alternate });
    const story = {
      opening: {
        title: 'PROLOGUE · THE FADING LIGHT',
        images: ['home', 'forest', 'mage', 'green', 'blue', 'red', 'fern'],
        shots: [
          shot(4, 'Once, the elements lived in harmony.', '曾经，四种元素相互维系。', (p, t) => {
            forestVista(p, t, 1 - smooth((p - .12) / .82));
          }),
          shot(4, 'But slowly, the light began to fade.', '然而，大地的生命之光正在消逝。', (p, t) => {
            const step = smooth(p);
            const view = room('forest', { focus: mix(255, 290, step), zoom: mix(1.08, 1.28, step) });
            shade('#213a42', .22);
            sprite('idle-side-right', view.x(238), view.y(425), view.scale * 1.18);
            const x = view.x(325);
            const y = view.y(335);
            glow(x, y, 110, '#e5d7a1', .3 * (1 - step) + .08);
            star(x, y, 12 * (1 - step) + 2, '#e8eab3', .82);
            particles(t, 'forest', .3);
            sprite('spellbook', view.x(272), view.y(370) - step * 30, view.scale * .46, smooth((p - .25) / .5));
            edgeProp('fern', 18, 505, 150, t, .85);
          }),
          shot(3.5, 'Three lost cores hold the power to restore the balance.', '三颗失落的核心，藏着恢复平衡的力量。', (p, t) => {
            landscape('forest', { zoom: 1.24, cx: .52 });
            shade('#091824', .72);
            glow(480, 297, 230, '#f8dca2', .15);
            sprite('spellbook', 480, 415, 1.52);
            glow(480, 320, 100, '#ffe3a4', .28);
            ['green', 'blue', 'red'].forEach((id, i) => {
              const alpha = smooth((p - i * .16) / .35);
              const x = 320 + i * 160;
              const y = 205 - 16 * Math.sin(i * Math.PI / 2);
              beam(480, 316, x, y, '#e4d6a3', alpha * .40);
              coreGlyph(id, x, y, 72, t, alpha);
            });
            particles(t, 'magic', .5);
          }),
          shot(3.5, 'And so, the journey begins.', '于是，年轻法师踏上旅途。', (p, t) => {
            const step = smooth(p);
            const x = mix(39, 83, step);
            const view = room('forest', { focus: mix(255, 230, step), zoom: mix(1.16, 1, step) });
            mage(view, x, 425, t, { walk: p < .82, scale: mix(.76, .57, step) });
            particles(t, 'forest', .54);
            edgeProp('fern', mix(35, -120, step), 510, 175, t, .9);
            glow(750, 120, 240, '#eee7b5', .14);
          }),
        ],
      },
      snow: {
        title: 'CHAPTER II · BEYOND THE FOREST',
        images: ['forestGate', 'snow', 'mage', 'green'],
        shots: [
          shot(2, 'The forest core points beyond the ancient gate.', '森林核心指引着法师，穿过古树山门。', (p, t) => {
            forestToSnowGate(p * 2, t);
          }),
          shot(2.5, 'Beyond the trees, a colder wind awaits.', '树林尽头，寒风渐起。', (p, t) => {
            forestToSnowGate(2 + p * 2.5, t);
          }),
          shot(3, 'Beyond the mist, an endless white wilderness awaits.', '薄雾之外，是无尽的冰雪荒原。', (p, t) => {
            const step = smooth(p);
            const view = room('snow', { focus: mix(280, 240, step), zoom: mix(1.03, 1, step) });
            mage(view, 83, 425, t, { scale: mix(.61, .57, step) });
            particles(t, 'snow', .95);
            shade('#d8e9f2', 1 - smooth(p * 2.5));
          }),
        ],
      },
      cave: {
        title: 'INTO THE ICEBOUND CAVE',
        images: ['gate', 'arch', 'cave', 'mage', 'icicles', 'frost'],
        shots: [
          shot(2, 'The ice yields to fire. A passage opens.', '冰层融化，山体中的通道显露出来。', (p, t, { gateX = 365 }) => {
            const x = mix(Math.min(gateX, 461), 461, smooth(p));
            const view = room('gate', { focus: 400, groundScreen: 433, zoom: 1.03 });
            drawImage('arch', view.x(411), view.y(267), 130 * view.scale, 158 * view.scale);
            mage(view, x, 425, t, { walk: true, scale: .87 });
            particles(t, 'cave', .58);
            for (let i = 0; i < 9; i++) {
              const phase = (t * .6 + random(i + 22)) % 1;
              glow(view.x(454 + random(i + 17) * 45), view.y(310 + phase * 105), 5, '#d5f1ff', .27 * (1 - phase));
            }
          }),
          shot(2.5, 'The wind falls silent.', '风雪在身后止息。', tunnel),
          shot(2.5, 'Deep within, the ice waits.', '冰窟深处，新的挑战等待着法师。', caveInterior),
        ],
      },
      volcano: {
        title: 'CHAPTER III · THE LAST EMBER',
        images: ['iceGate', 'volcano', 'mage', 'blue', 'basalt'],
        shots: [
          shot(2, 'The second core leads him to the edge of winter.', '冰雪核心引领法师抵达冬日尽头。', (p, t) => {
            const view = room('iceGate', { focus: 547, zoom: 1.08 });
            mage(view, 465, 425, t, { scale: .86 });
            coreGlyph('blue', view.x(490), view.y(280), 55, t);
            glow(view.x(554), view.y(320), 120, '#ffb77f', .20 + .16 * p);
            particles(t, 'snow', .75);
          }),
          shot(2.5, 'A warm light breaks through the cold.', '一缕暖光穿过寒冷。', (p, t) => {
            const step = smooth(p);
            const view = room('iceGate', { focus: 547, zoom: mix(1.08, 1.75, step) });
            mage(view, mix(465, 554, step), 425, t, { walk: true, alpha: 1 - smooth((p - .65) / .35) });
            gateLight(view.x(554), view.y(320), t, '#ffc28f', 100);
            particles(t, 'snow', 1 - p);
            particles(t, 'ember', p);
            glow(660, 300, 400, '#ffc187', p * .4);
            shade('#f5b383', smooth((p - .55) / .45) * .93);
          }),
          shot(3, 'Snow turns to ash. The final core lies within the fire.', '雪花化为灰烬，最后的核心藏在烈焰深处。', (p, t) => {
            const step = smooth(p);
            const view = room('volcano', { focus: mix(330, 270, step), zoom: mix(1.04, 1, step) });
            mage(view, 83, 425, t, { scale: mix(.72, .57, step) });
            glow(555, 430, 280, '#ff9b58', .18);
            particles(t, 'ember', .9);
            edgeProp('basalt', 940 + 100 * p, 540, 180, t, .65);
            shade('#f5b383', .93 * (1 - smooth(p * 2.5)));
          }),
        ],
      },
      ending: {
        title: 'EPILOGUE · THE LIGHT RETURNS',
        images: ['final', 'volcano', 'snow', 'home', 'mage', 'green', 'blue', 'red', 'fern'],
        shots: [
          shot(3.5, 'At last, the ember core is found.', '终于，火山核心被寻获。', (p, t) => {
            const step = smooth(p);
            const view = room('final', { ground: 373, groundScreen: 398, focus: 909, zoom: mix(1.06, 1.18, step) });
            mage(view, 900, 373, t, { scale: 1 });
            const x = view.x(918);
            const y = view.y(324) - step * 73;
            coreGlyph('red', x, y, mix(50, 83, step), t);
            particles(t, 'ember', .75);
            glow(x, y, 185, '#ffbc7c', .23);
          }),
          shot(4.5, 'The cores answer one another. Their light joins as one.', '核心彼此呼应，光芒汇聚成一股力量。', (p, t, { owned }) => {
            landscape('final', { zoom: 1.12, cx: .75 });
            shade('#160e20', .74);
            resonate(t, p, owned);
            shade('#fff0c0', .45 * smooth((p - .82) / .18));
          }, ['The recovered light rises from the ember.', '已寻获的核心再次发光。']),
          shot(5, 'Life returns to the land, one small spark at a time.', '光芒重新照亮大地，生机渐渐归来。', (p, t, { owned }) => {
            if (owned && owned.length < 3) {
              landscape('final', { zoom: 1.07, cx: .75 });
              shade('#172331', .37);
              coreGlyph('red', 480, 242, 77, t);
              particles(t, 'ember', .45);
              return;
            }
            const part = Math.min(2, Math.floor(p * 3));
            const local = p * 3 - part;
            if (part === 0) {
              landscape('volcano', { zoom: 1.03, cx: .5 });
              glow(490, 360, 300, '#f7c18a', .12 + .22 * smooth(local));
              particles(t, 'ember', .55);
            } else if (part === 1) {
              landscape('snow', { zoom: 1.03, cx: .5 });
              glow(700, 135, 350, '#ffe5bd', .13 + .30 * smooth(local));
              particles(t, 'snow', .45);
              lightMotifs(t, .38 * smooth(local));
            } else forestVista(0, t, .4 + .6 * smooth(local));
            // The final forest continues into the epilogue without the outgoing gold dissolve.
            const outgoing = part === 2 ? 0 : .33 * smooth((local - .86) / .14);
            shade('#fff0c0', .48 * (1 - smooth(local * 5)) + outgoing);
          }, ['The ember shines. Other secrets remain to be found.', '红色核心重新发光，其他秘密仍等待探索。']),
          shot(4, 'Every journey begins with a single spark.', '每一段旅途，都始于一束微光。', (p, t, { owned }) => {
            const complete = !owned || owned.length === 3;
            if (complete) {
              forestVista(0, t, 1);
            } else {
              landscape('final', { zoom: 1.04, cx: .75 });
              shade('#14202a', .35);
              particles(t, 'ember', .4);
            }
            const reveal = complete ? smooth(p / .15) : 1;
            shade('#07181b', (.16 + .15 * smooth(p)) * reveal);
            sprite('idle-back', 480, 387, 1.45, reveal);

            c.save();
            c.globalAlpha = smooth((p - .16) / .48);
            c.textAlign = 'center';
            c.fillStyle = '#fff0cf';
            c.font = '600 34px Georgia, serif';
            c.fillText('ELEMENTAL JOURNEY', 480, 169);
            c.font = '13px system-ui';
            c.letterSpacing = '4px';
            c.fillStyle = '#e6ddbc';
            c.fillText(complete ? 'THE LIGHT RETURNS' : 'THE JOURNEY CONTINUES', 480, 199);
            c.restore();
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
      root.style.removeProperty('opacity');
      done?.();
    }

    function draw(now) {
      const scene = active;
      if (!scene || document.hidden) return;
      if (scene.lastFrame !== null) scene.time += (now - scene.lastFrame) / 1000;
      scene.lastFrame = now;
      if (scene.time >= scene.duration) return finish();

      let local = clamp(scene.time, 0, scene.duration - .001);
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
        // These fades span the sequence, so a caption boundary can share the same shot and lighting.
        const endingFade = smooth((scene.time - scene.duration + .22) / .22);
        const fade = Math.max(1 - smooth(scene.time / .28), endingFade * .36);
        rect(`rgba(4,9,13,${clamp(fade)})`);
        if (endingFade && scene.options.drawGameplay) {
          scene.options.drawGameplay();
          root.style.opacity = 1 - endingFade;
        }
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
