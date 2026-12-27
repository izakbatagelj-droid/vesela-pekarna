import type { Matrix4 } from 'three';
import { naj, osmodi, paradiznik, peka, sum, ZLATA, type Graditelj } from './skupno';
import { gl, kl, mat, me, type V3, type Zmes } from './zmes';
import { rez } from './pecivo';

const RX = 0.0505, RZ = 0.0345, HS = 0.0165, HZ = 0.029;
/** Polovica žemlje: spodnja je skodelasta, zgornja obokana s svetlo zarezo. Rezana ploskev je svetla. */
function polovica(h: Zmes, zgor: boolean, p: number, m?: Matrix4, nu = 28): void {
  const H = zgor ? HZ : HS, pr: [number, number][] = zgor ? [[0, 0], [0.6, 0], [0.93, 0], [0.985, 0.05], [1, 0.2], [0.965, 0.48], [0.86, 0.74], [0.68, 0.9], [0.4, 0.985], [0, 1]] : [[0, 0], [0.62, 0], [0.86, 0.08], [0.97, 0.42], [1, 0.8], [0.985, 0.96], [0.93, 1], [0.6, 1], [0, 1]];
  const n = pr.length - 1;
  h.ploskev(nu, n, (u, v, q) => { const a = u * Math.PI * 2, b = pr[Math.round(v * n)]!, e = (x: number): number => Math.sign(x) * Math.pow(Math.abs(x), 0.88); q.set(e(Math.sin(a)) * RX * b[0], b[1] * H, e(Math.cos(a)) * RZ * b[0]); if (zgor && b[1] > 0.6) { const d = (q.z - 0.004) / 0.0075; q.y -= Math.exp(-d * d) * 0.0022 * gl(0.85, 0.5, Math.abs(q.x) / RX) - Math.exp(-((d - 1.6) ** 2)) * 0.001; } }, (c, x, y, z, _a, ny, _c, _u, v) => {
    const j = Math.round(v * n), rezana = zgor ? j < 2 || (j === 2) : j >= n - 2, nn = sum(x, y, z, 70);
    if (rezana) { c.je(0xfdecc0).v(0xf1d094, sum(x, y, z, 160) * 0.5); osmodi(c, p, 0.8); }
    else { peka(c, p, 0.4 + (nn - 0.5) * 0.3 + (zgor ? gl(0.2, 0.9, ny) * 0.1 : gl(0.4, 0, y / H) * 0.3), ZLATA); if (zgor) { const d = (z - 0.004) / 0.008; c.v(0xffeab4, 1.3 * Math.exp(-d * d * 1.4) * gl(0.9, 0.6, Math.abs(x) / RX) * gl(0.4, 0.8, ny) * 0.9); } c.lesk = 0.15; c.prah = zgor ? 0.08 * gl(0.5, 1, ny) : 0; }
  }, { zu: true, m });
}
export function solata(h: Zmes, na: V3, rx: number, rz: number, o: { nu?: number; m?: Matrix4; val?: number; ena?: boolean } = {}): void {
  const nu = o.nu ?? 40, m = mat(na); if (o.m) m.premultiply(o.m);
  h.ploskev(nu, 3, (u, v, p) => { const a = u * Math.PI * 2, q = [0, 0.72, 0.96, 1.13][Math.round(v * 3)]!, w = Math.sin(a * 11 + Math.sin(a * 3) * 1.2) * (v > 0.9 ? 1 : v > 0.6 ? 0.55 : 0) * (o.val ?? 1), k = 1 + 0.05 * Math.sin(a * 7 + 1); p.set(Math.sin(a) * rx * q * k, w * 0.0042 + (v > 0.9 ? -0.0015 : 0.0006), Math.cos(a) * rz * q * k); }, (c, _x, _y, _z, _a, _b, _c, u, v) => { c.je(0x55932a, 0.35).v(0x8dbb49, v < 0.8 ? 0.6 : 0).v(0x3b7d1f, v > 0.9 ? 0.4 + 0.4 * Math.sin(u * 69) : 0); }, { zu: true, obrni: true, dvojna: !o.ena, m });
}
export function sirRezina(h: Zmes, m: Matrix4, a: number, th = 0.0026, upad = 0): void {
  h.ploskev(6, 6, (u, v, p) => { const x = (u - 0.5) * 2 * a, z = -(v - 0.5) * 2 * a, r = Math.hypot(x, z) / a; p.set(x, th - upad * naj(0, r - 0.75), z); }, (c, x, _y, z) => { c.je(0xffcf52, 0.4).v(0xffe08a, sum(x, 0, z, 60) * 0.4); }, { m });
  h.ploskev(24, 1, (u, v, p) => { const q = (u * 4) % 4, s = Math.floor(q) % 4, f = (q - Math.floor(q)) * 2 - 1, [x, z] = s === 0 ? [f, 1] : s === 1 ? [1, -f] : s === 2 ? [-f, -1] : [-1, f]; const r = Math.hypot(x!, z!); p.set(x! * a, v * th - upad * naj(0, r - 0.75), z! * a); }, (c) => c.je(0xf3b93c, 0.35), { m });
  h.ploskev(4, 4, (u, v, p) => { const x = (u - 0.5) * 2 * a, z = (v - 0.5) * 2 * a; p.set(x, -upad * naj(0, Math.hypot(x, z) / a - 0.75), z); }, 0xe8ad35, { m });
}

