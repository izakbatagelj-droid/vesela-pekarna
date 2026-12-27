/** Pomočniki okolja: hitre ploskve, posneti kvadri, letve po poti in zastrtost z eno skupno okolico. */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { uvSkatla, type Gradnik, type Kos, type V3 } from '../kit/geo';

export type Uv4 = readonly [number, number, number, number]; // u0 v0 u1 v1
const _c = new Color();

/** Svetlejši/temnejši odtenek iste barve (f = 1 brez spremembe). */
export function odtenek(hex: number, f: number): number {
  const k = (s: number): number => Math.max(0, Math.min(255, Math.round(((hex >> s) & 255) * f)));
  return (k(16) << 16) | (k(8) << 8) | k(0);
}
export function mesaj(a: number, b: number, t: number): number {
  const k = (s: number): number => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (k(16) << 16) | (k(8) << 8) | k(0);
}

/** Neposredno polnjenje oglišč, brez vmesnih geometrij (listje, ploščice, tla). */
export class Kup {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
  oglisce(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: Color): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r, c.g, c.b);
    return this.p.length / 3 - 1;
  }
  /** Štirikotnik a-b-c-d v nasprotni smeri urnega kazalca. */
  stiri(a: V3, b: V3, c: V3, d: V3, n: V3, uv: readonly (readonly [number, number])[], barva: number | readonly number[]): void {
    const k = this.p.length / 3;
    [a, b, c, d].forEach((t, j) => { _c.set(typeof barva === 'number' ? barva : barva[j]!); this.oglisce(t[0], t[1], t[2], n[0], n[1], n[2], uv[j]![0], uv[j]![1], _c); });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  get prazen(): boolean { return this.i.length === 0; }
  geometrija(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.c), 3));
    g.setIndex(new BufferAttribute(new Uint32Array(this.i), 1));
    return g;
  }
}

/** Kvader s posnetimi robovi: 44 trikotnikov, mehke normale na robu dajo videz zaobljenosti. Središče v izhodišču. */
export function kvader(w: number, h: number, d: number, r = 0.012): BufferGeometry {
  const b = Math.min(r, w * 0.49, h * 0.49, d * 0.49), H = [w / 2, h / 2, d / 2];
  const p: number[] = [], n: number[] = [], ix: number[] = [];
  const id = new Map<string, number>();
  for (let o = 0; o < 3; o++) for (const s of [1, -1]) {
    const A = (o + 1) % 3, B = (o + 2) % 3;
    const k = p.length / 3;
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const t = [0, 0, 0], m = [0, 0, 0];
      t[o] = s * H[o]!; t[A] = sa * (H[A]! - b); t[B] = sb * (H[B]! - b); m[o] = s;
      const zn = [0, 0, 0]; zn[o] = s; zn[A] = sa; zn[B] = sb;
      id.set(`${o}:${zn.join()}`, p.length / 3); p.push(...t); n.push(...m);
    }
    if (s > 0) ix.push(k, k + 1, k + 2, k, k + 2, k + 3); else ix.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const v = (o: number, z: number[]): number => id.get(`${o}:${z.join()}`)!;
  const tri = (a: number, b2: number, c: number): void => { // orientacija navzven
    const P = (i: number): number[] => p.slice(i * 3, i * 3 + 3); const [q, e, f] = [P(a), P(b2), P(c)] as [number[], number[], number[]];
    const u = [e[0]! - q[0]!, e[1]! - q[1]!, e[2]! - q[2]!], w2 = [f[0]! - q[0]!, f[1]! - q[1]!, f[2]! - q[2]!];
    const cx = u[1]! * w2[2]! - u[2]! * w2[1]!, cy = u[2]! * w2[0]! - u[0]! * w2[2]!, cz = u[0]! * w2[1]! - u[1]! * w2[0]!;
    if (cx * (q[0]! + e[0]! + f[0]!) + cy * (q[1]! + e[1]! + f[1]!) + cz * (q[2]! + e[2]! + f[2]!) > 0) ix.push(a, b2, c); else ix.push(a, c, b2);
  };
  for (let o = 0; o < 3; o++) { // robovi vzdolž osi o
    const A = (o + 1) % 3, B = (o + 2) % 3;
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const z0 = [0, 0, 0], z1 = [0, 0, 0]; z0[o] = -1; z1[o] = 1; z0[A] = z1[A] = sa; z0[B] = z1[B] = sb;
      const a = v(A, z0), b2 = v(A, z1), c = v(B, z1), e = v(B, z0);
      tri(a, b2, c); tri(a, c, e);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(v(0, [x, y, z]), v(1, [x, y, z]), v(2, [x, y, z]));
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
  g.setIndex(ix);
  return g;
}

/** Kvader brez hrbtne strani (-z), za čelne plošče in letvice ob podlagi. */
export function celo(w: number, h: number, d: number, r = 0.008): BufferGeometry {
  const g = kvader(w, h, d, r), p = g.getAttribute('position'), a = g.index!.array, z = -d / 2 + Math.min(r, d * 0.49) + 1e-5, ix: number[] = [];
  for (let i = 0; i < a.length; i += 3) { const [q, s, t] = [a[i]!, a[i + 1]!, a[i + 2]!]; if (p.getZ(q) > z || p.getZ(s) > z || p.getZ(t) > z) ix.push(q, s, t); }
  g.setIndex(ix); return g;
}

let premik = 0;
/** Lesen kvader z letnicami vzdolž osi; vsak kos dobi drug izsek teksture. */
export function deska(w: number, h: number, d: number, vzdolz: 'x' | 'y' | 'z' = 'x', r = 0.012): BufferGeometry {
  const g = uvSkatla(kvader(w, h, d, r), 0.7, vzdolz), uv = g.getAttribute('uv');
  premik = (premik + 0.377) % 7;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + premik, uv.getY(i) + premik * 1.7);
  return g;
}

