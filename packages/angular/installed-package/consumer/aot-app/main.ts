import { installDom } from './install-dom.js';

installDom();

const zoneless = process.argv.includes('--zoneless');
if (!zoneless) {
  await import('zone.js');
}
const { bootPackedApp } = await import('./app.js');
await bootPackedApp(zoneless);
console.log(`ok packed-aot-app-ran mode=${zoneless ? 'zoneless' : 'zone'}`);
