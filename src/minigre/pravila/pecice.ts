import type { IzdelekId, StanjePeke } from '../../core/tipi';
import { Pravila, premesaj, razdalja, ROKI, sklon, type Roke, type RokaIme, type Tezavnost, type Tocka } from './skupno';
import { besedila } from '../../data/besedila';

const T: Record<Tezavnost, { pladnjev: number; okno: number; hitrost: number; cas: number }> = {
  lahka: { pladnjev: 8, okno: 10, hitrost: 1, cas: 75 },
  srednja: { pladnjev: 10, okno: 7, hitrost: 1, cas: 72 },
  tezka: { pladnjev: 13, okno: 4.5, hitrost: 1.15, cas: 70 },
};
export type Pecivo = Extract<IzdelekId, 'piskot' | 'zemlja' | 'rogljicek' | 'kruh'>;
/** Sekunde do pečenega. Vsako pecivo ima svoj čas. */
export const CAS_PEKE: Record<Pecivo, number> = { piskot: 7, zemlja: 9, rogljicek: 11, kruh: 13 };

/** Kje pladenj počiva: 0–3 pečice, 4–5 miza. */
export const MESTA_PECIC: readonly Tocka[] = [
  { x: -0.39, y: 0.075, z: -0.05 }, { x: -0.13, y: 0.075, z: -0.05 }, { x: 0.13, y: 0.075, z: -0.05 }, { x: 0.39, y: 0.075, z: -0.05 },
  { x: -0.09, y: 0.012, z: 0.18 }, { x: 0.09, y: 0.012, z: 0.18 },
];
export const RESETKI: readonly Tocka[] = [{ x: -0.34, y: 0.045, z: 0.18 }, { x: 0.34, y: 0.045, z: 0.18 }];

export interface Pladenj { id: number; vrsta: Pecivo; peka: number; /** mesto 0–5 ali -1, če je v roki */ mesto: number; zadnje: number; roka: RokaIme | null; opozorjen: boolean }
export interface Oddan { id: number; vrsta: Pecivo; peka: number; resetka: number; t: number; stanje: StanjePeke }

export class Pecice extends Pravila {
  readonly id = 'pecice' as const;
  pladnji: Pladenj[] = [];
  oddani: Oddan[] = [];
  vrata = [false, false, false, false];
  vrstniRed: Pecivo[] = [];
  naVrsti = 0;
  pecenih = 0; zazganih = 0;
  private dopolni = 0;

  get skupaj(): number { return this.vrstniRed.length; }
  get okno(): number { return T[this.tezavnost].okno; }

  protected nastavi(): number {
    const n = T[this.tezavnost], v = Object.keys(CAS_PEKE) as Pecivo[];
    this.vrstniRed = []; while (this.vrstniRed.length < n.pladnjev) this.vrstniRed.push(...premesaj(v, this.r));
    this.vrstniRed.length = n.pladnjev;
    this.pladnji = []; this.oddani = []; this.vrata = [false, false, false, false]; this.naVrsti = 0; this.pecenih = this.zazganih = 0; this.dopolni = 0;
    this.najvec = n.pladnjev * 10;
    this.dostavi(4); this.dostavi(5);
    this.navodi(besedila.pecice.prestaviPladenjZMizeVPecico);
    return n.cas;
  }
  private dostavi(mesto: number): void {
    const vrsta = this.vrstniRed[this.naVrsti]; if (!vrsta) return;
    this.pladnji.push({ id: this.naVrsti++, vrsta, peka: 0, mesto, zadnje: mesto, roka: null, opozorjen: false });
  }
  stanje(p: { vrsta: Pecivo; peka: number }): StanjePeke {
    const c = CAS_PEKE[p.vrsta];
    return p.peka < c ? 'surovo' : p.peka < c + this.okno || this.mirna ? 'peceno' : 'zazgano';
  }
  /** 0 surovo, 1 pečeno, do 2 zažgano (za barvo). */
  pecenost(p: { vrsta: Pecivo; peka: number }): number {
    const c = CAS_PEKE[p.vrsta];
    return p.peka < c ? p.peka / c : 1 + Math.min(1, (p.peka - c) / this.okno);
  }
  vPecici(k: number): Pladenj | undefined { return this.pladnji.find((p) => p.mesto === k); }
  /** Mesto je prosto, če na njem ni pladnja in ga ne čaka pladenj v drugi roki. */
  private prosto(k: number, za?: Pladenj): boolean { return !this.pladnji.some((p) => p !== za && (p.mesto === k || (p.roka !== null && p.zadnje === k))); }

