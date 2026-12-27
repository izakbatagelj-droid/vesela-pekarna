import type { IzdelekId, SestavinaId } from '../../core/tipi';
import { RECEPTI } from '../../data/recepti';
import { borovnica, jagoda, kocka, list, naj, paradiznik, sum, TESTO } from './skupno';
import { cajnaVrecka, keramika, listek, rezinaLimone } from './pijace';
import { solata, sirRezina } from './sendvic';
import { svecka, vrtnica } from './torta';
import { gl, kl, mat, me, nakljucje, type Barvilo, type FBarva, type Model, type V3, type Zmes } from './zmes';
import type { Matrix4 } from 'three';

const TU = 0x3f9a8c, KO = 0xef7565, RU = 0xf6c23f, KREM = 0xfbeed6, LES = 0xc98a4e;
export const MASA: Partial<Record<IzdelekId, number>> = { mafin: 0xf9e0a0, palacinka: 0xfae6b4, torta: 0xf8dd98, vafelj: 0xf9e3ab };
const les: FBarva = (c, x, y, z) => { c.je(LES, 0.3).v(0x9a5f2e, gl(0.45, 0.8, sum(x * 5, y * 5, z * 0.7, 60)) * 0.45); };

/* ---------- osnovni kosi ---------- */

function posip(h: Zmes, r: number, H: number, hex: number, m: Matrix4, nu = 20): void { h.hleb({ rx: r, rz: r, H: H * 2, y: -H, ep: 1.75, nu, nv: 12, m, prah: 0, def: (p) => { p.y *= 1 + (sum(p.x, 1, p.z, 60) - 0.5) * 0.3; } }, (c, x, y, z) => { c.je(hex, 0).senca((sum(x, y, z, 170) - 0.5) * 0.12 + gl(0.3 * H, 0, y) * 0.1); }); }
/** Lonček: kremno telo, barvni ovratnik. */
export function loncek(h: Zmes, r: number, H: number, ovr: number, telo = KREM): void {
  h.vrt([[0, 0], [r * 0.7, 0], [r * 0.86, H * 0.05], [r, H * 0.32], [r * 1.0, H * 0.55], [r * 0.9, H * 0.8], [r * 0.86, H * 0.84]], 28, (c, _x, y) => { c.je(telo, 0.45).senca(gl(0.2, 0, y / H) * 0.16); });
  h.vrt([[r * 0.86, H * 0.8], [r * 0.95, H * 0.82], [r * 0.985, H * 0.89], [r * 0.95, H * 0.97], [r * 0.86, H], [r * 0.78, H * 0.96], [r * 0.76, H * 0.82], [0, H * 0.8]], 28, (c) => { c.je(ovr, 0.6); });
}
export function skledica(h: Zmes, r: number, H: number, barva: number): void { keramika(h, [[0, 0], [r * 0.5, 0], [r * 0.56, H * 0.05], [r * 0.82, H * 0.34], [r * 0.97, H * 0.75], [r, H * 0.97]], [[0, H * 0.14], [r * 0.45, H * 0.17], [r * 0.74, H * 0.4], [r * 0.89, H * 0.76], [r * 0.93, H * 0.96]], barva, barva, 28); }
function kroznik(h: Zmes, r: number, barva: number): void { keramika(h, [[0, 0], [r * 0.6, 0], [r * 0.7, 0.003], [r * 0.98, 0.0125], [r, 0.0165]], [[0, 0.007], [r * 0.68, 0.0075], [r * 0.93, 0.0165]], barva, barva, 28); }

