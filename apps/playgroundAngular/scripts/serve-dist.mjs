import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
]);

function readOption(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

const entry = readOption('--entry', 'default');
const portValue = readOption('--port', '4175');

if (entry !== 'default' && entry !== 'legacy' && entry !== 'stage3a-test') {
  throw new Error(`Unsupported entry: ${entry ?? ''}`);
}

const port = Number(portValue);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error(`Invalid port: ${portValue ?? ''}`);
}

const appRoot = fileURLToPath(new URL('..', import.meta.url));
const browserRoot = resolve(appRoot, 'dist', 'playground-angular', entry, 'browser');
const browserPrefix = `${browserRoot}${sep}`;

function resolveRequestPath(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl ?? '/', 'http://localhost').pathname);
  } catch {
    return null;
  }
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidate = resolve(browserRoot, relativePath);

  if (candidate !== browserRoot && !candidate.startsWith(browserPrefix)) {
    return null;
  }

  return candidate;
}

const server = createServer(async (request, response) => {
  const requestedPath = resolveRequestPath(request.url);
  if (requestedPath === null) {
    response.writeHead(400).end('Invalid path');
    return;
  }

  let filePath = requestedPath;
  try {
    const metadata = await stat(filePath);
    if (metadata.isDirectory()) {
      filePath = resolve(filePath, 'index.html');
    }
    await stat(filePath);
  } catch {
    response.writeHead(404).end('Not found');
    return;
  }

  response.writeHead(200, {
    'Content-Type': MIME_TYPES.get(extname(filePath)) ?? 'application/octet-stream',
  });
  createReadStream(filePath).pipe(response);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Serving Angular ${entry} build at http://127.0.0.1:${port}`);
});
