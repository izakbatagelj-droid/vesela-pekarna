#!/usr/bin/env node
// Vnaprej izračuna geometrije strank: node scripts/speci-like.mjs [--preveri]
// Poženi po vsaki spremembi src/view/liki/{gradnja,obraz,oblacila,videz,priprava}.ts.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const M = 'src/view/liki/', cilj = `${M}liki.bin`;
const h = createHash('sha1'); for (const f of ['gradnja', 'obraz', 'oblacila', 'videz', 'priprava']) h.update(readFileSync(`${M}${f}.ts`)); const odtis = h.digest('hex').slice(0, 12);
if (process.argv.includes('--preveri')) {
  const b = existsSync(cilj) ? readFileSync(cilj) : Buffer.alloc(4), star = b.length > 4 && JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).odtis === odtis;
  console.log(star ? 'liki.bin je svež.' : 'liki.bin je zastarel: node scripts/speci-like.mjs'); process.exit(star ? 0 : 1);
}
const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { LIKI, geometrijeLika } = await s.ssrLoadModule(`/${M}videz.ts`), { zapisi } = await s.ssrLoadModule(`/${M}priprava.ts`);
const t = performance.now(), b = zapisi(new Map(LIKI.map((id) => [id, geometrijeLika(id)])), odtis); writeFileSync(cilj, b);
console.log(`${cilj}: ${(b.length / 1e6).toFixed(2)} MB, ${LIKI.length} likov, ${(performance.now() - t).toFixed(0)} ms`); await s.close(); process.exit(0);
