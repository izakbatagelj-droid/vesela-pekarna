import { Vector3 } from 'three';
import { kapljica, kocka, naj, sum, type Graditelj } from './skupno';
import { gl, kl, lin, mat, me, nakljucje, type FBarva, type Model, type V3, type Zmes } from './zmes';
import { vrtnica } from './torta';
import type { Matrix4 } from 'three';

type Profil = readonly (readonly [number, number])[];
const interp = (pr: Profil, y: number): number => { for (let i = 1; i < pr.length; i++) if (y <= pr[i]![1]) { const a = pr[i - 1]!, b = pr[i]!; return me(a[0], b[0], (y - a[1]) / (b[1] - a[1] || 1)); } return pr[pr.length - 1]![0]; };
/** Keramična posoda z notranjostjo; not je notranji profil od dna navzgor. */
export function keramika(h: Zmes, zun: Profil, not: Profil, barva: number, notB: number, nu = 28, m?: Matrix4): void {
  const n = zun.length; h.vrt([...zun, ...[...not].reverse()], nu, (c, _x, y, _z, _a, _b, _c, _u, v) => { const no = v * (n + not.length - 1) > n - 0.5; c.je(no ? notB : barva, 0.62).senca(no ? 0.25 * (1 - gl(0, zun[n - 1]![1], y)) : gl(0.012, 0, y) * 0.22); }, { m });
}
function rocaj(h: Zmes, T: readonly V3[], r: number, barva: number, m?: Matrix4): void {
  const n = T.length - 1; h.cev((v, p) => { const x = v * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = T[naj(0, i - 1)]!, b = T[i]!, c = T[i + 1]!, d = T[Math.min(n, i + 2)]!, w = (k: 0 | 1 | 2): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); p.set(w(0), w(1), w(2)); }, 12, r, 8, (c) => { c.je(barva, 0.62); }, { navzgor: [0, 0, 1], sirina: 0.85, m });
}

