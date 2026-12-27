/**
 * Okolje pekarne: soba, pohištvo, videzi, ulica petih poglavij in podobe svetlobe.
 * Vse mreže so združene po materialu; premikajo se le vrata, zvonček, izvesek, viseče rastline in deli ulice.
 */
import { AdditiveBlending, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, type Material, type WebGLRenderer } from 'three';
import { NAPRAVE, OKVIRJI, SOBA, VISINA_PULTA, VITRINA, VRATA } from '../../data/postavitev';
import { Gradnik } from '../kit/geo';
import { platno, snov, snovDodatna, snovSence, vTeksturo, type SnovId } from '../kit/snovi';
import type { PodobaSvetlobe } from '../kit/svetloba';
import { snovAtlasa } from './atlas';
import { CAS } from './kulisa';
import { brezHrbtov, Kup, potemni, Zastrtost } from './pomoc';
import { DEBELINA, izvesek, luci, omarice, oprema, rastline, visecaRastlina, vrhovi } from './pohistvo';
import { Zbir } from './rastline';
import { LISE, PODOBE, sezona } from './sezona';
import { krilo, okvirji, stene, strop, tla, zvoncek } from './soba';
import { ulica, type Poglavje, type Ulica } from './ulica';
import { VIDEZ_0, type Videz, type VidezKljuc } from './videz';

export { IMENA_VIDEZA, VIDEZ_0, type Videz, type VidezKljuc } from './videz';
export { talniCilji } from './pohistvo';
export { PODOBE } from './sezona';
export type { Poglavje } from './ulica';

export type Lega = [x: number, y: number, z: number, yaw: number];
/** Prosto mesto v shrambi za lutko s predpasnikom (tla). */
export const MESTO_LUTKE: Lega = [3.7, 0, 1.72, (-3 * Math.PI) / 4];

const naKupu = (g: BufferGeometry, m: Material, ime: string, senca = true, prejema = true): Mesh => { const x = new Mesh(g, m); x.name = ime; x.castShadow = senca; x.receiveShadow = prejema; return x; };

/** Strop je neosvetljen: pod seboj ima le tla, zato bi bil sicer pretemen. */
const snovStropa = (): MeshBasicMaterial => snovDodatna('strop', () => new MeshBasicMaterial({ vertexColors: true })) as MeshBasicMaterial;

/* ---------- svetlobne lise ---------- */
const snovLis = (vrsta: 'okna' | 'luci'): MeshBasicMaterial => snovDodatna(`lise-${vrsta}`, () => {
  const [c, g] = platno(256, 256); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  if (vrsta === 'okna') { // lok s prečko in sencami listov
    g.filter = 'blur(13px)'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(46, 216); g.lineTo(46, 124); g.arc(128, 124, 82, Math.PI, 0); g.lineTo(210, 216); g.fill(); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 100, 256, 10); g.fillRect(124, 0, 8, 256);
    g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.42)'; for (const [x, y, r] of [[60, 60, 16], [84, 44, 20], [108, 62, 14], [196, 150, 15], [210, 180, 20], [180, 172, 12]] as const) { g.beginPath(); g.ellipse(x, y, r, r * 0.6, x, 0, 7); g.fill(); }
  } else { const l = g.createRadialGradient(128, 128, 0, 128, 128, 124); l.addColorStop(0, '#fff'); l.addColorStop(0.5, '#777'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); }
  return new MeshBasicMaterial({ map: vTeksturo(c), transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
}) as MeshBasicMaterial;
const UV4 = [[0, 0], [1, 0], [1, 1], [0, 1]] as const;
/** Poševna lisa na vodoravni ploskvi. */
function lisa(k: Kup, x: number, z: number, y: number, w: number, d: number, posev: number): void { k.stiri([x, y, z + d], [x + w, y, z + d], [x + w + posev, y, z], [x + posev, y, z], [0, 1, 0], UV4, 0x7c7c7c); }
/** Lisa, obrezana na pravokotnik plošče: pas, ki teče čez pult. */
function pas(k: Kup, x: number, z0: number, z1: number, y: number, w: number, posev: number, v0: number, v1: number): void { k.stiri([x, y, z1], [x + w, y, z1], [x + w + posev, y, z0], [x + posev, y, z0], [0, 1, 0], [[0, v0], [1, v0], [1, v1], [0, v1]], 0xffffff); }

