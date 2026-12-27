import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve('.output/public');
const host = '127.0.0.1';
const port = Number(process.env.PORT || 4173);

const redirects = new Map([
  ['/jukebox', '/'],
  ['/jukebox/', '/'],
]);

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function safeJoin(urlPath) {
  const decoded = decodeURIComponent(urlPath).replace(/^\/+/, '');
  const normalized = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  return join(root, normalized);
}

function resolveFile(urlPath) {
  const candidates = [];
  if (urlPath.endsWith('/')) {
    candidates.push(safeJoin(`${urlPath}index.html`));
  } else {
    candidates.push(safeJoin(urlPath));
    candidates.push(safeJoin(`${urlPath}.html`));
    candidates.push(safeJoin(`${urlPath}/index.html`));
  }

  for (const candidate of candidates) {
    if (candidate.startsWith(root) && existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

createServer((req, res) => {
  const urlPath = new URL(req.url || '/', `http://${host}`).pathname;

  if (redirects.has(urlPath)) {
    res.writeHead(301, { Location: redirects.get(urlPath) });
    res.end();
    return;
  }

  const file = resolveFile(urlPath);
  if (!file) {
    const fallback = join(root, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(existsSync(fallback) ? readFileSync(fallback) : 'Not found');
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentTypes[extname(file)] || 'application/octet-stream',
  });
  res.end(readFileSync(file));
}).listen(port, host, () => {
  console.log(`Serving ${root} at http://${host}:${port}`);
});
