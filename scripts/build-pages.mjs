import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const sourceAssets = new URL('assets/assets/', root);
const output = new URL('_site/', root);
const read = path => readFile(new URL(path, root), 'utf8');
const readJson = async path => JSON.parse(await readFile(new URL(path, sourceAssets), 'utf8'));

const [demo, markup, catalog, css, frontend] = await Promise.all([
  read('Elemental_Journey_Integrated.html'),
  read('web-game/play.html'),
  readJson('catalog.json'),
  read('web-game/game.css'),
  read('web-game/game.js'),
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
const data = Object.fromEntries(await Promise.all(catalog.packages.map(async pkg => {
  const dir = pkg.directory + '/';
  const manifest = await readJson(dir + pkg.manifest);
  const asset = { base: 'assets/' + dir, manifest };
  function findPngs(value) {
    if (typeof value === 'string' && value.endsWith('.png')) resources.add(dir + value);
    else if (value && typeof value === 'object') Object.values(value).forEach(findPngs);
  }
  if (pkg.world) {
    asset.world = await readJson(dir + pkg.world);
    findPngs(manifest.sprites);
    for (const room of asset.world.levels) {
      for (const layer of asset.world.staticRenderOrder) {
        if (room.layers[layer]) resources.add(dir + room.layers[layer]);
      }
    }
  } else if (pkg.id === 'mage') {
    resources.add(dir + manifest.image);
  } else {
    const {preview, ...runtime} = manifest;
    findPngs(runtime);
  }
  if (pkg.copy) asset.copy = await readJson(dir + pkg.copy);
  return [pkg.id, asset];
})));
const gamePackage = catalog.packages.find(pkg => pkg.id === 'game');
data.levels = await readJson(gamePackage.directory + '/' + gamePackage.levels);

const simulation = demo.match(/<script>([\s\S]*?)<\/script>/)?.[1];
if (!simulation) throw new Error('Could not find the Demo game script.');
const shell = '<!doctype html>\n<html lang="en">\n<head>\n' +
  '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
  '<meta name="playtest-api" content="' + origin + '">\n' +
  '<meta name="description" content="A side-scrolling elemental puzzle game across Jungle, Ice, and Volcano.">\n' +
  '<title>Elemental Journey</title>\n<link rel="stylesheet" href="game.css">\n</head>\n<body>\n' +
  markup + '\n<script id="game-data" type="application/json">' +
  JSON.stringify(data).replaceAll('<', '\\u003c') +
  '</script>\n<script src="game.js"></script>\n<script>\n' + simulation + '\n</script>\n</body>\n</html>\n';

const marker = '<meta name="playtest-api" content="">';
const stats = await read('analytics/stats.html');
if (!stats.includes(marker)) throw new Error('Missing playtest configuration in analytics/stats.html');
await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(new URL('index.html', output), shell),
  writeFile(new URL('game.css', output), css),
  writeFile(new URL('game.js', output), frontend),
  writeFile(new URL('stats.html', output), stats.replace(marker, '<meta name="playtest-api" content="' + origin + '">')),
  ...Array.from(resources, async file => {
    const dest = new URL('assets/' + file, output);
    await mkdir(new URL('.', dest), { recursive: true });
    await copyFile(new URL(file, sourceAssets), dest);
  }),
]);
console.log('Built Elemental Journey in _site/ with ' + resources.size + ' runtime textures.');
