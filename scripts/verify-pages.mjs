import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { versionedResource } from '../web-game/resource-url.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const pngSignature = Buffer.from('89504e470d0a1a0a', 'hex');

function inspectHtml(html) {
  assert.ok(html.includes('<meta name="game-edition" content="release">'), 'Missing release markup');
  assert.ok(html.includes('id="start"'), 'Missing Start button');
  const version = html.match(/<meta name="game-build" content="([a-f0-9]{32})">/)?.[1];
  assert.ok(version, 'Missing game-build version');
  const embedded = html.match(/<script id="game-data" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  const data = JSON.parse(embedded);
  assert.equal(data.buildVersion, version, 'Runtime data has a different release version');

  const url = file => versionedResource(version, file);
  const scripts = Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g), match => match[1]);
  assert.deepEqual(scripts, ['audio.js', 'cinematics.js', 'game.js', 'engine.js'].map(url), 'Unexpected release scripts');
  const stylesheet = html.match(/<link rel="stylesheet" href="([^"]+)">/)?.[1];
  assert.equal(stylesheet, url('game.css'), 'Unexpected release stylesheet');
  const home = html.match(/<link rel="preload" as="image" href="([^"]+)"/)?.[1];
  assert.equal(home, url('textures/' + data.home.manifest.background.webTexture), 'Unexpected home preload');

  const cave = data.ice.world.levels.find(room => room.id === 'i06');
  const theme = data.audio.manifest.bgm.find(asset => asset.id === 'BGM_01');
  const click = data.audio.manifest.sfx.find(asset => asset.id === 'SFX_01');
  return {
    version,
    resources: [...scripts, stylesheet, home, url('textures/' + cave.texture),
      url(data.mage.base + data.mage.manifest.image), url(data.audio.base + theme.file),
      url(data.audio.base + click.file), 'stats.html'],
  };
}

function insideRelease(base, file) {
  const url = new URL(file, base);
  assert.ok(url.href.startsWith(base.href), 'Resource outside the release directory: ' + file);
  return url;
}

export async function describePages(directory) {
  const base = pathToFileURL(resolve(directory) + sep);
  const entry = await readFile(new URL('index.html', base));
  const { version, resources } = inspectHtml(entry.toString('utf8'));
  const hashes = await Promise.all(resources.map(async file =>
    [file, sha256(await readFile(insideRelease(base, file)))]));
  return { version, entry: sha256(entry), resources: Object.fromEntries(hashes) };
}

async function download(url, cache = 'default') {
  const response = await fetch(url, { cache, redirect: 'error', signal: AbortSignal.timeout(12_000) });
  assert.ok(response.ok, `${url} returned HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function verifyPages(pageUrl, expected, { attempts = 5, delay = 4000 } = {}) {
  const base = new URL(pageUrl.endsWith('/') ? pageUrl : pageUrl + '/');
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const entry = await download(base, 'no-cache');
      const { version, resources } = inspectHtml(entry.toString('utf8'));
      if (version !== expected.version) {
        throw new Error(`Published build does not match the packaged release (expected ${expected.version}, received ${version})`);
      }
      assert.equal(sha256(entry), expected.entry, 'Published entry differs from the packaged HTML');
      assert.deepEqual(resources, Object.keys(expected.resources), 'Published resource references differ from the package');
      await Promise.all(resources.map(async file => {
        const url = insideRelease(base, file);
        const bytes = await download(url);
        assert.equal(sha256(bytes), expected.resources[file], 'Published bytes differ for ' + file);
        if (url.pathname.endsWith('/engine.js')) assert.ok(bytes.includes('function startCast('), 'Missing cast logic');
        if (url.pathname.endsWith('.png')) assert.ok(bytes.subarray(0, 8).equals(pngSignature), 'Invalid mage PNG');
        if (file === 'stats.html') assert.ok(bytes.includes('id="online"'), 'Missing dashboard counter');
      }));
      return version;
    } catch (error) {
      if (attempt === attempts) throw error;
      console.warn(`Pages check ${attempt}/${attempts}: ${error.message}`);
      await setTimeout(delay);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, directory] = process.argv.slice(2);
  if (command === '--describe' && directory) {
    console.log(JSON.stringify(await describePages(directory)));
  } else if (command === '--verify') {
    const expected = JSON.parse(process.env.EXPECTED_RELEASE);
    const version = await verifyPages(process.env.PAGE_URL, expected);
    console.log('Verified published game and dashboard for build ' + version + '.');
  } else {
    throw new Error('Use --describe <build directory> or --verify with PAGE_URL and EXPECTED_RELEASE');
  }
}
