import { BufferAttribute, BufferGeometry } from 'three';
import pot from './liki.bin?url';
import type { GeometrijeLika, LikId, MereLika } from './videz';
import { vstaviGeometrije } from './videz';

/*
 * Gradnja petnajstih likov (zapečena zastrtost, rezanje skritih trikotnikov) traja na očalih predolgo, zato so geometrije
 * pripravljene vnaprej: `node scripts/speci-like.mjs` jih izračuna iz istih modulov in shrani v liki.bin.
 * Brez datoteke Lik deluje enako, le geometrijo sestavi ob prvi uporabi.
 */
export const DELI_LIKA = ['trup', 'glava', 'obraz', 'nadlaket', 'podlaketL', 'podlaketD', 'noge'] as const;
interface Zapis { n: number; i: number; m: number; s: number; u: number; ms: number; isto?: string }
export interface Kazalo { odtis: string; liki: Record<string, { mere: MereLika; deli: Record<string, Zapis>; dalec?: number }> }

const poravnaj = (x: number): number => (x + 3) & ~3;

export function zapisi(liki: Map<LikId, GeometrijeLika>, odtis: string): Uint8Array {
  const k: Kazalo = { odtis, liki: {} }, kosi: Uint8Array[] = []; let dol = 0;
  const daj = (a: ArrayBufferView): void => { const b = new Uint8Array(poravnaj(a.byteLength)); b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); kosi.push(b); dol += b.length; };
  const kv = (a: ArrayLike<number>, naj: number): Int16Array => Int16Array.from(a, (x) => Math.round((x / naj) * 32767)), najv = (a: ArrayLike<number>): number => { let m = 1e-6; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]!)); return m; };
  for (const [id, g] of liki) {
    const deli: Record<string, Zapis> = {};
    for (const d of DELI_LIKA) {
      const q = g[d]; if (d === 'podlaketD' && q === g.podlaketL) { deli[d] = { n: 0, i: 0, m: 0, s: 0, u: 0, ms: 0, isto: 'podlaketL' }; continue; }
      const p = q.getAttribute('position').array, u = q.getAttribute('uv').array, mo = q.morphAttributes.position ?? [], s = najv(p), su = najv(u), ms = Math.max(1e-6, ...mo.map((m) => najv(m.array)));
      deli[d] = { n: p.length / 3, i: q.index!.count, m: mo.length, s, u: su, ms };
      daj(kv(p, s)); daj(Int8Array.from(q.getAttribute('normal').array, (x) => Math.round(x * 127))); daj(kv(u, su)); daj(Uint8Array.from(q.getAttribute('color').array, (x) => Math.round(Math.sqrt(Math.min(1, Math.max(0, x))) * 255))); daj(Uint16Array.from(q.index!.array));
      for (const m of mo) daj(kv(m.array, ms));
    }
    if (g.dalec) daj(g.dalec);
    k.liki[id] = { mere: g.mere, deli, ...(g.dalec ? { dalec: g.dalec.length } : {}) };
  }
  const j = new TextEncoder().encode(JSON.stringify(k)), gl = poravnaj(j.length), v = new Uint8Array(4 + gl + dol).fill(32); new DataView(v.buffer).setUint32(0, gl, true); v.set(j, 4); let o = 4 + gl; for (const b of kosi) { v.set(b, o); o += b.length; }
  return v;
}

export function preberi(b: ArrayBuffer): { kazalo: Kazalo; liki: Map<LikId, GeometrijeLika> } {
  const gl = new DataView(b).getUint32(0, true), kazalo = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, gl))) as Kazalo, liki = new Map<LikId, GeometrijeLika>(); let o = 4 + gl;
  const f16 = (n: number, s: number): Float32Array => { const a = new Int16Array(b, o, n), v = new Float32Array(n), k = s / 32767; for (let i = 0; i < n; i++) v[i] = a[i]! * k; o += poravnaj(n * 2); return v; };
  for (const [id, z] of Object.entries(kazalo.liki)) {
    const ven = { mere: z.mere } as Record<string, unknown>;
    for (const d of DELI_LIKA) {
      const q = z.deli[d]!; if (q.isto) { ven[d] = ven[q.isto]; continue; }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(f16(q.n * 3, q.s), 3));
      g.setAttribute('normal', new BufferAttribute(Float32Array.from(new Int8Array(b, o, q.n * 3), (x) => x / 127), 3)); o += poravnaj(q.n * 3);
      g.setAttribute('uv', new BufferAttribute(f16(q.n * 2, q.u), 2));
      const c = new Uint8Array(b, o, q.n * 3), cf = new Float32Array(q.n * 3); for (let i = 0; i < cf.length; i++) cf[i] = (c[i]! / 255) ** 2; o += poravnaj(q.n * 3); g.setAttribute('color', new BufferAttribute(cf, 3));
      g.setIndex(new BufferAttribute(new Uint16Array(b, o, q.i).slice(), 1)); o += poravnaj(q.i * 2);
      if (q.m) { g.morphTargetsRelative = true; g.morphAttributes.position = Array.from({ length: q.m }, () => new BufferAttribute(f16(q.n * 3, q.ms), 3)); }
      g.computeBoundingBox(); g.computeBoundingSphere(); ven[d] = g;
    }
    if (z.dalec) { ven['dalec'] = new Uint16Array(b, o, z.dalec).slice(); o += poravnaj(z.dalec * 2); }
    liki.set(id as LikId, ven as unknown as GeometrijeLika);
  }
  return { kazalo, liki };
}

let caka: Promise<boolean> | undefined;
/** Pokliči enkrat med nalaganjem, pred prvim `new Lik`. Ob neuspehu vrne false in liki se sestavijo sproti. */
export function naloziLike(): Promise<boolean> {
  caka ??= fetch(pot).then(async (r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); for (const [id, g] of preberi(await r.arrayBuffer()).liki) vstaviGeometrije(id, g); return true; }).catch((e: unknown) => { console.warn('Likov ni mogoče naložiti vnaprej, sestavljam sproti.', e); return false; });
  return caka;
}
