import {
  BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, OctahedronGeometry,
  PlaneGeometry, Quaternion, Vector3, type CanvasTexture, type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gradnik, vrtenina, type V3 } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { platno, snov, snovSence, vTeksturo } from '../../view/kit/snovi';
import { narisiZemljico } from '../../view/naprave/nalepke';
import { Plosca } from '../../view/vmesnik/plosca';
import { BARVE, kartica, odstavek, trak, vrstica, type Platno } from '../../view/vmesnik/risba';
import { narisiIkono } from '../../view/vmesnik/ikone';
import { steviloTock, type Gumb, type MiniDogodek, type Pravila, type Roka } from '../pravila/skupno';
import { besedila } from '../../data/besedila';

const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _p = new Vector3(), _s = new Vector3(), _c = new Color();

export const blizje = (a: number, b: number, dt: number, h = 12): number => a + (b - a) * (1 - Math.exp(-dt * h));

/** Vsi primerki enega modela v eni mreži na snov. Vsako sličico: `nov()`, `dodaj(...)`, `konec()`. */
export class Mnozica {
  readonly mreze: InstancedMesh[] = [];
  private n = 0;
  private lastne: BufferGeometry[] = [];
  constructor(vir: Gradnik | Object3D, readonly najvec: number, stars: Object3D, o: { barve?: boolean; senca?: boolean; vrsta?: number } = {}) {
    const deli: [BufferGeometry, Material, number][] = [];
    if (vir instanceof Gradnik) for (const [id, g] of vir.geometrije()) { deli.push([g, snov(id), id === 'steklo' ? 5 : 0]); this.lastne.push(g); } else {
      vir.updateMatrixWorld(true);
      vir.traverse((q) => { if (q instanceof Mesh) deli.push([q.geometry as BufferGeometry, q.material as Material, q.renderOrder]); });
    }
    for (const [g, m, vrsta] of deli) {
      const i = new InstancedMesh(g, m, najvec);
      i.instanceMatrix.setUsage(DynamicDrawUsage); i.frustumCulled = false; i.count = 0; i.visible = false; i.renderOrder = o.vrsta ?? vrsta; i.receiveShadow = !!o.senca;
      if (o.barve) { i.instanceColor = null; for (let j = 0; j < najvec; j++) i.setColorAt(j, _c.setRGB(1, 1, 1)); }
      this.mreze.push(i); stars.add(i);
    }
  }
  nov(): this { this.n = 0; return this; }
  dodaj(x: number, y: number, z: number, ry = 0, s = 1, rx = 0, rz = 0, sy = s): this {
    return this.dodajM(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, sy, s)));
  }
  dodajM(m: Matrix4): this {
    if (this.n >= this.najvec) return this;
    for (const i of this.mreze) i.setMatrixAt(this.n, m);
    this.n++; return this;
  }
  /** Barva zadnjega dodanega primerka (množi barvo oglišč). */
  barva(hex: number): this { for (const i of this.mreze) i.setColorAt(this.n - 1, _c.set(hex)); return this; }
  konec(): void {
    for (const i of this.mreze) { i.count = this.n; i.visible = this.n > 0; i.instanceMatrix.needsUpdate = true; if (i.instanceColor) i.instanceColor.needsUpdate = true; }
  }
  dispose(): void { for (const i of this.mreze) { i.removeFromParent(); i.dispose(); } for (const g of this.lastne) g.dispose(); }
}

/** Zaloga množic, ki nastanejo šele ob prvi uporabi (npr. po vrsti izdelka). */
export class Zaloga<K extends string> {
  private m = new Map<K, Mnozica>();
  constructor(private naredi: (k: K) => Mnozica) {}
  nov(): void { for (const v of this.m.values()) v.nov(); }
  za(k: K): Mnozica { let v = this.m.get(k); if (!v) { v = this.naredi(k).nov(); this.m.set(k, v); } return v; }
  konec(): void { for (const v of this.m.values()) v.konec(); }
  dispose(): void { for (const v of this.m.values()) v.dispose(); this.m.clear(); }
}

