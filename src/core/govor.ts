import posnetki from '../data/posnetki.json';
import { NEKAJ_MANJKA, NEKAJ_ODVEC, NI_PRAV } from '../data/pogovori';
import { STRANKE, type StrankaId } from '../data/stranke';
import { kolicinaB, kolicinaT } from './slovnica';
import type { IzdelekId } from './tipi';

/** Kos posnetka: odmik in dolžina v datoteki, trajanje ter odprtost in zaokroženost ust (30 vrednosti na sekundo, zapis v osnovi 36). */
export type Kos = [odmik: number, dolzina: number, trajanje: number, odprto: string, okroglo: string];
const KAZALO = posnetki as unknown as Partial<Record<string, Record<string, Kos>>>;

export const normaliziraj = (s: string): string => s.toLocaleLowerCase('sl').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().replace(/\s+/g, ' ');
export const kosGovora = (kdo: string, kljuc: string): Kos | undefined => KAZALO[kdo]?.[kljuc];
export const imaPosnetek = (kdo: string, stavek: string): boolean => !!kosGovora(kdo, normaliziraj(stavek));

function sestavi(kdo: string, besedilo: string): string[] | null {
  const b = normaliziraj(besedilo).split(' '), kosi: string[] = []; if (!b[0]) return null;
  for (let i = 0; i < b.length;) { let n = b.length - i; while (n > 0 && !kosGovora(kdo, b.slice(i, i + n).join(' '))) n--; if (!n) return null; kosi.push(b.slice(i, i + n).join(' ')); i += n; }
  return kosi;
}
/** Posneti kosi za izgovor besedila. Neposnete stavke izpusti; ob napaki na pladnju jih nadomesti splošen stavek. Prazno pomeni, da govora ni. */
export function kosiGovora(kdo: string, besedilo: string, napaka = false): string[] {
  const vse = sestavi(kdo, besedilo); if (vse) return vse;
  // pri napaki samo delček stavka (»En krof?«) zveni kot novo naročilo
  if (napaka) { const b = /^Še |[Mm]anjka|^Prosim/.test(besedilo) ? NEKAJ_MANJKA : /odveč|preveč|Tega nisem/.test(besedilo) ? NEKAJ_ODVEC : NI_PRAV; return [b, NI_PRAV].filter((x) => imaPosnetek(kdo, x)).slice(0, 1).map(normaliziraj); }
  const st = besedilo.match(/[^.!?…]+[.!?…]*/g) ?? [], deli: string[] = [];
  for (let i = 0; i < st.length;) { let j = st.length, k: string[] | null = null; while (j > i && !(k = sestavi(kdo, st.slice(i, j).join('')))) j--; if (k) { deli.push(...k); i = j; } else i++; }
  return deli;
}
/** Med različicami ima prednost posneta. */
export function sGlasom(kdo: StrankaId, a: string[]): string[] { const p = a.filter((s) => imaPosnetek(kdo, s)); return p.length ? p : a; }
/** Količine izdelka, ki jih gost zna izgovoriti v naročilu. */
export function izgovorljive(kdo: StrankaId, i: IzdelekId): number[] { const f = STRANKE[kdo].slog === 0 ? kolicinaT : kolicinaB; return [1, 2, 3, 4].filter((n) => imaPosnetek(kdo, f(n, i))); }
