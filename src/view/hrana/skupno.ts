import type { Vector3 } from 'three';
import type { IzdelekId, Okras } from '../../core/tipi';
import { sum3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { Barvilo, gl, kl, lin, mat, me, Model, nakljucje, Zmes, type FBarva, type V3 } from './zmes';

/** Normalizirano stanje kosa, kot ga dobijo graditelji. */
export interface S {
  id: IzdelekId;
  k: number;
  /** opravljene enote */
  n: number;
  /** napredek koraka 0..1 */
  t: number;
  p: number;
  limona: boolean;
  okrasi: readonly Okras[];
}
export type Graditelj = (m: Model, s: S) => void;

export type Rampa = readonly [number, number, number];
export const TESTO = 0xf8e3b6;
export const ZLATA: Rampa = [0xf5c56e, 0xdb903b, 0x9b4f1b];
export const RJAVA: Rampa = [0xd8964c, 0xb3632b, 0x753715];
export const MASLENA: Rampa = [0xf9cf7c, 0xe2953a, 0x9f501a];

/** Barva testa glede na pečenost; b je krajevna zapečenost 0 (svetel žleb) .. 1 (rob). */
export function peka(o: Barvilo, p: number, b: number, R: Rampa = ZLATA, surovo = TESTO): Barvilo {
  const q = kl(b);
  o.je(surovo).v(0xe9c98c, (1 - q) * 0.12);
  if (p > 0) {
    const r = o.r, g = o.g, bb = o.b, e = gl(0, 1, p);
    if (q < 0.5) o.je(R[0]).v(R[1], q * 2); else o.je(R[1]).v(R[2], q * 2 - 1);
    // vmes gre skozi bledo zlato, da napol pečeno testo ni rožnato
    const z = lin(0xf9d58c), a = (1 - e) * (1 - e), m = 2 * e * (1 - e), k = e * e;
    o.r = r * a + z[0] * m + o.r * k; o.g = g * a + z[1] * m + o.g * k; o.b = bb * a + z[2] * m + o.b * k;
  }
  if (p > 1) { const z = gl(1, 2, p); o.v(0x6b4028, z * (0.75 + q * 0.25)).v(0x2c1d17, z * (0.25 + q * 0.75)); o.lesk *= 1 - z * 0.5; }
  return o;
}
/** Zažgano obarva tudi nadeve. */
export const osmodi = (o: Barvilo, p: number, moc = 0.75): Barvilo => { const z = p > 1 ? gl(1, 2, p) * moc : 0; o.prah *= 1 - z * 0.7; return o.v(0x33211a, z); };

export const sum = (x: number, y: number, z: number, f: number): number => sum3(x * f + 31, y * f + 17, z * f + 53);
export const naj = Math.max;

/* ---------- testo ---------- */

/** Kepa surovega testa. gladko 0 = grobo, 1 = gladka krogla; dlan = globina vdolbine od dlani. */
export function kepa(h: Zmes, r: number, H: number, o: { gladko?: number; dlan?: number; rz?: number; na?: V3; nu?: number; nv?: number; barva?: number; moka?: number; seme?: number } = {}): void {
  const g = o.gladko ?? 1, d = o.dlan ?? 0, z = o.seme ?? 0;
  h.hleb({
    rx: r * (1 + d * 0.16), rz: (o.rz ?? r) * (1 - d * 0.05), H: H * (1 - d * 0.2), ex: 2, ep: 2.35, nu: o.nu ?? 36, nv: o.nv ?? 20, m: mat(o.na), prah: o.moka ?? 0.22,
    def: (p, rho, a, v) => {
      const s = (sum(p.x + z, p.y, p.z, 26) - 0.5) * 0.3 * (1 - g) + (sum(p.x, p.y + z, p.z, 60) - 0.5) * 0.1 * (1 - g);
      p.x *= 1 + s; p.z *= 1 + s; if (v > -0.9) p.y *= 1 + s * 0.8;
      if (d > 0 && v > 0) for (const x0 of [-0.42, 0.42]) { // dve dlani
        const q = Math.hypot((p.x / r - x0) * 1.9, (p.z / r - 0.1) * 1.25); p.y -= H * 0.62 * d * Math.exp(-q * q * 4) * v;
      }
      void rho; void a;
    },
  }, (c, x, y, zz, _nx, ny) => { c.je(o.barva ?? TESTO).senca(ny > 0 ? d * 0.3 * gl(0.75, 0.42, y / (H * (1 - d * 0.2))) * gl(1, 0.6, Math.hypot(x, zz) / r) : 0).senca((1 - gl(0, H * 0.35, y)) * 0.12 + gl(0.9, 0.5, ny) * 0.03).v(0xeccf95, (1 - g) * sum(x, y, zz, 60) * 0.5); });
}

/**
 * Štruca testa vzdolž x, ki jo rezi strgala postopno ločijo na kose.
 * rezi[i] je napredek i-tega reza 0..1; kosi se ob tem odmaknejo in zaoblijo.
 */
export function deljenje(h: Zmes, L: number, D: number, H: number, rezi: readonly number[], barva = TESTO): void {
  const N = rezi.length + 1, r = nakljucje(5);
  let x = 0; const X: number[] = []; for (let i = 0; i < N; i++) { X.push(x); x += rezi[i] !== undefined ? gl(0.3, 1, rezi[i]!) * 0.024 : 0; }
  for (let i = 0; i < N; i++) {
    const l = i ? kl(rezi[i - 1]!) : 1, d = i < N - 1 ? kl(rezi[i]!) : 1, a0 = -L / 2 + (L * i) / N, a1 = a0 + L / N, dx = X[i]! - x / 2, zj = r();
    // zunanji profil cele štruce, na rezih se zarežemo proti nič
    const cela = (q: number): number => Math.pow(naj(0, 1 - Math.pow(Math.abs(q / (L / 2)), 2.8)), 0.42);
    const vs = [0, 0.03, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9, 0.97, 1];
    h.ploskev(22, 10, (u, v, p) => {
      const X0 = me(a0, a1, v), th = u * Math.PI * 2, kos = Math.pow(naj(0, 1 - Math.pow(Math.abs(v * 2 - 1), 2.6)), 0.45);
      const e = gl(0, 1, me(l, d, gl(0.2, 0.8, v))), c = v === 0 || v === 1 ? cela(X0) * (1 - e) : me(cela(X0), kos * me(1, 0.94, zj), e);
      const cz = Math.cos(th), sy = Math.sin(th);
      p.set(X0 + dx, naj(0, H * 0.46 + sy * H * 0.5 * me(0.75, 1, c)) * me(0.35, 1, Math.sqrt(c)) * (c > 0 ? 1 : 0.9), Math.sign(cz) * Math.pow(Math.abs(cz), 0.85) * D * 0.5 * c);
      if (c === 0) p.y = H * 0.4 * 0.35;
    }, (c, _x, y, _z, _nx, ny, _nz, _u, v) => { c.prah = 0.2; const ob = v < 0.5 ? l * (1 - gl(0, 0.12, v)) : d * gl(0.88, 1, v); c.je(barva).v(0xe5c283, kl(ob) * 0.5).senca((1 - gl(0, H * 0.35, y)) * 0.14 + (ny < 0 ? 0.05 : 0)); }, { zu: true, vs, obrni: true });
  }
}

/** Plošča testa s superelipsastim tlorisom; robovi mehki. */
export function plosca(h: Zmes, w: number, d: number, th: number, o: { ex?: number; na?: V3; nu?: number; nv?: number; ep?: number; barva?: FBarva; def?: (p: Vector3, rho: number) => void; valovi?: number } = {}): void {
  h.hleb({
    rx: w / 2, rz: d / 2, H: th, ex: o.ex ?? 6, ep: o.ep ?? 5, nu: o.nu ?? 44, nv: o.nv ?? 14, m: mat(o.na), prah: 0.24,
    def: (p, rho, a, v) => { const s = 1 + (sum(Math.sin(a), 0, Math.cos(a), 2.3) - 0.5) * (o.valovi ?? 0.05) * rho; p.x *= s; p.z *= s; if (v > 0) p.y += (sum(p.x, 0, p.z, 28) - 0.5) * th * 0.25; o.def?.(p, rho); },
  }, o.barva ?? ((c, _x, _y, _z, _nx, ny) => { c.je(TESTO).senca(ny < 0.4 ? 0.12 : 0); }));
}

/** Ravna plast nadeva na plošči: pravokotna mreža, da se zrna ne razvlečejo; rob je nemiren. */
export function preproga(h: Zmes, w: number, d: number, y: number, th: number, na: V3, nu: number, nv: number, barva: FBarva): void {
  h.ploskev(nu + 2, nv + 2, (u, v, p) => {
    const i = Math.round(u * (nu + 2)), j = Math.round(v * (nv + 2)), rob = i === 0 || j === 0 || i === nu + 2 || j === nv + 2, a = kl((i - 1) / nu) * 2 - 1, b = 1 - kl((j - 1) / nv) * 2;
    const x = a * (1 - 0.07 * Math.pow(Math.abs(b), 5)), z = b * (1 - 0.07 * Math.pow(Math.abs(a), 5)), k = 1 + (sum(a * 1.3 + na[0] * 9, 0, b * 1.3, 2.2) - 0.5) * 0.06;
    p.set(na[0] + x * w * 0.5 * k, y + (rob ? 0 : th * (0.7 + 0.6 * sum(x * w, 3, z * d, 130))), na[2] + z * d * 0.5 * k);
  }, barva);
}

/** Kepa -> razvaljana plošča. */
export function razvaljano(h: Zmes, t: number, r0: number, H0: number, w: number, d: number, th: number, o: { ex?: number; barva?: FBarva } = {}): void {
  const e = Math.pow(t, 0.8), nihaj = Math.sin(t * Math.PI * 6) * 0.03 * (1 - t);
  plosca(h, me(r0 * 2, w, e) * (1 + nihaj), me(r0 * 2, d, e) * (1 - nihaj), me(H0, th, Math.pow(e, 0.55)), { ex: me(2, o.ex ?? 5.5, e), ep: me(2.35, 5, e), barva: o.barva, valovi: 0.05 * e });
}

/* ---------- drobnarije ---------- */

export function borovnica(h: Zmes, na: V3, r: number, kot: V3 = [0, 0, 0], nu = 10, nv = 7, p = 1): void {
  const m = mat(na, kot);
  h.krogla(r, r * 0.92, r, nu, nv, (c, x, y, z, _nx, ny) => { c.je(0x35468f, 0.55).v(0x5f74c4, gl(-0.2, 0.9, ny) * 0.55 * sum(x, y, z, 180)).v(0x1d2557, gl(0.3, -0.8, ny) * 0.7); osmodi(c, p); }, { m });
  // kronica
  h.ploskev(10, 2, (u, v, q) => { const a = u * Math.PI * 2, k = Math.round(u * 10) % 2; const R = v < 0.4 ? 0.12 : v < 0.7 ? 0.3 : k ? 0.33 : 0.56; q.set(Math.sin(a) * R * r, r * (v < 0.4 ? 0.84 : v < 0.7 ? 0.9 : k ? 0.92 : 1.0), Math.cos(a) * R * r); },
    (c, _x, _y, _z, _a, _b, _c, _u, v) => { c.je(v < 0.6 ? 0x141a42 : 0x27336f, 0.3); osmodi(c, p); }, { zu: true, m, obrni: true });
}

/** Jagoda: konica spodaj pri y = 0, zeleni listi zgoraj. */
export function jagoda(h: Zmes, na: V3, r: number, kot: V3 = [0, 0, 0], lod = 1, m0?: ReturnType<typeof mat>): void {
  const m = mat(na, kot); if (m0) m.premultiply(m0);
  const nu = lod ? 14 : 9, nv = lod ? 9 : 6, H = r * 2.05;
  const R = (v: number): number => (v <= 0 || v >= 1 ? 0 : r * Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI), 0.6) * me(0.72, 1.06, gl(0, 0.6, v)));
  h.ploskev(nu, nv, (u, v, p) => { const a = u * Math.PI * 2; p.set(Math.sin(a) * R(v), v * H, Math.cos(a) * R(v)); },
    (c, _x, _y, _z, _nx, ny, _nz, _u, v) => { c.je(0xde2b20, 0.62).v(0xf4604a, gl(0, 1, ny) * 0.35).v(0xa9130f, gl(0.35, 0, v) * 0.5).v(0xf0705a, gl(0.86, 1, v) * 0.6); }, { zu: true, m });
  const vr = lod ? [[0.2, 4], [0.38, 6], [0.56, 7], [0.74, 7]] : [[0.3, 4], [0.6, 5]];
  vr.forEach(([v, n], k) => { for (let i = 0; i < n!; i++) { // peške
    const a = ((i + (k % 2) * 0.5) / n!) * Math.PI * 2, s = r * 0.085;
    h.ploskev(2, 2, (x, y, p) => { const dx = (x - 0.5) * 2, dy = (y - 0.5) * 2, ro = 1 - Math.abs(dy) * 0.999, A = a + (dx * ro * s) / R(v!), V = v! + (dy * s * 1.6) / H, q = R(V) * 1.012 + s * 0.35 * (dx === 0 && dy === 0 ? 1 : 0); p.set(Math.sin(A) * q, V * H, Math.cos(A) * q); }, 0xffcf56, { m, lesk: 0.5 });
  } });
  const L = lod ? 6 : 5;
  h.ploskev(L * 2, 2, (u, v, p) => { const a = u * Math.PI * 2, k = Math.round(u * L * 2) % 2, q = v === 0 ? 0 : v < 0.7 ? 0.42 : k ? 0.36 : 1.08; p.set(Math.sin(a) * q * r, r * (v === 0 ? 2.1 : v < 0.7 ? 2.2 : k ? 2.1 : 2.12), Math.cos(a) * q * r); },
    (c, _x, _y, _z, _a, _b, _c, _u, v) => { c.je(0x5da532, 0.3).v(0x3a7d24, v === 0 ? 0.7 : 0); }, { zu: true, m, dvojna: true, obrni: true });
  h.vrt([[0.12 * r, 2.05 * r], [0.09 * r, 2.55 * r], [0, 2.55 * r]], 5, 0x6aa93a, { m });
}

