import { DNEVI, odklenjeniDo, type Cilj, type Dan, type GostSpec } from '../data/dnevi';
import { DOSEZKI, type StevecId } from '../data/dosezki';
import { IZDELKI, IZDELEK_IDS } from '../data/izdelki';
import { CENE_VIDEZA, NADGRADNJE, type NadgradnjaId, type VidezId } from '../data/nadgradnje';
import { poglavjeDneva } from '../data/poglavja';
import { MESTA, ORODJA } from '../data/postavitev';
import { RECEPTI } from '../data/recepti';
import { STRANKE, STRANKA_IDS, type StrankaId } from '../data/stranke';
import { jeKoncan, jePijaca, ODLICNO, prestej, prilagodi, primerjaj, stavekNapake, type Napaka, type Ponudba } from './narocila';
import { KOVANCI, kolicinaT, manjkaGlagol, oblika, prosnja, stevnikT, SVECKE_T, steto, zacetnica } from './slovnica';
import {
  DA, NE, RAZLICICA, type Dogodek, type Gost, type Izid, type Nacin, type Narocilo, type Predmet, type Profil, type Shranjeno, type StatistikaDneva, type Tek, type Tezavnost,
} from './stanje';
import { HLAJENJE, NAJVEC_OSEB, PRAVILA, VRNITEV_S_TAL, type Pravila } from './tezavnost';
import type { IzdelekId, Korak, NapravaId, Okras, Opravilo, OrodjeId, Recept, SestavinaId } from './tipi';
import { izgovorljive, sGlasom } from './govor';
import { beriProsto, jeProsto, NAJVEC_PROSTIH } from './prosto';
import { cenaKosarice, predlog, razdeliVSkatle, type Kosarica } from './dobava';
import { IZ_PIPE, SKATEL, VOZNJA, V_SKATLI, ZAVOJ, vZalogi } from '../data/dobava';
import { ZGODBICE } from '../data/pogovori';
import { besedila } from '../data/besedila';
import { jeRoka, mestoRoke as roka, ROKI, rokaIgralca, type RokaIgralca } from './roke';

export const NAJVEC_OKRASOV = 60;
const HOJA = 1.6, ODHOD = 2.4;

export function novProfil(): Profil {
  return {
    kovanci: 0, zaloga: {}, dan: 1, zvezdice: Array<number>(30).fill(0), koncano: false, tezavnost: 'srednja',
    nadgradnje: { pecica: 0, mesalnik: 0, vitrina: 0, robot: 0 },
    videz: { stene: 0, tla: 0, pult: 0, luci: 0, rastline: 0, izvesek: 0, predpasnik: 0 },
    kupljeno: [], dosezki: [], stevci: {}, videno: { recepti: [], gostje: [], mini: [] }, spomin: {},
    nastavitve: { glasba: 0.6, ucinki: 0.8, tiho: false, sede: false, visinaPulta: 0.92, vibracije: true, hoja: true, puscica: true, dobava: true },
    vadnica: { koncana: false, korak: 0 }, namigi: [], rekordi: { neskoncni: null, mini: {} },
  };
}
const novaStatistika = (): StatistikaDneva => ({
  postrezenih: 0, odslo: 0, zasluzek: 0, napitnine: 0, prodano: {}, speceno: {}, zazganih: 0, odlicnih: 0, paketov: 0, mesanih: [], parov: 0,
  zapored: 0, najZapored: 0, dogodki: [], gostje: [], vitrinaNajvec: {}, napak: 0,
});

const VSA_MESTA = new Set(MESTA.map((m) => m.id));
const vrstaMesta = (m: string): string => m.slice(0, m.indexOf('.') < 0 ? undefined : m.indexOf('.'));
type VPredmetu = readonly [vrsta: string, id: number, mesto: number];
/** Razčlenjena mesta si zapomnimo: isti nizi se vprašajo vsako sličico. Omejeno, ker novi dnevi prinesejo nove številke. */
const RAZCLENJENA = new Map<string, VPredmetu | null>();
const vPredmetu = (m: string): VPredmetu | null => {
  let v = RAZCLENJENA.get(m); if (v !== undefined) return v;
  const r = /^(pekac|paket):(\d+)\/(\d+)$/.exec(m); v = r ? [r[1]!, Number(r[2]), Number(r[3])] : null;
  if (RAZCLENJENA.size > 2000) RAZCLENJENA.clear(); RAZCLENJENA.set(m, v); return v;
};
const NAPRAVE = ['pecica1', 'pecica2', 'pecica3', 'cvrtnik', 'ponev', 'vafelj', 'skodelica'] as const;
const MESTA_NAPRAV: Record<string, readonly string[]> = { cvrtnik: ['cvrtnik.0', 'cvrtnik.1', 'cvrtnik.2', 'cvrtnik.3'], ponev: ['ponev.0'], vafelj: ['vafelj.0'], skodelica: ['pijace.0', 'pijace.1', 'pijace.2'] };
const MESTO_PECICE: Record<string, string> = { pecica1: 'pekac.pecica1', pecica2: 'pekac.pecica2', pecica3: 'pekac.pecica3' };
const vrstaNaprave = (n: string): NapravaId => (n in MESTO_PECICE ? 'pecica' : n) as NapravaId;
const BREZ_MEST: readonly string[] = [];
/** `length = 0` bi vsako sličico zavrgel prostor seznama, zato ga krajšamo samo, kadar je res predolg. */
const skrajsaj = (a: unknown[], n: number): void => { if (a.length > n) a.length = n; };
const PRODAJA = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `prodaja.${i}`), PAKETI = ['paket.0', 'paket.1', 'paket.2'];
/** Ponovljiva izbira stavka: isti obisk vedno pove isto, naslednji nekaj drugega. */
const razlicica = (a: string[], i: number): string => a[i % a.length]!;
const NA_TLEH = (p: Predmet): boolean => p.mesto === 'tla';

/** Ključ mešanice, da se iz vsebine sklede enolično prepozna recept. */
const kljucMesanice = (v: Partial<Record<SestavinaId, number>>): string => Object.entries(v).filter(([, n]) => n).map(([k, n]) => `${k}${n}`).sort().join('+');
const PO_MESANICI = new Map(IZDELEK_IDS.flatMap((i) => { const m = RECEPTI[i].mesanica; return m ? [[kljucMesanice(m.sestavine), i] as const] : []; }));

export const korakKosa = (p: Predmet): Korak | undefined => (p.v === 'kos' ? RECEPTI[p.ref as IzdelekId].koraki[p.korak ?? 0] : undefined);
/** Neločen kos z delitvijo pred sabo zavzame celo desko. */
export const jeVelik = (p: Predmet): boolean => p.v === 'kos' && RECEPTI[p.ref as IzdelekId].koraki.slice(p.korak ?? 0).some((k) => k.kosov);
/** Prostor na pekaču (od 6). */
export function velikostNaPekacu(p: Predmet): 1 | 3 | 6 {
  const r = RECEPTI[p.ref as IzdelekId];
  return r.velikost === 6 && !jeVelik(p) && p.ref !== 'torta' ? 1 : r.velikost;
}

export interface StanjeNaprave { stanje: 'prazno' | 'surovo' | 'pece' | 'peceno' | 'zazgano'; delez: number; sekund: number }

export class Igra {
  profil: Profil;
  tek: Tek | null = null;
  dogodki: Dogodek[] = [];
  premor = false;
  /** Čas sveta za vrnitev s tal; teče samo med igro. */
  svet = 0;
  private zasedeno = new Map<string, number>();
  private poId = new Map<number, Predmet>();
  private zadnjaPonudba = { podpis: '', ob: 0, povedano: '' };
  /** Ura teče vsako sličico, zato si pomožne sezname deli in ne dodeljuje novih. */
  private mestaV = new Map<number, string[]>(); private napolnjene = new Map<string, Predmet[]>(); private obhod: Gost[] = []; private stanja = new Map<string, StanjeNaprave>();
  /** Število dogodkov doslej in podpis ponudbe ob zadnjem: niz sestavimo šele, ko se kaj spremeni. */
  private sprememb = 0; private podpis = { ob: -1, narocilo: -1, niz: '', prazno: true };

  constructor(profil: Profil = novProfil()) { this.profil = profil; }

  /* ===================== pomožno ===================== */

  get t(): Tek { if (!this.tek) throw new Error('Dan ne teče.'); return this.tek; }
  get pravila(): Pravila { return PRAVILA[this.tek?.tezavnost ?? this.profil.tezavnost]; }
  get dan(): Dan | null { return this.tek?.nacin === 'zgodba' || this.tek?.nacin === 'brezCasa' ? DNEVI[this.tek.dan - 1]! : null; }
  /** Naprave se same ustavijo pri idealnem rezultatu. */
  get mirno(): boolean { return this.tek?.nacin === 'brezCasa' || this.tek?.nacin === 'prosto'; }
  private odda(d: Dogodek): void { this.sprememb++; if (d.t === 'govor' || d.t === 'priPultu') { const g = this.tek?.gostje.find((x) => x.id === d.gost); if (g) g.tisina = 0; } this.dogodki.push(d); if (this.dogodki.length > 500) this.dogodki.splice(0, 250); }
  preberiDogodke(): Dogodek[] { const d = this.dogodki; this.dogodki = []; return d; }

