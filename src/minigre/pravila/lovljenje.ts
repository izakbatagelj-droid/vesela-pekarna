import type { IzdelekId, SestavinaId } from '../../core/tipi';
import { IZDELKI } from '../../data/izdelki';
import { RECEPTI } from '../../data/recepti';
import { omeji, Pravila, premesaj, razdalja, ROKI, sklon, type Roke, type RokaIme, type Tezavnost, type Tocka } from './skupno';
import { besedila } from '../../data/besedila';

export const SKLEDA = { r: 0.125, rob: 0.105, dom: { x: 0, y: 0, z: 0.06 } } as const;
export const PADANJE = { vrh: 0.9, z: 0.02, sirina: 0.34 } as const;

const T: Record<Tezavnost, { hitrost: number; razmik: number; lov: number; receptov: number; cas: number }> = {
  lahka: { hitrost: 0.3, razmik: 2.4, lov: 0.17, receptov: 3, cas: 70 },
  srednja: { hitrost: 0.4, razmik: 1.9, lov: 0.155, receptov: 4, cas: 68 },
  tezka: { hitrost: 0.52, razmik: 1.5, lov: 0.14, receptov: 5, cas: 66 },
};
const MOZNI: IzdelekId[] = ['zemlja', 'kruh', 'krof', 'piskot', 'mafin', 'rogljicek', 'strudelj', 'potica'];
const OSNOVNE: SestavinaId[] = ['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce'];
/** Vsiljivci, ki niso v nobenem testu in jih ločiš že po obliki. */
const VSILJIVCI: SestavinaId[] = ['paradiznik', 'limona', 'sir', 'jabolka', 'cesnje', 'bazilika'];
export const LOVLJIVE: readonly SestavinaId[] = [...OSNOVNE, ...VSILJIVCI];
export const IME_SESTAVINE: Partial<Record<SestavinaId, string>> = {
  moka: 'moka', voda: 'voda', mleko: 'mleko', kvas: 'kvas', sol: 'sol', sladkor: 'sladkor', maslo: 'maslo', jajce: 'jajce',
  paradiznik: 'paradižnik', limona: 'limona', sir: 'sir', jabolka: 'jabolko', cesnje: 'češnje', bazilika: 'bazilika',
};

export interface Padajoci { id: number; s: SestavinaId; x: number; y: number; z: number; kot: number; stanje: 'pada' | 'ujet' | 'mimo'; t: number }
export interface Vrstica { s: SestavinaId; treba: number; ima: number }

export class Lovljenje extends Pravila {
  readonly id = 'lovljenje' as const;
  readonly skleda: Tocka = { ...SKLEDA.dom };
  padajoci: Padajoci[] = [];
  recepti: IzdelekId[] = [];
  krog = 0;
  vrstice: Vrstica[] = [];
  niz = 0; najdaljsiNiz = 0; ujetih = 0; napacnih = 0; zamujenih = 0; dokoncanih = 0;
  private naslednji = 0; private stevec = 0; private napacnihZapored = 0; private zadnjiX = 0;
  private odmik: Record<RokaIme, Tocka | null> = { leva: null, desna: null };

  get recept(): IzdelekId { return this.recepti[Math.min(this.krog, this.recepti.length - 1)]!; }
  get nastavitve(): (typeof T)[Tezavnost] { return T[this.tezavnost]; }

