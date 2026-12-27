import { BufferAttribute, BufferGeometry, Matrix4, Sphere, Vector3 } from 'three';
import type { GeometrijeLika } from './videz';

/** Kosti telesa po vrstnem redu; vsako oglišče pripada natanko enemu togemu delu. */
export const KOSTI = ['trup', 'glava', 'noge', 'nadlaketL', 'nadlaketD', 'podlaketL', 'podlaketD'] as const;
/** Oblikovni cilji združenega telesa: 0–2 noge (korak, dvig leve, dvig desne), 3 leva in 4 desna dlan. */
export const DLAN_L = 3, DLAN_D = 4;
const CILJEV = 5;

export interface Telo { geometrija: BufferGeometry; /** število indeksov polne in poenostavljene različice */ polna: number; dalec: number }
const shramba = new WeakMap<GeometrijeLika, Telo>();
export const OBMOCJE_LIKA = new Sphere(new Vector3(0, 0.8, 0), 1.25);

/**
 * Vsi togi deli lika v eni kožni mreži: en izrisni klic namesto osmih. Desna roka je zrcaljena že v ogliščih.
 * Poenostavljena različica za oddaljene goste (`g.dalec`, le drugi indeksi istih oglišč) leži za polno v istem indeksu.
 */
export function zlijTelo(g: GeometrijeLika): Telo {
  const s = shramba.get(g); if (s) return s;
  const deli = [g.trup, g.glava, g.noge, g.nadlaket, g.nadlaket, g.podlaketL, g.podlaketD], zrc = [false, false, false, false, true, false, true];
  let n = 0, m = 0; for (const d of deli) { n += d.getAttribute('position').count; m += d.index!.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), K = new Uint8Array(n * 4), W = new Uint8Array(n * 4), I = new Uint16Array(m + (g.dalec?.length ?? 0));
  const cilji = Array.from({ length: CILJEV }, () => new Float32Array(n * 3)); let o = 0, q = 0;
  deli.forEach((d, k) => {
    const c = d.getAttribute('position').count, z = zrc[k]!; if (n > 65535) throw new Error('Preveč oglišč lika.');
    P.set(d.getAttribute('position').array, o * 3); N.set(d.getAttribute('normal').array, o * 3); U.set(d.getAttribute('uv').array, o * 2); C.set(d.getAttribute('color').array, o * 3);
    const mo = d.morphAttributes.position ?? [], prvi = k === 2 ? 0 : k === 5 ? DLAN_L : k === 6 ? DLAN_D : -1; if (prvi >= 0) mo.forEach((a, i) => { if (prvi + i < CILJEV) cilji[prvi + i]!.set(a.array, o * 3); });
    if (z) for (const a of [P, N, ...cilji]) for (let i = o; i < o + c; i++) a[i * 3] = -a[i * 3]!;
    for (let i = o; i < o + c; i++) { K[i * 4] = k; W[i * 4] = 255; }
    const ix = d.index!.array; for (let i = 0; i < ix.length; i += 3) { I[q++] = ix[i]! + o; I[q++] = ix[z ? i + 2 : i + 1]! + o; I[q++] = ix[z ? i + 1 : i + 2]! + o; }
    o += c;
  });
  if (g.dalec) I.set(g.dalec, m);
  const b = new BufferGeometry(); b.name = 'telo';
  b.setAttribute('position', new BufferAttribute(P, 3)); b.setAttribute('normal', new BufferAttribute(N, 3)); b.setAttribute('uv', new BufferAttribute(U, 2)); b.setAttribute('color', new BufferAttribute(C, 3));
  b.setAttribute('skinIndex', new BufferAttribute(K, 4)); b.setAttribute('skinWeight', new BufferAttribute(W, 4, true)); b.setIndex(new BufferAttribute(I, 1));
  b.morphTargetsRelative = true; b.morphAttributes.position = cilji.map((a) => new BufferAttribute(a, 3)); b.boundingSphere = OBMOCJE_LIKA.clone(); b.setDrawRange(0, m);
  const t = { geometrija: b, polna: m, dalec: g.dalec?.length ?? 0 }; shramba.set(g, t); return t;
}

/** Lega delov v mirovanju (za poenostavljanje, kjer deli ne smejo ležati drug v drugem). */
export function mirnaLega(g: GeometrijeLika): Matrix4[] {
  const M = g.mere, T = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z), [x, y, z] = M.rama;
  return [new Matrix4(), T(0, M.vrat, 0), T(0, 0, 0), T(x + 0.3, y, z), T(-x - 0.3, y, z), T(x + 0.3, y - M.lu, z), T(-x - 0.3, y - M.lu, z)];
}
