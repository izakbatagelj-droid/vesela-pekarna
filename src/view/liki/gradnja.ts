import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, Matrix3, Matrix4, MeshStandardMaterial, NoColorSpace, Quaternion, Ray, Vector3,
} from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { V3 } from '../kit/geo';
import { mulberry, platno, snovDodatna, vTeksturo } from '../kit/snovi';

/* Orodja za like: mreže s pravimi šivi, ostrimi barvnimi celicami in rezanjem skritih trikotnikov. */

export type BarvaTocke = number | ((p: Vector3, n: Vector3, c: Color) => void);
export interface Dodatek {
  barva?: BarvaTocke; na?: V3; kot?: V3; merilo?: number | V3;
  /** Gostota vlaken tkanine (1 = običajno, 0 = gladko, npr. koža). */
  vlakno?: number;
  /** Trikotnik izpustimo, če so skrita vsa tri oglišča (v končnih koordinatah). */
  skrij?: (p: Vector3) => boolean;
  /** Ista mreža v drugi drži; postane oblika (morph) sestave. */
  drza?: BufferGeometry;
  /** Teh trikotnikov nikoli ne odstrani kot zakopanih. */
  obdrzi?: boolean;
}

const _v = new Vector3(), _n = new Vector3(), _c = new Color(), _m = new Matrix4(), _m3 = new Matrix3();
const _q = new Quaternion(), _e = new Euler(), _s = new Vector3(), _t = new Vector3();

export class Sestava {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private c: number[] = []; private ix: number[] = []; private d: number[] = []; private imaDrzo = false; private stalna = new Set<number>();

  dodaj(g: BufferGeometry, o: Dodatek = {}): this {
    _q.setFromEuler(_e.set(...(o.kot ?? [0, 0, 0])));
    const s = o.merilo ?? 1;
    if (typeof s === 'number') _s.setScalar(s); else _s.set(...s);
    return this.dodajM(g, _m.compose(_t.set(...(o.na ?? [0, 0, 0])), _q, _s), o);
  }