  protected korak(dt: number, roke: Roke): void {
    for (const i of ROKI) this.roka(i, roke);
    if (this.faza !== 'igra') return;
    this.peci(dt);
    for (let k = 0; k < 4; k++) {
      const m = MESTA_PECIC[k]!; let blizu = Infinity;
      for (const i of ROKI) if (roke[i].veljavna) blizu = Math.min(blizu, razdalja(roke[i].p, { x: m.x, y: m.y + 0.03, z: m.z + 0.06 }));
      const odprta = blizu < (this.vrata[k] ? 0.2 : 0.155);
      if (odprta !== this.vrata[k]) { this.vrata[k] = odprta; this.zvok(odprta ? 'vrataPecicaOdpri' : 'vrataPecicaZapri', m); }
    }
    this.dopolni -= dt;
    if (this.dopolni <= 0) for (const k of [4, 5]) if (this.prosto(k) && this.naVrsti < this.skupaj) { this.dostavi(k); this.dopolni = 0.8; break; }
    for (const o of this.oddani) o.t += dt;
    this.oddani = this.oddani.filter((o) => o.t < 1.8);
    const pecen = this.pladnji.some((p) => p.mesto >= 0 && p.mesto < 4 && this.stanje(p) === 'peceno');
    this.navodi(ROKI.some((i) => this.drzi[i]) ? besedila.pecice.spustiPladenjVPecicoAliNa : pecen ? besedila.pecice.pecenoPrestaviPladenjNaResetko : this.pladnji.some((p) => p.mesto >= 4) ? besedila.pecice.prestaviPladenjZMizeVPecico : besedila.pecice.pocakajDaSeSpece);
  }

  private peci(dt: number): void {
    for (const p of this.pladnji) {
      if (p.mesto < 0 || p.mesto > 3) continue;
      const m = MESTA_PECIC[p.mesto]!, prej = this.stanje(p), c = CAS_PEKE[p.vrsta];
      p.peka += dt * T[this.tezavnost].hitrost;
      if (this.mirna) p.peka = Math.min(p.peka, c); // v vaji se pečica ustavi sama
      const zdaj = this.stanje(p);
      if (prej === 'surovo' && zdaj !== 'surovo') this.zvok('peceno', m);
      if (!p.opozorjen && !this.mirna && zdaj === 'peceno' && p.peka > c + this.okno * 0.6) { p.opozorjen = true; this.zvok('opozoriloPeke', m); this.odzovi(besedila.pecice.pohitiSkorajSeBoZazgalo, 1.6); }
      if (prej !== 'zazgano' && zdaj === 'zazgano') { this.zvok('zazgano', m); this.delci('dim', m); }
    }
  }

  private roka(i: RokaIme, roke: Roke): void {
    const r = roke[i], ima = this.pladnji.find((p) => p.roka === i);
    if (ima && (!r.prijem || !r.veljavna)) { this.spusti(ima, i, r.veljavna ? r.p : null); return; }
    if (!ima && this.dlan[i].zeli) {
      let naj = 0.155, kateri: Pladenj | null = null;
      for (const p of this.pladnji) {
        if (p.mesto < 0) continue;
        const m = MESTA_PECIC[p.mesto]!, d = razdalja(r.p, { x: m.x, y: m.y + 0.03, z: m.z + (p.mesto < 4 ? 0.05 : 0) });
        if (d < naj) { naj = d; kateri = p; }
      }
      if (kateri) { kateri.zadnje = kateri.mesto; kateri.mesto = -1; kateri.roka = i; this.prijel(i, r.p); }
    }
  }

  private spusti(p: Pladenj, i: RokaIme, na: Tocka | null): void {
    p.roka = null; this.drzi[i] = false;
    let naj = 0.17, kam = -1;
    if (na) {
      RESETKI.forEach((m, k) => { const d = razdalja(na, { x: m.x, y: m.y + 0.03, z: m.z }); if (d < naj) { naj = d; kam = 10 + k; } });
      MESTA_PECIC.forEach((m, k) => {
        const d = razdalja(na, { x: m.x, y: m.y + 0.03, z: m.z + (k < 4 ? 0.05 : 0) });
        if (d < naj && this.prosto(k, p)) { naj = d; kam = k; }
      });
    }
    if (kam >= 10) {
      const s = this.stanje(p);
      if (s !== 'surovo') { this.oddaj(p, kam - 10, s); return; }
      this.odzovi(besedila.pecice.seNiPecenoNajSeSe, 2); this.zvok('napaka', RESETKI[kam - 10]); kam = -1;
    }
    p.mesto = kam >= 0 ? kam : p.zadnje;
    this.zvok('odlozi', MESTA_PECIC[p.mesto]); this.tresi(i);
  }

  private oddaj(p: Pladenj, resetka: number, stanje: StanjePeke): void {
    this.pladnji.splice(this.pladnji.indexOf(p), 1);
    this.oddani.push({ id: p.id, vrsta: p.vrsta, peka: p.peka, resetka, t: 0, stanje });
    const m = RESETKI[resetka]!;
    if (stanje === 'peceno') { this.pecenih++; this.tocke += 10; this.zvok('uspeh', m); this.delci('iskrice', m); this.odzovi(besedila.pecice.zlatoRjavoOdlicno, 1.4); } else {
      this.zazganih++; this.zvok('odlozi', m); this.odzovi(besedila.pecice.zazganoNaslednjiBoBoljsi, 1.8);
    }
    if (this.pecenih + this.zazganih >= this.skupaj) this.koncaj();
  }

  protected pred(): void { for (const p of this.pladnji) if (p.roka) { p.roka = null; p.mesto = p.zadnje; } }
  protected povzetek(): string {
    const n = this.pecenih, z = this.zazganih;
    return besedila.pecice.od(n, sklon(n, [besedila.pecice.pecenPladenj, besedila.pecice.pecenaPladnja, besedila.pecice.peceniPladnji, besedila.pecice.pecenihPladnjev]), this.skupaj) + (z ? besedila.pecice.zazganih(z) : '');
  }
}
