import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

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

const head = '<!doctype html>\n<html lang="en">\n<head>\n' +
  '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n';
const sharedRuntime = cinematicMarkup + '\n<script id="game-data" type="application/json">' +
  JSON.stringify(data).replaceAll('<', '\\u003c') +
  '</script>\n<script src="audio.js"></script>\n<script src="cinematics.js"></script>\n';
const shell = head +
  '<meta name="game-edition" content="release">\n' +
  '<meta name="playtest-api" content="' + origin + '">\n' +
  '<meta name="description" content="A side-scrolling elemental puzzle game across Jungle, Ice, and Volcano.">\n' +
  '<link rel="preload" as="image" href="textures/home.webp" fetchpriority="high">\n' +
  '<title>Elemental Journey</title>\n<link rel="stylesheet" href="game.css">\n</head>\n<body>\n' +
  markup + '\n' + sharedRuntime + '<script src="game.js"></script>\n<script src="engine.js"></script>\n</body>\n</html>\n';

const marker = '<meta name="playtest-api" content="">';
const stats = await read('analytics/stats.html');
if (!stats.includes(marker)) throw new Error('Missing playtest configuration in analytics/stats.html');
await mkdir(output, { recursive: true });
// Start with the current audio inventory on every build.
await rm(new URL(data.audio.base, output), { recursive: true, force: true });
await Promise.all([
  writeFile(new URL('index.html', output), shell),
  writeFile(new URL('game.css', output), css),
  writeFile(new URL('game.js', output), frontend),
  writeFile(new URL('audio.js', output), audio),
  writeFile(new URL('cinematics.js', output), cinematics),
  writeFile(new URL('engine.js', output), engine),
  writeFile(new URL('stats.html', output), stats.replace(marker, '<meta name="playtest-api" content="' + origin + '">')),
  ...Array.from([...resources, ...audioFiles], async file => {
    const dest = new URL('assets/' + file, output);
    await mkdir(new URL('.', dest), { recursive: true });
    await copyFile(new URL(file, sourceAssets), dest);
  }),
  ...Array.from(webTextures, async file => {
    const dest = new URL('textures/' + file, output);
    await mkdir(new URL('.', dest), { recursive: true });
    await copyFile(new URL('web-game/textures/' + file, root), dest);
  }),
]);
if (localAudio) {
  const [review, reviewScript] = await Promise.all([read('web-game/cinematic-review.html'), read('web-game/cinematic-review.js')]);
  await Promise.all([
    writeFile(new URL('review.html', output), head +
      '<title>Story preview · Elemental Journey</title>\n<link rel="stylesheet" href="game.css">\n</head>\n<body>\n' +
      review + '\n' + sharedRuntime + '<script src="cinematic-review.js"></script>\n</body>\n</html>\n'),
    writeFile(new URL('cinematic-review.js', output), reviewScript),
  ]);
}
console.log('Built Elemental Journey in ' + outputDir + ' with ' + (resources.size + webTextures.size) +
  ' runtime textures and ' + audioFiles.size + ' audio files.');
