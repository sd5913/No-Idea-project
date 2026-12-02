import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { appendFile, readFile, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { test } from 'node:test';
import { describePages } from '../scripts/verify-pages.mjs';
import { versionedResource } from '../web-game/resource-url.mjs';
import { createReleaseWorkspace } from './fixtures/release-build.cjs';

test('版本 URL 保留原查询参数和片段，并替换重复版本值', () => {
  const tagged = versionedResource('abc', 'textures/ice/i06.webp?detail=high&v=old&v=older&detail=low#frame');
  assert.equal(tagged, 'textures/ice/i06.webp?detail=high&v=abc&detail=low#frame');
  assert.equal(versionedResource('abc', 'game.css#section'), 'game.css?v=abc#section');
  assert.equal(versionedResource('', 'game.js'), 'game.js');
  for (const external of ['https://example.test/events?a=1', '//example.test/events', 'data:image/png,abc', '#local']) {
    assert.equal(versionedResource('abc', external), external);
  }
});

test('不同目录、时间戳和重复构建生成相同的版本与发布指纹', async t => {
  const first = await createReleaseWorkspace();
  t.after(first.close);
  const second = await createReleaseWorkspace();
  t.after(second.close);
  const original = first.build();
  const release = await describePages(original.site);
  assert.equal(existsSync(join(first.root, '.git')), false);
  await utimes(join(first.root, 'web-game/game.js'), 1, 1);
  const repeated = first.build();
  const elsewhere = second.build();
  assert.equal(repeated.version, original.version);
  assert.equal(elsewhere.html, original.html);
  assert.deepEqual(await describePages(repeated.site), release);
  assert.deepEqual(await describePages(elsewhere.site), release);

  const local = first.build({ local: true });
  assert.notEqual(local.version, original.version);
  assert.equal(second.build({ local: true }).html, local.html);
  const review = await readFile(join(local.site, 'review.html'), 'utf8');
  assert.ok(review.includes('<meta name="game-build" content="' + local.version + '">'));
  assert.ok(review.includes('src="cinematic-review.js?v=' + local.version + '"'));
});

test('各类实际打包资源或运行数据的变化都会改变构建版本', async t => {
  const workspace = await createReleaseWorkspace({ editableAssets: true });
  t.after(workspace.close);
  const base = workspace.build().version;
  const changes = [
    ['web-game/game.js'], ['web-game/game.css'], ['web-game/cinematics.html'], ['web-game/textures/ice/i06.webp'],
    ['assets/characters/mage/mage-atlas.png'], ['assets/audio/bgm/bgm_shared_theme.mp3'], ['assets/audio/sfx/sfx_ui_click.wav'],
    ['assets/worlds/ice/world.json', source => {
      const world = JSON.parse(source);
      world.levels.find(room => room.id === 'i06').designCue += ' (fixture)';
      return JSON.stringify(world);
    }],
  ];
  for (const [path, edit] of changes) {
    const file = join(workspace.root, path);
    const original = await readFile(file);
    try {
      if (edit) await writeFile(file, edit(original));
      else await appendFile(file, '\n');
      assert.notEqual(workspace.build().version, base, path);
    } finally {
      await writeFile(file, original);
    }
  }
  assert.equal(workspace.build().version, base);
});

test('有效统计配置影响版本，等效配置和原有 API 验证规则保持一致', async t => {
  const workspace = await createReleaseWorkspace();
  t.after(workspace.close);
  const defaultBuild = workspace.build();
  const configured = workspace.build({ api: 'https://stats.example.test/' });
  assert.notEqual(configured.version, defaultBuild.version);
  assert.equal(workspace.build({ api: '  https://stats.example.test  ' }).version, configured.version);
  assert.ok(configured.html.includes('<meta name="playtest-api" content="https://stats.example.test">'));
  assert.throws(() => workspace.build({ api: 'https://stats.example.test/events' }), /PLAYTEST_API_URL must be an HTTPS origin/);
});

test('本地审阅变动仅影响本地版本，退役文件和等效数据格式不影响正式版', async t => {
  const workspace = await createReleaseWorkspace({ editableAssets: true });
  t.after(workspace.close);
  const publicVersion = workspace.build().version;
  const localVersion = workspace.build({ local: true }).version;

  await appendFile(join(workspace.root, 'web-game/cinematic-review.js'), '\n');
  await appendFile(join(workspace.root, 'assets/audio/sfx/sfx_footstep.wav'), '\n');
  const world = join(workspace.root, 'assets/worlds/ice/world.json');
  await writeFile(world, JSON.stringify(JSON.parse(await readFile(world, 'utf8'))));
  assert.equal(workspace.build().version, publicVersion);
  assert.notEqual(workspace.build({ local: true }).version, localVersion);
});
