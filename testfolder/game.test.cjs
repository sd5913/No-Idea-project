const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { createContext, Script, runInContext } = require('node:vm');

const script = readFileSync(join(__dirname, '../web-game/engine.js'), 'utf8');
const canvasSetup = script.indexOf("const canvas = document.querySelector('#game');");
assert.ok(canvasSetup > 0, '整合版应在模拟逻辑后初始化画布');
const simulation = new Script(script.slice(0, canvasSetup), {
  filename: 'web-game/engine.js (simulation)',
});
const frontend = new Script(readFileSync(join(__dirname, '../web-game/game.js'), 'utf8'), {
  filename: 'web-game/game.js',
});

function newGame({ formal = false, recordSounds = false } = {}) {
  const context = createContext({ assert });
  if (formal) {
    const readAsset = (...parts) => JSON.parse(readFileSync(join(__dirname, '../assets', ...parts), 'utf8'));
    const data = {};
    for (const pack of readAsset('catalog.json').packages) {
      if (pack.world) data[pack.id] = { world: readAsset(pack.directory, pack.world), manifest: readAsset(pack.directory, pack.manifest) };
      if (pack.id === 'effects') data.effects = { manifest: readAsset(pack.directory, pack.manifest) };
      if (pack.levels) data.levels = readAsset(pack.directory, pack.levels);
    }
    // Load the same world data and collision adapter as the offline browser build.
    context.document = { getElementById: () => ({ textContent: JSON.stringify(data) }) };
    context.window = context;
    if (recordSounds) runInContext(`
      const soundIds = [];
      const loopEvents = [];
      globalThis.createElementalJourneyAudio = () => ({
        unlock: () => true,
        playSfx: id => soundIds.push(id),
        startLoop: (id, identity, volume) => loopEvents.push(['start', id, identity, volume]),
        stopLoop: identity => loopEvents.push(['stop', identity]),
      });
    `, context);
    frontend.runInContext(context);
  }
  simulation.runInContext(context);
  runInContext(`
    function enter(id) {
      const index = levels.findIndex(level => level.id === id);
      assert.ok(index >= 0, '找不到测试关卡 ' + id);
      placePlayer(index);
      return stage();
    }

    function ticks(count) {
      for (let tick = 0; tick < count; tick++) advance(STEP);
    }

    function cast(element, count, point = null) {
      arm(element);
      assert.ok(startCast(point), '应开始施法');
      ticks(count);
      stopCast();
    }

    function castFeature(s, element, id) {
      arm(element);
      const target = worldTargets(s).find(item => item.id === id && item.accepts.includes(element));
      assert.ok(target, id);
      const point = castAim(s, target);
      assert.ok(startCast({ x: s.start + point.x, y: point.y }), id);
      assert.equal(channel.target.id, id);
      ticks(Math.ceil(channel.duration / STEP) + 1);
      stopCast();
    }

    function walkUntil(key, done) {
      keys.add(key);
      for (let tick = 0; tick < 600 && !done(); tick++) advance(STEP);
      keys.delete(key);
      assert.ok(done(), '未到达目标站位');
    }

    function rideSteamShaft() {
      const s = enter('i10');
      walkUntil('d', () => player.x - s.start >= 395);
      ticks(18);
      cast('fire', 100);
      cast('water', 78);
      ticks(135);
      assert.equal(player.y, 136);
      return s;
    }
  `, context);
  return code => runInContext(code, context);
}

test('四元素施法过程静默，仅实际自由施法结果发声', () => {
  newGame({ formal: true, recordSounds: true })(`
    enter('j03');
    assert.equal(startCast(), false);
    assert.equal(castHeld, true);
    stopCast();
    for (const [element, kind, sound, castEffect] of [
      ['fire', 'groundElement', ['SFX_18'], s => s.state.fires.size === 1],
      ['water', 'air', [], s => s.state.lifts.size === 0],
      ['earth', 'groundElement', ['SFX_20'], s => [...s.state.surfaces.values()].some(item => item.kind === 'earthWall')],
      ['grass', 'groundElement', ['SFX_19'], s => s.state.plants.size === 1],
    ]) {
      const s = enter('j03');
      arm(element);
      assert.equal(startCast({ x: s.start + 160, y: FLOOR - 6 }), true);
      assert.equal(channel.target.kind, kind, element);
      const durationTicks = Math.ceil(channel.duration / STEP) + 1;
      assert.equal(startCast(), false);
      ticks(8);
      assert.ok(channel && channel.t > 0, element);
      assert.deepEqual(soundIds, [], element);
      assert.deepEqual(loopEvents, [], element);
      ticks(durationTicks);
      assert.equal(channel, null, element);
      assert.ok(effects.some(effect => effect.el === element) && castEffect(s), element);
      assert.deepEqual(soundIds.splice(0), sound, element);
      assert.deepEqual(loopEvents, [], element);
      stopCast();
    }
    paused = true;
    assert.equal(startCast(), false);
    paused = false;
    checkpointDelay = gameTime + .44;
    assert.equal(startCast(), false);
    checkpointDelay = 0;
    finished = true;
    assert.equal(startCast(), false);
    assert.equal(channel, null);
    assert.deepEqual(soundIds, []);
    assert.deepEqual(loopEvents, []);
  `);
});

test('枯藤烧毁时发声一次，施法开始和按住不触发音效', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('j01');
    player.x = s.start + 193;
    arm('fire');
    assert.equal(startCast(), true);
    assert.equal(channel.target.id, 'thicket');
    assert.deepEqual(soundIds, []);
    ticks(35);
    assert.ok(reaction(s, 'thicket', 'fire') > 0 && !s.state.burned.has('thicket'));
    assert.equal(startCast(), false);
    assert.deepEqual(soundIds, []);
    assert.deepEqual(loopEvents, []);
    ticks(100);
    assert.ok(s.state.burned.has('thicket'));
    assert.equal(reaction(s, 'thicket', 'fire'), 1);
    assert.equal(channel, null);
    assert.equal(castHeld, true);
    assert.equal(startCast(), false);
    stopCast();
    ticks(60);
    assert.deepEqual(soundIds, ['SFX_18']);
    assert.deepEqual(loopEvents, []);
  `);
});

test('短按松手保留反应进度，续施完成时发声', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('j01');
    player.x = s.start + 193;
    arm('fire');
    assert.equal(startCast(), true);
    ticks(8);
    const progress = reaction(s, 'thicket', 'fire');
    assert.ok(progress > 0);
    stopCast();
    ticks(25);
    assert.equal(reaction(s, 'thicket', 'fire'), progress);
    assert.equal(startCast(), true);
    assert.equal(channel.t, progress);
    stopCast();
    assert.deepEqual(soundIds, []);

    s.state.work.set('thicket:fire', .98);
    assert.equal(startCast(), true);
    ticks(14);
    assert.ok(s.state.burned.has('thicket'));
    assert.equal(channel, null);
    assert.deepEqual(soundIds, ['SFX_18']);
    assert.deepEqual(loopEvents, []);
  `);
});

