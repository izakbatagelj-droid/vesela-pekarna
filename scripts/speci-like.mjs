#!/usr/bin/env node
// Vnaprej izračuna geometrije strank: node scripts/speci-like.mjs [--preveri]
// Poženi po vsaki spremembi src/view/liki/{gradnja,obraz,oblacila,videz,priprava,telo}.ts.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
/** Trikotnikov združenega telesa za oddaljene goste. */
const DALEC = 2700;
const M = 'src/view/liki/', cilj = `${M}liki.bin`;
const h = createHash('sha1'); for (const f of ['gradnja', 'obraz', 'oblacila', 'videz', 'priprava', 'telo']) h.update(readFileSync(`${M}${f}.ts`)); const odtis = h.digest('hex').slice(0, 12);
if (process.argv.includes('--preveri')) {
  const b = existsSync(cilj) ? readFileSync(cilj) : Buffer.alloc(4), star = b.length > 4 && JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()).odtis === odtis;
  console.log(star ? 'liki.bin je svež.' : 'liki.bin je zastarel: node scripts/speci-like.mjs'); process.exit(star ? 0 : 1);
}
const s = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { LIKI, geometrijeLika } = await s.ssrLoadModule(`/${M}videz.ts`), { zapisi } = await s.ssrLoadModule(`/${M}priprava.ts`), { zlijTelo, mirnaLega } = await s.ssrLoadModule(`/${M}telo.ts`);
await MeshoptSimplifier.ready; const t = performance.now(), tri = [];
const poenostavi = (id) => {
  const g = geometrijeLika(id), { geometrija: q, polna } = zlijTelo(g), L = mirnaLega(g).map((m) => m.elements), P = q.getAttribute('position').array.slice(), K = q.getAttribute('skinIndex').array, N = q.getAttribute('normal').array, C = q.getAttribute('color').array, n = P.length / 3, A = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const m = L[K[i * 4]]; for (let c = 0; c < 3; c++) { P[i * 3 + c] += m[12 + c]; A[i * 6 + c] = N[i * 3 + c]; A[i * 6 + 3 + c] = Math.sqrt(C[i * 3 + c]); } }
  const [ix, napaka] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(q.index.array.subarray(0, polna)), P, 3, A, 6, [0.25, 0.25, 0.25, 0.9, 0.9, 0.9], null, DALEC * 3, 0.05, ['Prune']);
  tri.push(`${id} ${polna / 3}→${ix.length / 3} (${(napaka * 100).toFixed(1)} %)`); return { ...g, dalec: Uint16Array.from(ix) };
};
const b = zapisi(new Map(LIKI.map((id) => [id, poenostavi(id)])), odtis); console.log(tri.join('\n')); writeFileSync(cilj, b);
console.log(`${cilj}: ${(b.length / 1e6).toFixed(2)} MB, ${LIKI.length} likov, ${(performance.now() - t).toFixed(0)} ms`); await s.close(); process.exit(0);
