import { gladko, parametricno, srce, type T2 } from './krivulje';
import { omeji, Pravila, ROKI, type Roke, type RokaIme, type Tezavnost } from './skupno';
import { besedila } from '../../data/besedila';

export const DESKA = { x: 0, y: 0.03, z: 0.04 } as const;
const KORAK = 0.006;
const T: Record<Tezavnost, { doseg: number; prosto: number; najvec: number; cas: number }> = {
  // doseg: kako daleč od poti testo še sledi; prosto: odstopanje brez odbitka; najvec: odstopanje z oceno 0
  lahka: { doseg: 0.085, prosto: 0.016, najvec: 0.07, cas: 75 },
  srednja: { doseg: 0.07, prosto: 0.012, najvec: 0.052, cas: 70 },
  tezka: { doseg: 0.055, prosto: 0.008, najvec: 0.038, cas: 60 },
};
export type OblikaId = 'srce' | 'osmica' | 'polz' | 'vijuga' | 'presta';
export const IME_OBLIKE: Record<OblikaId, string> = { srce: 'srce', osmica: 'osmica', polz: 'polžek', vijuga: 'vijuga', presta: 'presta' };
const c = (l: [number, number][]): T2[] => gladko(l.map(([x, z]) => ({ x, z })), KORAK);
export const OBLIKE: Record<OblikaId, T2[]> = {
  srce: parametricno((u) => { const p = srce(0.15)(0.012 + u * 0.976); return { x: p.x, z: p.z + 0.01 }; }, KORAK),
  osmica: parametricno((u) => { const t = 0.35 + u * 6.0; return { x: 0.18 * Math.sin(t), z: 0.115 * Math.sin(2 * t) }; }, KORAK),
  polz: parametricno((u) => { const f = u * 6.28319 * 1.9, r = 0.022 + 0.115 * u; return { x: r * Math.cos(f) * 1.1, z: r * Math.sin(f) }; }, KORAK),
  vijuga: c([[-0.2, 0.09], [-0.17, -0.06], [-0.115, -0.1], [-0.07, -0.02], [-0.04, 0.08], [0.02, 0.1], [0.055, 0], [0.09, -0.09], [0.15, -0.08], [0.19, 0.08]]),
  presta: c([[-0.095, 0.095], [-0.05, 0.05], [0, -0.005], [0.045, -0.07], [0.11, -0.115], [0.175, -0.08], [0.187, 0], [0.15, 0.08], [0.08, 0.125], [0, 0.135],
    [-0.08, 0.125], [-0.15, 0.08], [-0.187, 0], [-0.175, -0.08], [-0.11, -0.115], [-0.045, -0.07], [0, -0.005], [0.05, 0.05], [0.095, 0.095]]),
};

export class Presta extends Pravila {
  readonly id = 'presta' as const;
  oblike: OblikaId[] = [];
  krog = 0;
  pot: T2[] = [];
  /** Dejanska lega testa; dolžina = število že položenih točk poti. */
  sled: T2[] = [];
  kdo: RokaIme | null = null;
  /** Prosti konec testa (kjer ga primeš), v ravnini deske. */
  konec: T2 = { x: 0, z: 0 };
  /** Roka je predaleč od poti in testo počaka. */
  predalec = false;
  prehod = 0;
  ocene: number[] = [];
  private vsota = 0; private zadnja: T2 | null = null;

  get napredek(): number { return this.pot.length ? omeji((this.sled.length - 1) / (this.pot.length - 1), 0, 1) : 0; }
  /** Povprečno odstopanje v metrih. */
  get odstopanje(): number { return this.sled.length > 1 ? this.vsota / (this.sled.length - 1) : 0; }

  protected nastavi(): number {
    const prva: OblikaId[] = ['srce', 'vijuga'], druga: OblikaId[] = ['polz', 'osmica'];
    this.oblike = [prva[Math.floor(this.r() * 2)]!, druga[Math.floor(this.r() * 2)]!, 'presta'];
    this.krog = 0; this.ocene = []; this.najvec = 100; this.kdo = null;
    this.novKrog();
    return T[this.tezavnost].cas;
  }
  private novKrog(): void {
    this.pot = OBLIKE[this.oblike[this.krog]!]; this.sled = [{ ...this.pot[0]! }]; this.konec = { ...this.pot[0]! };
    this.vsota = 0; this.predalec = false; this.prehod = 0; this.uraStoji = false; this.zadnja = null;
  }
  private ocena(): number {
    const n = T[this.tezavnost];
    const k = this.mirna ? 1 : 1 - omeji((this.odstopanje - n.prosto) / (n.najvec - n.prosto), 0, 1);
    return this.napredek * k;
  }
  private prestej(): void {
    const v = this.ocene.reduce((a, b) => a + b, 0) + (this.ocene.length > this.krog ? 0 : this.ocena());
    this.tocke = Math.round((100 * v) / this.oblike.length);
  }

