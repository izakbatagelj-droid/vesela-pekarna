import { CENE_ZAVOJEV, IZ_PIPE, NAROCLJIVE, SKATEL, V_SKATLI, vZalogi, ZAVOJ } from '../data/dobava';
import { odklenjeniDo, type GostSpec } from '../data/dnevi';
import { RECEPTI } from '../data/recepti';
import type { IzdelekId, SestavinaId } from './tipi';

/** Zavoji po sestavinah. */
export type Kosarica = Partial<Record<SestavinaId, number>>;
type Porcije = Partial<Record<SestavinaId, number>>;

/** Sestavine za `serij` serij izdelka, od skleda do zadnjega dodatka. */
export function zaSerijo(i: IzdelekId, serij: number, v: Porcije = {}): Porcije {
  const r = RECEPTI[i], daj = (s: SestavinaId, n: number): void => { if (!IZ_PIPE.has(s)) v[vZalogi(s)] = (v[vZalogi(s)] ?? 0) + n * serij; };
  for (const [s, n] of Object.entries(r.mesanica?.sestavine ?? {})) daj(s as SestavinaId, n);
  let kosov = r.mesanica?.vrsta === 'masa' ? r.mesanica.porcij : 1;
  for (const k of r.koraki) { if (k.sestavina) daj(k.sestavina, k.op === 'namazi' || k.op === 'nalij' ? kosov : k.enot * kosov); if (k.kosov) kosov *= k.kosov; }
  if (r.izIzdelka) zaSerijo(r.izIzdelka, serij / RECEPTI[r.izIzdelka].donos, v);
  return v;
}

/** Potrebe za goste dneva z eno rezervno serijo vsakega izdelka: nekaj se lahko tudi zažge. */
export function potrebeDneva(gostje: readonly GostSpec[], dodatni: readonly (IzdelekId | null)[] = []): Porcije {
  const n = new Map<IzdelekId, number>(), v: Porcije = {}; let limon = 0;
  for (const g of gostje) {
    for (const k of g.kaj) n.set(k.izdelek, (n.get(k.izdelek) ?? 0) + k.n);
    if (g.limona) limon += g.kaj.find((k) => k.izdelek === 'caj')?.n ?? 0;
    if (g.dogodek === 'brin') for (const [i, m] of [['zemlja', 3], ['burek', 1], ['krof', 2]] as const) n.set(i, (n.get(i) ?? 0) + m); // naslednji krogi
  }
  for (const i of dodatni) if (i && !n.has(i)) n.set(i, 0);
  for (const [i, m] of n) zaSerijo(i, Math.ceil(m / RECEPTI[i].donos) + 1, v);
  if (limon) v.limona = (v.limona ?? 0) + limon + 1;
  for (const s of Object.keys(v) as SestavinaId[]) v[s] = Math.ceil(v[s]! - 1e-9);
  return v;
}

/** Zavoji, ki manjkajo; najprej tisto, česar je najmanj, in nikoli več, kot gre v kombi. */
export function predlog(gostje: readonly GostSpec[], zaloga: Porcije, dodatni: readonly (IzdelekId | null)[] = []): Kosarica {
  const p = potrebeDneva(gostje, dodatni), k: Kosarica = {}; let prostih = V_SKATLI * SKATEL;
  const manjka = NAROCLJIVE.filter((s) => (p[s] ?? 0) > (zaloga[s] ?? 0)).sort((a, b) => (zaloga[a] ?? 0) / p[a]! - (zaloga[b] ?? 0) / p[b]!);
  for (const s of manjka) if (prostih) { k[s] = 1; prostih--; }
  for (const s of manjka) while (k[s] && prostih && (zaloga[s] ?? 0) + k[s]! * ZAVOJ < p[s]!) { k[s]!++; prostih--; }
  return k;
}

export const cenaKosarice = (k: Kosarica): number => Object.entries(k).reduce((a, [s, n]) => a + n * CENE_ZAVOJEV[s as SestavinaId]!, 0);
export function razdeliVSkatle(k: Kosarica): SestavinaId[][] {
  const vsi = NAROCLJIVE.flatMap((s) => Array<SestavinaId>(k[s] ?? 0).fill(s)), v: SestavinaId[][] = []; for (let i = 0; i < vsi.length; i += V_SKATLI) v.push(vsi.slice(i, i + V_SKATLI)); return v;
}
/** Sestavine odklenjenih receptov: samo te lahko igralec naroči. */
export function znaneSestavine(recepti: readonly IzdelekId[]): SestavinaId[] {
  const s = new Set<SestavinaId>(); for (const i of recepti) for (const x of Object.keys(zaSerijo(i, 1)) as SestavinaId[]) s.add(x); if (recepti.includes('caj')) s.add('limona'); return NAROCLJIVE.filter((x) => s.has(x));
}
export const zacetnaZaloga = (dan: number): Porcije => Object.fromEntries(znaneSestavine(odklenjeniDo(dan)).map((s) => [s, ZAVOJ]));
export const ociscenaZaloga = (z: Porcije): Porcije => Object.fromEntries(NAROCLJIVE.flatMap((s) => { const n = Math.trunc(Number(z[s]) || 0); return n > 0 ? [[s, Math.min(999, n)]] : []; }));
