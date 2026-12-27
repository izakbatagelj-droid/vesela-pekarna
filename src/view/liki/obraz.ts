import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';
import { mreza } from './gradnja';

/* Lobanja (superelipsoid s podbradkom) in obrazna mreža z oblikami (morph targets). Izhodišče je v višini oči. */

export interface OblikaGlave { rx: number; gor: number; dol: number; rz: number; /** razširitev lic */ lica: number; p?: number }

export class Lobanja {
  constructor(readonly o: OblikaGlave) {}
  private sir(yn: number): number { const t = Math.max(-1, Math.min(1, -yn + 0.15)); return 1 + this.o.lica * (t > 0 ? t * (2 - t) : t * 0.5); }
  /** Točka na površju v smeri d (enotski), z odmikom navzven. */
  tocka(d: Vector3, ven: Vector3, odmik = 0): Vector3 {
    const p = this.o.p ?? 2.25, n = Math.pow(Math.abs(d.x) ** p + Math.abs(d.y) ** p + Math.abs(d.z) ** p, -1 / p);
    const y = d.y * n, s = this.sir(y), ox = odmik;
    return ven.set(d.x * n * this.o.rx * s + d.x * ox, y * (y > 0 ? this.o.gor : this.o.dol) + d.y * ox, d.z * n * this.o.rz * (1 + (s - 1) * 0.6) + d.z * ox);
  }
  /** z površja spredaj pri danih x, y. */
  z(x: number, y: number): number {
    const p = this.o.p ?? 2.25, yn = y / (y > 0 ? this.o.gor : this.o.dol), s = this.sir(yn), q = 1 - Math.abs(yn) ** p - Math.abs(x / (this.o.rx * s)) ** p;
    return this.o.rz * (1 + (s - 1) * 0.6) * Math.pow(Math.max(0, q), 1 / p);
  }
  normala(x: number, y: number, ven: Vector3): Vector3 {
    const e = 0.004; return ven.set((this.z(x - e, y) - this.z(x + e, y)) / (2 * e), (this.z(x, y - e) - this.z(x, y + e)) / (2 * e), 1).normalize();
  }
  /** Polna mreža, zgoščena spredaj. */
  mreza(st = 28, vr = 16): BufferGeometry {
    const d = new Vector3();
    return mreza(vr, st, (i, j, v) => {
      const s = (j / st) * 2 - 1, a = Math.PI * (0.58 * s + 0.42 * s * s * s), e = -Math.PI / 2 + (Math.PI * i) / vr;
      this.tocka(d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), v);
    }, { zapri: true });
  }
}

export interface OpisObraza {
  oci?: { x: number; y: number; hx: number; hy: number };
  obrvi: { barva: number; y?: number; l?: number; r?: number; lok?: number; x?: number };
  usta?: { y?: number; w?: number; barva?: number; povrsina?: Lobanja };
  pege?: number; 
}

/** Vrstni red oblik v mreži obraza. */
export const OBLIKE = ['mezik', 'smejOci', 'poglejX', 'poglejY', 'obrviGor', 'obrviSkrb', 'obrviMisel', 'ustaOdprta', 'ustaSkrb', 'ustaO', 'ustaMisel'] as const;
export type Oblika = (typeof OBLIKE)[number];
type Stanje = Partial<Record<Oblika, number>>;