export const sendvic: Graditelj = ({ h }, s) => {
  const p = naj(1, s.p), od = s.k === 0 ? s.t : 1, so = rez(s.k === 1 ? s.t : s.k > 1 ? 1 : 0, 0), si = s.k < 2 ? 0 : s.k === 2 ? s.t : 1, pa = s.k < 3 ? 0 : s.k === 3 ? s.t : 1, po = s.k < 4 ? 0 : s.k === 4 ? s.t : 1, pap = s.k < 5 ? 0 : s.k === 5 ? s.t : 1;
  const zaprt = s.k >= 5; polovica(h, false, p, undefined, zaprt ? 18 : 28);
  const y0 = HS, spust = (g: number): number => (1 - g) * 0.05;
  if (so > 0) solata(h, [0, y0 + 0.0035 + spust(so), 0], RX * me(0.6, 1.02, so) * (1 - 0.07 * pap), RZ * me(0.6, 1.05, so) * (1 - 0.07 * pap), { nu: zaprt ? 36 : 44, ena: zaprt });
  if (si > 0) sirRezina(h, mat([0.001, y0 + 0.0062 + spust(si), 0.002], [0, 0.785, 0], [1.12, 1, 0.98]), 0.0305 - 0.0025 * pap, 0.0026, 0.007);
  if (zaprt) for (const x of [-0.0195, 0.021]) h.vrt([[0.0195, 0], [0.0213, 0.002], [0.0195, 0.0045]], 12, (c) => c.je(0xdb3320, 0.6), { m: mat([x, y0 + 0.0095, 0.008], [0.05, 0, 0]) });
  else if (pa > 0) { paradiznik(h, [-0.0195, y0 + 0.0098 + spust(kl(pa * 2)), 0.0085], 0.0205, 0.0042, [0.06, 0.4, 0.03], 20); if (pa > 0.5) paradiznik(h, [0.021, y0 + 0.0095 + spust(kl(pa * 2 - 1)), 0.0075], 0.0205, 0.0042, [0.05, 0, -0.05], 20); }
  // pokrov leži za spodnjo polovico, dokler ne pokrije nadeva
  const yp = y0 + 0.0128, e = s.k === 0 ? 1 - gl(0.4, 1, od) : s.k < 4 ? 0 : gl(0, 1, po), lok = Math.sin(e * Math.PI) * 0.035;
  const yZaprt = s.k === 0 ? y0 : yp; polovica(h, true, p, mat([0, me(0.0015, yZaprt, e) + lok, me(-0.078, 0, e)], [me(0, 0, e) - Math.sin(e * Math.PI) * 0.35 + (s.k >= 4 && e === 1 ? 0.03 : 0), 0, 0]), zaprt ? 24 : 32);
  if (s.k === 0 && od > 0 && od < 0.6) h.ploskev(40, 1, (u, v, q) => { const a = u * Math.PI * 2 * kl(od / 0.4), f = (x: number): number => Math.sign(x) * Math.pow(Math.abs(x), 0.88); q.set(f(Math.sin(a + 2)) * RX * 1.004, y0 - 0.0006 + v * 0.0016, f(Math.cos(a + 2)) * RZ * 1.004); }, 0x8a4c1c);
  if (pap > 0) { // papir objame spodnji del in ga z zadnje strani dvigne
    const nu = 36, Hp = (a: number): number => me(0.024, 0.044, gl(0.3, -0.9, Math.cos(a))) ;
    const us = [0]; for (let i = 0; i < 12; i++) us.push((i + 0.5) / 12, (i + 1) / 12 - (i < 11 ? 1e-4 : 0), ...(i < 11 ? [(i + 1) / 12 + 1e-4] : []));
    h.ploskev(nu, 3, (u, v, q) => { const a = u * Math.PI * 2, j = Math.round(v * 3), R = [0.8, 1.05, 1.13, 1.16][j]!, y = [0, 0.25, 0.8, 1][j]!, f = (x: number): number => Math.sign(x) * Math.pow(Math.abs(x), 0.85), g = 1; q.set(f(Math.sin(a)) * RX * R * g, -0.0006 + y * Hp(a) * pap, f(Math.cos(a)) * RZ * R * g); }, (c, _x, _y, _z, _a, _b, _c, u, v) => { c.je(Math.floor(Math.min(u, 0.999) * 12) % 2 ? 0xfff6e4 : 0xf38a7a, -0.1).senca(v < 0.2 ? 0.1 : 0); }, { zu: true, dvojna: true, us });
  }
};