test('施法仍会在松手、切换元素、目标失效和超距时结束', () => {
  newGame({ formal: true, recordSounds: true })(`
    const gesture = { isTrusted: true };
    for (const [label, cancel, held, approvedSounds = []] of [
      ['release', stopCast, false],
      ['switch', () => { arm('water', gesture); arm('water', gesture); }, true, ['SFX_02']],
      ['invalid', s => { s.state.burned.add('thicket'); ticks(1); }, true],
      ['range', s => { player.x = s.start + 18; ticks(1); }, true],
    ]) {
      const s = enter('j01');
      player.x = s.start + 193;
      arm('fire');
      assert.equal(startCast(), true, label);
      ticks(20);
      const progress = reaction(s, 'thicket', 'fire');
      cancel(s);
      assert.equal(channel, null, label);
      assert.equal(castHeld, held, label);
      if (held) assert.equal(startCast(), false, label);
      stopCast();
      ticks(25);
      assert.equal(reaction(s, 'thicket', 'fire'), progress, label);
      assert.deepEqual(soundIds.splice(0), approvedSounds, label);
      assert.deepEqual(loopEvents, [], label);
    }
  `);
});

test('失败、复位、换房和胜利会结束施法并仅触发获准的音效', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const [cancel, sounds] of [
      [() => fail('test'), ['SFX_12']],
      [() => placePlayer(levelIndex), []],
      [() => crossRoom(levelIndex + 1), []],
      [finishJourney, ['SFX_14']],
    ]) {
      enter('j01');
      arm('water');
      assert.ok(startCast());
      ticks(20);
      cancel();
      assert.equal(channel, null);
      assert.equal(castHeld, false);
      assert.deepEqual(soundIds.splice(0), sounds);
      assert.deepEqual(loopEvents, []);
    }
  `);
});

test('地火、草木和土墙续时静默，角色占位时拒绝立墙', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const [element, collection, id] of [
      ['fire', 'fires', 'SFX_18'], ['grass', 'plants', 'SFX_19'], ['earth', 'surfaces', 'SFX_20'],
    ]) {
      const s = enter('j03');
      const point = { x: s.start + 160, y: FLOOR };
      cast(element, 115, point);
      const objects = s.state[collection];
      assert.equal(objects.size, 1, element);
      const [key, original] = [...objects][0];
      cast(element, 115, point);
      assert.equal(objects.size, 1, element);
      assert.ok(objects.get(key).until > original.until, element);
      assert.deepEqual(soundIds.splice(0), [id], element);
    }
    const s = enter('j03');
    cast('earth', 115, { x: s.start + 100, y: FLOOR });
    assert.equal(s.state.surfaces.size, 0);
    assert.deepEqual(soundIds, []);
  `);
});

test('雪堆、冰门与冰锥只在完全融开时播放融冰声', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const [room, target, localX, flag] of [
      ['i01', 'mound', 210, 'melted'], ['i05', 'cave-entry', 390, 'open'], ['i06', 'icicles', 230, 'melted'],
    ]) {
      const s = enter(room);
      player.x = s.start + localX;
      arm('fire');
      assert.ok(startCast(), room);
      assert.equal(channel.target.id, target, room);
      ticks(60);
      assert.ok(!s.state[flag], room);
      assert.deepEqual(soundIds, [], room);
      ticks(150);
      assert.ok(s.state[flag], room);
      assert.ok(!worldTargets(s).some(item => item.id === target), room);
      stopCast();
      cast('water', 80, { x: player.x, y: player.y - 250 });
      assert.deepEqual(soundIds.splice(0), ['SFX_17'], room);
    }
  `);
});

test('播种、搭桥与点燃分别反馈，藤桥续时及销毁静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('j05');
    player.x = s.start + 150;
    cast('grass', 90, { x: s.start + 222, y: FLOOR });
    cast('water', 75);
    const bridge = s.state.plants.get('spanning-vine');
    assert.ok(bridge);
    const firstExpiry = bridge.until;
    cast('water', 75);
    ticks(120);
    assert.equal(s.state.plants.get('spanning-vine'), bridge);
    assert.ok(bridge.until > firstExpiry);
    assert.deepEqual(soundIds, ['SFX_19', 'SFX_19']);
    castFeature(s, 'fire', 'spanning-vine');
    assert.ok(bridge.burnAt !== undefined);
    ticks(110);
    assert.ok(!s.state.surfaces.has('spanning-vine'));
    assert.deepEqual(soundIds, ['SFX_19', 'SFX_19', 'SFX_18']);
  `);
});

test('挡风和雪崩反馈只在各自的状态改变时发生', () => {
  newGame({ formal: true, recordSounds: true })(`
    const gust = enter('i03');
    cast('earth', 100);
    assert.equal(gust.state.deflected, 1);
    assert.deepEqual(soundIds, ['SFX_20']);
    ticks(260);
    cast('earth', 100);
    assert.equal(gust.state.deflected, 2);
    assert.deepEqual(soundIds.splice(0), ['SFX_20', 'SFX_10']);

    const slope = enter('i14');
    player.x = slope.start + 240;
    cast('earth', 115);
    cast('fire', 100);
    assert.ok(slope.state.reinforced && !slope.state.stopped);
    assert.deepEqual(soundIds, ['SFX_20', 'SFX_21']);
    ticks(130);
    assert.ok(slope.state.stopped);
    assert.deepEqual(soundIds, ['SFX_20', 'SFX_21', 'SFX_10']);
  `);
});

test('绳索烧断只播点燃声，桥实际落稳才播通用反馈', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('v03');
    player.x = s.start + 240;
    castFeature(s, 'fire', 'near-rope');
    castFeature(s, 'fire', 'far-rope');
    assert.ok(!s.state.bridgeDown);
    assert.deepEqual(soundIds, ['SFX_18', 'SFX_18']);
    ticks(125);
    assert.ok(s.state.bridgeDown);
    assert.deepEqual(soundIds, ['SFX_18', 'SFX_18', 'SFX_10']);
  `);
});

test('松土硬化和水冲散各发声一次，硬化后的无效施法及自然到期静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const creek = enter('j02');
    player.x = creek.start + 225;
    castFeature(creek, 'fire', 'harden-stone-a');
    assert.equal(creek.state.surfaces.get('stone-a').kind, 'hardenedStone');
    cast('fire', 110, { x: creek.start + 365, y: 400 });
    castFeature(creek, 'water', 'soften-stone-b');
    assert.ok(!creek.state.surfaces.has('stone-b'));
    assert.deepEqual(soundIds.splice(0), ['SFX_21', 'SFX_22']);

    const s = enter('j03');
    cast('earth', 110, { x: s.start + 160, y: FLOOR });
    const wall = [...s.state.surfaces.values()][0];
    s.time = wall.until;
    ticks(5);
    assert.ok(!s.state.surfaces.has(wall.id));
    assert.deepEqual(soundIds, ['SFX_20']);
  `);
});

