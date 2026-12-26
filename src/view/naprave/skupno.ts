import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  Shape, Vector3, type Object3D,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gradnik, kapsula, valj, vrtenina, zapeciAO, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { snov, snovDodatna } from '../kit/snovi';

export interface Naprava { koren: Group; posodobi(dt: number, t: number): void }

/** Emajl naprav: izmerjeno po referenci 02 pri osvetlitvi igre (P.turkizna se izriše pretemno). */
export const EMAJL = 0x5aa294;
export const TEMNA = 0x4a403b;
export const KOVANEC = 0xffc62e;

/** Eksponentno približevanje cilju, neodvisno od hitrosti sličic. */
export function blizje(a: number, cilj: number, dt: number, hitrost = 10): number {
  const n = cilj + (a - cilj) * Math.exp(-hitrost * dt);
  return Math.abs(n - cilj) < 1e-4 ? cilj : n;
}

/** Mnogokotnik z zaobljenimi vogali: [x, y, polmer]. */
export function obris(t: readonly (readonly [number, number, number?])[]): Shape {
  const s = new Shape(), n = t.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = t[i]!, a = t[(i + n - 1) % n]!, b = t[(i + 1) % n]!;
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const d = Math.min(r, la * 0.499, lb * 0.499);
    const ax = x + ((a[0] - x) / la) * d, ay = y + ((a[1] - y) / la) * d, bx = x + ((b[0] - x) / lb) * d, by = y + ((b[1] - y) / lb) * d;
    if (i) s.lineTo(ax, ay); else s.moveTo(ax, ay);
    if (d > 0) {
      const k = 0.5523; // približek krožnega loka
      s.bezierCurveTo(ax + (x - ax) * k, ay + (y - ay) * k, bx + (x - bx) * k, by + (y - by) * k, bx, by);
    }
  }
  s.closePath();
  return s;
}
export const pravokotnik = (w: number, h: number, r: number, x = 0, y = 0): Shape =>
  obris([[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]]);

/** Normale, utežene s površino, ki se zgladijo le do danega kota. Velike ravne ploskve ostanejo ravne. */
export function gladko(g0: BufferGeometry, kot = 0.86): BufferGeometry {
  const g = g0.index ? g0.toNonIndexed() : g0, p = g.getAttribute('position'), n = p.count;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), pl = new Float32Array(n * 3);
  const mapa = new Map<string, number[]>(), kljuci: string[] = [];
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    for (let k = 0; k < 3; k++) {
      pl.set([b.x, b.y, b.z], (i + k) * 3);
      const q = `${Math.round(p.getX(i + k) * 2e4)},${Math.round(p.getY(i + k) * 2e4)},${Math.round(p.getZ(i + k) * 2e4)}`;
      kljuci.push(q); const l = mapa.get(q); if (l) l.push(i + k); else mapa.set(q, [i + k]);
    }
  }
  const nor = new Float32Array(n * 3), meja = Math.cos(kot);
  for (let i = 0; i < n; i++) {
    a.fromArray(pl, i * 3); const la = a.length() || 1; c.set(0, 0, 0);
    for (const j of mapa.get(kljuci[i]!)!) { b.fromArray(pl, j * 3); const lb = b.length(); if (lb && a.dot(b) / (la * lb) > meja) c.add(b); }
    c.normalize().toArray(nor, i * 3);
  }
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  return mergeVertices(g, 1e-5);
}

/** Izrez z mehko faseto; `os` pove, kam gleda debelina. Središče debeline je v izhodišču.
 *  z: (x, y); x: oblika je v (−z, y); y: oblika je v (x, −z). */
