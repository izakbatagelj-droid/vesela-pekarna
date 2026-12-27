import { besedila } from '../../data/besedila';
/** Skupna podlaga pravil mini iger. Brez three in brez DOM; Vector3 in Quaternion ustrezata spodnjim oblikam. */

export type MiniId = 'lovljenje' | 'okrasevanje' | 'presta' | 'spomin' | 'pecice';
export type Tezavnost = 'lahka' | 'srednja' | 'tezka';
export type RokaIme = 'leva' | 'desna';
export const ROKI: readonly RokaIme[] = ['leva', 'desna'];

export interface Tocka { x: number; y: number; z: number }
export interface Kvat { x: number; y: number; z: number; w: number }
export interface Roka {
  p: Tocka; q: Kvat;
  sprozilec: boolean; sprozilecPritisk: boolean;
  prijem: boolean; prijemPritisk: boolean; prijemSpust: boolean;
  veljavna: boolean;
}
export type Roke = Record<RokaIme, Roka>;

/**
 * zvok: ime učinka iz src/view/zvok; tresljaj: 'rahlo' | 'mocno'; delci: 'iskrice' | 'moka' | 'dim'.
 */
export interface MiniDogodek { vrsta: 'zvok' | 'tresljaj' | 'delci'; id: string; na?: [number, number, number]; roka?: RokaIme }
export interface MiniRezultat { tocke: number; najvec: number; uspeh: boolean; zvezdice: 0 | 1 | 2 | 3; povzetek: string }
export interface MiniZacetek { mirna: boolean; tezavnost: Tezavnost; seme: number }

export const omeji = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const razdalja = (a: Tocka, b: Tocka): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Slovensko število: oblike za 1, 2, 3–4, 5+. */
export function sklon(n: number, o: readonly [string, string, string, string]): string {
  const m = Math.abs(n) % 100;
  return m === 1 ? o[0] : m === 2 ? o[1] : m === 3 || m === 4 ? o[2] : o[3];
}
export const steviloTock = (n: number): string => `${n} ${sklon(n, ['točka', 'točki', 'točke', 'točk'])}`;

/** Zasuči vektor s kvaternionom. */
export function zasuci(q: Kvat, v: Tocka): Tocka {
  const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + q.y * tz - q.z * ty,
    y: v.y + q.w * ty + q.z * tx - q.x * tz,
    z: v.z + q.w * tz + q.x * ty - q.y * tx,
  };
}

export function nakljucje(seme: number): () => number {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function premesaj<T>(l: readonly T[], r: () => number): T[] {
  const v = [...l];
  for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j]!, v[i]!]; }
  return v;
}

/** Prag zvezdic je pri vseh igrah enak, težavnost spremeni hitrost in dovoljeno odstopanje. */
export function zvezdiceZa(tocke: number, najvec: number): 0 | 1 | 2 | 3 {
  const d = najvec > 0 ? tocke / najvec : 0;
  return d >= 0.9 ? 3 : d >= 0.7 ? 2 : d >= 0.5 ? 1 : 0;
}

/** Prijem z odpuščanjem: pritisk velja še trenutek, če roka pride do predmeta malo prepozno. */
class Dlan {
  private okno = 0;
  osvezi(dt: number, r: Roka): void {
    if (!r.veljavna || !r.prijem) { this.okno = 0; return; }
    this.okno = r.prijemPritisk ? 0.3 : Math.max(0, this.okno - dt);
  }
  get zeli(): boolean { return this.okno > 0; }
  porabi(): void { this.okno = 0; }
}

/** Velik namizni gumb: dotik od zgoraj ali sprožilec v bližini. */
export class Gumb {
  /** 1 tik po pritisku, nato pojema (za prikaz). */
  vdrt = 0;
  private pocitek = 0;
  private notri: Record<RokaIme, boolean> = { leva: true, desna: true };
  constructor(readonly na: Tocka) {}
  ponastavi(): void { this.vdrt = 0; this.pocitek = 0; this.notri.leva = this.notri.desna = true; }
  preveri(dt: number, roke: Roke, zasedena: Record<RokaIme, boolean>): RokaIme | null {
    this.vdrt = Math.max(0, this.vdrt - dt * 3); this.pocitek = Math.max(0, this.pocitek - dt);
    let kdo: RokaIme | null = null;
    for (const i of ROKI) {
      const r = roke[i];
      if (!r.veljavna) { this.notri[i] = true; continue; }
      const vod = Math.hypot(r.p.x - this.na.x, r.p.z - this.na.z), vis = r.p.y - this.na.y;
      const dotik = vod < 0.075 && vis < 0.05 && vis > -0.1;
      if (dotik && !this.notri[i] && !zasedena[i]) kdo ??= i;
      if (r.sprozilecPritisk && razdalja(r.p, this.na) < 0.14) kdo ??= i;
      this.notri[i] = dotik || (this.notri[i] && vod < 0.1 && vis < 0.08);
    }
    if (!kdo || this.pocitek > 0) return null;
    this.pocitek = 0.6; this.vdrt = 1;
    return kdo;
  }
}

