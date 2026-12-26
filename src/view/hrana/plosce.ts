import type { Vector3 } from 'three';
import { deljenje, list, naj, osmodi, paradiznik, peka, razvaljano, sum, ZLATA, type Graditelj } from './skupno';
import { gl, kl, mat, me, nakljucje, type Barvilo, type FBarva, type V3 } from './zmes';

/* ---------- pica ---------- */

const pica: Graditelj = ({ h }, s) => {
  if (s.k === 0) { deljenje(h, 0.19, 0.13, 0.08, [s.t]); return; }
  const t = s.k === 1 ? s.t : 1, r = gl(0, 1, s.p), om = s.k < 2 ? 0 : s.k === 2 ? s.t : 1, si = s.k < 3 ? 0 : s.k === 3 ? s.t : 1, pa = s.k < 4 ? 0 : s.k === 4 ? s.t : 1, ba = s.k < 5 ? 0 : s.k === 5 ? s.t : 1;
  const A: V3[] = [[0, 0, 0], [0.8, 0, 0], [0.96, 0.18, 0], [1, 0.45, 0], [0.95, 0.75, 0], [0.84, 0.92, 0], [0.68, 0.985, 0], [0.5, 1, 0], [0.25, 1, 0], [0, 1, 0]];
  const B: V3[] = [[0, 0, 0], [0.88, 0, 0], [0.975, 0.16, 0], [1, 0.52, 0], [0.965, 0.88, 0], [0.905, 1, 0], [0.845, 0.86, 0], [0.8, 0.56, 0], [0.4, 0.5, 0], [0, 0.5, 0]];
  const e = gl(0, 1, t), R = me(0.052, 0.0745, e) * (1 + 0.01 * r), H = me(0.046, 0.0165, Math.pow(e, 0.6)) * (1 + 0.3 * r);
  const rob = (a: number, R1: number): number => 1 + (sum(Math.sin(a), R1, Math.cos(a), 2.6) - 0.5) * 0.07;
  h.vrt(A.map((a, i) => [me(a[0], B[i]![0], e) * R, me(a[1], B[i]![1], e) * H] as const), 44, (c, x, y, z) => {
    const q = Math.hypot(x, z) / R, n = sum(x, y, z, 75); peka(c, s.p, 0.36 + (n - 0.5) * 0.95 + gl(0.8, 0.95, q) * gl(0.4, 1, y / H) * 0.3, [0xfad38a, 0xeaa850, 0xb8692a]); c.senca(gl(0.35, 0, y / H) * 0.18); if (s.p === 0) c.prah = 0.2 * (1 - om); c.lesk = 0.1 * r;
  }, { rob });
  const y0 = H * 0.5;
  if (om > 0) h.ploskev(40, 5, (u, v, p) => { // omaka se razmaže od sredine navzven
    const a = u * Math.PI * 2, q = (1 - v), m = 0.0615 * me(0.15, 1, Math.pow(om, 0.6)) * (1 + (sum(Math.sin(a), 4, Math.cos(a), 3.4) - 0.5) * 0.16); p.set(Math.sin(a) * m * q, y0 + (v === 0 ? -0.0004 : 0.0024 + (sum(Math.sin(a) * q, 7, Math.cos(a) * q, 9) - 0.5) * 0.0022), Math.cos(a) * m * q);
  }, (c, x, y, z) => { c.je(0xcf3a20, 0.55).v(0xe96a35, gl(0.45, 0.8, sum(x, y, z, 150)) * 0.8).v(0xa82413, gl(0.4, 0.15, sum(x, y, z, 110)) * 0.7); osmodi(c, s.p); }, { zu: true });
  if (si > 0) h.ploskev(44, 7, (u, v, p) => { // sir z oblačastim robom
    const a = u * Math.PI * 2, q = 1 - Math.pow(v, 1.15), m = 0.049 * me(0.25, 1, Math.pow(si, 0.6)) * (1 + 0.075 * Math.abs(Math.sin(a * 4.5 + 0.4)) + (sum(Math.sin(a), 8, Math.cos(a), 2.4) - 0.5) * 0.2);
    p.set(Math.sin(a) * m * q, y0 + (v === 0 ? 0.001 : 0.0045 + 0.0012 * gl(1, 0.8, q) + (sum(Math.sin(a) * q, 2, Math.cos(a) * q, 7) - 0.5) * 0.0028), Math.cos(a) * m * q);
  }, (c, x, y, z, _a, ny) => { const n = sum(x, y, z, 95); c.je(0xfff0c4, 0.4).v(0xf6d27c, gl(0.42, 0.7, n) * 0.85 * r).v(0xd98d3a, gl(0.62, 0.85, n) * 0.85 * r).senca(gl(0.8, 0.2, ny) * 0.12); osmodi(c, s.p); }, { zu: true });
  const pt: V3[] = [[0.026, 0, -0.022], [-0.022, 0, 0.026]];
  pt.forEach((q, i) => { const g = kl(pa * 2 - i); if (g > 0) paradiznik(h, [q[0], y0 + 0.0052 + (1 - g) * 0.04, q[2]], 0.0165, 0.0034, [0.05, i, 0.04], 24, s.p); });
  ([[-0.002, 0.006, -0.003, 0.95, 0.031, 0.011], [0.004, 0.0062, 0.001, -1.25, 0.03, 0.0115], [0.0015, 0.006, 0.004, -2.9, 0.021, 0.0082]] as const).forEach((q, i) => { const g = kl(ba * 3 - i); if (g > 0) list(h, [q[0], y0 + q[1] + (1 - g) * 0.04, q[2]], [0.1, q[3], 0], q[4], q[5], { p: s.p, upogib: 0.2 }); });
};

