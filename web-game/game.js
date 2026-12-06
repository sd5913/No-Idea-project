(() => {
  'use strict';

  const data = JSON.parse(document.getElementById('game-data').textContent);
  const audio = globalThis.createElementalJourneyAudio?.(data.audio);
  const cinematics = globalThis.createElementalJourneyCinematics?.(data);

  function playSfx(id) {
    try { void Promise.resolve(audio?.playSfx(id)).catch(() => {}); } catch {}
  }

  function playInputSound(id, event) {
    if (!event?.isTrusted) return;
    audio?.unlock(event);
    playSfx(id);
  }

  const playUiClick = event => playInputSound('SFX_01', event);
  const get = id => document.getElementById(id);
  const resourceUrl = globalThis.elementalJourneyResourceUrl ?? (path => path);
  const imageUrl = (pack, file) => resourceUrl(data[pack].base + file);
  const worldsById = new Map(data.levels.worlds.map(world => [world.id, world]));
  const worldId = scene => scene.world === 'fire' ? 'volcano' : scene.world;
  const roomData = new Map(data.levels.demoWorldOrder.flatMap(id =>
    data[id].world.levels.map(room => [room.id, room])
  ));
  const worldStarts = new Map();
  let nextWorldStart = 0;
  for (const id of data.levels.demoWorldOrder) {
    worldStarts.set(id, nextWorldStart);
    nextWorldStart += data[id].world.width;
  }
  const roomImages = new Map();
  const surfaceMargins = new WeakMap();
  const textures = new Map();
  const worldSprites = new Map([...data.levels.demoWorldOrder, 'effects'].map(id => {
    const entries = data[id].manifest.sprites;
    return [id, new Map(Array.isArray(entries) ? entries.map(entry => [entry.id, entry]) : Object.entries(entries))];
  }));
  const loadImage = (src, priority) => {
    const img = new Image();
    img.fetchPriority = priority;
    img.src = src;
    return img;
  };
  const available = img => img?.complete && img.naturalWidth > 0;
  const webTexture = file => resourceUrl('textures/' + file);
  let mage;

  function prepareSprite(pack, id, priority = 'auto') {
    const texture = worldSprites.get(pack)?.get(id);
    if (!texture) return;
    const path = texture.webTexture ? webTexture(texture.webTexture) : imageUrl(pack, texture.path ?? texture.file);
    if (!textures.has(path)) textures.set(path, loadImage(path, priority));
    const image = textures.get(path);
    if (priority === 'high') image.fetchPriority = 'high';
    return image;
  }

  function drawSprite(ctx, pack, id, box) {
    if (!box) return false;
    const img = prepareSprite(pack, id);
    if (!available(img)) return false;
    ctx.drawImage(img, box.x, box.y, box.width, box.height);
    return true;
  }


  function drawEffect(ctx, id, x, y, w, h, opacity = 1) {
    ctx.save();
    ctx.globalAlpha *= clamp(opacity, 0, 1);
    const drawn = w > 0 && h > 0 && drawSprite(ctx, 'effects', id, { x, y, width: w, height: h });
    ctx.restore();
    return drawn;
  }

  function drawSpellFlash(ctx, x, y, size, opacity, color) {
    ctx.save();
    ctx.filter = 'drop-shadow(0 0 4px ' + color + ')';
    const drawn = drawEffect(ctx, 'spell-flash', x - size / 2, y - size / 2, size, size, opacity);
    ctx.restore();
    return drawn;
  }

  function drawClimbingVine(ctx, x, base, top) {
    if (base <= top) return true;
    if (!available(prepareSprite('effects', 'climbing-vine'))) return false;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 32, top, 64, base - top);
    ctx.clip();
    for (let y = base - 105; y > top - 105; y -= 97) drawEffect(ctx, 'climbing-vine', x - 19, y, 38, 105);
    ctx.restore();
    return true;
  }

  function drawBridge(ctx, item, left, right) {
    if (left >= right) return true;
    if (!available(prepareSprite('effects', 'vine-bridge'))) return false;
    for (let t = left; t < right; t += 36) {
      const end = Math.min(t + 36, right);
      ctx.save();
      const y = platformY(item, t), dy = platformY(item, end) - y;
      ctx.translate(t, y);
      ctx.rotate(Math.atan2(dy, end - t));
      drawEffect(ctx, 'vine-bridge', 0, -3, Math.hypot(end - t, dy) + .5, 20);
      ctx.restore();
    }
    return true;
  }

  function drawTorch(ctx, x, base, size) {
    const sway = reducedMotion ? 0 : Math.sin(renderTime * 15 + x) * 2;
    const pulse = 1 + sway * .025;
    glow(x, base - size * .52, size * 1.4, '#ffa96068');
    return drawEffect(ctx, 'flame', x - size * .31 + sway, base - size * pulse, size * .62, size * pulse);
  }

  function drawCaveIce(ctx, { asset, bounds }, progress) {
    const { x, y, width, height } = bounds;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + height * progress, width, height * (1 - progress));
    ctx.clip();
    ctx.filter = 'saturate(1.55) hue-rotate(-18deg) contrast(1.17) brightness(1.12)';
    drawSprite(ctx, 'ice', asset, bounds);
    ctx.filter = 'none';

    // Follow the rim and fractures of the ice sprite inside the melt clip.
    ctx.translate(x, y);
    ctx.scale(width / 50, height / 74);
    poly([[12, 8], [26, 18], [29, 35], [17, 48], [10, 63], [13, 35]], '#14567630');
    line([[4.8, 23], [6.9, 10], [12, 5], [20, 9], [28, 11], [39, 7], [45, 13]], '#e2fbffd4', 1.15);
    line([[7, 60], [12, 43], [20, 37], [26, 31], [32, 16]], '#baf0ffcc', 1);
    line([[12, 43], [13, 30], [11, 24]], '#c7f3ff96', .7);
    line([[27, 63], [35, 52], [43, 47], [46, 36]], '#d5f8ffb8', .95);
    ctx.restore();
  }

  function drawFissure(ctx, scene, f, bounds) {
    if (!drawSprite(ctx, 'volcano', 'open-fissure', bounds)) return false;
    const pulse = fissurePulse(scene, f);
    if (pulse === null) return true;

    ctx.save();
    ctx.translate(bounds.x, bounds.y);
    ctx.scale(bounds.width / 64, bounds.height / 14);
    const rim = [[17, 9.4], [22, 9.6], [26, 10.6], [34, 10.8], [40, 10.1], [46, 9.4], [48, 8.8]];
    line(rim, '#692a30ac', 3.4);
    line([[20, 8.1], [24, 8.8], [26, 10.6]], '#e15b37', .8);
    line([[40, 10.1], [42, 8.5], [45, 7.6]], '#e56a39', .8);
    const lava = ctx.createLinearGradient(17, 0, 48, 0);
    lava.addColorStop(0, '#bb472a');
    lava.addColorStop(.49, blend('#ffa249', '#ffeca7', pulse));
    lava.addColorStop(1, '#d9562e');
    line(rim, lava, 1.6 + .35 * pulse);

    if (f.kind === 'vent' && !reducedMotion) {
      for (let i = 0; i < 2; i++) {
        const rise = wrap(renderTime / 1.9 + f.x * .004 + i * .5, 1);
        ctx.fillStyle = `rgb(255 200 122 / ${.72 * Math.sin(rise * Math.PI) ** 2})`;
        ctx.fillRect(28 + i * 9 + (i ? -1 : 1) * rise * 2, 10 - rise * 13, 1.3, 1.5);
      }
    }
    ctx.restore();
    return true;
  }

  function drawDarkGate(ctx, scene) {
    if (scene.darkGate && scene.state.litAt === undefined) {
      return drawEffect(ctx, 'cavern-gate', scene.exit - 42, FLOOR - 151, 84, 151);
    }
    return true;
  }

  function drawRigging(ctx, scene) {
    if (!available(prepareSprite('effects', 'rope')) || !available(prepareSprite('effects', 'crossbeam'))) return false;
    const { left, right, final } = scene.ropes;
    const pose = ropePose(scene);
    const length = right - left;
    const a = { x: pose.x - length * Math.cos(pose.angle), y: pose.y - length * Math.sin(pose.angle) };
    const overhead = 144;
    drawEffect(ctx, 'crossbeam', left - 17, overhead - 6, length + 36, 12);
    function rope(x, endX, endY) {
      const dx = endX - x, dy = endY - overhead;
      ctx.save();
      ctx.translate(x, overhead);
      ctx.rotate(-Math.atan2(dx, dy));
      drawEffect(ctx, 'rope', -2, 0, 4, Math.hypot(dx, dy));
      ctx.restore();
    }
    if (final) {
      const x = left + 68;
      rope(x, scene.state.cut ? x + 1 : a.x + 69, scene.state.cut ? 174 : a.y + 3);
    } else {
      const { near, far, jammed } = scene.state;
      rope(left + 5, near ? left + 6 : a.x + 5, near ? 176 : a.y + 3);
      rope(right - 9, far || jammed ? right - 7 : pose.x - 9, far || jammed ? 175 : pose.y + 3);
    }
    if (!scene.state.surfaces.has('rope-bridge')) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(pose.angle);
      drawSprite(ctx, 'volcano', 'rope-deck', { x: 0, y: 0, width: length, height: 24 });
      ctx.restore();
    }
    return true;
  }

  function drawWeather(ctx, scene) {
    if (scene.id === 'i03' && scene.state.deflected < 2 && scene.time >= scene.state.calmUntil) {
      if (!available(prepareSprite('effects', 'blizzard'))) return false;
      const power = windPower(scene);
      for (let i = 0; i < 17; i++) {
        const x = wrap(i * 157 - (reducedMotion ? 0 : renderTime * (63 + power * 250)), scene.width + 125) - 125;
        const y = 40 + hash(i + 22) * 350;
        drawEffect(ctx, 'blizzard', x, y, 58 + power * 110, 11 + hash(i + 9) * 18, .35 + power * .45);
      }
    }
    if (scene.id === 'i14' && scene.state.rollStart !== undefined) {
      if (!available(prepareSprite('effects', 'avalanche'))) return false;
      const { rollStart, stopped, stoppedAt } = scene.state;
      const front = stopped ? 492 : scene.width - 32 - (scene.time - rollStart) * 464;
      if (stopped) drawEffect(ctx, 'snow-debris', 489, 384, 100, 42);
      const opacity = stopped ? 1 - (scene.time - stoppedAt) / .78 : 1;
      for (let i = 2; i >= 0; i--) {
        drawEffect(ctx, 'avalanche', front + i * 78, 260 + i * 12, 204, 165 - i * 12, opacity * (1 - i * .23));
      }
    }
    return true;
  }

  function prepareRoom(scene, priority) {
    const room = roomData.get(scene.id);
    if (!roomImages.has(scene.id)) roomImages.set(scene.id, loadImage(webTexture(room.texture), priority));
    const image = roomImages.get(scene.id);
    if (priority === 'high') image.fetchPriority = 'high';
    return image;
  }

  function prepareRoomSprites(scene, priority) {
    const pack = worldId(scene);
    const room = roomData.get(scene.id);
    const ids = new Set();
    for (const entry of [...(room.placements ?? []), ...room.platforms, ...room.objects]) {
      ids.add(entry.asset);
      ids.add(entry.hardenedAsset);
      ids.add(entry.openState?.asset);
      ids.add(entry.sealedAsset);
    }
    if (scene.id === 'j10') ids.add('moss-arch');
    if (pack === 'volcano') ids.add('cooled-lava');
    if (scene.id === 'v06') ids.add('open-fissure');
    for (const id of ids) prepareSprite(pack, id, priority);
    if (scene.ropes) {
      prepareSprite('effects', 'rope', priority);
      prepareSprite('effects', 'crossbeam', priority);
    }
    if (scene.darkGate) prepareSprite('effects', 'cavern-gate', priority);
    if (scene.id === 'i03') prepareSprite('effects', 'blizzard', priority);
    if (scene.id === 'i14') {
      prepareSprite('effects', 'avalanche', priority);
      prepareSprite('effects', 'snow-debris', priority);
    }
  }

  function loadScene(scene) {
    const current = prepareRoom(scene, 'high');
    prepareRoomSprites(scene, 'high');
    mage ??= loadImage(imageUrl('mage', data.mage.manifest.image), 'high');
    const next = levels[scene.index + 1];
    const previous = levels[scene.index - 1];
    for (const id of roomImages.keys()) {
      if (![scene.id, previous?.id, next?.id].includes(id)) roomImages.delete(id);
    }
    const preload = () => {
      if (scene !== stage()) return;
      if (next) {
        prepareRoom(next, 'low');
        prepareRoomSprites(next, 'low');
      }
      if (!scene.closedEntrance && previous?.world === scene.world) {
        prepareRoom(previous, 'low');
        prepareRoomSprites(previous, 'low');
      }
      for (const id of ['spell-flash', 'flame', 'steam', 'seedling', 'climbing-vine', 'vine-bridge', 'earth-wall', 'stone-wall']) {
        prepareSprite('effects', id, 'low');
      }
    };
    if (current.complete) preload();
    else {
      current.addEventListener('load', preload, { once: true });
      current.addEventListener('error', preload, { once: true });
    }
  }

  function surfaceMargin(scene, image) {
    const join = scene.surfaceJoin;
    if (!join) return;
    let margin = surfaceMargins.get(scene);
    if (margin) return margin;

    const top = scene.index === join.leftIndex;
    const neighbor = roomImages.get(levels[join.leftIndex + (top ? 1 : 0)].id);
    const height = join.rightY - join.leftY;
    if (!available(neighbor) || height <= 0 || height >= neighbor.naturalHeight) return;
    const width = image.naturalWidth;
    const depth = Math.min(64, image.naturalHeight);
    margin = document.createElement('canvas');
    margin.width = width;
    margin.height = height;
    const ctx = margin.getContext('2d');

    // Reflect a shallow strip beyond the source bounds to keep the projected sky and rock textured.
    ctx.save();
    ctx.translate(0, height);
    ctx.scale(1, -1);
    ctx.drawImage(image, 0, top ? 0 : image.naturalHeight - depth, width, depth, 0, 0, width, height);
    ctx.restore();
    if (!top) {
      if (scene.pit) {
        // Extend the ravine haze from above the crystals so the reflection cannot repeat them.
        const [pitStart, pitEnd] = scene.pit;
        const pitWidth = pitEnd - pitStart;
        ctx.drawImage(image, pitStart, join.rightY + 24, pitWidth, 16, pitStart, 0, pitWidth, height);
        const rimMist = ctx.createLinearGradient(0, 0, 0, 64);
        rimMist.addColorStop(0, '#56697c');
        rimMist.addColorStop(1, '#56697c00');
        ctx.fillStyle = rimMist;
        ctx.fillRect(pitStart, 0, pitWidth, Math.min(64, height));
      }
      const mist = ctx.createLinearGradient(0, 0, 0, height);
      mist.addColorStop(0, '#56697c00');
      mist.addColorStop(1, '#56697ccc');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, width, height);
    }

    // At the seam, continue the actual opposite rows. Taper towards our reflection and the source edge.
    const edgeWidth = Math.min(160, width, neighbor.naturalWidth);
    const edge = document.createElement('canvas');
    edge.width = edgeWidth;
    edge.height = height;
    const edgeContext = edge.getContext('2d');
    edgeContext.save();
    edgeContext.translate(edgeWidth, 0);
    edgeContext.scale(-1, 1);
    edgeContext.drawImage(neighbor, top ? 0 : neighbor.naturalWidth - edgeWidth, top ? 0 : neighbor.naturalHeight - height,
      edgeWidth, height, 0, 0, edgeWidth, height);
    edgeContext.restore();

    const mask = document.createElement('canvas');
    mask.width = edgeWidth;
    mask.height = height;
    const maskContext = mask.getContext('2d');
    const alpha = maskContext.createImageData(edgeWidth, height);
    for (let y = 0; y < height; y++) {
      const distance = top ? height - 1 - y : y;
      const band = Math.min(edgeWidth, 24 + (edgeWidth - 24) * Math.min(1, distance / 64));
      for (let offset = 0; offset < band; offset++) {
        const column = top ? edgeWidth - 1 - offset : offset;
        const weight = 1 - offset / band;
        alpha.data[(y * edgeWidth + column) * 4 + 3] = 255 * weight ** 2 * (3 - 2 * weight);
      }
    }
    maskContext.putImageData(alpha, 0, 0);
    edgeContext.globalCompositeOperation = 'destination-in';
    edgeContext.drawImage(mask, 0, 0);
    ctx.drawImage(edge, top ? width - edgeWidth : 0, 0);
    surfaceMargins.set(scene, margin);
    return margin;
  }

  function drawRoom(ctx, scene, offsetY) {
    const background = roomImages.get(scene.id);
    const backdropReady = available(background);
    // Both rooms must round their shared edge to the same canvas pixel.
    const { a: scale, e: origin } = ctx.getTransform();
    const left = Math.round(origin);
    const right = Math.round(origin + scene.width * scale);
    const x = (left - origin) / scale;
    const width = (right - left) / scale;
    if (backdropReady) {
      const margin = offsetY === 0 ? null : surfaceMargin(scene, background);
      if (margin) ctx.drawImage(margin, x, offsetY > 0 ? -margin.height : VIEW_H, width, margin.height);
      else if (offsetY > 0) ctx.drawImage(background, 0, 0, background.naturalWidth, 1, x, -offsetY, width, offsetY);
      ctx.drawImage(background, x, 0, width, VIEW_H);
      if (offsetY < 0 && (!margin || scene.pit)) {
        // Fade the ravine into its projection margin, or cover a room still waiting for its neighbour.
        const [mistStart, mistEnd] = margin ? scene.pit : [0, scene.width];
        const mistTop = VIEW_H - Math.min(64, -offsetY);
        const mist = ctx.createLinearGradient(0, mistTop, 0, VIEW_H);
        mist.addColorStop(0, '#56697c00');
        mist.addColorStop(1, '#56697c');
        ctx.fillStyle = mist;
        // Overlap the ravine margin so fractional projection cannot expose the crystal bases at the edge.
        ctx.fillRect(x + mistStart * width / scene.width, mistTop, (mistEnd - mistStart) * width / scene.width,
          VIEW_H - mistTop + (margin ? 2 : -offsetY));
      }
    } else {
      ctx.fillStyle = palettes[scene.chapter].sky[0];
      ctx.fillRect(x, -Math.max(0, offsetY), width, VIEW_H + Math.abs(offsetY));
    }
    const pack = worldId(scene);
    const room = roomData.get(scene.id);
    const place = (id, box) => drawSprite(ctx, pack, id, box);
    const placements = room.placements ?? [];
    const slot = id => placements.find(p => p.owner === id);
    const posts = placements.filter(p => p.asset === 'frost-stake');
    const postsReady = posts.length > 0 && posts.map(p => place(p.asset, p.bounds)).every(Boolean);
    const arch = scene.id === 'j10' && place('moss-arch', { x: 792, y: 144, width: 118, height: 123 });

    return {
      backdropReady,
      posts: postsReady,
      arch,
      drawRigging: () => drawRigging(ctx, scene),
      drawDarkGate: () => drawDarkGate(ctx, scene),
      drawWeather: () => drawWeather(ctx, scene),
      drawFire(fire) {
        if (!available(prepareSprite('effects', 'flame'))) return false;
        const age = scene.time - fire.born;
        const size = 27;
        const width = size * .62;
        const height = size + (readabilityPulse(elementHighlights.fire.period, age) - .5) * 1.2;
        ctx.save();
        ctx.globalAlpha *= clamp((fire.until - scene.time) / .8, 0, 1);
        groundFireGlow(fire);
        ctx.filter = elementHighlight('fire', age);
        const drawn = drawEffect(ctx, 'flame', fire.x - width / 2, fire.y - height, width, height);
        ctx.restore();
        return drawn;
      },
      drawSteam(column) {
        const fitWell = scene.id === 'i10' && column.id === 'steam-well';
        const height = column.y - column.top;
        const opacity = Math.min(.93, (column.until - scene.time) * 1.5);
        if (fitWell) return drawEffect(ctx, 'steam',
          column.x - column.width / 2, column.top, column.width, height, opacity);
        const drift = reducedMotion ? 0 : Math.sin(renderTime * 8 + column.x) * 4;
        return drawEffect(ctx, 'steam', column.x - column.width * .5 + drift,
          column.top - 11, column.width, height + 12, opacity);
      },
      drawJet(f) {
        const stone = scene.state.surfaces.get(f.id);
        if (scene.state.sealed.has(f.id)) return true;
        const bottom = f.y + 5;
        const lifting = stone && scene.time >= stone.riseAt && scene.time <= stone.riseAt + 1;
        const peak = stone ? Math.min(lifting ? Infinity : jetHeight(scene), bottom - stone.y) : jetHeight(scene);
        return place('lava-jet', { x: f.x - 19, y: bottom - peak, width: 38, height: peak });
      },
      drawGrowingVines() {
        const bridge = scene.bridge;
        if (bridge && !scene.state.surfaces.has(bridge.id)) {
          const length = bridge.w * ease(reaction(scene, bridge.target, bridge.el));
          if (!drawBridge(ctx, { x: bridge.x, y: FLOOR, w: bridge.w, arc: bridge.arc }, bridge.x, bridge.x + length)) return false;
        }
        const vine = scene.vine;
        if (vine && !scene.state.grown) {
          const growth = reaction(scene, vine.target, 'grass');
          return drawClimbingVine(ctx, vine.x, vine.base, vine.base - (vine.base - vine.top) * growth);
        }
        return true;
      },
      drawPlant(plant) {
        const progress = growthProgress(scene, plant);
        const burn = plant.burnAt === undefined ? 0 : clamp((scene.time - plant.burnAt) / .72, 0, 1);
        ctx.save();
        ctx.globalAlpha *= clamp((plant.until - scene.time) / .65, 0, 1) * (1 - burn * .65);
        if (plant.burnAt === undefined) ctx.filter = elementHighlight('grass', scene.time - plant.born);
        else if (burn) ctx.filter = 'saturate(' + (1 - burn) + ') brightness(' + (1 - burn * .65) + ')';
        let drawn;
        if (plant.kind === 'vine') drawn = drawClimbingVine(ctx, plant.x, plant.y, vineTip(scene, plant));
        else if (plant.kind === 'bridge') {
          const portion = plant.w * progress;
          const start = plant.fromRight ? plant.x1 + plant.w - portion : plant.x1;
          drawn = drawBridge(ctx, { x: plant.x1, y: plant.y, w: plant.w, arc: plant.arc }, start, start + portion);
        } else drawn = drawEffect(ctx, 'seedling', plant.x - 16, plant.y - 29 * progress, 32, 29 * progress);
        ctx.restore();
        if (drawn && burn) drawTorch(ctx, plant.x, plant.y, 24 * (1 - burn * .6));
        return drawn;
      },
      drawResidue(item) {
        const opacity = Math.min(1, (item.until - scene.time) / .65);
        if (item.kind === 'crumbles') {
          const age = scene.time - item.born;
          for (let i = 0; i < 8; i++) {
            const x = item.x + hash(i) * item.w + (hash(i + 17) - .5) * age * 50;
            const y = item.y + age * age * (115 + 185 * hash(i + 5));
            drawEffect(ctx, 'ash', x, y, 13, 6, opacity);
          }
          return true;
        }
        return drawEffect(ctx, item.kind === 'mud' ? 'meltwater' : 'ash', item.x, item.y - 5, item.w, 8, opacity);
      },
      drawFeature(f) {
        const object = room.objects.find(item => item.id === f.id);
        const position = slot(f.id);
        const state = scene.state;
        switch (f.kind) {
          case 'bramble': {
            if (!f.available(scene)) return true;
            const h = f.height * (1 - reaction(scene, f.id, 'fire') * .6);
            return place(object?.asset, { x: f.x - f.w / 2, y: FLOOR - h, width: f.w, height: h });
          }
          case 'gem':
            if (treasures.has(scene.world)) return true;
            return place(object?.asset, position?.bounds ?? { x: f.x - 26, y: f.y - 26, width: 52, height: 52 });
          case 'drift': {
            if (state.melted) return drawEffect(ctx, 'meltwater', f.x - 44, FLOOR - 5, 88, 8);
            const [bounds] = scene.blocks(scene);
            return place(position.asset, { x: bounds.x, y: bounds.y, width: bounds.w, height: bounds.h });
          }
          case 'gate':
            if (scene.id === 'i05' && f.id === 'cave-entry') {
              const ice = slot('cave-entry-ice');
              // Draw an entire state or let the procedural fallback draw it.
              if (!available(prepareSprite(pack, position?.asset)) ||
                  (!state.open && !available(prepareSprite(pack, ice?.asset)))) return false;
              if (!state.open) {
                drawCaveIce(ctx, ice, reaction(scene, f.id, 'fire'));
              }
              // The stone surround covers the rim of the ice, including while it melts.
              return place(position.asset, position.bounds);
            }
            if (state.open) return place(object.openState.asset, object.openState.bounds);
            if (reaction(scene, f.id, 'fire') > .04) {
              const bounds = position.bounds;
              const h = bounds.height * (1 - reaction(scene, f.id, 'fire') * .7);
              place(object.openState.asset, object.openState.bounds);
              return place(position.asset, { ...bounds, y: FLOOR - h, height: h });
            }
            break;
          case 'icicles': {
            if (state.melted) return drawEffect(ctx, 'meltwater', f.x - 44, FLOOR - 5, 88, 8);
            return place(position.asset, icicleSpriteBounds(scene, f, position.bounds));
          }
          case 'windWall':
          case 'snowWall': {
            const building = channel?.s === scene && channel.target.id === f.id ? channel : null;
            if (!building || state.surfaces.has(f.id)) return true;
            const h = 88 * (.08 + ease(building.t) * .92);
            return drawEffect(ctx, 'earth-wall', building.target.x - 33, FLOOR - h, 66, h);
          }
          case 'post':
            return true;
          case 'torch':
            if (state[f.id] && !drawTorch(ctx, f.x, position.bounds.y + 12, 35)) return false;
            break;
          case 'well':
            if (state.heated) glow(f.x, f.y, 35, '#ffab5d88');
            break;
          case 'vent':
            if (scene.world === 'jungle') return place(object?.asset, { x: f.x - 34, y: f.y - 16, width: 68, height: 21 });
            if (pack === 'volcano' && position?.asset === 'open-fissure') {
              return drawFissure(ctx, scene, f, position.bounds);
            }
            break;
          case 'jet':
            if (state.sealed.has(f.id)) return place(object.sealedAsset, object.sealedBounds);
            // The animated column is drawn by the game at its current pressure.
            return drawFissure(ctx, scene, f, { x: f.x - 22, y: f.y - 5, width: 44, height: 14 });
        }
        return !!position && place(position.asset, position.bounds);
      },
      drawPlatform(item) {
        if (item.id === 'rope-bridge') {
          const deck = slot(item.id);
          if (!deck) return false;
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(Math.atan2(item.ramp || 0, item.w));
          const drawn = place(deck.asset, { x: 0, y: 0, width: Math.hypot(item.w, item.ramp || 0), height: deck.bounds.height });
          ctx.restore();
          return drawn;
        }
        const platform = room.platforms.find(p => p.id === item.id);
        const placement = slot(item.id);
        const box = { x: item.x, y: item.y, width: item.w, height: placement?.bounds.height ?? item.h };
        if (item.kind === 'earthWall') {
          const shape = earthWallShape(scene, item);
          const height = shape.h * ease(clamp((scene.time - item.born) / .2, 0, 1));
          ctx.save();
          ctx.filter = earthWallHighlight(scene, item);
          const drawn = drawEffect(ctx, 'earth-wall', shape.x, item.base - height, shape.w, height,
            Math.min(1, (item.until - scene.time) / .6));
          ctx.restore();
          return drawn;
        }
        if (item.kind === 'vineBridge') {
          return scene.state.plants.has(item.id) || drawBridge(ctx, item, item.x, item.x + item.w);
        }
        if (item.kind === 'looseEarth' && !platform) return drawEffect(ctx, 'earth-wall', item.x, item.y, item.w, item.h);
        if (item.kind === 'hardenedStone' && !platform?.hardenedAsset) return drawEffect(ctx, 'stone-wall', item.x, item.y, item.w, item.h);
        if (item.kind === 'magmaStone') return place('cooled-lava', { ...box, height: 24 });
        if (item.kind === 'hardenedStone' && platform?.hardenedAsset) return place(platform.hardenedAsset, box);
        return place(placement?.asset ?? platform?.asset, box);
      }
    };
  }

  function drawMage(ctx, player, wand, casting, respawning, time) {
    if (!available(mage)) return false;
    const moving = Math.abs(player.vx) > 20;
    const pose = casting ? 'cast-right'
      : player.climbing || !player.grounded ? 'walk-right'
      : moving && (reducedMotion || Math.sin(time * 16) > 0) ? 'run-right'
      : moving ? 'walk-right' : 'idle-side-right';
    const { frame, pivot } = data.mage.manifest.frames[pose];
    const scale = .57;
    ctx.save();
    ctx.translate(player.x, player.y + (moving && player.grounded ? wand.bob : 0));
    ctx.scale(wand.facing, 1);
    ctx.imageSmoothingEnabled = false;
    if (respawning) ctx.globalAlpha = .55;
    ctx.drawImage(mage, frame.x, frame.y, frame.w, frame.h,
      -pivot.x * scale, -pivot.y * scale, frame.w * scale, frame.h * scale);
    ctx.restore();
    return true;
  }

  function pngProperty(el, name, pack, file) {
    el.style.setProperty(name, 'url("' + imageUrl(pack, file) + '")');
  }

  function attachStates(el, pack, states) {
    for (const [name, texture] of Object.entries(states)) pngProperty(el, '--' + name, pack, texture.file);
  }

  function attachIcon(el, icon) {
    let iconNode = el.querySelector('img');
    if (!iconNode) {
      iconNode = node('img', '');
      iconNode.alt = '';
      el.prepend(iconNode);
    }
    iconNode.src = imageUrl('game', data.game.manifest.icons[icon].file);
  }

  function buildControls(buttons) {
    for (const id of data.game.manifest.elements.order) {
      const info = data.game.manifest.elements.slots[id];
      const button = node('button', 'element');
      button.type = 'button';
      button.dataset.element = id;
      button.title = info.label + ' (' + info.key + ')';
      button.setAttribute('aria-keyshortcuts', info.key);
      const gem = node('span', 'element-gem');
      gem.setAttribute('aria-hidden', 'true');
      pngProperty(gem, '--gem', 'game', info.states.default.file);
      const key = node('kbd', '', info.key);
      key.setAttribute('aria-hidden', 'true');
      button.append(gem, key);
      button.style.setProperty('--element-color', info.accent);
      button.addEventListener('click', event => { arm(id, event); focusGame(); });
      get('elements').append(button);
      buttons.set(id, button);
    }
  }

  function updateActiveElement(id) {
    const info = data.game.manifest.elements.slots[id];
    get('active-element').textContent = info.label;
    get('elements').style.setProperty('--active-element-color', info.accent);
  }

  function updateRoom(scene) {
    const id = worldId(scene);
    const room = roomData.get(scene.id);
    const background = data.game.manifest.backgrounds[id];
    get('view').dataset.room = room.id;
    get('view').style.setProperty('--accent', background.accent);
    get('view').style.setProperty('--hud-background', 'url("' + webTexture(background.webTexture) + '")');
    get('view').style.setProperty('--room-art', 'url("' + webTexture(room.texture) + '")');
    get('world-icon').src = imageUrl('game', data.game.manifest.icons[id].file);
    get('scene-region').textContent = worldsById.get(id).name;
    get('scene-title').textContent = room.name;
    get('scene-number').textContent = pad(room.number);
    get('hint-open').hidden = !room.designCue;
    if (get('home').hidden) loadScene(scene);
  }

  function showMap(id) {
    const theme = data.game.manifest.backgrounds;
    get('map').style.setProperty('--accent', theme[id ?? worldId(stage())].accent);
    const list = get('map-levels');
    list.replaceChildren();
    get('map-back').hidden = !id;
    get('map-title').textContent = id ? worldsById.get(id).name : data.game.manifest.levelMap.title;
    const choices = id ? worldsById.get(id).levels : data.levels.worlds;
    for (const choice of choices) {
      const button = node('button', id ? 'room-row' : 'world-row');
      button.type = 'button';
      if (id) {
        const scene = levels.find(s => s.id === choice.id);
        button.dataset.level = choice.id;
        button.append(node('span', 'map-num', pad(choice.number)), node('span', '', choice.name));
        if (stage().id === scene.id) button.setAttribute('aria-current', 'step');
        if (cleared.has(scene.index)) {
          const check = node('span', 'map-check', '✓');
          check.setAttribute('aria-label', 'Cleared');
          button.append(check);
        }
        button.addEventListener('click', event => selectLevel(scene.index, event));
      } else {
        button.dataset.world = choice.id;
        button.style.setProperty('--world-accent', theme[choice.id].accent);
        attachIcon(button, choice.id);
        button.append(node('span', 'world-name', choice.name), node('span', 'world-count', choice.levels.length + ' rooms'));
        if (worldId(stage()) === choice.id) button.setAttribute('aria-current', 'true');
        button.addEventListener('click', event => {
          showMap(choice.id);
          playUiClick(event);
        });
      }
      list.append(button);
    }
    (list.querySelector('[aria-current]') ?? list.firstElementChild)?.focus();
  }

  function openHint(scene, event) {
    const room = roomData.get(scene.id);
    if (!room.designCue) return;
    get('hint-subtitle').textContent = pad(room.number) + ' · ' + room.name;
    get('hint-copy').textContent = room.designCue;
    openDialog(hintDialog, event);
  }

  function renderGuide() {
    const copy = data.home.copy;
    const panel = get('guide-copy');
    panel.append(node('h3', '', copy.story.title));
    for (const paragraph of copy.story.paragraphs) panel.append(node('p', '', paragraph));
    panel.append(node('h3', '', copy.controls.title));
    const entries = node('dl', '');
    for (const entry of copy.controls.entries) entries.append(node('dt', '', entry.input), node('dd', '', entry.action));
    panel.append(entries, node('p', '', copy.controls.touch));
  }

  function setupAudioSettings(activateAudio) {
    const openers = [get('home-audio'), get('audio-open')];
    if (!audio) {
      for (const button of openers) button.hidden = true;
      return;
    }
    const music = get('audio-music');
    const effects = get('audio-effects');
    const mute = get('audio-mute');

    function showVolume(input, volume) {
      const percent = Math.round(volume * 100);
      input.value = percent;
      input.setAttribute('aria-valuetext', percent + '%');
      get(input.id + '-value').textContent = percent + '%';
    }

    function showNote(input, message) {
      const note = get(input.id + '-note');
      note.textContent = message;
      note.hidden = !message;
    }

    function refresh() {
      const { bgmVolume, sfxVolume, muted } = audio.getPreferences();
      showVolume(music, bgmVolume);
      showVolume(effects, sfxVolume);
      mute.checked = muted;
    }

    function refreshNotes() {
      const support = audio.getVolumeSupport();
      let musicNote = '';
      if (!support.hasBgm) musicNote = 'Background music is unavailable in this build. You can still set a music preference.';
      else if (!support.bgmVolumeAdjustable) musicNote = 'Use your device volume for music. Mute and 0% still work.';
      showNote(music, musicNote);
      let effectsNote = '';
      if (!support.mediaVolumeAdjustable) effectsNote = support.sfxUsesWebAudio
        ? 'If sound effects use media playback, use your device volume. Mute and 0% still work.'
        : 'Use your device volume for sound effects. Mute and 0% still work.';
      showNote(effects, effectsNote);
    }

    for (const button of openers) button.addEventListener('click', event => {
      const playback = activateAudio(event);
      refresh();
      refreshNotes();
      openDialog(audioSettingsDialog, event);
      void playback?.then(() => { if (audioSettingsDialog.open) refreshNotes(); });
    });
    music.addEventListener('input', () => {
      audio.setBgmVolume(Number(music.value) / 100);
      refresh();
    });
    effects.addEventListener('input', () => {
      audio.setSfxVolume(Number(effects.value) / 100);
      refresh();
    });
    mute.addEventListener('change', () => {
      audio.setMuted(mute.checked);
      refresh();
    });
    get('audio-reset').addEventListener('click', () => {
      audio.resetPreferences();
      refresh();
    });
    audioSettingsDialog.addEventListener('close', () => {
      if (!get('home').hidden && !dialogs.some(dialog => dialog.open)) get('home-audio').focus({ preventScroll: true });
    });
  }

  function init() {
    const home = data.home.manifest;
    const game = data.game.manifest;
    const homeView = get('home');
    homeView.style.setProperty('--home-art', 'url("' + webTexture(home.background.webTexture) + '")');
    get('wordmark').src = imageUrl('home', home.wordmark.file);
    get('element-strip').src = imageUrl('home', home.elementStrip.file);
    attachStates(get('start'), 'home', home.buttons.start.states);
    attachStates(get('home-guide'), 'home', home.buttons.guide.states);
    get('map-back').textContent = game.levelMap.backLabel;
    get('map-back').addEventListener('click', event => {
      showMap();
      playUiClick(event);
    });
    attachIcon(get('map-open'), 'map');
    attachIcon(get('retry'), 'retry');
    get('win').addEventListener('toggle', event => {
      if (event.newState !== 'open') return;
      get('win-gem').src = imageUrl('volcano', worldSprites.get('volcano').get('ember-treasure').path);
    });
    renderGuide();

    const fullscreen = get('fullscreen');
    if (document.fullscreenEnabled) {
      const refreshFullscreen = () => {
        const full = !!document.fullscreenElement;
        const label = full ? 'Exit fullscreen' : 'Fullscreen';
        fullscreen.title = label;
        fullscreen.setAttribute('aria-label', label);
        attachIcon(fullscreen, full ? 'exitFullscreen' : 'fullscreen');
      };
      fullscreen.hidden = false;
      refreshFullscreen();
      document.addEventListener('fullscreenchange', refreshFullscreen);
      fullscreen.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
        } catch {
          say('Fullscreen is unavailable in this browser.', 'info');
        }
      });
    }
    paused = true;
    arm(game.elements.initialSelection);
    function activateAudio(event) {
      if (audio?.unlock(event)) return audio.startBgm();
    }
    setupAudioSettings(activateAudio);
    get('start').addEventListener('click', event => {
      void activateAudio(event);
      homeView.hidden = true;
      get('play').hidden = false;
      loadScene(stage());
      paused = false;
      resizeCanvas();
      playUiClick(event);
      if (!playCinematic('opening')) focusGame();
    });
    get('home-guide').addEventListener('click', event => {
      void activateAudio(event);
      openDialog(guideDialog, event);
    });
    guideDialog.addEventListener('close', () => {
      if (!homeView.hidden) get('home-guide').focus();
    });
  }

  const notices = new Map(Object.entries({
    '踏石': 'Lava stone',
    '热气从地面升了起来。': 'Steam rises from the ground.',
    '藤蔓攀住了两岸。': 'The vines have reached both banks.',
    '前方有雪崩。不用土筑墙、用火加固，继续走会被砸死。': 'Avalanche ahead. Raise a wall with Earth and harden it with Fire.',
    '挡雪墙拦住了雪崩。': 'The wall stopped the avalanche.',
    '被雪崩砸中了，回到本关起点。': 'Caught in the avalanche. Returning to the checkpoint.',
    '木桥落稳了。': 'The bridge is in place.',
    '雪堆融化了。': 'The snowdrift melted.',
    '挡住了第一阵风。': 'The first gust was blocked.',
    '第二阵风停了。': 'The second gust has stopped.',
    '洞门的冰层融化了。': 'The ice over the cave entrance melted.',
    '冰锥化成了水。': 'The icicles melted.',
    '被掉落的冰锥砸中了，回到本关起点。': 'Hit by falling icicles. Returning to the checkpoint.',
    '火光照亮了冰洞。': 'The torch lights the cavern.',
    '藤蔓爬到了冰壁顶端。': 'The vine reached the top of the ice wall.',
    '井口开始发热。': 'The well is heating up.',
    '热气从井口升了起来。': 'Steam rises from the well.',
    '左岸长出了幼芽。': 'A seedling sprouted on the near bank.',
    '挡雪墙立起来了。': 'The earth wall is ready.',
    '凝固的岩浆沿着岩壁滑落。': 'The cooled lava slides down the cliff.',
    '凝固的岩浆浮在熔岩表面。': 'The cooled lava floats on the surface.',
    '近绳断了，桥板的近端落在左岸。': 'The near end of the bridge dropped to the left bank.',
    '桥卡住了。按 R 重试。': 'The bridge jammed. Press R to retry.',
    '喷口重新打开了。': 'The vent reopened.',
    '喷口被堵住，其他喷口的喷流变强了。': 'The vent is sealed. The other jets are stronger.',
    '堵口的泥土被水冲散了。': 'Water washed away the plug.',
    '喷口上凝出了一块岩石。': 'A stepping stone formed above the vent.',
    '踏石浮在岩浆上。': 'A stepping stone floats on the lava.',
    '草木被火点燃了。': 'The vegetation caught fire.',
    '松土烧成了坚实的石头。': 'Fire hardened the earth into stone.',
    '水遇到火，变成了上升的蒸汽。': 'Water meets fire and turns to steam.',
    '松土被水冲散了。': 'Water washed away the loose earth.',
    '按 1–4 选择要释放的元素。': 'Press 1–4 to choose an element.',
    '获得丛林宝物': 'Jungle treasure found.',
    '获得雪山宝物': 'Ice treasure found.',
    '进入冰洞。': 'Entering the ice cavern.',
    '借蒸汽回到了雪原地面。': 'Back on the snowy ridge.',
    '进入火山世界。': 'Entering the volcano.',
    '冰洞出口还关着。': 'The cavern exit is still sealed.',
    '回到本关起点。': 'Back at the checkpoint.',
    '踩进荆棘了，回到本关起点。': 'Caught in the brambles. Returning to the checkpoint.',
    '落进岩浆了，回到本关起点。': 'Fell into lava. Returning to the checkpoint.',
    '掉下去了，回到本关起点。': 'Fell into the chasm. Returning to the checkpoint.',
    '碰到喷发的岩浆了，回到本关起点。': 'Hit by a lava jet. Returning to the checkpoint.',
    '已回到本关起点。': 'Room restarted.'
  }));

  window.ElementalJourneyWeb = {
    audio, playSfx, playInputSound, playUiClick,
    cinematics,
    atHome: () => !get('home').hidden,
    worldStart: scene => worldStarts.get(worldId(scene)),
    worldEnd: scene => worldStarts.get(worldId(scene)) + data[worldId(scene)].world.width,
    applyGeometry(scene) {
      const room = roomData.get(scene.id);
      scene.ground = room.collision.ground.map(({ x, y, width, solid }) => solid ? [x, y, width, solid] : [x, y, width]);
      if (room.collision.solids) {
        scene.solidBlocks = room.collision.solids.map(({ x, y, width: w, height: h, closedEntrance }) => {
          const block = { x, y, w, h };
          if (closedEntrance) {
            scene.closedEntrance = block;
            scene.spawn = room.spawn;
          }
          return block;
        });
      }
      if (room.exit.surfaceJoin) scene.surfaceExit = room.exit.next;
      if (scene.vine && room.vine) scene.vine = { ...scene.vine, ...room.vine };
      if (scene.id === 'i06') {
        const object = room.objects.find(item => item.id === 'icicles');
        const feature = scene.features.find(item => item.id === object.id);
        const { bounds } = room.placements.find(item => item.owner === object.id);
        feature.autoRange = object.autoRange;
        feature.icicleShape = { ...object.pointerShape, bounds };
      }
      if (scene.id === 'i10') {
        scene.wellLift = room.objects.find(item => item.id === 'steam-well').activatedLift;
      }
    },
    drawDarkGate,
    spellFlash: drawSpellFlash,
    drawRoom, drawMage, buildControls, updateActiveElement, updateRoom, openHint, init,
    openMap: event => { openDialog(mapDialog, event); showMap(); },
    elementLabel: id => data.game.manifest.elements.slots[id].label,
    message: text => notices.get(text) ?? text
  };
})();
