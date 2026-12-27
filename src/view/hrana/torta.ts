import type { BarvaKreme, Okras } from '../../core/tipi';
import { borovnica, jagoda, naj, osmodi, peka, sum, type Graditelj } from './skupno';
import { gl, kl, mat, me, nakljucje, Zmes, type DelZmesi, type FBarva, type V3 } from './zmes';
import { kovinskiModel } from './zvitki';
import type { Matrix4 } from 'three';

const RT = 0.0955, HB = 0.064, SP = 0.034, KR = 0.01;
/** Višina zgornje ploskve končane torte in polmer, ki ustreza okrasu z r = 1. */
export const TORTA_VRH = SP + KR + 0.03 + 0.0075, TORTA_R = 0.092;
/** Lokalni položaj okrasa na torti: kot 0 kaže proti +z, raste proti +x. */
export const polozajOkrasa = (kot: number, r: number): [number, number, number] => [Math.sin(kot) * r * TORTA_R, TORTA_VRH, Math.cos(kot) * r * TORTA_R];

export const BARVE_KREME: Record<BarvaKreme, number> = { vanilija: 0xfff2d6, roza: 0xf692ab, cokolada: 0x6b3a24 };

/** Vrtnica iz brizganih zavojev. */
export function vrtnica(h: Zmes, na: V3, r: number, H: number, barva: number, o: { nu?: number; nv?: number; m?: Matrix4; p?: number; zasuk?: number } = {}): void {
  const nu = o.nu ?? 20, nv = o.nv ?? 9, K = Math.max(3, Math.round(nu / 4)), m = mat(na, [0, o.zasuk ?? 0, 0]); if (o.m) m.premultiply(o.m);
  const oblika = (v: number): [number, number] => { const q = Math.pow(v, 0.9); return [Math.pow(naj(0, 1 - q), 0.62) * (1 + 0.13 * Math.sin(q * 8.5)) * me(0.9, 1, gl(0, 0.12, v)), q]; };
  h.ploskev(nu, nv, (u, v, p) => {
    const [R, y] = oblika(v), a = u * Math.PI * 2, tw = a + v * 2.6, L = v === 1 ? 0 : R * (1 + 0.1 * Math.cos(a * K));
    p.set(Math.sin(tw) * L * r, (y + Math.sin(v * Math.PI) * 0.035 * Math.cos(a * K)) * H, Math.cos(tw) * L * r);
  }, (c, _x, _y, _z, _a, ny, _c, u, v) => { const g = 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * K); c.je(barva, 0.42).senca(g * 0.17 * (1 - v * 0.5) + gl(0.18, 0, v) * 0.14); c.v(0xfffaf0, gl(0.3, 1, ny) * 0.12); osmodi(c, o.p ?? 1); }, { zu: true, m });
}

const SVECKE: [number, number][] = [[0xee5f72, 0xfff3e2], [0xffc832, 0xfff3e2], [0x4e95e0, 0xfff3e2], [0x9a63cf, 0xfff3e2]];
/** Črtasta svečka; črte sledijo mreži, zato so ostre. */
export function svecka(h: Zmes, na: V3, i: number, o: { r?: number; H?: number; plamen?: boolean; m?: Matrix4; kot?: V3; lod?: number } = {}): void {
  const r = o.r ?? 0.0052, H = o.H ?? 0.048, m = mat(na, o.kot), [A, B] = SVECKE[i % 4]!; if (o.m) m.premultiply(o.m);
  const us = o.lod === 0 ? [0, 0.25, 0.499, 0.501, 0.75, 1] : [0, 0.125, 0.249, 0.251, 0.375, 0.499, 0.501, 0.625, 0.749, 0.751, 0.875, 1], pol = o.lod === 0 ? 1 : 2;
  const pr: [number, number][] = [[1, 0], [1, 0.13], [1, 0.26], [1, 0.39], [1, 0.52], [1, 0.65], [1, 0.78], [1, 0.91], [0.86, 0.985], [0, 1]];
  h.ploskev(0, pr.length - 1, (u, v, p) => { const q = pr[Math.round(v * (pr.length - 1))]!, a = (u + q[1] * 0.85) * Math.PI * 2; p.set(Math.sin(a) * q[0] * r, q[1] * H, Math.cos(a) * q[0] * r); },
    (c, _x, _y, _z, _a, _b, _c, u) => c.je((u * pol) % 1 < 0.5 ? A : B, 0.5), { zu: true, us, m });
  h.vrt([[0.0008, H], [0.0008, H + 0.006]], 4, 0x4a3a34, { m });
  if (o.plamen !== false) {
    const pl: [number, number][] = [[0, 0.004], [0.0026, 0.0065], [0.0034, 0.0095], [0.0021, 0.014], [0.0008, 0.0175], [0, 0.0195]];
    h.vrt(pl.map(([a, b]) => [a, b + H] as const), 8, (c, _x, y) => { c.je(0xffb52e).v(0xffe98a, gl(H + 0.012, H + 0.005, y)); }, { prah: -1, m });
  }
}