const DX = -0.0095; // telo zamaknemo, da z ročajem ostane v krogu mesta
const ZUN: Profil = [[0, 0], [0.024, 0], [0.0285, 0.0018], [0.0315, 0.008], [0.0345, 0.028], [0.0362, 0.05], [0.0368, 0.066], [0.0362, 0.0692]], NOT: Profil = [[0, 0.007], [0.022, 0.0075], [0.0288, 0.016], [0.0318, 0.035], [0.0335, 0.055], [0.0342, 0.0668]];
const SZUN: Profil = [[0, 0], [0.019, 0], [0.0205, 0.0035], [0.0215, 0.0045], [0.032, 0.0115], [0.039, 0.0235], [0.0415, 0.039], [0.042, 0.05], [0.0414, 0.0528]], SNOT: Profil = [[0, 0.008], [0.019, 0.0095], [0.031, 0.0165], [0.0365, 0.028], [0.0388, 0.04], [0.0396, 0.0505]];
export function skodelica(h: Zmes): void { keramika(h, ZUN, NOT, 0xef7565, 0xfbe9cf, 20, mat([DX, 0, 0])); rocaj(h, [[0.0335 + DX, 0.054, 0], [0.047 + DX, 0.0585, 0], [0.0575 + DX, 0.049, 0], [0.0575 + DX, 0.031, 0], [0.0475 + DX, 0.0195, 0], [0.0325 + DX, 0.0205, 0]], 0.0052, 0xef7565); }
export function salcka(h: Zmes): void { keramika(h, SZUN, SNOT, 0x74bba2, 0xf6ead2, 28, mat([DX, 0, 0])); rocaj(h, [[0.0412 + DX, 0.0425, 0], [0.051 + DX, 0.0465, 0], [0.06 + DX, 0.039, 0], [0.058 + DX, 0.0265, 0], [0.048 + DX, 0.018, 0], [0.034 + DX, 0.0175, 0]], 0.0045, 0x74bba2); }
const GZ: Profil = [[0, 0.0006], [0.025, 0.0006], [0.0272, 0.003], [0.0305, 0.04], [0.0335, 0.082], [0.0345, 0.0955]];
/** Steklo je prosojno le nad gladino; pod njo sijoča tekočina seže do zunanje stene, da ostane barva polna. */
export function kozarec(m: Model, gladina = 0): void {
  m.s.vrt(gladina > 0 ? [[interp(GZ, gladina), gladina] as const, ...GZ.filter((q) => q[1] > gladina + 0.002)] : GZ, 28, (c) => { c.je(0xa9ccd4); });
  m.h.vrt([[0.03345, 0.0942], [0.0346, 0.0955], [0.0337, 0.097], [0.0327, 0.0955], [0.0334, 0.0942]], 28, (c) => { c.je(0xdceff2, 0.95); }); // svetel rob, da se kozarec bere
  m.h.vrt([[0, 0], [0.0245, 0], [0.0262, 0.0016], [0.0245, 0.0032], [0, 0.0032]], 24, (c) => { c.je(0xc6e0e6, 0.95); });
  // oznaka: koralna črtica
  m.h.ploskev(6, 1, (u, v, p) => { const a = me(-0.32, 0.32, u), y = 0.0735 + v * 0.0022; p.set(Math.sin(a) * (interp(GZ, y) + 0.0004), y, Math.cos(a) * (interp(GZ, y) + 0.0004)); }, 0xef7565);
}
const GS: Profil = GZ.map((q) => [q[0] > 0 ? q[0] - 0.0004 : 0, naj(q[1], 0.0045)] as const);
/** Tekočina s polnim telesom (za kozarec) ali samo gladino. */
function tekocina(h: Zmes, not: Profil, y: number, barva: FBarva, o: { telo?: boolean; m?: Matrix4; val?: number; faza?: number } = {}): void {
  const R = interp(not, y) - 0.0002; h.ploskev(28, 5, (u, v, p) => { const a = u * Math.PI * 2, q = 1 - v; p.set(Math.sin(a) * R * q, y + (v === 0 ? 0.0009 : 0) - (o.val ?? 0) * Math.pow(q - 1, 2) * 0.012 + (o.val ?? 0) * Math.sin(a * 2 + q * 5 + (o.faza ?? 0)) * 0.0016 * q, Math.cos(a) * R * q); }, barva, { zu: true, m: o.m });
  if (o.telo) { const pr: [number, number][] = not.filter((q) => q[1] < y - 0.001).map((q) => [naj(0, q[0] - 0.0004), q[1]]); pr.push([R, y]); h.vrt(pr, 28, barva, { m: o.m }); }
}

export function smetanaKupcek(h: Zmes, na: V3, r: number, H: number, kakav: number): void {
  vrtnica(h, na, r, H, 0xfff4e2, { nu: 20, nv: 8 });
  if (kakav > 0) { const rn = nakljucje(5); for (let i = 0; i < 12 * kakav; i++) { const v = Math.pow(rn(), 1.3) * 0.75, a = rn() * 6.28, R = r * Math.pow(1 - v, 0.72) * (1 + 0.16 * Math.sin(v * 8.5)) * 1.06; h.krogla(0.0014, 0.0007, 0.0012, 4, 2, 0x8a4a26, { m: mat([na[0] + Math.sin(a) * R, na[1] + Math.pow(v, 1.1) * H + 0.0012, na[2] + Math.cos(a) * R], [rn() * 3, rn() * 3, 0]) }); } }
}