/** Več majhnih napisov v eni mreži in eni teksturi. Vsebina se zamenja brez novega risanja. */
export class Napisi {
  readonly mreza: Mesh<BufferGeometry, MeshBasicMaterial>;
  private uv: BufferAttribute; private stanje: number[]; private t: CanvasTexture;
  constructor(private risbe: ((c: Platno, w: number, h: number) => void)[], mesta: { na: V3; kot?: V3; w: number; h: number }[], razmerje: number, stars: Object3D, vis = 112) {
    const w = Math.round(vis * razmerje), n = risbe.length, [el, c] = platno(w, vis * n);
    risbe.forEach((f, i) => { c.save(); c.translate(0, i * vis); c.beginPath(); c.rect(0, 0, w, vis); c.clip(); f(c, w, vis); c.restore(); });
    this.t = vTeksturo(el);
    const g = mergeGeometries(mesta.map((m) => new PlaneGeometry(m.w, m.h).applyMatrix4(_m.compose(_p.set(...m.na), _q.setFromEuler(_e.set(...(m.kot ?? [0, 0, 0]))), _s.set(1, 1, 1)))))!;
    this.uv = g.getAttribute('uv') as BufferAttribute; this.stanje = mesta.map(() => -2);
    this.mreza = new Mesh(g, new MeshBasicMaterial({ map: this.t, transparent: true, toneMapped: false, depthWrite: false })); this.mreza.renderOrder = 3;
    mesta.forEach((_, i) => this.nastavi(i, 0)); stars.add(this.mreza);
  }
  nastavi(mesto: number, i: number): void {
    if (this.stanje[mesto] === i) return;
    this.stanje[mesto] = i;
    const n = this.risbe.length, zg = i < 0 ? 0 : 1 - i / n, sp = i < 0 ? 0 : 1 - (i + 1) / n, k = mesto * 4, d = i < 0 ? 0 : 1;
    this.uv.setXY(k, 0, zg); this.uv.setXY(k + 1, d, zg); this.uv.setXY(k + 2, 0, sp); this.uv.setXY(k + 3, d, sp); this.uv.needsUpdate = true;
  }
  dispose(): void { this.mreza.removeFromParent(); this.mreza.geometry.dispose(); this.mreza.material.dispose(); this.t.dispose(); }
}

/** Kratki izbruhi: iskrice, moka, dim. */
class Iskre {
  private m: Mnozica; private k = 0;
  private l = Array.from({ length: 36 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 1, d: 1, barva: 0, dim: false }));
  constructor(stars: Object3D) { this.m = new Mnozica(new Gradnik().dodaj(new OctahedronGeometry(1, 1), { barva: P.bela, snov: 'sij' }), 36, stars, { barve: true }); }
  izbruh(id: string, na: readonly [number, number, number]): void {
    const n = id === 'iskrice' ? 16 : id === 'dim' ? 6 : 8, b = [P.rumena, P.koralna, P.turkiznaSvetla, P.bela];
    for (let i = 0; i < n; i++) {
      const d = this.l[this.k++ % 36]!, a = i * 2.4, v = id === 'iskrice' ? 0.32 : 0.1;
      d.x = na[0] + Math.cos(a) * 0.03; d.y = na[1] + 0.03; d.z = na[2] + Math.sin(a) * 0.03;
      d.vx = Math.cos(a) * v; d.vz = Math.sin(a) * v * 0.6; d.vy = id === 'iskrice' ? 0.45 + (i % 3) * 0.12 : 0.16; d.t = 0;
      d.d = id === 'dim' ? 1.4 : 0.75; d.dim = id !== 'iskrice'; d.barva = id === 'dim' ? 0x6d625c : id === 'moka' ? 0xfff6e4 : b[i % 4]!;
    }
  }
  posodobi(dt: number): void {
    this.m.nov();
    for (const d of this.l) {
      if (d.t >= d.d) continue;
      d.t += dt; if (!d.dim) d.vy -= 0.9 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      const u = Math.min(1, d.t / d.d); this.m.dodaj(d.x, d.y, d.z, d.t * 5, (d.dim ? 0.006 + 0.012 * u : 0.0085) * (1 - u * u)).barva(d.barva);
    }
    this.m.konec();
  }
  dispose(): void { this.m.dispose(); }
}

