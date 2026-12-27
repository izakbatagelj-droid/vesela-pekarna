import type { IzdelekId } from '../../core/tipi';
import { IZDELKI } from '../../data/izdelki';
import { Gumb, Pravila, premesaj, razdalja, ROKI, sklon, type Roke, type RokaIme, type Tezavnost, type Tocka } from './skupno';
import { besedila } from '../../data/besedila';

const T: Record<Tezavnost, { ponudba: number; kosov: number[]; vrst: number[]; osnova: number; naKos: number; cas: number }> = {
  lahka: { ponudba: 6, kosov: [1, 2, 3, 4], vrst: [1, 2, 2, 3], osnova: 2.4, naKos: 0.6, cas: 75 },
  srednja: { ponudba: 6, kosov: [2, 3, 4, 5], vrst: [1, 2, 3, 3], osnova: 1.8, naKos: 0.45, cas: 72 },
  tezka: { ponudba: 8, kosov: [3, 4, 5, 6], vrst: [2, 3, 3, 4], osnova: 1.3, naKos: 0.35, cas: 70 },
};
/** Izdelki z razločno silhueto. */
export const NABOR: readonly IzdelekId[] = ['zemlja', 'rogljicek', 'krof', 'piskot', 'mafin', 'presta', 'vafelj', 'kakav'];
export const PLADENJ = { x: 0, y: 0.02, z: 0.14, w: 0.4, d: 0.2 } as const;
/** Mesta na pladnju: 4 × 2. */
export const MESTA: readonly Tocka[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: PLADENJ.x + ((i % 4) - 1.5) * 0.092, y: PLADENJ.y, z: PLADENJ.z + (i < 4 ? 0.042 : -0.046) }));
/** Mesta na polici za n izdelkov v dveh vrstah. */
export function mestaPolice(n: number): Tocka[] {
  const c = n / 2, dx = n > 6 ? 0.18 : 0.22;
  return Array.from({ length: n }, (_, i) => ({ x: ((i % c) - (c - 1) / 2) * dx, y: i < c ? 0.075 : 0.235, z: i < c ? -0.045 : -0.125 }));
}
export interface Postavka { izdelek: IzdelekId; kolicina: number }

export class Spomin extends Pravila {
  readonly id = 'spomin' as const;
  readonly gumba = [new Gumb({ x: -0.35, y: 0.05, z: 0.15 }), new Gumb({ x: 0.35, y: 0.05, z: 0.15 })];
  ponudba: IzdelekId[] = [];
  polica: Tocka[] = [];
  narocila: Postavka[][] = [];
  krog = 0;
  del: 'pokazi' | 'sestavi' | 'preveri' = 'pokazi';
  /** Preostali čas dela 'pokazi' ali 'preveri'. */
  ura = 0;
  pladenj: (IzdelekId | null)[] = Array(8).fill(null);
  vRoki: Record<RokaIme, IzdelekId | null> = { leva: null, desna: null };
  pravilno = false; pravilnih = 0;
  private osvojeno = 0; private skupaj = 0;

  get narocilo(): Postavka[] { return this.narocila[Math.min(this.krog, this.narocila.length - 1)] ?? []; }
  get krogov(): number { return this.narocila.length; }

  protected nastavi(): number {
    const n = T[this.tezavnost];
    this.ponudba = premesaj(NABOR, this.r).slice(0, n.ponudba); this.polica = mestaPolice(n.ponudba);
    this.narocila = n.kosov.map((k, i) => {
      const v = premesaj(this.ponudba, this.r).slice(0, n.vrst[i]!).map((izdelek) => ({ izdelek, kolicina: 1 }));
      for (let j = v.length; j < k; j++) v[Math.floor(this.r() * v.length)]!.kolicina++;
      return v;
    });
    this.krog = 0; this.pravilnih = 0; this.osvojeno = 0; this.najvec = 100;
    this.skupaj = n.kosov.reduce((a, b) => a + b, 0);
    for (const g of this.gumba) g.ponastavi();
    this.vRoki = { leva: null, desna: null };
    this.novKrog();
    return n.cas;
  }
  private novKrog(): void { this.pladenj = Array(8).fill(null); this.pokazi(); }
  private pokazi(): void {
    const n = T[this.tezavnost], k = this.narocilo.reduce((a, b) => a + b.kolicina, 0);
    this.del = 'pokazi'; this.ura = (n.osnova + n.naKos * k) * (this.mirna ? 1.5 : 1); this.uraStoji = true;
    this.navodi(besedila.spomin.zapomniSiNarocilo);
  }