  private nakljucno(): number {
    const t = this.t; t.rng = (t.rng + 0x6d2b79f5) >>> 0;
    let a = t.rng; a = Math.imul(a ^ (a >>> 15), a | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  }

  predmet(id: number): Predmet | undefined { return this.poId.get(id); }
  na(mesto: string): Predmet | undefined { const i = this.zasedeno.get(mesto); return i === undefined ? undefined : this.poId.get(i); }
  vRoki(r: RokaIgralca): Predmet | undefined { return this.na(roka(r)); }
  /** Seznam je nov; kdor sprašuje vsako sličico, poda svojega. */
  vsebina(p: Predmet, ven: Predmet[] = []): Predmet[] {
    if (p.v !== 'pekac' && p.v !== 'paket') { skrajsaj(ven, 0); return ven; }
    let m = this.mestaV.get(p.id); if (!m) { m = [0, 1, 2, 3, 4, 5].map((i) => `${p.v}:${p.id}/${i}`); this.mestaV.set(p.id, m); }
    return this.naMestih(m, ven);
  }
  odklenjeni(): IzdelekId[] {
    const t = this.tek;
    if (t?.nacin === 'prosto') return IZDELEK_IDS;
    if (t?.nacin === 'neskoncni') return odklenjeniDo(Math.max(5, this.profil.dan));
    return odklenjeniDo(t ? Math.max(t.dan, this.profil.dan) : this.profil.dan);
  }
  stPecic(): number { return this.tek?.nacin === 'prosto' ? 3 : 1 + this.profil.nadgradnje.pecica; }
  mestVitrine(): number { return this.tek?.nacin === 'prosto' ? 24 : 12 + 6 * this.profil.nadgradnje.vitrina; }
  imaRobota(): boolean { return this.tek?.nacin === 'prosto' || this.profil.nadgradnje.robot > 0; }

  private ustvari(p: Omit<Predmet, 'id'>): Predmet {
    const t = this.t, n: Predmet = { ...p, id: t.naslednjiId++ };
    if (this.zasedeno.has(n.mesto) && n.mesto !== 'tla') throw new Error(besedila.igra.mestoJeZasedeno(n.mesto));
    t.predmeti.push(n); this.poId.set(n.id, n); if (n.mesto !== 'tla') this.zasedeno.set(n.mesto, n.id);
    this.odda({ t: 'nov', id: n.id });
    return n;
  }
  private odstrani(p: Predmet, razlog: Extract<Dogodek, { t: 'odstranjen' }>['razlog']): void {
    for (const x of this.vsebina(p)) this.odstrani(x, razlog);
    const t = this.t; t.predmeti.splice(t.predmeti.indexOf(p), 1); this.poId.delete(p.id);
    if (this.zasedeno.get(p.mesto) === p.id) this.zasedeno.delete(p.mesto);
    this.odda({ t: 'odstranjen', id: p.id, razlog });
  }
  private premakni(p: Predmet, mesto: string): void {
    if (p.mesto === mesto && mesto !== 'tla') return;
    if (mesto !== 'tla' && this.zasedeno.has(mesto)) throw new Error(besedila.igra.mestoJeZasedeno(mesto));
    const iz = p.mesto;
    if (this.zasedeno.get(iz) === p.id) this.zasedeno.delete(iz);
    p.mesto = mesto; if (mesto !== 'tla') { this.zasedeno.set(mesto, p.id); delete p.naTleh; delete p.tla; }
    if (mesto !== 'tla' && !jeRoka(mesto) && mesto !== 'robot' && !(p.v === 'orodje' && jeProsto(mesto))) p.varno = mesto; // orodje si vedno zapomni svoj dom
    this.odda({ t: 'premik', id: p.id, iz, v: mesto });
  }
  private pozabi(): void { this.zasedeno.clear(); this.poId.clear(); this.mestaV.clear(); this.podpis.ob = -1; }
  private obnoviKazalo(): void {
    this.pozabi();
    for (const p of this.t.predmeti) { this.poId.set(p.id, p); if (p.mesto !== 'tla') this.zasedeno.set(p.mesto, p.id); }
  }

  /* ===================== začetek in konec dneva ===================== */

  zacniDan(o: { nacin: Nacin; dan?: number; seme?: number; tezavnost?: Tezavnost }): Izid {
    const dan = o.dan ?? this.profil.dan;
    if (!Number.isInteger(dan) || dan < 1 || dan > 30) return NE(besedila.igra.tegaDneNi);
    if (o.nacin === 'zgodba' && dan > this.profil.dan) return NE(besedila.igra.taDanJeSeZaklenjen);
    const tez = o.tezavnost ?? this.profil.tezavnost, seme = o.seme ?? dan * 7919 + 17;
    const pr = PRAVILA[tez];
    this.tek = {
      nacin: o.nacin, dan: Math.min(30, dan), seme, rng: seme >>> 0, tezavnost: tez, cas: 0, trajanje: pr.trajanje,
      predmeti: [], naslednjiId: 1, gostje: [], prihodi: [], placana: [], naslednjeNarocilo: 1, seznam: [],
      mesalnik: { deluje: false, preostalo: 0, skupaj: 0 }, pecice: [{ odprta: false }, { odprta: false }, { odprta: false }], cvrtnikZaprt: false, vafeljZaprt: false,
      robot: { stanje: 'miruje', cas: 0, pekac: null, izvor: '', sporocilo: '' }, stat: novaStatistika(), dobroIme: 0, val: 0, koncan: false, pripet: null, cilji: [false, false, false],
    };
    this.svet = 0; this.pozabi(); this.dogodki = []; this.zadnjaPonudba = { podpis: '', ob: 0, povedano: '' };
    this.ustvari({ v: 'skleda', ref: 'skleda', mesto: 'skleda.mesalnik', varno: 'skleda.mesalnik', vsebina: [], zmes: null });
    ORODJA.forEach((x, i) => this.ustvari({ v: 'orodje', ref: x.orodje, mesto: `orodje.${i}`, varno: `orodje.${i}`, ...(x.barva ? { barva: x.barva } : {}) }));
    this.pripraviPekace();
    if (o.nacin === 'zgodba' || o.nacin === 'brezCasa') this.razporediDan(DNEVI[this.t.dan - 1]!, pr);
    else if (o.nacin === 'neskoncni') this.novVal();
    if (Object.keys(this.predlogNarocila()).length) this.t.jutro = 'naroci';
    this.odda({ t: 'shrani', razlog: 'začetek dneva' });
    return DA;
  }

  /** Pekačev je za enega več kot pečic. */
  private pripraviPekace(): void {
    const zeli = this.stPecic() + 1;
    const ima = this.t.predmeti.filter((p) => p.v === 'pekac').length;
    const mesta = ['pekac.testo', 'pekac.stedilnik', 'pekac.pecica2', 'pekac.pecica3', 'pekac.vitrina', 'pekac.pecica1'];
    for (let i = ima; i < zeli; i++) {
      const m = mesta.find((x) => !this.zasedeno.has(x) && this.mestoObstaja(x));
      if (m) this.ustvari({ v: 'pekac', ref: 'pekac', mesto: m, varno: m });
    }
  }

  private razporediDan(d: Dan, pr: Pravila): void {
    const t = this.t, m = poglavjeDneva(d.n).mehanika;
    const seznam: GostSpec[] = d.gostje.map((g) => ({ ...g }));
    // težja stopnja dobi dodatne goste, vendar vedno pred zadnjim (posebnim) gostom dneva
    // srednja ostane pri izdelkih dneva, težka jih izbira med vsemi znanimi
    const dnevni = new Set(d.gostje.flatMap((g) => g.kaj.map((k) => k.izdelek)));
    const izbor = this.odklenjeni().filter((x) => IZDELKI[x].dan <= d.n && x !== 'torta' && (t.tezavnost === 'tezka' || dnevni.has(x)));
    for (let i = 0; i < pr.dodatnih; i++) {
      const s = this.nakljucniGost(izbor, 1 + (t.tezavnost === 'tezka' ? 1 : 0), 2, seznam.map((g) => g.kdo));
      seznam.splice(Math.max(1, seznam.length - 1), 0, s);
    }
    t.seznam = seznam;
    let ob = pr.prviPrihod + (d.nov ? 8 : 0);
    const prelom = m === 'valovi' ? Math.ceil(seznam.length / 2) : -1;
    seznam.forEach((_, i) => {
      if (i === prelom) ob += pr.razmik * 2.5;
      t.prihodi.push({ ob, indeks: i, ...(prelom > 0 ? { val: i < prelom ? 1 : 2 } : {}) });
      ob += pr.razmik * (m === 'valovi' ? 0.55 : 1) * (0.85 + this.nakljucno() * 0.3);
    });
  }

  private nakljucniGost(izbor: IzdelekId[], vrst: number, kosov: number, izogni: StrankaId[]): GostSpec {
    const prosti = STRANKA_IDS.filter((s) => !izogni.includes(s)), k = prosti.length ? prosti : STRANKA_IDS;
    const kdo = k[Math.floor(this.nakljucno() * k.length)]!, s = STRANKE[kdo];
    if (s.nagib === 'eno') vrst = 1; if (s.nagib === 'vecKosov') { vrst = Math.min(vrst, 2); kosov += 1; }
    // gost naroča, kar zna povedati na glas
    const znani = izbor.filter((x) => izgovorljive(kdo, x).length); if (znani.length) { izbor = znani; vrst = Math.min(vrst, znani.length); }
    const kaj: GostSpec['kaj'] = [], ostalo = [...izbor];
    if (ostalo.includes(s.najljubsi) && this.nakljucno() < 0.6) { kaj.push({ izdelek: s.najljubsi, n: 1 + Math.floor(this.nakljucno() * kosov) }); ostalo.splice(ostalo.indexOf(s.najljubsi), 1); }
    while (kaj.length < vrst && ostalo.length) { const [i] = ostalo.splice(Math.floor(this.nakljucno() * ostalo.length), 1); kaj.push({ izdelek: i!, n: 1 + Math.floor(this.nakljucno() * kosov) }); }
    for (const x of kaj) { if (IZDELKI[x.izdelek].cena >= 9) x.n = 1; const n = izgovorljive(kdo, x.izdelek); if (n.length && !n.includes(x.n)) x.n = n.filter((y) => y < x.n).at(-1) ?? n[0]!; }
    // pladenj ima osem mest: naročila, ki ne bi šla nanj, zmanjšaj pri največji vrstici
    while (kaj.reduce((a, x) => a + x.n, 0) > 8) kaj.reduce((a, x) => (x.n > a.n ? x : a)).n--;
    const jed = kaj.some((x) => !jePijaca(x.izdelek)), torta = kaj.some((x) => x.izdelek === 'torta');
    return { kdo, kaj, embalaza: torta ? 'skatla' : jed && this.nakljucno() < 0.4 ? 'vrecka' : 'brez', ...(kaj.some((x) => x.izdelek === 'caj') ? { limona: this.nakljucno() < 0.5 } : {}) };
  }

  private novVal(): void {
    const t = this.t; t.val++;
    if (t.val - 1 > (this.profil.stevci.valov ?? 0)) this.nastaviStevec('valov', t.val - 1); // prestani valovi
    const n = Math.min(12, 2 + t.val), izbor = this.odklenjeni().filter((x) => x !== 'torta' || t.val > 3);
    const od = t.seznam.length, razmik = Math.max(10, this.pravila.razmik * Math.pow(0.92, t.val - 1));
    let ob = t.cas + (t.val === 1 ? this.pravila.prviPrihod : 14);
    for (let i = 0; i < n; i++) {
      t.seznam.push(this.nakljucniGost(izbor, Math.min(3, 1 + Math.floor(t.val / 2)), Math.min(4, 1 + Math.floor((t.val + 1) / 2)), t.seznam.slice(-5).map((g) => g.kdo)));
      t.prihodi.push({ ob, indeks: od + i, val: t.val }); ob += razmik;
    }
    this.odda({ t: 'val', n: t.val });
  }

  /** Izračun zvezdic dneva; samo zgodba jih zapiše v napredek. */
  zvezdiceDneva(): number { const c = this.t.cilji; return c[0] ? 1 + (c[1] ? 1 : 0) + (c[2] ? 1 : 0) : 0; }

  private koncajDan(): void {
    const t = this.t; if (t.koncan) return;
    this.osveziCilje(true); t.koncan = true;
    if (t.nacin === 'zgodba') {
      const z = this.zvezdiceDneva(), prej = this.profil.zvezdice[t.dan - 1]!;
      if (z > 0) {
        const nagrada = prej === 0 ? DNEVI[t.dan - 1]!.nagrada : 0;
        const novih = Math.max(0, z - Math.max(1, prej)); // druga in tretja zvezdica nagradita izziv, vsaka enkrat
        t.stat.nagrada = nagrada + novih * 8; this.profil.kovanci += t.stat.nagrada;
        this.profil.zvezdice[t.dan - 1] = Math.max(prej, z);
        if (t.dan === this.profil.dan) { if (t.dan < 30) this.profil.dan++; else this.profil.koncano = true; }
        this.nastaviStevec('dan', this.profil.koncano ? 30 : this.profil.dan - 1);
        this.nastaviStevec('zvezdic', this.profil.zvezdice.reduce((a, b) => a + b, 0));
        this.nastaviStevec('poglavij', poglavjeDneva(this.profil.dan).id);
      }
    } else if (t.nacin === 'neskoncni') {
      const r = this.profil.rekordi.neskoncni, val = Math.max(0, t.val - 1);
      if (!r || val > r.val || (val === r.val && t.stat.postrezenih > r.postrezenih)) this.profil.rekordi.neskoncni = { val, postrezenih: t.stat.postrezenih, zasluzek: t.stat.zasluzek };
    }
    this.odda({ t: 'konecDneva' }); this.odda({ t: 'shrani', razlog: 'konec dneva' });
  }
  /** Prostovoljen zaključek (premor ali neskončni dan). */
  zakljuciDan(): Izid { if (!this.tek || this.tek.koncan) return NE(besedila.igra.danJeZeZakljucen); this.koncajDan(); return DA; }
  zapustiDan(): void { this.tek = null; this.pozabi(); }

  /* ===================== mesta in lastništvo ===================== */

  mestoObstaja(m: string): boolean {
    if (jeProsto(m)) return !!beriProsto(m);
    if (m.startsWith('orodje.')) return Number(m.slice(7)) < ORODJA.length;
    if (!VSA_MESTA.has(m)) return false;
    const v = vrstaMesta(m), i = Number(m.slice(m.indexOf('.') + 1));
    if (v === 'vitrina') return i < this.mestVitrine();
    if (m === 'pekac.pecica2') return this.stPecic() >= 2;
    if (m === 'pekac.pecica3') return this.stPecic() >= 3;
    return true;
  }
  private zaprtaNaprava(m: string): string | null {
    const t = this.t;
    if (m.startsWith('pekac.pecica')) return t.pecice[Number(m.slice(12)) - 1]!.odprta ? null : besedila.igra.najprejOdpriVrataPecice;
    if (m.startsWith('cvrtnik.')) return t.cvrtnikZaprt ? besedila.igra.najprejOdpriCvrtnik : null;
    if (m.startsWith('vafelj.')) return t.vafeljZaprt ? besedila.igra.najprejOdpriPekacZaVaflje : null;
    return null;
  }

  /** Ali gre predmet na mesto? Vrne razlog zavrnitve. */
  lahkoNa(p: Predmet, mesto: string): Izid {
    if (this.zasedeno.has(mesto) && this.zasedeno.get(mesto) !== p.id) return NE(besedila.igra.tuJeZeNekaj);
    const vp = vPredmetu(mesto);
    if (vp) {
      const [vrsta, id, i] = vp, posoda = this.poId.get(id);
      if (!posoda || posoda.v !== vrsta) return NE(besedila.igra.tegaMestaNi);
      if (i > 5) return NE(besedila.igra.tegaMestaNi);
      if (posoda.mesto === 'robot') return NE(besedila.igra.drobtincekZeNosiTaPekac);
      const zapora = this.zaprtaNaprava(posoda.mesto); if (zapora) return NE(zapora);
      if (vrsta === 'pekac') {
        if (p.v !== 'kos' || jePijaca(p.ref as IzdelekId)) return NE(besedila.igra.naPekacGredoPekovskiIzdelki);
        if (jeVelik(p) && RECEPTI[p.ref as IzdelekId].velikost !== 6) return NE(besedila.igra.testoNajprejRazdeli);
        const v = velikostNaPekacu(p);
        if (i % v !== 0) return NE(besedila.igra.kosJePrevelikZaToMesto);
        for (const x of this.vsebina(posoda)) {
          if (x.id === p.id) continue;
          const j = vPredmetu(x.mesto)![2], w = velikostNaPekacu(x);
          if (w !== v) return NE(besedila.igra.naEnPekacGredoEnakoVeliki);
          if (i < j + w && j < i + v) return NE(besedila.igra.naPekacuNiProstora);
        }
        return DA;
      }
      if (!posoda.odprt) return NE(besedila.igra.paketNajprejOdpri);
      if (!jeKoncan(p)) return NE(besedila.igra.vPaketGredoSamoKoncaniIzdelki);
      if (jePijaca(p.ref as IzdelekId)) return NE(besedila.igra.pijacaNeGreVPaket);
      if (p.ref === 'torta' && (posoda.ref !== 'skatla' || i !== 0 || this.vsebina(posoda).some((x) => x.id !== p.id))) return NE(besedila.igra.tortaPotrebujeSvojoSkatlo);
      if (this.vsebina(posoda).some((x) => x.ref === 'torta' && x.id !== p.id)) return NE(besedila.igra.vSkatliJeZeTorta);
      return i < 6 ? DA : NE(besedila.igra.paketJePoln);
    }
    if (jeRoka(mesto)) return DA;
    if (!this.mestoObstaja(mesto)) return NE(besedila.igra.tegaMestaNi);
    if (jeProsto(mesto)) return !jeProsto(p.mesto) && this.t.predmeti.filter((x) => jeProsto(x.mesto)).length >= NAJVEC_PROSTIH ? NE(besedila.igra.najprejPospraviPult) : DA; // kamor koli na ravno površino
    const v = vrstaMesta(mesto), zapora = this.zaprtaNaprava(mesto);
    if (zapora) return NE(zapora);
    switch (v) {
      case 'orodje': return p.v === 'orodje' && p.varno === mesto ? DA : NE(besedila.igra.toOrodjeImaDrugoMesto);
      case 'skleda': return p.v === 'skleda' ? DA : NE(besedila.igra.tuJeProstorZaSkledo);
      case 'pekac': return p.v === 'pekac' ? DA : NE(besedila.igra.tuJeProstorZaPekac);
      case 'paket': return p.v === 'paket' ? DA : NE(besedila.igra.tuJeProstorZaVreckoAli);
      case 'deska': {
        if (p.v !== 'kos' || jePijaca(p.ref as IzdelekId)) return NE(besedila.igra.naDeskoGreTesto);
        if (this.deskaMasa(p)) return NE(besedila.igra.masaGreVModelcekNaPekacu);
        const velika = this.na('deska.velika');
        if (mesto === 'deska.velika') {
          if (!jeVelik(p)) return NE(besedila.igra.manjsiKosPoloziNaRobDeske);
          for (let i = 0; i < 6; i++) if (this.na(`deska.${i}`)) return NE(besedila.igra.najprejPospraviDesko);
          return DA;
        }
        if (velika && velika.id !== p.id) return NE(besedila.igra.najprejPospraviDesko);
        return jeVelik(p) ? NE(besedila.igra.taKosPotrebujeCeloDesko) : DA;
      }
      case 'cvrtnik': return p.v === 'kos' && korakKosa(p)?.naprava === 'cvrtnik' ? DA : NE(besedila.igra.vCvrtnikGredoOblikovaniKrofi);
      case 'ponev': return p.v === 'kos' && p.ref === 'palacinka' ? DA : NE(besedila.igra.vPonevGreMasaZaPalacinke);
      case 'vafelj': return p.v === 'kos' && p.ref === 'vafelj' && !jeKoncan(p) ? DA : NE(besedila.igra.semGreMasaZaVaflje);
      case 'stojalo': return p.v === 'kos' && p.ref === 'torta' && (p.korak ?? 0) >= 2 ? DA : NE(besedila.igra.naStojaloGrePecenBiskvit);
      case 'pijace': return p.v === 'kos' && jePijaca(p.ref as IzdelekId) ? DA : NE(besedila.igra.tuPripravljasPijace);
      case 'prodaja': return p.v !== 'kos' ? NE(besedila.igra.naPladenjGredoIzdelki) : p.stanje === 'zazgano' ? NE(besedila.igra.zazganoNeGreVProdajo) : jeKoncan(p) ? DA : NE(besedila.igra.izdelekSeNiKoncan);
      case 'vitrina': return p.v !== 'kos' ? NE(besedila.igra.vVitrinoGredoIzdelki) : jePijaca(p.ref as IzdelekId) ? NE(besedila.igra.pijacoPostaviNaPladenj) : jeKoncan(p) ? DA : NE(p.stanje === 'zazgano' ? besedila.igra.zazganoNeGreVVitrino : besedila.igra.izdelekSeNiKoncan);
      case 'razklad': return p.v === 'dostava' ? DA : NE(besedila.dobava.tuSeOdpiraDobava);
      case 'prag': return p.v === 'dostava' ? DA : NE(besedila.igra.tjaNeGre);
      default: return NE(besedila.igra.tjaNeGre);
    }
  }
  private deskaMasa(p: Predmet): boolean { return RECEPTI[p.ref as IzdelekId].mesanica?.vrsta === 'masa' && (p.korak ?? 0) === 0; }

  /** Prosta mesta za predmet, po smiselnem vrstnem redu. */
  prostoMesto(p: Predmet, prednost: string[] = []): string | null {
    for (const m of prednost) if (!this.zasedeno.has(m) && this.lahkoNa(p, m).ok) return m;
    const kand: string[] = [];
    if (p.v === 'orodje') kand.push(p.varno);
    if (p.v === 'skleda') kand.push('skleda.mesalnik', 'skleda.testo');
    if (p.v === 'pekac') kand.push('pekac.testo', 'pekac.vitrina', 'pekac.stedilnik', 'pekac.pecica1', 'pekac.pecica2', 'pekac.pecica3');
    if (p.v === 'paket') kand.push('paket.0', 'paket.1', 'paket.2');
    if (p.v === 'dostava') kand.push('prag.0', 'prag.1', 'prag.2', 'razklad.0');
    if (p.v === 'kos') {
      kand.push('deska.velika'); for (let i = 0; i < 6; i++) kand.push(`deska.${i}`);
      kand.push('pijace.0', 'pijace.1', 'pijace.2', 'stojalo.0');
      for (const k of this.t.predmeti) if (k.v === 'pekac') for (let i = 0; i < 6; i++) kand.push(`pekac:${k.id}/${i}`);
      for (let i = 0; i < this.mestVitrine(); i++) kand.push(`vitrina.${i}`);
      for (let i = 0; i < 8; i++) kand.push(`prodaja.${i}`);
    }
    return kand.find((m) => !this.zasedeno.has(m) && this.lahkoNa(p, m).ok) ?? null;
  }

  vzemi(r: RokaIgralca, id: number, pricakovano?: string): Izid {
    const p = this.poId.get(id); if (!p) return NE(besedila.igra.tegaPredmetaNiVec);
    if (pricakovano !== undefined && p.mesto !== pricakovano) return NE(besedila.dvoje.predmetSeJePremaknil);
    if (p.mesto === roka(r)) return DA;
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    if (p.mesto === 'robot') return NE(besedila.igra.drobtincekZeNosiTaPekac);
    const vp = vPredmetu(p.mesto), zapora = this.zaprtaNaprava(vp ? this.poId.get(vp[1])!.mesto : p.mesto);
    if (zapora) return NE(zapora);
    if (vp && vp[0] === 'paket' && !this.poId.get(vp[1])!.odprt) return NE(besedila.igra.paketNajprejOdpri);
    if (vp && this.poId.get(vp[1])!.mesto === 'robot') return NE(besedila.igra.drobtincekZeNosiTaPekac);
    if (p.v === 'skleda' && this.t.mesalnik.deluje) return NE(besedila.igra.pocakajDaSeMesalnikUstavi);
    this.premakni(p, roka(r)); // prijem iz druge roke je predaja: predmet ima še vedno eno samo mesto
    return DA;
  }

  poloti(r: RokaIgralca, mesto: string): Izid {
    const p = this.vRoki(r); if (!p) return NE(besedila.igra.rokaJePrazna);
    if ((p.v === 'sestavina' || p.v === 'okras' || p.v === 'porcija') && !jeProsto(mesto)) return this.uporabiVRoki(r, mesto);
    const i = this.lahkoNa(p, mesto); if (!i.ok) return i;
    this.premakni(p, mesto);
    this.poOdlaganju(p);
    return DA;
  }
  /** Koraki, ki jih zaključi že samo odlaganje na pravo mesto. */
  private poOdlaganju(p: Predmet): void {
    if (p.mesto.startsWith('vitrina.')) this.osveziVitrino();
    const k = korakKosa(p); if (!k) return;
    const vp = vPredmetu(p.mesto);
    if (k.op === 'nalij' && !k.sestavina && ((vp?.[0] === 'pekac') || p.mesto.startsWith('ponev.') || p.mesto.startsWith('vafelj.'))) this.zakljuciKorak(p);
  }

  /** Spusti v prazno: predmet pade na tla in se po dveh sekundah vrne. */
  spusti(r: RokaIgralca, tla: [number, number, number] = [0, 0, 0]): Izid {
    const p = this.vRoki(r); if (!p) return NE(besedila.igra.rokaJePrazna);
    this.premakni(p, 'tla'); p.tla = tla; p.naTleh = this.svet;
    this.odda({ t: 'padec', id: p.id });
    return DA;
  }
  /** Predmet iz neomejenega vira gre nazaj v posodo; testo in masa se nikoli ne izgubita. */
  private nazajVVir(p: Predmet): boolean {
    if (p.varno !== 'vir' || (p.v === 'paket' && this.vsebina(p).length)) return false; // poln paket ostane v igri
    if (p.v === 'kos' && RECEPTI[p.ref as IzdelekId].mesanica) {
      if (p.korak || p.napredek) return false;
      const s = this.skleda, i = p.ref as IzdelekId, m = RECEPTI[i].mesanica!;
      if (this.t.mesalnik.deluje || (s.zmes && (m.vrsta === 'testo' || s.zmes.izdelek !== i)) || (!s.zmes && s.vsebina!.length)) return false; // skleda je zasedena: išči drugo mesto
      s.zmes = { izdelek: i, porcij: m.vrsta === 'masa' ? (s.zmes?.porcij ?? 0) + 1 : m.porcij };
    } else if (p.v === 'kos' && (p.korak || p.napredek)) return false; // načeta pijača ostane
    if (p.v === 'sestavina') this.porabi(p.ref as SestavinaId, -1);
    this.odstrani(p, 'vir'); return true;
  }
  private vrniSTal(p: Predmet): void {
    if (this.nazajVVir(p)) return;
    // vrnitev ne sme skočiti v napravo, ki je medtem zaprta, ali na zasedeno mesto
    const m = this.prostoMesto(p, [p.varno]);
    if (!m) { p.naTleh = this.svet; return; } // ni prostora: poskusi znova, izdelek se ne izgubi
    this.premakni(p, m); this.odda({ t: 'vrnitev', id: p.id }); this.poOdlaganju(p);
  }
  /** Izguba sledenja ali izhod iz seje: predmet varno odloži, brez padca. */
  varnoOdlozi(r: RokaIgralca): void {
    const p = this.vRoki(r); if (!p) return;
    if (this.nazajVVir(p)) return;
    const m = this.prostoMesto(p, [p.varno]);
    if (m) { this.premakni(p, m); this.poOdlaganju(p); } else this.spusti(r);
  }

  /** Koš je namerno odlagališče in ničesar ne vrača. */
  vKos(r: RokaIgralca): Izid {
    const p = this.vRoki(r); if (!p) return NE(besedila.igra.rokaJePrazna);
    if (p.v === 'orodje') return NE(besedila.igra.orodjeSePotrebujes);
    if (p.v === 'dostava') return NE(besedila.dobava.skatloNajprejOdpakiraj);
    if (p.v === 'skleda') { if (!p.zmes && !p.vsebina?.length) return NE(besedila.igra.skledaJePrazna); p.vsebina = []; p.zmes = null; this.stej('zavrzeno', 1); this.odda({ t: 'odstranjen', id: -1, razlog: 'kos' }); return DA; }
    if (p.v === 'pekac') {
      const v = this.vsebina(p); if (!v.length) return NE(besedila.igra.pekacJePrazen);
      const slabi = v.filter((x) => x.stanje === 'zazgano');
      for (const x of slabi.length ? slabi : v) this.odstrani(x, 'kos');
      this.stej('zavrzeno', 1); return DA;
    }
    this.odstrani(p, 'kos'); this.stej('zavrzeno', 1);
    return DA;
  }

  /* ===================== viri ===================== */

  vzemiSestavino(r: RokaIgralca, s: SestavinaId): Izid {
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    if (this.zmanjkalo(s)) return NE(besedila.dobava.zmanjkalo(zacetnica(IMENA_SESTAVIN[s])));
    this.porabi(s, 1); this.ustvari({ v: 'sestavina', ref: s, mesto: roka(r), varno: 'vir' }); return DA;
  }

  /* ===================== dobava ===================== */

  /** Sestavine so omejene samo v zgodbi; vadnica in ostali načini imajo polne posode. */
  get omejeno(): boolean { return this.tek?.nacin === 'zgodba' && this.profil.nastavitve.dobava; }
  /** Porcije v posodi; Infinity, kadar se ne porabljajo. */
  zalogaSestavine(s: SestavinaId): number { return !this.omejeno || IZ_PIPE.has(s) ? Infinity : this.profil.zaloga[vZalogi(s)] ?? 0; }
  zmanjkalo(s: SestavinaId): boolean { return this.zalogaSestavine(s) <= 0; }
  private porabi(s: SestavinaId, n: number): void { if (!this.omejeno || IZ_PIPE.has(s)) return; const k = vZalogi(s); this.profil.zaloga[k] = Math.max(0, (this.profil.zaloga[k] ?? 0) - n); }
  /** Kaj je treba naročiti, da bo za današnja naročila vsega dovolj. */
  predlogNarocila(): Kosarica { return this.omejeno ? predlog(this.t.seznam, this.profil.zaloga, [this.aktivniRecept()]) : {}; }
  /** Škatle na pragu, v rokah ali na mizi. */
  dostavljene(): Predmet[] { return this.t.predmeti.filter((p) => p.v === 'dostava'); }
  /** Kombi stoji pred pekarno, dokler s praga ne odneseš zadnje škatle. */
  get kombiPredVrati(): boolean { return !!this.tek && this.tek.predmeti.some((p) => p.v === 'dostava' && p.mesto.startsWith('prag.')); }
  naroci(k: Kosarica): Izid {
    const t = this.t; if (!this.omejeno) return NE(besedila.dobava.niTreba);
    if (t.kombi || this.dostavljene().some((p) => p.mesto.startsWith('prag.'))) return NE(besedila.dobava.najprejRazlozi);
    const zavojev = Object.values(k).reduce((a, n) => a + n, 0); if (!zavojev) return NE(besedila.dobava.izberiSestavine);
    if (zavojev > V_SKATLI * SKATEL) return NE(besedila.dobava.kombiJePoln);
    // nujnih sestavin igralec nikoli ne ostane brez: če mu zmanjka kovancev, razliko plača Marica
    const cena = cenaKosarice(k), p = this.predlogNarocila(), nujno = Object.entries(k).every(([s, n]) => n <= (p[s as SestavinaId] ?? 0));
    if (this.profil.kovanci < cena && !nujno) return NE(besedila.dobava.premaloKovancev);
    this.profil.kovanci -= Math.min(cena, this.profil.kovanci);
    t.kombi = { cez: VOZNJA, skatle: razdeliVSkatle(k) }; if (t.jutro) t.jutro = 'dostava';
    this.odda({ t: 'kombi', faza: 'naroceno' }); this.odda({ t: 'shrani', razlog: 'dobava' }); return DA;
  }
  /** Prvi dotik odpre škatlo, vsak naslednji vzame iz nje en zavoj in napolni posodo. */
  odpakiraj(id: number): Izid {
    const p = this.poId.get(id); if (p?.v !== 'dostava') return NE(besedila.igra.tegaPredmetaNiVec);
    if (p.mesto !== 'razklad.0') return NE(besedila.dobava.odnesiNaMizo);
    if (!p.odprt) { p.odprt = true; this.odda({ t: 'odpakirano', id, s: null, prazna: false }); return DA; }
    const s = p.zavoji!.shift()!; this.profil.zaloga[s] = (this.profil.zaloga[s] ?? 0) + ZAVOJ;
    const prazna = !p.zavoji!.length; this.odda({ t: 'odpakirano', id, s, prazna });
    if (prazna) this.odstrani(p, 'porabljeno');
    return DA;
  }
  /** Konec jutra: ura steče in prvi gost se odpravi proti pekarni. */
  odpriPekarno(): void { const t = this.t; if (!t.jutro) return; delete t.jutro; this.odda({ t: 'odprto' }); this.odda({ t: 'shrani', razlog: 'odprtje' }); }
  private posodobiDobavo(dt: number): void {
    const t = this.t, k = t.kombi;
    if (k) { k.cez -= dt; if (k.cez <= 0 && !this.kombiPredVrati) { t.kombi = null; k.skatle.forEach((z, i) => this.ustvari({ v: 'dostava', ref: 'zaboj', mesto: `prag.${i}`, varno: `prag.${i}`, odprt: false, zavoji: z })); this.odda({ t: 'kombi', faza: 'prisel' }); } }
    else if (t.jutro === 'dostava' && !this.dostavljene().length) this.odpriPekarno();
  }
  vzemiOkras(r: RokaIgralca, v: 'jagoda' | 'borovnica' | 'svecka'): Izid {
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    this.ustvari({ v: 'okras', ref: v, mesto: roka(r), varno: 'vir' }); return DA;
  }
  vzemiPosodo(r: RokaIgralca, v: 'skodelica' | 'salcka' | 'kozarec'): Izid {
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    const i = IZDELEK_IDS.find((x) => RECEPTI[x].posoda === v)!;
    if (!this.odklenjeni().includes(i)) return NE(besedila.igra.seOdkleneDan(zacetnica(IZDELKI[i].imenovalnik[0]), IZDELKI[i].dan));
    if (this.t.predmeti.filter((p) => p.v === 'kos' && jePijaca(p.ref as IzdelekId)).length >= 12) return NE(besedila.igra.najprejPorabiPripravljenePijace);
    this.ustvari({ v: 'kos', ref: i, mesto: roka(r), varno: 'vir', korak: 0, napredek: 0, stanje: 'surovo', kakovost: 1 }); return DA;
  }
  vzemiEmbalazo(r: RokaIgralca, v: 'vrecka' | 'skatla'): Izid {
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    if (this.t.predmeti.filter((p) => p.v === 'paket').length >= 5) return NE(besedila.igra.odprtihPaketovJeDovolj);
    this.ustvari({ v: 'paket', ref: v, mesto: roka(r), varno: 'vir', odprt: true }); return DA;
  }

  /* ===================== skleda in mešalnik ===================== */

  get skleda(): Predmet { return this.t.predmeti.find((p) => p.v === 'skleda')!; }
  private uporabiVRoki(r: RokaIgralca, mesto: string): Izid {
    const p = this.vRoki(r)!, cilj = this.na(mesto);
    if (p.v === 'sestavina') {
      if (cilj?.v === 'skleda') return this.dodajVSkledo(r);
      if (cilj?.v === 'kos') return this.uporabiSestavino(r, cilj.id);
    }
    if (p.v === 'okras' && cilj?.ref === 'torta') return this.okrasi(cilj.id, { v: p.ref as Okras['v'], kot: 0, r: 0 }, r);
    return NE(besedila.igra.tuTegaNePotrebujes);
  }
  dodajVSkledo(r: RokaIgralca): Izid {
    const p = this.vRoki(r), s = this.skleda;
    if (p?.v !== 'sestavina') return NE(besedila.igra.vSkledoGredoSestavine);
    if (s.zmes) return NE(besedila.igra.vSklediJeZeTestoNajprej);
    if (this.t.mesalnik.deluje) return NE(besedila.igra.mesalnikDeluje);
    if (s.vsebina!.length >= 8) return NE(besedila.igra.skledaJePolna);
    const id = p.ref as SestavinaId;
    if (!this.mozniRecepti([...s.vsebina!, id]).length) return NE(this.namigMesanice(id));
    s.vsebina!.push(id); this.odstrani(p, 'porabljeno'); this.odda({ t: 'sestavina', s: id });
    return DA;
  }
  /** Odklenjeni recepti, ki vsebujejo vsaj toliko vsake sestavine. */
  mozniRecepti(v: SestavinaId[]): IzdelekId[] {
    const st: Partial<Record<SestavinaId, number>> = {}; for (const x of v) st[x] = (st[x] ?? 0) + 1;
    return this.odklenjeni().filter((i) => { const m = RECEPTI[i].mesanica; return !!m && Object.entries(st).every(([k, n]) => (m.sestavine[k as SestavinaId] ?? 0) >= n!); });
  }
  private namigMesanice(_dodano: SestavinaId): string {
    const m = this.mozniRecepti(this.skleda.vsebina!);
    return m.length ? besedila.igra.teSestavineTuNePotrebujesPoglej : besedila.igra.teSestavineNeGredoSkupajPoglej;
  }
  /** Popravek zadnjega koraka pri skledi. */
  odvzemiZadnjo(): Izid {
    const s = this.skleda; if (s.zmes || this.t.mesalnik.deluje) return NE(besedila.igra.testoJeZeZmesano);
    if (!s.vsebina!.length) return NE(besedila.igra.skledaJePrazna);
    this.porabi(s.vsebina!.pop()!, -1); this.odda({ t: 'delo', id: s.id, op: 'odstrani', koncan: true }); return DA;
  }
  receptSklede(): IzdelekId | null {
    const st: Partial<Record<SestavinaId, number>> = {}; for (const x of this.skleda.vsebina ?? []) st[x] = (st[x] ?? 0) + 1;
    const i = PO_MESANICI.get(kljucMesanice(st)); return i && this.odklenjeni().includes(i) ? i : null;
  }
  /** Kaj še manjka do pripetega oziroma najbližjega recepta. */
  manjkaVSkledi(): { recept: IzdelekId; manjka: { s: SestavinaId; n: number }[] } | null {
    const v = this.skleda.vsebina ?? [], m = this.mozniRecepti(v); if (!m.length) return null;
    const zeli = this.aktivniRecept(), r = zeli && m.includes(zeli) ? zeli : m[0]!;
    const manjka = Object.entries(RECEPTI[r].mesanica!.sestavine).map(([s, n]) => ({ s: s as SestavinaId, n: n! - v.filter((x) => x === s).length })).filter((x) => x.n > 0);
    return { recept: r, manjka };
  }
  zazeniMesalnik(): Izid {
    const t = this.t, s = this.skleda;
    if (t.mesalnik.deluje) return NE(besedila.igra.mesalnikZeDeluje);
    if (s.mesto !== 'skleda.mesalnik') return NE(besedila.igra.skledoPostaviPodMesalnik);
    if (s.zmes) return NE(besedila.igra.testoJeZeZmesano);
    if (!s.vsebina!.length) return NE(besedila.igra.skledaJePraznaDodajSestavine);
    const i = this.receptSklede();
    if (!i) return NE(besedila.igra.vSklediSeNekajManjkaPoglej);
    const sek = RECEPTI[i].mesanica!.sekund * [1, 0.6, 0.35][this.profil.nadgradnje.mesalnik]!;
    t.mesalnik = { deluje: true, preostalo: sek, skupaj: sek };
    this.odda({ t: 'mesanje', start: true, izdelek: i }); this.odpriPekarno(); /* kdor že peče, je pripravljen na goste */ return DA;
  }
  /** Vzame testo (v enem kosu) ali eno porcijo mase iz sklede. */
  vzemiIzSklede(r: RokaIgralca): Izid {
    const s = this.skleda;
    if (this.vRoki(r)) return NE(besedila.igra.rokaJePolna);
    if (this.t.mesalnik.deluje) return NE(besedila.igra.pocakajDaSeMesalnikUstavi);
    if (!s.zmes) return NE(besedila.igra.vSklediSeNiTesta);
    const i = s.zmes.izdelek, m = RECEPTI[i].mesanica!;
    this.ustvari({ v: 'kos', ref: i, mesto: roka(r), varno: 'vir', korak: 0, napredek: 0, toplota: 0, prepeka: 0, stanje: 'surovo', kakovost: 1, ...(i === 'torta' ? { okrasi: [] } : {}) });
    if (m.vrsta === 'testo' || --s.zmes.porcij <= 0) { s.zmes = null; s.vsebina = []; }
    return DA;
  }

  /* ===================== delo na kosu ===================== */

  /** Postaja, na kateri kos trenutno leži (pri pekaču velja postaja pekača). */
  postajaKosa(p: Predmet): string {
    const vp = vPredmetu(p.mesto), m = vp ? this.poId.get(vp[1])!.mesto : p.mesto;
    if (m.startsWith('deska.') || m === 'pekac.testo' || m.startsWith('skleda.')) return 'testo';
    if (m.startsWith('pekac.pecica')) return 'pecica';
    if (m === 'pekac.stedilnik' || m.startsWith('cvrtnik.') || m.startsWith('ponev.') || m.startsWith('vafelj.')) return 'stedilnik';
    if (m.startsWith('stojalo.')) return 'okras';
    if (m.startsWith('pijace.')) return 'pijace';
    return jeRoka(m) ? 'roka' : 'prodaja';
  }

  /** Enota dela s kretnjo. Vrne razlog, če korak ni na vrsti. */
  delaj(id: number, op: Opravilo, z: { orodje?: OrodjeId; sestavina?: SestavinaId } = {}, kolikoDela = 1): Izid {
    let p = this.poId.get(id); if (!p || p.v !== 'kos') return NE(besedila.igra.tuNiTesta);
    if (!(kolikoDela > 0)) return NE(besedila.igra.niDela);
    if (p.stanje === 'zazgano') return NE(besedila.igra.zazganoGreVKos);
    // sendvič: pečena žemlja na deski + nož
    if (p.ref === 'zemlja' && jeKoncan(p) && op === 'zarezi' && z.orodje === 'noz' && p.mesto.startsWith('deska.')) {
      if (!this.odklenjeni().includes('sendvic')) return NE(besedila.igra.zemljaJeZeKoncana);
      p.ref = 'sendvic'; delete p.stet; p.korak = 0; p.napredek = 0; p.stanje = 'surovo';
    }
    const k = korakKosa(p); if (!k) return NE(besedila.igra.taIzdelekJeZeKoncan);
    if (k.op === 'peci') return NE(k.opis);
    if (k.op !== op || k.orodje !== z.orodje || k.sestavina !== z.sestavina) return NE(k.opis);
    if (this.postajaKosa(p) !== k.postaja) return NE(this.kamKos(k));
    if (op === 'nalij' && !k.sestavina && k.postaja !== 'pijace') return NE(k.opis);
    if (op === 'okrasi') return NE(besedila.igra.okrasPoloziNaTorto);
    if (k.kosov && p.mesto !== 'deska.velika') return NE(besedila.igra.kosPoloziNaSredinoDeske);
    p.napredek = Math.min(k.enot, (p.napredek ?? 0) + kolikoDela);
    const koncan = p.napredek >= k.enot - 1e-6;
    this.odda({ t: 'delo', id: p.id, op, koncan });
    if (koncan) this.zakljuciKorak(p);
    return DA;
  }
  private kamKos(k: Korak): string {
    return { testo: besedila.igra.kosPoloziNaDesko, okras: besedila.igra.tortoPostaviNaVrtljivoStojalo, pijace: besedila.igra.posodoPostaviNaPostajoZaPijace, stedilnik: besedila.igra.toOpravisPriStedilniku }[k.postaja as string] ?? k.opis;
  }

  /** Sestavina iz roke na kos: šteje kot ena enota koraka. Marmelada in omaka se namažeta s kretnjo. */
  uporabiSestavino(r: RokaIgralca, id: number, enot = 1): Izid {
    const s = this.vRoki(r), p = this.poId.get(id);
    if (s?.v !== 'sestavina' || !p) return NE(besedila.igra.rokaJePrazna);
    const si = s.ref as SestavinaId;
    if (si === 'limona' && p.ref === 'caj') {
      if (!jeKoncan(p)) return NE(besedila.igra.limonoDodajNaKoncu);
      if (p.limona) return NE(besedila.igra.limonaJeZeVCaju);
      p.limona = true; this.odstrani(s, 'porabljeno'); this.odda({ t: 'delo', id, op: 'dodaj', koncan: true }); return DA;
    }
    const k = korakKosa(p); if (!k) return NE(besedila.igra.taIzdelekJeZeKoncan);
    const prej = `${p.korak}`;
    const i = this.delaj(id, k.op, { sestavina: si }, enot); if (!i.ok) return i;
    // nadev na žlici ostane do konca koraka; posamezni kosi se porabijo sproti
    if ((k.op !== 'namazi' && k.op !== 'nalij') || `${this.poId.get(id)?.korak}` !== prej) this.odstrani(s, 'porabljeno');
    return DA;
  }

  private zakljuciKorak(p: Predmet): void {
    const i = p.ref as IzdelekId, r: Recept = RECEPTI[i], k = r.koraki[p.korak!]!;
    p.korak!++; p.napredek = 0; p.toplota = 0; p.prepeka = 0;
    if (k.kosov) { this.razdeli(p, k.kosov); return; }
    if (p.korak! >= r.koraki.length) this.oznaciKoncan(p);
  }
  private oznaciKoncan(p: Predmet): void {
    const i = p.ref as IzdelekId;
    p.stanje = 'peceno'; if (jePijaca(i)) p.gotovOb = this.t.cas;
    if (!this.profil.videno.recepti.includes(i)) { this.profil.videno.recepti.push(i); this.nastaviStevec('receptov', this.profil.videno.recepti.length); }
    if (p.stet) return; // popravljena torta šteje enkrat
    p.stet = true;
    const s = this.t.stat; s.speceno[i] = (s.speceno[i] ?? 0) + 1;
    if (!jePijaca(i)) this.stej('speceno', 1);
    this.odda({ t: 'izdelano', id: p.id, izdelek: i }); this.osveziCilje();
  }
  private razdeli(p: Predmet, n: number): void {
    const iz = p.id, osnova = { ...p }; this.odstrani(p, 'pretvorjeno');
    const novi: number[] = [];
    const konec = osnova.korak! >= RECEPTI[p.ref as IzdelekId].koraki.length;
    // kosi se razporedijo simetrično, da ostanejo na dosegu roke
    const red = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : n === 4 ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5];
    for (let j = 0; j < n; j++) {
      const x = this.ustvari({ v: 'kos', ref: p.ref, mesto: `deska.${red[j]}`, varno: `deska.${red[j]}`, korak: osnova.korak!, napredek: 0, toplota: 0, prepeka: 0, stanje: osnova.stanje!, kakovost: osnova.kakovost! });
      novi.push(x.id); if (konec) this.oznaciKoncan(x);
    }
    this.odda({ t: 'razdeljeno', iz, novi });
  }