  protected nastavi(): number {
    const n = this.nastavitve;
    Object.assign(this.skleda, SKLEDA.dom); this.padajoci = []; this.krog = 0; this.niz = this.najdaljsiNiz = this.ujetih = this.napacnih = this.zamujenih = this.dokoncanih = 0;
    this.naslednji = 2; this.stevec = 0; this.napacnihZapored = 0; this.zadnjiX = 0; this.odmik = { leva: null, desna: null };
    this.recepti = premesaj(MOZNI, this.r).slice(0, n.receptov);
    this.pripraviRecept();
    let skupaj = 0; for (const r of this.recepti) for (const k of Object.values(RECEPTI[r].mesanica!.sestavine)) skupaj += k!;
    this.najvec = 0; for (let i = 1; i <= skupaj; i++) this.najvec += this.vrednost(i);
    this.navodi(besedila.lovljenje.primiSkledoSStranskimGumbom);
    return n.cas;
  }
  private vrednost(niz: number): number { return 10 + Math.min(5, niz - 1) * 2; }
  private pripraviRecept(): void {
    this.vrstice = Object.entries(RECEPTI[this.recept].mesanica!.sestavine).map(([s, treba]) => ({ s: s as SestavinaId, treba: treba!, ima: 0 }));
  }

  protected korak(dt: number, roke: Roke): void {
    this.premakniSkledo(dt, roke);
    if (this.drzi.leva || this.drzi.desna) this.navodi(besedila.lovljenje.ujemiSestavineZa(IZDELKI[this.recept].tozilnik[0]));
    else this.navodi(besedila.lovljenje.primiSkledoSStranskimGumbom);
    this.naslednji -= dt;
    if (this.naslednji <= 0) { this.spusti(); this.naslednji = this.nastavitve.razmik; }
    const v = this.nastavitve.hitrost * (this.mirna ? 0.8 : 1), L = this.nastavitve.lov;
    for (const p of this.padajoci) {
      p.t += dt;
      if (p.stanje !== 'pada') continue;
      p.y -= v * dt; p.kot += dt * 0.9;
      const visina = p.y - (this.skleda.y + SKLEDA.rob);
      // globina šteje manj, ker jo je v očalih teže oceniti
      const stran = Math.hypot(p.x - this.skleda.x, (p.z - this.skleda.z) * 0.6);
      const nad = visina < 0.015 && visina > -0.075 && stran < L, drzim = this.drzi.leva || this.drzi.desna;
      if (nad && drzim) { this.ujemi(p); if (this.faza !== 'igra') return; } else if (nad || p.y < 0.025) {
        // sklede, ki je nihče ne drži, sestavine ne polnijo
        p.stanje = 'mimo'; p.t = 0;
        if (this.treba(p.s)) { this.zamujenih++; if (!this.mirna) this.niz = 0; }
      }
    }
    this.padajoci = this.padajoci.filter((p) => p.stanje === 'pada' || p.t < 0.45);
  }

  private premakniSkledo(dt: number, roke: Roke): void {
    const s = this.skleda; let n = 0, x = 0, y = 0, z = 0;
    for (const i of ROKI) {
      const r = roke[i];
      if (this.odmik[i] && (!r.prijem || !r.veljavna)) { this.odmik[i] = null; this.drzi[i] = false; this.zvok('odlozi', s); }
      if (!this.odmik[i] && this.dlan[i].zeli && razdalja(r.p, { x: s.x, y: s.y + 0.06, z: s.z }) < SKLEDA.r + 0.13) {
        // dlan se poravna na rob na tisti strani, s katere je prijela; privzeto spredaj na svoji strani
        let hx = r.p.x - s.x, hz = r.p.z - s.z; const l = Math.hypot(hx, hz);
        if (l < 0.04) { hx = i === 'leva' ? -0.8 : 0.8; hz = 0.6; } else { hx /= l; hz /= l; }
        this.odmik[i] = { x: -hx * SKLEDA.r, y: -0.08, z: -hz * SKLEDA.r };
        this.prijel(i, s);
      }
      const o = this.odmik[i];
      if (o) { n++; x += r.p.x + o.x; y += r.p.y + o.y; z += r.p.z + o.z; }
    }
    if (n) {
      const k = 1 - Math.exp(-dt * 30);
      s.x += (omeji(x / n, -0.5, 0.5) - s.x) * k; s.y += (omeji(y / n, 0, 0.6) - s.y) * k; s.z += (omeji(z / n, -0.2, 0.26) - s.z) * k;
    } else { s.y = Math.max(0, s.y - dt * 0.9); }
  }