export function zgradiObraz(L: Lobanja, o: OpisObraza): BufferGeometry {
  const oc = o.oci ?? { x: 0.068, y: 0, hx: 0.0175, hy: 0.0325 };
  const barve: number[] = [], uv0: number[] = [], ix: number[] = []; let prvi = true;
  const c = new Color();
  const usP = o.usta?.povrsina ?? L;

  const naredi = (s: Stanje): { p: number[]; n: number[] } => {
    const p: number[] = [], n: number[] = [], nn = new Vector3();
    const k = (x: Oblika): number => s[x] ?? 0;
    const daj = (x: number, y: number, dz: number, P: Lobanja, hex: number, nx?: number, ny?: number): void => {
      P.normala(x, y, nn);
      p.push(x + nn.x * dz * 0.4, y + nn.y * dz * 0.4, P.z(x, y) + dz);
      if (nx !== undefined) nn.set(nn.x + nx, nn.y + ny!, nn.z).normalize();
      n.push(nn.x, nn.y, nn.z);
      if (prvi) { c.set(hex); barve.push(c.r, c.g, c.b); uv0.push(0, 0); }
    };
    const pahljaca = (z: number, st: number, obrocev: number): void => {
      if (!prvi) return;
      for (let j = 0; j < st; j++) ix.push(z, z + 1 + j, z + 1 + ((j + 1) % st));
      for (let r = 1; r < obrocev; r++) for (let j = 0; j < st; j++) { const a = z + 1 + (r - 1) * st + j, b = z + 1 + (r - 1) * st + ((j + 1) % st), d = a + st, e = b + st; ix.push(a, d, e, a, e, b); }
    };
    // oči
    for (const st of [-1, 1]) {
      const cx = st * oc.x + k('poglejX') * 0.013, cy = oc.y + k('poglejY') * 0.011, m = k('mezik'), sm = k('smejOci');
      const tocka = (u: number, v: number, dz: number, hex: number, nx?: number, ny?: number): void => {
        let x = u * oc.hx, y = v * oc.hy, z = dz;
        if (m) { x = u * oc.hx * 1.18; y = v * oc.hy * 0.11 + oc.hy * (-0.32 + 0.3 * u * u); z = 0.0035; }
        if (sm) { x = u * oc.hx * 1.3; y = v * oc.hy * 0.13 + oc.hy * (0.28 - 0.62 * u * u); z = 0.0035; }
        daj(cx + x, cy + y, z, L, hex, m || sm ? undefined : nx, ny);
      };
      let z = p.length / 3; tocka(0, 0, 0.0085, 0x1a1210);
      for (const r of [0.6, 0.9, 1]) for (let j = 0; j < 14; j++) { const f = (j / 14) * 6.2832; tocka(r * Math.cos(f), r * Math.sin(f), 0.0015 + 0.007 * Math.sqrt(1 - r * r), 0x1a1210, r * Math.cos(f) * 0.9, r * Math.sin(f) * 0.6); }
      pahljaca(z, 14, 3);
      // odsev izgine, ko se oko zapre
      z = p.length / 3; const zap = m || sm ? 1 : 0;
      for (let j = -1; j < 9; j++) { const f = (j / 9) * 6.2832, r = j < 0 || zap ? 0 : 1; const y = zap ? -0.3 : 0.47;
        daj(cx + (zap ? 0 : 0.0025 + r * Math.cos(f) * 0.0052), cy + y * oc.hy + r * Math.sin(f) * 0.0072, zap ? -0.004 : 0.0098, L, 0xffffff); }
      pahljaca(z, 9, 1);
    }
    // obrvi: sploščene kapsule po površini
    const ob = o.obrvi, bl = ob.l ?? 0.021, br = ob.r ?? 0.0062, by = ob.y ?? 0.064, lok = ob.lok ?? 0.009, bx = ob.x ?? oc.x + 0.004;
    for (const st of [-1, 1]) {
      const z = p.length / 3, NS = 8, NR = 6;
      for (let i = 0; i <= NS; i++) {
        const t = (i / NS) * 2 - 1; // −1 notranji konec, 1 zunanji
        const deb = br * Math.pow(Math.max(0, 1 - Math.abs(t) ** 4), 0.5) * (1 - 0.18 * t);
        const X = st * (bx + t * bl), kr = t + k('obrviSkrb') * 0;
        let y = by + lok * (1 - t * t) - 0.35 * lok * kr;
        y += k('obrviGor') * 0.017;
        y += k('obrviSkrb') * (0.006 - 0.013 * t - 0.4 * lok * (1 - t * t));
        y += k('obrviMisel') * (st > 0 ? 0.018 + 0.004 * t : -0.008 + 0.006 * t);
        for (let j = 0; j < NR; j++) { const f = (j / NR) * 6.2832; daj(X, y + Math.sin(f) * deb, 0.002 + (0.6 + Math.cos(f)) * deb * 0.75, L, ob.barva, 0, Math.sin(f) * 1.1); }
      }
      if (prvi) for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) {
        if (j === 2 || j === 3) continue; // zadnja stran je v koži
        const a = z + i * NR + j, b = z + i * NR + ((j + 1) % NR), d = a + NR, e = b + NR;
        if (st > 0) ix.push(a, d, e, a, e, b); else ix.push(a, e, d, a, b, e);
      }
    }
    // usta: vrstice od zgornje ustnice do jezika in spodnje ustnice
    const u0 = o.usta ?? {}, W = u0.w ?? 0.038, uy = u0.y ?? -0.09, BU = u0.barva ?? 0x7c1f17, NU = 14;
    const od = k('ustaOdprta'), sk = k('ustaSkrb'), oo = k('ustaO'), mi = k('ustaMisel');
    const sir = od ? W * 1.12 : sk ? W * 0.62 : oo ? 0.0165 : mi ? W * 0.55 : W;
    const cx = mi ? 0.012 : 0;
    const zg = (u: number): number => od ? 0.011 * u * u + 0.002 : sk ? 0.004 - 0.0105 * u * u : oo ? 0.021 * Math.sqrt(1 - u * u) - 0.004 : mi ? 0.004 * u + 0.0005 : 0.0165 * u * u - 0.004;
    const de = (u: number): number => { const e = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** (od ? 2.6 : oo ? 2 : 10))); return od ? 0.052 * e : oo ? 0.042 * Math.sqrt(1 - u * u) : 0.0062 * e; };
    const jez = (u: number): number => (od ? 0.023 * Math.max(0, 1 - (u / 0.72) ** 2) ** 0.5 : oo ? 0.008 * Math.max(0, 1 - (u / 0.6) ** 2) : 0);
    const z = p.length / 3, TEMNA = 0x6b1714, JEZIK = 0xd8503f;
    const vr: [(u: number) => number, number][] = [
      [(u) => zg(u) + 0.0012, BU], [(u) => zg(u) - 0.0025 * Math.min(1, de(u) / 0.006), BU], [(u) => zg(u) - 0.5 * (de(u) - jez(u)), TEMNA],
      [(u) => zg(u) - de(u) + jez(u), TEMNA], [(u) => zg(u) - de(u) + jez(u), JEZIK], [(u) => zg(u) - de(u) + Math.min(0.002, jez(u)), JEZIK], [(u) => zg(u) - de(u), BU],
    ];
    for (const [f, hex] of vr) for (let j = 0; j <= NU; j++) { const q = (j / NU) * 2 - 1, u = Math.sin((q * Math.PI) / 2) * 0.4 + q * 0.6; daj(cx + u * sir, uy + f(u), 0.0028, usP, hex); }
    if (prvi) for (let i = 0; i < vr.length - 1; i++) { if (i === 3) continue; for (let j = 0; j < NU; j++) { const a = z + i * (NU + 1) + j, d = a + NU + 1; ix.push(a, d, d + 1, a, d + 1, a + 1); } }
    // pege
    if (o.pege !== undefined) for (const st of [-1, 1]) for (const [x, y] of [[0.075, -0.052], [0.095, -0.045], [0.112, -0.055], [0.085, -0.068], [0.104, -0.072]] as const) {
      const q = p.length / 3; daj(st * x, y, 0.0022, L, o.pege); for (let j = 0; j < 6; j++) daj(st * x + 0.0032 * Math.cos(j * 1.0472), y + 0.0028 * Math.sin(j * 1.0472), 0.002, L, o.pege);
      pahljaca(q, 6, 1);
    }
    return { p, n };
  };

  const osn = naredi({}); prvi = false;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(osn.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(osn.n), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv0), 2)); g.setAttribute('color', new BufferAttribute(new Float32Array(barve), 3));
  g.setIndex(ix);
  g.morphTargetsRelative = true;
  g.morphAttributes.position = OBLIKE.map((k) => { const q = naredi({ [k]: 1 }).p; return new BufferAttribute(new Float32Array(q.map((x, i) => x - osn.p[i]!)), 3); });
  g.computeBoundingSphere();
  return g;
}