test('喷口封堵、土解封、水冲散与凝石有各自反馈，踏石升起和封堵到期静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('v06');
    player.x = s.start + 146;
    castFeature(s, 'earth', 'jet-0');
    assert.ok(s.state.sealed.has('jet-0'));
    castFeature(s, 'earth', 'jet-0');
    assert.ok(!s.state.sealed.has('jet-0'));
    castFeature(s, 'earth', 'jet-0');
    castFeature(s, 'water', 'jet-0');
    assert.ok(!s.state.sealed.has('jet-0'));
    castFeature(s, 'water', 'jet-0');
    const stone = s.state.surfaces.get('jet-0');
    assert.equal(stone.kind, 'magmaStone');
    castFeature(s, 'water', 'jet-0');
    ticks(260);
    assert.ok(stone.y < 386);
    assert.deepEqual(soundIds.splice(0), ['SFX_20', 'SFX_10', 'SFX_20', 'SFX_22', 'SFX_23']);
    castFeature(s, 'earth', 'jet-1');
    s.time = s.state.plugUntil.get('jet-1');
    ticks(2);
    assert.ok(!s.state.sealed.has('jet-1'));
    assert.deepEqual(soundIds, ['SFX_20']);
  `);
});

test('岩浆新踏石发声，续时、浮动与下滑静默，滑开后可再凝出新石', () => {
  newGame({ formal: true, recordSounds: true })(`
    const pond = enter('v01');
    player.x = pond.start + 225;
    castFeature(pond, 'water', 'first-lava');
    const firstExpiry = pond.state.surfaces.get('first-stone').until;
    castFeature(pond, 'water', 'first-lava');
    ticks(100);
    assert.ok(pond.state.surfaces.get('first-stone').until > firstExpiry);
    assert.deepEqual(soundIds.splice(0), ['SFX_23']);

    const flow = enter('v04');
    player.x = flow.start + 258;
    castFeature(flow, 'water', 'flow-1');
    const old = flow.state.surfaces.get('flow-1');
    ticks(400);
    assert.ok(old.y > 422);
    assert.deepEqual(soundIds, ['SFX_23']);
    castFeature(flow, 'water', 'flow-1');
    assert.notEqual(flow.state.surfaces.get('flow-1'), old);
    assert.deepEqual(soundIds, ['SFX_23', 'SFX_23']);
  `);
});

test('新汽柱只播一次启动音，靠近、续时和暂停恢复保持静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('v02');
    player.x = s.start + 240;
    castFeature(s, 'water', 'first-vent');
    assert.deepEqual(soundIds, ['SFX_11']);
    assert.deepEqual(loopEvents, []);
    player.x = s.start + 300;
    ticks(1);
    const expiry = s.state.lifts.get('first-vent').until;
    castFeature(s, 'water', 'first-vent');
    const refreshed = s.state.lifts.get('first-vent');
    assert.ok(refreshed.until > expiry);
    paused = true;
    const before = s.time;
    ticks(30);
    assert.equal(s.time, before);
    paused = false;
    ticks(30);
    assert.equal(s.state.lifts.get('first-vent'), refreshed);
    s.time = refreshed.until;
    ticks(2);
    assert.ok(!s.state.lifts.has('first-vent'));
    assert.deepEqual(soundIds, ['SFX_11']);
    castFeature(s, 'water', 'first-vent');
    assert.ok(isLiftOn(s, 'first-vent'));
    assert.deepEqual(soundIds, ['SFX_11', 'SFX_11']);
    assert.deepEqual(loopEvents, []);
  `);
});

test('两根汽柱均可抬升角色，在其间移动保持静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('v02');
    lift(s, { id: 'front', x: 220, y: 420 }, 290, 10, 80);
    lift(s, { id: 'back', x: 360, y: 420 }, 290, 10, 80);
    walkUntil('d', () => player.x - s.start >= 216 && player.y < FLOOR - 20);
    assert.ok(player.x - s.start < 260);
    walkUntil('d', () => player.x - s.start >= 360);
    ticks(140);
    assert.ok(isLiftOn(s, 'front') && isLiftOn(s, 'back'));
    assert.ok(player.x - s.start < 400);
    assert.equal(player.y, 290);
    assert.deepEqual(soundIds, ['SFX_11', 'SFX_11']);
    assert.deepEqual(loopEvents, []);
  `);
});

test('汽柱附近的重试、换房、失败与胜利均无声部循环', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const [transition, sounds] of [
      [() => placePlayer(levelIndex), ['SFX_11']],
      [() => { player.x = stage().end + 2; ticks(1); }, ['SFX_11']],
      [() => fail('test'), ['SFX_11', 'SFX_12']],
      [finishJourney, ['SFX_11', 'SFX_14']],
    ]) {
      const s = enter('j03');
      lift(s, { id: 'steam', x: 153, y: 420 }, 250, 10, 80);
      ticks(1);
      transition();
      ticks(5);
      assert.deepEqual(soundIds.splice(0), sounds);
      assert.deepEqual(loopEvents, []);
    }
  `);
});

test('蒸汽生成音抛错或被拒播后仍可正常搭乘', () => {
  newGame({ formal: true, recordSounds: true })(`
    const audio = ElementalJourneyWeb.audio;
    for (const reject of [() => { throw new Error('audio failed'); }, () => Promise.reject(new Error('audio rejected'))]) {
      audio.playSfx = id => { soundIds.push(id); return reject(); };
      const s = enter('v02');
      player.x = s.start + 300;
      castFeature(s, 'water', 'first-vent');
      assert.ok(isLiftOn(s, 'first-vent'));
      player.x = s.start + 391;
      ticks(120);
      assert.equal(player.y, 218);
      assert.deepEqual(soundIds.splice(0), ['SFX_11']);
      assert.deepEqual(loopEvents, []);
    }
  `);
});

