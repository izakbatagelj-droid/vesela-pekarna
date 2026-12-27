import { Igra, novProfil } from '../src/core/igra';
import type { GostSpec } from '../src/data/dnevi';
import type { Hramba } from '../src/core/shramba';
import type { Izid, Nacin, Predmet, Profil, Tezavnost } from '../src/core/stanje';
import type { IzdelekId, OrodjeId, Roka, SestavinaId } from '../src/core/tipi';
import { korakKosa } from '../src/core/igra';
import { jeKoncan } from '../src/core/narocila';
import { RECEPTI } from '../src/data/recepti';

export const mora = (i: Izid): void => { if (!i.ok) throw new Error(i.razlog); };
export function nova(o: { dan?: number; nacin?: Nacin; tez?: Tezavnost; profil?: Partial<Profil>; gostje?: GostSpec[] } = {}): Igra {
  // dobavo preverja dobava.test.ts; ostali testi mehanik začnejo s polnimi posodami
  const pr = novProfil(), g = new Igra({ ...pr, nastavitve: { ...pr.nastavitve, dobava: false }, dan: o.dan ?? 30, tezavnost: o.tez ?? 'srednja', ...o.profil });
  mora(g.zacniDan({ nacin: o.nacin ?? 'zgodba', dan: o.dan ?? 30 }));
  if (o.gostje) { g.tek!.seznam = o.gostje; g.tek!.prihodi = o.gostje.map((_, i) => ({ ob: 0.1, indeks: i })); }
  return g;
}
export const cakaj = (g: Igra, s: number): void => { for (let t = 0; t < s; t += 0.5) g.posodobi(Math.min(0.5, s - t)); };
export const dogodki = (g: Igra): string[] => g.preberiDogodke().map((d) => d.t);
export class Pomnilnik implements Hramba {
  m = new Map<string, string>(); polno = false;
  getItem(k: string): string | null { return this.m.get(k) ?? null; }
  setItem(k: string, v: string): void { if (this.polno) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } this.m.set(k, v); }
  removeItem(k: string): void { this.m.delete(k); }
}
export function zmesaj(g: Igra, i: IzdelekId, r: Roka = 'desna'): void {
  for (const [s, n] of Object.entries(RECEPTI[i].mesanica!.sestavine)) for (let j = 0; j < n!; j++) { mora(g.vzemiSestavino(r, s as SestavinaId)); mora(g.dodajVSkledo(r)); }
  mora(g.zazeniMesalnik()); cakaj(g, 6);
}
const pekac = (g: Igra): Predmet => g.tek!.predmeti.find((p) => p.v === 'pekac' && !g.vsebina(p).length)!;
/** Pripravi eno serijo z ukazi igre, od sestavin do končanih izdelkov. */
export function pripravi(g: Igra, i: IzdelekId, r: Roka = 'desna'): Predmet[] {
  const re = RECEPTI[i], vsi = (): Predmet[] => g.tek!.predmeti.filter((p) => p.v === 'kos' && p.ref === i && p.stanje !== 'zazgano');
  const prej = new Set(vsi().map((p) => p.id)), novi = (): Predmet[] => vsi().filter((p) => !prej.has(p.id));
  if (re.posoda) { mora(g.vzemiPosodo(r, re.posoda)); mora(g.poloti(r, g.prostoMesto(g.vRoki(r)!)!)); }
  else if (re.izIzdelka) {
    let z = g.tek!.predmeti.find((p) => p.ref === re.izIzdelka && jeKoncan(p)); z ??= pripravi(g, re.izIzdelka, r)[0]!;
    if (!z.mesto.startsWith('deska.')) { mora(g.vzemi(r, z.id)); mora(g.poloti(r, 'deska.0')); }
    prej.delete(z.id);
    mora(g.delaj(z.id, 'zarezi', { orodje: 'noz' }));
  } else {
    zmesaj(g, i, r);
    if (re.mesanica!.vrsta === 'testo') { mora(g.vzemiIzSklede(r)); mora(g.poloti(r, g.prostoMesto(g.vRoki(r)!)!)); }
  }
  for (let varovalka = 0; varovalka < 400; varovalka++) {
    if (g.skleda.zmes) {
      const cilj = i === 'palacinka' ? 'ponev.0' : i === 'vafelj' ? 'vafelj.0' : null;
      if (i === 'vafelj') mora(g.preklopiVafelj(false));
      const t = cilj ? null : (g.na('pekac.testo') ?? pekac(g));
      const m = cilj ?? [0, 1, 2, 3, 4, 5].map((q) => `pekac:${t!.id}/${q}`).find((x) => !g.na(x))!;
      if (!g.na(m)) { mora(g.vzemiIzSklede(r)); mora(g.poloti(r, m)); if (!cilj && g.skleda.zmes) continue; }
    }
    const d = novi().filter((p) => !jeKoncan(p)); if (!d.length && !g.skleda.zmes) return novi();
    const p = d.sort((a, b) => a.korak! - b.korak!)[0]!, k = korakKosa(p)!;
    if (k.op === 'peci') {
      if (k.naprava === 'pecica') {
        const t = g.na('pekac.testo') ?? pekac(g);
        for (const x of d) if (!x.mesto.startsWith('pekac:')) { mora(g.vzemi(r, x.id)); const v = re.velikost, m = [0, 1, 2, 3, 4, 5].filter((q) => q % v === 0).map((q) => `pekac:${t.id}/${q}`).find((y) => g.lahkoNa(x, y).ok)!; mora(g.poloti(r, m)); }
        const tr = g.predmet(Number(/:(\d+)/.exec(novi().find((x) => x.mesto.startsWith('pekac:'))!.mesto)![1]))!;
        mora(g.preklopiPecico(1, true)); mora(g.vzemi(r, tr.id)); mora(g.poloti(r, 'pekac.pecica1')); mora(g.preklopiPecico(1, false));
        cakaj(g, k.sekund! + 0.5); mora(g.preklopiPecico(1, true)); mora(g.vzemi(r, tr.id)); mora(g.poloti(r, 'pekac.testo'));
      } else if (k.naprava === 'cvrtnik') {
        mora(g.preklopiCvrtnik(false)); d.forEach((x, j) => { mora(g.vzemi(r, x.id)); mora(g.poloti(r, `cvrtnik.${j}`)); }); mora(g.preklopiCvrtnik(true)); cakaj(g, k.sekund! + 0.5); mora(g.preklopiCvrtnik(false));
      } else { if (k.naprava === 'vafelj') mora(g.preklopiVafelj(true)); cakaj(g, k.sekund! + 0.3); if (k.naprava === 'vafelj') { mora(g.preklopiVafelj(false)); mora(g.vzemi(r, p.id)); mora(g.poloti(r, g.prostaPolica()!)); } }
      continue;
    }
    if (k.op === 'okrasi') { if (p.mesto !== 'stojalo.0') { mora(g.vzemi(r, p.id)); mora(g.poloti(r, 'stojalo.0')); } for (let j = 0; j < k.enot; j++) mora(g.okrasi(p.id, { v: 'krema', kot: j, r: 0.8, b: 'vanilija' })); continue; }
    if (k.postaja === 'okras' && p.mesto !== 'stojalo.0') { mora(g.vzemi(r, p.id)); mora(g.poloti(r, 'stojalo.0')); }
    if (k.postaja === 'testo' && ((k.kosov && p.mesto !== 'deska.velika') || g.postajaKosa(p) !== 'testo')) { mora(g.vzemi(r, p.id)); mora(g.poloti(r, k.kosov ? 'deska.velika' : [0, 1, 2, 3, 4, 5].map((q) => `deska.${q}`).find((m) => !g.na(m))!)); }
    if (k.op === 'nalij' && !k.sestavina && k.postaja === 'testo') { const t = g.na('pekac.testo') ?? pekac(g); mora(g.vzemi(r, p.id)); mora(g.poloti(r, `pekac:${t.id}/0`)); continue; }
    if (k.op === 'nalij' && k.postaja === 'pijace' && !k.sestavina) { mora(g.natoci(p.id, 1)); mora(g.koncajNatakanje(p.id)); continue; }
    if (k.sestavina) { mora(g.vzemiSestavino(r, k.sestavina)); mora(g.uporabiSestavino(r, p.id)); g.varnoOdlozi(r); }
    else mora(g.delaj(p.id, k.op, k.orodje ? { orodje: k.orodje as OrodjeId } : {}));
    if (i === 'palacinka' && jeKoncan(p)) { mora(g.vzemi(r, p.id)); mora(g.poloti(r, g.prostaPolica()!)); }
  }
  throw new Error(`Recept ${i} se ne konča.`);
}
export function naPladenj(g: Igra, p: Predmet, r: Roka = 'desna'): void { mora(g.vzemi(r, p.id)); for (let i = 0; i < 8; i++) if (!g.na(`prodaja.${i}`)) { mora(g.poloti(r, `prodaja.${i}`)); return; } throw new Error('Pladenj je poln.'); }
