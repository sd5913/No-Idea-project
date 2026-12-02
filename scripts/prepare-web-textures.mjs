import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const localRequire = createRequire(new URL('../testfolder/package.json', import.meta.url));
const { chromium } = localRequire('playwright');
const readJson = async file => JSON.parse(await readFile(resolve(root, file), 'utf8'));
const catalog = await readJson('assets/catalog.json');
const rooms = new Set(process.argv.slice(2).map(arg => {
  const match = /^--room=([a-z]+\/[a-z]\d+)$/.exec(arg);
  if (!match) throw new Error('Expected --room=world/room');
  return match[1];
}));
const remaining = new Set(rooms);
const browser = await chromium.launch();

function seamRowOffset(left, right) {
  if (right.collision.solids?.some(block => block.closedEntrance)) return null;
  if (!left?.exit?.surfaceJoin || left.exit.next !== right.id) return 0;
  const leftGround = left.collision.ground.find(({ x, width }) => x + width === left.width);
  const rightGround = right.collision.ground.find(({ x }) => x === 0);
  return leftGround && rightGround ? rightGround.y - leftGround.y : 0;
}

try {
  const page = await browser.newPage();
  const pngSources = files => Promise.all(files.map(async file =>
      'data:image/png;base64,' + (await readFile(resolve(root, file))).toString('base64')
  ));

  async function save(target, encoded) {
    const output = resolve(root, 'web-game/textures', target);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, Buffer.from(encoded, 'base64'));
  }

  async function saveRoom(world, room, encoded) {
    const key = world + '/' + room.id;
    if (!rooms.size || remaining.delete(key)) await save(key + '.webp', encoded);
  }

  await page.evaluate(() => {
    window.composeTexture = async (sources, widthLimit) => {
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
      return canvas;
    };
    window.encodeTexture = (canvas, quality) => {
      const webp = canvas.toDataURL('image/webp', quality);
      if (!webp.startsWith('data:image/webp;base64,')) throw new Error('This browser cannot encode WebP');
      return webp.split(',')[1];
    };
    window.blendRoomEdges = (left, right, rowOffset) => {
      // The two textures use independent scenery and tile variants. Fade their
      // shared edge in source rows that align when the game projects the rooms.
      const width = 24;
      const leftY = Math.max(0, -rowOffset);
      const rightY = Math.max(0, rowOffset);
      const height = Math.min(left.height - leftY, right.height - rightY);
      if (height <= 0) return;
      const leftContext = left.getContext('2d');
      const rightContext = right.getContext('2d');
      const end = leftContext.getImageData(left.width - width, leftY, width, height);
      const start = rightContext.getImageData(0, rightY, width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const tail = (y * width + width - 1 - x) * 4;
          const head = (y * width + x) * 4;
          const progress = 1 - x / (width - 1);
          const mix = .5 * progress ** 2 * (3 - 2 * progress);
          for (let channel = 0; channel < 4; channel++) {
            const a = end.data[tail + channel];
            const b = start.data[head + channel];
            end.data[tail + channel] = a + (b - a) * mix;
            start.data[head + channel] = b + (a - b) * mix;
          }
        }
      }
      leftContext.putImageData(end, left.width - width, leftY);
      rightContext.putImageData(start, 0, rightY);
    };
  });

  async function render(files, target, widthLimit, quality) {
    const sources = await pngSources(files);
    const encoded = await page.evaluate(async ({ sources, widthLimit, quality }) =>
      window.encodeTexture(await window.composeTexture(sources, widthLimit), quality),
    { sources, widthLimit, quality });
    await save(target, encoded);
  }

  for (const pkg of catalog.packages) {
    const base = 'assets/' + pkg.directory + '/';
    if (rooms.size && (!pkg.world || ![...rooms].some(room => room.startsWith(pkg.id + '/')))) continue;
    if (pkg.world) {
      const world = await readJson(base + pkg.world);
      let previousRoom;
      for (const room of world.levels) {
        const files = world.staticRenderOrder.filter(layer => room.layers[layer]).map(layer => base + room.layers[layer]);
        const sources = await pngSources(files);
        const rowOffset = seamRowOffset(previousRoom, room);
        const encoded = await page.evaluate(async ({ sources, width, rowOffset }) => {
          const current = await window.composeTexture(sources, width);
          const previous = window.previousTexture;
          window.previousTexture = current;
          if (!previous) return null;
          if (rowOffset !== null) window.blendRoomEdges(previous, current, rowOffset);
          return window.encodeTexture(previous, .86);
        }, { sources, width: room.width, rowOffset });
        if (previousRoom) await saveRoom(pkg.id, previousRoom, encoded);
        previousRoom = room;
      }
      const last = await page.evaluate(() => {
        const texture = window.previousTexture;
        window.previousTexture = null;
        return window.encodeTexture(texture, .86);
      });
      await saveRoom(pkg.id, previousRoom, last);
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
  if (remaining.size) throw new Error('Unknown room: ' + [...remaining].join(', '));
} finally {
  await browser.close();
}