  dodajM(g: BufferGeometry, m: Matrix4, o: Dodatek = {}): this {
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), C = g.getAttribute('color');
    _m3.getNormalMatrix(m);
    const z = this.p.length / 3, vl = o.vlakno ?? 1, skrito: boolean[] = [];
    if (typeof o.barva === 'number') _c.set(o.barva);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_m3).normalize();
      const x = _v.x, y = _v.y, zz = _v.z;
      if (o.drza) { this.imaDrzo = true; _v.fromBufferAttribute(o.drza.getAttribute('position'), i).applyMatrix4(m); this.d.push(_v.x - x, _v.y - y, _v.z - zz); _v.set(x, y, zz); } else this.d.push(0, 0, 0);
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      this.u.push(U && vl ? U.getX(i) * vl : 0, U && vl ? U.getY(i) * vl : 0);
      if (typeof o.barva === 'function') o.barva(_v, _n, _c); else if (o.barva === undefined && C) _c.fromBufferAttribute(C as BufferAttribute, i);
      this.c.push(_c.r, _c.g, _c.b);
      if (o.obdrzi) this.stalna.add(this.p.length / 3 - 1);
      if (o.skrij) skrito.push(o.skrij(_v));
    }
    const obrni = m.determinant() < 0, I = g.index, k = I ? I.count : P.count;
    for (let i = 0; i < k; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2;
      if (o.skrij && skrito[a] && skrito[b] && skrito[d]) continue;
      if (obrni) this.ix.push(z + d, z + b, z + a); else this.ix.push(z + a, z + b, z + d);
    }
    return this;
  }

  /** Ista oblika levo in desno. */
  par(g: BufferGeometry, o: Dodatek = {}): this {
    this.dodaj(g, o);
    _q.setFromEuler(_e.set(...(o.kot ?? [0, 0, 0])));
    const s = o.merilo ?? 1;
    if (typeof s === 'number') _s.setScalar(s); else _s.set(...s);
    const m = new Matrix4().compose(_t.set(...(o.na ?? [0, 0, 0])), _q, _s).premultiply(new Matrix4().makeScale(-1, 1, 1));
    return this.dodajM(g, m, o);
  }

  /** Vključi že končano geometrijo z barvami. */
  vkljuci(g: BufferGeometry, na: V3 = [0, 0, 0], kot: V3 = [0, 0, 0], merilo: number | V3 = 1): this { return this.dodaj(g, { na, kot, merilo, vlakno: 1 }); }

  /** Sklene geometrijo, zapeče zastrtost, odstrani zakopane trikotnike in neuporabljena oglišča. */
  koncaj(o: { merilo?: number; dvig?: number; ao?: { moc?: number; doseg?: number; zarkov?: number } | false } = {}): BufferGeometry {
    if (o.ao !== false) this.zastri(o.ao?.zarkov ?? 12, o.ao?.doseg ?? 0.11, o.ao?.moc ?? 0.55);
    const nov = new Map<number, number>(), red: number[] = [], ix = new Uint16Array(this.ix.length);
    this.ix.forEach((i, q) => { let k = nov.get(i); if (k === undefined) { k = red.length; nov.set(i, k); red.push(i); } ix[q] = k; });
    const poberi = (v: number[], d: number): BufferAttribute => { const a = new Float32Array(red.length * d); red.forEach((i, k) => { for (let c = 0; c < d; c++) a[k * d + c] = v[i * d + c]!; }); return new BufferAttribute(a, d); };
    const g = new BufferGeometry();
    g.setAttribute('position', poberi(this.p, 3)); g.setAttribute('normal', poberi(this.n, 3)); g.setAttribute('uv', poberi(this.u, 2)); g.setAttribute('color', poberi(this.c, 3));
    g.setIndex(new BufferAttribute(ix, 1));
    if (this.imaDrzo) { g.morphTargetsRelative = true; g.morphAttributes.position = [poberi(this.d, 3)]; }
    const s = o.merilo ?? 1; if (s !== 1 || o.dvig) g.applyMatrix4(new Matrix4().makeScale(s, s, s).setPosition(0, o.dvig ?? 0, 0));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }

  private zastri(zarkov: number, doseg: number, moc: number): void {
    const n = this.p.length / 3, pos = new Float32Array(this.p), t = new BufferGeometry();
    t.setAttribute('position', new BufferAttribute(pos, 3)); t.setIndex(new BufferAttribute(new Uint32Array(this.ix), 1));
    const izv = this.ix.slice(), bvh = new MeshBVH(t, { targetLeafSize: 6 }), ray = new Ray(), N = new Vector3(), q = new Quaternion(), Y = new Vector3(0, 1, 0);
    const smeri = Array.from({ length: zarkov }, (_, i) => { const u = (i + 0.5) / zarkov, r = Math.sqrt(u), f = i * 2.399963; return new Vector3(r * Math.cos(f), Math.sqrt(1 - u), r * Math.sin(f)); });
    const zakopano = new Uint8Array(n), rabi = new Uint8Array(n); for (const i of izv) rabi[i] = 1;
    for (let i = 0; i < n; i++) {
      if (!rabi[i]) continue;
      N.fromArray(this.n, i * 3); q.setFromUnitVectors(Y, N);
      let z = 0, notri = 0, zunaj = 0;
      for (const s of smeri) {
        ray.direction.copy(s).applyQuaternion(q); ray.origin.fromArray(pos, i * 3).addScaledVector(N, 0.0012);
        const h = bvh.raycastFirst(ray, DoubleSide, 0, 0.45);
        if (!h) zunaj++; else { if (h.distance < doseg) z += 1 - h.distance / doseg; if (h.face!.normal.dot(ray.direction) > 0) notri++; }
        if (zunaj === 0 && notri >= zarkov * 0.6) break;
      }
      if (zunaj === 0 && notri >= zarkov * 0.6) { zakopano[i] = this.stalna.has(i) ? 0 : 1; z = zarkov * 0.8; }
      const k = 1 - moc * (z / zarkov); this.c[i * 3]! *= Math.pow(k, 0.7); this.c[i * 3 + 1]! *= k; this.c[i * 3 + 2]! *= Math.pow(k, 1.1);
    }
    // dolg trikotnik ima lahko zakrita oglišča in vidno sredino, zato ostane
    const kratek = (a: number, b: number): boolean => Math.hypot(pos[a * 3]! - pos[b * 3]!, pos[a * 3 + 1]! - pos[b * 3 + 1]!, pos[a * 3 + 2]! - pos[b * 3 + 2]!) < 0.055;
    this.ix = []; for (let i = 0; i < izv.length; i += 3) if (!(zakopano[izv[i]!] && zakopano[izv[i + 1]!] && zakopano[izv[i + 2]!] && kratek(izv[i]!, izv[i + 1]!) && kratek(izv[i + 1]!, izv[i + 2]!) && kratek(izv[i + 2]!, izv[i]!))) this.ix.push(izv[i]!, izv[i + 1]!, izv[i + 2]!);
  }
}