/* ---------- pita ---------- */

const PLO: V3[] = [[0, 0, 0], [0.058, 0, 0], [0.07, 0.0002, 0], [0.079, 0.001, 0], [0.0835, 0.0025, 0], [0.083, 0.0045, 0], [0.08, 0.0055, 0], [0.07, 0.006, 0], [0.06, 0.006, 0], [0.045, 0.006, 0], [0, 0.006, 0]];
const LUP: V3[] = [[0, 0, 0], [0.0515, 0, 0], [0.0545, 0.0025, 0], [0.0655, 0.0265, 0], [0.0715, 0.0285, 0], [0.0745, 0.0325, 0], [0.0715, 0.0375, 0], [0.066, 0.0375, 0], [0.0605, 0.0325, 0], [0.052, 0.0085, 0], [0, 0.007, 0]];
const RSAD = 0.0605, YSAD = 0.0305;
const CES: V3[] = [[0, 0, 0]]; for (let i = 0; i < 6; i++) CES.push([Math.sin(i * 1.047 + 0.3) * 0.021, 0, Math.cos(i * 1.047 + 0.3) * 0.021]); for (let i = 0; i < 12; i++) CES.push([Math.sin(i * 0.5236) * 0.042, 0, Math.cos(i * 0.5236) * 0.042]);
const pita: Graditelj = ({ h }, s) => {
  if (s.k === 0) { deljenje(h, 0.18, 0.12, 0.07, [s.t]); return; }
  const r = gl(0, 1, s.p), pol = s.k < 2 ? 0 : s.k === 2 ? s.t : 1, mr = s.k < 3 ? 0 : s.k === 3 ? s.n : 9;
  if (s.k === 1 && s.t < 0.6) { razvaljano(h, s.t / 0.6, 0.047, 0.06, 0.166, 0.166, 0.006, { ex: 2 }); return; }
  const f = s.k === 1 ? gl(0.6, 1, s.t) : 1, V = 16;
  h.vrt(PLO.map((a, i) => [me(a[0], LUP[i]![0], f), me(a[1], LUP[i]![1], f)] as const), V * 4, (c, x, y, z, _nx, ny, _nz, u, v) => {
    const g = Math.cos(u * V * Math.PI * 2), n = sum(x, y, z, 80), rb = gl(0.028, 0.036, y); peka(c, s.p, 0.34 + (n - 0.5) * 0.4 + rb * (0.12 + 0.12 * g) + (v > 0.15 && v < 0.35 ? 0.24 - g * 0.12 : 0), ZLATA); c.senca(((v > 0.15 && v < 0.45 ? 0.1 - g * 0.12 : 0) + gl(0.012, 0, y) * 0.15 + (v > 0.78 ? 0.12 : 0)) * f + (ny < -0.5 ? 0.1 : 0)); c.prah = s.p === 0 ? 0.18 : 0; c.lesk = 0.12 * r;
  }, { rob: (a, R, y) => 1 + f * (y > 0.027 && R > 0.063 ? 0.038 * Math.cos(a * V) : y > 0.001 && R > 0.053 ? 0.016 * Math.cos(a * V) : 0) + (sum(Math.sin(a), 0, Math.cos(a), 2) - 0.5) * 0.04 * (1 - f) });
  if (pol > 0) {
    const y = me(0.008, YSAD - 0.0035, gl(0, 0.8, pol)), Rm = me(0.049, RSAD, pol) * gl(0, 0.25, pol);
    h.ploskev(26, 3, (u, v, p) => { const a = u * Math.PI * 2; p.set(Math.sin(a) * Rm * (1 - v), y + (sum(Math.sin(a) * (1 - v), 1, Math.cos(a) * (1 - v), 6) - 0.5) * 0.002, Math.cos(a) * Rm * (1 - v)); }, (c, x, yy, z) => { c.je(0x9c1226, 0.85).v(0x5e0716, sum(x, yy, z, 90) * 0.7); osmodi(c, s.p); }, { zu: true });
    const rn = nakljucje(6);
    CES.forEach((q, i) => { const g = kl(pol * CES.length - i), a = 0.0098 + rn() * 0.0014; if (g > 0) h.krogla(a, a * 0.8, a, 8, 5, (c, _x, _y, _z, _a, ny) => { c.je(0xb5142e, 0.85).v(0xe0485a, gl(0.55, 1, ny) * 0.5).v(0x6c0a1c, gl(0.4, -0.3, ny) * 0.8); osmodi(c, s.p); }, { m: mat([q[0], y + 0.0005 + (1 - g) * 0.04, q[2]], [rn(), rn() * 6, 0]) }); });
  }
  // prekrižani trakovi: najprej ena smer, nato druga
  for (let i = 0; i < 6; i++) {
    const g = kl(mr * 3 - i), dr = i >= 3, od = ((i % 3) - 1) * 0.0295, L = Math.sqrt(0.0665 ** 2 - od * od); if (g <= 0) continue;
    const fi = dr ? -0.62 : 0.85, cs = Math.cos(fi), sn = Math.sin(fi);
    h.cev((v, p) => { const x = me(-L, me(-L, L, g), v), q = x / L, tk = Math.cos((x / 0.0295) * Math.PI) * ((i % 3) === 1 ? -1 : 1) * (dr ? -1 : 1); p.set(x * cs + od * sn, YSAD + 0.0072 * (1 - q * q * 0.55) + tk * 0.0013 + 0.001 * r, -x * sn + od * cs); }, 12, 0.0031 * (1 + 0.12 * r), 8, (c, x, y, z, _a, ny) => { peka(c, s.p, 0.3 + gl(0.3, 1, ny) * 0.12 + (sum(x, y, z, 95) - 0.5) * 0.6, ZLATA); c.senca(gl(0.3, -0.5, ny) * 0.3); c.lesk = 0.12 * r; }, { sirina: 1.95 });
  }
};

