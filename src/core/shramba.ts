import { IZDELEK_IDS } from '../data/izdelki';
import { ociscenaZaloga, zacetnaZaloga } from './dobava';
import { novProfil } from './igra';
import { RAZLICICA, type Shranjeno } from './stanje';
import { besedila } from '../data/besedila';

/** Predpona vsebuje ime projekta: na istem izvoru GitHub Pages živijo tudi drugi projekti. */
export const PREDPONA = 'izakbatagelj-droid/vesela-pekarna/v1';
export type Mesto = 1 | 2 | 3;
export interface Hramba { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export type IzidPisanja = { ok: true } | { ok: false; razlog: 'polno' | 'zavrnjeno' | 'zasciteno' | 'drugje'; besedilo: string };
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
  // igra iz časa pred dobavo: posode so polne, da nihče ne ostane sredi zgodbe brez moke
  p.zaloga = x.profil.zaloga ? ociscenaZaloga(x.profil.zaloga) : p.dan > 1 || p.vadnica.koncana ? zacetnaZaloga(p.dan) : {};
  p.zvezdice = Array.from({ length: 30 }, (_, i) => Math.max(0, Math.min(3, Math.trunc(Number(p.zvezdice?.[i]) || 0))));
  p.dan = Math.max(1, Math.min(30, Math.trunc(p.dan) || 1)); p.kovanci = Math.max(0, Math.trunc(p.kovanci) || 0);
  p.videno.recepti = p.videno.recepti.filter((i) => IZDELEK_IDS.includes(i));
  // različica 1 je imela drugačno stanje dneva, zato ga ne prenašamo: dan se začne znova, napredek ostane
  return { razlicica: RAZLICICA, profil: p, tek: x.razlicica >= 2 ? x.tek : null, ...(x.razlicica >= 2 && x.odlozen ? { odlozen: x.odlozen } : {}) };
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

/** Števca, ki se med igro lahko vrneta na nič; vsi drugi samo rastejo. */
const NIHAJOCA = new Set(['brezZazgane', 'zaporedoma']);
const vlozeno = (p: Shranjeno['profil']): number => Object.entries(p.stevci).reduce((a, [k, n]) => a + (NIHAJOCA.has(k) ? 0 : n ?? 0), p.dan + p.zvezdice.reduce((a, b) => a + b, 0));
/** Ali je v shrambi že dlje igrana igra? To se zgodi, če je ista igra odprta v dveh zavihkih. */
function jeDlje(star: Shranjeno, nov: Shranjeno): boolean {
  const a = vlozeno(star.profil), b = vlozeno(nov.profil); if (a !== b) return a > b;
  return !!star.tek && !!nov.tek && star.tek.nacin === nov.tek.nacin && star.tek.dan === nov.tek.dan && star.tek.seme === nov.tek.seme && star.tek.cas > nov.tek.cas;
}

export class Shramba {
  /** Zadnji zapis tega zavihka: zanj že vemo, da je dober in naš, zato ga ne razčlenjujemo znova. */
  private zadnji = new Map<Mesto, string>();
  /** Mesta, na katera brez igralčeve odločitve ne pišemo, ker tam leži nečitljiv zapis. */
  private zascitena = new Set<Mesto>();
  constructor(private h: Hramba | null) {}

  kljuc(m: Mesto, kopija = false): string { return `${PREDPONA}/mesto-${m}${kopija ? '/kopija' : ''}`; }

  beri(m: Mesto): IzidBranja {
    if (!this.h) return { stanje: 'zavrnjeno', besedilo: besedila.shramba.brskalnikNeDovoliShranjevanjaIgraSe };
    try {
      const a = razberi(this.h.getItem(this.kljuc(m)));
      if (a.v === 'ok') { this.zascitena.delete(m); return { stanje: 'ok', podatki: a.p }; }
      const b = razberi(this.h.getItem(this.kljuc(m, true)));
      if (a.v === 'novejse') { this.zascitena.add(m); return { stanje: 'novejse', besedilo: besedila.shramba.toIgroJeShranilaNovejsaRazlicica }; }
      if (b.v === 'ok') { return { stanje: 'obnovljeno', podatki: b.p, besedilo: besedila.shramba.zadnjiZapisJeBilPoskodovanObnovljena }; }
      if (a.v === 'prazno' && b.v === 'prazno') { this.zascitena.delete(m); return { stanje: 'prazno' }; }
      this.zascitena.add(m); return { stanje: 'poskodovano', besedilo: besedila.shramba.shranjenaIgraJePoskodovanaIzbrisiJo };
    } catch { return { stanje: 'zavrnjeno', besedilo: besedila.shramba.brskalnikNeDovoliShranjevanjaIgraSe }; }
  }

  pisi(m: Mesto, p: Shranjeno): IzidPisanja {
    if (!this.h) return { ok: false, razlog: 'zavrnjeno', besedilo: besedila.shramba.igraSeTrenutnoNeShranjuje };
    if (this.zascitena.has(m)) return { ok: false, razlog: 'zasciteno', besedilo: besedila.shramba.naTemMestuJeZapisKi };
    const k = this.kljuc(m), nov = zavij(p);
    try {
      const star = this.h.getItem(k);
      if (star === nov) return { ok: true };
      // kopija nastane samo iz preverjeno dobrega zapisa
      const r = star === null || star === this.zadnji.get(m) ? null : razberi(star);
      if (r?.v === 'ok' && jeDlje(r.p, p)) return { ok: false, razlog: 'drugje', besedilo: besedila.shramba.taIgraJeNaprejOdigranaV };
      // brez prostora za kopijo je še vedno bolje shraniti napredek; stari zapis ob neuspehu ostane
      if (star !== null && (!r || r.v === 'ok')) try { this.h.setItem(this.kljuc(m, true), star); } catch { /* glavni zapis poskusimo vseeno */ }
      this.h.setItem(k, nov);
      if (this.h.getItem(k) !== nov) throw new Error('Zapis se ne ujema.');
      this.zadnji.set(m, nov);
      return { ok: true };
    } catch (e) {
      const polno = e instanceof Error && /quota|full/i.test(`${e.name} ${e.message}`);
      return { ok: false, razlog: polno ? 'polno' : 'zavrnjeno', besedilo: polno ? besedila.shramba.shrambaBrskalnikaJePolnaIgraSe : besedila.shramba.brskalnikNeDovoliShranjevanjaIgraSe };
    }
  }
  izbrisi(m: Mesto): IzidPisanja {
    try { this.h?.removeItem(this.kljuc(m)); this.h?.removeItem(this.kljuc(m, true)); this.zascitena.delete(m); this.zadnji.delete(m); return { ok: true }; }
    catch { return { ok: false, razlog: 'zavrnjeno', besedilo: besedila.shramba.brisanjeNiUspelo }; }
  }
}

export function brskalnikovaHramba(): Hramba | null {
  try { const h = globalThis.localStorage; const k = `${PREDPONA}/preizkus`; h.setItem(k, '1'); h.removeItem(k); return h; } catch {
    try { return globalThis.localStorage ?? null; } catch { return null; }
  }
}
