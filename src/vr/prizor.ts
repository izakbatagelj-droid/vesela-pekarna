import { Group, Matrix4, Mesh, Vector3, type BufferGeometry, type Material, type Object3D, type WebGLRenderer, type Scene } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Igra } from '../core/igra';
import { korakKosa } from '../core/igra';
import type { IzdelekId, SestavinaId } from '../core/tipi';
import { DRUGI_VIRI, NADEVNA_MESTA, NAPRAVE, VIRI, type T3 } from '../data/postavitev';
import { RECEPTI } from '../data/recepti';
import * as H from '../view/hrana';
import { Osvetlitev } from '../view/kit/svetloba';
import * as N from '../view/naprave';
import { MESTO_LUTKE, Okolje, talniCilji, type Videz } from '../view/okolje';
import { Drobtincek } from '../view/liki';
import { PLAST_SKRITA as PLAST_OBROBE } from './mirujoci';
import { Okvirji, type ImePostaje } from './okvir';
import { Izrez, meritveRazreza, razrezi, razstavi } from './razrez';
import { PrikazZaloge } from './zaloga';
import { Povrsine } from './povrsine';
import { besedila } from '../data/besedila';

export interface Vir { vrsta: 'sestavina' | 'okras' | 'posoda' | 'embalaza'; id: string; postaja: ImePostaje; na: T3; koren: Object3D }
const DESKE = ['deska.velika', 'deska.0', 'deska.1', 'deska.2', 'deska.3', 'deska.4', 'deska.5'] as const;
const NAPISI = { prazno: besedila.prizor.prazno, surovo: besedila.prizor.surovo, pece: besedila.prizor.peceSe, peceno: besedila.prizor.peceno, zazgano: besedila.prizor.zazgano } as const;
const POTI_ROBOTA: Record<string, readonly [number, number]> = { 'pekac.testo': [1.75, 1.35], 'pekac.stedilnik': [-3.0, 1.35], 'pekac.vitrina': [-0.4, 0.15] };
const IMENA_PECIC = ['pecica1', 'pecica2', 'pecica3'] as const;
const DOM_ROBOTA = { x: -2.35, z: 0.88, yaw: 0.9 };

/** Statični in polstatični del pekarne: prostor, naprave, viri, robot. Bere stanje igre, ničesar ne spreminja. */
export class Prizor {
  readonly koren = new Group();
  readonly okvirji = new Okvirji();
  readonly okolje: Okolje; readonly svetloba: Osvetlitev;
  readonly mesalnik = new N.Mesalnik(); readonly pecice = [new N.Pecica(), new N.Pecica(), new N.Pecica()] as const;
  readonly cvrtnik = new N.Cvrtnik(); readonly ponev = new N.Ponev(); readonly vafelj = new N.PekacZaVaflje();
  readonly blagajna = new N.Blagajna(); readonly kovancnik = new N.Kovancnik(); readonly vitrina = new N.Vitrina();
  readonly stojalo = new N.Stojalo(); readonly ozemalnik = new N.Ozemalnik(); readonly ura = N.ura(); readonly delci = new N.Delci();
  readonly robot = new Drobtincek(); readonly talni = talniCilji();
  /** Ravne površine za odlaganje; na novo jih prebere, ko se oprema ali višina pulta spremeni. */
  readonly povrsine = new Povrsine(); private kljucPovrsin = '';
  private osveziPovrsine(g: Igra): void {
    const k = `${this.okvirji.pulti.position.y}|${g.stPecic()}|${g.mestVitrine()}|${this.okolje.poglavje}|${this.kljuc}`; if (k === this.kljucPovrsin) return; this.kljucPovrsin = k;
    this.povrsine.zgradi([this.okolje.koren, this.okvirji.pulti], (o) => /^(ulica|strop|vrata|visece|predmet:|postaja:prag|lise|mirujoci)/.test(o.name));
  }
  readonly zaloga = new PrikazZaloge(); readonly tablicaDobave = new Group();
  readonly viri: Vir[] = []; readonly nadevi: Vir[] = [];
  private lutka: Object3D | null = null; private lutkaV = -1; private kljucNadevov = ''; private robotPot = 0; private kljuc = '';
  private poglavje = 0; private sence = 0; private doNadevov = 0;
  private readonly izrez: Izrez; private readonly mirni: Object3D[] = [];
  private readonly naprave: readonly N.Naprava[] = [this.mesalnik, ...this.pecice, this.cvrtnik, this.ponev, this.vafelj, this.blagajna, this.kovancnik, this.vitrina, this.stojalo, this.ozemalnik, this.ura];

