#!/usr/bin/env node
// Posnetek razvojne galerije: node scripts/slika.mjs "m=food&id=krof" izhod.png [sirina] [visina]
// Strežnik Vite se zažene samodejno na prostem vhodu (ali uporabi URL=http://127.0.0.1:8081).
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , poizvedba, izhod, w = '1400', h = '900'] = process.argv;
let url = process.env.URL, srv;
if (!url) { srv = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await srv.listen(); url = `http://127.0.0.1:${srv.httpServer.address().port}`; }
const b = await chromium.launch({ ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 500)); });
p.on('pageerror', (e) => console.log('[izjema]', e.message));
await p.goto(`${url}/vesela-pekarna/dev/galerija.html?${poizvedba}`);
await p.waitForFunction('window.PRIPRAVLJENO', null, { timeout: 120000 });
console.log(JSON.stringify(await p.evaluate('window.PRIPRAVLJENO')));
await p.screenshot({ path: izhod }); await b.close(); await srv?.close();
process.exit(0);