/* ---------- palačinka ---------- */

const RP = 0.078;
/** Prepogne list čez premico skozi izhodišče: d je oddaljenost v smer prepogiba, y višina nad listom. */
function pregib(d: number, y: number, f: number, ro: number): [number, number] {
  if (d <= 0 || f <= 0) return [d, y];
  const fi = Math.min(d / ro, Math.PI * f), ost = d - ro * fi;
  return [ro * Math.sin(fi) + ost * Math.cos(fi) - y * Math.sin(fi), ro * (1 - Math.cos(fi)) + ost * Math.sin(fi) + y * Math.cos(fi)];
}
function lise(c: Barvilo, x: number, z: number, p: number, sem: number): void { // rjave lise na pečeni strani
  const m = sum(x, sem + 3, z, 26), q = Math.hypot(x, z) / RP;
  c.je(0xfbe3a4).v(0xf3c873, gl(0.3, 0.8, m) * 0.7).v(0xe0a24c, gl(0.86, 1, q) * 0.7 * kl(p)); osmodi(c, p, 0.9);
}
const palacinka: Graditelj = ({ h }, s) => {
  const t = s.k === 0 ? s.t : 1; if (t <= 0) return;
  const spod = s.k === 0 ? 0 : s.k <= 2 ? s.p : 1, zgor = s.k < 2 ? 0 : s.k === 2 ? 0 : naj(1, s.p), dr = s.k < 3 ? 0 : s.p;
  const obrat = s.k === 2 ? s.t : 0, m1 = s.k < 4 ? 0 : s.k === 4 ? s.t : 1, f1 = s.k < 5 ? 0 : s.k === 5 ? gl(0, 0.5, s.t) : 1, f2 = s.k < 5 ? 0 : s.k === 5 ? gl(0.5, 1, s.t) : 1;
  const zv = Math.PI / 4 * f2, cs = Math.cos(zv), sn = Math.sin(zv), D = -0.043 * f2;
  const zloz = (p: Vector3): void => {
    if (f1 > 0) { const [a, b] = pregib(p.x, p.y, f1, 0.0063); p.x = a; p.y = b; }
    if (f2 > 0) { const [a, b] = pregib(-p.z, p.y, f2, 0.0128); p.z = -a; p.y = b; }
    if (f2 > 0) { const x = p.x, z = p.z; p.x = x * cs + z * sn; p.z = -x * sn + z * cs + D; p.y *= me(1, 0.6, f2); }
  };
  const us = [0]; for (let q = 0; q < 4; q++) for (const d of [0.018, 0.045, 0.08, 0.125, 0.17, 0.205, 0.232, 0.25]) us.push(q * 0.25 + d);
  const vs = [0, 0.16, 0.3, 0.42, 0.485, 0.515, 0.58, 0.7, 0.84, 1], TH = 0.0032, Rr = RP * Math.sqrt(me(0.04, 1, t));
  const m = obrat > 0 ? mat([0, Math.sin(obrat * Math.PI) * 0.1 + (obrat > 0.5 ? TH * gl(0.5, 1, obrat) : 0), 0], [-Math.PI * obrat, 0, 0]) : undefined;
  h.ploskev(0, 0, (u, v, p) => {
    const a = u * Math.PI * 2, zg = v > 0.5, q = zg ? (1 - v) / 0.485 : v / 0.485, R = Rr * (1 + (sum(Math.sin(a), 0, Math.cos(a), 2.6) - 0.5) * 0.12) * Math.min(1, q), val = (sum(Math.sin(a) * q, 5, Math.cos(a) * q, 3.5) - 0.5) * 0.0016 * q;
    p.set(Math.sin(a) * R, naj(0, (zg ? TH : 0) + (s.k > 0 ? naj(0, val) * 1.6 : 0)), Math.cos(a) * R); zloz(p);
  }, (c, _x, _y, _z, _a, _b, _c, u, v) => {
    const a = u * Math.PI * 2, zg = v > 0.5, q = Math.min(1, zg ? (1 - v) / 0.485 : v / 0.485), X = Math.sin(a) * q * RP, Z = Math.cos(a) * q * RP, pp = zg ? zgor : naj(spod, 0);
    if (s.k <= 1 && zg) { const e = kl(s.p); c.je(0xfbe8b4, 0.6 * (1 - e)).v(0xf6d894, e * 0.7).v(0xeab765, gl(0.78, 1, q) * e * 0.9); c.senca(gl(0.7, 0.8, sum(X, 3, Z, 170)) * 0.14 * e); osmodi(c, s.p, 0.8); return; }
    if (s.k === 2 && zg) { lise(c, X, Z, 0.25, 2); return; }
    if (zg) lise(c, X, Z, naj(pp, 1), 2); else if (s.k === 3 || s.k < 2) lise(c, X, Z, s.p, 9); else lise(c, X, Z, naj(1, dr), 9);
    if (f2 > 0) c.senca((zg ? 0.16 : 0) * f2);
  }, { zu: true, us, vs, m, obrni: false });
  for (const stran of s.k < 2 ? [] : s.k === 2 || s.k === 6 ? [-1] : s.k === 3 ? [1] : [1, -1]) { // rjave lise pečene strani, mehko prelite v osnovo
    const rn = nakljucje(stran > 0 ? 31 : 77), pp = stran > 0 ? naj(1, zgor) : naj(spod, s.k === 2 ? 0 : 1);
    for (let i = 0; i < 58; i++) {
      const a0 = i * 2.39996, d = Math.sqrt((i + 0.5) / 58) * RP * 0.9, X = Math.sin(a0) * d, Z = Math.cos(a0) * d, rr = 0.0042 + rn() * 0.004, e = 0.75 + rn() * 0.5;
      if (s.k === 6 && X * Z < 0) continue; // po prepogibu nevidne četrtine
      if (pp <= 0.05) break; if (stran > 0 && m1 > 0 && d < 0.045 && s.k > 4) continue;
      h.ploskev(6, 1, (u, v, p) => { const a = u * Math.PI * 2 * stran, q = v * rr; p.set(X + Math.sin(a) * q * e, stran > 0 ? TH + 0.0009 : -0.0003, Z + Math.cos(a) * q / e); zloz(p); }, (c, _x, _y, _z, _a, _b, _c, _u, v) => { if (v > 0.5) c.je(0xf7d790); else c.je(0xf7d790).v(0xa85c1c, kl(pp)); osmodi(c, pp, 0.9); }, { zu: true, m, obrni: true });
    }
  }
  if (m1 > 0) {
    const Rm = 0.052 * Math.pow(m1, 0.6);
    h.ploskev(0, 0, (u, v, p) => { const a = u * Math.PI * 2, R = Rm * (1 - v) * (1 + (sum(Math.sin(a), 6, Math.cos(a), 3) - 0.5) * 0.3); p.set(Math.sin(a) * R, TH + (v === 0 ? 0.0003 : 0.0022 + (sum(Math.sin(a) * (1 - v), 2, Math.cos(a) * (1 - v), 8) - 0.5) * 0.002), Math.cos(a) * R); zloz(p); }, (c, x, y, z) => { c.je(0xc01730, 0.85).v(0x7d0a1c, sum(x, y, z, 120) * 0.6); osmodi(c, s.p); }, { zu: true, us, vs: [0, 0.1, 0.3, 0.5, 0.65, 0.8, 1] });
    const iz = gl(0.75, 1, f2); // marmelada pokuka iz odprtega roba
    if (iz > 0) h.cev((v, p) => { const a = me(-0.62, 0.66, v); p.set(Math.sin(a) * RP * 0.93, 0.0082 + Math.sin(v * 22) * 0.0006, Math.cos(a) * RP * 0.93 + D); }, 22, (v, th) => 0.0042 * iz * (1 + 0.14 * Math.sin(v * 21) + (sum(v * 14, th, 0, 1) - 0.5) * 0.3), 8, (c, _x, _y, _z, _a, ny) => { c.je(0xc4152f, 0.9).v(0xee5a66, gl(0.6, 1, ny) * 0.3).v(0x7d0a1c, gl(0.1, -0.8, ny) * 0.6); osmodi(c, s.p); }, { kapa: 0.08, sirina: 1.9 });
  }
};