  constructor(r: WebGLRenderer, scena: Scene) {
    this.izrez = new Izrez(r); this.koren.name = 'pekarna'; scena.add(this.koren);
    this.okolje = new Okolje(r); this.koren.add(this.okolje.koren, this.okvirji.pulti, this.delci.koren, this.robot.koren);
    this.svetloba = new Osvetlitev(r, scena, 5.2);
    const n = (k: keyof typeof NAPRAVE, m: N.Naprava): void => { const x = NAPRAVE[k]; m.koren.position.set(...(x.na as T3)); this.okvirji.na(x.postaja).add(m.koren); };
    n('mesalnik', this.mesalnik); n('pecica1', this.pecice[0]); n('pecica2', this.pecice[1]); n('pecica3', this.pecice[2]); n('cvrtnik', this.cvrtnik); n('ponev', this.ponev); n('vafelj', this.vafelj);
    n('blagajna', this.blagajna); n('kovancnik', this.kovancnik); n('stojalo', this.stojalo); n('ozemalnik', this.ozemalnik);
    const o = this.okvirji; o.na('vitrina').add(this.vitrina.koren); o.na('prodaja').add(N.pladenjProdaja()); o.na('testo').add(N.deska(), N.policaNadevov()); const kosi = razstavi(N.kosi()); o.pulti.add(kosi); this.mirni.push(kosi);
    const pred = N.odlagalnik('orodja'); pred.position.set(0.485, 0, -0.01); o.na('testo').add(pred); o.na('okras').add(N.odlagalnik('okras'));
    this.ura.koren.position.set(-0.4, 2.12, 2.37); this.ura.koren.rotation.y = Math.PI; this.koren.add(this.ura.koren);
    for (const t of this.talni) this.koren.add(t);
    const dodaj = (vrsta: Vir['vrsta'], id: string, postaja: ImePostaje, na: T3, m: Object3D): void => { m.position.set(...na); o.na(postaja).add(m); this.viri.push({ vrsta, id, postaja, na, koren: m }); };
    for (const v of VIRI) if (v.postaja !== 'testo') dodaj('sestavina', v.sestavina, v.postaja, v.na, H.posodaVira(v.sestavina));
    for (const v of DRUGI_VIRI) dodaj(v.id === 'vrecka' || v.id === 'skatla' ? 'embalaza' : v.postaja === 'okras' ? 'okras' : 'posoda', v.id, v.postaja, v.na, v.id === 'vrecka' || v.id === 'skatla' ? H.zlozenaEmbalaza(v.id) : v.postaja === 'okras' ? H.virOkrasa(v.id as 'jagoda') : H.posoda(v.id as 'skodelica'));
    const miza = N.mizaZaRazklad(); o.na('razklad').add(miza, this.tablicaDobave); this.tablicaDobave.position.set(0, 0.62, -0.29); this.koren.add(this.zaloga.koren);
    this.zlijVire(); this.razrezi();
    this.robot.koren.position.set(DOM_ROBOTA.x, 0, DOM_ROBOTA.z); this.robot.koren.rotation.y = DOM_ROBOTA.yaw;
  }

  /**
   * Stalne posode izrišemo združene po postaji in materialu (~30 mrež manj). Posamezni modeli ostanejo v prizoru
   * na nevidni plasti, ker jih potrebujeta obroba in prijem.
   */
  private zlijVire(): void {
    const skupine = new Map<string, { stars: Object3D; snov: Material; g: BufferGeometry[]; red: number }>();
    for (const v of this.viri) {
      v.koren.updateMatrix(); v.koren.traverse((o) => {
        const m = o as Mesh; if (!m.isMesh) return; const M = new Matrix4(); for (let x: Object3D | null = m; x && x !== v.koren.parent; x = x.parent) { x.updateMatrix(); M.premultiply(x.matrix); }
        const snov = m.material as Material, k = `${v.postaja}|${snov.uuid}`; let s = skupine.get(k); if (!s) { s = { stars: v.koren.parent!, snov, g: [], red: m.renderOrder }; skupine.set(k, s); } s.g.push(m.geometry.clone().applyMatrix4(M)); m.layers.set(PLAST_OBROBE);
      });
    }
    for (const s of skupine.values()) { const g = mergeGeometries(s.g, false); if (!g) throw new Error('Posod ni mogoče združiti.'); const m = new Mesh(g, s.snov); m.name = 'viri'; m.renderOrder = s.red; m.receiveShadow = m.castShadow = !s.snov.transparent; s.stars.add(m); this.mirni.push(m); for (const x of s.g) x.dispose(); }
  }