/** Mehka stična senca pravokotnega podnožja: devet polj, rob se razlije za `rob` metrov. */
function sticna(k: Kup, o: { x: number; z: number; yaw: number }, lx: number, lz: number, w: number, d: number, rob = 0.075, y = VISINA_PULTA + 0.0009): void {
  const c = Math.cos(o.yaw), s = Math.sin(o.yaw), X = [-w / 2 - rob, -w / 2 + 0.03, w / 2 - 0.03, w / 2 + rob], Z = [-d / 2 - rob, -d / 2 + 0.03, d / 2 - 0.03, d / 2 + rob], U = [0, 0.5, 0.5, 1];
  const t = (i: number, j: number): [number, number, number] => { const a = lx + X[i]!, b = lz + Z[j]!; return [o.x + a * c + b * s, y, o.z - a * s + b * c]; };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) k.stiri(t(i, j + 1), t(i + 1, j + 1), t(i + 1, j), t(i, j), [0, 1, 0], [[U[i]!, U[j + 1]!], [U[i + 1]!, U[j + 1]!], [U[i + 1]!, U[j]!], [U[i]!, U[j]!]], 0xffffff);
}

/** Prostor, v katerem so lahko oči igralca. */
const SOBNO = [SOBA.x0, SOBA.x1, 0.3, 2.3, SOBA.z0, SOBA.z1] as const;
/** Praznične lučke počasi utripajo, vsaka v svojem ritmu. */
const snovLuck = (): Material => snovDodatna('lucke', () => {
  const m = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (s) => { s.uniforms.cas = CAS; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cas;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= .8 + .24 * sin(cas * 1.9 + dot(floor(position * 14.), vec3(2.1, 3.7, 1.3)));'); };
  return m;
});

/** Skupina združenih mrež enega ključa z enkrat izračunano zastrtostjo. */
class Sklop {
  readonly skupina = new Group();
  private ao = new Map<string, Float32Array>();
  constructor(private ime: string, private o: { senca?: boolean; zarkov?: number; doseg?: number; moc?: number }) { this.skupina.name = ime; }
  /** Zamenja vsebino; `kljuc` loči različice z drugačno geometrijo. */
  nastavi(deli: Map<SnovId | 'atlas', BufferGeometry>, kljuc = '', z?: Zastrtost): void {
    for (const c of this.skupina.children.slice()) { (c as Mesh).geometry.dispose(); this.skupina.remove(c); }
    for (const [id, g] of deli) {
      if (z && (id === 'les' || id === 'glina' || id === 'atlas')) { const k = `${kljuc}:${id}:${g.getAttribute('position').count}`; let f = this.ao.get(k); if (!f) { f = z.faktorji(g, this.o.zarkov ?? 10, this.o.doseg ?? 0.3, this.o.moc ?? 0.8, undefined, id === 'atlas'); this.ao.set(k, f); } potemni(g, f); }
      if (this.o.senca === false) brezHrbtov(g, SOBNO);
      g.computeBoundingSphere();
      this.skupina.add(naKupu(g, id === 'atlas' ? snovAtlasa() : id === 'sij' && this.ime === 'sezona' ? snovLuck() : snov(id), `${this.skupina.name}:${id}`, (this.o.senca ?? true) && id !== 'sij', id !== 'sij'));
    }
  }
}
const deliGradnika = (g: Gradnik): Map<SnovId | 'atlas', BufferGeometry> => g.geometrije();
function deliZbira(z: Zbir): Map<SnovId | 'atlas', BufferGeometry> { const m = deliGradnika(z.koncaj()); if (!z.a.prazen) m.set('atlas', z.a.geometrija()); return m; }

export class Okolje {
  readonly koren = new Group();
  readonly mestoTable = {
    cilj: [VRATA.x, 2.52, SOBA.z0 + 0.07, 0] as Lega,
    narocila: [0.86, 1.86, SOBA.z1 - 0.03, Math.PI] as Lega,
    navodila: [SOBA.x1 - 0.03, 1.72, -0.16, -Math.PI / 2] as Lega,
  };
  readonly strop = new Group();
  /** Čas gradnje po delih v ms (za meritve). */
  readonly meritve: Record<string, number> = {};
  private s: Record<'stene' | 'tla' | 'omarice' | 'vrhovi' | 'luci' | 'rastline' | 'sezona' | 'oprema', Sklop>;
  private z: Zastrtost;
  private vid: Videz = { ...VIDEZ_0 };
  private pog: Poglavje = 1;
  private ul?: Ulica;
  private visina = VISINA_PULTA;
  private izv = new Group();
  private krilo = new Group(); private zvon = new Group(); private zvonKot = 0; private zvonHit = 0; private odprto = 0;
  private visece: Group[] = [];
  private lisePult = new Group();
  private kupljeneSence!: { mreza: Mesh; kosi: [zac: number, kon: number][]; vsi: Float32Array; vidni: number };

  /** `poglavje` naj bo kar shranjeno poglavje, da se ulica ob nalaganju ne gradi dvakrat. */
  constructor(private r: WebGLRenderer, poglavje: Poglavje = 1) {
    const t0 = performance.now(), K = this.koren; K.name = 'okolje';
    this.s = {
      stene: new Sklop('stene', { senca: false, zarkov: 8, doseg: 0.45, moc: 0.42 }), tla: new Sklop('tla', { senca: false, zarkov: 8, doseg: 0.5, moc: 0.75 }),
      omarice: new Sklop('omarice', { zarkov: 6, doseg: 0.22, moc: 0.7 }), vrhovi: new Sklop('vrhovi', { zarkov: 12, doseg: 0.3, moc: 0.6 }),
      luci: new Sklop('luci', { senca: false }), rastline: new Sklop('rastline', {}), sezona: new Sklop('sezona', { senca: false }), oprema: new Sklop('oprema', { zarkov: 6, doseg: 0.2, moc: 0.8 }),
    };
    // trdna oprema
    const zb = new Zbir(); okvirji(zb.g); oprema(zb); const op = deliZbira(zb);
    const st = stene(0), ta = tla(0), om = deliGradnika(omarice(0)), vr = deliGradnika(vrhovi(0));
    this.meritve.geometrija = performance.now() - t0; let t = performance.now();
    this.z = new Zastrtost([st, ta, ...op.values(), ...om.values(), ...vr.values()]);
    this.s.oprema.nastavi(op, '', this.z); this.s.stene.nastavi(new Map([['atlas', st]]), '', this.z); this.s.tla.nastavi(new Map([['atlas', ta]]), '', this.z);
    this.s.omarice.nastavi(om, '', this.z); this.s.vrhovi.nastavi(vr, '', this.z);
    this.meritve.zastrtost = performance.now() - t; t = performance.now();
    this.s.luci.nastavi(deliGradnika(luci(0))); this.gradiRastline(0); this.gradiIzvesek(0);
    // strop ne meče sence
    this.strop.name = 'strop'; for (const [id, g] of strop().geometrije()) { potemni(g, this.z.faktorji(g, 6, 0.4, 0.5, undefined, id === 'glina')); brezHrbtov(g, SOBNO); this.strop.add(naKupu(g, id === 'glina' ? snovStropa() : snov(id), `strop:${id}`, false, false)); }
    // vrata
    this.krilo.position.set(VRATA.x + VRATA.sirina / 2 - 0.01, 0, SOBA.z0 - 0.1); for (const [id, g] of krilo().geometrije()) this.krilo.add(naKupu(g, snov(id), 'vrata', false));
    this.zvon.position.set(VRATA.x - 0.62, 2.2, SOBA.z0 + 0.12); for (const [id, g] of zvoncek().geometrije()) this.zvon.add(naKupu(g, snov(id), 'zvoncek', false, false));
    this.gradiLise();
    this.izv.position.set(1.2, 2.75, -1.72);
    K.add(...Object.values(this.s).map((x) => x.skupina), this.strop, this.krilo, this.zvon, this.izv, this.lisePult);
    this.meritve.ostalo = performance.now() - t; t = performance.now();
    this.nastaviPoglavje(poglavje);
    this.meritve.poglavje = performance.now() - t; this.meritve.skupaj = performance.now() - t0;
  }

  get podoba(): PodobaSvetlobe { return PODOBE[this.pog]; }
  get poglavje(): Poglavje { return this.pog; }

  /** Zamenja ulico, tendo in sezonske okraske; stare vire sprosti. */
  nastaviPoglavje(p: Poglavje): void {
    if (this.ul && p === this.pog) return;
    this.pog = p; this.ul?.sprosti(); this.ul = ulica(p); this.koren.add(this.ul.koren);
    this.s.sezona.nastavi(deliZbira(sezona(p)));
    const l = LISE[p]; for (const v of ['okna', 'luci'] as const) snovLis(v).color.copy(new Color(l.barva)).multiplyScalar(l[v]);
    this.osvezi();
  }

  nastaviVidez(v: Videz): void {
    for (const k of Object.keys(v) as VidezKljuc[]) {
      const i = Math.max(0, Math.min(3, Math.round(v[k]))); if (i === this.vid[k]) continue; this.vid[k] = i;
      if (k === 'stene') this.s.stene.nastavi(new Map([['atlas', stene(i)]]), '', this.z);
      else if (k === 'tla') this.s.tla.nastavi(new Map([['atlas', tla(i)]]), '', this.z);
      else if (k === 'pult') { this.s.omarice.nastavi(deliGradnika(omarice(i)), '', this.z); this.s.vrhovi.nastavi(deliGradnika(vrhovi(i)), '', this.z); }
      else if (k === 'luci') this.s.luci.nastavi(deliGradnika(luci(i)));
      else if (k === 'rastline') this.gradiRastline(i);
      else this.gradiIzvesek(i);
    }
    this.osvezi();
  }

  /** Višina delovnih plošč: vrhovi se premaknejo, omarice raztegnejo. */
  nastaviVisino(h: number): void {
    this.visina = h; const d = h - VISINA_PULTA;
    this.s.vrhovi.skupina.position.y = d; this.lisePult.position.y = d; this.s.omarice.skupina.scale.y = (h - DEBELINA) / (VISINA_PULTA - DEBELINA); this.osvezi();
  }
  get visinaPulta(): number { return this.visina; }

  /** Stične sence dodatnih pečic (1..3) in razširitev vitrine (0..2). Ob nespremenjenem stanju ne naredi ničesar. */
  nastaviNaprave(pecic: number, razsiritev: number): void {
    const s = this.kupljeneSence, k = pecic * 4 + razsiritev; if (k === s.vidni) return; s.vidni = k;
    const p = s.mreza.geometry.getAttribute('position'), a = p.array as Float32Array;
    for (let i = 0; i < s.kosi.length; i++) { const [z, e] = s.kosi[i]!, vidna = i < 2 ? pecic > i + 1 : razsiritev > i - 2; for (let j = z * 3; j < e * 3; j++) a[j] = vidna ? s.vsi[j]! : s.vsi[z * 3 + (j % 3)]!; }
    p.needsUpdate = true;
  }

  /** Kombi in voziček pred vrati. */
  dostava(dt: number, t: number, prihod: number | null, caka: boolean): void { if (!this.ul) return; this.ul.kombi.posodobi(dt, t, prihod, caka); this.ul.vozicek.visible = caka; }

  /** 0 = zaprto, 1 = odprto (navzven). Premik vrat zaziblje zvonček. */
  vrata(odprto: number): void {
    const o = Math.max(0, Math.min(1, odprto)); this.zvonHit += Math.abs(o - this.odprto) * 5; this.odprto = o; this.krilo.rotation.y = -o * 1.75;
  }

  posodobi(dt: number, t: number): void {
    CAS.value = t; this.ul?.posodobi(dt, t);
    const d = Math.min(dt, 0.05); this.zvonHit += (-this.zvonKot * 160 - this.zvonHit * 2.6) * d; this.zvonKot = Math.max(-0.8, Math.min(0.8, this.zvonKot + this.zvonHit * d)); this.zvon.rotation.z = this.zvonKot;
    this.izv.rotation.x = Math.sin(t * 0.8) * 0.012; this.izv.rotation.z = Math.sin(t * 0.55 + 1) * 0.007;
    for (let i = 0; i < this.visece.length; i++) { const v = this.visece[i]!; v.rotation.x = Math.sin(t * 0.7 + i * 2) * 0.018; v.rotation.y = Math.sin(t * 0.23 + i) * 0.12; }
  }

  private osvezi(): void { this.r.shadowMap.needsUpdate = true; }
  private gradiRastline(v: number): void {
    const z = new Zbir(); rastline(z, v); this.s.rastline.nastavi(deliZbira(z));
    for (const g of this.visece) { g.removeFromParent(); g.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); }
    this.visece = ([[-2.95, SOBA.visina - 0.15, -1.72], [3.45, SOBA.visina - 0.15, -0.15]] as const).map(([x, y, zz], i) => { const g = new Group(); g.position.set(x, y, zz); for (const [id, q] of visecaRastlina(v, 20 + i).geometrije()) g.add(naKupu(q, snov(id), 'visece', false)); this.koren.add(g); return g; });
  }
  private gradiIzvesek(v: number): void {
    for (const c of this.izv.children.slice()) { c.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); if (o.name === 'izvesek:napis') { const m = o.material as MeshBasicMaterial; m.map?.dispose(); m.dispose(); } } }); this.izv.remove(c); }
    this.izv.add(izvesek(v));
  }
  private gradiLise(): void {
    const t = new Kup(), l = new Kup(), po = new Kup(), pl = new Kup(), y = VISINA_PULTA;
    for (const x of [-2.9, -1.2, 0.5]) lisa(t, x, -2.95, 0.003, 1.15, 1.75, -0.35);
    lisa(t, -2.6, 0.1, 0.003, 1.1, 1.2, -0.5); lisa(t, 0.4, 0.15, 0.003, 1.1, 1.15, -0.5);
    // na kuhinjski steni (ref. 02)
    const s = SOBA.z1 - 0.004; t.stiri([3.0, 0.98, s], [2.55, 0.98, s], [2.1, 1.95, s], [2.95, 1.95, s], [0, 0, -1], UV4, 0xffffff); t.stiri([1.3, 1.0, s], [0.75, 1.0, s], [0.35, 1.6, s], [0.95, 1.6, s], [0, 0, -1], UV4, 0x999999);
    for (const [x, z] of [[-2.1, -1.35], [-0.62, -1.35], [0.72, -1.35], [-1.2, 0.75], [1.25, 0.75], [2.6, -2.3], [3.0, 0.5], [-2.9, 0.6]] as const) lisa(l, x - 0.8, z - 0.8, 0.0025, 1.6, 1.6, 0);
    for (const [x, w, a, b] of [[-0.55, 0.5, 0.1, 0.9], [0.25, 0.62, 0.05, 0.75], [-2.6, 0.6, 0.1, 0.9], [-1.6, 0.4, 0, 0.6]] as const) pas(po, x, -0.86, -0.24, y + 0.0015, w, 0.34, a, b);
    for (const [x, w] of [[1.55, 0.6], [0.85, 0.5], [-1.0, 0.5]] as const) pas(po, x, 1.78, 2.36, y + 0.0015, w, 0.3, 0.1, 0.9);
    for (const x of [-2.1, -0.62, 0.72]) pas(pl, x - 0.6, -0.86, -0.24, y + 0.0013, 1.2, 0, 0.25, 0.75); for (const x of [-1.2, 1.25]) pas(pl, x - 0.6, 1.77, 2.37, y + 0.0013, 1.2, 0, 0.25, 0.75);
    // stične sence naprav: ena mreža; kosi kupljivih naprav se skrijejo tako, da se stisnejo v točko
    const st = new Kup(), n = (ime: keyof typeof NAPRAVE, w: number, d: number): void => { const q = NAPRAVE[ime]; sticna(st, OKVIRJI[q.postaja], q.na[0], q.na[2], w, d, 0.06); };
    n('mesalnik', 0.3, 0.24); n('blagajna', 0.34, 0.3); n('kovancnik', 0.12, 0.12); n('cvrtnik', 0.27, 0.27); n('ponev', 0.2, 0.2); n('vafelj', 0.2, 0.2); n('stojalo', 0.15, 0.15); n('ozemalnik', 0.16, 0.16); n('pecica1', 0.56, 0.4);
    sticna(st, OKVIRJI.vitrina, VITRINA.x, -0.09, VITRINA.sirina, 0.42);
    const kupljivo: [zac: number, kon: number][] = [], dodatna = (f: () => void): void => { const a = st.p.length / 3; f(); kupljivo.push([a, st.p.length / 3]); };
    dodatna(() => n('pecica2', 0.56, 0.4)); dodatna(() => n('pecica3', 0.56, 0.4)); for (const x of VITRINA.razX) dodatna(() => sticna(st, OKVIRJI.vitrina, x, -0.09, VITRINA.razSirina, 0.42));
    const sm = naKupu(st.geometrija(), snovSence(), 'sticne', false, false); sm.renderOrder = 1; this.lisePult.add(sm);
    const pol = sm.geometry.getAttribute('position'); this.kupljeneSence = { mreza: sm, kosi: kupljivo, vsi: Float32Array.from(pol.array), vidni: -1 }; this.nastaviNaprave(1, 0);
    const m = (k: Kup, v: 'okna' | 'luci', q: Group): void => { const x = naKupu(k.geometrija(), snovLis(v), `lise:${v}`, false, false); x.renderOrder = 3; q.add(x); };
    m(t, 'okna', this.koren); m(l, 'luci', this.koren); m(po, 'okna', this.lisePult); m(pl, 'luci', this.lisePult);
  }
}
