const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { copyFile, cp, mkdir, mkdtemp, rm, symlink } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

async function createReleaseWorkspace({ editableAssets = false } = {}) {
  const repo = join(__dirname, '../..');
  const root = await mkdtemp(join(tmpdir(), 'elemental-release-'));
  const close = () => rm(root, { recursive: true, force: true });
  try {
    await Promise.all([
      cp(join(repo, 'web-game'), join(root, 'web-game'), { recursive: true }),
      editableAssets ? cp(join(repo, 'assets'), join(root, 'assets'), { recursive: true })
        : symlink(join(repo, 'assets'), join(root, 'assets'), 'dir'),
      symlink(join(repo, 'analytics'), join(root, 'analytics'), 'dir'),
      mkdir(join(root, 'scripts')),
    ]);
    const script = join(root, 'scripts/build-pages.mjs');
    await copyFile(join(repo, 'scripts/build-pages.mjs'), script);
    return {
      root, close,
      build({ local = false, api = '' } = {}) {
        execFileSync(process.execPath, [script, ...(local ? ['--local-audio'] : [])], {
          cwd: root, env: { ...process.env, PLAYTEST_API_URL: api }, stdio: 'pipe',
        });
        const site = join(root, local ? '_site-audio' : '_site');
        const html = readFileSync(join(site, 'index.html'), 'utf8');
        const version = html.match(/<meta name="game-build" content="([a-f0-9]{32})">/)[1];
        return { site, html, version };
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}

module.exports = { createReleaseWorkspace };