  /** Trajanje zadnje priprave stalnih mrež v ms (za meritve). */
  casRazreza = 0;
  private razrezi(): void { razrezi(this.okolje.koren); this.casRazreza = meritveRazreza.ms; this.izrez.popisi([this.okolje.koren, ...this.mirni]); }
  visina(h: number): void { this.okolje.nastaviVisino(h); this.okvirji.visina(h); this.izrez.popisi([this.okolje.koren, ...this.mirni]); this.sence = 0.05; }
  nastaviPoglavje(p: 1 | 2 | 3 | 4 | 5): void { if (p === this.poglavje) return; this.poglavje = p; this.okolje.nastaviPoglavje(p); this.razrezi(); this.svetloba.uporabi(this.okolje.podoba, [0, 0.6, -0.4]); this.sence = 0.05; }
  videz(v: Videz & { predpasnik: number }): void {
    const k = JSON.stringify(v); if (k === this.kljuc) return; this.kljuc = k; this.okolje.nastaviVidez(v); this.razrezi();
    if (v.predpasnik !== this.lutkaV) { this.lutka?.removeFromParent(); this.lutka = N.lutkaPredpasnika(v.predpasnik as 0); this.lutka.position.set(MESTO_LUTKE[0], MESTO_LUTKE[1], MESTO_LUTKE[2]); this.lutka.rotation.y = MESTO_LUTKE[3]; this.koren.add(this.lutka); this.lutkaV = v.predpasnik; }
    this.sence = 0.05;
  }

  /** Recept, ki odloča o posodicah nad desko: kos na deski, nato zmes v skledi, nato naročilo. */
  receptPriDeski(g: Igra): IzdelekId | null {
    for (const m of DESKE) { const p = g.na(m); if (p && korakKosa(p)) return p.ref as IzdelekId; if (p?.ref === 'zemlja' && g.potrebe().some((x) => x.izdelek === 'sendvic')) return 'sendvic'; }
    const t = g.na('pekac.testo'); if (t) for (const p of g.vsebina(t)) if (korakKosa(p)?.sestavina) return p.ref as IzdelekId;
    return g.aktivniRecept();
  }
  private osveziNadeve(g: Igra): void {
    const r = this.receptPriDeski(g), s = r ? [...new Set(RECEPTI[r].koraki.filter((k) => k.postaja === 'testo' && k.sestavina).map((k) => k.sestavina!))] : [];
    const k = s.join(); if (k === this.kljucNadevov) return; this.kljucNadevov = k;
    for (const v of this.nadevi) v.koren.removeFromParent(); this.nadevi.length = 0;
    s.slice(0, 4).forEach((x: SestavinaId, i) => { const na = NADEVNA_MESTA[s.length <= 2 ? i + 1 : i]!, m = H.posodaVira(x); m.position.set(...na); m.scale.setScalar(0.3); this.okvirji.na('testo').add(m); this.nadevi.push({ vrsta: 'sestavina', id: x, postaja: 'testo', na, koren: m }); });
  }

  /** Kam gre odpakirana sestavina: v svojo posodo, nadevi pa na poličko nad desko. */
  mestoVira(s: SestavinaId, ven: Vector3): Vector3 { const x = [...this.viri, ...this.nadevi].find((v) => v.id === s); if (x) x.koren.getWorldPosition(ven); else this.okvirji.svet('testo', [0, 0.1, -0.255], ven); ven.y += 0.06; return ven; }

