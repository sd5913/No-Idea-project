const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, resolve, sep } = require('node:path');

async function serveBuild(directory, { cacheAssets = false } = {}) {
  const project = '/No-Idea-project/';
  const mimeTypes = {
    '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp',
  };
  const requests = [];
  const server = createServer(async (request, response) => {
    requests.push(request.url);
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const root = typeof directory === 'function' ? directory() : directory;
    const file = resolve(root, pathname.slice(project.length) || 'index.html');
    try {
      if (!pathname.startsWith(project) || !file.startsWith(root + sep)) throw new Error('Outside the test site');
      const body = await readFile(file);
      const type = mimeTypes[extname(file)];
      const headers = { 'Content-Type': type, 'Content-Length': body.length };
      if (cacheAssets) headers['Cache-Control'] = type === 'text/html' ? 'no-store' : 'public, max-age=3600, immutable';
      response.writeHead(200, headers);
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}${project}`,
    requests,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}

module.exports = { serveBuild };
