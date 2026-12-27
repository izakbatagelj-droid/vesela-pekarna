import { gladko, parametricno, srce, type T2 } from './krivulje';
import { Gumb, omeji, Pravila, premesaj, razdalja, ROKI, zasuci, type Roke, type RokaIme, type Tezavnost, type Tocka } from './skupno';
import { besedila } from '../../data/besedila';

/** Torta na vrtljivem stojalu: središče, polmer, višina zgornje ploskve. */
export const TORTA = { x: 0, z: 0, r: 0.165, vrh: 0.19 } as const;
export const STOJALO = { r: 0.215, y: 0.07 } as const;
/** Konica glede na dlan: naprej in navzdol, zato zapestje ostane sproščeno. */
export const KONICA: Tocka = { x: 0, y: -0.095, z: -0.075 };
export const VRECKI: Record<RokaIme, Tocka> = { leva: { x: -0.36, y: 0.13, z: -0.02 }, desna: { x: 0.36, y: 0.13, z: -0.02 } };

const T: Record<Tezavnost, { tol: number; krogov: number; cas: number }> = {
  lahka: { tol: 0.021, krogov: 2, cas: 75 },
  srednja: { tol: 0.017, krogov: 3, cas: 75 },
  tezka: { tol: 0.013, krogov: 3, cas: 65 },
};
const KORAK = 0.008, R = TORTA.r;
export type VzorecId = 'venec' | 'srce' | 'zvezda' | 'cvet' | 'polz' | 'nasmeh';
export const IME_VZORCA: Record<VzorecId, string> = { venec: 'venec', srce: 'srce', zvezda: 'zvezda', cvet: 'cvet', polz: 'polžek', nasmeh: 'nasmeh' };
const krog = (x: number, z: number, r: number) => (u: number): T2 => ({ x: x + r * Math.cos(u * 6.28319), z: z + r * Math.sin(u * 6.28319) });
export const VZORCI: Record<VzorecId, T2[][]> = {
  venec: [parametricno(krog(0, 0, R * 0.68), KORAK)],
  srce: [parametricno(srce(R * 0.72), KORAK)],
  zvezda: [gladkaZvezda()],
  cvet: [parametricno((u) => { const f = u * 6.28319, r = R * (0.55 + 0.2 * Math.cos(5 * f)); return { x: r * Math.sin(f), z: -r * Math.cos(f) }; }, KORAK)],
  polz: [parametricno((u) => { const f = u * 6.28319 * 1.75, r = R * (0.12 + 0.62 * u); return { x: r * Math.cos(f), z: r * Math.sin(f) }; }, KORAK)],
  nasmeh: [
    parametricno(krog(-R * 0.32, -R * 0.3, R * 0.1), KORAK), parametricno(krog(R * 0.32, -R * 0.3, R * 0.1), KORAK),
    gladko([{ x: -R * 0.55, z: R * 0.14 }, { x: -R * 0.32, z: R * 0.46 }, { x: 0, z: R * 0.57 }, { x: R * 0.32, z: R * 0.46 }, { x: R * 0.55, z: R * 0.14 }], KORAK),
  ],
};
function gladkaZvezda(): T2[] {
  const t: T2[] = [];
  for (let i = 0; i <= 10; i++) { const f = (i * Math.PI) / 5, r = R * (i % 2 ? 0.38 : 0.78); t.push({ x: r * Math.sin(f), z: -r * Math.cos(f) }); }
  return parametricno((u) => { const k = Math.min(9, Math.floor(u * 10)), f = u * 10 - k, a = t[k]!, b = t[k + 1]!; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f }; }, KORAK, 400);
}

export interface Kepica { x: number; z: number; barva: RokaIme }
export const NAJVEC_KEPIC = 300;

export class Okrasevanje extends Pravila {
  readonly id = 'okrasevanje' as const;
  readonly gumba = [new Gumb({ x: -0.37, y: 0.05, z: 0.18 }), new Gumb({ x: 0.37, y: 0.05, z: 0.18 })];
  vzorci: VzorecId[] = [];
  krog = 0;
  /** Zasuk torte okoli navpične osi (enako kot rotation.y). */
  kot = 0;
  kepice: Kepica[] = [];
  /** Vzorec trenutnega kroga in ali je točka že pokrita. */
  tarce: T2[] = []; pokrite: boolean[] = [];
  /** Katera roka drži katero vrečko oziroma stojalo. */
  vrecka: Record<RokaIme, RokaIme | null> = { leva: null, desna: null };
  vrti: RokaIme | null = null;
  brizga: Record<RokaIme, boolean> = { leva: false, desna: false };
  /** Čas do naslednje torte; med tem ura stoji. */
  prehod = 0;
  ocene: number[] = [];
  private pokritih = 0; private natancnih = 0; private zadnjiKot = 0;
  private prejsnja: Record<RokaIme, T2 | null> = { leva: null, desna: null };

