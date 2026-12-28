import { jeRoka, rokaIgralca, type Igralec } from '../core/roke';
import { BackSide, BufferAttribute, CircleGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, RingGeometry, Vector3, type BufferGeometry, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { IMENA_SESTAVIN, jeVelik, korakKosa, type Igra } from '../core/igra';
import { jeKoncan, jePijaca } from '../core/narocila';
import { zacetnica } from '../core/slovnica';
import type { Izid, Predmet } from '../core/stanje';
import type { BarvaKreme, IzdelekId, OrodjeId, Roka, SestavinaId, VrstaOkrasa } from '../core/tipi';
import { IZDELKI } from '../data/izdelki';
import { KOSI, MESTA, ORODJA, PLOSCE, type Mesto } from '../data/postavitev';
import { konicaOrodja, TORTA_R } from '../view/hrana';
import type { Ucinek } from '../view/zvok';
import { snovDodatna } from '../view/kit/snovi';
import { beriProsto, zapisiProsto } from '../core/prosto';
import { Kretnja, type VhodKretnje } from './kretnje';
import type { Predmeti } from './predmeti';
import type { Prizor, Vir } from './prizor';
import type { StanjeRoke, Vnos } from './vnos';
import { besedila } from '../data/besedila';

export interface Odziv { zvok(u: Ucinek, na?: Vector3, moc?: number): void; sporocilo(b: string, na: Vector3): void; tresljaj(r: Roka, moc: number, ms: number): void; delci(v: 'moka' | 'para' | 'iskre' | 'srcki' | 'drobtine' | 'kovanci' | 'konfeti', na: Vector3, moc?: number): void }
type VrstaTarce = 'predmet' | 'pekac' | 'zmes' | 'caj' | 'paket' | 'vir' | 'naprava' | 'stojalo' | 'ozemalnik' | 'robot' | 'dostava';
/** Tarča je zapis iz zaloge: vsako sličico se napolni znova, zato je ne hrani čez sličico (hrani ključ). */
interface Tarca { kljuc: string; vrsta: VrstaTarce; p: Vector3; r: number; koren: Object3D | null; id: number; vir: Vir | null; primi: boolean; sprozi: boolean; prednost: number }
interface Cilj { id: string; p: Vector3; r: number }
interface KljuciPredmeta { p: string; levo: string; desno: string; spredaj: string; sredina: string; mesta: string[] }

const PECICE = ['pecica1', 'pecica2', 'pecica3'] as const, VIR_K = new Map<string, string>();
const _v = new Vector3(), _w = new Vector3(), _k = new Vector3(), _l = new Vector3(), _k2 = new Vector3(), _q = new Quaternion(), Y = new Vector3(0, 1, 0), _dom = new Vector3();
const DELOVNO = [['testo', 0.34, 0.22, 0], ['prodaja', 0.27, 0.15, 0], ['okras', 0.17, 0.17, 0]] as const;
const MESTA_ORODIJ = (dom: string, z: Prizor): Vector3 => { const o = ORODJA[Number(dom.slice(7))]; return o ? z.okvirji.svet(o.postaja, o.na, _dom) : _dom.set(0, -9, 0); };
const mesta = MESTA.filter((m) => !m.id.startsWith('orodje')), MESTO = new Map(mesta.map((m) => [m.id, m]));
const zaVrsto = (v: 'pekac' | 'skleda' | 'paket' | 'razklad' | 'prag'): Mesto[] => mesta.filter((m) => m.id.startsWith(`${v}.`));
const MESTA_ZA = { pekac: zaVrsto('pekac'), skleda: zaVrsto('skleda'), paket: zaVrsto('paket'), dostava: [...zaVrsto('razklad'), ...zaVrsto('prag')], kos: mesta.filter((m) => !/^(pekac|skleda|paket|razklad|prag)\./.test(m.id)) };
const IMENA_VIROV: Record<string, string> = { jagoda: 'jagoda', borovnica: 'borovnica', svecka: 'svečka', skodelica: besedila.interakcija.rdecaSkodelicaZaKakav, salcka: besedila.interakcija.turkiznaSkodelicaZaCaj, kozarec: besedila.interakcija.kozarecZaSok, vrecka: 'vrečka', skatla: 'škatla' };
const IMENA_ORODIJ: Record<OrodjeId, string> = { valjar: 'valjar', noz: 'nož', strgalo: 'strgalo', modelcek: 'modelček', brizga: 'brizga', sito: 'sito', soljenka: 'soljenka', lopatka: 'lopatka', zlica: 'žlica', kremavrecka: besedila.interakcija.vreckaSKremo, posipalnik: 'posipalnik' };
/** Naprava po preklopu za hip ne sprejme novega ukaza: prijem in sprožilec hkrati je ne odpreta in zapreta. */
const ZAPORA_NAPRAVE = 0.3;
/** Vodoravni doseg koša od središča odprtine. */
export const DOSEG_KOSA = 0.15;
/** Predmet v drugi roki ima prednost pred tem, kar leži spodaj, a samo tik ob njem: sicer bi dlan nad sosednjim kosom (12 cm) vzela kos iz druge roke. */
const PREDNOST_PREDAJE = -0.06, DOSEG_PREDAJE = 0.075;
/** `sosed` je razdalja do najbližjega odloženega kosa: če je dlan bliže njemu, prednosti predaje ni. Rob pekača pod hlebcem v roki tega ne spremeni. */
export const ocenaTarce = (razdalja: number, r: number, vDrugiRoki: boolean, prednost = 0, sosed = Infinity): number => razdalja - r + (vDrugiRoki ? (razdalja < DOSEG_PREDAJE && razdalja <= sosed ? PREDNOST_PREDAJE : 0) : prednost);

/** Rumena obroba: razširjena lupina iste geometrije, ena na roko. */
class Obroba {
  readonly koren = new Group(); private mreze: Mesh[] = []; private zadnji: Object3D | null = null;
  constructor() { this.koren.matrixAutoUpdate = false; for (let i = 0; i < 4; i++) { const m = new Mesh(undefined, snov()); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 4; this.mreze.push(m); this.koren.add(m); } }
  nastavi(o: Object3D | null): void {
    this.zadnji = o; let i = 0;
    if (o) { o.updateWorldMatrix(true, true); o.traverseVisible((c) => { const m = c as Mesh; if (i < 4 && m.isMesh && !(m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh && m.geometry.getAttribute('normal') && !m.name.endsWith(':sij') && !(m.material as MeshBasicMaterial).transparent) { const x = this.mreze[i++]!; x.geometry = m.geometry; x.matrix.copy(m.matrixWorld); x.matrixWorldNeedsUpdate = true; x.visible = true; } }); }
    for (; i < 4; i++) this.mreze[i]!.visible = false;
  }
  get cilj(): Object3D | null { return this.zadnji; }
}
const snov = (): MeshBasicMaterial => snovDodatna('obroba', () => {
  const m = new MeshBasicMaterial({ color: 0xffd23a, side: BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.0042;'); };
  return m;
}) as MeshBasicMaterial;
/** Rumen obroč: sem lahko odložiš. Zelen obroč: sem sodi naslednji korak recepta ali naročila. */
const snovObroca = (prav: boolean): MeshBasicMaterial => snovDodatna(`obroc-mesta${prav ? '-prav' : ''}`, () => new MeshBasicMaterial({ color: prav ? 0x4fe08a : 0xffd23a, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })) as MeshBasicMaterial;
function obroc(): BufferGeometry {
  const del = (g: BufferGeometry, a: number): BufferGeometry => { const n = g.getAttribute('position').count, b = new Float32Array(n * 4); for (let i = 0; i < n; i++) b.set([1, 1, 1, a], i * 4); g.setAttribute('color', new BufferAttribute(b, 4)); return g; };
  return mergeGeometries([del(new RingGeometry(0.84, 1, 36), 0.95), del(new CircleGeometry(0.84, 36), 0.3)])!.rotateX(-Math.PI / 2);
}

/** Prijem, odlaganje, naprave in kretnje. Za obe roki enako; pravila odločajo, prikaz le sprašuje. */
export class Interakcija {
  readonly koren = new Group();
  readonly obrobe: Record<Roka, Obroba> = { leva: new Obroba(), desna: new Obroba() };
  private obroci: Record<Roka, Mesh>;
  private kretnje: Record<Roka, Map<number, Kretnja>> = { leva: new Map(), desna: new Map() };
  private tarce: Tarca[] = []; private zaloga: Tarca[] = []; private nT = 0; private kljuci = new Map<number, KljuciPredmeta>(); private vPekacu = new Map<string, number>();
  private mestoRoke: Record<Roka, Cilj> = { leva: { id: '', p: new Vector3(), r: 0 }, desna: { id: '', p: new Vector3(), r: 0 } }; private zadnjeMesto: Record<Roka, string> = { leva: '', desna: '' }; private prav: Record<Roka, boolean> = { leva: false, desna: false };
  private napravaOb = new Map<string, number>(); private vhod: VhodKretnje = { x: 0, y: 0, z: 0, kx: 0, ky: 0, kz: 0, r: 0, sprozilec: false, dt: 0, nagib: 0 };
  /** Najbližja tarča posamezne roke (za obrobo, rokavico, vadnico). */
  cilj: Record<Roka, Tarca | null> = { leva: null, desna: null }; private ciljKljuc: Record<Roka, string> = { leva: '', desna: '' };
  /** Roka ima opravka s predmetom tik ob sebi: žarek ne sme pritiskati tabel za njim. */
  readonly zaseden: Record<Roka, boolean> = { leva: false, desna: false };
  private vrtim: Roka | null = null; private vrtimKot = 0;
  private krema: Record<Roka, { p: Vector3; t: number }> = { leva: { p: new Vector3(9, 9, 9), t: 0 }, desna: { p: new Vector3(9, 9, 9), t: 0 } };
  private zadnjiZvok = new Map<string, number>(); private zadnjeSporocilo = -9; private t = 0;
  private izgubljena: Record<Roka, number> = { leva: 0, desna: 0 };
  private gumbZapora = 0; private poke: Record<Roka, boolean> = { leva: false, desna: false };
  private natakam: Record<Roka, number | null> = { leva: null, desna: null };
  /** Naprava, ki jo je igralec pravkar prvič uporabil; prikaže se enkraten namig. */
  obNapravi?: (naprava: string) => void;
  /** Glava gosta pri pultu; prazna roka ga s sprožilcem ogovori. */
  gost: (v: Vector3) => Vector3 | null = () => null;

  constructor(private g: () => Igra, private v: Vnos, private z: Prizor, private pr: Predmeti, private od: Odziv) {
    this.koren.name = 'interakcija';
    const geo = obroc();
    this.obroci = { leva: new Mesh(geo, snovObroca(false)), desna: new Mesh(geo, snovObroca(false)) };
    for (const r of ['leva', 'desna'] as const) { this.obroci[r].visible = false; this.obroci[r].renderOrder = 6; this.koren.add(this.obrobe[r].koren, this.obroci[r]); }
  }

  skrij(): void { for (const r of ['leva', 'desna'] as const) { this.obrobe[r].nastavi(null); this.obroci[r].visible = false; this.cilj[r] = null; this.ciljKljuc[r] = this.zadnjeMesto[r] = ''; this.zaseden[r] = false; } this.prekini(); }
  /** Teleport ali meni: roka ni več ob stojalu ali ožemalniku. */
  prekini(): void { this.vrtim = null; this.natakam.leva = this.natakam.desna = null; this.z.ozemalnik.stiska = false; }

  /* ---------- tarče ---------- */

  private dodaj(kljuc: string, vrsta: VrstaTarce, p: Vector3, r: number, koren: Object3D | null, id = 0, primi = true, sprozi = false, prednost = 0, vir: Vir | null = null): void {
    let t = this.zaloga[this.nT]; if (!t) { t = { kljuc, vrsta, p: new Vector3(), r, koren, id, vir, primi, sprozi, prednost }; this.zaloga.push(t); }
    t.kljuc = kljuc; t.vrsta = vrsta; t.p.copy(p); t.r = r; t.koren = koren; t.id = id; t.vir = vir; t.primi = primi; t.sprozi = sprozi; t.prednost = prednost; this.tarce[this.nT++] = t;
  }
  private kljuc(id: number): KljuciPredmeta { let k = this.kljuci.get(id); if (!k) { if (this.kljuci.size > 300) this.kljuci.clear(); k = { p: `p${id}`, levo: `p${id}-0.17`, desno: `p${id}0.17`, spredaj: `p${id}s`, sredina: `p${id}c`, mesta: [0, 1, 2, 3, 4, 5].map((i) => `:${id}/${i}`) }; this.kljuci.set(id, k); } return k; }
  /** Mesto predmeta z zaprto napravo: skozi vrata ali pokrov se ne prijema. */
  private zaprto(mesto: string): boolean {
    const t = this.g().tek!; if (mesto.startsWith('cvrtnik.')) return t.cvrtnikZaprt; if (mesto.startsWith('vafelj.')) return t.vafeljZaprt;
    if (mesto.startsWith('pekac:')) { let i = this.vPekacu.get(mesto); if (i === undefined) { if (this.vPekacu.size > 600) this.vPekacu.clear(); i = parseInt(mesto.slice(6), 10); this.vPekacu.set(mesto, i); } const p = this.g().predmet(i); return !!p && this.zaprto(p.mesto); }
    return mesto.startsWith('pekac.pecica') && !t.pecice[mesto.charCodeAt(12) - 49]!.odprta;
  }
  private zberi(): void {
    const g = this.g(), tk = g.tek; this.nT = 0; if (!tk) { this.tarce.length = 0; return; }
    for (const p of tk.predmeti) {
      const v = this.pr.vidi.get(p.id); if (!v || !v.koren.visible || p.mesto === 'robot' || this.zaprto(p.mesto)) continue; const k = this.kljuc(p.id);
      v.koren.getWorldPosition(_v); _v.y += p.v === 'paket' ? 0.12 : p.v === 'skleda' ? 0.07 : 0.025;
      if (p.v === 'pekac') { // pekač primeš za rob; kosi na njem imajo prednost v sredini
        this.dodaj(k.levo, 'pekac', _w.set(-0.17, 0.02, 0).applyMatrix4(v.koren.matrixWorld), 0.055, v.koren, p.id, true, true, 0.01); this.dodaj(k.desno, 'pekac', _w.set(0.17, 0.02, 0).applyMatrix4(v.koren.matrixWorld), 0.055, v.koren, p.id, true, true, 0.01);
        this.dodaj(k.spredaj, 'pekac', _w.set(0, 0.02, 0.12).applyMatrix4(v.koren.matrixWorld), 0.05, v.koren, p.id, true, true, 0.01);
        if (!g.vsebina(p).length) this.dodaj(k.sredina, 'pekac', _v, 0.09, v.koren, p.id); continue;
      }
      if (p.v === 'dostava') { // iz skladovnice se jemlje samo zgornja škatla
        if (p.mesto.startsWith('prag.') && g.na(`prag.${Number(p.mesto[5]) + 1}`)) continue; _v.y += 0.12; this.dodaj(k.p, 'dostava', _v, 0.17, v.koren, p.id, true, true, jeRoka(p.mesto) ? 0.1 : 0); continue;
      }
      if (p.v === 'skleda' && p.zmes) { this.dodaj('zmes', 'zmes', _v, 0.075, v.koren, p.id); this.dodaj(k.p, 'predmet', _w.set(0.1, 0.09, 0).applyMatrix4(v.koren.matrixWorld), 0.035, v.koren, p.id); continue; }
      const caj = p.ref === 'caj' && korakKosa(p)?.op === 'odstrani';
      // predaja iz druge roke ima prednost pred tem, kar leži spodaj
      this.dodaj(k.p, caj ? 'caj' : p.v === 'paket' ? 'paket' : 'predmet', _v, p.v === 'kos' && jeVelik(p) ? 0.12 : p.v === 'paket' ? 0.09 : p.ref === 'valjar' ? 0.08 : 0.055, v.koren, p.id, true, caj || p.v === 'paket', jeRoka(p.mesto) ? PREDNOST_PREDAJE : p.v === 'skleda' ? 0.02 : 0);
    }
    for (const x of this.z.viri) this.dodajVir(x); for (const x of this.z.nadevi) this.dodajVir(x);
    const z = this.z; this.naprava('mesalnik', z.mesalnik.rocica); for (let i = 0; i < g.stPecic(); i++) this.naprava(PECICE[i]!, z.pecice[i]!.rocaj, 0.09);
    this.naprava('cvrtnik', z.cvrtnik.rocaj); this.naprava('vafelj', z.vafelj.rocaj); this.naprava('blagajna', z.blagajna.gumb, 0.07);
    z.stojalo.plosca.getWorldPosition(_v); _v.y -= 0.02; _v.z -= 0.15; this.dodaj('stojalo-1', 'stojalo', _v, 0.05, null, 0, true, false, 0.01); _v.z += 0.3; this.dodaj('stojalo1', 'stojalo', _v, 0.05, null, 0, true, false, 0.01);
    for (const p of tk.predmeti) if (p.ref === 'sok' && p.mesto.startsWith('pijace.') && korakKosa(p)?.op === 'nalij') { z.ozemalnik.koren.getWorldPosition(_v); _v.y += 0.1; this.dodaj('ozemalnik', 'ozemalnik', _v, 0.11, z.ozemalnik.koren, p.id, false, true); break; }
    if (g.imaRobota()) { z.robot.koren.getWorldPosition(_v); _v.y += 0.6; this.dodaj('robot', 'robot', _v, 0.2, z.robot.koren, 0, false, true, 0.03); }
    if (this.tarce.length > this.nT) this.tarce.length = this.nT;
  }
  private dodajVir(x: Vir): void { let k = VIR_K.get(x.id); if (!k) VIR_K.set(x.id, (k = `v:${x.id}`)); x.koren.getWorldPosition(_v); _v.y += 0.05; this.dodaj(k, 'vir', _v, 0.06, x.koren, 0, true, false, 0.005, x); }
  private naprava(kljuc: string, o: Object3D, r = 0.06): void { this.dodaj(kljuc, 'naprava', o.getWorldPosition(_v), r, o, 0, true, true, -0.02); }

  igralec: Igralec = 1;
  skupna = false;
  get vrtiStojalo(): boolean { return this.vrtim !== null; }

  private primi(t: Tarca, r: Roka): Izid {
    const g = this.g();
    switch (t.vrsta) {
      case 'zmes': return this.povej(r, g.vzemiIzSklede(r)); case 'caj': return g.delaj(t.id, 'odstrani'); case 'naprava': return this.preklopi(t.kljuc, r);
      case 'vir': { const x = t.vir!; return x.vrsta === 'sestavina' ? g.vzemiSestavino(r, x.id as SestavinaId) : x.vrsta === 'okras' ? g.vzemiOkras(r, x.id as 'jagoda') : x.vrsta === 'posoda' ? g.vzemiPosodo(r, x.id as 'skodelica') : g.vzemiEmbalazo(r, x.id as 'vrecka'); }
      case 'stojalo': this.obNapravi?.('stojalo'); this.vrtim = r; this.vrtimKot = this.kotOkoliStojala(this.v[r].p); return { ok: true };
      case 'dostava': return g.predmet(t.id)?.mesto === 'razklad.0' ? g.odpakiraj(t.id) : g.vzemi(r, t.id, this.skupna ? this.pr.vidi.get(t.id)?.mesto : undefined);
      default: return g.vzemi(r, t.id, this.skupna ? this.pr.vidi.get(t.id)?.mesto : undefined);
    }
  }
  private sprozi(t: Tarca, r: Roka): Izid {
    const g = this.g(), p = g.predmet(t.id);
    switch (t.vrsta) {
      case 'caj': return g.delaj(t.id, 'odstrani'); case 'naprava': return this.preklopi(t.kljuc, r);
      case 'pekac': return p ? this.sproziPekac(r, p) : { ok: false }; case 'paket': return p ? this.sproziPaket(p) : { ok: false };
      case 'dostava': return this.povej(r, g.odpakiraj(t.id));
      case 'ozemalnik': this.obNapravi?.('ozemalnik'); this.natakam[r] = t.id; return { ok: true };
      case 'robot': this.obNapravi?.('robot'); return this.povej(r, g.robotOdnesi());
      default: return { ok: false };
    }
  }
  private preklopi(k: string, r: Roka): Izid {
    if (k === 'blagajna') { this.obNapravi?.('blagajna'); return this.blagajna(); }
    if (this.t - (this.napravaOb.get(k) ?? -9) < ZAPORA_NAPRAVE) return { ok: false }; this.napravaOb.set(k, this.t); const g = this.g(), pec = k.startsWith('pecica'); this.obNapravi?.(pec ? 'pecica' : k);
    return this.povej(r, k === 'mesalnik' ? g.zazeniMesalnik() : pec ? g.preklopiPecico(Number(k.slice(6)) as 1) : k === 'cvrtnik' ? g.preklopiCvrtnik() : g.preklopiVafelj());
  }

  /** Ime in kratek napotek za tarčo ob dlani. Kliče se samo ob menjavi tarče, ne vsako sličico. */
  opis(r: Roka): { kljuc: string; p: Vector3; dy: number; ime: string; namig: string } | null {
    const t = this.cilj[r], g = this.g(); if (!t || !g.tek) return null; const p = g.predmet(t.id); let ime = '', namig = '';
    switch (t.vrsta) {
      case 'vir': ime = t.vir!.vrsta === 'sestavina' ? IMENA_SESTAVIN[t.vir!.id as SestavinaId] : IMENA_VIROV[t.vir!.id] ?? ''; if (g.omejeno && t.vir!.vrsta === 'sestavina') { const n = g.zalogaSestavine(t.vir!.id as SestavinaId); if (n !== Infinity) namig = n ? besedila.dobava.se(n) : besedila.dobava.prazna; } break;
      case 'dostava': ime = besedila.dobava.skatla; namig = p?.mesto !== 'razklad.0' ? besedila.dobava.primiJo : p.odprt ? besedila.dobava.sprozilecVzame : besedila.dobava.sprozilecOdpre; break;
      case 'naprava': {
        const s = (n: string): string => g.stanjeNaprave(n).stanje, o = (zaprto: boolean): string => (zaprto ? besedila.interakcija.sprozilecOdpre : besedila.interakcija.sprozilecZapre);
        if (t.kljuc === 'mesalnik') { ime = 'mešalnik'; namig = g.tek.mesalnik.deluje ? besedila.interakcija.zeMesa : besedila.interakcija.sprozilecZazene; } else if (t.kljuc === 'blagajna') { ime = 'blagajna'; namig = besedila.interakcija.pritisniZaPlacilo; }
        else if (t.kljuc === 'cvrtnik') { ime = 'cvrtnik'; namig = o(g.tek.cvrtnikZaprt); } else if (t.kljuc === 'vafelj') { ime = besedila.interakcija.pekacZaVaflje; namig = o(g.tek.vafeljZaprt); }
        else { ime = 'pečica'; namig = s(t.kljuc) === 'peceno' ? besedila.interakcija.pecenoSprozilecOdpre : o(!g.tek.pecice[Number(t.kljuc.slice(6)) - 1]!.odprta); } break;
      }
      case 'stojalo': ime = besedila.interakcija.vrtljivoStojalo; namig = besedila.interakcija.drziInZavrti; break; case 'ozemalnik': ime = 'ožemalnik'; namig = besedila.interakcija.drziSprozilec; break;
      case 'robot': ime = besedila.interakcija.drobtincek; namig = besedila.interakcija.sprozilecGaPoklice; break; case 'zmes': ime = p?.zmes ? IZDELKI[p.zmes.izdelek].imenovalnik[0] : 'testo'; namig = besedila.interakcija.vzemiIzSklede; break;
      case 'pekac': ime = 'pekač'; if (p?.mesto === 'pekac.vitrina' && g.vsebina(p).some(jeKoncan)) namig = besedila.interakcija.sprozilecZloziVVitrino; break;
      case 'paket': ime = p?.ref === 'vrecka' ? 'vrečka' : 'škatla'; namig = p?.odprt ? besedila.interakcija.sprozilecZapakira : besedila.interakcija.zaprtaPonudiJoGostu; break;
      default:
        if (!p) return null;
        if (p.v === 'kos') { ime = IZDELKI[p.ref as IzdelekId].imenovalnik[0]; const k = korakKosa(p); namig = p.stanje === 'zazgano' ? besedila.interakcija.zazganoOdnesiVKos : jeKoncan(p) ? besedila.interakcija.koncano : k?.opis ?? ''; } else if (p.v === 'orodje') ime = IMENA_ORODIJ[p.ref as OrodjeId]; else if (p.v === 'skleda') ime = 'skleda'; else ime = IMENA_SESTAVIN[p.ref as SestavinaId] ?? IMENA_VIROV[p.ref] ?? '';
    }
    return ime ? { kljuc: t.kljuc, p: t.p, dy: t.r, ime: zacetnica(ime), namig } : null;
  }

  /** Najbližja tarča v dosegu; dovoli tudi rahlo zgrešen gib. */
  private najblizja(r: StanjeRoke, kaj: 'primi' | 'sprozi', dodatek = 0.075): Tarca | null {
    let n: Tarca | null = null, naj = Infinity; const prej = this.ciljKljuc[r.stran];
    // skozi pult ni mogoče prijeti: dlan globoko pod ploščo nima dosega
    if (r.p.y < this.z.okvirji.pulti.position.y - 0.22) for (const x of PLOSCE) if (r.p.x > x.x0 && r.p.x < x.x1 && r.p.z > x.z0 && r.p.z < x.z1) return null;
    _w.set(0, -0.01, -0.045).applyQuaternion(r.q).add(r.p);
    const razdalja = (t: Tarca): number => Math.min(t.p.distanceTo(_w), t.p.distanceTo(r.konica) + 0.015); let sosed = Infinity;
    for (const t of this.tarce) if (t.vrsta === 'predmet' && t[kaj] && t.prednost !== PREDNOST_PREDAJE) sosed = Math.min(sosed, razdalja(t));
    for (const t of this.tarce) { if (!t[kaj]) continue; const d = ocenaTarce(razdalja(t), t.r, t.prednost === PREDNOST_PREDAJE, t.prednost, sosed); if (d >= dodatek) continue; const e = t.kljuc === prej ? d - 0.012 : d; if (e < naj) { naj = e; n = t; } } // že označena tarča ima rahlo prednost, da oznaka ne skače
    return n;
  }

  /** Drobtinčka pokličeš tudi od daleč: pokaži nanj z žarkom. */
  private zZarkom(r: StanjeRoke): Tarca | null {
    const t = this.nT ? this.tarce[this.nT - 1]! : null; if (t?.vrsta !== 'robot') return null; /* robot je vedno zadnji */ _w.copy(t.p).sub(r.zarekP); const d = _w.dot(r.zarekS); if (d < 0.2 || d > 5) return null;
    return _w.addScaledVector(r.zarekS, -d).length() < 0.32 ? t : null;
  }

  /* ---------- glavni korak ---------- */

  /** @param aktivno false, kadar je odprt meni: takrat roke ne upravljajo sveta */
  posodobi(dt: number, t: number, aktivno: boolean): void {
    this.t = t; const g = this.g(); if (this.gumbZapora > 0) this.gumbZapora -= dt;
    if (!g.tek || g.tek.koncan || !aktivno || g.premor) { this.skrij(); return; }
    this.zberi();
    for (const r of this.v.roke) {
      const s = r.stran, drzi = g.vRoki(s);
      if (!r.veljavna) { this.obrobe[s].nastavi(null); this.obroci[s].visible = false; this.cilj[s] = null; this.ciljKljuc[s] = this.zadnjeMesto[s] = ''; this.zaseden[s] = !!drzi; this.natakam[s] = null; this.izgubljena[s] += dt; if (drzi && this.izgubljena[s] > 0.5) g.varnoOdlozi(s); if (this.vrtim === s) this.vrtim = null; continue; }
      this.izgubljena[s] = 0;
      // stranski gumb je bil spuščen, ko je bil odprt meni ali je bil signal izgubljen
      if (drzi && !r.prijem && !r.prijemSpust) { g.varnoOdlozi(s); continue; }
      this.pritiskBlagajne(r);
      if (this.vrtim === s) { if (r.prijem) { const k = this.kotOkoliStojala(r.p); let d = k - this.vrtimKot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.z.stojalo.kot += d; this.vrtimKot = k; } else this.vrtim = null; this.zaseden[s] = true; continue; }
      if (drzi) this.polna(r, drzi, dt); else this.prazna(r, dt);
      this.natocaj(r, dt); const c = this.cilj[s]; this.zaseden[s] = !!g.vRoki(s) || this.natakam[s] !== null || (!!c && (c.vrsta !== 'robot' || c.p.distanceTo(r.p) < 0.4));
    }
    this.z.ozemalnik.stiska = this.natakam.leva !== null || this.natakam.desna !== null;
  }

  private prazna(r: StanjeRoke, dt: number): void {
    const s = r.stran, c = this.najblizja(r, 'primi') ?? this.najblizja(r, 'sprozi') ?? this.zZarkom(r); this.cilj[s] = c; this.ciljKljuc[s] = c?.kljuc ?? ''; this.obrobe[s].nastavi(c?.koren ?? null); this.obroci[s].visible = false; this.zadnjeMesto[s] = '';
    if (r.prijemPritisk) {
      const x = c?.primi ? c : this.najblizja(r, 'primi', 0.095); // primi natanko to, kar je označeno
      if (x) { const i = this.primi(x, s); if (i.ok) { this.od.tresljaj(s, 0.35, 30); if (this.g().vRoki(s)) this.od.zvok('prijem', r.p); } else this.zavrni(r, i); this.zberi(); }
    } else if (r.sprozilecPritisk) {
      const x = this.najblizja(r, 'sprozi', 0.1) ?? this.zZarkom(r); if (x) { const bl = x.kljuc === 'blagajna', i = this.sprozi(x, s); if (i.ok) this.od.tresljaj(s, 0.3, 25); else if (!bl) this.zavrni(r, i); this.zberi(); }
      else if (this.kazeNaGosta(r) && this.g().ogovori().ok) this.od.tresljaj(s, 0.25, 25);
    }
    this.gola(r, dt);
  }

  private kazeNaGosta(r: StanjeRoke): boolean {
    const p = this.gost(_w); if (!p) return false; _k.copy(p).sub(r.zarekP); const d = _k.length();
    return d < 3 && _k.normalize().dot(r.zarekS) > 0.93;
  }

  private polna(r: StanjeRoke, p: Predmet, dt: number): void {
    const s = r.stran, g = this.g(); this.cilj[s] = null; this.ciljKljuc[s] = ''; this.obrobe[s].nastavi(null);
    const vk = this.pr.vidi.get(p.id); if (vk) vk.koren.getWorldPosition(_k); else _k.copy(r.p);
    const mesto = p.v === 'sestavina' || p.v === 'okras' ? this.ciljSestavine(p, r, _k) : this.najMesto(p, _k, s), prosto = mesto ? null : this.prostaLega(p, s);
    const id = mesto?.id ?? (prosto ? 'prosto' : ''); if (id !== this.zadnjeMesto[s]) { this.zadnjeMesto[s] = id; if (id === 'prosto') this.prav[s] = false; else if (id) { this.prav[s] = this.jePrav(p, id); this.od.tresljaj(s, this.prav[s] ? 0.22 : 0.1, 14); if (this.prav[s]) this.od.zvok('hover', mesto!.p, 0.5); } }
    this.pokaziObroc(s, (mesto ?? prosto)?.p ?? null, (mesto ?? prosto)?.r ?? 0.06);
    if (r.prijemSpust) { this.odlozi(r, p, mesto, _k.clone()); return; }
    if (r.sprozilecPritisk) this.sprozilecZPredmetom(r, p, mesto);
    if (!g.vRoki(s)) return;
    if (p.v === 'orodje') this.orodje(r, p, dt); else if (p.v === 'sestavina') this.sestavina(r, p, dt);
  }

  /* ---------- odlaganje ---------- */

  /** Točka tik nad stvarjo, na katero kaže vodnik (glej core/vodnik.ts); false, če je v prizoru ni. */
  kjeJe(kljuc: string, glava: Vector3, ven: Vector3): boolean {
    const i = kljuc.indexOf(':'), v = i < 0 ? kljuc : kljuc.slice(0, i), ref = kljuc.slice(i + 1), g = this.g(), z = this.z;
    const predmet = (id: number, dy: number): boolean => { const x = this.pr.vidi.get(id); if (!x) return false; x.koren.getWorldPosition(ven); ven.y += dy; return true; };
    switch (v) {
      case 'vir': { const x = [...z.viri, ...z.nadevi].find((q) => q.id === ref); if (!x) return false; x.koren.getWorldPosition(ven); ven.y += 0.13; return true; }
      case 'predmet': { const p = g.predmet(Number(ref)); return !!p && predmet(p.id, p.v === 'dostava' ? (p.odprt ? 0.42 : 0.36) : p.v === 'paket' ? 0.2 : p.v === 'kos' ? (p.ref === 'torta' ? 0.17 : 0.09) : 0.07); }
      case 'mesto': if (!/^(pekac|paket):/.test(ref) && !MESTO.has(ref)) return false; this.svetMesta(ref, ven); ven.y += 0.05; return ven.y > -1;
      case 'skleda': return predmet(g.skleda.id, 0.17); case 'zmes': return predmet(g.skleda.id, 0.14);
      case 'ozemalnik': z.ozemalnik.koren.getWorldPosition(ven); ven.y += 0.24; return true;
      case 'kos': { let naj = 9; for (const k of KOSI) { const d = Math.hypot(k.x - glava.x, k.z - glava.z); if (d < naj) { naj = d; ven.set(k.x, z.okvirji.pulti.position.y + 0.06, k.z); } } return true; }
      case 'naprava': { if (ref === 'dobava') { z.tablicaDobave.getWorldPosition(ven); ven.y += 0.1; return true; } const o = ref === 'mesalnik' ? z.mesalnik.rocica : ref === 'cvrtnik' ? z.cvrtnik.rocaj : ref === 'vafelj' ? z.vafelj.rocaj : ref === 'blagajna' ? z.blagajna.gumb : z.pecice[Number(ref.at(-1)) - 1]?.rocaj; if (!o) return false; o.getWorldPosition(ven); ven.y += 0.035; if (ref.startsWith('pecica')) ven.z -= 0.05; return true; }
      default: return false;
    }
  }
  /** Posebna območja, kjer imajo stvari natančna mesta: deska, pladenj in vrtljivo stojalo. */
  private naDelovnem(x: number, z: number): boolean {
    for (const [post, w, d, dx] of DELOVNO) { _k2.set(x, 0, z); const o = this.z.okvirji.na(post); _k2.x -= o.position.x; _k2.z -= o.position.z; _k2.applyAxisAngle(Y, -o.rotation.y); if (Math.abs(_k2.x - dx) < w && Math.abs(_k2.z) < d) return true; } return false;
  }
  private kandidat: Record<Roka, Cilj> = { leva: { id: '', p: new Vector3(), r: 0 }, desna: { id: '', p: new Vector3(), r: 0 } };
  /** Prosto mesto na najbližji ravni površini tik pod predmetom v roki. */
  private prostaLega(p: Predmet, s: Roka): Cilj | null {
    const v = this.pr.vidi.get(p.id), g = this.g(); if (!v) return null; v.koren.getWorldPosition(_l); if (p.v === 'orodje' && MESTA_ORODIJ(p.varno, this.z).distanceTo(_l) < 0.2) return null;
    const r = Math.min(0.2, Math.max(0.022, ((v.sx + v.sz) / 4) * 0.82)), x = _l.x, y = _l.y, z = _l.z;
    const zasedeno = (px: number, pz: number, h: number): boolean => { if (this.naDelovnem(px, pz)) return true; for (const q of this.pr.vidi.values()) { if (q.id === p.id || q.vsebnik || jeRoka(q.mesto) || q.mesto === 'robot') continue; q.koren.getWorldPosition(_k2); if (Math.abs(_k2.y - h) < 0.25 && Math.hypot(_k2.x - px, _k2.z - pz) < r + ((q.sx + q.sz) / 4) * 0.82) return true; } return false; };
    if (!this.z.povrsine.najdi(x, y, z, r, zasedeno, _w)) return null;
    v.koren.getWorldQuaternion(_q); _k2.set(0, 0, 1).applyQuaternion(_q); const yaw = Math.atan2(_k2.x, _k2.z), H = this.z.okvirji.pulti.position.y, pult = Math.abs(_w.y - H) < 0.03, c = this.kandidat[s];
    c.id = zapisiProsto({ pult, x: _w.x, y: pult ? _w.y - H : _w.y, z: _w.z, yaw }); c.p.copy(_w); c.r = Math.max(0.04, r); return g.lahkoNa(p, c.id).ok ? c : null;
  }
  private svetMesta(id: string, ven: Vector3): Vector3 {
    const pr = beriProsto(id); if (pr) return ven.set(pr.x, pr.y + (pr.pult ? this.z.okvirji.pulti.position.y : 0), pr.z);
    const vp = /^(pekac|paket):(\d+)\/(\d+)$/.exec(id);
    if (vp) { const v = this.pr.vidi.get(Number(vp[2])); if (!v) return ven.set(0, -9, 0); const i = Number(vp[3]); if (vp[1] === 'paket') return ven.set(0, 0.16, 0).applyMatrix4(v.koren.matrixWorld); return ven.set(((i % 3) - 1) * 0.11, 0.02, i < 3 ? -0.06 : 0.06).applyMatrix4(v.koren.matrixWorld); }
    const m = MESTO.get(id)!; return this.z.okvirji.svet(m.postaja, m.na, ven);
  }
  /** Najbližje veljavno mesto za predmet v dosegu. */
  private najMesto(p: Predmet, poz: Vector3, s: Roka): Cilj | null {
    if (p.v === 'orodje') return null; const g = this.g(), c = this.mestoRoke[s]; let naj = p.v === 'dostava' ? 0.42 : p.v === 'pekac' ? 0.3 : p.v === 'skleda' || p.v === 'paket' ? 0.24 : jeVelik(p) ? 0.3 : 0.15, id: string | null = null;
    // _v je kandidat v svetu; mesto pod predmetom velja dlje kot mesto nad njim
    const d = (): number => Math.hypot(_v.x - poz.x, _v.z - poz.z, (_v.y - poz.y) * (poz.y > _v.y ? 0.45 : 1));
    for (const m of MESTA_ZA[p.v === 'pekac' || p.v === 'skleda' || p.v === 'paket' || p.v === 'dostava' ? p.v : 'kos']) { this.z.okvirji.svet(m.postaja, m.na, _v); const e = d(); if (e < naj && !g.na(m.id) && g.lahkoNa(p, m.id).ok) { naj = e; id = m.id; c.p.copy(_v); } }
    if (p.v === 'kos') for (const x of g.tek!.predmeti) {
      if ((x.v !== 'pekac' && !(x.v === 'paket' && x.odprt)) || jeRoka(x.mesto) || x.mesto === 'robot' || this.zaprto(x.mesto)) continue; const v = this.pr.vidi.get(x.id); if (!v) continue; const k = this.kljuc(x.id).mesta;
      for (let i = 0; i < 6; i++) { if (x.v === 'paket') _v.set(0, 0.16, 0); else _v.set(((i % 3) - 1) * 0.11, 0.02, i < 3 ? -0.06 : 0.06); _v.applyMatrix4(v.koren.matrixWorld); const e = d() - (x.v === 'paket' ? 0.03 : 0); if (e >= naj) continue; const m = x.v + k[i]!; if (!g.na(m) && g.lahkoNa(p, m).ok) { naj = e; id = m; c.p.copy(_v); } }
    }
    if (!id) return null; c.id = id; c.r = p.v === 'dostava' ? 0.2 : p.v === 'pekac' ? 0.15 : p.v === 'skleda' || p.v === 'paket' ? 0.1 : jeVelik(p) ? 0.13 : 0.055; return c;
  }
  /** Mesto je naslednji korak recepta ali naročila (zelen obroč), ne samo prosto (rumen). */
  private jePrav(p: Predmet, id: string): boolean {
    const g = this.g(); if (p.v === 'sestavina' || p.v === 'okras' || p.v === 'paket') return true; if (p.v === 'dostava') return id === 'razklad.0'; if (p.v === 'skleda') return id === (p.zmes ? 'skleda.testo' : 'skleda.mesalnik');
    if (p.v === 'pekac') { const v = g.vsebina(p); return v.some((x) => korakKosa(x)?.op === 'peci') ? id.startsWith('pekac.pecica') : v.some(jeKoncan) && id === 'pekac.vitrina'; }
    if (p.v !== 'kos') return false; if (jeKoncan(p)) return id.startsWith('prodaja.') || id.startsWith('paket:') ? !!g.gostPriPultu()?.narocilo?.vrstice.some((x) => x.izdelek === p.ref) : id.startsWith('vitrina.');
    const k = korakKosa(p); if (!k) return false; if (k.op === 'peci' && k.postaja === 'pecica') return id.startsWith('pekac:'); return (MESTO.get(id)?.postaja ?? 'testo') === k.postaja;
  }
  private ciljSestavine(p: Predmet, r: StanjeRoke, poz: Vector3): { id: string; p: Vector3; r: number } | null {
    const g = this.g(), blizu = (o: Object3D, d: number, dy = 0): boolean => { o.getWorldPosition(_v); _v.y += dy; return Math.hypot(_v.x - poz.x, _v.z - poz.z) < d && poz.y > _v.y - 0.08 && poz.y < _v.y + 0.4; };
    if (p.v === 'sestavina') {
      const sv = this.pr.vidi.get(g.skleda.id); if (sv && g.skleda.mesto !== rokaIgralca(this.igralec, r.stran) && blizu(sv.koren, 0.17, 0.08)) return { id: 'skleda', p: _v.clone(), r: 0.1 };
      if (p.ref === 'pomaranca') { const s = g.tek!.predmeti.find((x) => x.ref === 'sok' && x.mesto.startsWith('pijace.') && korakKosa(x)?.op === 'stisni'); if (s && blizu(this.z.ozemalnik.koren, 0.16, 0.1)) return { id: `kos:${s.id}`, p: _v.clone(), r: 0.07 }; }
    }
    let naj = 0.17, n: { id: string; p: Vector3; r: number } | null = null;
    for (const x of g.tek!.predmeti) {
      if (x.v !== 'kos' || jeRoka(x.mesto)) continue; const k = korakKosa(x);
      const ok = p.v === 'okras' ? x.ref === 'torta' && x.mesto === 'stojalo.0' : (k?.sestavina === p.ref && g.postajaKosa(x) === k.postaja) || (p.ref === 'limona' && x.ref === 'caj' && jeKoncan(x));
      if (!ok) continue; const v = this.pr.vidi.get(x.id); if (!v) continue; v.koren.getWorldPosition(_v); _v.y += 0.03;
      const d = Math.hypot(_v.x - poz.x, _v.z - poz.z) - (jeVelik(x) || x.ref === 'torta' ? 0.09 : 0); if (d < naj && poz.y < _v.y + 0.4) { naj = d; n = { id: `kos:${x.id}`, p: _v.clone(), r: jeVelik(x) ? 0.14 : x.ref === 'torta' ? 0.1 : 0.06 }; }
    }
    return n;
  }

  private odlozi(r: StanjeRoke, p: Predmet, m: { id: string; p: Vector3 } | null, poz: Vector3): void {
    const s = r.stran, g = this.g(); this.obroci[s].visible = false; const nadKosem = KOSI.some((k) => Math.hypot(k.x - poz.x, k.z - poz.z) < DOSEG_KOSA), c = m || nadKosem ? null : this.prostaLega(p, s);
    if (c && g.poloti(s, c.id).ok) { this.od.zvok('odlozi', poz); this.od.tresljaj(s, 0.2, 20); return; }
    if (p.v === 'orodje') { g.varnoOdlozi(s); this.od.zvok('odlozi', poz, 0.7); return; }
    // koš: šteje samo nad obročem (r = 0,147 m), sicer bi krof ob desnem robu cvrtnika (0,18 m stran) pristal v smeteh
    for (const k of KOSI) { const dk = Math.hypot(k.x - poz.x, k.z - poz.z); if (dk < DOSEG_KOSA && !(m && Math.hypot(m.p.x - poz.x, m.p.z - poz.z) < dk) && poz.y > this.z.okvirji.pulti.position.y - 0.25) { const i = g.vKos(s); if (i.ok) { this.od.zvok('kos', poz); this.od.tresljaj(s, 0.3, 40); } if (g.vRoki(s)) g.varnoOdlozi(s); return; } }
    if (p.v === 'sestavina' || p.v === 'okras') {
      if (m) {
        const i = m.id === 'skleda' ? g.dodajVSkledo(s) : p.v === 'okras' ? this.okrasPolozi(s, Number(m.id.slice(4)), p.ref as VrstaOkrasa, poz) : g.uporabiSestavino(s, Number(m.id.slice(4)));
        if (i.ok) { this.od.tresljaj(s, 0.25, 25); if (m.id !== 'skleda') this.od.zvok('sestavina', poz); if (g.vRoki(s)) g.varnoOdlozi(s); return; } this.zavrni(r, i);
      }
      // nazaj v posodo ali na tla
      if (this.nadPultom(poz)) g.varnoOdlozi(s); else g.spusti(s, [poz.x, 0, poz.z]); return;
    }
    if (m) { const i = g.poloti(s, m.id); if (i.ok) { if (m.id.startsWith('ponev.')) this.obNapravi?.('ponev'); this.od.zvok('odlozi', poz); if (this.prav[s]) this.od.delci('iskre', m.p, 0.25); this.od.tresljaj(s, this.prav[s] ? 0.45 : 0.2, this.prav[s] ? 40 : 20); return; } this.zavrni(r, i); }
    // nad pultom ga nežno odloži na najbližje primerno mesto iste postaje
    if (this.nadPultom(poz)) { const b = this.vPblizini(p, poz); if (b) { const i = g.poloti(s, b); if (i.ok) { this.od.zvok('odlozi', poz); return; } } this.razlogMesta(r, p, poz); this.od.zvok('odlozi', poz, 0.6); g.varnoOdlozi(s); return; } // ne pade skozi ploščo: vrne se na zadnje varno mesto
    g.spusti(s, [Math.max(-3.8, Math.min(3.8, poz.x)), 0, Math.max(-3.4, Math.min(2.2, poz.z))]);
  }
  private nadPultom(p: Vector3): boolean { const h = this.z.okvirji.pulti.position.y; return p.y > h - 0.06 && p.y < h + 0.8 && PLOSCE.some((x) => p.x > x.x0 - 0.06 && p.x < x.x1 + 0.06 && p.z > x.z0 - 0.1 && p.z < x.z1 + 0.1); }
  private vPblizini(p: Predmet, poz: Vector3): string | null { let naj = 0.5, id: string | null = null; const g = this.g(); const kand = mesta.map((m) => m.id); if (p.v === 'kos') for (const x of g.tek!.predmeti) if (x.v === 'pekac' && x.mesto.startsWith('pekac.')) for (let i = 0; i < 6; i++) kand.push(`pekac:${x.id}/${i}`); for (const m of kand) { this.svetMesta(m, _v); const d = _v.distanceTo(poz); if (d < naj && !g.na(m) && g.lahkoNa(p, m).ok) { naj = d; id = m; } } return id; }
  /** Pove, zakaj predmet ne gre na najbližje mesto. */
  private razlogMesta(r: StanjeRoke, p: Predmet, poz: Vector3): void { let naj = 0.25, b = ''; const g = this.g(); for (const m of mesta) { this.svetMesta(m.id, _v); const d = _v.distanceTo(poz); if (d < naj) { const i = g.lahkoNa(p, m.id); if (!i.ok) { naj = d; b = i.razlog!; } } } if (b) this.povejBesedilo(r, b); }

  private pokaziObroc(s: Roka, p: Vector3 | null, r: number): void { const o = this.obroci[s]; o.visible = !!p; if (p) { o.material = snovObroca(this.prav[s]); o.position.set(p.x, p.y + 0.006, p.z); const k = r * (1 + Math.sin(this.t * 7) * 0.06); o.scale.set(k, 1, k); } }

  /* ---------- sprožilec s predmetom ---------- */

  private sprozilecZPredmetom(r: StanjeRoke, p: Predmet, m: { id: string } | null): void {
    const g = this.g();
    if (p.v === 'pekac') { this.sproziPekac(r.stran, p); return; }
    if (p.v === 'paket') { if (m && g.poloti(r.stran, m.id).ok) this.sproziPaket(p); return; }
    // z zasedeno roko še vedno zaženeš napravo pred sabo
    const x = this.najblizja(r, 'sprozi', 0.03); if (x && x.vrsta === 'naprava') { const i = this.sprozi(x, r.stran); if (i.ok) this.od.tresljaj(r.stran, 0.3, 25); }
  }
  /** Sprožilec na pekaču ob vitrini: končane izdelke zloži na police. */
  private sproziPekac(s: Roka, p: Predmet): Izid {
    const g = this.g(), v = this.pr.vidi.get(p.id); if (!v) return { ok: false }; v.koren.getWorldPosition(_v); this.z.okvirji.svet('vitrina', [0, 0, 0], _w);
    if (_v.distanceTo(_w) > 1.1 || (p.mesto.startsWith('pekac.') && p.mesto !== 'pekac.vitrina')) return { ok: false, razlog: besedila.interakcija.pekacOdnesiKVitrini };
    const i = g.zloziVVitrino(p.id); if (i.zlozenih) { this.od.zvok('odlozi', _v); this.od.tresljaj(s, 0.3, 40); }
    const e: Izid = i.zlozenih ? { ok: true } : { ok: false, razlog: i.ostalo ? besedila.interakcija.vitrinaJePolna : besedila.interakcija.naPekacuNiKoncanihIzdelkov }; if (i.ostalo) this.povejBesedilo(this.v[s], besedila.interakcija.vitrinaJePolna); return e;
  }
  private sproziPaket(p: Predmet): Izid {
    const g = this.g(); if (!p.odprt) return g.preklopiPaket(p.id);
    // v odprt paket spravi, kar je na pladnju in še sodi noter; več paketov: vsakemu enak delež
    const n = g.gostPriPultu()?.narocilo, naPladnju = g.ponudba().odprto.filter((x) => !jePijaca(x.ref as IzdelekId)).length;
    if (naPladnju && !(n && n.paketov > 1)) return g.zapakiraj(p.id);
    if (naPladnju && n) { const praznih = Math.max(1, n.paketov - g.ponudba().paketi.filter((x) => x.vsebina.length && x.paket.id !== p.id).length); return g.zapakiraj(p.id, Math.max(1, Math.ceil(naPladnju / praznih))); }
    return g.preklopiPaket(p.id);
  }

  /* ---------- blagajna ---------- */

  private blagajna(): Izid {
    if (this.gumbZapora > 0) return { ok: false }; this.gumbZapora = 0.45; this.z.blagajna.pritisk = 1; setTimeout(() => { this.z.blagajna.pritisk = 0; }, 160);
    this.z.blagajna.gumb.getWorldPosition(_v); this.od.zvok('gumb', _v); return this.g().placaj();
  }
  /** Gumb lahko pritisneš tudi samo z dlanjo ali kazalcem. */
  private pritiskBlagajne(r: StanjeRoke): void {
    this.z.blagajna.gumb.getWorldPosition(_v); const noter = r.konica.distanceTo(_v) < 0.06 || r.p.distanceTo(_v) < 0.055;
    if (noter && !this.poke[r.stran] && r.hitrost.y < -0.05 && !this.g().vRoki(r.stran)) { if (this.blagajna().ok) this.od.tresljaj(r.stran, 0.6, 60); else this.od.tresljaj(r.stran, 0.3, 30); }
    this.poke[r.stran] = noter;
  }

  /* ---------- kretnje ---------- */

  private kretnja(s: Roka, id: number): Kretnja { const m = this.kretnje[s]; let k = m.get(id); if (!k) { if (m.size > 40) m.clear(); k = new Kretnja(); m.set(id, k); } return k; }
  private polmer(p: Predmet): number { return p.v === 'kos' && jeVelik(p) ? 0.2 : p.ref === 'torta' ? 0.11 : /^(kruh|pica|pita|burek)$/.test(p.ref) ? 0.085 : 0.065; }

  /** Kretnja z golo dlanjo nad kosom, ki čaka na tako opravilo. */
  private gola(r: StanjeRoke, dt: number): void { for (const p of this.g().tek!.predmeti) { const k = korakKosa(p); if (!k || k.orodje || k.sestavina || k.op === 'peci' || k.op === 'okrasi' || k.op === 'odstrani' || (k.op === 'nalij')) continue; if (this.g().postajaKosa(p) !== k.postaja) continue; _l.set(0, -0.03, -0.06).applyQuaternion(r.q).add(r.p); if (this.delaj(r, p, _l, dt, 0)) break; } }
  private orodje(r: StanjeRoke, o: Predmet, dt: number): void {
    const g = this.g(), id = o.ref as OrodjeId, kon = konicaOrodja(id), v = this.pr.vidi.get(o.id)!; v.koren.updateWorldMatrix(true, false); _l.set(...kon).applyMatrix4(v.koren.matrixWorld);
    if (id === 'valjar') v.koren.getWorldPosition(_l);
    if (id === 'kremavrecka' || id === 'posipalnik') { this.okrasuj(r, o, _l.clone(), dt); return; }
    let najP: Predmet | null = null, naj = Infinity;
    for (const p of g.tek!.predmeti) {
      const k = korakKosa(p), sendvic = id === 'noz' && p.ref === 'zemlja' && jeKoncan(p) && p.mesto.startsWith('deska.') && g.odklenjeni().includes('sendvic');
      if (!sendvic && (!k || k.orodje !== id || g.postajaKosa(p) !== k.postaja)) continue;
      const w = this.pr.vidi.get(p.id); if (!w) continue; w.koren.getWorldPosition(_w); const d = _w.distanceTo(_l); if (d < naj) { naj = d; najP = p; }
    }
    if (najP) this.delaj(r, najP, _l, dt, 0, korakKosa(najP) ? undefined : 'zarezi');
    // napačno orodje: nežna razlaga, ko igralec z njim vztraja nad kosom
    else if (r.sprozilecPritisk) for (const p of g.tek!.predmeti) { const k = korakKosa(p), w = this.pr.vidi.get(p.id); if (k && w && w.koren.getWorldPosition(_w).distanceTo(_l) < 0.16) { this.povejBesedilo(r, k.opis); break; } }
  }
  private sestavina(r: StanjeRoke, s: Predmet, dt: number): void {
    const g = this.g(), v = this.pr.vidi.get(s.id)!; v.koren.getWorldPosition(_l); const nagib = Math.acos(Math.max(-1, Math.min(1, _v.set(0, 1, 0).applyQuaternion(r.q).y)));
    for (const p of g.tek!.predmeti) {
      const k = korakKosa(p); if (!k || k.sestavina !== s.ref || (k.op !== 'namazi' && k.op !== 'nalij') || g.postajaKosa(p) !== k.postaja) continue;
      if (this.delaj(r, p, _l, dt, nagib, undefined, s)) return;
    }
  }
  private delaj(r: StanjeRoke, p: Predmet, tocka: Vector3, dt: number, nagib: number, op = korakKosa(p)?.op, sest?: Predmet): boolean {
    const g = this.g(), k = korakKosa(p), v = this.pr.vidi.get(p.id); if (!op || !v) return false; v.koren.getWorldPosition(_w); _w.y += Math.max(0.015, Math.min(0.09, v.vis * 0.75)); // delovna točka je tik pod vrhom kosa
    const h = this.vhod; h.x = tocka.x; h.y = tocka.y; h.z = tocka.z; h.kx = _w.x; h.ky = _w.y; h.kz = _w.z; h.r = this.polmer(p); h.sprozilec = r.sprozilec; h.dt = dt; h.nagib = nagib; const e = this.kretnja(r.stran, p.id).posodobi(op, h); if (e <= 0) return false;
    const prej = `${p.korak}`, na = _w.clone();
    const i = sest ? g.uporabiSestavino(r.stran, p.id, e) : g.delaj(p.id, op, k?.orodje ? { orodje: k.orodje } : op === 'zarezi' ? { orodje: 'noz' } : {}, e);
    if (i.ok) { this.zvokDela(op, na, r.stran); if (`${g.predmet(p.id)?.korak}` !== prej) this.od.tresljaj(r.stran, 0.5, 45); }
    return i.ok;
  }
  private zvokDela(op: string, na: Vector3, s: Roka): void {
    const z = ({ gneti: 'gneti', oblikuj: 'oblikuj', zarezi: 'rez', razdeli: 'rez', narezi: 'rez', izrezi: 'rez', razvaljaj: 'valjar', namazi: 'namazi', zvij: 'zvij', polz: 'zvij', vrv: 'oblikuj', prekrizaj: 'zvij', raztegni: 'gneti', napolni: 'napolni', posuj: 'posip', obrni: 'obrni', prepogni: 'zvij', nalij: 'tekocina', mesaj: 'tekocina', odstrani: 'sestavina', stisni: 'stisni', pokrij: 'odlozi', zavij: 'pakiranje' } as Record<string, Ucinek>)[op]; if (!z) return;
    const zad = this.zadnjiZvok.get(z) ?? -9; if (this.t - zad < 0.17) return; this.zadnjiZvok.set(z, this.t); this.od.zvok(z, na, 0.8); this.od.tresljaj(s, 0.12, 15);
    if (/gneti|oblikuj|razvaljaj|razdeli|vrv/.test(op)) this.od.delci('moka', na, 0.35);
  }

  /* ---------- okraševanje ---------- */

  private naTorti(p: Vector3): { id: number; kot: number; r: number; visina: number } | null {
    const t = this.g().na('stojalo.0'); if (t?.ref !== 'torta') return null; this.z.stojalo.plosca.updateWorldMatrix(true, false); _w.copy(p); this.z.stojalo.plosca.worldToLocal(_w);
    return { id: t.id, kot: Math.atan2(_w.x, _w.z), r: Math.hypot(_w.x, _w.z) / TORTA_R, visina: _w.y };
  }
  private okrasPolozi(s: Roka, id: number, v: VrstaOkrasa, poz: Vector3): Izid { const n = this.naTorti(poz); return n ? this.g().okrasi(id, { v, kot: n.kot, r: Math.min(0.92, n.r) }, s) : { ok: false, razlog: besedila.interakcija.tortoPostaviNaVrtljivoStojalo }; }
  private okrasuj(r: StanjeRoke, o: Predmet, konica: Vector3, dt: number): void {
    const n = this.naTorti(konica), k = this.krema[r.stran]; k.t += dt; if (!n) { if (r.sprozilecPritisk) this.povejBesedilo(r, besedila.interakcija.biskvitPostaviNaVrtljivoStojalo); return; }
    const krema = o.ref === 'kremavrecka', blizu = krema ? n.r < 1.08 && n.visina < 0.15 && n.visina > 0.02 : n.r < 1.2 && n.visina < 0.35; if (!blizu) return;
    const strese = !krema && r.hitrost.length() > 0.35; if (!r.sprozilec && !strese) { k.p.set(9, 9, 9); return; }
    // krema sledi poti konice: nova vrtnica vsakih ~2,2 cm (v okviru torte, zato deluje tudi vrtenje podstavka)
    _v.set(n.r * Math.cos(n.kot), 0, n.r * Math.sin(n.kot)); if (krema ? _v.distanceTo(k.p) < 0.24 : k.t < 0.13) return; k.t = 0; k.p.copy(_v);
    const i = this.g().okrasi(n.id, krema ? { v: 'krema', kot: n.kot, r: Math.min(0.9, n.r), b: (o.barva ?? 'vanilija') as BarvaKreme } : { v: 'posip', kot: n.kot + (Math.random() - 0.5) * 0.5, r: Math.min(0.85, n.r * (0.7 + Math.random() * 0.5)) });
    if (i.ok) { this.od.zvok(krema ? 'namazi' : 'posip', konica, 0.6); this.od.tresljaj(r.stran, 0.15, 18); } else if (r.sprozilecPritisk || this.t - this.zadnjeSporocilo > 3) this.zavrni(r, i);
  }
  private kotOkoliStojala(p: Vector3): number { this.z.stojalo.koren.getWorldPosition(_w); return -Math.atan2(p.z - _w.z, p.x - _w.x); }
  /** Razveljavi zadnji okras ali zadnjo sestavino v skledi (tipka B ali gumb ob postaji). */
  razveljavi(postaja: string): Izid { const g = this.g(), t = g.na('stojalo.0'); return postaja === 'okras' && t ? g.razveljaviOkras(t.id) : postaja === 'pijace' ? g.razveljaviPijaco() : g.odvzemiZadnjo(); }

  private natocaj(r: StanjeRoke, dt: number): void {
    const id = this.natakam[r.stran]; if (id === null) return; const g = this.g();
    if (r.sprozilec) { if (g.natoci(id, dt * 0.4).ok) this.zvokDela('nalij', this.z.ozemalnik.koren.getWorldPosition(_w), r.stran); else this.natakam[r.stran] = null; }
    else { this.natakam[r.stran] = null; const i = g.koncajNatakanje(id); if (!i.ok) this.zavrni(r, i); }
  }

  /* ---------- sporočila ---------- */

  private povej(r: Roka, i: Izid): Izid { if (!i.ok) this.zavrni(this.v[r], i); return i.ok ? i : { ok: false }; }
  private zavrni(r: StanjeRoke, i: Izid): void { if (i.razlog) { this.povejBesedilo(r, i.razlog); this.od.zvok('napaka', r.p, 0.5); } }
  private povejBesedilo(r: StanjeRoke, b: string): void { if (this.t - this.zadnjeSporocilo < 0.6) return; this.zadnjeSporocilo = this.t; this.od.sporocilo(zacetnica(b), r.p); }
}