/** Zajemalka: prijem v izhodišču, posodica proti -z. */
function zajemalka(h: Zmes, vsebina: (m: Matrix4) => void, o: { b?: FBarva | number; r?: number } = {}): void {
  const b = o.b ?? les, r = o.r ?? 0.026, z = -0.066;
  h.cev((v, p) => p.set(0, Math.sin(v * Math.PI) * 0.003, me(0.045, -0.044, v)), 8, (v) => me(0.0085, 0.0055, gl(0, 0.8, v)), 10, b, { kapa: 0.1, kapa2: 0 });
  h.vrt([[0, -0.021], [r * 0.6, -0.019], [r * 0.9, -0.009], [r, 0.005], [r * 0.93, 0.0065], [r * 0.82, -0.006], [r * 0.5, -0.0145], [0, -0.016]], 22, b, { m: mat([0, 0, z]) });
  vsebina(mat([0, 0.0015, z]));
}
function lijak(h: Zmes, hex: number, m: Matrix4, r = 0.0235): void { h.vrt([[r, -0.002], [r * 0.7, 0.0012], [0, 0.0018]], 18, (c, x, _y, z) => c.je(hex, 0.75).v(0xffffff, sum(x, 0, z, 70) * 0.08), { m }); }
/** Majhen merilni vrček s tekočino (prijem na ročaju, izhodišče v sredini). */
function vrcek(m: Model, r: number, H: number, o: { steklo: boolean; barva: number; voda: number; polno: number; y?: number }): void {
  const y0 = o.y ?? 0, Z: [number, number][] = [[0, 0.0008], [r * 0.82, 0.0008], [r * 0.95, H * 0.06], [r, H * 0.3], [r * 0.86, H * 0.68], [r * 0.8, H * 0.82], [r * 0.95, H]], M = mat([0, y0, 0]);
  const kljun = (a: number, _r: number, y: number): number => 1 + gl(H * 0.72, H, y) * 0.42 * Math.pow(naj(0, Math.cos(a + Math.PI / 2)), 7); // izliv proti -x
  if (o.steklo) { m.s.vrt(Z, 28, 0xb4d6de, { gladko: 2, rob: kljun, m: M }); m.h.vrt([[r * 0.925, H * 0.985], [r * 0.97, H], [r * 0.925, H * 1.015], [r * 0.885, H], [r * 0.925, H * 0.985]], 28, (c) => c.je(0xe3f1f4, 0.95), { rob: kljun, m: M }); m.h.vrt([[0, 0], [r * 0.84, 0], [r * 0.9, H * 0.035], [0, H * 0.05]], 24, (c) => c.je(0xcfe4ea, 0.95), { m: M }); }
  else { m.h.vrt([...Z, [r * 0.9, H * 1.012], [r * 0.83, H * 0.98], [r * 0.73, H * 0.8], [r * 0.8, H * 0.66], [r * 0.7, H * 0.5]], 28, (c, _x, y, _z, _a, _b, _c, _u, v) => { c.je(o.barva, 0.6).senca((v > 0.68 ? 0.15 : 0) + gl(H * 0.15, 0, y) * 0.12); }, { rob: kljun, m: M }); }
  const ys = H * me(0.1, 0.8, o.polno), ZR = Z.map((q) => [q[0] * 0.95, q[1]] as [number, number]);
  let R = 0; for (let i = 1; i < ZR.length; i++) if (ys <= ZR[i]![1]) { const a = ZR[i - 1]!, b = ZR[i]!; R = me(a[0], b[0], (ys - a[1]) / (b[1] - a[1])); break; }
  const vb: FBarva = (c, _x, _y, _z, _a, ny) => { c.je(o.voda, 0.85); c.prah = o.steklo ? -0.45 : 0; if (ny > 0.8) c.v(0xffffff, 0.25); };
  if (o.steklo) m.h.vrt([[0, H * 0.06], ...ZR.filter((q) => q[1] < ys - 0.002 && q[1] > H * 0.05 && q[0] > 0), [R, ys], [0, ys + 0.0003]], 26, vb, { m: M }); else m.h.vrt([[R * 1.02, ys], [0, ys + 0.0003]], 26, vb, { m: M });
  const rb: FBarva = (c) => { c.je(o.steklo ? 0xcfe6ec : o.barva, 0.8); };
  m.h.cev((v, p) => { const a = me(-1.25, 1.35, v); p.set(r * 0.86 + Math.cos(a) * r * 0.62, y0 + H * 0.52 + Math.sin(a) * H * 0.33, 0); }, 14, r * 0.105, 8, rb, { navzgor: [0, 0, 1] });
}
export function jajce(h: Zmes, na: V3, r: number, kot: V3, barva = 0xe9a877): void { h.krogla(r, r * 1.27, r, 18, 12, (c, x, y, z, _a, ny) => { c.je(barva, 0.42).v(0xf7cfa8, gl(0, 1, ny) * 0.4).v(0xc8824f, gl(0, -1, ny) * 0.25 + (sum(x, y, z, 300) > 0.8 ? 0.12 : 0)); }, { m: mat(na, kot), def: (p) => { const k = 1 - 0.13 * (p.y / r); p.x *= k; p.z *= k; } }); }
function maslo(h: Zmes, na: V3, w: number, H: number, d: number): void { const M = mat(na); h.krogla(w / 2, H / 2, d / 2, 16, 8, (c, _x, _y, _z, _a, ny) => c.je(0xffdc6e, 0.4).v(0xfff0a8, gl(0.3, 1, ny) * 0.5), { e: 9, m: M }); }
function cesnja(h: Zmes, na: V3, r: number, pecelj: boolean, kot = 0): void {
  const m = mat(na, [0, kot, 0]); h.krogla(r, r * 0.94, r, 12, 8, (c, _x, _y, _z, _a, ny) => c.je(0xc31a30, 0.85).v(0xef5b62, gl(0.4, 1, ny) * 0.4).v(0x780a1d, gl(0, -1, ny) * 0.6), { m, def: (p) => { if (p.y > 0) p.y -= 0.3 * r * Math.exp(-(p.x * p.x + p.z * p.z) / (r * r * 0.1)); } });
  if (pecelj) h.cev((v, p) => p.set(v * v * r * 0.9, r * (0.6 + v * 2.1), v * r * 0.3), 6, r * 0.075, 5, 0x6e9a35, { m });
}
function oreh(h: Zmes, na: V3, r: number, i: number): void { const rn = nakljucje(i + 2); h.krogla(r * 1.15, r * 0.8, r, 12, 8, (c, x, y, z) => { c.je(0xdca769, 0.25).v(0x9c6433, gl(0.55, 0.2, sum(x, y, z, 1.9 / r)) * 0.85); }, { m: mat(na, [rn() * 0.6, rn() * 6, rn() * 0.6]), def: (p) => { const e = 1 + (sum(p.x, p.y, p.z, 1.9 / r) - 0.5) * 0.5 - 0.22 * Math.exp(-((p.z / (r * 0.14)) ** 2)); p.multiplyScalar(e); } }); }
function cokolada(h: Zmes, na: V3, a: number, kot: V3): void { h.krogla(a, a * 0.42, a * 0.8, 12, 7, (c, _x, _y, _z, _a, ny) => c.je(0x55301f, 0.55).v(0x8a5a40, gl(0.4, 1, ny) * 0.4), { e: 6, m: mat(na, kot), def: (p) => { if (p.y > 0) p.y *= 1 - 0.18 * gl(0.75, 0.5, naj(Math.abs(p.x) / a, Math.abs(p.z) / (a * 0.8))); } }); }
function jabolko(h: Zmes, na: V3, r: number, i: number, barva = 0xdc3a2e): void {
  const m = mat(na, [0.15 * ((i % 3) - 1), i * 1.7, 0.12]); h.krogla(r, r * 0.92, r, 16, 12, (c, x, y, z, nx) => { c.je(barva, 0.7).v(0xf6c04a, gl(0.55, 0.85, sum(x, y * 0.4, z, 1.6 / r) * 0.7 + nx * 0.3) * 0.8).v(0xe8d06a, Math.exp(-(x * x + z * z) / (r * r * 0.05)) * 0.8); }, { m, def: (p) => { const q = Math.exp(-(p.x * p.x + p.z * p.z) / (r * r * 0.09)); p.y -= Math.sign(p.y) * q * r * 0.3; const k = 1 + 0.07 * (p.y / r); p.x *= k; p.z *= k; } });
  h.cev((v, p) => p.set(v * r * 0.18, r * (0.55 + v * 0.6), 0), 3, r * 0.06, 5, 0x6b4526, { m }); list(h, na.map((q, k) => q + (k === 1 ? r * 0.95 : 0)) as unknown as V3, [0.3, i * 2 + 0.6, 0], r * 0.85, r * 0.26, { nu: 4 });
}
function pomaranca(h: Zmes, na: V3, r: number): void { h.krogla(r, r * 0.96, r, 16, 11, (c, x, y, z, _a, ny) => c.je(0xf98f1d, 0.5).v(0xffb84d, gl(0.1, 1, ny) * 0.4).v(0xd96f10, sum(x, y, z, 320) * 0.3), { m: mat(na) }); h.krogla(r * 0.1, r * 0.05, r * 0.1, 6, 4, 0x5f8f34, { m: mat([na[0], na[1] + r * 0.95, na[2]]) }); }
export function pomarancaPol(h: Zmes, m: Matrix4, r: number): void {
  h.vrt([[0, -r * 0.97], [r * 0.5, -r * 0.84], [r * 0.85, -r * 0.5], [r, 0]], 24, (c, x, y, z) => c.je(0xf98f1d, 0.5).v(0xd96f10, sum(x, y, z, 320) * 0.3), { m, gladko: 2 }); rezinaLimone(h, mat([0, -0.0006, 0]).premultiply(m), r, 0.0016, 0xffab33, 0xf98f1d);
}
function limonaCela(h: Zmes, na: V3, r: number, kot: number): void { h.krogla(r, r, r * 1.32, 16, 12, (c, x, y, z, _a, ny) => c.je(0xffd52e, 0.5).v(0xffe978, gl(0.2, 1, ny) * 0.4).v(0xe0a812, sum(x, y, z, 300) * 0.3), { m: mat(na, [0, kot, 0]), def: (p) => { const q = p.z / (r * 1.32); const k = 1 - 0.35 * Math.pow(Math.abs(q), 6); p.x *= k; p.y *= k; p.z += Math.sign(q) * r * 0.22 * Math.pow(Math.abs(q), 14); } }); }
const razpored = (n: number, R: number): [number, number][] => { const v: [number, number][] = []; for (let i = 0; i < n; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.35) / n) * R; v.push([Math.sin(a) * q, Math.cos(a) * q]); } return v; };

