import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const mod = await server.ssrLoadModule('/src/entry-server.ts');
  const html = await mod.render();
  if (!html.includes('<div')) {
    throw new Error('SSR HTML did not include a host element');
  }
  if (html.includes('lfg-grid-surface')) {
    throw new Error('SSR HTML constructed a Grid surface');
  }
  if (!html.includes('installed-consumer-grid') && !html.includes('grid-host')) {
    throw new Error('SSR HTML did not include the consumer host');
  }
  console.log(`SSR host-only HTML ok (${html.length} bytes)`);
} finally {
  await server.close();
}