export const TABLA = { x: 0, y: 0.6, z: -0.44, w: 0.84, h: 0.49 } as const;

/** Zgornji rob osrednjega polja table v milimetrih. */
export const VRH = 172;

export abstract class Prikaz<T extends Pravila> {
  readonly koren = new Group();
  protected t = 0;
  /** Igre z oceno ujemanja kažejo odstotke, ostale točke. */
  protected odstotki = false;
  protected sence: Mnozica;
  protected iskre: Iskre;
  protected tabla: Plosca;
  private kljuc = '';
  private smeti: { dispose(): void }[] = [];
  private gumbi: { kapa: Mnozica; g: readonly Gumb[] } | null = null;

  constructor(readonly g: T, readonly naslov: string) {
    this.koren.name = `mini:${g.id}`;
    this.sence = this.hrani(new Mnozica(new Group().add(new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), snovSence())), 48, this.koren, { vrsta: 1 }));
    this.iskre = this.hrani(new Iskre(this.koren));
    this.tabla = this.hrani(new Plosca(TABLA.w, TABLA.h, 1000, { oblika: 'vadnica', debelina: 0.03, dodatek: 0.06 }));
    this.tabla.koren.position.set(TABLA.x, TABLA.y, TABLA.z); this.koren.add(this.tabla.koren);
  }
  protected hrani<D extends { dispose(): void }>(d: D): D { this.smeti.push(d); return d; }
  protected staticno(g: Gradnik, ime: string, stars: Object3D = this.koren): Group {
    const s = g.zgradi(ime); s.traverse((o) => { if (o instanceof Mesh) this.hrani(o.geometry as BufferGeometry); }); stars.add(s); return s;
  }

  posodobi(dt: number, leva: Roka, desna: Roka): void {
    this.t += dt; this.sence.nov();
    this.narisi(dt, { leva, desna });
    if (this.gumbi) {
      const { kapa, g } = this.gumbi; kapa.nov();
      for (const b of g) kapa.dodaj(b.na.x, 0.012 - 0.014 * Math.sin(Math.min(1, b.vdrt) * Math.PI * 0.5), b.na.z);
      kapa.konec();
    }
    this.sence.konec(); this.iskre.posodobi(dt); this.osveziTablo();
  }
  /** Klic ob vsakem (ponovnem) začetku. */
  zacetek(): void { this.kljuc = ''; this.ponastavi(); }
  protected ponastavi(): void { /* privzeto nič */ }
  dogodek(d: MiniDogodek): void { if (d.vrsta === 'delci' && d.na) this.iskre.izbruh(d.id, d.na); }
  dispose(): void { this.koren.removeFromParent(); for (const s of this.smeti.splice(0)) s.dispose(); }

  protected senca(x: number, z: number, r: number, y = 0.0025): void { this.sence.dodaj(x, y, z, 0, r * 2); }
  protected dodajGumba(g: readonly Gumb[], napis: string): void {
    const pod = new Gradnik();
    for (const b of g) pod.dodaj(vrtenina([[0.067, 0], [0.07, 0.006], [0.067, 0.018], [0.058, 0.022], [0.056, 0.012], [0, 0.012]], 28), { barva: P.turkizna, snov: 'lesk', na: [b.na.x, 0, b.na.z] });
    this.staticno(pod, 'gumbi');
    const kapa = this.hrani(new Mnozica(new Gradnik().dodaj(vrtenina([[0.05, 0], [0.053, 0.012], [0.05, 0.024], [0.04, 0.031], [0.02, 0.034], [0, 0.0345]], 32), { barva: P.rumena, snov: 'lesk' }), 2, this.koren));
    this.gumbi = { kapa, g };
    // napis stoji za gumbom, da ga roka ne prekrije
    this.hrani(new Napisi([(c, w, h) => {
      c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, h * 0.42); c.fillStyle = BARVE.vanilija; c.fill(); c.lineWidth = 6; c.strokeStyle = BARVE.turkizna; c.stroke();
      narisiIkono(c, 'kljukica', h * 0.55, h / 2, h * 0.5, BARVE.zelena); vrstica(c, napis, h * 0.95, h / 2, w - h * 1.3, { vel: h * 0.44 });
    }], g.map((b) => ({ na: [b.na.x, 0.03, b.na.z - 0.088] as V3, kot: [-0.45, 0, 0] as V3, w: 0.13, h: 0.043 })), 3, this.koren));
  }

  protected abstract narisi(dt: number, roke: Record<'leva' | 'desna', Roka>): void;
  /** Vsebina, od katere je odvisna risba table; ob spremembi se tabla nariše znova. */
  protected abstract kljucTable(): string;
  /** Osrednje polje table: x, y levi zgornji kot. Enota je milimeter. */
  protected abstract vsebina(c: Platno, x: number, y: number, w: number, h: number): void;
  /** Pretvori točko osrednjega polja v položaj pred tablo (za 3D-predmete). */
  protected predTablo(x: number, y: number, z = 0.03): V3 { return [TABLA.x + x / 1000 - TABLA.w / 2, TABLA.y + TABLA.h / 2 - y / 1000, TABLA.z + z]; }

  private osveziTablo(): void {
    const g = this.g, cas = Number.isFinite(g.cas) ? Math.ceil(g.cas) : -1, k = `${cas}|${g.tocke}|${g.sporocilo}|${g.faza}|${this.kljucTable()}`;
    if (k === this.kljuc) return;
    this.kljuc = k;
    this.tabla.narisi((c, w, h) => {
      c.save(); c.translate(w / 2, 64); narisiZemljico(c, 34); c.restore();
      // levo čas, desno točke
      kartica(c, 48, 103, 158, 54, { r: 27, rob: cas >= 0 && cas <= 10 ? BARVE.koralna : BARVE.rob, debelina: cas >= 0 && cas <= 10 ? 5 : 2.5 });
      narisiIkono(c, cas < 0 ? 'neskoncno' : 'ura', 78, 130, 40, BARVE.turkizna);
      vrstica(c, cas < 0 ? besedila.osnova.vaja : `${Math.floor(cas / 60)}:${String(cas % 60).padStart(2, '0')}`, 104, 130, 96, { vel: 30 });
      kartica(c, w - 206, 103, 158, 54, { r: 27 });
      narisiIkono(c, 'zvezda', w - 176, 129, 38); vrstica(c, this.odstotki ? `${g.tocke} %` : String(g.tocke), w - 150, 130, 96, { vel: 30 });
      vrstica(c, this.naslov, w / 2, 132, w - 440, { vel: 36, poravnava: 'sredina' });
      if (g.faza === 'konec' && g.rezultat) {
        const r = g.rezultat;
        for (let i = 0; i < 3; i++) narisiIkono(c, i < r.zvezdice ? 'zvezda' : 'zvezdaPrazna', w / 2 + (i - 1) * 104, 216 - (i === 1 ? 8 : 0), 92);
        vrstica(c, this.odstotki ? besedila.osnova.od100(r.tocke) : besedila.osnova.od(steviloTock(r.tocke), r.najvec), w / 2, 288, w - 120, { vel: 34, poravnava: 'sredina' });
        odstavek(c, r.povzetek, 56, 312, w - 112, 66, { vel: 25, poravnava: 'sredina', navpicno: 'sredina' });
      } else this.vsebina(c, 48, VRH, w - 96, 200);
      c.fillStyle = BARVE.bledoTurkizna; c.fillRect(0, h - 88, w, 88);
      vrstica(c, g.sporocilo, w / 2, h - 54, w - 110, { vel: 32, poravnava: 'sredina' });
    });
  }
  protected napredek(c: Platno, x: number, y: number, w: number, delez: number, ime: string): void {
    vrstica(c, ime, x, y, w - 90, { vel: 25 }); vrstica(c, `${Math.round(delez * 100)} %`, x + w, y, 90, { vel: 25, poravnava: 'desno' });
    trak(c, x, y + 20, w, 24, delez);
  }
}