  private treba(s: SestavinaId): boolean { return this.vrstice.some((v) => v.s === s && v.ima < v.treba); }

  private spusti(): void {
    const vZraku = (s: SestavinaId): number => this.padajoci.filter((p) => p.stanje === 'pada' && p.s === s).length;
    const prave = this.vrstice.filter((v) => v.ima + vZraku(v.s) < v.treba).map((v) => v.s);
    const napacne = [...VSILJIVCI, ...(this.tezavnost === 'lahka' ? [] : OSNOVNE.filter((s) => !this.vrstice.some((v) => v.s === s)))];
    const prava = prave.length > 0 && (this.napacnihZapored >= 2 || this.r() < 0.66);
    this.napacnihZapored = prava ? 0 : this.napacnihZapored + 1;
    const l = prava ? prave : napacne, s = l[Math.floor(this.r() * l.length)]!;
    // naslednji kos je vedno v dosegu umirjenega giba
    const x = omeji(this.zadnjiX + (this.r() * 2 - 1) * 0.42, -PADANJE.sirina, PADANJE.sirina);
    this.zadnjiX = x;
    this.padajoci.push({ id: ++this.stevec, s, x, y: PADANJE.vrh, z: PADANJE.z, kot: this.r() * 6.28, stanje: 'pada', t: 0 });
  }

  private ujemi(p: Padajoci): void {
    p.stanje = 'ujet'; p.t = 0;
    const v = this.vrstice.find((q) => q.s === p.s), rob = { x: this.skleda.x, y: this.skleda.y + SKLEDA.rob, z: this.skleda.z };
    for (const i of ROKI) if (this.drzi[i]) this.tresi(i);
    if (v && v.ima < v.treba) {
      v.ima++; this.ujetih++; this.niz++; this.najdaljsiNiz = Math.max(this.najdaljsiNiz, this.niz);
      this.tocke += this.vrednost(this.niz);
      this.odzovi(this.niz >= 3 ? besedila.lovljenje.nizKarTakoNaprej(this.niz) : besedila.lovljenje.pravaSestavina, 1.2);
      this.zvok('sestavina', rob); this.delci('moka', rob);
      if (this.vrstice.every((q) => q.ima >= q.treba)) this.dokoncaj(rob);
    } else if (v) this.odzovi(besedila.lovljenje.tegaImasZeDovolj, 1.4);
    else {
      this.napacnih++;
      if (!this.mirna) { this.niz = 0; this.tocke = Math.max(0, this.tocke - 5); }
      this.odzovi(besedila.lovljenje.upsNeSodiZraven(IME_SESTAVINE[p.s]), 1.8); this.zvok('napaka', rob);
    }
  }

  private dokoncaj(na: Tocka): void {
    this.dokoncanih++; this.zvok('uspeh', na); this.delci('iskrice', na);
    if (this.krog + 1 >= this.recepti.length) { this.koncaj(); return; }
    this.krog++; this.pripraviRecept(); this.naslednji = 1.4;
    for (const p of this.padajoci) if (p.stanje === 'pada') { p.stanje = 'mimo'; p.t = 0; }
    this.odzovi(besedila.lovljenje.odlicnoZdajPa(IZDELKI[this.recept].imenovalnik[0]), 2);
  }

  protected pred(): void { this.odmik = { leva: null, desna: null }; }
  protected povzetek(): string {
    return besedila.lovljenje.vSklediNajdaljsiNiz(this.ujetih, sklon(this.ujetih, [besedila.lovljenje.pravaSestavina2, besedila.lovljenje.praviSestavini, besedila.lovljenje.praveSestavine, besedila.lovljenje.pravihSestavin]), this.najdaljsiNiz);
  }
}