/* ---------- znaki na lončkih ---------- */
function klas(h: Zmes, r: number, y: number): void { // reliefni klas na sprednji strani
  const Z = (x: number): number => Math.sqrt(naj(0, r * r - x * x)) * 1.005, b = 0xdc9a2e;
  h.cev((v, p) => { const x = me(-0.008, 0.007, v), yy = y + me(-0.017, 0.013, v); p.set(x, yy, Z(x)); }, 6, 0.0011, 5, b, { navzgor: [0, 0, 1] });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const t = 0.35 + i * 0.19, x = me(-0.008, 0.007, t) + s * 0.0042, yy = y + me(-0.017, 0.013, t) + 0.0025; h.krogla(0.0023, 0.0047, 0.0014, 7, 5, b, { m: mat([x, yy, Z(x)], [0, 0, -0.45 - s * 0.55]) }); }
  h.krogla(0.0022, 0.0048, 0.0014, 7, 5, b, { m: mat([0.0085, y + 0.0165, Z(0.0085)], [0, 0, -0.45]) });
}
function kockeZnak(h: Zmes, r: number, y: number, hex: number, rob: number): void { for (const [x, d] of [[-0.0065, -0.006], [0.0065, -0.006], [0, 0.0052]] as const) { const z = Math.sqrt(r * r - x * x); h.krogla(0.0062, 0.0062, 0.0014, 8, 5, rob, { e: 5, m: mat([x, y + d, z]) }); h.krogla(0.0049, 0.0049, 0.0016, 8, 5, hex, { e: 5, m: mat([x, y + d, z + 0.0006]) }); } }
function kapljaZnak(h: Zmes, r: number, y: number, hex: number): void { h.krogla(0.0095, 0.0095, 0.0018, 14, 7, hex, { m: mat([0, y, r * 0.995]), def: (p) => { if (p.y > 0) { p.x *= 1 - p.y / 0.0125; p.y *= 1.55; } } }); }

/* ---------- porcija v roki ---------- */

