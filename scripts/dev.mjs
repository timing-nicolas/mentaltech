// Servidor de desarrollo local — SOLO para pruebas (no se despliega).
// Emula lo justo de Vercel: sirve archivos estáticos + las funciones de /api,
// con cleanUrls (/verificar -> verificar.html).
//
// Uso:
//   FIRMA_SECRET=xxx ADMIN_PASSWORD=yyy node scripts/dev.mjs [puerto]
//
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2]) || 4321;

const handlers = {
  '/api/verificar': require(join(ROOT, 'api/verificar.js')),
  '/api/generar': require(join(ROOT, 'api/generar.js')),
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function wrapRes(res) {
  res.status = (n) => { res.statusCode = n; return res; };
  res.json = (o) => { res.setHeader('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  return res;
}

async function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { resolve({}); }
    });
  });
}

async function serveStatic(pathname, res) {
  // cleanUrls: /verificar -> verificar.html ; / -> index.html
  let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  let file = join(ROOT, rel);
  try {
    const s = await stat(file).catch(() => null);
    if (!s || s.isDirectory()) {
      if (!extname(rel)) file = join(ROOT, rel + '.html'); // clean URL
    }
    const buf = await readFile(file);
    res.setHeader('content-type', MIME[extname(file)] || 'application/octet-stream');
    res.end(buf);
  } catch {
    res.statusCode = 404;
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end('<h1>404</h1>');
  }
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  wrapRes(res);

  const handler = handlers[u.pathname];
  if (handler) {
    req.query = Object.fromEntries(u.searchParams.entries());
    req.body = req.method === 'POST' ? await readBody(req) : {};
    try { await handler(req, res); } catch (e) { res.status(500).json({ ok: false, error: 'crash', detail: String(e) }); }
    return;
  }
  await serveStatic(u.pathname, res);
});

server.listen(PORT, () => {
  console.log(`dev-server en http://localhost:${PORT}`);
  console.log(`FIRMA_SECRET: ${process.env.FIRMA_SECRET ? 'OK' : 'FALTA'} · ADMIN_PASSWORD: ${process.env.ADMIN_PASSWORD ? 'OK' : 'FALTA'}`);
});