export abstract class Pravila {
  abstract readonly id: MiniId;
  faza: 'pripravljena' | 'igra' | 'konec' = 'pripravljena';
  cas = Infinity;
  tocke = 0;
  najvec = 100;
  rezultat: MiniRezultat | null = null;
  dogodki: MiniDogodek[] = [];
  mirna = false;
  tezavnost: Tezavnost = 'srednja';
  readonly drzi: Record<RokaIme, boolean> = { leva: false, desna: false };
  protected r: () => number = nakljucje(1);
  protected dlan: Record<RokaIme, Dlan> = { leva: new Dlan(), desna: new Dlan() };
  /** Med prehodom v nov krog ura stoji. */
  protected uraStoji = false;
  private navodilo: string = besedila.skupno.pripraviSe;
  private odziv = '';
  private odzivCas = 0;

  get sporocilo(): string { return this.odzivCas > 0 ? this.odziv : this.navodilo; }

  zacni(o: MiniZacetek): void {
    this.mirna = o.mirna; this.tezavnost = o.tezavnost;
    this.r = nakljucje(Math.imul(o.seme | 0, 2654435761) ^ (this.id.length * 7919));
    this.faza = 'igra'; this.tocke = 0; this.rezultat = null; this.dogodki.length = 0;
    this.drzi.leva = this.drzi.desna = false; this.uraStoji = false; this.odzivCas = 0;
    this.dlan = { leva: new Dlan(), desna: new Dlan() };
    this.cas = this.nastavi();
    if (o.mirna) this.cas = Infinity;
  }

  posodobi(dt: number, leva: Roka, desna: Roka): void {
    if (this.faza !== 'igra') return;
    const d = Number.isFinite(dt) ? omeji(dt, 0, 0.1) : 0;
    this.odzivCas = Math.max(0, this.odzivCas - d);
    this.dlan.leva.osvezi(d, leva); this.dlan.desna.osvezi(d, desna);
    this.korak(d, { leva, desna });
    if (this.faza !== 'igra') return;
    if (!this.mirna && !this.uraStoji) {
      this.cas = Math.max(0, this.cas - d);
      if (this.cas === 0) { this.koncaj(); }
    }
  }

  koncaj(): void {
    if (this.faza !== 'igra') return;
    this.pred();
    this.faza = 'konec'; this.drzi.leva = this.drzi.desna = false;
    const zvezdice = zvezdiceZa(this.tocke, this.najvec);
    this.rezultat = { tocke: this.tocke, najvec: this.najvec, uspeh: zvezdice > 0, zvezdice, povzetek: this.povzetek() };
    this.odzivCas = 0;
    this.navodilo = zvezdice === 3 ? besedila.skupno.mojstrsko : zvezdice > 0 ? besedila.skupno.lepoTiJeSlo : besedila.skupno.vajaDelaMojstraPoskusiZnova;
    this.zvok(zvezdice > 0 ? 'uspeh' : 'odlozi');
  }

  /** Pripravi krog in vrni trajanje v sekundah. */
  protected abstract nastavi(): number;
  protected abstract korak(dt: number, roke: Roke): void;
  protected abstract povzetek(): string;
  /** Zadnji obračun točk in odlaganje predmetov ob koncu. */
  protected pred(): void { /* privzeto nič */ }

  protected navodi(s: string): void { this.navodilo = s; }
  protected odzovi(s: string, trajanje = 1.8): void { this.odziv = s; this.odzivCas = trajanje; }
  protected dogodek(d: MiniDogodek): void { if (this.dogodki.length < 64) this.dogodki.push(d); }
  protected zvok(id: string, na?: Tocka): void { this.dogodek({ vrsta: 'zvok', id, ...(na ? { na: [na.x, na.y, na.z] } : {}) }); }
  protected delci(id: 'iskrice' | 'moka' | 'dim', na: Tocka): void { this.dogodek({ vrsta: 'delci', id, na: [na.x, na.y, na.z] }); }
  protected tresi(roka: RokaIme, id: 'rahlo' | 'mocno' = 'rahlo'): void { this.dogodek({ vrsta: 'tresljaj', id, roka }); }
  protected prijel(roka: RokaIme, na: Tocka): void {
    this.dlan[roka].porabi(); this.drzi[roka] = true; this.zvok('prijem', na); this.tresi(roka);
  }
}