const tekoce = (m: Model, voda: number, steklo = true, barva = 0xffffff): void => vrcek(m, 0.026, 0.055, { steklo, barva, voda, polno: 0.8, y: -0.028 });
const ROKA: Record<SestavinaId, (m: Model) => void> = {
  moka: ({ h }) => zajemalka(h, (m) => posip(h, 0.024, 0.02, 0xfffaf0, m), { r: 0.027 }),
  voda: (m) => tekoce(m, 0x6cc4ef), mleko: (m) => tekoce(m, 0xfffaf0), vrocavoda: (m) => tekoce(m, 0xa9dcf2), toplomleko: (m) => tekoce(m, 0xfff6e6, false, 0x8fc9b4),
  kvas: ({ h }) => kocka(h, [0, 0, 0], 0.017, [0.1, 0.4, 0], (c, x, y, z) => { c.je(0xdcb68a, 0).v(0xb98d5e, sum(x, y, z, 190) * 0.5); }, { e: 7, nu: 16, nv: 10, y: 0.85, lesk: 0 }),
  sol: ({ h }) => zajemalka(h, (m) => posip(h, 0.0165, 0.012, 0xffffff, m), { r: 0.0185 }),
  sladkor: ({ h }) => { ([[-0.0115, -0.004, 0.006, 0.3], [0.012, -0.004, 0.002, -0.4], [0, 0.0135, 0.002, 0.9]] as const).forEach((q) => kocka(h, [q[0], q[1], q[2]], 0.0105, [0, q[3], 0], (c, x, y, z) => c.je(0xfffdf6, 0.2).senca(sum(x, y, z, 420) * 0.12), { e: 8, nu: 12, nv: 8, y: 0.9, lesk: 0.2 })); },
  maslo: ({ h }) => maslo(h, [0, 0, 0], 0.052, 0.024, 0.03),
  jajce: ({ h }) => jajce(h, [0, 0, 0], 0.0215, [0.25, 0, 0.15]),
  marmelada: ({ h }) => zajemalka(h, (m) => { h.hleb({ rx: 0.0185, rz: 0.0185, H: 0.022, y: -0.006, ep: 2, nu: 16, nv: 9, lesk: 0.9, m, def: (p) => { const s = 1 + (sum(p.x, p.y, p.z, 90) - 0.5) * 0.4; p.x *= s; p.z *= s; } }, (c, _x, y) => c.je(0xb5142e, 0.9).senca(gl(0.01, -0.004, y) * 0.2)); }, { b: (c) => c.je(0xc9c5bf, 2), r: 0.02 }),
  cokolada: ({ h }) => { cokolada(h, [-0.011, -0.002, 0.006], 0.0125, [0, 0.4, 0.1]); cokolada(h, [0.013, -0.002, -0.002], 0.0125, [0, -0.5, 0]); cokolada(h, [0, 0.0085, 0], 0.012, [0.15, 1.2, 0.1]); },
  borovnice: ({ h }) => { razpored(6, 0.017).forEach(([x, z], i) => borovnica(h, [x, i === 0 ? 0.007 : -0.003, z], 0.0085, [x * 20, i, 0])); },
  jabolka: ({ h }) => { razpored(5, 0.018).forEach(([x, z], i) => kocka(h, [x, i === 0 ? 0.011 : -0.003, z], 0.0105, [i * 0.3, i, 0.2], (c, _x, _y, _z, _a, ny) => c.je(0xfbe7a0, 0.5).v(0xfff6cc, gl(0.2, 1, ny) * 0.6), { e: 4.5 })); },
  orehi: ({ h }) => { razpored(4, 0.017).forEach(([x, z], i) => oreh(h, [x, i === 0 ? 0.009 : -0.002, z], 0.0125, i)); },
  sir: ({ h }) => { const r = nakljucje(5); razpored(11, 0.021).forEach(([x, z], i) => { const M = mat([x, -0.003 + (1 - Math.hypot(x, z) / 0.021) * 0.014, z], [r() - 0.5, r() * 6, r() - 0.5]); h.krogla(0.0105, 0.0034, 0.0042, 8, 5, i % 3 ? 0xffe9a6 : 0xfff6dc, { e: 4, m: M, lesk: 0.3 }); }); },
  omaka: ({ h }) => zajemalka(h, (m) => lijak(h, 0xd63d22, m)),
  paradiznik: ({ h }) => { paradiznik(h, [-0.007, -0.003, 0.004], 0.0205, 0.0052, [0.1, 0, 0.1]); paradiznik(h, [0.009, 0.0022, -0.003], 0.0205, 0.0052, [0.05, 1, -0.12]); },
  bazilika: ({ h }) => { list(h, [0, 0, 0.004], [0.25, 0.9, 0], 0.036, 0.0135); list(h, [0, 0.001, 0], [0.25, -1.1, 0], 0.036, 0.0135); list(h, [0, 0.002, 0], [0.4, 0, 0], 0.03, 0.011); h.cev((v, p) => p.set(0, -v * 0.004, v * 0.022), 4, 0.0013, 5, 0x6faa3c); },
  cesnje: ({ h }) => { cesnja(h, [-0.012, 0, 0.004], 0.0115, true); cesnja(h, [0.012, 0, 0.002], 0.0115, true, 2.6); cesnja(h, [0, 0.001, -0.014], 0.0115, false); },
  solata: ({ h }) => { solata(h, [0, 0, 0], 0.036, 0.027, { nu: 44, val: 1.5 }); solata(h, [0.002, 0.005, 0], 0.026, 0.019, { nu: 36, val: 1.3 }); },
  krema: ({ h }) => zajemalka(h, (m) => vrtnica(h, [0, -0.001, 0], 0.0185, 0.027, 0xfff2d6, { m }), { b: (c) => c.je(0xc9c5bf, 2), r: 0.023 }),
  kakavprah: ({ h }) => zajemalka(h, (m) => posip(h, 0.0185, 0.014, 0x7c4523, m), { r: 0.0205 }),
  smetana: ({ h }) => zajemalka(h, (m) => vrtnica(h, [0, -0.001, 0], 0.0175, 0.028, 0xfff8ec, { m }), { b: (c) => c.je(0xc9c5bf, 2), r: 0.022 }),
  pomaranca: ({ h }) => pomarancaPol(h, mat([0, 0.012, 0]), 0.032),
  cajvrecka: ({ h }) => { cajnaVrecka(h, mat([0, -0.008, 0], [0, 0, 0], 1.25)); h.cev((v, p) => p.set(Math.sin(v * 3) * 0.004, -0.009 + v * 0.045, 0), 8, 0.0007, 4, 0xfff4dc, { navzgor: [0, 0, 1] }); listek(h, mat([0.001, 0.042, 0]), 1.05); },
  limona: ({ h }) => rezinaLimone(h, mat([0, 0, 0], [0.2, 0, 0]), 0.0235, 0.005),
};
export const sestavina = (m: Model, s: SestavinaId): void => ROKA[s](m);