export function izrez(s: Shape, debelina: number, faseta = 0.01, o: { os?: 'x' | 'y' | 'z'; seg?: number; krivulja?: number; kot?: number; oblikuj?: (v: Vector3) => void } = {}): BufferGeometry {
  const f = Math.min(faseta, debelina / 2 - 1e-4);
  const g = new ExtrudeGeometry(s, { depth: debelina - 2 * f, bevelEnabled: f > 0, bevelThickness: f, bevelSize: f, bevelOffset: -f, bevelSegments: o.seg ?? 2, curveSegments: o.krivulja ?? 5 });
  g.deleteAttribute('uv'); g.translate(0, 0, -(debelina - 2 * f) / 2);
  if (o.os === 'x') g.rotateY(Math.PI / 2); else if (o.os === 'y') g.rotateX(-Math.PI / 2);
  if (o.oblikuj) { const p = g.getAttribute('position'), v = new Vector3(); for (let i = 0; i < p.count; i++) { o.oblikuj(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } }
  return gladko(g, o.kot);
}

/** Mreže iz gradnika z združenimi oglišči in po želji zapečeno zastrtostjo. */
export function sestavi(g: Gradnik, ime: string, ao = 0): Group {
  const s = new Group(); s.name = ime;
  for (const [id, g0] of g.geometrije()) {
    if (id !== 'les') g0.deleteAttribute('uv');
    const q = mergeVertices(g0, 1e-5);
    if (ao && id !== 'steklo') zapeciAO(q, { zarkov: 12, doseg: 0.12, moc: ao });
    const m = new Mesh(q, snov(id)); m.name = `${ime}:${id}`;
    m.castShadow = m.receiveShadow = id !== 'steklo' && id !== 'sij';
    if (id === 'steklo') m.renderOrder = 5;
    s.add(m);
  }
  return s;
}

const shramba = new Map<string, Group>();
/** Drugi in nadaljnji primerki si delijo geometrijo. */
export function enkratno(k: string, f: () => Group): Group {
  let g = shramba.get(k); if (!g) { g = f(); shramba.set(k, g); }
  return g.clone();
}

/** Dvignjena okrogla podlaga za znak, obrnjena proti +z (pred zasukom). */
export function podlagaZnaka(g: Gradnik, r: number, na: V3, kot: V3 = [0, 0, 0], snov: 'lesk' | 'glina' = 'lesk'): void {
  const k = new Gradnik();
  k.dodaj(vrtenina([[0, -0.006], [r * 1.13, -0.006], [r * 1.13, 0.001], [r * 1.08, 0.0035], [0, 0.0035]], 28), { barva: P.vanilija, snov, kot: [Math.PI / 2, 0, 0] });
  g.vkljuci(k, na, kot);
}
export const nogice = (g: Gradnik, mesta: readonly (readonly [number, number])[], r = 0.02, h = 0.018): void => {
  for (const [x, z] of mesta) g.dodaj(valj(r, r * 0.9, h, 14), { barva: TEMNA, snov: 'lesk', na: [x, h / 2, z] });
};
/** Vodoraven rumen ročaj (dolžina po x) z dvema nosilcema, ki segata do ravnine z = 0. */
export function rocajX(g: Gradnik, dolzina: number, r: number, na: V3, odmik: number): void {
  g.dodaj(kapsula(r, dolzina - 2 * r, 14), { barva: P.rumena, snov: 'lesk', na, kot: [0, 0, Math.PI / 2], dno: 0 });
  for (const s of [-1, 1]) g.dodaj(valj(r * 0.62, r * 0.75, odmik, 10), { barva: P.rumenaTemna, snov: 'lesk', na: [na[0] + s * (dolzina / 2 - r * 1.9), na[1], na[2] - odmik / 2], kot: [Math.PI / 2, 0, 0] });
}

/** Žareča ploskev, ki se prišteje k ozadju; jakost se piše v oglišča, zato si vse naprave delijo snov. */
export class Zar {
  readonly mreza: Mesh; private osnova: Float32Array; private zadnja = -1;
  constructor(g: BufferGeometry, barva: (x: number, y: number, z: number, c: Color) => void) {
    const p = g.getAttribute('position'), c = new Color(); this.osnova = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { barva(p.getX(i), p.getY(i), p.getZ(i), c); c.toArray(this.osnova, i * 3); }
    const a = new BufferAttribute(new Float32Array(p.count * 3), 3); a.setUsage(DynamicDrawUsage); g.setAttribute('color', a);
    this.mreza = new Mesh(g, snovDodatna('zar', () => new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })));
    this.mreza.renderOrder = 3; this.moc(0);
  }
  moc(k: number): void {
    if (Math.abs(k - this.zadnja) < 0.01 && (k !== 0 || this.zadnja === 0)) return;
    this.zadnja = k; this.mreza.visible = k > 0.005;
    const a = this.mreza.geometry.getAttribute('color') as BufferAttribute;
    for (let i = 0; i < this.osnova.length; i++) (a.array as Float32Array)[i] = this.osnova[i]! * k;
    a.needsUpdate = true;
  }
}

/** Vozel v središču prijema: svetovni položaj vozla je kar tarča za roko. */
export function prijem(stars: Object3D, vsebina: Object3D, na: V3, ime: string): Object3D {
  const o = new Group(); o.name = ime; o.position.set(...na); vsebina.position.sub(o.position); o.add(vsebina); stars.add(o); return o;
}