export const kakav: Graditelj = ({ h }, s) => {
  const M = mat([DX, 0, 0]); skodelica(h);
  const pol = s.k === 0 ? s.t : 1; if (pol <= 0) return;
  const y = me(0.01, 0.058, pol), prah = s.k < 1 ? 0 : s.k === 1 ? s.t : 1, mes = s.k < 2 ? 0 : s.k === 2 ? s.t : 1, vr = s.k === 2 && s.t < 1 ? Math.sin(s.t * Math.PI) : 0, smet = s.k < 3 ? 0 : s.k === 3 ? s.t : 1;
  tekocina(h, NOT, y, (c, x, _y, z) => {
    const a = Math.atan2(x, z), q = Math.hypot(x, z) / 0.034, w = 0.5 + 0.5 * Math.sin(a * 2 + q * 9 - s.n * 7);
    c.je(0xfff5e2, 0.75).v(0x8f5230, kl(mes * 1.25 - (1 - mes) * w * 0.9)); if (mes >= 1) c.v(0x6e3a20, 0.55 + 0.3 * q);
  }, { m: M, val: vr, faza: s.n * 6 });
  if (prah > 0 && mes < 0.5) kapljica(h, [DX, y - 0.001, 0], 0.017 * prah * (1 + mes), 0.011 * prah * (1 - mes * 1.9), 0.015 * prah * (1 + mes), 0x74401f, { nu: 16, nv: 7, lesk: 0, nemir: 0.35 });
  if (smet > 0) {
    smetanaKupcek(h, [DX + 0.001, y - 0.004, -0.008], 0.0215 * me(0.4, 1, smet), 0.046 * me(0.3, 1, smet), gl(0.6, 1, smet));
    ([[-0.0195, 0.0165], [-0.003, 0.0235], [0.0205, 0.0135]] as const).forEach(([x, z], i) => { const g = kl(smet * 4 - 1 - i); if (g > 0) kocka(h, [DX + x, y + 0.0045 + (1 - g) * 0.03, z], 0.0068, [0.2 * i, i * 0.9 + 0.3, 0.12], 0xfff8ee, { e: 3.4, y: 0.85, lesk: 0.1, nv: 5 }); });
  }
};

/** Slamica s poševnimi črtami. */
export function slamica(h: Zmes, a: V3, b: V3, r = 0.0032): void {
  const A = new Vector3(...a), B = new Vector3(...b), us = [0, 0.17, 0.33, 0.499, 0.501, 0.67, 0.83, 1], S = new Vector3(), U = new Vector3(), T = B.clone().sub(A).normalize(); S.crossVectors(T, new Vector3(0, 0, 1)).normalize(); U.crossVectors(S, T);
  for (const n of [1, 0.72]) h.ploskev(0, n === 1 ? 15 : 1, (u, v, p) => { const t = (u + v * 1.7) * Math.PI * 2; p.lerpVectors(A, B, n === 1 ? v : 0.9 + v * 0.1).addScaledVector(S, Math.cos(t) * r * n).addScaledVector(U, Math.sin(t) * r * n); }, (c, _x, _y, _z, _a, _b, _c, u) => { if (n === 1) c.je(u < 0.5 ? 0xee5f52 : 0xfff6e8, 0.45); else c.je(0xd9a08f); }, { zu: true, us, obrni: n === 1 });
  h.ploskev(7, 1, (u, v, p) => { const t = u * Math.PI * 2, k = v ? 0.72 : 1; p.copy(B).addScaledVector(S, Math.cos(t) * r * k).addScaledVector(U, Math.sin(t) * r * k); }, 0xfff0e2, { zu: true, obrni: true });
}
const SOK = (c: Parameters<FBarva>[0], _x: number, y: number): void => { c.je(0xff9500, 0.6).v(0xffae10, gl(0.02, 0.08, y) * 0.8); };
export const sok: Graditelj = (m, s) => {
  const pol = s.k === 0 ? s.t * 0.16 : s.k === 1 ? me(0.16, 1, s.t) : 1, y = me(0.0085, 0.0755, pol); kozarec(m, pol > 0 ? y : 0); if (pol <= 0) return;
  tekocina(m.h, GS, y, (c, x, yy, z, _a, ny) => { SOK(c, x, yy); c.prah = -0.5; c.lesk = 0.95; if (ny > 0.7) c.je(0xffc02e, 0.6).v(0xffda70, gl(0.85, 1, Math.hypot(x, z) / 0.031)); }, { telo: true });
  const sl = s.k === 1 ? gl(0.85, 1, s.t) : s.k > 1 ? 1 : 0; if (sl > 0) { const d = (1 - sl) * 0.05; slamica(m.h, [0.002, y - 0.004 + d, 0.004], [0.0245, 0.126 + d, -0.013], 0.0036); }
};