export function porcija({ h }: Model, i: IzdelekId): void { zajemalka(h, (m) => lijak(h, MASA[i] ?? 0xf9e0a0, m, 0.0275), { b: (c) => c.je(0xc9c5bf, 2), r: 0.03 }); }

/* ---------- posode virov ---------- */

const poln = (h: Zmes, hex: number, r: number, y: number, H: number): void => posip(h, r, H, hex, mat([0, y, 0]), 24);
const VIR: Record<SestavinaId, (m: Model) => void> = {
  moka: ({ h }) => { loncek(h, 0.055, 0.078, TU); klas(h, 0.0552, 0.032); poln(h, 0xfffaf0, 0.043, 0.069, 0.024); const M = mat([0.012, 0.087, -0.002], [0.5, -0.9, 0]); h.cev((v, p) => p.set(0, 0, me(0.0, 0.05, v)), 6, (v) => me(0.005, 0.0075, v), 9, les, { m: M, kapa: 0.12 }); h.vrt([[0.004, -0.012], [0.015, -0.01], [0.018, 0.004], [0.016, 0.005], [0.012, -0.006], [0, -0.008]], 16, les, { m: mat([0, 0, -0.012]).premultiply(M) }); },
  voda: (m) => vrcek(m, 0.04, 0.098, { steklo: true, barva: 0, voda: 0x55bdf0, polno: 0.62 }),
  mleko: (m) => vrcek(m, 0.04, 0.098, { steklo: true, barva: 0, voda: 0xfffaf0, polno: 0.66 }),
  kvas: ({ h }) => { kroznik(h, 0.05, TU); kocka(h, [0, 0.03, 0], 0.0255, [0, 0.45, 0], (c, x, y, z, _a, ny) => { c.je(0xe3c096, 0).v(0xb98d5e, sum(x, y, z, 150) * 0.4).v(0xf3dab6, gl(0.4, 1, ny) * 0.4); }, { e: 8, nu: 20, nv: 12, y: 0.88, lesk: 0 }); },
  sol: (m) => { const { h } = m; m.s.vrt([[0, 0.001], [0.03, 0.001], [0.033, 0.005], [0.029, 0.04], [0.023, 0.062]], 24, 0xb4d6de); h.vrt([[0, 0], [0.03, 0], [0.032, 0.003], [0, 0.004]], 22, (c) => c.je(0xcfe4ea, 0.95)); h.vrt([[0, 0.004], [0.0295, 0.005], [0.0305, 0.012], [0.028, 0.036], [0.015, 0.0385], [0, 0.0395]], 22, (c, x, y, z) => c.je(0xffffff, 0).senca(sum(x, y, z, 260) * 0.1)); h.vrt([[0.0225, 0.059], [0.0262, 0.061], [0.027, 0.07], [0.0245, 0.081], [0.0145, 0.0885], [0, 0.0905]], 24, (c) => c.je(KO, 0.6), { gladko: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.257, R = i ? 0.0115 : 0; h.krogla(0.0018, 0.0008, 0.0018, 6, 3, 0x7c2d22, { m: mat([Math.sin(a) * R, i ? 0.0893 : 0.0907, Math.cos(a) * R]) }); } },
  sladkor: ({ h }) => { loncek(h, 0.05, 0.07, KO); kockeZnak(h, 0.0502, 0.03, 0xfffaf0, 0xdc9a2e); razpored(7, 0.028).forEach(([x, z], i) => kocka(h, [x, 0.0675 + (i < 2 ? 0.015 : 0.002) + (i % 2) * 0.003, z], 0.0105, [0.2 * (i % 3), i * 0.7, 0.15], (c) => c.je(0xfffdf6, 0.2), { e: 8, nu: 8, nv: 6, y: 0.9 })); },
  maslo: ({ h }) => { kroznik(h, 0.055, RU); maslo(h, [0, 0.0265, 0], 0.074, 0.036, 0.044); },
  jajce: ({ h }) => { skledica(h, 0.055, 0.045, TU); jajce(h, [-0.021, 0.04, 0.011], 0.0205, [0.2, 0, 0.25]); jajce(h, [0.021, 0.04, 0.012], 0.0205, [0.15, 0, -0.25], 0xe39c68); jajce(h, [0, 0.041, -0.02], 0.0205, [-0.25, 0, 0.05], 0xf0b88c); },
  marmelada: (m) => { const { h } = m; m.s.vrt([[0, 0.001], [0.036, 0.001], [0.041, 0.006], [0.041, 0.052], [0.035, 0.06], [0.036, 0.068]], 26, 0xc9dfe2); h.vrt([[0, 0.002], [0.035, 0.002], [0.0395, 0.007], [0.0395, 0.046], [0.02, 0.0485], [0, 0.048]], 26, (c, x, y, z) => { c.je(0xb5142e, 0.8).v(0x7b0b1e, gl(0.5, 0.8, sum(x, y, z, 110)) * 0.6); c.prah = -0.2; }); h.vrt([[0.0352, 0.0665], [0.0372, 0.068], [0.0352, 0.0695], [0.0335, 0.068], [0.0352, 0.0665]], 26, (c) => c.je(0xe3f1f4, 0.95)); jagoda(h, [0, 0.0145, 0.0405], 0.0085, [0.05, 0, 0], 0); },
  cokolada: ({ h }) => { skledica(h, 0.054, 0.04, KREM); razpored(12, 0.034).forEach(([x, z], i) => cokolada(h, [x, 0.031 + (1 - Math.hypot(x, z) / 0.034) * 0.016, z], 0.0125, [0.3 * Math.sin(i), i * 1.3, 0.3 * Math.cos(i)])); },
  borovnice: ({ h }) => { skledica(h, 0.054, 0.042, 0x7d97dc); razpored(16, 0.04).forEach(([x, z], i) => borovnica(h, [x, 0.034 + (1 - Math.hypot(x, z) / 0.04) * 0.016, z], 0.0098, [x * 14, i, -z * 14], 9, 6)); },
  jabolka: ({ h }) => { skledica(h, 0.057, 0.042, RU); jabolko(h, [-0.022, 0.047, 0.013], 0.0215, 0); jabolko(h, [0.022, 0.046, 0.014], 0.021, 1, 0xe2492f); jabolko(h, [0, 0.049, -0.022], 0.021, 2, 0xb7c93f); },
  orehi: ({ h }) => { skledica(h, 0.054, 0.042, LES); razpored(9, 0.036).forEach(([x, z], i) => oreh(h, [x, 0.035 + (1 - Math.hypot(x, z) / 0.036) * 0.014, z], 0.0125, i)); },
  sir: ({ h }) => { skledica(h, 0.054, 0.04, TU); sirRezina(h, mat([0.006, 0.05, -0.02], [0.9, 0.2, 0.08]), 0.026, 0.005); const r = nakljucje(5); razpored(16, 0.04).forEach(([x, z], i) => h.krogla(0.012, 0.0042, 0.0052, 8, 5, i % 3 ? 0xffe08a : 0xfff3cf, { e: 4, lesk: 0.3, m: mat([x, 0.032 + (1 - Math.hypot(x, z) / 0.04) * 0.014, z], [r() - 0.5, r() * 6, r() - 0.5]) })); },
  omaka: ({ h }) => { loncek(h, 0.052, 0.066, KO); kapljaZnak(h, 0.052, 0.026, 0xd63d22); h.vrt([[0.0405, 0.059], [0.03, 0.0605], [0, 0.0615]], 26, (c, x, _y, z) => c.je(0xd63d22, 0.7).v(0xf07a45, gl(0.55, 0.8, sum(x, 0, z, 110)) * 0.6 * gl(0.01, 0.035, Math.hypot(x, z)))); list(h, [0.004, 0.0625, 0.006], [0.1, 0.8, 0], 0.024, 0.009); },
  paradiznik: ({ h }) => { skledica(h, 0.054, 0.04, KREM); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.6, x = Math.sin(a) * 0.024, z = Math.cos(a) * 0.024; h.krogla(0.0215, 0.0185, 0.0215, 16, 11, (c, _x, _y, _z, _a, ny) => c.je(0xe0351f, 0.75).v(0xff6a4a, gl(0.4, 1, ny) * 0.35), { m: mat([x, 0.043, z]) }); h.ploskev(10, 2, (u, v, p) => { const b = u * Math.PI * 2, k = Math.round(u * 10) % 2, q = v === 0 ? 0 : v < 0.7 ? 0.0042 : k ? 0.004 : 0.012; p.set(Math.sin(b) * q, v === 0 ? 0.02 : v < 0.7 ? 0.0195 : 0.0182, Math.cos(b) * q); }, 0x5b9a34, { zu: true, obrni: true, dvojna: true, m: mat([x, 0.043, z]) }); } },
  bazilika: ({ h }) => { loncek(h, 0.042, 0.052, KREM, 0xfbeed6); h.vrt([[0.033, 0.044], [0, 0.047]], 18, 0x5b3b26); const r = nakljucje(17); for (let i = 0; i < 20; i++) { const a = i * 2.4, q = i / 20, na: V3 = [Math.sin(a) * 0.017 * q, 0.05 + (1 - q) * 0.034, Math.cos(a) * 0.017 * q]; list(h, na, [me(0.95, 0.12, q) + (r() - 0.5) * 0.3, a + Math.PI, 0], me(0.02, 0.034, q), me(0.0085, 0.0135, q), { nu: 4, barva: i % 3 ? 0x4f9e33 : 0x6db944 }); } },
  cesnje: ({ h }) => { skledica(h, 0.054, 0.042, 0xf39bb0); razpored(12, 0.037).forEach(([x, z], i) => cesnja(h, [x, 0.035 + (1 - Math.hypot(x, z) / 0.037) * 0.015, z], 0.0118, i % 3 === 0, i)); },
  solata: ({ h }) => { skledica(h, 0.054, 0.04, KREM); for (let i = 0; i < 4; i++) solata(h, [Math.sin(i * 2) * 0.006, 0.036 + i * 0.0075, Math.cos(i * 2) * 0.006], 0.05 - i * 0.0095, 0.05 - i * 0.0095, { nu: 44, val: 1.7 }); },
  krema: ({ h }) => { skledica(h, 0.056, 0.045, 0xf39bb0); vrtnica(h, [0, 0.033, 0], 0.0455, 0.044, 0xfff2d6, { nu: 28, nv: 12 }); },
  kakavprah: ({ h }) => { loncek(h, 0.05, 0.066, 0x8a5333); kapljaZnak(h, 0.0502, 0.026, 0x7c4523); poln(h, 0x7c4523, 0.039, 0.057, 0.02); },
  smetana: ({ h }) => { skledica(h, 0.054, 0.045, 0x7d97dc); vrtnica(h, [0, 0.033, 0], 0.044, 0.046, 0xfff8ec, { nu: 28, nv: 12 }); },
  pomaranca: ({ h }) => { skledica(h, 0.058, 0.042, 0x4e8fd0); pomaranca(h, [-0.024, 0.049, -0.008], 0.0245); pomaranca(h, [0.022, 0.049, -0.014], 0.0245); pomarancaPol(h, mat([0.002, 0.056, 0.022], [0.75, 0, 0]), 0.0235); },
  cajvrecka: ({ h }) => { // lesena škatlica s pokončnimi vrečkami
    const b = 0.05, d = 0.034, H = 0.042; h.krogla(b, H / 2, d, 16, 8, les, { e: 14, m: mat([0, H / 2, 0]) });
    for (let i = 0; i < 5; i++) { const M = mat([0, 0.068, -0.024 + i * 0.012], [-0.06, 0, 0], [1.5, 1.35, 1]); cajnaVrecka(h, M); listek(h, mat([((i % 3) - 1) * 0.024, 0.069 + (i % 2) * 0.004, -0.02 + i * 0.012], [-0.05, 0, 0]), 0.9); }
    list(h, [-0.004, 0.016, d + 0.001], [Math.PI / 2, 0, 0.5], 0.02, 0.006); },
  limona: ({ h }) => { skledica(h, 0.054, 0.036, TU); limonaCela(h, [-0.018, 0.041, -0.012], 0.0195, 0.7); limonaCela(h, [0.021, 0.04, -0.01], 0.019, -0.5); rezinaLimone(h, mat([0.002, 0.044, 0.022], [0.95, 0, 0]), 0.021, 0.005); },
  vrocavoda: ({ h }) => { // čajnik
    const r = 0.044; h.vrt([[0, 0], [r * 0.86, 0], [r * 0.98, 0.006], [r, 0.022], [r * 0.9, 0.046], [r * 0.6, 0.06], [r * 0.58, 0.062], [r * 0.56, 0.0645], [r * 0.3, 0.069], [0, 0.07]], 28, (c, _x, y) => { c.je(y > 0.0605 ? RU : TU, 0.7); }, { gladko: 2 }); h.krogla(0.007, 0.007, 0.007, 10, 7, KO, { lesk: 0.6, m: mat([0, 0.0755, 0]) });
    h.cev((v, p) => p.set(-me(0.034, 0.0585, v), me(0.02, 0.056, Math.pow(v, 0.8)), 0), 8, (v) => me(0.0115, 0.0058, v), 10, (c) => c.je(TU, 0.7), { navzgor: [0, 0, 1] }); h.cev((v, p) => { const a = v * Math.PI; p.set(Math.cos(a) * 0.034, 0.053 + Math.sin(a) * 0.045, 0); }, 14, 0.0048, 9, (c) => c.je(KO, 0.6), { navzgor: [0, 0, 1] }); },
  toplomleko: ({ h, s }) => { vrcek({ h, s }, 0.04, 0.09, { steklo: false, barva: 0x8fc9b4, voda: 0xfffaf0, polno: 0.85 }); kapljaZnak(h, 0.0405, 0.034, 0xfffaf0); },
};
export const vir = (m: Model, s: SestavinaId): void => VIR[s](m);