  posodobi(g: Igra, dt: number, t: number, glava = this._a): void {
    const tk = g.tek; const tece = g.premor ? 0 : dt;
    this.okolje.dostava(tece, t, tk?.kombi ? tk.kombi.cez : null, g.kombiPredVrati); this.zaloga.posodobi(g, [this.viri, this.nadevi], glava, dt);
    this.okolje.posodobi(dt, t); this.delci.posodobi(dt);
    for (const v of this.nadevi) if (v.koren.scale.x < 1) v.koren.scale.setScalar(Math.min(1, v.koren.scale.x + dt * 5));
    const st = g.stPecic(); this.pecice.forEach((p, i) => { p.koren.visible = i < st; });
    this.vitrina.razsiritev = Math.min(2, (g.mestVitrine() - 12) / 6) as 0;
    this.okolje.nastaviNaprave(st, this.vitrina.razsiritev);
    this.robot.koren.visible = g.imaRobota();
    this.doNadevov -= dt;
    if (tk) {
      if (this.doNadevov <= 0) { this.doNadevov = 0.1; this.osveziNadeve(g); } this.mesalnik.deluje = tk.mesalnik.deluje; this.mesalnik.pritisk = tk.mesalnik.deluje ? 1 : 0;
      this.pecice.forEach((p, i) => { const s = g.stanjeNaprave(IMENA_PECIC[i]!); p.odprta = tk.pecice[i]!.odprta ? 1 : 0; p.greje = s.stanje === 'pece' || (s.stanje === 'peceno' && !tk.pecice[i]!.odprta); this.napis(p, s); });
      const c = g.stanjeNaprave('cvrtnik'), v = g.stanjeNaprave('vafelj'), pn = g.stanjeNaprave('ponev');
      this.cvrtnik.zaprt = tk.cvrtnikZaprt ? 1 : 0; this.cvrtnik.cvre = c.stanje === 'pece'; this.napis(this.cvrtnik, c);
      this.vafelj.zaprt = tk.vafeljZaprt ? 1 : 0; this.vafelj.greje = v.stanje === 'pece'; this.napis(this.vafelj, v);
      this.ponev.greje = pn.stanje === 'pece'; this.napis(this.ponev, pn);
      this.ura.cas(tk.nacin === 'zgodba' ? tk.cas / tk.trajanje : 0.3); this.kovancnik.stevilo = Math.min(12, Math.ceil(tk.stat.zasluzek / 8));
      this.vodiRobota(g, dt);
    }
    for (const n of this.naprave) if (n.koren.visible) n.posodobi(dt, t);
    if (tk) this.osveziPovrsine(g);
    if (this.sence > 0) { this.sence -= dt; if (this.sence <= 0) this.svetloba.osveziSence(); }
    this.izrez.posodobi();
  }
  osveziSence(cez = 0.6): void { this.sence = Math.max(this.sence, cez); }
  private napis(n: { napis(s: N.StanjeNapisa, b: string, d: number): void }, s: ReturnType<Igra['stanjeNaprave']>): void {
    n.napis(s.stanje, NAPISI[s.stanje], s.delez);
  }

  private _a = new Vector3(); private _b = new Vector3();
  private vodiRobota(g: Igra, dt: number): void {
    const r = g.tek!.robot, k = this.robot.koren; let x = DOM_ROBOTA.x, z = DOM_ROBOTA.z, yaw = DOM_ROBOTA.yaw;
    if (r.stanje === 'pobira') { this.tockaPekaca(r.izvor); x = this._a.x; z = this._a.z; } else if (r.stanje === 'vozi' || r.stanje === 'caka') { x = -1.4; z = 0.55; yaw = Math.PI; } else if (r.stanje === 'vraca') { this.tockaPekaca(r.izvor); x = this._a.x; z = this._a.z; }
    this._b.set(x - k.position.x, 0, z - k.position.z); const d = this._b.length(), h = Math.min(d, dt * 1.9);
    if (d > 0.02) { k.position.addScaledVector(this._b, h / d); yaw = Math.atan2(this._b.x, this._b.z); }
    let dy = yaw - k.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); k.rotation.y += dy * Math.min(1, dt * 6);
    this.robot.vozi = d > 0.05 ? 1 : 0; this.robot.dvignjen = r.stanje === 'miruje' ? 0 : 1; this.robot.izraz(r.stanje === 'caka' ? 'caka' : r.stanje === 'miruje' ? 'vesel' : 'dela');
    this.robotPot += h; this.robot.posodobi(dt, performance.now() / 1000);
  }
  private tockaPekaca(m: string): void { const p = POTI_ROBOTA[m] ?? [0.4, 1.3]; this._a.set(p[0], 0, p[1]); }
}