test('站立、行走、全速跑动、贴墙和暂停均保持静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('i10');
    const start = player.x;
    ticks(90);
    assert.deepEqual(soundIds, []);
    keys.add('d');
    ticks(10);
    assert.ok(player.x > start && player.grounded && player.vx > 0 && player.vx < RUN);
    assert.deepEqual(soundIds, []);
    walkUntil('d', () => player.x >= start + 320);
    assert.equal(player.vx, RUN);
    assert.ok(player.grounded && player.y === FLOOR && player.walk > 0);
    assert.deepEqual(soundIds, []);
    walkUntil('d', () => player.x === s.start + 465 - HALF);
    keys.add('d');
    ticks(90);
    assert.equal(player.x, s.start + 465 - HALF);
    assert.equal(player.vx, 0);
    assert.deepEqual(soundIds, []);
    keys.delete('d');
    keys.add('a');
    paused = true;
    ticks(90);
    assert.equal(player.x, s.start + 465 - HALF);
    assert.deepEqual(soundIds, []);
  `);
});

test('风、移动平台与过场中仍可发生位移，全程保持静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const snow = enter('i03');
    snow.time = 5;
    player.x = snow.start + 550;
    const windStart = player.x;
    ticks(145);
    assert.ok(windStart - player.x > 100 && player.grounded);
    const creek = enter('j09');
    const plank = creek.state.surfaces.get('driftwood');
    const plankStart = creek.start + plank.x + 40;
    Object.assign(player, { x: plankStart, y: plank.y, support: 'j09:driftwood' });
    ticks(160);
    assert.ok(player.x - plankStart > 100 && player.grounded);
    enter('j03');
    const walkStart = player.x;
    beginTravel('surface');
    keys.add('d');
    ticks(60);
    assert.ok(travel && player.x - walkStart > 100);
    assert.deepEqual(soundIds, []);
  `);
});

test('实际起跳发声一次，空中无效输入、下落、落地和走坡静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('j03');
    ticks(1);
    keys.add('d');
    requestJump();
    assert.deepEqual(soundIds, []);
    ticks(1);
    assert.ok(player.vy < 0 && !player.grounded);
    assert.deepEqual(soundIds, ['SFX_04']);
    ticks(16);
    requestJump();
    ticks(30);
    assert.ok(!player.grounded);
    assert.deepEqual(soundIds, ['SFX_04']);
    walkUntil('d', () => player.grounded);
    assert.equal(player.y, FLOOR);
    assert.equal(player.vy, 0);
    assert.equal(player.support, 'ground');
    assert.deepEqual(soundIds, ['SFX_04']);

    enter('j03');
    Object.assign(player, { y: FLOOR - 90, grounded: false });
    ticks(60);
    assert.ok(player.grounded && player.y === FLOOR && player.vy === 0);
    assert.deepEqual(soundIds, ['SFX_04']);

    surface(s, 'test-ramp', 83, FLOOR, 180, { ramp: -20 });
    keys.add('d');
    ticks(60);
    assert.ok(player.grounded && player.y < FLOOR);
    assert.deepEqual(soundIds, ['SFX_04']);
  `);
});

test('从藤蔓和汽流顶端实际起跳各发声一次，攀爬与搭乘无移动音效', () => {
  newGame({ formal: true, recordSounds: true })(`
    const s = enter('i10');
    walkUntil('d', () => player.x - s.start >= 395);
    ticks(18);
    cast('grass', 105);
    walkUntil('d', () => player.x - s.start >= 444);
    ticks(20);
    keys.add('w');
    ticks(44);
    keys.delete('w');
    assert.ok(player.climbing && !player.grounded);
    assert.deepEqual(soundIds, ['SFX_19']);
    requestJump();
    ticks(1);
    assert.ok(player.vy < 0 && !player.climbing);
    assert.deepEqual(soundIds, ['SFX_19', 'SFX_04']);

    soundIds.length = 0;
    rideSteamShaft();
    assert.deepEqual(soundIds, ['SFX_18', 'SFX_11']);
    assert.deepEqual(loopEvents, []);
    requestJump();
    ticks(1);
    assert.ok(player.liftLock > 0 && player.vy < 0);
    assert.deepEqual(soundIds, ['SFX_18', 'SFX_11', 'SFX_04']);
    assert.deepEqual(loopEvents, []);
  `);
});

test('在 i10 和 i12 间跑动、双向换房与出生点复位均保持静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    const cave = enter('i10');
    Object.assign(player, { x: cave.end - 210, y: 176 });
    walkUntil('d', () => stage() !== cave);
    const snow = stage();
    assert.equal(snow.id, 'i12');
    assert.ok(player.grounded && player.y === FLOOR && player.vx === RUN);
    walkUntil('d', () => player.x - snow.start >= 95);
    walkUntil('a', () => stage() === cave);
    assert.ok(player.grounded && player.y === 176);
    enter('i10');
    ticks(30);
    assert.deepEqual(soundIds, []);
  `);
});