  /** Točenje soka do oznake: med držanjem sprožilca doliva, ob spustu oceni. */
  natoci(id: number, koliko: number): Izid {
    const p = this.poId.get(id), k = p && korakKosa(p);
    if (!p || k?.op !== 'nalij' || k.sestavina || k.postaja !== 'pijace') return NE(besedila.igra.najprejStisniPomaranco);
    if (!p.mesto.startsWith('pijace.')) return NE(besedila.igra.kozarecPostaviNaPostajoZaPijace);
    if (!(koliko > 0)) return NE(besedila.igra.niDela);
    p.napredek = Math.min(1.3, (p.napredek ?? 0) + koliko);
    this.odda({ t: 'delo', id, op: 'nalij', koncan: false });
    return DA;
  }
  /** B ob pijačah: odstrani limono iz čaja ali odlije prelit oziroma načet sok. Zadnja postavljena posoda ima prednost. */
  razveljaviPijaco(): Izid {
    const naPultu = this.t.predmeti.filter((p) => p.v === 'kos' && p.mesto.startsWith('pijace.')).reverse(), caj = naPultu.find((p) => p.limona);
    if (caj) { delete caj.limona; this.odda({ t: 'delo', id: caj.id, op: 'dodaj', koncan: false }); return DA; }
    const koraki = RECEPTI.sok.koraki, tocenje = koraki.findIndex((k) => k.op === 'nalij' && !k.sestavina);
    const sok = naPultu.find((p) => p.ref === 'sok' && (jeKoncan(p) ? (p.kakovost ?? 1) < 1 && tocenje === koraki.length - 1 : p.korak === tocenje && (p.napredek ?? 0) > 0));
    if (!sok) return NE(besedila.igra.priPijacahNiCesaPopraviti);
    sok.korak = tocenje; sok.napredek = 0; sok.kakovost = 1; sok.stanje = 'surovo'; delete sok.gotovOb;
    this.odda({ t: 'delo', id: sok.id, op: 'nalij', koncan: false }); return DA;
  }
  koncajNatakanje(id: number): Izid {
    const p = this.poId.get(id), k = p && korakKosa(p); if (!p || k?.op !== 'nalij' || k.sestavina || k.postaja !== 'pijace') return NE(besedila.igra.niCesaZakljuciti);
    if ((p.napredek ?? 0) < 0.88) return NE(besedila.igra.dolijDoOznake);
    p.kakovost = Math.max(0.4, 1 - Math.max(0, p.napredek! - 1.05) * 2.4);
    this.odda({ t: 'delo', id, op: 'nalij', koncan: true }); this.zakljuciKorak(p); return DA;
  }