export function okrasRoka({ h }: Model, v: 'jagoda' | 'borovnica' | 'svecka', n: number): void {
  if (v === 'jagoda') jagoda(h, [0, -0.0148, 0], 0.0148); else if (v === 'borovnica') borovnica(h, [0, 0, 0], 0.0085, [0.3, 0, 0.2], 14, 9); else svecka(h, [0, -0.02, 0], n, { plamen: false });
}
export function okrasVir({ h }: Model, v: 'jagoda' | 'borovnica' | 'svecka'): void {
  if (v === 'jagoda') { skledica(h, 0.058, 0.045, RU); ([[-0.024, 0.014, 0.4, 0.3], [0.024, 0.015, 0.4, -0.3], [0.001, -0.022, -0.35, 0], [0.002, 0.004, 0.1, 0.1]] as const).forEach((q, i) => jagoda(h, [q[0], i === 3 ? 0.04 : 0.024, q[1]], 0.0175, [q[2], i, q[3]])); }
  else if (v === 'borovnica') VIR.borovnice({ h } as Model);
  else { h.krogla(0.056, 0.0125, 0.017, 16, 8, (c) => c.je(KREM, 0.35), { e: 8, m: mat([0, 0.0125, 0]) }); for (let i = 0; i < 4; i++) { const x = -0.039 + i * 0.026; h.vrt([[0.0072, 0.0246], [0.0072, 0.0256], [0.005, 0.0258]], 12, 0xd9c6a4, { m: mat([x, 0, 0]) }); svecka(h, [x, 0.022, 0], [2, 0, 1, 3][i]!, { plamen: false }); } }
}