  protected korak(dt: number, roke: Roke): void {
    if (this.kdo && (!roke[this.kdo].prijem || !roke[this.kdo].veljavna)) {
      this.drzi[this.kdo] = false; this.kdo = null; this.zadnja = null; this.konec = { ...this.sled[this.sled.length - 1]! }; this.zvok('odlozi');
    }
    if (this.prehod > 0) { this.prehod -= dt; if (this.prehod <= 0) { this.krog++; this.novKrog(); } return; }
    if (!this.kdo) for (const i of ROKI) {
      const r = roke[i];
      if (!this.dlan[i].zeli) continue;
      const x = r.p.x - DESKA.x, z = r.p.z - DESKA.z;
      if (Math.hypot(x - this.konec.x, z - this.konec.z) < 0.13 && Math.abs(r.p.y - DESKA.y) < 0.16) {
        this.kdo = i; this.zadnja = { ...this.konec }; this.prijel(i, r.p); break;
      }
    }
    this.navodi(this.predalec ? besedila.presta.vrniSeKSvetleciTocki : this.kdo ? besedila.presta.pocasiVleciPoSvetleciPoti : besedila.presta.primiRumeniKonecTesta);
    if (!this.kdo) { this.predalec = false; return; }
    const r = roke[this.kdo], cilj: T2 = { x: r.p.x - DESKA.x, z: r.p.z - DESKA.z }, od = this.zadnja!;
    // hiter gib razdelimo, da pot ne preskakuje zavojev
    const n = omeji(Math.ceil(Math.hypot(cilj.x - od.x, cilj.z - od.z) / 0.006), 1, 80);
    for (let i = 1; i <= n; i++) this.povleci({ x: od.x + ((cilj.x - od.x) * i) / n, z: od.z + ((cilj.z - od.z) * i) / n });
    this.zadnja = cilj; this.prestej();
    if (this.sled.length >= this.pot.length) this.zakljuciKrog();
  }

  private povleci(h: T2): void {
    const s = this.sled.length - 1, doseg = T[this.tezavnost].doseg * (this.mirna ? 1.25 : 1);
    let naj = Infinity, kje = s;
    for (let j = s; j < Math.min(this.pot.length, s + 9); j++) { const d = Math.hypot(this.pot[j]!.x - h.x, this.pot[j]!.z - h.z); if (d <= naj) { naj = d; kje = j; } }
    this.predalec = naj > doseg;
    const p = this.pot[kje]!;
    if (this.predalec) { const k = doseg / naj; this.konec = { x: p.x + (h.x - p.x) * k, z: p.z + (h.z - p.z) * k }; return; }
    this.konec = { ...h };
    for (let j = s + 1; j <= kje; j++) {
      // testo leži tam, kjer je bila roka: tangentni del pripada poti, odmik pa roki
      const t = this.pot[j]!, d = kje - s, u = (j - s) / d, z0 = this.sled[s]!, ox = z0.x - this.pot[s]!.x, oz = z0.z - this.pot[s]!.z;
      const q = { x: t.x + ox + (h.x - p.x - ox) * u, z: t.z + oz + (h.z - p.z - oz) * u };
      this.sled.push(q); this.vsota += Math.hypot(q.x - t.x, q.z - t.z);
      if (j % 12 === 0 && this.kdo) this.tresi(this.kdo);
    }
  }

  private zakljuciKrog(): void {
    const o = this.ocena(); this.ocene.push(o); this.prestej();
    if (this.kdo) this.drzi[this.kdo] = false;
    this.kdo = null; this.zadnja = null;
    const na = { x: DESKA.x, y: 0.08, z: DESKA.z };
    this.zvok('uspeh', na); this.delci('iskrice', na);
    this.odzovi(o >= 0.9 ? besedila.presta.popolnaOblika : o >= 0.7 ? besedila.presta.lepoOblikovano : o >= 0.5 ? besedila.presta.dobroTiGre : besedila.presta.maloVijugastoAOkusno, 1.9);
    if (this.krog + 1 >= this.oblike.length) { this.koncaj(); return; }
    this.prehod = 1.8; this.uraStoji = true;
  }

  protected pred(): void { this.prestej(); this.kdo = null; }
  protected povzetek(): string {
    return besedila.presta.ujemanjeSPotjoOblikovanePresteOd(this.tocke, this.ocene.length, this.oblike.length);
  }
}
