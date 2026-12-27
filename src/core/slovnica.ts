import type { IzdelekId, Oblike, Spol } from './tipi';
import { IZDELKI } from '../data/izdelki';

/** Slovenska števna oblika: 1, 2, 3–4, 0 in 5+; odloča ostanek pri deljenju s 100 (101 krof, 102 krofa). */
export function oblika(n: number, o: Oblike): string {
  const k = Math.abs(Math.trunc(n)) % 100;
  return k === 1 ? o[0] : k === 2 ? o[1] : k === 3 || k === 4 ? o[2] : o[3];
}

const M = ['nič', 'en', 'dva', 'tri', 'štiri', 'pet', 'šest', 'sedem', 'osem', 'devet', 'deset', 'enajst', 'dvanajst'];
const Z = ['nič', 'ena', 'dve', ...M.slice(3)];
const M_IM = M.map((x, i) => (i === 3 ? 'trije' : i === 4 ? 'štirje' : x));
/** Števnik v imenovalniku: trije krofi, tri žemlje. */
export const stevnik = (n: number, s: Spol): string => (s === 'm' ? M_IM : Z)[n] ?? String(n);
/** Števnik v tožilniku: eno žemljo, dve žemlji; en krof, dva krofa. */
export const stevnikT = (n: number, s: Spol): string => (n === 1 && s === 'ž' ? 'eno' : (s === 'm' ? M : Z)[n] ?? String(n));

export const SVECKE: Oblike = ['svečka', 'svečki', 'svečke', 'svečk'];
export const SVECKE_T: Oblike = ['svečko', 'svečki', 'svečke', 'svečk'];
export const JAGODE: Oblike = ['jagoda', 'jagodi', 'jagode', 'jagod'];
export const BOROVNICE: Oblike = ['borovnica', 'borovnici', 'borovnice', 'borovnic'];
export const KOVANCI: Oblike = ['kovanec', 'kovanca', 'kovanci', 'kovancev'];
export const ZVEZDICE: Oblike = ['zvezdica', 'zvezdici', 'zvezdice', 'zvezdic'];
export const GOSTJE: Oblike = ['gost', 'gosta', 'gostje', 'gostov'];
export const PAKETI: Oblike = ['paket', 'paketa', 'paketi', 'paketov'];
export const VALOVI: Oblike = ['val', 'vala', 'valovi', 'valov'];
export const TOCKE: Oblike = ['točka', 'točki', 'točke', 'točk'];

export const zacetnica = (s: string): string => s.charAt(0).toLocaleUpperCase('sl') + s.slice(1);

/** Za sezname: »2 krofa«. */
export const kolicina = (n: number, id: IzdelekId): string => `${n} ${oblika(n, IZDELKI[id].imenovalnik)}`;
export const steto = (n: number, o: Oblike): string => `${n} ${oblika(n, o)}`;

/** Za stavke v tožilniku: »tri krofe«. */
export const kolicinaT = (n: number, id: IzdelekId): string => `${stevnikT(n, IZDELKI[id].spol)} ${oblika(n, IZDELKI[id].tozilnik)}`;
/** Imenovalnik z besedo: »dve žemlji«. */
export const kolicinaB = (n: number, id: IzdelekId): string => `${stevnik(n, IZDELKI[id].spol)} ${oblika(n, IZDELKI[id].imenovalnik)}`;

export function nastej(d: string[]): string {
  if (d.length <= 1) return d[0] ?? '';
  return `${d.slice(0, -1).join(', ')} in ${d[d.length - 1]}`;
}

/** Glagol, usklajen s številom: manjka, manjkata, manjkajo, manjka (5+). */
export const manjkaGlagol = (n: number): string => oblika(n, ['manjka', 'manjkata', 'manjkajo', 'manjka']);
export const manjkaOblike = (n: number, s: Spol, o: Oblike): string => `${manjkaGlagol(n)} ${stevnik(n, s)} ${oblika(n, o)}`;

/** »Še ena žemlja, prosim.« */
export const seProsim = (n: number, id: IzdelekId): string => `Še ${kolicinaB(n, id)}, prosim.`;

export interface VrsticaStavka { izdelek: IzdelekId; n: number }
/** Prošnja za naročilo; `slog` izbere obliko, da gostje ne govorijo vsi enako. */
export function prosnja(v: VrsticaStavka[], slog: number): string {
  const im = nastej(v.map((x) => kolicinaB(x.n, x.izdelek))), t = nastej(v.map((x) => kolicinaT(x.n, x.izdelek)));
  switch (((slog % 3) + 3) % 3) {
    case 0: return `Prosim za ${t}.`;
    case 1: return `${zacetnica(im)}, prosim.`;
    default: return `Dober dan! ${zacetnica(im)}, prosim.`;
  }
}
