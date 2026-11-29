import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const localRequire = createRequire(new URL('../testfolder/package.json', import.meta.url));
const { chromium } = localRequire('playwright');
const readJson = async file => JSON.parse(await readFile(resolve(root, file), 'utf8'));
const catalog = await readJson('assets/catalog.json');
const browser = await chromium.launch();

try {
  const page = await browser.newPage();
  async function render(files, target, widthLimit, quality) {
    const sources = await Promise.all(files.map(async file =>
      'data:image/png;base64,' + (await readFile(resolve(root, file))).toString('base64')
    ));
    const encoded = await page.evaluate(async ({ sources, widthLimit, quality }) => {
      const images = await Promise.all(sources.map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }));
      const canvas = document.createElement('canvas');
      const [first] = images;
      const scale = Math.min(1, widthLimit / first.width);
      canvas.width = Math.round(first.width * scale);
      canvas.height = Math.round(first.height * scale);
      const ctx = canvas.getContext('2d');
      for (const image of images) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const webp = canvas.toDataURL('image/webp', quality);
      if (!webp.startsWith('data:image/webp;base64,')) throw new Error('This browser cannot encode WebP');
      return webp.split(',')[1];
    }, { sources, widthLimit, quality });
    const output = resolve(root, 'web-game/textures', target);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, Buffer.from(encoded, 'base64'));
  }

  for (const pkg of catalog.packages) {
    const base = 'assets/' + pkg.directory + '/';
    if (pkg.world) {
      const world = await readJson(base + pkg.world);
      for (const room of world.levels) {
        const files = world.staticRenderOrder.filter(layer => room.layers[layer]).map(layer => base + room.layers[layer]);
        await render(files, pkg.id + '/' + room.id + '.webp', room.width, .86);
      }
    } else if (pkg.id === 'home') {
      const home = await readJson(base + pkg.manifest);
      await render([base + home.background.file], 'home.webp', 1672, .84);
    } else if (pkg.id === 'game') {
      const hud = await readJson(base + pkg.manifest);
      for (const [id, backdrop] of Object.entries(hud.backgrounds)) {
        await render([base + backdrop.file], 'hud/' + id + '.webp', 420, .75);
      }
    } else if (pkg.id === 'effects') {
      const manifest = await readJson(base + pkg.manifest);
      for (const [id, effect] of Object.entries(manifest.sprites)) {
        await render([base + effect.file], 'effects/' + id + '.webp', 400, .84);
      }
    }
  }
} finally {
  await browser.close();
}