  /* ---- okraševanje ---- */

  okrasi(id: number, o: Okras, r?: RokaIgralca): Izid {
    const p = this.poId.get(id); if (!p || p.ref !== 'torta') return NE(besedila.igra.okrasGreNaTorto);
    const zadnji = RECEPTI.torta.koraki.length - 1;
    if ((p.korak ?? 0) < zadnji) return NE(RECEPTI.torta.koraki[p.korak!]!.opis);
    if (p.mesto !== 'stojalo.0') return NE(besedila.igra.tortoPostaviNaVrtljivoStojalo);
    if (!Number.isFinite(o.kot) || !Number.isFinite(o.r)) return NE(besedila.igra.okrasPoloziNaTorto);
    p.okrasi ??= [];
    if (p.okrasi.length >= NAJVEC_OKRASOV) return NE(besedila.igra.tortaJePolnaOkraskov);
    if (r) { const v = this.vRoki(r); if (v?.v !== 'okras' || v.ref !== o.v) return NE(besedila.igra.okrasNajprejPrimi); this.odstrani(v, 'porabljeno'); }
    p.okrasi.push({ v: o.v, kot: Math.round(o.kot * 1000) / 1000, r: Math.round(Math.min(1, Math.max(0, o.r)) * 1000) / 1000, ...(o.b ? { b: o.b } : {}) });
    this.stej('okrasov', 1); this.odda({ t: 'delo', id, op: 'okrasi', koncan: false });
    this.osveziOkras(p); return DA;
  }
  razveljaviOkras(id: number): Izid {
    const p = this.poId.get(id); if (!p?.okrasi?.length) return NE(besedila.igra.naTortiNiOkraskov);
    if (p.mesto !== 'stojalo.0') return NE(besedila.igra.tortoPostaviNaVrtljivoStojalo);
    p.okrasi.pop(); this.osveziOkras(p); this.odda({ t: 'delo', id, op: 'odstrani', koncan: true }); return DA;
  }
  private osveziOkras(p: Predmet): void {
    const zadnji = RECEPTI.torta.koraki.length - 1, enot = RECEPTI.torta.koraki[zadnji]!.enot, n = p.okrasi!.length;
    if (p.korak! >= zadnji) {
      if (n >= enot && p.korak === zadnji) { p.korak = zadnji + 1; p.napredek = 0; this.oznaciKoncan(p); }
      else if (n < enot) { p.korak = zadnji; p.napredek = n; }
    }
  }

