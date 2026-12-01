import assert from 'node:assert/strict';
import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const catalog = json(join(root, 'catalog.json'));
const packages = new Map(catalog.packages.map(pkg => [pkg.id, pkg]));
const pngs = new Map();
const audioFiles = new Set();
const roomOrder = [];

function resolveFile(base, name) {
  const path = resolve(base, name.split('#')[0]);
  assert(statSync(path).isFile(), path);
  return path;
}

function pngSize(file) {
  if (!pngs.has(file)) {
    const bytes = readFileSync(file);
    assert(bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), file);
    assert.equal(bytes.toString('ascii', 12, 16), 'IHDR', file);
    pngs.set(file, [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]);
  }
  return pngs.get(file);
}

function texture(base, name, width, height) {
  const file = resolveFile(base, name);
  const actual = pngSize(file);
  if (width !== undefined) assert.deepEqual(actual, [width, height], relative(root, file));
}

function visit(value, entry) {
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      entry(key, child, value);
      visit(child, entry);
    }
  }
}

function validateAtlas(base, atlas) {
  texture(base, atlas.image, atlas.size.w, atlas.size.h);
  for (const [id, { frame, pivot, bounds, file }] of Object.entries(atlas.frames)) {
    assert(frame.x >= 0 && frame.y >= 0 && frame.x + frame.w <= atlas.size.w &&
      frame.y + frame.h <= atlas.size.h, 'Atlas bounds: ' + id);
    assert(pivot.x >= 0 && pivot.x <= frame.w && pivot.y >= 0 && pivot.y <= frame.h, id);
    assert(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.w <= frame.w &&
      bounds.y + bounds.h <= frame.h, id);
    texture(base, file, frame.w, frame.h);
  }
}