/* ---------- mreže ---------- */

/** Mreža (ni+1)×(nj+1) točk. `zapri` združi normale prvega in zadnjega stolpca. `celica` da vsaki celici svojo ostro barvo. */
export function mreza(ni: number, nj: number, f: (i: number, j: number, v: Vector3) => void, o: { zapri?: boolean; obrni?: boolean; celica?: (i: number, j: number) => number } = {}): BufferGeometry {
  const w = nj + 1, st = (ni + 1) * w, p = new Float32Array(st * 3), uv = new Float32Array(st * 2), v = new Vector3(), a = new Vector3();
  for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { f(i, o.zapri && j === nj ? 0 : j, v.set(0, 0, 0)); v.toArray(p, (i * w + j) * 3); }
  const d = (x: number, y: number): number => v.fromArray(p, x * 3).distanceTo(a.fromArray(p, y * 3));
  const T = 1 / 0.16; let sv = 0;
  // u po najdaljši vrstici, v po srednjem stolpcu
  let naj = 0, im = 0; for (let i = 0; i <= ni; i++) { let l = 0; for (let j = 0; j < nj; j++) l += d(i * w + j, i * w + j + 1); if (l > naj) { naj = l; im = i; } }
  const us: number[] = [0]; for (let j = 0; j < nj; j++) us.push(us[j]! + d(im * w + j, im * w + j + 1));
  const jm = nj >> 1;
  for (let i = 0; i <= ni; i++) { if (i) sv += d((i - 1) * w + jm, i * w + jm); for (let j = 0; j <= nj; j++) { uv[(i * w + j) * 2] = us[j]! * T; uv[(i * w + j) * 2 + 1] = sv * T; } }
  const ix: number[] = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const q = [i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] as [number, number, number, number];
    if (o.obrni) q.reverse();
    const B = [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] as const;
    for (const t of B) if (d(t[0], t[1]) > 1e-7 && d(t[1], t[2]) > 1e-7 && d(t[2], t[0]) > 1e-7) ix.push(...t);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.getAttribute('normal');
  const zlij = (l: number[]): void => { v.set(0, 0, 0); for (const k of l) v.add(a.fromBufferAttribute(N, k)); if (v.lengthSq() < 1e-9) return; v.normalize(); for (const k of l) N.setXYZ(k, v.x, v.y, v.z); };
  if (o.zapri) for (let i = 0; i <= ni; i++) zlij([i * w, i * w + nj]);
  // pola: vsa oglišča vrstice v isti točki
  for (const i of [0, ni]) if (d(i * w, i * w + (nj >> 1)) < 1e-6 && d(i * w, i * w + (nj >> 2)) < 1e-6) zlij(Array.from({ length: w }, (_, j) => i * w + j));
  if (!o.celica) return g;
  const cel = o.celica, P2: number[] = [], N2: number[] = [], U2: number[] = [], C2: number[] = [], I2: number[] = [], c = new Color();
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const z = P2.length / 3; c.set(cel(i, j));
    for (const k of [i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j]) {
      P2.push(p[k * 3]!, p[k * 3 + 1]!, p[k * 3 + 2]!); N2.push(N.getX(k), N.getY(k), N.getZ(k)); U2.push(uv[k * 2]!, uv[k * 2 + 1]!); C2.push(c.r, c.g, c.b);
    }
    if (o.obrni) I2.push(z + 2, z + 1, z, z + 3, z + 2, z); else I2.push(z, z + 1, z + 2, z, z + 2, z + 3);
  }
  const h = new BufferGeometry();
  h.setAttribute('position', new BufferAttribute(new Float32Array(P2), 3)); h.setAttribute('normal', new BufferAttribute(new Float32Array(N2), 3));
  h.setAttribute('uv', new BufferAttribute(new Float32Array(U2), 2)); h.setAttribute('color', new BufferAttribute(new Float32Array(C2), 3)); h.setIndex(I2);
  return h;
}

