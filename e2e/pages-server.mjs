#!/usr/bin/env node
/**
 * A tiny static server that behaves like GitHub Pages for this site: everything lives under the base path
 * (`/angular-gridwise/`), a folder serves its index.html, and any missing file gets 404.html with status 404 (docs.yml
 * copies index.html to 404.html, which is how deep links boot the SPA). Requests outside the base path get a plain
 * 404, so a root-absolute URL in the site fails the e2e run instead of passing by luck.
 *
 * usage: node e2e/pages-server.mjs <dir> <base> <port>
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const [dir, base, port] = process.argv.slice(2);
const root = resolve(dir);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

function send(res, status, file) {
  res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (!path.startsWith(base)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end(`Not under ${base}: ${path}`);
    return;
  }
  let file = normalize(join(root, path.slice(base.length)));
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (existsSync(file)) send(res, 200, file);
  else send(res, 404, join(root, '404.html'));
}).listen(Number(port), () => console.log(`Serving ${root} at http://localhost:${port}${base}`));