function validateAudio(base, manifest) {
  assert.equal(manifest?.formatVersion, 1, 'Audio manifest formatVersion');
  const packagePath = realpathSync(base);
  const ids = new Set();
  for (const category of ['bgm', 'sfx']) {
    const entries = manifest[category];
    assert(Array.isArray(entries), 'Audio ' + category + ' must be an array');
    for (const asset of entries) {
      assert(typeof asset?.id === 'string' && asset.id.trim(), 'Missing audio asset ID');
      const { id, name, file, format } = asset;
      assert(!ids.has(id), 'Duplicate audio asset ID: ' + id);
      ids.add(id);
      assert(typeof name === 'string' && name.trim(), 'Missing audio asset name: ' + id);
      assert.equal(asset.category, category, 'Audio category: ' + id);
      if (category === 'sfx') {
        assert(['integrated', 'not-integrated', 'retired'].includes(asset.integrationStatus),
          'Audio integration status: ' + id);
      }
      if (asset.loopRegion !== undefined) {
        const { startSeconds, endSeconds } = asset.loopRegion ?? {};
        assert(category === 'bgm' && asset.playback === 'loop' &&
          Number.isFinite(startSeconds) && startSeconds >= 0 &&
          Number.isFinite(endSeconds) && endSeconds > startSeconds, 'Invalid BGM loop region: ' + id);
      }
      assert(typeof file === 'string' && !/[:\\?#\0]/.test(file) &&
        file.split('/').every(part => part && part !== '.' && part !== '..'),
        'Expected a package-relative audio file: ' + id);
      const extension = extname(file).toLowerCase();
      assert(['.mp3', '.ogg', '.wav'].includes(extension), 'Unsupported audio file extension: ' + file);
      assert.equal(format, extension.slice(1), 'Audio format: ' + id);
      const path = realpathSync(join(packagePath, file));
      const local = relative(packagePath, path);
      assert(local && local !== '..' && !local.startsWith('..' + sep) && !isAbsolute(local),
        'Audio file outside package: ' + file);
      const info = statSync(path);
      assert(info.isFile() && info.size > 0, 'Expected a non-empty audio file: ' + file);
      audioFiles.add(path);
    }
  }
}

const game = packages.get('game');
const levels = json(join(root, game.directory, game.levels));
resolveFile(join(root, game.directory), levels.sourceDemo);
assert.equal(packages.size, catalog.packages.length, 'Duplicate package ID');
const worlds = new Map();

function previewGeometry(room) {
  const {id, number, name, designCue, width, height, offsetX, spawn, exit, collision, layers} = room;
  return {id, number, name, designCue, width, height, offsetX, spawn, exit, collision, layers,
    platforms: room.platforms.map(p => p.bounds),
    objects: room.objects.filter(o => o.initialCollision).map(o => o.initialCollision)};
}

function validateWorld(pkg, base, manifest) {
  const world = json(join(base, pkg.world));
  assert.equal(world.id, pkg.id);
  const names = levels.worlds.find(w => w.id === pkg.id);
  assert.deepEqual(world.levels.map(({id, number, name}) => ({id, number, name})), names.levels, pkg.id);
  const html = readFileSync(join(base, pkg.preview), 'utf8');
  const snapshot = JSON.parse(html.match(/<script type="application\/json" id="world-data">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(snapshot.renderOrder, world.renderOrder, pkg.id);
  assert.equal(snapshot.baselineY, world.baselineY);
  assert.deepEqual(snapshot.levels.map(previewGeometry), world.levels.map(previewGeometry), pkg.id + ' preview data');
  const spriteIds = new Set(Array.isArray(manifest.sprites) ? manifest.sprites.map(s => s.id) : Object.keys(manifest.sprites));
  let offset = 0;
  for (const room of world.levels) {
    assert.equal(room.offsetX, offset, room.id);
    offset += room.width;
    for (const layer of ['background', 'terrain', 'initial-objects', 'map']) assert(room.layers[layer], room.id + ' ' + layer);
    for (const [layer, name] of Object.entries(room.layers)) {
      assert(layer === 'map' || world.renderOrder.includes(layer), room.id + ' ' + layer);
      texture(base, name, room.width, room.height);
    }
    visit(room, (key, val) => {
      if (key === 'asset' || key.endsWith('Asset')) assert(spriteIds.has(val), room.id + ' missing sprite ' + val);
    });
  }
  assert.equal(world.width, offset, pkg.id);
  texture(base, pkg.continuousMap, offset, world.height);
  worlds.set(pkg.id, world);
}

for (const pkg of packages.values()) {
  const base = join(root, pkg.directory);
  for (const [key, name] of Object.entries(pkg)) {
    if (!['id', 'group', 'directory'].includes(key)) resolveFile(base, name);
    if (name.endsWith('.json')) json(join(base, name));
    if (name.endsWith('.png')) texture(base, name);
  }
  const manifest = json(join(base, pkg.manifest));
  if (pkg.group === 'audio') {
    validateAudio(base, manifest);
    continue;
  }
  visit(manifest, (key, value, parent) => {
    if (typeof value !== 'string') return;
    if (value.endsWith('.png')) texture(base, value, parent.width, parent.height);
    if (/\.(json|html|txt|md)(#.*)?$/.test(value)) resolveFile(base, value);
  });
  if (pkg.group === 'characters') validateAtlas(base, manifest);
  if (pkg.group === 'worlds') validateWorld(pkg, base, manifest);
}

for (const id of levels.demoWorldOrder) roomOrder.push(...worlds.get(id).levels);
assert.equal(worlds.size, levels.demoWorldOrder.length);
assert.equal(new Set(roomOrder.map(room => room.id)).size, roomOrder.length);
roomOrder.forEach((room, i) => assert.equal(room.exit.next, roomOrder[i + 1]?.id ?? null, room.id + ' exit'));

for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  if (file.endsWith('.png')) assert(pngs.has(file), 'Unlisted PNG: ' + relative(root, file));
  if (file.endsWith('.md')) {
    const links = readFileSync(file, 'utf8').matchAll(/\]\(([^)]+)\)/g);
    for (const [, link] of links) {
      if (!link.startsWith('#') && !/^https?:/.test(link)) statSync(resolve(dirname(file), link.split('#')[0]));
    }
  }
}
console.log('Validated ' + packages.size + ' packages, ' + pngs.size + ' PNGs and ' + roomOrder.length + ' rooms.');
console.log('Validated ' + audioFiles.size + ' audio file' + (audioFiles.size === 1 ? '' : 's') + '.');
