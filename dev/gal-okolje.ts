/**
 * Galerija okolja. Vnosi: p1..p5 (cel prostor po poglavjih), <kljuc><0-3> (videzi, npr. stene2), vsi1..vsi3, visok, nizek, vrata.
 * Končnica: `:brez` skrije strop, `:cilji` doda talne kroge, `:kvadri` doda grobe naprave za občutek zasedenosti.
 *   node scripts/slika.mjs "m=okolje&id=p1&stolpcev=1&razmik=4.6&tla=0&imena=0&kam=0,1.6,0.15&cilj=0,1.2,-3&fov=75" slika.png
 */
import { BufferGeometry, Mesh, type Object3D, type WebGLRenderer } from 'three';
import { JUTRO } from '../src/view/kit/svetloba';
import { Okolje, talniCilji, VIDEZ_0, type Poglavje, type Videz, type VidezKljuc } from '../src/view/okolje';

const pripravi = (p: Poglavje, v: Partial<Videz>, dod?: (o: Okolje) => void) => (dodatki: string[]): Object3D => {
  const o = new Okolje({ shadowMap: {} } as WebGLRenderer, p); o.nastaviVidez({ ...VIDEZ_0, ...v }); dod?.(o);
  Object.assign(JUTRO, o.podoba); // galerija po gradnji modelov uporabi JUTRO
  if (dodatki.includes('brez')) o.strop.visible = false;
  if (dodatki.includes('cilji')) { const k = talniCilji(); (k[0]!.userData.osvetli as (b: boolean) => void)(true); o.koren.add(...k); }
  o.posodobi(0.016, 3); o.koren.userData.posodobi = (dt: number, t: number) => o.posodobi(dt, t);
  let tri = 0, mrez = 0, ulT = 0, ulM = 0, ogl = 0;
  o.koren.traverse((x) => { if (x instanceof Mesh) { const g = x.geometry as BufferGeometry, n = (g.index?.count ?? 0) / 3; tri += n; mrez++; ogl += g.getAttribute('position').count; let q: Object3D | null = x; while (q) { if (q.name.startsWith('ulica-')) { ulT += n; ulM++; break; } q = q.parent; } } });
  const po: Record<string, number> = {}; o.koren.traverse((x) => { if (x instanceof Mesh) po[x.name] = (po[x.name] ?? 0) + (x.geometry.index?.count ?? 0) / 3; });
  console.warn(`poglavje ${p}: ${Math.round(tri)} trikotnikov, ${mrez} mrež (ulica ${Math.round(ulT)}/${ulM}), ${ogl} oglišč; ms ${JSON.stringify(Object.fromEntries(Object.entries(o.meritve).map(([k, x]) => [k, Math.round(x)])))}`);
  if (dodatki.includes('popis')) console.warn(JSON.stringify(Object.fromEntries(Object.entries(po).sort((a, b) => b[1] - a[1]))));
  return o.koren;
};
const osnove: Record<string, (d: string[]) => Object3D> = {};
for (const p of [1, 2, 3, 4, 5] as const) osnove[`p${p}`] = pripravi(p, {});
for (const k of Object.keys(VIDEZ_0) as VidezKljuc[]) for (const i of [0, 1, 2, 3]) osnove[`${k}${i}`] = pripravi(1, { [k]: i });
for (const i of [1, 2, 3]) osnove[`vsi${i}`] = pripravi((i + 1) as Poglavje, { stene: i, tla: i, pult: i, luci: i, rastline: i, izvesek: i });
osnove.visok = pripravi(1, {}, (o) => o.nastaviVisino(1.12)); osnove.nizek = pripravi(1, {}, (o) => o.nastaviVisino(0.72)); osnove.vrata = pripravi(1, {}, (o) => o.vrata(0.8));
/** Vsa poglavja in videzi zapored v istem primerku: čas menjave v ms. */
osnove.menjava = pripravi(1, {}, (o) => {
  const ms: Record<string, number> = {}, meri = (k: string, f: () => void): void => { const t = performance.now(); f(); ms[k] = Math.round(performance.now() - t); };
  for (const p of [2, 3, 4, 5, 1] as const) meri(`p${p}`, () => o.nastaviPoglavje(p));
  for (const k of Object.keys(VIDEZ_0) as VidezKljuc[]) for (const i of [1, 2, 3, 0]) meri(`${k}${i}`, () => o.nastaviVidez({ ...VIDEZ_0, [k]: i }));
  console.warn(JSON.stringify(ms));
});

/** Končnice razreši šele ob branju, zato je seznam brez parametra id kratek. */
export const galerija: Record<string, () => Object3D> = new Proxy({} as Record<string, () => Object3D>, {
  get: (_t, k: string) => { const [ime, ...d] = k.split(':'), f = osnove[ime!]; return f ? () => f(d) : undefined; },
  ownKeys: () => ['p1'], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
});