export const enakomerno = (n: number, a: number, b: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const polni = (n: number): number[] => enakomerno(n, -Math.PI, Math.PI);

/** Plašč telesa: vodoravni prerezi. Kot 0 je spredaj (+z), pozitivni proti +x. Vrstice od spodaj navzgor. */
export function plasc(ys: number[], koti: number[], r: (a: number, y: number, v: Vector3) => void, celica?: (a: number, y: number) => number): BufferGeometry {
  const cel = Math.abs(koti[koti.length - 1]! - koti[0]! - 2 * Math.PI) < 1e-6;
  return mreza(ys.length - 1, koti.length - 1, (i, j, v) => r(koti[j]!, ys[i]!, v), {
    zapri: cel, celica: celica && ((i, j) => celica((koti[j]! + koti[j + 1]!) / 2, (ys[i]! + ys[i + 1]!) / 2)),
  });
}

/** Zglajena vrednost skozi točke [x, y] (monotona kubična). */
export function krivulja(t: readonly (readonly [number, number])[]): (x: number) => number {
  const n = t.length, m: number[] = [];
  const s = (i: number): number => (t[i + 1]![1] - t[i]![1]) / (t[i + 1]![0] - t[i]![0]);
  for (let i = 0; i < n; i++) m.push(i === 0 ? s(0) : i === n - 1 ? s(n - 2) : s(i - 1) * s(i) <= 0 ? 0 : (2 * s(i - 1) * s(i)) / (s(i - 1) + s(i)));
  return (x) => {
    if (x <= t[0]![0]) return t[0]![1]; if (x >= t[n - 1]![0]) return t[n - 1]![1];
    let i = 0; while (x > t[i + 1]![0]) i++;
    const h = t[i + 1]![0] - t[i]![0], q = (x - t[i]![0]) / h, q2 = q * q, q3 = q2 * q;
    return (2 * q3 - 3 * q2 + 1) * t[i]![1] + (q3 - 2 * q2 + q) * h * m[i]! + (3 * q2 - 2 * q3) * t[i + 1]![1] + (q3 - q2) * h * m[i + 1]!;
  };
}

const cr = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function poKrivulji(t: readonly V3[], q: number, ven: Vector3): Vector3 {
  const n = t.length - 1, x = Math.min(n - 1e-6, Math.max(0, q * n)), i = Math.floor(x), f = x - i;
  const zr = (a: V3, b: V3): V3 => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]];
  const b = t[i]!, c = t[i + 1]!, a = t[i - 1] ?? zr(b, c), d = t[i + 2] ?? zr(c, b);
  return ven.set(cr(a[0], b[0], c[0], d[0], f), cr(a[1], b[1], c[1], d[1], f), cr(a[2], b[2], c[2], d[2], f));
}

export interface OPramen {
  seg?: number; rad?: number;
  /** Debelina v smeri `ven` glede na širino (1 = okroglo). */
  splosc?: number; ven?: V3 | ((t: number, p: Vector3, n: Vector3) => void);
  /** Zaključek: zaobljen (privzeto) ali raven. */
  konec?: boolean; zapri?: boolean;
  /** Zavoj preseka vzdolž. */
  celica?: (i: number, j: number) => number;
}
/** Pramen: zvita cev spremenljive debeline, po želji sploščena (lasje, šali, trakovi, brki). */
export function pramen(t: readonly V3[], r: number | ((t: number) => number), o: OPramen = {}): BufferGeometry {
  const seg = o.seg ?? 8, rad = o.rad ?? 7, k = o.splosc ?? 1, R = typeof r === 'number' ? () => r : r;
  // vrstice z dodatnimi obroči na koncih za zaobljen zaključek
  const vr: { t: number; s: number; d: number }[] = [];
  const cap = o.zapri ? [] : [[0, -1], [0.78, -0.6]];
  if (o.konec === false) vr.push({ t: 0, s: 0, d: 0 }); else for (const [s, d] of cap) vr.push({ t: 0, s: s!, d: d! });
  for (let i = 0; i <= seg; i++) vr.push({ t: i / seg, s: 1, d: 0 });
  if (o.konec === false) vr.push({ t: 1, s: 0, d: 0 }); else for (const [s, d] of [...cap].reverse()) vr.push({ t: 1, s: s!, d: -d! });
  const T: Vector3[] = [], N: Vector3[] = [], B: Vector3[] = [], C: Vector3[] = [], a = new Vector3(), b = new Vector3();
  let prej = new Vector3(0, 0, 1);
  for (const w of vr) {
    const c = new Vector3(), e = 1e-3;
    const pt = o.zapri ? [...t.slice(-2), ...t, ...t.slice(0, 3)] : t, q = o.zapri ? (x: number): number => (2 + (((x % 1) + 1) % 1) * t.length) / (pt.length - 1) : (x: number): number => x;
    poKrivulji(pt, q(w.t), c); poKrivulji(pt, q(o.zapri ? w.t : Math.max(0, w.t - e)), a); poKrivulji(pt, q(o.zapri ? w.t + e : Math.min(1, w.t + e)), b);
    const tan = b.clone().sub(a).normalize(), nn = new Vector3();
    if (typeof o.ven === 'function') o.ven(w.t, c, nn); else if (o.ven) nn.set(...o.ven); else nn.copy(prej);
    const bi = tan.clone().cross(nn).normalize(); if (!Number.isFinite(bi.x) || bi.lengthSq() < 0.5) bi.set(1, 0, 0);
    const no = bi.clone().cross(tan).normalize(); prej = no;
    T.push(tan); N.push(no); B.push(bi); C.push(c.addScaledVector(tan, w.d * R(w.t) * Math.min(1, k * 1.2)));
  }
  return mreza(vr.length - 1, rad, (i, j, v) => {
    const f = (j / rad) * Math.PI * 2, rr = R(vr[i]!.t) * vr[i]!.s;
    v.copy(C[i]!).addScaledVector(B[i]!, Math.cos(f) * rr).addScaledVector(N[i]!, Math.sin(f) * rr * k);
  }, { zapri: true, obrni: true, celica: o.celica });
}