  get toleranca(): number { return T[this.tezavnost].tol * (this.mirna ? 1.3 : 1); }
  get pokritost(): number { return this.tarce.length ? this.pokritih / this.tarce.length : 0; }
  get natancnost(): number { return this.kepice.length ? this.natancnih / this.kepice.length : 0; }

  protected nastavi(): number {
    this.vzorci = premesaj(Object.keys(VZORCI) as VzorecId[], this.r).slice(0, T[this.tezavnost].krogov);
    this.krog = 0; this.ocene = []; this.vrecka = { leva: null, desna: null }; this.vrti = null; this.najvec = 100; this.kot = 0;
    for (const g of this.gumba) g.ponastavi();
    this.novaTorta();
    return T[this.tezavnost].cas;
  }
  private novaTorta(): void {
    this.kepice = []; this.tarce = VZORCI[this.vzorci[this.krog]!].flat(); this.pokrite = this.tarce.map(() => false);
    this.pokritih = this.natancnih = 0; this.prehod = 0; this.uraStoji = false; this.prejsnja = { leva: null, desna: null };
  }
  /** Ocena trenutne torte 0..1. V mirni vaji razmazana krema ne odšteva. */
  private ocena(): number { return this.pokritost >= 0.97 && this.mirna ? 1 : this.pokritost * (this.mirna ? 1 : 0.25 + 0.75 * this.natancnost); }
  private prestej(): void {
    const v = this.ocene.reduce((a, b) => a + b, 0) + (this.ocene.length > this.krog ? 0 : this.ocena());
    this.tocke = Math.round((100 * v) / this.vzorci.length);
  }

  konica(r: { p: Tocka; q: Roke['leva']['q'] }): Tocka { const o = zasuci(r.q, KONICA); return { x: r.p.x + o.x, y: r.p.y + o.y, z: r.p.z + o.z }; }

  protected korak(dt: number, roke: Roke): void {
    for (const i of ROKI) this.roka(i, roke);
    if (this.prehod > 0) {
      this.prehod -= dt;
      if (this.prehod <= 0) { this.krog++; this.novaTorta(); }
      return;
    }
    const v = this.vrecka;
    this.navodi(this.kepice.length >= NAJVEC_KEPIC ? besedila.okrasevanje.kremeJeDovoljPritisniKoncaj : !v.leva && !v.desna ? besedila.okrasevanje.primiVreckoSKremo : besedila.okrasevanje.drziSprozilecInSlediVzorcu);
    for (const i of ROKI) this.nanasaj(i, roke);
    this.prestej();
    const pritisk = this.gumba[0]!.preveri(dt, roke, this.drzi) ?? this.gumba[1]!.preveri(dt, roke, this.drzi);
    if (pritisk) {
      this.zvok('gumb'); this.tresi(pritisk);
      if (this.pokritost < 0.1 && this.kepice.length < NAJVEC_KEPIC) { this.odzovi(besedila.okrasevanje.najprejNanesiNekajKreme); return; }
      this.zakljuciTorto();
    } else if (this.pokritost >= 0.97 && !this.brizga.leva && !this.brizga.desna) this.zakljuciTorto();
  }