  protected korak(dt: number, roke: Roke): void {
    for (const i of ROKI) this.roka(i, roke);
    if (this.del !== 'sestavi') {
      this.ura -= dt;
      if (this.ura <= 0) {
        if (this.del === 'pokazi') { this.del = 'sestavi'; this.uraStoji = false; this.zvok('gumb'); this.navodi(besedila.spomin.zloziNarociloNaPladenjInPotrdi); }
        else if (this.mirna && !this.pravilno) { this.odzovi(besedila.spomin.poglejSeEnkrat, 1.6); this.pokazi(); }
        else { this.krog++; this.novKrog(); }
      }
    }
    const kdo = this.gumba[0]!.preveri(dt, roke, this.drzi) ?? this.gumba[1]!.preveri(dt, roke, this.drzi);
    if (kdo && this.del === 'sestavi') { this.zvok('gumb'); this.tresi(kdo); this.potrdi(); }
  }

  private roka(i: RokaIme, roke: Roke): void {
    const r = roke[i], ima = this.vRoki[i];
    if (ima && (!r.prijem || !r.veljavna)) {
      this.vRoki[i] = null; this.drzi[i] = false;
      const nad = this.nadPladnjem(r.p), prosto = this.pladenj.indexOf(null);
      if (r.veljavna && nad && prosto >= 0 && this.del === 'sestavi') {
        // najbližje prosto mesto
        let naj = Infinity, kje = prosto;
        this.pladenj.forEach((p, j) => { const d = Math.hypot(MESTA[j]!.x - r.p.x, MESTA[j]!.z - r.p.z); if (!p && d < naj) { naj = d; kje = j; } });
        this.pladenj[kje] = ima; this.zvok('odlozi', MESTA[kje]); this.tresi(i);
      } else {
        this.zvok('odlozi', r.p);
        if (r.veljavna && nad && prosto < 0) this.odzovi(besedila.spomin.pladenjJePoln);
      }
      return;
    }
    if (!ima && this.dlan[i].zeli && this.del === 'sestavi') {
      let naj = 0.135, polica = -1, mesto = -1;
      this.polica.forEach((p, j) => { const d = razdalja(r.p, { x: p.x, y: p.y + 0.03, z: p.z }); if (d < naj) { naj = d; polica = j; mesto = -1; } });
      this.pladenj.forEach((p, j) => { if (!p) return; const m = MESTA[j]!, d = razdalja(r.p, { x: m.x, y: m.y + 0.03, z: m.z }); if (d < naj) { naj = d; mesto = j; polica = -1; } });
      if (polica >= 0) this.vRoki[i] = this.ponudba[polica]!;
      else if (mesto >= 0) { this.vRoki[i] = this.pladenj[mesto]!; this.pladenj[mesto] = null; } else return;
      this.prijel(i, r.p);
    }
  }
  nadPladnjem(p: Tocka): boolean {
    return Math.abs(p.x - PLADENJ.x) < PLADENJ.w / 2 + 0.06 && p.z - PLADENJ.z > -PLADENJ.d / 2 - 0.045 && p.z - PLADENJ.z < 0.22 && p.y < 0.34;
  }

  private potrdi(): void {
    if (this.pladenj.every((p) => !p)) {
      if (this.mirna) this.pokazi(); else this.odzovi(besedila.spomin.pladenjJePrazen);
      return;
    }
    let zadetih = 0, treba = 0;
    const ima = new Map<IzdelekId, number>();
    for (const p of this.pladenj) if (p) ima.set(p, (ima.get(p) ?? 0) + 1);
    for (const v of this.narocilo) { treba += v.kolicina; const n = Math.min(v.kolicina, ima.get(v.izdelek) ?? 0); zadetih += n; ima.set(v.izdelek, (ima.get(v.izdelek) ?? 0) - n); }
    const odvec = [...ima.values()].reduce((a, b) => a + b, 0);
    this.pravilno = zadetih === treba && !odvec;
    this.del = 'preveri'; this.ura = 2; this.uraStoji = true;
    const na = { x: 0, y: 0.1, z: PLADENJ.z };
    if (this.pravilno) { this.pravilnih++; this.zvok('uspeh', na); this.delci('iskrice', na); this.odzovi(besedila.spomin.vseJePravilno, 2); } else {
      const m = this.narocilo.find((v) => this.pladenj.filter((p) => p === v.izdelek).length < v.kolicina);
      this.zvok('napaka', na); this.odzovi(m ? besedila.spomin.naPladnjuManjka(IZDELKI[m.izdelek].imenovalnik[0]) : besedila.spomin.naPladnjuJePrevecIzdelkov, 2);
    }
    // v mirni vaji šteje šele pravilna rešitev, zato poskusi ne odštevajo
    if (!this.mirna || this.pravilno) this.osvojeno += Math.max(0, zadetih - odvec);
    this.tocke = Math.round((100 * this.osvojeno) / this.skupaj);
    if ((this.pravilno || !this.mirna) && this.krog + 1 >= this.krogov) this.koncaj();
  }

  protected pred(): void { this.vRoki = { leva: null, desna: null }; }
  protected povzetek(): string {
    const n = this.pravilnih;
    return besedila.spomin.od(n, sklon(n, [besedila.spomin.pravilnoNarocilo, besedila.spomin.pravilniNarocili, besedila.spomin.pravilnaNarocila, besedila.spomin.pravilnihNarocil]), this.krogov);
  }
}
