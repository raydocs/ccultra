import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoStartPage } from '../src/demo-start.mjs';
import { previewReady } from './preview-ready.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../dist/preview');
const port = Number(process.env.PORT || 8746);
if (!existsSync(root)) throw new Error('Run npm run build first.');
const demoStart = process.argv[2] === '--demo-start' ? demoStartPage() : null;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
createServer((req, res) => {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{Allow:'GET, HEAD'}).end(); return; }
  let url, pathname;
  try {
    url = new URL(req.url, 'http://localhost');
    pathname = decodeURIComponent(url.pathname);
  }
  catch { res.writeHead(400).end(); return; }
  if (pathname === '/' && demoStart) {
    res.writeHead(200, {'Content-Type':types['.html'],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : demoStart);
    return;
  }
  let path = resolve(root, '.' + pathname);
  if ((path !== root && !path.startsWith(root + sep)) || !existsSync(path)) {
    res.writeHead(404).end(); return;
  }
  if (statSync(path).isDirectory()) {
    if (!pathname.endsWith('/')) { res.writeHead(308, {Location:url.pathname + '/' + url.search}).end(); return; }
    path = resolve(path, 'index.html');
    if (!existsSync(path)) { res.writeHead(404).end(); return; }
  }
  res.writeHead(200, {'Content-Type':types[extname(path)] || 'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  if (req.method === 'HEAD') res.end();
  else createReadStream(path).pipe(res);
}).listen(port,'127.0.0.1',() => {
  if (!demoStart) console.log(`预览：http://127.0.0.1:${port}/ccso/  /ccultr/  /claudcc/`);
  previewReady(port);
});