export type T2 = readonly [number, number];
/** Pot po robu ločne odprtine; `zunaj` jo razširi navzven. Odprta pot se začne in konča spodaj. */
export function potLoka(x: number, sirina: number, y0: number, vrh: number, zunaj = 0, seg = 24): T2[] {
  const r = sirina / 2 + zunaj, cy = vrh - sirina / 2, t: T2[] = [[x - r, y0 - zunaj]];
  for (let i = 0; i <= seg; i++) { const a = Math.PI - (Math.PI * i) / seg; t.push([x + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  t.push([x + r, y0 - zunaj]);
  return t;
}
/** Višina loka nad točko x. */
export const lok = (x: number, sirina: number, vrh: number) => (q: number): number => {
  const r = sirina / 2, d = Math.min(r, Math.abs(q - x)); return vrh - r + Math.sqrt(r * r - d * d);
};

/** Letev s posnetim pravokotnim prerezom po ravninski poti (ravnina xy, debelina po z, središče z = 0). */
export function letev(pot: readonly T2[], sirina: number, globina: number, zaprta = false, r = 0.015): BufferGeometry {
  const a = sirina / 2, b = globina / 2, e = Math.min(r, a * 0.9, b * 0.9);
  const prerez: T2[] = [[a, -b + e], [a, b - e], [a - e, b], [-a + e, b], [-a, b - e], [-a, -b + e], [-a + e, -b], [a - e, -b]];
  const m = pot.length, p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = [];
  const os: { x: number; y: number; nx: number; ny: number; s: number }[] = [];
  let dol = 0;
  for (let i = 0; i < m; i++) {
    const P = pot[i]!, L = pot[i - 1] ?? (zaprta ? pot[m - 1]! : null), D = pot[i + 1] ?? (zaprta ? pot[0]! : null);
    const sm = (q: T2 | null, w: T2 | null): T2 | null => { if (!q || !w) return null; const l = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return [(w[0] - q[0]) / l, (w[1] - q[1]) / l]; };
    const t0 = sm(L, P) ?? sm(P, D)!, t1 = sm(P, D) ?? t0;
    let nx = -(t0[1] + t1[1]), ny = t0[0] + t1[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const s = 1 / Math.max(0.5, nx * -t0[1] + ny * t0[0]);
    if (i) dol += Math.hypot(P[0] - pot[i - 1]![0], P[1] - pot[i - 1]![1]);
    os.push({ x: P[0], y: P[1], nx, ny, s }); uv.length = uv.length; os[i]!.s = s; (os[i] as { d?: number }).d = dol;
  }
  const kosov = zaprta ? m : m - 1;
  for (let k = 0; k < 8; k++) {
    const A = prerez[k]!, B = prerez[(k + 1) % 8]!;
    const ravna = k % 2 === 0; // ravne stranice imajo ravno normalo, posnetki mehko
    const nor = (q: number): T2 => { const [f, h] = ravna ? [k, k] : q ? [k + 1, k + 1] : [k - 1, k - 1]; void h; return [[1, 0], [0, 1], [-1, 0], [0, -1]][((f % 8) + 8) % 8 / 2] as unknown as T2; };
    const z0 = p.length / 3;
    for (let i = 0; i < m; i++) for (const q of [0, 1]) {
      const [u, w] = q ? B : A, o = os[i]!, N = nor(q);
      p.push(o.x + o.nx * u * o.s, o.y + o.ny * u * o.s, w); n.push(o.nx * N[0], o.ny * N[0], N[1]);
      uv.push((o as { d?: number }).d! * 0.7, (q ? 0.05 : 0) + k * 0.11);
    }
    for (let i = 0; i < kosov; i++) { const j = (i + 1) % m, a0 = z0 + i * 2, b0 = z0 + j * 2; ix.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
  }
  // zagotovi usmerjenost navzven
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix);
  return usmeri(g);
}

/** Obrne trikotnike, ki ne gledajo v smer svojih normal. */
export function usmeri(g: BufferGeometry): BufferGeometry {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.index!;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), m = new Vector3();
  for (let i = 0; i < ix.count; i += 3) {
    const [x, y, z] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y).sub(a); c.fromBufferAttribute(p, z).sub(a); b.cross(c);
    m.fromBufferAttribute(n, x); a.fromBufferAttribute(n, y); m.add(a); a.fromBufferAttribute(n, z); m.add(a);
    if (b.dot(m) < 0) { ix.setX(i + 1, z); ix.setX(i + 2, y); }
  }
  return g;
}

type Pravokotnik = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
/**
 * Izloči trikotnike, ki jih z nobenega oglišča kvadra `box` ni mogoče videti od spredaj. Za enostranske mreže, ki ne mečejo sence.
 */
export function brezHrbtov(g: BufferGeometry, box: Pravokotnik): BufferGeometry {
  const p = g.getAttribute('position').array, a = g.index!.array, ven: number[] = [];
  for (let i = 0; i < a.length; i += 3) {
    const q = a[i]! * 3, r = a[i + 1]! * 3, s = a[i + 2]! * 3, x = p[q]!, y = p[q + 1]!, z = p[q + 2]!;
    const ux = p[r]! - x, uy = p[r + 1]! - y, uz = p[r + 2]! - z, vx = p[s]! - x, vy = p[s + 1]! - y, vz = p[s + 2]! - z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    // najbolj ugodno oglišče kvadra v smeri normale
    if (nx * ((nx > 0 ? box[1] : box[0]) - x) + ny * ((ny > 0 ? box[3] : box[2]) - y) + nz * ((nz > 0 ? box[5] : box[4]) - z) > 0) ven.push(a[i]!, a[i + 1]!, a[i + 2]!);
  }
  g.setIndex(new BufferAttribute(new Uint32Array(ven), 1)); return g;
}
/** Ohrani le trikotnike zunaj sobe, ki se vidijo skozi katero od odprtin (ravnina z ali x, z varnostnim robom). */
export function skoziOdprtine(g: BufferGeometry, odprtine: readonly { os: 'x' | 'z'; d: number; a0: number; a1: number; y0: number; y1: number }[], oci: readonly V3[], rob = 0.3): BufferGeometry {
  const p = g.getAttribute('position').array, a = g.index!.array, ven: number[] = [];
  const vidno = (x: number, y: number, z: number): boolean => {
    for (const o of odprtine) {
      const q = o.os === 'z' ? z : x; if (Math.sign(q - o.d) !== Math.sign(o.d)) continue;
      for (const e of oci) {
        const f = (o.d - (o.os === 'z' ? e[2] : e[0])) / (q - (o.os === 'z' ? e[2] : e[0])), v = e[1] + (y - e[1]) * f; if (v < o.y0 - rob || v > o.y1 + rob) continue;
        const h = o.os === 'z' ? e[0] + (x - e[0]) * f : e[2] + (z - e[2]) * f; if (h > o.a0 - rob && h < o.a1 + rob) return true;
      }
    }
    return false;
  };
  for (let i = 0; i < a.length; i += 3) {
    const [q, r, s] = [a[i]! * 3, a[i + 1]! * 3, a[i + 2]! * 3], c = (k: number): number => (p[q + k]! + p[r + k]! + p[s + k]!) / 3;
    if (vidno(c(0), c(1), c(2)) || [q, r, s].some((k) => vidno(p[k]!, p[k + 1]!, p[k + 2]!))) ven.push(a[i]!, a[i + 1]!, a[i + 2]!);
  }
  g.setIndex(new BufferAttribute(new Uint32Array(ven), 1)); return g;
}

/** Zastrtost ob skupni okolici. Faktorje shranimo, da menjava barv ne zahteva novega računanja. */
export class Zastrtost {
  private bvh: MeshBVH; private smeri: Vector3[] = [];
  constructor(okolica: BufferGeometry[]) {
    let nv = 0, ni = 0; for (const g of okolica) { nv += g.getAttribute('position').count; ni += g.index!.count; }
    const p = new Float32Array(nv * 3), ix = new Uint32Array(ni); let a = 0, b = 0;
    for (const g of okolica) {
      p.set(g.getAttribute('position').array as Float32Array, a * 3); const q = g.index!.array;
      for (let i = 0; i < q.length; i++) ix[b + i] = q[i]! + a;
      a += g.getAttribute('position').count; b += q.length;
    }
    const c = new BufferGeometry(); c.setAttribute('position', new BufferAttribute(p, 3)); c.setIndex(new BufferAttribute(ix, 1));
    this.bvh = new MeshBVH(c, { targetLeafSize: 8 });
  }
  /** `razdeljena`: sosednje celice imajo podvojena oglišča na mreži, zato rezultat delimo po položaju. */
  faktorji(g: BufferGeometry, zarkov = 12, doseg = 0.35, moc = 0.8, meja?: (x: number, y: number, z: number) => boolean, razdeljena = false): Float32Array {
    if (this.smeri.length !== zarkov) {
      this.smeri = Array.from({ length: zarkov }, (_, i) => { const u = (i + 0.5) / zarkov, r = Math.sqrt(u), f = i * 2.399963; return new Vector3(r * Math.cos(f), Math.sqrt(1 - u), r * Math.sin(f)); });
    }
    const p = g.getAttribute('position').array, n = g.getAttribute('normal').array, m = p.length / 3, ven = new Float32Array(m).fill(1), ze = razdeljena ? new Map<number, number>() : null, ray = new Ray(), o = ray.origin, d = ray.direction;
    for (let i = 0, j = 0; i < m; i++, j += 3) {
      const x = p[j]!, y = p[j + 1]!, z = p[j + 2]!; if (meja && !meja(x, y, z)) continue;
      const nx = n[j]!, ny = n[j + 1]!, nz = n[j + 2]!, l = 1 / (Math.hypot(nx, ny, nz) || 1), a = nx * l, b = ny * l, c = nz * l;
      const k = ze ? (Math.round((x + 8) * 250) * 4096 + Math.round((y + 1) * 250)) * 4096 + Math.round((z + 8) * 250) : 0;
      if (ze) { const s = ze.get(k); if (s !== undefined) { ven[i] = s; continue; } }
      // ortonormirana baza okoli normale (Duff in sod.)
      const s = c >= 0 ? 1 : -1, q = -1 / (s + c), r = a * b * q, tx = 1 + s * a * a * q, ty = s * r, tz = -s * a, ux = r, uy = s + b * b * q, uz = -b;
      o.set(x + a * 0.004, y + b * 0.004, z + c * 0.004); let zas = 0;
      for (const e of this.smeri) {
        d.set(tx * e.x + a * e.y + ux * e.z, ty * e.x + b * e.y + uy * e.z, tz * e.x + c * e.y + uz * e.z);
        const t = this.bvh.raycastFirst(ray, DoubleSide, 0, doseg); if (t) zas += 1 - t.distance / doseg;
      }
      ven[i] = 1 - moc * (zas / zarkov); ze?.set(k, ven[i]!);
    }
    return ven;
  }
  /** 0 = v senci, 1 = na soncu. */
  sonce(g: BufferGeometry, smer: Vector3, doseg = 40): Float32Array {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), ven = new Float32Array(p.count), ray = new Ray(), N = new Vector3();
    ray.direction.copy(smer);
    for (let i = 0; i < p.count; i++) {
      N.fromBufferAttribute(n, i); if (N.dot(smer) <= 0) continue;
      if (p.getZ(i) < -17) { ven[i] = 1; continue; } // daleč senc ne ločimo več
      ray.origin.fromBufferAttribute(p, i).addScaledVector(N, 0.14);
      ven[i] = this.bvh.raycastFirst(ray, DoubleSide, 0.01, doseg) ? 0 : 1;
    }
    return ven;
  }
}

/** Barve × zastrtost, z rahlo toplim odtenkom potemnitve. */
export function potemni(g: BufferGeometry, f: Float32Array): BufferGeometry {
  const c = g.getAttribute('color');
  for (let i = 0; i < c.count; i++) { const k = f[i]!; if (k !== 1) c.setXYZ(i, c.getX(i) * Math.pow(k, 0.75), c.getY(i) * k, c.getZ(i) * Math.pow(k, 1.12)); }
  return g;
}

/** Krajši zapis za več enakih kosov. */
export function veckrat(g: Gradnik, f: () => BufferGeometry, k: Omit<Kos, 'na'>, mesta: readonly V3[]): void { for (const na of mesta) g.dodaj(f(), { ...k, na }); }
