import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { injectRenderedPage, renderPage } from '../.vercel-ssr/entry-server.js';
import { readFile } from 'node:fs/promises';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputRoot = resolve(projectRoot, 'dist');
const template = await readFile(resolve(outputRoot, 'index.html'), 'utf8');
const port = Number(process.env.SSR_PREVIEW_PORT || 4174);
const origin = `http://127.0.0.1:${port}`;
const contentTypes = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff': 'font/woff', '.woff2': 'font/woff2' };

async function staticFile(pathname, response) {
  const filePath = resolve(outputRoot, `.${pathname}`);
  if (!filePath.startsWith(`${outputRoot}${sep}`)) return false;
  try {
    const details = await stat(filePath);
    if (!details.isFile()) return false;
    response.writeHead(200, { 'Content-Type': contentTypes[extname(filePath)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable' });
    createReadStream(filePath).pipe(response);
    return true;
  } catch { return false; }
}

createServer(async (request, response) => {
  const url = new URL(request.url || '/', origin);
  const pathname = url.pathname;
  if (await staticFile(pathname, response)) return;
  if (pathname === '/') { response.writeHead(308, { Location: '/id' }); response.end(); return; }
  if (pathname === '/admin' || pathname.startsWith('/admin/')) { response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow, noarchive' }); response.end(template); return; }
  try {
    const page = await renderPage(pathname, origin, url.search);
    response.writeHead(page.status, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(injectRenderedPage(template, page));
  } catch {
    response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('SSR preview unavailable');
  }
}).listen(port, '127.0.0.1', () => console.log(`SSR preview running at ${origin}`));