export function list(h: Zmes, na: V3, kot: V3, L: number, W: number, o: { barva?: number; temna?: number; nu?: number; upogib?: number; p?: number } = {}): void {
  const U = o.upogib ?? 0.25;
  h.ploskev(6, o.nu ?? 7, (u, v, p) => {
    const q = u * 2 - 1, w = W * Math.pow(Math.sin(Math.pow(v, 0.84) * Math.PI), 0.85) * (v === 0 || v === 1 ? 0 : 1);
    p.set(q * w, Math.sin(v * Math.PI) * L * U + (Math.abs(q) * 0.24 - 0.07 * Math.sin(v * 18)) * w, -v * L);
  }, (c, _x, _y, _z, _nx, _ny, _nz, u) => { const q = Math.abs(u * 2 - 1); c.je(o.barva ?? 0x4f9e33, 0.45).v(o.temna ?? 0x2f7a22, q * 0.5).v(0x9fd266, q < 0.1 ? 0.55 : 0); osmodi(c, o.p ?? 1, 0.85); }, { dvojna: true, m: mat(na, kot) });
}

/** Rezina paradižnika: lupina, meso in prekati s semeni. */
export function paradiznik(h: Zmes, na: V3, r: number, th: number, kot: V3 = [0, 0, 0], nu = 24, p = 1): void {
  const rr = [0, 0.2, 0.36, 0.72, 0.86, 1], vs = [...rr.map((x) => x * 0.7), 0.85, 1];
  h.ploskev(nu, vs.length - 1, (u, v, q) => {
    const a = u * Math.PI * 2, j = vs.indexOf(v), R = j <= 5 ? rr[j]! : j === 6 ? 1.04 : 0.97, y = j <= 5 ? th : j === 6 ? th * 0.5 : 0;
    q.set(Math.sin(a) * R * r, y - (j === 3 || j === 2 ? th * 0.12 : 0), Math.cos(a) * R * r);
  }, (c, _x, _y, _z, _nx, _ny, _nz, u, v) => {
    const j = vs.indexOf(v), pre = Math.abs(((u * 6) % 1) - 0.5) < 0.34;
    c.je(j >= 5 ? 0xd42a1c : 0xe8452c, 0.6); if (j === 2 || j === 3) c.je(pre ? (Math.round(u * nu) % 2 ? 0xf9b85a : 0xf08a3c) : 0xe9583a, 0.65); if (j < 2) c.je(0xef6a48, 0.6);
    osmodi(c, p, 0.7);
  }, { zu: true, vs, m: mat(na, kot), obrni: true });
}

