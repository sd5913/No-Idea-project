const { readFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { extname, resolve, sep } = require('node:path');

async function serveBuild(directory) {
  const project = '/No-Idea-project/';
  const mimeTypes = {
    '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.webp': 'image/webp',
  };
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const file = resolve(directory, pathname.slice(project.length) || 'index.html');
    try {
      if (!pathname.startsWith(project) || !file.startsWith(directory + sep)) throw new Error('Outside the test site');
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': mimeTypes[extname(file)], 'Content-Length': body.length });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}${project}`,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}

module.exports = { serveBuild };