  /* ===================== naprave ===================== */

  preklopiPecico(i: 1 | 2 | 3, odprta?: boolean): Izid {
    if (!(i >= 1 && i <= this.stPecic())) return NE(besedila.igra.tePeciceSeNimasKupiJo);
    const x = this.t.pecice[i - 1]!; x.odprta = odprta ?? !x.odprta;
    // kos, ki še ni pripravljen za peko, se v pečici ne bi spekel; povej, kaj mu manjka
    if (!x.odprta) { const p = this.vNapravi(`pecica${i}`).find((q) => korakKosa(q) && korakKosa(q)!.op !== 'peci'); if (p) this.odda({ t: 'namig', besedilo: p.stanje === 'peceno' ? besedila.igra.toJeZePeceno : besedila.igra.seNiZaVPecico(korakKosa(p)!.opis) }); }
    this.odda({ t: 'naprava', naprava: `pecica${i}`, odprta: x.odprta }); return DA;
  }
  preklopiCvrtnik(zaprt?: boolean): Izid { const t = this.t; t.cvrtnikZaprt = zaprt ?? !t.cvrtnikZaprt; this.odda({ t: 'naprava', naprava: 'cvrtnik', odprta: !t.cvrtnikZaprt }); return DA; }
  preklopiVafelj(zaprt?: boolean): Izid { const t = this.t; t.vafeljZaprt = zaprt ?? !t.vafeljZaprt; this.odda({ t: 'naprava', naprava: 'vafelj', odprta: !t.vafeljZaprt }); return DA; }

  /** Kosi, ki jih naprava trenutno greje. */
  vNapravi(n: string, ven: Predmet[] = []): Predmet[] {
    const pecica = MESTO_PECICE[n]; if (!pecica) return this.naMestih(MESTA_NAPRAV[n] ?? BREZ_MEST, ven);
    const k = this.na(pecica); if (k) return this.vsebina(k, ven); skrajsaj(ven, 0); return ven;
  }
  private naMestih(m: readonly string[], ven: Predmet[]): Predmet[] { let n = 0; for (const k of m) { const x = this.na(k); if (x) ven[n++] = x; } skrajsaj(ven, n); return ven; }
  /** Isti seznam za isto napravo: velja do naslednjega klica. */
  private napolnjena(n: string): Predmet[] { let v = this.napolnjene.get(n); if (!v) { v = []; this.napolnjene.set(n, v); } return this.vNapravi(n, v); }
  /** Povzetek za zaslonček naprave. Zapis pripada napravi in se ob naslednjem klicu osveži. */
  stanjeNaprave(n: string): Readonly<StanjeNaprave> {
    let s = this.stanja.get(n); if (!s) { s = { stanje: 'prazno', delez: 0, sekund: 0 }; this.stanja.set(n, s); }
    const v = this.napolnjena(n), vrsta = vrstaNaprave(n); s.stanje = v.length ? 'surovo' : 'prazno'; s.delez = 0; s.sekund = 0;
    let peka = false, peceno = false, d = 1, sek = 0;
    for (const p of v) {
      if (p.stanje === 'zazgano') { s.stanje = 'zazgano'; s.delez = 1; return s; }
      const k = korakKosa(p);
      if (k?.naprava === vrsta) { peka = true; const q = (p.toplota ?? 0) / k.sekund!; if (q <= d) { d = q; sek = k.sekund! - (p.toplota ?? 0); } }
      if (p.stanje === 'peceno' || (p.korak ?? 0) > 1) peceno = true;
    }
    if (peka) { s.stanje = this.greje(n) ? 'pece' : 'surovo'; s.delez = d; s.sekund = Math.ceil(sek); }
    else if (peceno) { s.stanje = 'peceno'; s.delez = 1; }
    return s;
  }
  greje(n: string): boolean {
    const t = this.t;
    if (n in MESTO_PECICE) return !t.pecice[n.charCodeAt(6) - 49]!.odprta;
    if (n === 'cvrtnik') return t.cvrtnikZaprt; if (n === 'vafelj') return t.vafeljZaprt;
    return true;
  }

  private grej(dt: number): void {
    const okno = this.pravila.oknoPeke;
    for (const n of NAPRAVE) {
      if (!this.greje(n)) continue;
      const vrsta = vrstaNaprave(n);
      for (const p of this.napolnjena(n)) {
        if (p.stanje === 'zazgano') continue;
        const k = korakKosa(p);
        let cas = dt;
        if (k?.op === 'peci' && k.naprava === vrsta) {
          const manjka = k.sekund! - (p.toplota ?? 0);
          p.toplota = (p.toplota ?? 0) + dt;
          if (p.toplota < k.sekund!) continue;
          cas = dt - manjka;
          if (vrsta !== 'skodelica') p.stanje = 'peceno';
          this.zakljuciKorak(p); p.prepeka = 0; p.toplota = -1; // -1: pečen v tej napravi
          this.odda({ t: 'peceno', id: p.id, naprava: n });
        }
        if (this.mirno || p.toplota !== -1) continue;
        // ostane v vroči napravi: najprej ob pravočasnem opozorilu izgublja lesk, nato se zažge
        const prej = p.prepeka ?? 0; p.prepeka = prej + cas;
        if (prej < okno * 0.5 && p.prepeka >= okno * 0.5) this.odda({ t: 'opozorilo', id: p.id, naprava: n });
        const cez = Math.max(0, p.prepeka / okno - 0.35);
        if (vrsta === 'skodelica') { p.kakovost = Math.max(0.3, 1 - cez * 0.9); continue; }
        p.kakovost = Math.min(p.kakovost ?? 1, 1 - cez * 0.45);
        if (p.prepeka >= okno) {
          p.stanje = 'zazgano'; p.kakovost = 0; this.t.stat.zazganih++; if ((this.profil.stevci.brezZazgane ?? 0) < 20) this.nastaviStevec('brezZazgane', 0);
          this.odda({ t: 'zazgano', id: p.id, naprava: n }); this.osveziCilje();
        }
      }
    }
  }
  /** Za prikaz barve: 0 surovo, 1 pečeno, 2 zažgano. */
  pecenost(p: Predmet): number {
    if (p.stanje === 'zazgano') return 2;
    const k = korakKosa(p);
    if (p.stanje === 'peceno') return 1 + Math.min(0.95, Math.max(0, (p.prepeka ?? 0) / this.pravila.oknoPeke - 0.25));
    return k?.op === 'peci' ? Math.min(1, Math.max(0, (p.toplota ?? 0) / k.sekund!)) : 0;
  }

  /* ===================== paketi, prodaja ===================== */

  preklopiPaket(id: number): Izid {
    const p = this.poId.get(id); if (p?.v !== 'paket') return NE(besedila.igra.toNiPaket);
    if (p.odprt && !this.vsebina(p).length) return NE(besedila.igra.paketJePrazen);
    p.odprt = !p.odprt; this.odda({ t: 'paket', id, odprt: p.odprt }); return DA;
  }
  /** Izdelke s prodajnega pladnja zloži v odprt paket in ga zapre. Ostanek pusti na pladnju. */
  zapakiraj(id: number, najvec = 6): Izid {
    const p = this.poId.get(id); if (p?.v !== 'paket') return NE(besedila.igra.najprejVzemiVreckoAliSkatlo);
    if (!p.odprt) return NE(besedila.igra.paketNajprejOdpri);
    let n = 0;
    for (let i = 0; i < 8 && n < najvec; i++) {
      const x = this.na(`prodaja.${i}`); if (!x || jePijaca(x.ref as IzdelekId)) continue;
      for (let j = 0; j < 6; j++) { const m = `paket:${p.id}/${j}`; if (this.lahkoNa(x, m).ok && !this.zasedeno.has(m)) { this.premakni(x, m); n++; break; } }
    }
    if (!this.vsebina(p).length) return NE(besedila.igra.naPladnjuNiNicesarZaPakiranje);
    p.odprt = false; this.odda({ t: 'paket', id, odprt: false }); return DA;
  }
  /** Vse končane izdelke s pekača zloži v vitrino. */
  zloziVVitrino(pekacId: number): { zlozenih: number; ostalo: number } {
    const k = this.poId.get(pekacId); let z = 0, o = 0;
    if (k?.v === 'pekac' && !this.zaprtaNaprava(k.mesto)) for (const x of this.vsebina(k)) {
      if (!jeKoncan(x)) continue;
      const m = this.prostaPolica(); if (m && this.lahkoNa(x, m).ok) { this.premakni(x, m); z++; } else o++;
    }
    if (z) this.osveziVitrino();
    return { zlozenih: z, ostalo: o };
  }
  prostaPolica(): string | null { for (let i = 0; i < this.mestVitrine(); i++) if (!this.zasedeno.has(`vitrina.${i}`)) return `vitrina.${i}`; return null; }

  ponudba(): Ponudba {
    const odprto: Predmet[] = [], paketi: Ponudba['paketi'] = [];
    for (const m of PRODAJA) { const x = this.na(m); if (x) odprto.push(x); }
    for (const m of PAKETI) { const p = this.na(m); if (p) paketi.push({ paket: p, vsebina: this.vsebina(p) }); }
    return { odprto, paketi };
  }
  gostPriPultu(): Gost | null { for (const g of this.t.gostje) if (g.mesto === 0 && g.stanje === 'caka' && g.narocilo && !g.narocilo.placano) return g; return null; }
  razlike(): Napaka[] | null { const g = this.gostPriPultu(); return g ? primerjaj(g.narocilo!, this.ponudba()) : null; }

