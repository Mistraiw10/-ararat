import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';

const root = resolve('dist');
const base = process.env.SITE_BASE || '/';
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!pathname.startsWith(base)) throw new Error('Outside site');
    let file = resolve(root, pathname.slice(base.length));
    const route = relative(root, file);
    if (route === '..' || route.startsWith('..' + sep) || resolve(root, route) !== file) {
      throw new Error('Outside site');
    }
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith('/')) {
        response.writeHead(308, { Location: encodeURI(pathname + '/') }).end();
        return;
      }
      file = resolve(file, 'index.html');
    }
    const body = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'text/plain; charset=utf-8' }).end(body);
  } catch {
    try {
      const body = await readFile(resolve(root, '404.html'));
      response.writeHead(404, { 'Content-Type': types['.html'] }).end(body);
    } catch {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Сначала выполните npm run build.');
    }
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + base));