test('丛林荆棘、坠冰与岩浆各触发一次失败音，自动重生静默', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const id of ['j01', 'i06', 'v01']) {
      const s = enter(id);
      if (id === 'j01') {
        const thorns = collisionSurfaces(s).find(item => item.thorns);
        Object.assign(player, { x: s.start + thorns.x + 25, y: thorns.y - 1, vy: 200, grounded: false });
        ticks(1);
      } else if (id === 'i06') {
        player.x = s.start + 310;
        ticks(1);
        assert.deepEqual(soundIds, ['SFX_24']);
        ticks(37);
        assert.equal(checkpointDelay, 0);
        assert.deepEqual(soundIds, ['SFX_24']);
        ticks(1);
      } else {
        Object.assign(player, { x: s.start + s.pit[0] + 25, y: s.pit[3] + 5, grounded: false });
        ticks(1);
      }
      assert.ok(checkpointDelay > gameTime, id);
      const expected = id === 'i06' ? ['SFX_24', 'SFX_12'] : ['SFX_12'];
      assert.deepEqual(soundIds, expected);
      ticks(120);
      assert.equal(player.x, s.start + 83);
      assert.deepEqual(soundIds, expected);
      soundIds.length = 0;
    }
  `);
});

test('普通宝物仅发声一次，最终宝物只播放一次胜利音', () => {
  newGame({ formal: true, recordSounds: true })(`
    for (const id of ['j10', 'i15', 'v09']) {
      const s = enter(id);
      const gem = s.features.find(item => item.kind === 'gem');
      Object.assign(player, { x: s.start + gem.x, y: gem.y + 22 });
      collectTreasure(s);
      collectTreasure(s);
    }
    assert.equal(treasures.size, 3);
    assert.ok(finished);
    finishJourney();
    assert.deepEqual(soundIds, ['SFX_13', 'SFX_13', 'SFX_14']);
  `);
});

test('地图数据包含三世界共 30 关，编号、ID 和世界坐标一致', () => {
  newGame()(`
    assert.equal(levels.length, 30);
    assert.equal(new Set(levels.map(s => s.id)).size, 30);
    assert.equal(levels[0].start, 0);
    for (const [world, count] of [['jungle', 10], ['ice', 11], ['fire', 9]]) {
      const rooms = levels.filter(s => s.world === world);
      assert.equal(rooms.length, count);
      rooms.forEach((s, i) => assert.equal(s.number, i + 1));
    }
    levels.forEach((s, i) => {
      assert.equal(s.index, i);
      assert.ok(s.title && s.width > 0, s.id);
      assert.equal(s.end - s.start, s.width, s.id);
      if (i > 0) assert.equal(s.start, levels[i - 1].end, s.id);
    });
  `);
});

test('提前松开施法键会停止燃烧进度，完成后解除枯藤碰撞', () => {
  newGame()(`
    const s = enter('j01');
    player.x = s.start + 193;
    const hasBramble = () => collisionSurfaces(s).some(item => item.thorns);
    assert.ok(hasBramble());
    cast('fire', 36);
    const progress = reaction(s, 'thicket', 'fire');
    assert.ok(progress > 0 && progress < 1);
    ticks(150);
    assert.equal(reaction(s, 'thicket', 'fire'), progress);
    assert.ok(hasBramble());
    assert.equal(s.state.burned.has('thicket'), false);
    cast('fire', 140);
    assert.ok(s.state.burned.has('thicket'));
    assert.equal(hasBramble(), false);
    keys.add('d');
    ticks(100);
    assert.ok(player.x - s.start > 370);
  `);
});

test('草加水生成逐渐延伸的藤桥，玩家能落到桥面', () => {
  newGame()(`
    const s = enter('j05');
    player.x = s.start + 150;
    cast('grass', 90, { x: s.start + 222, y: FLOOR });
    assert.equal(s.state.plants.size, 1);
    cast('water', 96);
    const bridge = () => collisionSurfaces(s).find(item => item.kind === 'vineBridge');
    const growing = bridge();
    assert.ok(growing && growing.w > 0);
    const [left, right] = s.vineBank;
    assert.ok(growing.x + growing.w < right);
    ticks(180);
    const grown = bridge();
    assert.ok(grown.w > growing.w);
    assert.ok(grown.x <= left && grown.x + grown.w >= right);
    Object.assign(player, { x: s.start + (left + right) / 2, y: FLOOR - 28, grounded: false });
    ticks(50);
    assert.equal(player.support, grown.id);
    assert.ok(player.grounded);
  `);
});

test('雪山第一关可从雪堆边缘锁定，松开后可继续融雪', () => {
  newGame()(`
    const s = enter('i01');
    player.x = s.start + 210;
    arm('fire');
    assert.ok(startCast());
    assert.equal(channel.target.id, 'mound');
    ticks(72);
    stopCast();
    const progress = reaction(s, 'mound', 'fire');
    assert.ok(progress > 0 && progress < 1);
    const drift = s.blocks(s)[0];
    player.x = s.start + drift.x - 80;
    assert.ok(startCast({ x: s.start + drift.x + 3, y: drift.y + 4 }));
    assert.equal(channel.target.id, 'mound');
    assert.equal(channel.t, progress);
    ticks(145);
    assert.equal(s.state.melted, true);
    assert.deepEqual(s.blocks(s), []);
  `);
});

test('雪堆顶部可点选，远处施法和向空地施法仍能生成地火', () => {
  newGame()(`
    const s = enter('i01');
    arm('fire');
    player.x = s.start + 205;
    const drift = s.blocks(s)[0];
    const top = { x: s.start + drift.x + 3, y: drift.y + 4 };
    assert.ok(startCast(top));
    assert.equal(channel.target.id, 'mound');
    stopCast();
    player.x = s.start + 83;
    assert.ok(startCast(top));
    assert.notEqual(channel.target.id, 'mound');
    stopCast();
    player.x = s.start + 221;
    cast('fire', 84, { x: s.start + 260, y: FLOOR });
    assert.equal(s.state.fires.size, 1);
    assert.equal(reaction(s, 'mound', 'fire'), 0);
  `);
});

test('冰封洞门保留融化进度，完全融化后才通行，重试恢复冰障', () => {
  newGame()(`
    const s = enter('i05');
    const spawn = player.x;
    const gate = () => collisionSurfaces(s).find(block =>
      block.x === 429 && block.y === 0 && block.w === 96 && block.h === 425);
    assert.equal(reaction(s, 'cave-entry', 'fire'), 0);
    assert.ok(!s.state.open && gate());

    player.x = s.start + 390;
    arm('fire');
    assert.ok(startCast());
    assert.equal(channel.target.id, 'cave-entry');
    assert.equal(channel.duration, 1.48);
    ticks(89);
    const progress = reaction(s, 'cave-entry', 'fire');
    assert.ok(progress > .49 && progress < .51);
    assert.ok(!s.state.open && gate());
    stopCast();

    keys.add('d');
    ticks(30);
    keys.delete('d');
    assert.equal(player.x, s.start + 429 - HALF);
    assert.equal(reaction(s, 'cave-entry', 'fire'), progress);
    assert.ok(startCast());
    assert.equal(channel.t, progress);
    ticks(88);
    assert.ok(!s.state.open && gate());
    ticks(1);
    assert.equal(s.state.open, true);
    assert.equal(gate(), undefined);
    stopCast();

    keys.add('d');
    ticks(90);
    assert.equal(stage().id, 'i06');
    assert.equal(travel.kind, 'cave');
    assert.ok(cleared.has(s.index));

    enter('i05');
    assert.equal(player.x, spawn);
    assert.equal(reaction(s, 'cave-entry', 'fire'), 0);
    assert.ok(!s.state.open && gate());
  `);
});

test('冰锥自动选靶仍需靠近并面向障碍', () => {
  newGame()(`
    const s = enter('i06');
    const icicles = s.features.find(f => f.id === 'icicles');
    arm('fire');
    assert.equal(icicles.autoRange, 205);
    for (const [x, facing, hit] of [
      [270, 1, true], [230, 1, true], [220, 1, false], [83, 1, false], [230, -1, false]
    ]) {
      Object.assign(player, { x: s.start + x, facing });
      assert.ok(startCast());
      assert.equal(channel.target === icicles, hit, 'x=' + x + ', facing=' + facing);
      stopCast();
    }
  `);
});

test('冰尖可点选，轮廓和光束随融化及下落移动，施法距离保持独立', () => {
  const { levels } = require('../assets/worlds/ice/world.json');
  const room = levels.find(room => room.id === 'i06');
  const object = room.objects.find(object => object.id === 'icicles');
  const { bounds } = room.placements.find(placement => placement.owner === object.id);
  newGame()(`
    const s = enter('i06');
    const ice = s.features.find(f => f.id === 'icicles');
    assert.equal(ice.autoRange, ${object.autoRange});
    ice.icicleShape = ${JSON.stringify({ ...object.pointerShape, bounds })};
    arm('fire');
    function click(x, y) {
      assert.ok(startCast({ x: s.start + x, y }));
      const target = channel.target;
      stopCast();
      return target;
    }
    player.x = s.start + 180;
    assert.equal(click(369, 406), ice);
    assert.equal(click(435, 365), ice);
    assert.equal(click(365, 406), ice);
    assert.notEqual(click(360, 406), ice);
    assert.equal(click(415, 319).id, 'air');
    assert.equal(click(265, 415).id, 'terrain-fire');

    player.x = s.start + 137;
    assert.notEqual(click(369, 406), ice);
    player.x = s.start + 138;
    assert.equal(click(369, 406), ice);
    assert.ok(startCast({ x: s.start + 369, y: 406 }));
    player.x = s.start + 119;
    updateCast(s, STEP);
    assert.equal(channel.target, ice);
    player.x = s.start + 118;
    updateCast(s, STEP);
    assert.equal(channel, null);
    stopCast();

    player.x = s.start + 180;
    arm('water');
    assert.notEqual(click(369, 406), ice);
    arm('fire');
    assert.ok(startCast({ x: s.start + 369, y: 406 }));
    ticks(78);
    const progress = reaction(s, 'icicles', 'fire');
    assert.ok(progress > .49 && progress < .51);
    assert.equal(channel.target, ice);
    stopCast();
    const tipY = 145 + (406 - 145) * (1 - .93 * progress);
    assert.equal(click(369, tipY), ice);
    assert.notEqual(click(369, 406), ice);
    const aim = castAim(s, ice);
    assert.ok(aim.y < 240);
    assert.equal(iciclePointerDistance(s, ice, aim.x, aim.y), 0);

    s.state.dropAt = s.time - .22;
    const drop = 1380 * .22 ** 2;
    assert.equal(click(369, tipY + drop), ice);
    assert.notEqual(click(aim.x, aim.y), ice);
    const fallingAim = castAim(s, ice);
    assert.ok(Math.abs(fallingAim.y - aim.y - drop) < 1e-9);
    assert.equal(iciclePointerDistance(s, ice, fallingAim.x, fallingAim.y), 0);
  `);
});

test('未融化的冰锥保留落冰触发、伤害范围和延迟', () => {
  newGame()(`
    const s = enter('i06');
    for (const x of [309, 528, 530]) {
      player.x = s.start + x;
      ticks(1);
      assert.equal(s.state.dropAt, undefined);
    }
    player.x = s.start + 310;
    ticks(1);
    assert.equal(s.state.dropAt, s.time);
    player.x = s.start + 535;
    ticks(37);
    assert.equal(checkpointDelay, 0);
    ticks(1);
    assert.ok(checkpointDelay > gameTime);
    ticks(60);
    assert.equal(player.x, s.start + 83);
    assert.equal(s.state.dropAt, undefined);
    assert.equal(reaction(s, 'icicles', 'fire'), 0);

    player.x = s.start + 310;
    ticks(1);
    player.x = s.start + 537;
    ticks(38);
    assert.equal(checkpointDelay, 0);
  `);
});

test('冰锥续融完成后可安全通行，重试恢复初态', () => {
  newGame()(`
    const s = enter('i06');
    player.x = s.start + 230;
    arm('fire');
    assert.ok(startCast());
    assert.equal(channel.target.id, 'icicles');
    assert.equal(channel.duration, 1.32);
    ticks(79);
    stopCast();
    const progress = reaction(s, 'icicles', 'fire');
    ticks(60);
    assert.equal(reaction(s, 'icicles', 'fire'), progress);
    assert.ok(startCast());
    assert.equal(channel.t, progress);
    ticks(79);
    assert.ok(!s.state.melted);
    ticks(1);
    assert.equal(s.state.melted, true);
    stopCast();

    keys.add('d');
    ticks(245);
    assert.equal(checkpointDelay, 0);
    assert.equal(stage().id, 'i07');
    assert.equal(s.state.dropAt, undefined);
    assert.ok(cleared.has(s.index));

    enter('i06');
    assert.equal(player.x, s.start + 83);
    assert.ok(!s.state.melted);
    assert.equal(s.state.dropAt, undefined);
    assert.equal(reaction(s, 'icicles', 'fire'), 0);
  `);
});

test('冷井需要先用火加热，蒸汽升到井口、按时结束并可重新激活', () => {
  newGame({ formal: true })(`
    const s = enter('i10');
    const wellColumn = () => s.state.lifts.get('steam-well');
    assert.equal(player.x - s.start, 83);
    assert.equal(player.y, 425);
    assert.ok(!s.state.heated && !wellColumn());
    walkUntil('d', () => player.x - s.start >= 395);
    ticks(18);
    cast('water', 90);
    assert.ok(!s.state.heated && !wellColumn());

    arm('fire');
    assert.ok(startCast());
    assert.equal(channel.target.id, 'heat-well');
    ticks(98);
    assert.ok(!s.state.heated);
    ticks(1);
    assert.ok(s.state.heated);
    stopCast();

    arm('water');
    assert.ok(startCast());
    assert.equal(channel.target.id, 'steam-well');
    ticks(75);
    assert.ok(!wellColumn());
    ticks(1);
    stopCast();
    assert.equal(wellColumn().x, 407.5);
    assert.equal(wellColumn().y, 425);
    assert.equal(wellColumn().top, 136);
    assert.equal(wellColumn().width, 100);
    assert.ok(Math.abs(wellColumn().until - s.time - 9) < 1e-8);
    ticks(135);
    assert.equal(player.y, 136);
    ticks(944);
    assert.ok(isLiftOn(s, 'steam-well'));
    ticks(2);
    assert.ok(!wellColumn() && s.state.heated);
    ticks(120);
    assert.equal(player.y, 425);
    assert.equal(checkpointDelay, 0);
    cast('water', 80);
    assert.ok(wellColumn());

    enter('i10');
    assert.equal(player.x - s.start, 83);
    assert.equal(player.y, 425);
    assert.ok(!s.state.heated && !s.state.steam && !wellColumn());
  `);
});

test('井前低顶可从下穿行，阻挡左侧跳撞、下方跳跃及地火蒸汽', () => {
  newGame({ formal: true })(`
    const s = enter('i10');
    const x = () => player.x - s.start;
    walkUntil('d', () => x() >= 120);
    ticks(18);
    requestJump();
    keys.add('d');
    let touchedSide = false;
    for (let tick = 0; tick < 130; tick++) {
      advance(STEP);
      if (player.y > 176 && player.y - BODY < 335) {
        assert.ok(x() + HALF <= 200);
        touchedSide ||= x() === 188;
      }
    }
    keys.delete('d');
    assert.ok(touchedSide && x() > 200 && player.grounded);
    walkUntil('d', () => x() >= 255);
    assert.ok(x() > 215 && x() < 335);
    ticks(18);
    requestJump();
    let peak = player.y;
    for (let tick = 0; tick < 120; tick++) {
      advance(STEP);
      peak = Math.min(peak, player.y);
    }
    assert.equal(peak, 335 + BODY);
    assert.equal(player.y, 425);

    const floor = { x: player.x, y: 418 };
    cast('fire', 85, floor);
    cast('water', 93, floor);
    assert.equal(s.state.lifts.size, 1);
    assert.ok(!s.state.heated && !isLiftOn(s, 'steam-well'));
    ticks(200);
    assert.equal(player.y, 335 + BODY);
    assert.equal(player.vy, 0);
  `);
});

test('从出生点步行乘井汽出洞，沿平雪地走入 i12 再折返时脚底保持贴地', () => {
  newGame({ formal: true })(`
    const s = enter('i10');
    const next = levels[s.index + 1];
    const previous = levels[s.index - 1];
    assert.equal(previous.id, 'i08');
    assert.equal(next.id, 'i12');
    cleared.add(previous.index);
    treasures.add('jungle');
    walkUntil('d', () => player.x - s.start >= 395);
    ticks(18);
    cast('fire', 100);
    cast('water', 78);
    ticks(135);
    assert.equal(player.y, 136);

    walkUntil('d', () => player.y === 176 && player.grounded);
    assert.ok(player.x >= s.start + 465);
    function walkAcross(key, origin, end, floor) {
      keys.add(key);
      for (let tick = 0; tick < 260 && stage() === origin; tick++) {
        const before = player.y + surfaceViewOffset(levelIndex);
        advance(STEP);
        assert.ok(Math.abs(player.y + surfaceViewOffset(levelIndex) - before) < 4);
        assert.ok(player.grounded && player.vy === 0);
        assert.equal(player.y, stage() === s ? 176 : 425);
      }
      keys.delete(key);
      assert.equal(stage(), end);
      assert.equal(player.y, floor);
      assert.equal(checkpointDelay, 0);
    }
    walkAcross('d', s, next, 425);
    assert.equal(travel?.kind, 'surface');
    assert.ok(player.vx > 0);
    assert.ok(player.x >= next.start && player.x - next.start < 3);
    const i12Ground = collisionSurfaces(next).find(item => item.x === 0 && item.w === 310);
    const i10Ground = collisionSurfaces(next).find(item => item.x === -394 && item.w === 394);
    assert.equal(i12Ground.y, i10Ground.y);
    walkUntil('d', () => player.x - next.start >= 95);
    assert.equal(surfaceViewOffset(levelIndex), 0);
    walkAcross('a', next, s, 176);
    assert.ok(player.vx < 0);
    assert.ok(player.x < s.end && s.end - player.x < 3);
    const incomingGround = collisionSurfaces(s).find(item => item.x === s.width && item.w === 310);
    assert.equal(incomingGround.y, 176);
    assert.ok(s.state.heated);
    assert.ok(cleared.has(s.index));
    assert.ok(cleared.has(previous.index));
    assert.ok(!cleared.has(next.index));
    assert.ok(treasures.has('jungle'));
  `);
});

test('从 i12 起跑跳过接缝并在空中折返，保留跳跃高度与速度', () => {
  newGame({ formal: true })(`
    const next = enter('i12');
    const s = levels[next.index - 1];
    walkUntil('a', () => player.x - next.start <= 42);
    ticks(18);
    assert.ok(player.grounded);
    requestJump();
    function jumpAcross(key, target, adjustment) {
      keys.add(key);
      for (let tick = 0; tick < 100; tick++) {
        const beforeY = player.y;
        const beforeView = beforeY + surfaceViewOffset(levelIndex);
        advance(STEP);
        if (stage() !== target) continue;
        assert.ok(!player.grounded);
        assert.ok(Math.abs(player.y - beforeY - adjustment) < 5);
        assert.ok(Math.abs(player.y + surfaceViewOffset(levelIndex) - beforeView) < 9);
        break;
      }
      keys.delete(key);
      assert.equal(stage(), target);
    }
    jumpAcross('a', s, -249);
    assert.ok(player.y < 176 && player.vy < 0);
    jumpAcross('d', next, 249);
    assert.ok(player.y < 425 && player.vx > 0);
    ticks(110);
    assert.equal(player.y, 425);
    assert.ok(player.grounded && !checkpointDelay);
  `);
});

test('过早离开蒸汽可退回低顶通道，两侧贴壁不穿模也能重新上升', () => {
  newGame({ formal: true })(`
    const s = enter('i10');
    const x = () => player.x - s.start;
    walkUntil('d', () => x() >= 354);
    ticks(18);
    cast('fire', 100);
    cast('water', 78);
    walkUntil('a', () => x() < 340);
    ticks(150);
    assert.ok(x() < 340 && player.grounded);
    assert.equal(player.y, 425);
    assert.ok(isLiftOn(s, 'steam-well'));
    walkUntil('d', () => x() >= 395);
    ticks(160);
    assert.equal(player.y, 136);

    enter('i10');
    walkUntil('d', () => x() >= 395);
    ticks(18);
    cast('fire', 100);
    cast('water', 78);
    keys.add('d');
    ticks(45);
    keys.delete('d');
    assert.equal(x(), 465 - HALF);
    assert.ok(player.y > 176 && player.vy < 0);
    keys.add('a');
    ticks(55);
    keys.delete('a');
    assert.equal(x(), 350 + HALF);
    assert.ok(player.y > 176 && player.vy < 0);
    ticks(70);
    assert.equal(player.y, 136);
    keys.add('a');
    ticks(96);
    assert.equal(x(), 350 + HALF);
    assert.equal(player.y, 136);
    const column = s.state.lifts.get('steam-well');
    ticks(Math.ceil((column.until - s.time) / STEP) + 1);
    assert.ok(!isLiftOn(s, 'steam-well'));
    walkUntil('a', () => x() <= 338);
    ticks(36);
    assert.equal(player.y, 425);
    assert.ok(player.grounded && !checkpointDelay);
    walkUntil('d', () => x() >= 395);
    ticks(18);
    cast('water', 78);
    ticks(135);
    assert.equal(player.y, 136);
  `);
});

test('井口冰崖挡住井汽起跳和平雪地全高跳跃，草不能在左壁生成藤蔓', () => {
  newGame({ formal: true })(`
    const s = rideSteamShaft();
    const x = () => player.x - s.start;
    function jumpLeft() {
      let highest = player.y;
      keys.add('a');
      requestJump();
      for (let tick = 0; tick < 105; tick++) {
        advance(STEP);
        highest = Math.min(highest, player.y);
        assert.ok(x() >= 350 + HALF);
      }
      keys.delete('a');
      assert.equal(x(), 350 + HALF);
      return highest;
    }

    assert.ok(jumpLeft() < 62);
    arm('grass');
    assert.ok(startCast({ x: s.start + 349, y: 120 }));
    assert.equal(channel.target.kind, 'air');
    ticks(80);
    stopCast();
    keys.add('w');
    ticks(30);
    keys.delete('w');
    assert.equal(s.state.plants.size, 0);
    assert.equal(player.climbing, false);

    walkUntil('d', () => x() >= 486);
    ticks(32);
    assert.ok(player.grounded && player.y === 176);
    assert.ok(jumpLeft() < 76);
    assert.equal(checkpointDelay, 0);
  `);
});

test('雪面地火与水形成的高蒸汽可把角色抬出画面，冰崖仍限制向左通过', () => {
  newGame({ formal: true })(`
    const s = rideSteamShaft();
    const x = () => player.x - s.start;
    const west = s.solidBlocks[0];
    assert.deepEqual([west.x, west.y, west.w, west.h], [200, -112, 150, 447]);
    walkUntil('d', () => x() >= 484);
    ticks(35);
    assert.ok(player.grounded && player.y === 176);

    const atSnow = { x: s.start + 471, y: 170 };
    cast('fire', 80, atSnow);
    cast('water', 88, atSnow);
    const surfaceSteam = [...s.state.lifts.values()].find(column => column.id !== 'steam-well');
    assert.equal(surfaceSteam.top, 8);
    ticks(110);
    walkUntil('a', () => x() <= 447);
    ticks(28);
    assert.equal(player.y, 8);
    requestJump();
    keys.add('a');
    let highest = player.y;
    let blockedAboveView = false;
    for (let tick = 0; tick < 110; tick++) {
      advance(STEP);
      highest = Math.min(highest, player.y);
      blockedAboveView ||= x() === 350 + HALF && player.y < 0;
      assert.ok(x() >= 350 + HALF);
    }
    keys.delete('a');
    assert.ok(blockedAboveView);
    assert.ok(highest < -66 && highest > west.y);
    assert.equal(checkpointDelay, 0);
  `);
});

test('草藤仍可沿右壁攀到雪地，且贴壁不会穿进冰体', () => {
  newGame({ formal: true })(`
    const s = enter('i10');
    const x = () => player.x - s.start;
    walkUntil('d', () => x() >= 395);
    ticks(18);
    cast('grass', 105);
    assert.ok([...s.state.plants.values()].some(plant => plant.kind === 'vine' && plant.top === 171));
    assert.ok(!s.state.heated && s.state.lifts.size === 0);
    walkUntil('d', () => x() >= 444);
    ticks(20);
    keys.add('w');
    keys.add('d');
    let landed = false;
    for (let tick = 0; tick < 250; tick++) {
      advance(STEP);
      if (player.y > 176) assert.ok(x() + HALF <= 465);
      if (player.y === 176 && player.grounded && x() > 478) {
        landed = true;
        break;
      }
    }
    assert.ok(landed && !checkpointDelay);
  `);
});

test('只有保留水池的丛林关卡能在原水池位置用火产生蒸汽', () => {
  newGame({ formal: true })(`
    const hotSpring = enter('j04');
    const formerPool = { x: hotSpring.start + 205, y: FLOOR - 5 };
    arm('fire');
    assert.ok(startCast(formerPool));
    assert.equal(channel.target.id, 'terrain-fire');
    ticks(100);
    stopCast();
    assert.equal(hotSpring.state.fires.size, 1);
    assert.equal(hotSpring.state.lifts.size, 0);

    for (const [id, left, center] of [['j08', 174, 247], ['j10', 158, 222]]) {
      const room = enter(id);
      cast('fire', 100, { x: room.start + center, y: FLOOR - 5 });
      const column = room.state.lifts.get('pool-steam-' + left);
      assert.ok(column && isLiftOn(room, column.id), id);
      assert.equal(column.top, FLOOR - 187, id);
    }
  `);
});

test('火山单向平台仍可从下跳上，热裂缝仍可直接用水启动蒸汽', () => {
  newGame({ formal: true })(`
    const s = enter('v02');
    const x = () => player.x - s.start;
    surface(s, 'one-way', 205, 365, 75);
    walkUntil('d', () => x() >= 224);
    ticks(18);
    requestJump();
    ticks(46);
    assert.ok(player.y < 350);
    ticks(70);
    assert.equal(player.support, 'v02:one-way');
    walkUntil('d', () => x() >= 374);
    ticks(45);
    assert.equal(player.y, 425);
    cast('water', 80);
    const ventColumn = s.state.lifts.get('first-vent');
    assert.equal(ventColumn.top, 218);
    assert.equal(ventColumn.width, 96);
    ticks(120);
    assert.equal(player.y, 218);
    assert.equal(checkpointDelay, 0);
  `);
});

test('水冷却岩浆形成可站立的踏石', () => {
  newGame()(`
    const s = enter('v01');
    player.x = s.start + 225;
    const stone = () => collisionSurfaces(s).find(item => item.kind === 'magmaStone');
    assert.equal(stone(), undefined);
    cast('water', 85);
    const formed = stone();
    assert.ok(formed);
    assert.ok(formed.x > s.pit[0] && formed.x + formed.w < s.pit[1]);
    Object.assign(player, { x: s.start + formed.x + formed.w / 2,
      y: formed.y - 25, grounded: false });
    ticks(50);
    assert.equal(player.support, formed.id);
    assert.ok(player.grounded);
  `);
});

test('落入岩浆会重置当前位置和踏石，并保留本局记录', () => {
  newGame()(`
    const s = enter('v01');
    const checkpoint = player.x;
    cleared.add(0);
    treasures.add('jungle');
    player.x = s.start + 225;
    cast('water', 85);
    assert.ok(s.state.surfaces.has('first-stone'));
    Object.assign(player, { x: s.start + 500, y: FLOOR, grounded: false });
    ticks(60);
    assert.ok(checkpointDelay > 0, '落入岩浆后应进入重生等待');
    ticks(120);
    assert.equal(stage(), s);
    assert.equal(player.x, checkpoint);
    assert.equal(player.y, FLOOR);
    assert.equal(s.state.surfaces.has('first-stone'), false);
    assert.equal([...cleared].join(','), '0');
    assert.equal([...treasures].join(','), 'jungle');
  `);
});

for (const [room, world, nextRoom, transition] of [
  ['j10', 'jungle', 'i01', 'snow'],
  ['i15', 'ice', 'v01', 'volcano'],
]) {
  test(`${room} 需要获得宝物才能进入下一世界`, () => {
    newGame()(`
      const s = enter(${JSON.stringify(room)});
      keys.add('d');
      player.x = s.end - 25;
      ticks(40);
      assert.equal(stage(), s);
      assert.equal(cleared.has(s.index), false);
      assert.ok(player.x <= s.end - 13);
      const gem = s.features.find(f => f.kind === 'gem');
      Object.assign(player, { x: s.start + gem.x, y: gem.y + 22, vy: 0, grounded: false });
      keys.clear();
      ticks(1);
      assert.ok(treasures.has(${JSON.stringify(world)}));
      player.x = s.end - 25;
      keys.add('d');
      ticks(40);
      assert.equal(stage().id, ${JSON.stringify(nextRoom)});
      assert.ok(cleared.has(s.index));
      assert.equal(travel?.kind, ${JSON.stringify(transition)});
    `);
  });
}