  /** En zaključen dogodek prodaje. Ponoven klic za isto naročilo ne naredi ničesar. */
  placaj(): Izid {
    const t = this.tek; if (!t || t.koncan) return NE(besedila.igra.danJeZeZakljucen);
    const g = this.gostPriPultu();
    if (!g) return NE(besedila.igra.priPultuNiGosta);
    const n = g.narocilo!; if (n.placano || t.placana.includes(n.id)) return NE(besedila.igra.toNarociloJeZePlacano);
    const pon = this.ponudba(), napake = primerjaj(n, pon);
    if (napake.length) {
      if (napake[0]!.v !== 'prazno') { n.napak++; t.stat.napak++; t.stat.zapored = 0; }
      const b = stavekNapake(napake[0]!, n, STRANKE[g.kdo].spol);
      this.odda({ t: 'zavrnjeno', gost: g.id, besedilo: b }); this.odda({ t: 'govor', gost: g.id, besedilo: b, razpolozenje: 'zaskrbljen', napaka: true });
      return NE(b);
    }
    n.placano = true; t.placana.push(n.id);
    const vsi = [...pon.odprto, ...pon.paketi.flatMap((x) => x.vsebina)];
    const kakovost = vsi.reduce((a, x) => a + (x.kakovost ?? 1), 0) / vsi.length;
    const izdelki = vsi.map((x) => x.ref as IzdelekId), s = t.stat, m = poglavjeDneva(t.dan).mehanika, zgodba = this.dan;
    let osnova = 0, napitnina = 0;
    for (const x of vsi) {
      const c = IZDELKI[x.ref as IzdelekId].cena; osnova += c;
      let np = c * 0.35 * Math.max(0, (x.kakovost ?? 1) - 0.6) / 0.4 * (0.4 + 0.6 * (g.potrpljenje / g.najvec));
      if (m === 'izdelekDneva' && zgodba?.izdelekDneva === x.ref) np = np * 2 + c * 0.15;
      napitnina += np;
      if (x.ref === 'torta') { const kr = new Set(x.okrasi?.map((o) => o.v)).size; napitnina += Math.min(6, kr * 1.5); }
      s.prodano[x.ref as IzdelekId] = (s.prodano[x.ref as IzdelekId] ?? 0) + 1;
      if ((x.kakovost ?? 1) >= ODLICNO) { s.odlicnih++; this.stej('popolnih', 1); }
      if (jePijaca(x.ref as IzdelekId)) this.stej('pijac', 1);
    }
    napitnina = Math.round(napitnina);
    if (m === 'dobroIme' && t.nacin === 'zgodba') { osnova = Math.round(osnova * (1 + 0.1 * t.dobroIme)); t.dobroIme = Math.min(5, t.dobroIme + 1); }
    const zasluzek = osnova + napitnina, polni = pon.paketi.filter((x) => x.vsebina.length).length;
    if (t.nacin !== 'prosto') { this.profil.kovanci += zasluzek; this.stej('zasluzeno', zasluzek); }
    s.zasluzek += zasluzek; s.napitnine += napitnina; s.postrezenih++; s.paketov += polni; s.gostje.push({ kdo: g.kdo, izdelki: [...new Set(izdelki)] });
    if (n.napak === 0) { s.zapored++; s.najZapored = Math.max(s.najZapored, s.zapored); s.mesanih.push(n.vrstice.length); }
    if (izdelki.some((i) => i === 'kakav' || i === 'caj') && izdelki.some((i) => !jePijaca(i))) s.parov++;
    this.stej('postrezenih', 1); this.stej('prodanih', vsi.length); if (polni) this.stej('paketov', polni);
    if (n.napak === 0) this.stej('zaporedoma', 1); else if ((this.profil.stevci.zaporedoma ?? 0) < 10) this.nastaviStevec('zaporedoma', 0);
    if (!this.profil.videno.gostje.includes(g.kdo)) { this.profil.videno.gostje.push(g.kdo); this.nastaviStevec('razlicnihGostov', this.profil.videno.gostje.length); }
    g.nosi = { izdelek: izdelki[0]!, embalaza: polni ? (pon.paketi.find((x) => x.vsebina.length)!.paket.ref as 'vrecka' | 'skatla') : 'brez' };
    for (const x of pon.odprto) this.odstrani(x, 'prodano');
    for (const x of pon.paketi) if (x.vsebina.length) this.odstrani(x.paket, 'prodano');
    this.odda({ t: 'prodano', gost: g.id, narocilo: n.id, zasluzek, napitnina });
    this.poPlacilu(g, izdelki, kakovost, vsi);
    this.osveziCilje(); this.zadnjaPonudba = { podpis: '', ob: 0, povedano: '' };
    this.odda({ t: 'shrani', razlog: 'prodaja' });
    return DA;
  }

  private poPlacilu(g: Gost, izdelki: IzdelekId[], kakovost: number, vsi: Predmet[]): void {
    const st = STRANKE[g.kdo], t = this.t;
    const prej = this.profil.spomin[g.kdo];
    this.profil.spomin[g.kdo] = { obiskov: (prej?.obiskov ?? 0) + 1, zadnji: izdelki[0]!, zadovoljen: kakovost >= 0.7 };
    g.zadovoljen = true;
    const nagrada = (n: number): void => { if (t.nacin !== 'prosto') this.profil.kovanci += n; t.stat.zasluzek += n; };
    const posebno = (id: NonNullable<Gost['dogodek']>, uspeh: boolean, besedilo: string): void => {
      if (uspeh && !t.stat.dogodki.includes(id)) t.stat.dogodki.push(id);
      this.odda({ t: 'posebno', id, uspeh, besedilo }); this.odda({ t: 'govor', gost: g.id, besedilo, razpolozenje: uspeh ? 'vesel' : 'zaskrbljen' });
    };
    switch (g.dogodek) {
      case 'kritik': g.stanje = 'poskusa'; g.faza = 4.5; g.zadovoljen = kakovost >= 0.7; this.odda({ t: 'govor', gost: g.id, besedilo: besedila.igra.hmNajPoskusim, razpolozenje: 'vesel' }); g.ocena = kakovost; return;
      case 'rojstniDan': { g.stanje = 'poskusa'; g.faza = 4; nagrada(25); this.stej('rojstniDan', 1); const sv = vsi.reduce((a, x) => a + prestej(x.okrasi, 'svecka'), 0); posebno('rojstniDan', true, besedila.igra.bomUpihnilaNaenkratFuuu(sv === 4 ? besedila.igra.vseStiriSvecke : zacetnica(`${stevnikT(sv, 'ž')} ${oblika(sv, SVECKE_T)}`))); return; }
      case 'sola': nagrada(20); this.stej('sola', 1); posebno('sola', true, besedila.igra.ucenciKakoSeReceHvalaaa); break;
      case 'brin':
        if (g.krog < g.krogov) {
          g.krog++; const nv = (g.krog === 2 ? [{ izdelek: 'zemlja', n: 3 }] : [{ izdelek: 'burek', n: 1 }, { izdelek: 'krof', n: 2 }]) as Narocilo['vrstice'];
          g.stanje = 'poskusa'; g.faza = 2.5; g.narocilo = { id: t.naslednjeNarocilo++, vrstice: nv, embalaza: 'brez', paketov: 0, placano: false, napak: 0 }; g.potrpljenje = g.najvec;
          this.odda({ t: 'govor', gost: g.id, besedilo: g.krog === 2 ? besedila.igra.mmmSeMaloBi : besedila.igra.skorajSemSitSkoraj, razpolozenje: 'vesel' }); return;
        }
        nagrada(20); this.stej('brin', 1); posebno('brin', true, besedila.igra.zdajSemPaSitPrvicLetos); break;
      case 'spomin': {
        const spomni = !!prej; nagrada(spomni ? 12 : 5); if (spomni) this.stej('maricaSpomin', 1);
        posebno('spomin', true, spomni ? besedila.igra.kotZadnjicKoSemDobilaImas(IZDELKI[prej.zadnji].tozilnik[0]) : besedila.igra.takeKrofeJePeklaMojaMama); break;
      }
      case 'slovesnost': nagrada(30); if (prej) this.stej('maricaSpomin', 1); posebno('slovesnost', true, besedila.igra.dvaKrofaKotNekocPonosnaSem); break;
      default: this.odda({ t: 'govor', gost: g.id, besedilo: razlicica(st.hvala, (prej?.obiskov ?? 0) + STRANKA_IDS.indexOf(g.kdo)), razpolozenje: 'vesel' });
    }
    this.odpravi(g);
  }
  private odpravi(g: Gost): void {
    g.stanje = 'odhaja'; g.faza = ODHOD; const m = g.mesto; g.mesto = -1;
    for (const x of this.t.gostje) if (x.spremstvoOd === g.id && x.stanje !== 'odhaja') { x.stanje = 'odhaja'; x.faza = ODHOD + 0.5; x.mesto = -1; x.zadovoljen = g.zadovoljen; }
    if (m >= 0) this.strni();
    this.odda({ t: 'odhod', gost: g.id, zadovoljen: !!g.zadovoljen });
  }
  private strni(): void {
    this.t.gostje.filter((g) => g.mesto >= 0).sort((a, b) => a.mesto - b.mesto).forEach((g, i) => { if (g.mesto !== i) { g.mesto = i; if (g.stanje === 'caka') { g.stanje = 'prihaja'; g.faza = 0.9; } } });
  }

  /* ===================== gostje ===================== */

  private ustvariGosta(s: GostSpec): void {
    const t = this.t, pr = this.pravila, zadnje = t.gostje.filter((g) => g.mesto >= 0).length;
    const najvec = pr.potrpljenje * STRANKE[s.kdo].potrpljenje * (poglavjeDneva(t.dan).id === 1 && t.nacin === 'zgodba' ? 1.2 : 1) * (s.dogodek ? 1.4 : 1)
      * Math.min(1.7, 1 + 0.12 * Math.max(0, s.kaj.reduce((a, k) => a + k.n, 0) - 2)); // večje naročilo, več razumevanja
    const g: Gost = {
      id: t.naslednjiId++, kdo: s.kdo, stanje: 'prihaja', faza: HOJA + 0.3 * zadnje, mesto: zadnje, potrpljenje: najvec, najvec, krog: 1, krogov: s.krogov ?? 1,
      narocilo: { id: t.naslednjeNarocilo++, vrstice: prilagodi(s, pr.najvecVrst, pr.najvecKosov), embalaza: s.embalaza, paketov: s.paketov ?? (s.embalaza === 'brez' ? 0 : 1), ...(s.limona !== undefined ? { limona: s.limona } : {}), ...(s.torta ? { torta: s.torta } : {}), placano: false, napak: 0 },
      ...(s.dogodek ? { dogodek: s.dogodek } : {}),
    };
    t.gostje.push(g); this.odda({ t: 'prihod', gost: g.id });
    (s.spremstvo ?? []).forEach((k, i) => { const u: Gost = { id: t.naslednjiId++, kdo: k, stanje: 'prihaja', faza: HOJA + 0.4 * (i + 1), mesto: zadnje + 1 + i, potrpljenje: 1, najvec: 1, krog: 1, krogov: 1, narocilo: null, spremstvoOd: g.id }; t.gostje.push(u); this.odda({ t: 'prihod', gost: u.id }); });
  }
  private besedaObPultu(g: Gost): string {
    const st = STRANKE[g.kdo], sp = this.profil.spomin[g.kdo], n = g.narocilo!;
    const p = prosnja(n.vrstice, st.slog === 2 ? 1 : st.slog);
    if (g.krog > 1) return p;
    if ((g.dogodek === 'spomin' || g.dogodek === 'slovesnost') && sp) {
      const z = IZDELKI[sp.zadnji], f = z.spol === 'ž';
      return besedila.igra.zadnjic(f ? besedila.igra.jeBila : besedila.igra.jeBil, z.imenovalnik[0], sp.zadovoljen ? (f ? 'odlična' : 'odličen') : (f ? 'dobra' : 'dober'), p);
    }
    return `${sp ? razlicica(st.znova, sp.obiskov) : razlicica(sGlasom(g.kdo, st.prvic), this.t.dan)} ${p}`;
  }

  private posodobiGoste(dt: number): void {
    const t = this.t, pr = this.pravila;
    // prihodi: v prostoru je največ šest oseb, tudi z odhajajočimi in s spremstvom
    while (t.prihodi.length && t.prihodi[0]!.ob <= t.cas) {
      const s = t.seznam[t.prihodi[0]!.indeks]!, oseb = 1 + (s.spremstvo?.length ?? 0);
      const vPekarni = t.gostje.length, omejitev = this.mirno ? Math.max(3, oseb) : NAJVEC_OSEB;
      if (vPekarni + oseb > omejitev || t.gostje.some((g) => g.kdo === s.kdo || s.spremstvo?.includes(g.kdo))) break;
      const p = t.prihodi.shift()!;
      if (p.val && t.nacin === 'zgodba' && !t.gostje.length && p.val > t.val) { t.val = p.val; this.odda({ t: 'val', n: p.val }); }
      this.ustvariGosta(s);
    }
    // gostje med obhodom odhajajo, zato gremo po prepisu
    const obhod = this.obhod; let n = 0; for (const g of t.gostje) obhod[n++] = g; skrajsaj(obhod, n);
    for (const g of obhod) {
      if (g.stanje !== 'caka') {
        g.faza -= dt; if (g.faza > 0) continue;
        if (g.stanje === 'prihaja') { g.stanje = 'caka'; g.faza = 0; if (g.mesto === 0 && g.narocilo) this.odda({ t: 'priPultu', gost: g.id, besedilo: this.besedaObPultu(g) }); }
        else if (g.stanje === 'poskusa') {
          if (g.dogodek === 'kritik') this.oceni(g);
          else if (g.dogodek === 'brin' && g.narocilo && !g.narocilo.placano) { g.stanje = 'caka'; this.odda({ t: 'priPultu', gost: g.id, besedilo: this.besedaObPultu(g) }); }
          else this.odpravi(g);
        } else t.gostje.splice(t.gostje.indexOf(g), 1);
        continue;
      }
      if (g.mesto === 0 && g.narocilo && !g.narocilo.placano) {
        g.tisina = (g.tisina ?? 0) + dt; const z = g.zgodbic ?? 0;
        if (z < 2 && g.tisina > (z ? 28 : 11) && (this.mirno || g.potrpljenje > g.najvec * 0.4)) this.poveZgodbico(g);
      }
      if (this.mirno || !g.narocilo) continue;
      // topel napitek na pladnju pogreje in umiri zmrznjene goste (zimsko poglavje)
      const prej = g.potrpljenje / g.najvec;
      g.potrpljenje -= dt * (g.mesto === 0 ? 1 : pr.vVrsti);
      const zdaj = g.potrpljenje / g.najvec;
      if (prej > 0.35 && zdaj <= 0.35) this.odda({ t: 'govor', gost: g.id, besedilo: razlicica(sGlasom(g.kdo, STRANKE[g.kdo].nestrpno), g.id), razpolozenje: 'zaskrbljen' });
      if (g.potrpljenje <= 0) {
        g.zadovoljen = false; g.narocilo = null; t.stat.odslo++;
        if (g.mesto === 0) for (const { paket } of this.ponudba().paketi) if (!paket.odprt) { paket.odprt = true; this.odda({ t: 'paket', id: paket.id, odprt: true }); } // izdelki so spet prosti
        t.stat.zapored = 0; t.dobroIme = 0;
        this.odda({ t: 'govor', gost: g.id, besedilo: razlicica(sGlasom(g.kdo, STRANKE[g.kdo].odhod), g.id + t.dan), razpolozenje: 'zaskrbljen' }); this.odpravi(g); this.osveziCilje();
        if (t.nacin === 'neskoncni' && t.stat.odslo >= 3) this.koncajDan();
      }
    }
    this.namigGosta();
  }