/** Kupolica: polkrogla (malo čez ekvator) s temenom v +z. Brez skrite spodnje polovice. */
export function kupola(st = 10, vr = 4, do_ = 1.75): BufferGeometry {
  return mreza(vr, st, (i, j, v) => { const a = (i / vr) * do_, f = (j / st) * Math.PI * 2; v.set(Math.sin(a) * Math.cos(f), Math.sin(a) * Math.sin(f), Math.cos(a)); }, { zapri: true, obrni: true });
}
export const disk = (st = 10): BufferGeometry => mreza(1, st, (i, j, v) => { const f = (j / st) * Math.PI * 2; v.set(i * Math.cos(f), i * Math.sin(f), 0); }, { zapri: true, obrni: true });

/** Gumb/medaljon s pokončnim robom, teme v +z, polmer 1, debelina 1. */
export const plosca = (st = 12): BufferGeometry => mreza(3, st, (i, j, v) => { const f = (j / st) * Math.PI * 2, r = [0, 0.72, 1, 1][i]!, z = [1, 0.95, 0.55, 0][i]!; v.set(r * Math.cos(f), r * Math.sin(f), z); }, { zapri: true, obrni: true });

/* ---------- snov ---------- */

/** Mehka tkanina oziroma glina: barva oglišč × drobna vlakna z rahlim reliefom. uv (0,0) je gladka točka za kožo. */
export function snovLika(): MeshStandardMaterial {
  return snovDodatna('lik', () => {
    const n = 256, [c, g] = platno(n, n), [ch, gh] = platno(n, n), r = mulberry(11);
    g.fillStyle = '#f7f5f3'; g.fillRect(0, 0, n, n); gh.fillStyle = '#808080'; gh.fillRect(0, 0, n, n);
    for (let i = 0; i < 1500; i++) {
      const x = r() * n, y = r() * n, a = r() * 6.28, l = 5 + r() * 12, k = (r() - 0.5) * 1.6, sv = r() > 0.5;
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        if (x + dx < -20 || x + dx > n + 20 || y + dy < -20 || y + dy > n + 20) continue;
        for (const [q, w, al] of [[g, 1.6, 0.13], [gh, 2.4, 0.3]] as const) {
          q.strokeStyle = sv ? `rgba(255,255,255,${al})` : `rgba(${q === g ? '90,60,50' : '0,0,0'},${al * (q === g ? 0.6 : 1)})`; q.lineWidth = w; q.lineCap = 'round';
          q.beginPath(); q.moveTo(x + dx, y + dy); q.quadraticCurveTo(x + dx + Math.cos(a) * l * 0.5, y + dy + Math.sin(a) * l * 0.5, x + dx + Math.cos(a + k) * l, y + dy + Math.sin(a + k) * l); q.stroke();
        }
      }
    }
    for (const [x, y] of [[0, 0], [n - 3, 0], [0, n - 3], [n - 3, n - 3]] as const) { g.fillStyle = '#fff'; g.fillRect(x, y, 3, 3); gh.fillStyle = '#808080'; gh.fillRect(x, y, 3, 3); }
    const h = vTeksturo(ch, true); h.colorSpace = NoColorSpace;
    return new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.9, map: vTeksturo(c, true), bumpMap: h, bumpScale: 1.4 });
  }) as MeshStandardMaterial;
}

export const rad = (d: number): number => (d * Math.PI) / 180;
export const glad = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _x = new Color();
export const zmes = (c: Color, hex: number, k: number): void => { c.lerp(_x.set(hex), k); };
