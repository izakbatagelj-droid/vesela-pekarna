import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, Euler, Group, LatheGeometry,
  Matrix4, Mesh, Quaternion, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, Curve, CatmullRomCurve3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Ray, DoubleSide } from 'three';
import { snov, type SnovId } from './snovi';

export type V3 = readonly [number, number, number];
/** Barva oglišča: stalna ali funkcija lokalnega položaja in normale (pred premikom). Piše v `ven` (linearno). */
export type Barva = number | ((x: number, y: number, z: number, nx: number, ny: number, nz: number, ven: Color) => void);

export interface Kos {
  barva: Barva;
  snov?: SnovId;
  na?: V3;
  /** Evlerjevi koti v radianih (XYZ). */
  kot?: V3;
  merilo?: number | V3;
  /** Potemnitev proti dnu kosa (0 = nič, 0.3 = 30 % temnejše dno). Poceni nadomestek za senčenje kotov. */
  dno?: number;
}

const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _p = new Vector3(), _s = new Vector3(), _c = new Color();

/**
 * Gradnik modela: dodajaj obarvane oblike, na koncu dobiš eno mrežo na material.
 * Enote so metri, izhodišče naj bo na dnu predmeta (y = 0 je podlaga).
 */
export class Gradnik {
  private deli = new Map<SnovId, BufferGeometry[]>();

  dodaj(geo: BufferGeometry, k: Kos): this {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (geo.index) {
      // ohrani indeksirano obliko, če gre (manj oglišč)
      g.dispose(); g = geo.clone();
    } else {
      const n = g.getAttribute('position').count;
      const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i;
      g.setIndex(new BufferAttribute(ix, 1));
    }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    if (!g.getAttribute('uv')) g.setAttribute('uv', new BufferAttribute(new Float32Array(pos.count * 2), 2));
    const barve = new Float32Array(pos.count * 3);
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const h = Math.max(1e-6, y1 - y0);
    for (let i = 0; i < pos.count; i++) {
      if (typeof k.barva === 'number') _c.set(k.barva);
      else k.barva(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), _c);
      const d = k.dno ? 1 - k.dno * Math.pow(1 - (pos.getY(i) - y0) / h, 2) : 1;
      barve[i * 3] = _c.r * d; barve[i * 3 + 1] = _c.g * d; barve[i * 3 + 2] = _c.b * d;
    }
    g.setAttribute('color', new BufferAttribute(barve, 3));
    _q.setFromEuler(_e.set(...(k.kot ?? [0, 0, 0])));
    const s = k.merilo ?? 1;
    if (typeof s === 'number') _s.setScalar(s); else _s.set(...s);
    g.applyMatrix4(_m.compose(_p.set(...(k.na ?? [0, 0, 0])), _q, _s));
    if (_m.determinant() < 0) { // zrcaljenje obrne trikotnike
      const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); }
    }
    const id = k.snov ?? 'glina';
    const l = this.deli.get(id); if (l) l.push(g); else this.deli.set(id, [g]);
    return this;
  }

  /** Dodaj že pobarvano geometrijo (indeks, position, normal, uv, color) brez kopiranja. */
  surovo(id: SnovId, g: BufferGeometry): this {
    const l = this.deli.get(id); if (l) l.push(g); else this.deli.set(id, [g]);
    return this;
  }

  /** Vključi že zgrajen gradnik (npr. rastlino v polico). */
  vkljuci(d: Gradnik, na: V3 = [0, 0, 0], kot: V3 = [0, 0, 0], merilo: number | V3 = 1): this {
    _q.setFromEuler(_e.set(...kot));
    if (typeof merilo === 'number') _s.setScalar(merilo); else _s.set(...merilo);
    const m = new Matrix4().compose(new Vector3(...na), _q, _s);
    for (const [id, gs] of d.deli) for (const g of gs) {
      const n = g.clone().applyMatrix4(m);
      const l = this.deli.get(id); if (l) l.push(n); else this.deli.set(id, [n]);
    }
    return this;
  }

  /** Združena geometrija na material. Po klicu gradnika ne uporabljaj več. */
  geometrije(): Map<SnovId, BufferGeometry> {
    const ven = new Map<SnovId, BufferGeometry>();
    for (const [id, gs] of this.deli) {
      const g = gs.length === 1 ? gs[0]! : mergeGeometries(gs, false);
      if (!g) throw new Error('Združevanje geometrije ni uspelo.');
      ven.set(id, g);
    }
    return ven;
  }

  zgradi(ime = ''): Group {
    const s = new Group(); s.name = ime;
    for (const [id, g] of this.geometrije()) {
      const m = new Mesh(g, snov(id));
      m.name = `${ime}:${id}`;
      m.castShadow = id !== 'steklo' && id !== 'sij';
      m.receiveShadow = id !== 'steklo' && id !== 'sij';
      if (id === 'steklo') m.renderOrder = 5;
      s.add(m);
    }
    return s;
  }
}

/* ---------- oblike ---------- */

export const skatla = (w: number, h: number, d: number): BufferGeometry => new BoxGeometry(w, h, d);
/** Zaobljena škatla; središče v izhodišču. */
export const zaobljena = (w: number, h: number, d: number, r = 0.02, seg = 3): BufferGeometry =>
  new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