/* ---------- skleda mešalnika ---------- */

const NO = (y: number): number => 0.047 + 0.045 * Math.pow(kl((y - 0.008) / 0.08), 0.55);
export function skledaVsebina({ h }: Model, vs: Partial<Record<SestavinaId, number>>, zm: null | { izdelek: IzdelekId; delez: number }, mes: number): void {
  h.vrt([[0, 0], [0.042, 0], [0.046, 0.003], [0.049, 0.0055], [0.072, 0.018], [0.09, 0.042], [0.0975, 0.075], [0.098, 0.0855], [0.1, 0.0875], [0.0985, 0.0895], [0.095, 0.0878], [0.0935, 0.075], [0.086, 0.044], [0.068, 0.021], [0.045, 0.0085], [0, 0.0075]], 36, (c, _x, y, _z, _a, _b, _c, _u, v) => { c.je(0xc4c1bc, 2).senca(v > 0.67 ? 0.18 * (1 - gl(0, 0.085, y)) : gl(0.02, 0, y) * 0.15); });
  const testo = zm ? RECEPTI[zm.izdelek].mesanica?.vrsta === 'testo' : !(vs.jajce && vs.sladkor), barva = zm && !testo ? (MASA[zm.izdelek] ?? 0xf9e0a0) : zm?.izdelek === 'potica' ? 0xf4d9a0 : TESTO;
  const kol = Object.values(vs).reduce((a, b) => a + (b ?? 0), 0), zmesT = zm ? naj(gl(0.12, 0.75, mes), kol === 0 ? 1 : 0) : mes > 0 ? gl(0.12, 0.75, mes) : 0, ost = kl(1 - mes * 1.45);
  if (zmesT > 0) {
    const D = zm ? kl(zm.delez) : 1;
    if (testo) { if (D > 0) { const g = gl(0.5, 1, zmesT), r = 0.07 * Math.cbrt(D) * me(0.8, 1, zmesT); h.hleb({ rx: r, rz: r * 0.97, H: 0.062 * Math.cbrt(D) * zmesT, y: 0.0085 + (1 - zmesT) * 0.004, ep: 2.2, nu: 36, nv: 18, prah: 0.12, def: (p, rho, a) => { const s = 1 + (sum(p.x, p.y, p.z, 34) - 0.5) * 0.4 * (1.15 - g); p.x *= s; p.z *= s; const R = NO(p.y); const q = Math.hypot(p.x, p.z); if (q > R - 0.002) { const k = (R - 0.002) / q; p.x *= k; p.z *= k; } p.y += Math.sin(a * 2 + rho * 6 + mes * 14) * 0.004 * rho * (1 - rho) * 4 * (mes < 1 ? 1 : 0.35); } }, (c, x, y, z) => { c.je(barva).v(0xe9c98c, (1 - g) * sum(x, y, z, 60) * 0.7).senca(gl(0.02, 0.005, y) * 0.2); }); } }
    else if (D > 0) { const y = 0.011 + 0.043 * D * me(0.75, 1, zmesT), R = NO(y) - 0.001; h.ploskev(36, 9, (u, v, p) => { const a = u * Math.PI * 2, q = 1 - v; p.set(Math.sin(a) * R * q, y + Math.sin(a + q * 11 - mes * 18) * 0.0022 * q * (1 - q) * 4 * (mes < 1 ? 1 : 0.5) + (v === 0 ? 0.0016 : 0), Math.cos(a) * R * q); }, (c, x, _y, z, _a, _b, _c, _u, v) => { const w = Math.sin(Math.atan2(x, z) + (1 - v) * 11 - mes * 18); c.je(barva, 0.6).v(0xfffaf0, naj(0, w) * (1 - gl(0.3, 1, mes)) * 0.8).senca((1 - w) * 0.02); }, { zu: true }); }
  }
  if (ost <= 0) return;
  // sestavine še ločeno: vsaka na svojem mestu, ob mešanju potonejo
  const rn = nakljucje(14), dno = 0.01, n = (s: SestavinaId): number => Math.min(3, vs[s] ?? 0), tone = (1 - ost) * 0.02, vlaga = n('voda') + n('mleko');
  if (vlaga) { const y = dno + 0.006 + 0.006 * vlaga, R = NO(y) - 0.0015; h.ploskev(28, 3, (u, v, p) => { const a = u * Math.PI * 2; p.set(Math.sin(a) * R * (1 - v), (y - 0.0006 * v) * me(0.8, 1, ost), Math.cos(a) * R * (1 - v)); }, (c: Barvilo, x, _y, z) => c.je(n('mleko') ? 0xfffaf0 : 0x8fd0ee, 0.9).v(0xffffff, sum(x, 0, z, 40) * 0.25), { zu: true }); }
  if (n('moka')) posip(h, 0.036 + 0.005 * n('moka'), (0.026 + 0.009 * n('moka')) * ost, 0xfffaf0, mat([0.003, dno, -0.003]), 28);
  for (let i = 0; i < n('sladkor'); i++) posip(h, 0.02, 0.018 * ost, 0xfffdf8, mat([0.037 - i * 0.02, dno + 0.014 - tone, 0.018 + i * 0.02]));
  for (let i = 0; i < n('sol'); i++) posip(h, 0.014, 0.011 * ost, 0xffffff, mat([-0.02 + i * 0.02, dno + 0.034 * (n('moka') ? 1 : 0.2) - tone, 0.012]));
  for (let i = 0; i < n('kvas'); i++) for (let k = 0; k < 4; k++) kocka(h, [-0.046 + rn() * 0.022, dno + 0.02 - tone, -0.02 + rn() * 0.03 + i * 0.02], 0.0082 * me(0.5, 1, ost), [rn(), rn() * 3, rn()], (c, x, y, z) => c.je(0xdcb68a, 0).v(0xb98d5e, sum(x, y, z, 190) * 0.5), { e: 5 });
  for (let i = 0; i < n('maslo'); i++) maslo(h, [-0.034 + i * 0.03, dno + 0.026 - tone, -0.034], 0.034 * me(0.5, 1, ost), 0.018 * ost, 0.024);
  for (let i = 0; i < n('jajce'); i++) { const x = -0.022 + i * 0.044, z = 0.027 - i * 0.01; h.hleb({ rx: 0.027, rz: 0.024, H: 0.007, y: dno + 0.014 - tone, ep: 3, nu: 18, nv: 7, lesk: 0.9, def: (p) => { const s = 1 + (sum(p.x + i, 0, p.z, 70) - 0.5) * 0.4; p.x *= s; p.z *= s; }, m: mat([x, 0, z]) }, 0xfff3d8); h.hleb({ rx: 0.0125, rz: 0.0125, H: 0.014, y: dno + 0.016 - tone, nu: 14, nv: 9, lesk: 0.85, m: mat([x, 0, z]) }, (c, _x, _y, _z, _a, ny) => c.je(0xffa81f, 0.85).v(0xffc95a, gl(0.4, 1, ny) * 0.5)); }
  for (const [s, hex] of [['orehi', 0xc28b50], ['kakavprah', 0x7c4523], ['cokolada', 0x55301f]] as const) if (n(s)) posip(h, 0.02, 0.016 * ost, hex, mat([0.02, dno + 0.02, 0.03]));
}