  private poveZgodbico(g: Gost): void {
    const z = g.zgodbic ?? 0, ob = this.profil.spomin[g.kdo]?.obiskov ?? 0; g.zgodbic = z + 1;
    this.odda({ t: 'govor', gost: g.id, besedilo: ZGODBICE[g.kdo][(z + ob * 2) % ZGODBICE[g.kdo].length]!, razpolozenje: 'vesel' });
  }
  /** Igralec pokaže na gosta pri pultu in pritisne sprožilec: gost pove zgodbico. */
  ogovori(): Izid {
    const g = this.gostPriPultu(); if (!g || this.premor) return NE(besedila.igra.priPultuNiGosta);
    if ((g.tisina ?? 9) < 8) return DA; // naj najprej konča stavek
    this.poveZgodbico(g); return DA;
  }

  private oceni(g: Gost): void {
    const k = g.ocena ?? 0.8, ocena = Math.max(1, Math.min(5, Math.round(k * 5))), uspeh = ocena >= 4;
    const last = [[besedila.igra.skorja, besedila.igra.jeRavnoPravHrustljava, besedila.igra.jeMaloPrevecZapecena], [besedila.igra.sredica, besedila.igra.jeRahlaKotOblak, besedila.igra.jeNekolikoSuha], [besedila.igra.oblika, besedila.igra.jeNatancnaDoKonice, besedila.igra.biBilaLahkoLepsa]][Math.floor(this.nakljucno() * 3)]!;
    const b = `${besedila.igra.ocenaOd5(last[0], uspeh ? last[1] : last[2], ocena)} ${uspeh ? STRANKE.oskar.hvala[0]! : STRANKE.oskar.odhod[0]!}`;
    if (uspeh) { this.profil.kovanci += 25; this.t.stat.zasluzek += 25; this.stej('kritik', 1); if (!this.t.stat.dogodki.includes('kritik')) this.t.stat.dogodki.push('kritik'); }
    this.odda({ t: 'posebno', id: 'kritik', uspeh, besedilo: b }); this.odda({ t: 'govor', gost: g.id, besedilo: b, razpolozenje: uspeh ? 'vesel' : 'zaskrbljen' });
    this.osveziCilje(); this.odpravi(g);
  }

  /** Če je na pladnju del naročila in se nekaj časa nič ne spremeni, gost prijazno pove, kaj še manjka. */
  private namigGosta(): void {
    const g = this.gostPriPultu(); if (!g) return;
    const v = this.podpis;
    if (v.ob !== this.sprememb || v.narocilo !== g.narocilo!.id) {
      const pon = this.ponudba(); v.ob = this.sprememb; v.narocilo = g.narocilo!.id; v.prazno = !pon.odprto.length && !pon.paketi.some((x) => x.vsebina.length);
      v.niz = `${v.narocilo}|${pon.odprto.map((x) => x.id)}|${pon.paketi.map((x) => `${x.paket.odprt}${x.vsebina.map((y) => y.id)}`)}`;
    }
    const podpis = v.niz; if (v.prazno) { this.zadnjaPonudba.podpis = podpis; return; }
    if (podpis !== this.zadnjaPonudba.podpis) { this.zadnjaPonudba = { podpis, ob: this.t.cas, povedano: this.zadnjaPonudba.povedano }; return; }
    if (this.t.cas - this.zadnjaPonudba.ob < 2.2 || this.zadnjaPonudba.povedano === podpis) return;
    this.zadnjaPonudba.povedano = podpis;
    const n = primerjaj(g.narocilo!, this.ponudba())[0];
    if (n) this.odda({ t: 'govor', gost: g.id, besedilo: stavekNapake(n, g.narocilo!, STRANKE[g.kdo].spol), razpolozenje: 'vesel', napaka: true });
  }

  /* ===================== ura ===================== */

  posodobi(dt: number): void {
    const t = this.tek; if (!t || t.koncan || this.premor || !(dt > 0)) return;
    // velik preskok (npr. zamrznjen zavihek) razdelimo, da se nič ne preskoči
    let ostane = Math.min(dt, 5);
    while (ostane > 1e-9 && !t.koncan) { const k = Math.min(0.1, ostane); this.korakUre(k); ostane -= k; }
  }
  private korakUre(dt: number): void {
    const t = this.t; this.svet += dt; if (!t.jutro) t.cas += dt; this.posodobiDobavo(dt);
    if (t.predmeti.some(NA_TLEH)) for (const p of [...t.predmeti]) if (p.mesto === 'tla' && this.svet - (p.naTleh ?? 0) >= VRNITEV_S_TAL) this.vrniSTal(p);
    if (t.mesalnik.deluje) {
      t.mesalnik.preostalo -= dt;
      if (t.mesalnik.preostalo <= 0) {
        const i = this.receptSklede()!; t.mesalnik = { deluje: false, preostalo: 0, skupaj: 0 };
        this.skleda.zmes = { izdelek: i, porcij: RECEPTI[i].mesanica!.porcij }; this.skleda.vsebina = [];
        this.odda({ t: 'mesanje', start: false, izdelek: i });
      }
    }
    this.grej(dt); this.ohlajaj(); this.posodobiRobota(dt);
    if (t.nacin === 'prosto' || t.jutro) return;
    this.posodobiGoste(dt); if (t.koncan) return;
    const prazno = !t.prihodi.length && !t.gostje.length;
    if (t.nacin === 'neskoncni') { if (prazno) this.novVal(); return; }
    if (prazno && (t.cilji[0] || !this.glavniSeDosegljiv())) this.koncajDan();
    else if (t.nacin === 'zgodba' && t.cas >= t.trajanje) this.koncajDan();
  }
  /** Ko gostov ni več, lahko igralec sam še dokonča peko ali vitrino. */
  private glavniSeDosegljiv(): boolean { const c = this.dan?.glavni.cilj.t; return c === 'vitrina' || c === 'speci'; }
  private ohlajaj(): void {
    if (this.mirno || this.t.nacin !== 'zgodba' || poglavjeDneva(this.t.dan).mehanika !== 'topliNapitki') return;
    for (const p of this.t.predmeti) if ((p.ref === 'kakav' || p.ref === 'caj') && p.gotovOb !== undefined) {
      const cez = this.t.cas - p.gotovOb - HLAJENJE; if (cez > 0) p.kakovost = Math.max(0.3, Math.min(p.kakovost ?? 1, 1 - cez / 90));
    }
  }

  /* ===================== Drobtinček ===================== */

  robotOdnesi(pekacId?: number): Izid {
    if (!this.imaRobota()) return NE(besedila.igra.drobtinckaSeNimasPovabiGaV);
    const t = this.t; if (t.robot.stanje !== 'miruje') return NE(besedila.igra.drobtincekZeDela);
    const poln = (k: Predmet): boolean => k.v === 'pekac' && !jeRoka(k.mesto) && !k.mesto.startsWith('pekac.pecica') && k.mesto !== 'tla' && this.vsebina(k).some(jeKoncan);
    const k = pekacId !== undefined ? this.poId.get(pekacId) : t.predmeti.find(poln);
    if (!k || !poln(k)) return NE(besedila.igra.najprejPripraviPekacSKoncanimiIzdelki);
    t.robot = { stanje: 'pobira', cas: 1.2, pekac: k.id, izvor: k.mesto, sporocilo: besedila.igra.zeLetim };
    this.premakni(k, 'robot'); this.odda({ t: 'robot', stanje: 'pobira', besedilo: besedila.igra.zeLetim }); return DA;
  }
  private posodobiRobota(dt: number): void {
    const r = this.t.robot; if (r.stanje === 'miruje') return;
    r.cas -= dt;
    const v = (stanje: typeof r.stanje, cas: number, b: string): void => { r.stanje = stanje; r.cas = cas; if (b !== r.sporocilo) { r.sporocilo = b; this.odda({ t: 'robot', stanje, besedilo: b }); } };
    if (r.cas > 0) return;
    if (r.stanje === 'pobira') v('vozi', 3, besedila.igra.pladenjPotuje);
    else if (r.stanje === 'vozi' || r.stanje === 'caka') {
      const { ostalo } = this.zloziVVitrino(r.pekac!);
      if (ostalo) v('caka', 0.5, besedila.igra.vitrinaJePolnaPocakalBom); else v('vraca', 2.5, besedila.igra.vseJeNaPolici);
    } else {
      const k = this.poId.get(r.pekac!);
      if (k) { const m = this.prostoMesto(k, [r.izvor]); if (!m) { r.cas = 0.5; return; } this.premakni(k, m); }
      this.t.robot = { stanje: 'miruje', cas: 0, pekac: null, izvor: '', sporocilo: '' }; this.odda({ t: 'robot', stanje: 'miruje', besedilo: '' });
    }
  }

  /* ===================== cilji ===================== */

  private osveziVitrino(): void {
    const st: Partial<Record<IzdelekId, number>> = {};
    for (let i = 0; i < 24; i++) { const x = this.na(`vitrina.${i}`); if (x) st[x.ref as IzdelekId] = (st[x.ref as IzdelekId] ?? 0) + 1; }
    const n = this.t.stat.vitrinaNajvec; for (const [k, v] of Object.entries(st)) n[k as IzdelekId] = Math.max(n[k as IzdelekId] ?? 0, v!);
    this.osveziCilje();
  }
  napredekCilja(c: Cilj, konec = false): { je: number; cilj: number; ok: boolean } {
    const s = this.t.stat; let je = 0, cilj = 1;
    switch (c.t) {
      case 'prodaj': je = s.prodano[c.izdelek] ?? 0; cilj = c.n; break;
      case 'speci': je = s.speceno[c.izdelek] ?? 0; cilj = c.n; break;
      case 'postrezi': je = s.postrezenih; cilj = c.n; break;
      case 'gost': je = s.gostje.some((g) => g.kdo === c.kdo && (!c.izdelek || g.izdelki.includes(c.izdelek))) && s.postrezenih >= (c.vseh ?? 0) ? 1 : 0; break;
      case 'dogodek': je = s.dogodki.includes(c.id) ? 1 : 0; break;
      case 'vitrina': je = s.vitrinaNajvec[c.izdelek] ?? 0; cilj = c.n; break;
      case 'zasluzi': je = s.zasluzek; cilj = c.n; break;
      case 'kakovost': je = s.odlicnih; cilj = c.n; break;
      case 'paketi': je = s.paketov; cilj = c.n; break;
      case 'mesano': je = s.mesanih.filter((v) => v >= c.vrst).length; cilj = c.n; break;
      case 'par': je = s.parov; cilj = c.n; break;
      case 'zapored': je = s.najZapored; cilj = c.n; break;
      case 'nihceOdide': return { je: s.odslo ? 0 : 1, cilj: 1, ok: konec && s.odslo === 0 && s.postrezenih > 0 };
      case 'brezZazganih': return { je: s.zazganih ? 0 : 1, cilj: 1, ok: konec && s.zazganih === 0 && Object.keys(s.speceno).length > 0 };
    }
    return { je: Math.min(je, cilj), cilj, ok: je >= cilj };
  }
  private osveziCilje(konec = false): void {
    const d = this.dan; if (!d || this.t.koncan) return;
    // »nihče ne odide« velja le, če so res prišli vsi gostje
    const vsi = !this.t.prihodi.length && !this.t.gostje.some((g) => g.narocilo && !g.narocilo.placano);
    ([d.glavni, ...d.izziva] as const).forEach((c, i) => {
      if (this.t.cilji[i as 0]) return;
      if (this.napredekCilja(c.cilj, konec && vsi).ok) { this.t.cilji[i as 0] = true; this.odda({ t: 'cilj', i: i as 0 }); }
    });
  }

  /* ===================== trgovina, videz, dosežki ===================== */

  stanjeNadgradnje(id: NadgradnjaId): { stopnja: number; najvec: number; cena: number | null; ucinek: string; razlog: string | null } {
    const n = NADGRADNJE[id], s = this.profil.nadgradnje[id], x = n.stopnje[s];
    if (!x) return { stopnja: s, najvec: n.stopnje.length, cena: null, ucinek: n.stopnje[s - 1]!.ucinek, razlog: besedila.igra.najvisjaStopnjaJeZeKupljena };
    const razlog = this.profil.dan < x.odDne ? besedila.igra.odkleneSeDan(x.odDne) : this.profil.kovanci < x.cena ? besedila.igra.se(zacetnica(manjkaGlagol(x.cena - this.profil.kovanci)), steto(x.cena - this.profil.kovanci, KOVANCI)) : null;
    return { stopnja: s, najvec: n.stopnje.length, cena: x.cena, ucinek: x.ucinek, razlog };
  }
  /** `pricakovana` je stopnja, ki jo je igralec videl: hiter dvojni pritisk ne kupi dveh stopenj. */
  kupi(id: NadgradnjaId, pricakovana = this.profil.nadgradnje[id]): Izid {
    if (this.profil.nadgradnje[id] !== pricakovana) return NE(besedila.igra.toJeZeKupljeno);
    const s = this.stanjeNadgradnje(id); if (s.razlog) return NE(s.razlog);
    this.profil.kovanci -= s.cena!; this.profil.nadgradnje[id]++;
    if (this.tek && !this.tek.koncan) this.pripraviPekace();
    this.stej('nadgradenj', 1); this.odda({ t: 'nakup', id }); this.odda({ t: 'shrani', razlog: 'nakup' }); return DA;
  }
  jeKupljen(k: VidezId, i: number): boolean { return i === 0 || this.profil.kupljeno.includes(`${k}.${i}`); }
  /** Potrditev videza: kupi (če še ni) in izbere. Predogled je stvar prikaza in ne spreminja stanja. */
  izberiVidez(k: VidezId, i: number): Izid {
    const cena = CENE_VIDEZA[k][i]; if (cena === undefined) return NE(besedila.igra.teRazliciceNi);
    if (!this.jeKupljen(k, i)) {
      if (this.profil.kovanci < cena) return NE(besedila.igra.se(zacetnica(manjkaGlagol(cena - this.profil.kovanci)), steto(cena - this.profil.kovanci, KOVANCI)));
      this.profil.kovanci -= cena; this.profil.kupljeno.push(`${k}.${i}`); this.stej('okrasil', 1); this.odda({ t: 'nakup', id: `${k}.${i}` });
    }
    this.profil.videz[k] = i; this.odda({ t: 'shrani', razlog: 'videz' }); return DA;
  }