export const krogla = (r: number, w = 20, h = 14): BufferGeometry => new SphereGeometry(r, w, h);
export const valj = (rZg: number, rSp: number, h: number, seg = 24): BufferGeometry => new CylinderGeometry(rZg, rSp, h, seg);
export const kapsula = (r: number, l: number, seg = 14): BufferGeometry => new CapsuleGeometry(r, l, 6, seg);
export const obroc = (r: number, cev: number, seg = 28, cevSeg = 10): BufferGeometry => new TorusGeometry(r, cev, cevSeg, seg);
/** Vrtenina iz profila [polmer, višina] od spodaj navzgor (zunanja stran). */
export const vrtenina = (profil: readonly (readonly [number, number])[], seg = 28): BufferGeometry =>
  new LatheGeometry(profil.map(([x, y]) => new Vector2(Math.max(0, x), y)), seg);
export const cev = (tocke: readonly V3[], r: number, seg = 24, radSeg = 8, zaprta = false): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(tocke.map((t) => new Vector3(...t)), zaprta), seg, r, radSeg, zaprta);
export const cevPo = (k: Curve<Vector3>, r: number, seg = 48, radSeg = 8): BufferGeometry => new TubeGeometry(k, seg, r, radSeg, false);

/** Premakni vsako oglišče po svoje in na novo izračunaj normale. */
export function preoblikuj(g: BufferGeometry, f: (v: Vector3) => void): BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { _p.fromBufferAttribute(p, i); f(_p); p.setXYZ(i, _p.x, _p.y, _p.z); }
  p.needsUpdate = true; g.computeVertexNormals();
  return g;
}

/** Škatlasta projekcija uv v metrih × merilo; letnice tečejo po osi `vzdolz`. */
export function uvSkatla(g: BufferGeometry, merilo = 1, vzdolz: 'x' | 'y' | 'z' = 'x'): BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const c = [p.getX(i), p.getY(i), p.getZ(i)] as const, a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))] as const;
    const L = vzdolz === 'x' ? 0 : vzdolz === 'y' ? 1 : 2;
    const ost = [0, 1, 2].filter((k) => k !== L) as [number, number];
    // prečna os: tista, ki ni normala
    const pr = a[ost[0]]! > a[ost[1]]! ? ost[1] : ost[0];
    uv[i * 2] = c[L]! * merilo; uv[i * 2 + 1] = c[pr]! * merilo * 2;
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  return g;
}

/** Hiter gladek šum 0..1 za neenakomerno skorjo, tkanino ipd. */
export function sum3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number): number => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a: number, b: number, c: number): number => {
    let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const l = (a: number, b: number, t: number): number => a + (b - a) * t;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w);
}

/**
 * Zapeče mehko zastrtost (ambient occlusion) v barve oglišč. Drago: kliči enkrat ob gradnji.
 * `okolica` so dodatne geometrije, ki mečejo zastrtost (npr. stena za pultom).
 */
export function zapeciAO(g: BufferGeometry, o: { zarkov?: number; doseg?: number; moc?: number; okolica?: BufferGeometry[] } = {}): BufferGeometry {
  const { zarkov = 20, doseg = 0.25, moc = 0.75 } = o;
  const drevesa = [g, ...(o.okolica ?? [])].map((x) => {
    const c = new BufferGeometry(); c.setAttribute('position', x.getAttribute('position'));
    if (x.index) c.setIndex(x.index.clone());
    return new MeshBVH(c, { targetLeafSize: 8 });
  });
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color');
  if (!c) return g;
  const smeri: Vector3[] = [];
  for (let i = 0; i < zarkov; i++) { // Fibonaccijeva polkrogla, utežena s kosinusom
    const u = (i + 0.5) / zarkov, r = Math.sqrt(u), f = i * 2.399963;
    smeri.push(new Vector3(r * Math.cos(f), Math.sqrt(1 - u), r * Math.sin(f)));
  }
  const ray = new Ray(), N = new Vector3(), D = new Vector3(), Y = new Vector3(0, 1, 0), q = new Quaternion();
  for (let i = 0; i < p.count; i++) {
    N.fromBufferAttribute(n, i).normalize(); q.setFromUnitVectors(Y, N);
    let zastrto = 0;
    for (const s of smeri) {
      D.copy(s).applyQuaternion(q);
      ray.origin.fromBufferAttribute(p, i).addScaledVector(N, 0.0015); ray.direction.copy(D);
      let t = Infinity;
      for (const b of drevesa) { const z = b.raycastFirst(ray, DoubleSide, 0, doseg); if (z && z.distance < t) t = z.distance; }
      if (t < doseg) zastrto += 1 - t / doseg;
    }
    const k = 1 - moc * (zastrto / zarkov);
    // toplo potemnitev: rdeča upada počasneje
    c.setXYZ(i, c.getX(i) * Math.pow(k, 0.8), c.getY(i) * k, c.getZ(i) * Math.pow(k, 1.1));
  }
  c.needsUpdate = true;
  return g;
}