export function rezinaLimone(h: Zmes, m: Matrix4, r: number, th: number, meso = 0xffd93b, lupina = 0xf7b500): void {
  const rr = [0, 0.1, 0.78, 0.86, 0.97, 1, 1, 0.97, 0.1, 0], yy = [1, 1, 1, 1.02, 1, 0.8, 0.2, 0, 0, 0], N = 8, us: number[] = []; for (let i = 0; i < N; i++) us.push(i / N, (i + 0.14) / N, (i + 0.5) / N, (i + 0.86) / N); us.push(1);
  h.ploskev(0, 9, (u, v, p) => { const j = Math.round(v * 9), a = u * Math.PI * 2; p.set(Math.sin(a) * rr[j]! * r, (yy[j]! - 0.5) * th, Math.cos(a) * rr[j]! * r); }, (c, _x, _y, _z, _a, _b, _c, u, v) => { const j = Math.round(v * 9), f = (u * N) % 1, meh = f < 0.1 || f > 0.95; c.je(j >= 4 && j <= 7 ? lupina : j === 3 || meh || j < 1 ? 0xfff3b8 : meso, 0.6); }, { zu: true, us, m, obrni: true });
}
export function cajnaVrecka(h: Zmes, m: Matrix4, mokra = 0): void { // vrečka z listki; vrh pri y=0
  h.krogla(0.0125, 0.0155, 0.0042, 14, 8, (c, x, y, z) => { c.je(0xf6ead0, 0.05).v(0x9a5a2a, gl(0.004, -0.012, y) * (0.55 + 0.4 * sum(x, y, z, 260)) + mokra * 0.2); }, { e: 4, m: mat([0, -0.0145, 0]).premultiply(m) });
}
export function listek(h: Zmes, m: Matrix4, s = 1): void {
  h.krogla(0.0085 * s, 0.0098 * s, 0.0011 * s, 12, 6, (c) => c.je(0xfff0d0, 0.1), { e: 6, m }); h.krogla(0.0036 * s, 0.0042 * s, 0.0007 * s, 8, 4, 0x6fae5a, { m: mat([0, -0.0008 * s, 0.0008 * s]).premultiply(m) });
}
export const caj: Graditelj = ({ h }, s) => {
  const M = mat([DX, 0, 0]); salcka(h);
  const vre = s.k === 0 ? s.t : 1, pol = s.k < 1 ? 0 : s.k === 1 ? s.t : 1, od = s.k < 3 ? 0 : s.k === 3 ? s.t : 1, y = me(0.012, 0.0405, pol), moc = s.k <= 1 ? 0.12 * pol : naj(0.12, s.p);
  if (pol > 0) tekocina(h, SNOT, y, (c, x, _y, z) => { const q = Math.hypot(x, z) / 0.039; c.je(0xf4e6bd, 0.9).v(0xd9791f, gl(0, 0.8, moc)).v(0xa34a10, gl(0.4, 1.1, moc) * 0.75).v(0x4a2412, gl(1.1, 2, moc) * 0.85).v(0xffc065, gl(0.8, 1, q) * 0.35 * kl(2 - moc)); if (moc < 0.9) c.v(0xc7681c, gl(0.02, 0.004, Math.hypot(x - 0.004, z - 0.012)) * (0.3 + moc) * 0.6); }, { m: M });
  if (vre > 0 && od < 1) { // vrvica čez rob, listek zunaj spredaj
    const dv = (1 - gl(0, 1, vre)) * 0.05 + od * 0.07, kot = 0.5, sx = Math.sin(kot), cz = Math.cos(kot), yt = 0.0545, R = (r: number, yy: number): V3 => [DX + sx * r, yy + dv, cz * r];
    cajnaVrecka(h, mat(R(0.024, me(0.036, y + 0.004, pol)), [0.5, kot, 0]), pol);
    const T: V3[] = [R(0.024, me(0.036, y + 0.004, pol)), R(0.0345, 0.049), R(0.0407, yt), R(0.0433, 0.046), R(0.0432, 0.034)];
    h.cev((v, p) => { const x = v * 4, i = Math.min(3, Math.floor(x)), t = x - i; p.set(me(T[i]![0], T[i + 1]![0], t), me(T[i]![1], T[i + 1]![1], t), me(T[i]![2], T[i + 1]![2], t)); }, 12, 0.0006, 4, 0xfff4dc, { navzgor: [1, 0, 0] });
    listek(h, mat(R(0.0432, 0.026), [0.16, kot, 0]));
  }
  if (s.limona) rezinaLimone(h, mat([DX + 0.006, y + 0.0065, -0.006], [0.95, -0.25, 0.1]), 0.0225, 0.0045);
};
void lin;
export const PIJACE = { kakav, sok, caj };
