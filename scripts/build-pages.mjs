import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { versionedResource } from '../web-game/resource-url.mjs';

const root = new URL('../', import.meta.url);
const sourceAssets = new URL('assets/', root);
const localAudio = process.argv.slice(2).includes('--local-audio');
const outputDir = localAudio ? '_site-audio/' : '_site/';
const output = new URL(outputDir, root);
const read = path => readFile(new URL(path, root), 'utf8');
const readJson = async path => JSON.parse(await readFile(new URL(path, sourceAssets), 'utf8'));

const [engine, markup, catalog, css, frontend, audio, cinematics, cinematicMarkup] = await Promise.all([
  read('web-game/engine.js'),
  read('web-game/play.html'),
  readJson('catalog.json'),
  read('web-game/game.css'),
  read('web-game/game.js'),
  read('web-game/audio.js'),
  read('web-game/cinematics.js'),
  read('web-game/cinematics.html'),
]);

const api = process.env.PLAYTEST_API_URL?.trim() || '';
let origin = '';
if (api) {
  const url = new URL(api);
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if ((!local && url.protocol !== 'https:') || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('PLAYTEST_API_URL must be an HTTPS origin (HTTP is accepted for localhost)');
  }
  origin = url.origin;
}

const resources = new Set();
const webTextures = new Set();
const audioFiles = new Set();
const data = Object.fromEntries(await Promise.all(catalog.packages.map(async pkg => {
  const dir = pkg.directory + '/';
  const manifest = await readJson(dir + pkg.manifest);
  const asset = { base: 'assets/' + dir, manifest };
  function findPngs(value) {
    if (typeof value === 'string' && value.endsWith('.png')) resources.add(dir + value);
    else if (value && typeof value === 'object') Object.values(value).forEach(findPngs);
  }
  if (pkg.group === 'audio') {
    manifest.sfx = manifest.sfx.filter(sound => sound.integrationStatus !== 'retired');
    for (const sound of [...manifest.sfx, ...manifest.bgm]) audioFiles.add(dir + sound.file);
  } else if (pkg.world) {
    asset.world = await readJson(dir + pkg.world);
    findPngs(manifest.sprites);
    for (const room of asset.world.levels) {
      room.texture = pkg.id + '/' + room.id + '.webp';
      webTextures.add(room.texture);
    }
  } else if (pkg.id === 'mage') {
    resources.add(dir + manifest.image);
  } else if (pkg.id === 'effects') {
    for (const [id, sprite] of Object.entries(manifest.sprites)) {
      sprite.webTexture = 'effects/' + id + '.webp';
      webTextures.add(sprite.webTexture);
    }
  } else {
    const {preview, ...runtime} = manifest;
    if (pkg.id === 'home') {
      const { background, ...required } = runtime;
      background.webTexture = 'home.webp';
      webTextures.add(background.webTexture);
      findPngs(required);
    } else if (pkg.id === 'game') {
      const { backgrounds, ...required } = runtime;
      for (const [id, backdrop] of Object.entries(backgrounds)) {
        backdrop.webTexture = 'hud/' + id + '.webp';
        webTextures.add(backdrop.webTexture);
      }
      findPngs(required);
    } else findPngs(runtime);
  }
  if (pkg.copy) asset.copy = await readJson(dir + pkg.copy);
  return [pkg.id, asset];
})));
const gamePackage = catalog.packages.find(pkg => pkg.id === 'game');
data.levels = await readJson(gamePackage.directory + '/' + gamePackage.levels);

const marker = '<meta name="playtest-api" content="">';
const statsStylesheet = '<link rel="stylesheet" href="../web-game/game.css">';
const stats = await read('analytics/stats.html');
if (!stats.includes(marker) || !stats.includes(statsStylesheet)) throw new Error('Missing release markup in analytics/stats.html');
const [review, reviewScript] = localAudio
  ? await Promise.all([read('web-game/cinematic-review.html'), read('web-game/cinematic-review.js')])
  : [];

function entryPages(version) {
  const url = path => versionedResource(version, path);
  const script = file => '<script src="' + url(file) + '"></script>\n';
  const head = '<!doctype html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta name="game-build" content="' + version + '">\n';
  const stylesheet = '<link rel="stylesheet" href="' + url('game.css') + '">\n';
  const sharedRuntime = cinematicMarkup + '\n<script id="game-data" type="application/json">' +
    JSON.stringify({ ...data, buildVersion: version }).replaceAll('<', '\\u003c') + '</script>\n' +
    '<script>globalThis.elementalJourneyResourceUrl = (' + versionedResource.toString() + ').bind(null, ' +
    JSON.stringify(version) + ');</script>\n' + script('audio.js') + script('cinematics.js');
  const footer = '</body>\n</html>\n';
  const shell = head +
    '<meta name="game-edition" content="release">\n' +
    '<meta name="playtest-api" content="' + origin + '">\n' +
    '<meta name="description" content="A side-scrolling elemental puzzle game across Jungle, Ice, and Volcano.">\n' +
    '<link rel="preload" as="image" href="' + url('textures/' + data.home.manifest.background.webTexture) +
    '" fetchpriority="high">\n' +
    '<title>Elemental Journey</title>\n' + stylesheet + '</head>\n<body>\n' +
    markup + '\n' + sharedRuntime + script('game.js') + script('engine.js') + footer;
  const dashboard = stats.replace(marker, '<meta name="playtest-api" content="' + origin + '">')
    .replace(statsStylesheet, stylesheet.trimEnd());
  const pages = [['index.html', shell], ['stats.html', dashboard]];
  if (localAudio) pages.push(['review.html', head +
    '<title>Story preview · Elemental Journey</title>\n' + stylesheet + '</head>\n<body>\n' +
    review + '\n' + sharedRuntime + script('cinematic-review.js') + footer]);
  return pages;
}

const files = new Map([
  ['game.css', css], ['game.js', frontend], ['audio.js', audio], ['cinematics.js', cinematics], ['engine.js', engine],
  ...await Promise.all([
    ...Array.from([...resources, ...audioFiles], async file => ['assets/' + file, await readFile(new URL(file, sourceAssets))]),
    ...Array.from(webTextures, async file => ['textures/' + file, await readFile(new URL('web-game/textures/' + file, root))]),
  ]),
]);
if (localAudio) files.set('cinematic-review.js', reviewScript);

// Hash the exact package inputs, using the generated pages before the version is inserted.
const inputs = new Map([...files, ...entryPages('')]);
const fingerprint = createHash('sha256');
for (const file of [...inputs.keys()].sort()) {
  const digest = createHash('sha256').update(inputs.get(file)).digest('hex');
  fingerprint.update(JSON.stringify([file, digest]) + '\n');
}
const version = fingerprint.digest('hex').slice(0, 32);

await mkdir(output, { recursive: true });
// Start with the current audio inventory on every build.
await rm(new URL(data.audio.base, output), { recursive: true, force: true });
await Promise.all([...files, ...entryPages(version)].map(async ([file, contents]) => {
  const dest = new URL(file, output);
  await mkdir(new URL('.', dest), { recursive: true });
  await writeFile(dest, contents);
}));
console.log('Built Elemental Journey in ' + outputDir + ' with ' + (resources.size + webTextures.size) +
  ' runtime textures and ' + audioFiles.size + ' audio files. Build ' + version + '.');