  private roka(i: RokaIme, roke: Roke): void {
    const r = roke[i];
    if (this.drzi[i] && (!r.prijem || !r.veljavna)) {
      this.drzi[i] = false; this.zvok('odlozi', r.p);
      if (this.vrti === i) this.vrti = null; else this.vrecka[i] = null;
    }
    if (!this.drzi[i] && this.dlan[i].zeli) {
      let naj = 0.15, kaj: RokaIme | 'stojalo' | null = null;
      for (const k of ROKI) {
        if (this.vrecka.leva === k || this.vrecka.desna === k) continue;
        const d = razdalja(r.p, VRECKI[k]); if (d < naj) { naj = d; kaj = k; }
      }
      if (!this.vrti) {
        const d = Math.hypot(Math.hypot(r.p.x - TORTA.x, r.p.z - TORTA.z) - STOJALO.r, r.p.y - STOJALO.y);
        if (d < Math.min(naj, 0.13)) kaj = 'stojalo';
      }
      if (kaj === 'stojalo') { this.vrti = i; this.zadnjiKot = Math.atan2(-(r.p.z - TORTA.z), r.p.x - TORTA.x); this.prijel(i, r.p); } else if (kaj) { this.vrecka[i] = kaj; this.prijel(i, r.p); }
    }
    if (this.vrti === i) {
      const dx = r.p.x - TORTA.x, dz = r.p.z - TORTA.z;
      if (Math.hypot(dx, dz) > 0.05) {
        const a = Math.atan2(-dz, dx); let d = a - this.zadnjiKot;
        if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
        this.kot += omeji(d, -0.35, 0.35); this.zadnjiKot = a;
      }
    }
  }

  private nanasaj(i: RokaIme, roke: Roke): void {
    const r = roke[i], barva = this.vrecka[i];
    const prej = this.brizga[i]; this.brizga[i] = false;
    if (!barva || !r.sprozilec) { this.prejsnja[i] = null; return; }
    const k = this.konica(r), wx = k.x - TORTA.x, wz = k.z - TORTA.z, visina = k.y - TORTA.vrh;
    if (Math.hypot(wx, wz) > R - 0.006 || visina > 0.055 || visina < -0.07) { this.prejsnja[i] = null; return; }
    this.brizga[i] = true;
    if (!prej) { this.zvok('namazi', k); this.tresi(i); }
    const c = Math.cos(this.kot), s = Math.sin(this.kot), t: T2 = { x: wx * c - wz * s, z: wx * s + wz * c };
    const p = this.prejsnja[i];
    if (!p) { this.kapni(t, barva); this.prejsnja[i] = t; return; }
    const d = Math.hypot(t.x - p.x, t.z - p.z), n = Math.floor(d / 0.009);
    if (!n) return;
    for (let j = 1; j <= n; j++) this.kapni({ x: p.x + ((t.x - p.x) * j) / n, z: p.z + ((t.z - p.z) * j) / n }, barva);
    this.prejsnja[i] = t;
  }

  private kapni(t: T2, barva: RokaIme): void {
    if (this.kepice.length >= NAJVEC_KEPIC) return;
    for (const k of this.kepice) if (Math.hypot(k.x - t.x, k.z - t.z) < 0.006) return;
    let naj = Infinity; const tol = this.toleranca;
    for (let j = 0; j < this.tarce.length; j++) {
      const d = Math.hypot(this.tarce[j]!.x - t.x, this.tarce[j]!.z - t.z);
      if (d < naj) naj = d;
      if (d < tol && !this.pokrite[j]) { this.pokrite[j] = true; this.pokritih++; }
    }
    if (naj < tol) this.natancnih++;
    this.kepice.push({ x: t.x, z: t.z, barva });
  }

  private zakljuciTorto(): void {
    const o = this.ocena(); this.ocene.push(o); this.prestej();
    const na = { x: TORTA.x, y: TORTA.vrh + 0.05, z: TORTA.z };
    this.zvok(o >= 0.5 ? 'uspeh' : 'odlozi', na); if (o >= 0.5) this.delci('iskrice', na);
    this.odzovi(o >= 0.9 ? besedila.okrasevanje.cudovitaTorta : o >= 0.7 ? besedila.okrasevanje.lepaTorta : o >= 0.5 ? besedila.okrasevanje.dobroTiGre : besedila.okrasevanje.naslednjaBoLepsa, 1.8);
    if (this.krog + 1 >= this.vzorci.length) { this.koncaj(); return; }
    this.prehod = 1.6; this.uraStoji = true;
  }

  protected pred(): void { this.prestej(); this.vrecka = { leva: null, desna: null }; this.vrti = null; this.brizga = { leva: false, desna: false }; }
  protected povzetek(): string {
    const n = this.ocene.length;
    return besedila.okrasevanje.ujemanjeZVzorciDokoncaneTorteOd(this.tocke, n, this.vzorci.length);
  }
}