/* ---------- vafelj ---------- */

const vafelj: Graditelj = ({ h }, s) => {
  const S0 = 0.0465;
  if (s.k === 0) { if (s.t > 0) h.hleb({ rx: S0 * 0.94 * Math.sqrt(s.t), rz: S0 * 0.94 * Math.sqrt(s.t), H: 0.007, ex: me(2, 5, s.t), ep: 3, nu: 32, nv: 10, lesk: 0.5, def: (p) => { p.y += (sum(p.x, 0, p.z, 60) - 0.5) * 0.002; } }, (c, _x, _y, _z, _a, ny) => c.je(0xfae4ab, 0.5).senca(ny < 0.5 ? 0.1 : 0)); return; }
  const r = gl(0, 0.6, s.p), H = me(0.009, 0.0225, r), gl0 = 0.0125 * r, q: [number, number, number][] = [[-1, 0, 0], [-1, 0.45, 0], [-0.985, 0.82, 0], [-0.93, 1, 0]]; // x, višina, ali je v jamici
  for (const c of [-0.6, 0, 0.6]) q.push([c - 0.235, 1, 0], [c - 0.2, 0.93, 2], [c - 0.165, 1, 1], [c + 0.165, 1, 1], [c + 0.2, 0.93, 2], [c + 0.235, 1, 0]);
  q.push([0.93, 1, 0], [0.985, 0.82, 0], [1, 0.45, 0], [1, 0, 0]);
  const n = q.length - 1, barva: FBarva = (c, x, y, z, _nx, ny, _nz, u, v) => {
    const a = q[Math.round(u * n)]!, b = q[Math.round(v * n)]!, j = a[2] === 1 && b[2] === 1, st = a[2] > 0 && b[2] > 0 && !j;
    peka(c, s.p, (j ? 0.62 : st ? 0.52 : 0.26) + (sum(x, y, z, 110) - 0.5) * 0.4 + gl(0.6, 0, y / H) * (j || st ? 0 : 0.12), [0xfbd27c, 0xe9a243, 0xb9681f], 0xfae4ab); c.senca((j ? 0.14 : st ? 0.08 : 0) * r + gl(0.4, 0, y / H) * (j || st ? 0 : 0.14) + (ny < 0 ? 0.1 : 0)); c.lesk = me(0.5, 0.14, r);
  };
  h.ploskev(n, n, (u, v, p) => {
    const a = q[Math.round(u * n)]!, b = q[Math.round(v * n)]!, j = a[2] === 1 && b[2] === 1, st = a[2] > 0 && b[2] > 0 && !j, X = a[0], Z = b[0], k = 0.055;
    p.set(X * (1 - k * Z ** 6) * S0, H * Math.min(a[1], b[1]) - (j ? gl0 : st ? gl0 * 0.12 : 0) + (sum(X, 0, Z, 2.2) - 0.5) * 0.0014, -Z * (1 - k * X ** 6) * S0); if (a[1] === 0 || b[1] === 0) p.y = 0;
  }, barva);
  h.ploskev(4, 4, (u, v, p) => { const X = u * 2 - 1, Z = v * 2 - 1; p.set(X * (1 - 0.055 * Z ** 6) * S0, 0, Z * (1 - 0.055 * X ** 6) * S0); }, (c) => { peka(c, s.p, 0.5).senca(0.2); });
};

export const PLOSCE_KOSI = { pica, pita, palacinka, vafelj };
