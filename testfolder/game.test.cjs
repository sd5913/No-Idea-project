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

function newGame() {
  const context = createContext({ assert });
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
  `, context);
  return code => runInContext(code, context);
}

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
