import { IZDELEK_IDS } from '../data/izdelki';
import { novProfil } from './igra';
import { RAZLICICA, type Shranjeno } from './stanje';

/** Predpona vsebuje ime projekta: na istem izvoru GitHub Pages živijo tudi drugi projekti. */
export const PREDPONA = 'izakbatagelj-droid/vesela-pekarna/v1';
export type Mesto = 1 | 2 | 3;
export interface Hramba { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export type IzidPisanja = { ok: true } | { ok: false; razlog: 'polno' | 'zavrnjeno' | 'zasciteno'; besedilo: string };
export type IzidBranja =
  | { stanje: 'prazno' }
  | { stanje: 'ok'; podatki: Shranjeno }
  | { stanje: 'obnovljeno'; podatki: Shranjeno; besedilo: string }
  | { stanje: 'poskodovano' | 'novejse' | 'zavrnjeno'; besedilo: string };

const vsota = (s: string): string => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
const zavij = (p: Shranjeno): string => { const s = JSON.stringify(p); return JSON.stringify({ r: p.razlicica, v: vsota(s), p: s }); };

/** Starejše različice posodobi na trenutno; manjkajoča polja dopolni s privzetimi. */
export function posodobiRazlicico(x: Shranjeno): Shranjeno {
  const o = novProfil(), p = { ...o, ...x.profil } as Shranjeno['profil'];
  p.nadgradnje = { ...o.nadgradnje, ...p.nadgradnje }; p.videz = { ...o.videz, ...p.videz }; p.nastavitve = { ...o.nastavitve, ...p.nastavitve };
  p.videno = { ...o.videno, ...p.videno }; p.rekordi = { ...o.rekordi, ...p.rekordi }; p.vadnica = { ...o.vadnica, ...p.vadnica };
  p.zvezdice = Array.from({ length: 30 }, (_, i) => Math.max(0, Math.min(3, Math.trunc(Number(p.zvezdice?.[i]) || 0))));
  p.dan = Math.max(1, Math.min(30, Math.trunc(p.dan) || 1)); p.kovanci = Math.max(0, Math.trunc(p.kovanci) || 0);
  p.videno.recepti = p.videno.recepti.filter((i) => IZDELEK_IDS.includes(i));
  // različica 1 je imela drugačno stanje dneva, zato ga ne prenašamo: dan se začne znova, napredek ostane
  return { razlicica: RAZLICICA, profil: p, tek: x.razlicica >= 2 ? x.tek : null, ...(x.odlozen ? { odlozen: x.odlozen } : {}) };
}

function razberi(s: string | null): { v: 'prazno' } | { v: 'slabo' } | { v: 'novejse' } | { v: 'ok'; p: Shranjeno } {
  if (s === null) return { v: 'prazno' };
  try {
    const o = JSON.parse(s) as { r: number; v: string; p: string };
    if (typeof o.p !== 'string' || vsota(o.p) !== o.v) return { v: 'slabo' };
    if (o.r > RAZLICICA) return { v: 'novejse' };
    const p = JSON.parse(o.p) as Shranjeno;
    if (!p.profil || typeof p.profil.dan !== 'number') return { v: 'slabo' };
    return { v: 'ok', p: posodobiRazlicico({ ...p, razlicica: o.r }) };
  } catch { return { v: 'slabo' }; }
}

export class Shramba {
  /** Mesta, na katera brez igralčeve odločitve ne pišemo, ker tam leži nečitljiv zapis. */
  private zascitena = new Set<Mesto>();
  constructor(private h: Hramba | null) {}

  kljuc(m: Mesto, kopija = false): string { return `${PREDPONA}/mesto-${m}${kopija ? '/kopija' : ''}`; }

  beri(m: Mesto): IzidBranja {
    if (!this.h) return { stanje: 'zavrnjeno', besedilo: 'Brskalnik ne dovoli shranjevanja. Igra se trenutno ne shranjuje.' };
    try {
      const a = razberi(this.h.getItem(this.kljuc(m)));
      if (a.v === 'ok') { this.zascitena.delete(m); return { stanje: 'ok', podatki: a.p }; }
      const b = razberi(this.h.getItem(this.kljuc(m, true)));
      if (a.v === 'novejse') { this.zascitena.add(m); return { stanje: 'novejse', besedilo: 'To igro je shranila novejša različica. Osveži stran.' }; }
      if (b.v === 'ok') { return { stanje: 'obnovljeno', podatki: b.p, besedilo: 'Zadnji zapis je bil poškodovan. Obnovljena je prejšnja kopija.' }; }
      if (a.v === 'prazno' && b.v === 'prazno') { this.zascitena.delete(m); return { stanje: 'prazno' }; }
      this.zascitena.add(m); return { stanje: 'poskodovano', besedilo: 'Shranjena igra je poškodovana. Izbriši jo, če želiš začeti znova.' };
    } catch { return { stanje: 'zavrnjeno', besedilo: 'Brskalnik ne dovoli shranjevanja. Igra se trenutno ne shranjuje.' }; }
  }

  pisi(m: Mesto, p: Shranjeno): IzidPisanja {
    if (!this.h) return { ok: false, razlog: 'zavrnjeno', besedilo: 'Igra se trenutno ne shranjuje.' };
    if (this.zascitena.has(m)) return { ok: false, razlog: 'zasciteno', besedilo: 'Na tem mestu je zapis, ki ga igra ne zna prebrati. Ne bo prepisan.' };
    const k = this.kljuc(m), nov = zavij(p);
    try {
      const star = this.h.getItem(k);
      if (star === nov) return { ok: true };
      // kopija nastane samo iz preverjeno dobrega zapisa
      if (star !== null && razberi(star).v === 'ok') this.h.setItem(this.kljuc(m, true), star);
      this.h.setItem(k, nov);
      if (this.h.getItem(k) !== nov) throw new Error('Zapis se ne ujema.');
      return { ok: true };
    } catch (e) {
      const polno = e instanceof Error && /quota|full/i.test(`${e.name} ${e.message}`);
      return { ok: false, razlog: polno ? 'polno' : 'zavrnjeno', besedilo: polno ? 'Shramba brskalnika je polna. Igra se trenutno ne shranjuje.' : 'Brskalnik ne dovoli shranjevanja. Igra se trenutno ne shranjuje.' };
    }
  }
  izbrisi(m: Mesto): IzidPisanja {
    this.zascitena.delete(m);
    try { this.h?.removeItem(this.kljuc(m)); this.h?.removeItem(this.kljuc(m, true)); return { ok: true }; }
    catch { return { ok: false, razlog: 'zavrnjeno', besedilo: 'Brisanje ni uspelo.' }; }
  }
}

export function brskalnikovaHramba(): Hramba | null {
  try { const h = globalThis.localStorage; const k = `${PREDPONA}/preizkus`; h.setItem(k, '1'); h.removeItem(k); return h; } catch {
    try { return globalThis.localStorage ?? null; } catch { return null; }
  }
}