  stej(s: StevecId, n: number): void {
    if (this.tek?.nacin === 'prosto' && s !== 'okrasov' && s !== 'speceno' && s !== 'receptov' && s !== 'zavrzeno') return;
    this.nastaviStevec(s, (this.profil.stevci[s] ?? 0) + n);
    if (s === 'speceno' && (this.profil.stevci.brezZazgane ?? 0) < 20) this.nastaviStevec('brezZazgane', (this.profil.stevci.brezZazgane ?? 0) + n);
  }
  private nastaviStevec(s: StevecId, v: number): void {
    this.profil.stevci[s] = v;
    for (const d of DOSEZKI) if (d.stevec === s && v >= d.cilj && !this.profil.dosezki.includes(d.id)) { this.profil.dosezki.push(d.id); this.odda({ t: 'dosezek', id: d.id }); }
  }
  /** Rezultat mini igre. Zgodbenega dne se ne dotakne. */
  zapisiMini(id: string, r: { tocke: number; uspeh: boolean; zvezdice: number; mirna: boolean }): void {
    this.stej('miniIgranih', 1);
    if (!this.profil.videno.mini.includes(id)) { this.profil.videno.mini.push(id); this.nastaviStevec('miniRazlicnih', this.profil.videno.mini.length); }
    if (!r.mirna) {
      this.profil.rekordi.mini[id] = Math.max(this.profil.rekordi.mini[id] ?? 0, r.tocke);
      if (r.zvezdice >= 3) this.stej('miniTriZvezdice', 1);
      if (r.uspeh && id === 'spomin') this.stej('miniSpomin', 1);
      if (r.uspeh && id === 'presta') this.stej('miniPresta', 1);
      this.profil.kovanci += r.zvezdice * 3;
    }
    this.odda({ t: 'shrani', razlog: 'mini igra' });
  }
  namig(kljuc: string): boolean { if (this.profil.namigi.includes(kljuc)) return false; this.profil.namigi.push(kljuc); return true; }

  /* ===================== pomoč ===================== */

  /** Izdelki, ki jih naročila v vrsti še potrebujejo in jih ni na zalogi. Prvi v vrsti ima prednost. */
  potrebe(samoPrvi = false): { izdelek: IzdelekId; n: number }[] {
    const t = this.t, zaloga = new Map<string, number>();
    for (const p of t.predmeti) if (p.v === 'kos' && p.stanje !== 'zazgano' && (p.kakovost ?? 1) >= 0.5) zaloga.set(p.ref, (zaloga.get(p.ref) ?? 0) + (jeVelik(p) ? RECEPTI[p.ref as IzdelekId].donos : 1));
    const ven: { izdelek: IzdelekId; n: number }[] = [];
    for (const g of [...t.gostje].filter((x) => (samoPrvi ? x.mesto === 0 : x.mesto >= 0)).sort((a, b) => a.mesto - b.mesto)) for (const v of g.narocilo?.placano === false ? g.narocilo.vrstice : []) {
      const z = zaloga.get(v.izdelek) ?? 0, vzame = Math.min(z, v.n); zaloga.set(v.izdelek, z - vzame);
      if (v.n > vzame) { const o = ven.find((x) => x.izdelek === v.izdelek); if (o) o.n += v.n - vzame; else ven.push({ izdelek: v.izdelek, n: v.n - vzame }); }
    }
    return ven;
  }
  aktivniRecept(): IzdelekId | null {
    const t = this.tek; if (!t) return null; if (t.pripet) return t.pripet;
    const z = this.skleda.zmes; if (z) return z.izdelek;
    const p = this.potrebe()[0]; if (p) return p.izdelek;
    const g = this.gostPriPultu(); if (g) return g.narocilo!.vrstice[0]!.izdelek;
    return this.dan?.nov ?? this.odklenjeni().at(-1) ?? null;
  }
  /** Kje smo pri receptu: korak -1 pomeni mešanje. Za označevanje v knjigi. */
  napredekRecepta(i: IzdelekId): { mesano: boolean; korak: number } {
    const kosi = this.t.predmeti.filter((p) => p.v === 'kos' && p.ref === i && p.stanje !== 'zazgano' && !jeKoncan(p));
    if (kosi.length) return { mesano: true, korak: Math.min(...kosi.map((p) => p.korak ?? 0)) };
    if (this.skleda.zmes?.izdelek === i) return { mesano: true, korak: 0 };
    return { mesano: !RECEPTI[i].mesanica, korak: RECEPTI[i].mesanica ? -1 : 0 };
  }
  /** Ena jasna naslednja poteza (tipka A in samodejni namig). */
  /** Recept na skupni kartici. */
  pripniRecept(i: IzdelekId | null): void { if (this.tek) this.tek.pripet = i; }

  naslednjaPoteza(): { besedilo: string; postaja: string; recept: IzdelekId | null } {
    const t = this.t, g = this.gostPriPultu(), D = besedila.dobava;
    if (this.na('razklad.0')) return { besedilo: D.odpriNaMizi, postaja: 'razklad', recept: null }; if (this.kombiPredVrati) return { besedilo: D.priselOpis, postaja: 'prag', recept: null };
    if (t.jutro) return { besedilo: t.kombi ? D.kombi : D.narociPriMizi, postaja: t.kombi ? 'prag' : 'razklad', recept: null };
    for (const n of ['pecica1', 'pecica2', 'pecica3', 'cvrtnik', 'vafelj', 'ponev']) {
      const s = this.stanjeNaprave(n).stanje;
      if (s === 'zazgano') return { besedilo: besedila.igra.zazganoOdnesiVKosInPoskusi, postaja: n.startsWith('pecica') ? 'pecica' : 'stedilnik', recept: null };
      const vPonvi = n === 'ponev' ? this.na('ponev.0') : undefined, naprej = vPonvi && korakKosa(vPonvi); // palačinka se dokonča kar v ponvi
      if (s === 'peceno' && naprej) return { besedilo: naprej.opis, postaja: 'stedilnik', recept: 'palacinka' };
      if (s === 'peceno') return { besedilo: n.startsWith('pecica') ? besedila.igra.pecenoJeOdpriPecicoInVzemi : besedila.igra.pecenoJeVzemiIzNaprave, postaja: n.startsWith('pecica') ? 'pecica' : 'stedilnik', recept: null };
    }
    const zg = t.predmeti.find((p) => p.stanje === 'zazgano');
    if (zg) return { besedilo: besedila.igra.zazganoOdnesiVKosInPoskusi, postaja: this.postajaKosa(zg).replace('roka', 'testo'), recept: null };
    if (g) {
      const r = this.razlike()!;
      if (!r.length) return { besedilo: besedila.igra.narociloJePripravljenoPritisniRumeniGumb, postaja: 'prodaja', recept: null };
      const x = r[0]!;
      if (x.v === 'embalaza') return { besedilo: besedila.igra.vzemiInJoOdloziObPladenj(x.zeli === 'vrecka' ? 'vrečko' : 'škatlo'), postaja: 'prodaja', recept: null };
      if (x.v === 'odprtPaket') return { besedilo: besedila.igra.paketZapriSSprozilcem, postaja: 'prodaja', recept: null };
      const pripravljeno = t.predmeti.some((p) => jeKoncan(p) && !p.mesto.startsWith('prodaja.') && !p.mesto.startsWith('paket:') && g.narocilo!.vrstice.some((v) => v.izdelek === p.ref));
      if (r.some((y) => y.v === 'manjka' || y.v === 'prazno') && pripravljeno && !this.potrebe(true).length) return { besedilo: besedila.igra.izdelekJePripravljenPoloziGaNa, postaja: 'prodaja', recept: null };
      // na pladnju ni prav nekaj drugega kot količina: peka tega ne reši
      if (!r.some((y) => y.v === 'manjka' || y.v === 'prazno')) { const naTorti = ['krema', 'svecke', 'jagode', 'borovnice', 'posip'].includes(x.v), dodatek = naTorti ? besedila.igra.popraviTortoNaVrtljivemStojalu : x.v === 'limona' ? (x.zeli ? besedila.igra.dodajRezinoLimone : besedila.igra.cajOdnesiKPijacamBOdstrani) : x.v === 'odvec' ? besedila.igra.odvecnoVzemiSPladnja : ''; return { besedilo: besedila.igra.gostPravi(stavekNapake(x, g.narocilo!, STRANKE[g.kdo].spol), dodatek), postaja: naTorti ? 'okras' : x.v === 'limona' ? 'pijace' : 'prodaja', recept: null }; }
    }
    let i = this.aktivniRecept(); if (!i) return { besedilo: besedila.igra.oglejSiKnjigoReceptov, postaja: 'testo', recept: null };
    const iz = RECEPTI[i].izIzdelka, brez = !!iz && !t.predmeti.some((p) => p.v === 'kos' && p.ref === i);
    if (iz && brez && !t.predmeti.some((p) => p.ref === iz && jeKoncan(p))) i = iz; // najprej speci osnovo
    const rc = RECEPTI[i], np = this.napredekRecepta(i);
    if (rc.izIzdelka && brez) return { besedilo: besedila.igra.potrebujesPecenoZemljoPoloziJoNa, postaja: 'testo', recept: i };
    if (!np.mesano) {
      const m = this.manjkaVSkledi();
      if (m && m.recept === i && m.manjka.length) return { besedilo: besedila.igra.zaDodajVSkledo(rc.donos === 2 ? kolicinaT(2, i) : IZDELKI[i].tozilnik[rc.donos === 1 ? 0 : 2], m.manjka.map((x) => `${x.n}× ${IMENA_SESTAVIN[x.s]}`).join(', ')), postaja: 'mesanje', recept: i };
      if (m && m.recept !== i && this.receptSklede() !== i) return { besedilo: besedila.igra.vSklediSoSestavineZaDrug, postaja: 'mesanje', recept: i };
      return { besedilo: besedila.igra.sestavineSoVSklediZazeniMesalnik, postaja: 'mesanje', recept: i };
    }
    if (rc.posoda && !t.predmeti.some((p) => p.v === 'kos' && p.ref === i && !jeKoncan(p))) return { besedilo: besedila.igra.vzemiInJoPostaviPredSabo({ skodelica: besedila.igra.rdecoSkodelico, salcka: besedila.igra.turkiznoSkodelico, kozarec: 'kozarec' }[rc.posoda]).replace(besedila.igra.kozarecInJo, besedila.igra.kozarecInGa), postaja: 'pijace', recept: i };
    const k = rc.koraki[np.korak]; return { besedilo: k?.opis ?? besedila.igra.izdelekJeKoncan, postaja: k?.postaja ?? 'prodaja', recept: i };
  }

  /* ===================== shranjevanje ===================== */

  /** Prosto pečenje: pobriše delovne površine, orodja in pekači ostanejo. */
  pocisti(): void {
    for (const p of [...this.t.predmeti]) if (this.poId.has(p.id) && (p.v === 'kos' || p.v === 'sestavina' || p.v === 'paket' || p.v === 'okras')) this.odstrani(p, 'kos');
    this.skleda.zmes = null; this.skleda.vsebina = []; this.t.mesalnik = { deluje: false, preostalo: 0, skupaj: 0 };
  }

  izvozi(): Shranjeno { return structuredClone({ razlicica: RAZLICICA, profil: this.profil, tek: this.tek && this.tek.nacin !== 'prosto' ? this.tek : null }); }
  /** Omrežno zrcalo mora ohraniti prijeme, padce in tekoče naprave gostitelja. */
  prejmiStanje(s: Shranjeno, svet: number): void {
    const c = structuredClone(s);
    this.profil = c.profil; this.tek = c.tek; this.svet = svet; this.sprememb++;
    if (this.tek) this.obnoviKazalo(); else this.pozabi();
  }

  uvozi(s: Shranjeno): void {
    const c = structuredClone(s); this.profil = c.profil; this.tek = c.tek; this.dogodki = []; this.zadnjaPonudba = { podpis: '', ob: 0, povedano: '' };
    if (!this.tek) { this.pozabi(); return; }
    this.svet = 0; this.obnoviKazalo();
    // roke so po ponovnem odprtju prazne: predmeti gredo na zadnje varno mesto
    for (const i of [1, 2] as const) for (const r of ROKI) this.varnoOdlozi(rokaIgralca(i, r));
    for (const p of [...this.tek.predmeti]) if (p.mesto === 'tla') this.vrniSTal(p);
    if (!this.tek.koncan) this.pripraviPekace(); // nadgradnja je lahko kupljena, medtem ko je dan čakal
    this.dogodki = [];
  }
}

export const IMENA_SESTAVIN: Record<SestavinaId, string> = {
  moka: 'moka', voda: 'voda', mleko: 'mleko', kvas: 'kvas', sol: 'sol', sladkor: 'sladkor', maslo: 'maslo', jajce: 'jajce', marmelada: 'marmelada', cokolada: 'čokolada',
  borovnice: 'borovnice', jabolka: 'jabolka', orehi: besedila.igra.orehovNadev, sir: 'sir', omaka: besedila.igra.paradiznikovaOmaka, paradiznik: 'paradižnik', bazilika: 'bazilika', cesnje: 'češnje', solata: 'solata', krema: 'krema',
  kakavprah: besedila.igra.kakavVPrahu, smetana: 'smetana', pomaranca: 'pomaranča', cajvrecka: besedila.igra.cajnaVrecka, limona: 'limona', vrocavoda: besedila.igra.vrocaVoda, toplomleko: besedila.igra.toploMleko,
};