/** Marmeladna lisa z nemirnim, sijočim vrhom. */
export function kapljica(h: Zmes, na: V3, rx: number, H: number, rz: number, barva: number, o: { kot?: V3; nu?: number; nv?: number; lesk?: number; f?: number; nemir?: number; p?: number } = {}): void {
  const l = lin(barva);
  h.hleb({ rx, rz, H, ep: 2.4, nu: o.nu ?? 14, nv: o.nv ?? 6, lesk: o.lesk ?? 0.85, m: mat(na, o.kot), def: (p) => { const s = 1 + (sum(p.x + na[0], p.y, p.z + na[2], o.f ?? 90) - 0.5) * (o.nemir ?? 0.5); p.x *= s; p.z *= s; p.y *= s; } },
    (c, _x, y) => { c.r = l[0]; c.g = l[1]; c.b = l[2]; c.senca((1 - gl(0, H, y)) * 0.25); osmodi(c, o.p ?? 1); });
}

export function kocka(h: Zmes, na: V3, a: number, kot: V3, barva: BarvaKocke, o: { e?: number; nu?: number; nv?: number; y?: number; lesk?: number } = {}): void {
  h.krogla(a, a * (o.y ?? 0.85), a, o.nu ?? 8, o.nv ?? 6, barva, { e: o.e ?? 4.5, m: mat(na, kot), lesk: o.lesk ?? 0.3 });
}
type BarvaKocke = number | FBarva;
export { P };