const POSIP = [0xf26d84, 0xffd04a, 0x6bb8e8, 0x7ccb7a, 0xfffaf0, 0xb48be0, 0xf79a4b];
export function posipZrno(h: Zmes, na: V3, kot: V3, i: number, a = 0.0011, L = 0.0062, m?: Matrix4): void {
  const K = mat(na, [Math.PI / 2, 0, 0]); K.premultiply(mat([0, 0, 0], [0, kot[1], 0])); K.setPosition(...na); if (m) K.premultiply(m);
  h.vrt([[0, -L / 2], [a, -L / 2 + a * 0.8], [a, L / 2 - a * 0.8], [0, L / 2]], 5, (c) => { c.je(POSIP[i % 7]!, 0.4); }, { m: K });
}

function plastTeste(h: Zmes, y: number, H: number, R: number, p: number, vrh: boolean): void {
  const nu = 56; h.vrt([[0, 0], [0.94, 0], [0.985, 0.08], [1, 0.3], [1, 0.75], [0.985, 0.93], [0.94, 1], [0.6, 1.02], [0, 1.03]].map(([a, b]) => [a! * R, y + b! * H] as const), nu, (c, x, yy, z) => {
    const q = Math.hypot(x, z) / R, n = sum(x, yy, z, 140); peka(c, p, 0.36 + (n - 0.5) * 0.6 * gl(0.5, 0.95, q) + (vrh ? gl(0.6, 1, (yy - y) / H) * 0.12 : 0) + (q > 0.97 ? 0.08 : 0), [0xf9cf74, 0xe7a240, 0xb06522], 0xfae2a4); c.senca(gl(0.2, 0, (yy - y) / H) * 0.2); c.lesk = p < 0.3 ? 0.45 * (1 - p / 0.3) : 0;
  }, { rob: (a, r, yy) => 1 + (sum(Math.sin(a), yy * 40, Math.cos(a), 6) - 0.5) * 0.012 });
}
/** Obliv z valovitim spodnjim robom. */
function obliv(h: Zmes, R: number, vrh: number, rob: (a: number) => number, deb: number, t: number, barva: FBarva, nu: number, Rvrh = 1): void {
  if (t <= 0) return;
  if (Rvrh < 1) { h.hleb({ rx: R * Rvrh, rz: R * Rvrh, H: deb * 1.4, ep: 5, nu: 40, nv: 10, y: vrh - deb, def: (p, rho, a) => { const s = 1 + (sum(Math.sin(a), 1, Math.cos(a), 2.4) - 0.5) * 0.16 * rho; p.x *= s; p.z *= s; } }, barva); return; }
  const pr: ((e: number) => [number, number])[] = [(e) => [R - 0.001, e], (e) => [R + deb * 0.75, e + 0.0006], (e) => [R + deb * 1.25, e + 0.0036], (e) => [R + deb * 1.12, me(e + 0.0036, vrh - 0.007, 0.45)], (e) => [R + deb, vrh - 0.0075 + (e - e)], () => [R + deb * 0.55, vrh - 0.0022], () => [R - 0.003, vrh], () => [R * 0.6, vrh], () => [0, vrh]];
  h.ploskev(nu, pr.length - 1, (u, v, p) => { const a = u * Math.PI * 2, e = Math.min(me(vrh - 0.012, rob(a), t), vrh - 0.0115), q = pr[Math.round(v * (pr.length - 1))]!(e), k = 1 + (sum(Math.sin(a), 2, Math.cos(a), 3) - 0.5) * 0.008; p.set(Math.sin(a) * q[0] * k, q[1] + (q[0] < R - 0.004 && q[0] > 0 ? (sum(Math.sin(a), 9, Math.cos(a), 2.6) - 0.5) * 0.0012 : 0), Math.cos(a) * q[0] * k); }, barva, { zu: true });
}

const val = (n: number, faza: number, y: number, a0: number, neen: number) => (a: number): number => { // zaobljeni kapljasti loki, ostri med njimi
  const q = Math.abs(Math.sin((a * n) / 2 + faza)); return y + a0 * (1 - Math.pow(q, 0.75)) + (sum(Math.round((a * n) / (Math.PI * 2) + faza / Math.PI - 0.5) % n, faza, 0, 1.7) - 0.5) * neen;
};

/** Predpomnilnik telesa in posameznih okrasov: ob novem okrasu se zgradi samo ta, ne cela torta. */
const deli = new Map<string, DelZmesi>();
function del(h: Zmes, k: string, f: (z: Zmes) => void): void { let d = deli.get(k); if (!d) { const z = new Zmes(); f(z); d = z.odtis(); if (deli.size > 400) deli.clear(); deli.set(k, d); } h.prilepi(d); }

export function okrasi(cilj: Zmes, O: readonly Okras[], p: number): void {
  const n = O.length; if (!n) return;
  const lod = n <= 16 ? 0 : n <= 32 ? 1 : 2; let sv = 0;
  O.forEach((o, i) => { const st = o.v === 'svecka' ? sv++ : o.v === 'posip' ? i % 7 : 0; del(cilj, `${o.v}|${o.b ?? ''}|${o.kot}|${o.r}|${lod}|${st}|${p}`, (h) => {
    const [x, y, z] = polozajOkrasa(o.kot, kl(o.r)), r = nakljucje(Math.round(o.kot * 1000) + Math.round(o.r * 977) + 11), nag = r();
    switch (o.v) {
      case 'krema': vrtnica(h, [x, y - 0.0012, z], 0.0215, 0.0265, BARVE_KREME[o.b ?? 'vanilija'], { nu: [24, 16, 12][lod]!, nv: [10, 8, 5][lod]!, p, zasuk: o.kot + nag }); break;
      case 'jagoda': jagoda(h, [x - Math.sin(o.kot) * 0.004, y - 0.0025, z - Math.cos(o.kot) * 0.004], 0.0148, [Math.cos(o.kot) * 0.34, nag * 0.4, -Math.sin(o.kot) * 0.34], lod === 2 ? 0 : 1); break;
      case 'borovnica': borovnica(h, [x, y + 0.0068, z], 0.0078, [(nag - 0.3) * 0.7, nag * 6, 0.25], lod === 2 ? 8 : 10, lod === 2 ? 5 : 7, p); break;
      case 'svecka': svecka(h, [x, y - 0.002, z], st, { lod: lod === 2 ? 0 : 1 }); break;
      case 'posip': { const m = lod === 2 ? 5 : lod === 1 ? 7 : 9; for (let k = 0; k < m; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.016, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (Math.hypot(X, Z) < RT - 0.002) posipZrno(h, [X, y + 0.0008, Z], [0, r() * 6.28, 0], i + k); } }
    }
  }); });
}

/** Torta z reference: za ikono, knjigo in izložbo. */
export const PRIMER_TORTE: Okras[] = [
  ...Array.from({ length: 9 }, (_, i): Okras => ({ v: 'krema', kot: (i / 9) * Math.PI * 2 + 0.2, r: 0.79, b: 'vanilija' })),
  { v: 'jagoda', kot: -0.75, r: 0.32 }, { v: 'jagoda', kot: 0.75, r: 0.32 }, { v: 'jagoda', kot: 3.1, r: 0.16 },
  { v: 'borovnica', kot: -0.36, r: 0.55 }, { v: 'borovnica', kot: 0.3, r: 0.5 }, { v: 'svecka', kot: -2.45, r: 0.46 }, { v: 'svecka', kot: 2.45, r: 0.46 },
];

export const torta: Graditelj = ({ h }, s) => {
  if (s.k <= 1) {
    const t = s.k === 0 ? s.t : 1, r = gl(0, 1, s.p); kovinskiModel(h, 0.102, 0.102, 0.06, 2, 56);
    if (t > 0) plastTeste(h, 0.0035, me(0.003, me(0.034, HB, r), t), RT * (t < 0.2 ? me(0.4, 1, t * 5) : 1) * 0.99, s.p, true); return;
  }
  if (s.k >= 3) { del(h, `telo|${s.p}`, (z) => telo(z, 3, s.p)); okrasi(h, s.okrasi, s.p); return; }
  telo(h, s.n, s.p);
};
function telo(h: Zmes, n: number, p: number): void {
  const s = { p }, a = kl(n), b = kl(n - 1), g = kl(n - 2), dvig = Math.sin(a * Math.PI) * 0.06, vrh2 = SP + KR * gl(0, 0.6, a) + 0.03;
  if (a <= 0) plastTeste(h, 0, HB, RT, s.p, true);
  else {
    plastTeste(h, 0, SP, RT, s.p, false);
    const kremna: FBarva = (c, _x, _y, _z, _a, ny) => { c.je(0xfff0cf, 0.35).senca(gl(0.1, -0.6, ny) * 0.14); osmodi(c, s.p); };
    if (b < 1) h.hleb({ rx: RT * 0.985 * gl(0, 0.5, a), rz: RT * 0.985 * gl(0, 0.5, a), H: KR + 0.003, ep: 5, nu: 56, nv: 8, y: SP - 0.0015, def: (p, rho, k) => { const e = 1 + (sum(Math.sin(k), 0, Math.cos(k), 7) - 0.5) * 0.05 * rho; p.x *= e; p.z *= e; } }, kremna);
    if (b < 1) plastTeste(h, SP + KR * gl(0, 0.6, a) + dvig, 0.03, RT, s.p, true);
    if (b > 0) obliv(h, RT, vrh2 + 0.0035, val(13, 0.9, 0.0215, 0.0095, 0.004), 0.0042, gl(0.45, 1, b), kremna, 104, b < 0.45 ? me(0.2, 0.97, b / 0.45) : 1);
    if (g > 0) obliv(h, RT + 0.0042, TORTA_VRH, val(12, 0.2, 0.044, 0.014, 0.008), 0.0042, gl(0.45, 1, g), (c, _x, _y, _z, _a, ny) => { c.je(0xf795a8, 0.5).v(0xffb3c0, gl(0.4, 1, ny) * 0.25).senca(gl(0, -0.7, ny) * 0.16); osmodi(c, s.p); }, 96, g < 0.45 ? me(0.2, 0.96, g / 0.45) : 1);
  }
}
