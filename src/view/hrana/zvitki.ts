import { Vector3 } from 'three';
import { rez } from './pecivo';
import { kapljica, naj, osmodi, peka, plosca, preproga, razvaljano, sum, TESTO, ZLATA, type Graditelj, type Rampa } from './skupno';
import { gl, kl, mat, me, nakljucje, type FBarva, type V3, type Zmes } from './zmes';
import type { Matrix4 } from 'three';

/** Prerez z ravnim dnom in obokanim vrhom; th 0 = +z, π/2 = gor. */
const prerez = (th: number, W: number, H: number, ob: number): [number, number] => {
  const c = Math.cos(th), s = Math.sin(th), e = s > 0 ? 2 / ob : 2 / 7, f = (x: number): number => Math.sign(x) * Math.pow(Math.abs(x), e);
  return [f(c) * W / 2, H * 0.42 + f(s) * H * (s > 0 ? 0.58 : 0.42)];
};

/** Plašč zvitka vzdolž x med x0 in x1. zap0/zap1: konec se zaokroži (nerezan zvitek). */
function plasc(h: Zmes, x0: number, x1: number, W: number, H: number, ob: number, nx: number, nu: number, barva: FBarva, o: { guba?: number; zap0?: boolean; zap1?: boolean; m?: Matrix4 } = {}): void {
  const L = x1 - x0, vs: number[] = [], k = 0.016 / L;
  for (let i = 0; i <= nx; i++) vs.push(i / nx);
  if (o.zap0) vs.splice(1, 0, k * 0.15, k * 0.5); if (o.zap1) vs.splice(vs.length - 1, 0, 1 - k * 0.5, 1 - k * 0.15);
  h.ploskev(nu, vs.length - 1, (u, v, p) => {
    const th = u * Math.PI * 2; let [z, y] = prerez(th, W, H, ob), c = 1; const x = x0 + v * L;
    if (o.zap0 && v < k) c = Math.sqrt(naj(0, 1 - ((k - v) / k) ** 2)); if (o.zap1 && v > 1 - k) c = Math.sqrt(naj(0, 1 - ((v - 1 + k) / k) ** 2));
    const g = 1 + (sum(x * 0.35, y, z, 60) - 0.5) * (o.guba ?? 0) + (sum(x, 5, th * 0.02, 34) - 0.5) * (o.guba ?? 0) * 0.5, cc = me(0.35, 1, c); z *= g * cc; y = H * 0.42 * (1 - cc) * me(0.6, 1, gl(-0.6, 0.2, Math.sin(th))) + y * cc * (y > H * 0.42 ? g : 1);
    p.set(x, naj(0, y), z);
  }, barva, { zu: true, vs, obrni: true, m: o.m });
  for (const s of [o.zap0 ? 0 : -1, o.zap1 ? 1 : -1]) if (s >= 0) h.ploskev(nu, 4, (u, v, p) => {
    const [z, y] = prerez(u * Math.PI * 2, W, H, ob), q = 0.375 * (1 - v); p.set((s ? x1 : x0) + (s ? 1 : -1) * (0.0024 * v - 0.0004), H * 0.42 * (1 - q) * me(0.6, 1, gl(-0.6, 0.2, Math.sin(u * Math.PI * 2))) + y * q, z * q);
  }, (c, x, y, z, nx2, ny, nz, u, v) => { barva(c, x, y, z, nx2, ny, nz, u, v); c.senca((Math.round(u * 6 + v * 4) % 2) * 0.22); }, { zu: true, obrni: s === 1, m: o.m });
}
/** Ravna ploskev prereza pri x. */
function lice(h: Zmes, x: number, smer: 1 | -1, W: number, H: number, ob: number, nu: number, rr: readonly number[], barva: FBarva, odmik: (i: number, u: number) => number, m?: Matrix4): void {
  h.ploskev(nu, rr.length - 1, (u, v, p) => {
    const i = Math.round(v * (rr.length - 1)), [z, y] = prerez(u * Math.PI * 2, W, H, ob), q = rr[i]!, yc = H * 0.44;
    p.set(x + smer * odmik(i, u), yc + (y - yc) * q, z * q);
  }, barva, { zu: true, obrni: smer === 1, m });
}

const LISTNATO: Rampa = [0xf8d080, 0xe09a42, 0xa65c22];
const JABOLKO = 0xf4c23e;

function jabolcnaKocka(h: Zmes, na: V3, a: number, i: number, p: number, m?: Matrix4): void {
  const r = nakljucje(i * 7 + 3), K = mat(na, [r() * 0.8, r() * 3, r() * 0.8]); if (m) K.premultiply(m);
  h.krogla(a, a * 0.8, a, 8, 5, (c, _x, _y, _z, _a, ny) => { c.je(p > 0 ? JABOLKO : 0xfbe9a8, 0.5).v(0xffe690, gl(0.2, 1, ny) * 0.5).v(0xd98f22, gl(0, -1, ny) * 0.5); osmodi(c, p); }, { e: 4.2, m: K });
}

/* ---------- štrudelj ---------- */

const JW = 0.094, JH = 0.056;
function strudeljKos(h: Zmes, x0: number, x1: number, p: number, o: { od0: number; od1: number; q: number; m?: Matrix4 }): void {
  const r = gl(0, 1, p), H = JH * (1 + 0.06 * r), W = JW * (1 + 0.03 * r);
  plasc(h, x0, x1, W, H, 2.5, o.q ? 8 : 5, 26, (c, x, y, z, _nx, ny) => {
    const g = sum(x * 0.3, y, z, 95), f = sum(x, y, z, 40);
    peka(c, p, 0.26 + g * 0.34 + f * 0.2 + gl(0.45, 1, y / H) * 0.14, LISTNATO); c.senca(gl(0.2, 0, y / H) * 0.22); c.lesk = 0.22 * r; c.prah = (0.12 + 0.42 * r) * gl(0.45, 0.95, ny) * (p > 1 ? 0.35 : 1);
  }, { guba: 0.1, zap0: !o.od0, zap1: !o.od1, m: o.m });
  for (const [od, x, sm] of [[o.od0, x0, -1], [o.od1, x1, 1]] as const) {
    if (!od) continue;
    // listnat rob iz več plasti, nato jantarna notranjost
    if (o.q && sm === -1) { lice(h, x, sm, W, H, 2.5, 26, [1, 0.8, 0.78, 0], (c, _x, _y, _z, _a, _b, _c, _u, v) => { if (v < 0.5) peka(c, p, 0.3, LISTNATO); else { c.je(0xdc9420, 0.7); osmodi(c, p); } }, (i) => [0, 0.001, -0.003, -0.004][i]!, o.m); continue; }
    const rr = [1, 0.985, 0.95, 0.925, 0.89, 0.87, 0.83, 0.79, 0.45, 0], izb = [0, 0.0022, 0.0004, 0.0022, 0.0002, 0.0016, -0.001, -0.0075, -0.008, -0.008];
    lice(h, x, sm, W, H, 2.5, 26, rr, (c, xx, y, z, _nx, _ny, _nz, _u, v) => {
      const i = Math.round(v * 9); if (i < 7) { peka(c, p, i % 2 ? 0.08 : 0.62, LISTNATO); } else { c.je(0xdc9420, 0.7).v(0xb8690f, sum(xx, y, z, 120) * 0.7); osmodi(c, p); }
    }, (i, u) => izb[i]! * (0.6 + sum(u * 9, i, 0, 1) * 0.9), o.m);
    if (o.q && sm === 1) ([[-0.027, 0.016, 0.0095], [-0.009, 0.0155, 0.0095], [0.0095, 0.016, 0.0098], [0.0275, 0.0165, 0.0092], [-0.019, 0.0315, 0.0092], [0.0, 0.0335, 0.0098], [0.0185, 0.0315, 0.0092]] as V3[]).forEach((q, i) => jabolcnaKocka(h, [x - 0.0045, q[1] * 1.03, q[0]], q[2], i, p, o.m));
  }
}

const JAB: V3[] = []; { const r = nakljucje(12); for (let i = 0; i < 27; i++) JAB.push([(Math.floor(i / 3) - 4) * 0.036 + (r() - 0.5) * 0.012, 0, 0.06 + (i % 3) * 0.24 + (r() - 0.5) * 0.08]); }
/** Zvijanje: plošča se krajša proti ozadju, zvitek na sprednjem robu raste. f teče od sprednjega roba. */
function zvijanje(h: Zmes, t: number, w: number, d: number, th: number, L: number, W: number, H: number, ob: number, barva: number | null, nadev: (zOdF: (f: number) => number) => void, plast: number | null): void {
  const s = me(0.24, 1, Math.pow(t, 0.55)) * gl(0, 0.06, t), zr = me(d / 2, 0, t), ost = d * (1 - t), zOdF = (f: number): number => zr - (f - t) * d;
  if (ost > 0.012) plosca(h, me(w, L, t), ost, th, { na: [0, 0, zr - ost / 2], ex: 7, nu: 40, nv: 10 });
  if (plast !== null && ost > 0.03) preproga(h, me(w, L, t) * 0.92, ost - 0.02, th * 0.9, 0.004, [0, 0, zr - ost / 2 + 0.004], 26, Math.max(4, Math.round(24 * (1 - t))), (c, x, y, z) => orehi(c, x, y, z, 0, 88));
  nadev(zOdF);
  if (s > 0) plasc(h, -me(w, L, t) / 2, me(w, L, t) / 2, W * s, H * s, ob, 10, 24, (c, x, y, z, _nx, ny) => { c.je(barva ?? TESTO).senca(gl(0.25, 0, y / (H * s)) * 0.2 + (sum(x * 0.3, y, z, 90) - 0.5) * 0.06); c.prah = 0.2 * gl(0, 1, ny); }, { guba: 0.05, zap0: true, zap1: true });
}

const strudelj: Graditelj = ({ h }, s) => {
  const w = 0.35, d = 0.26, th = 0.005;
  if (s.k === 0) { razvaljano(h, s.t, 0.07, 0.07, w, d, th); return; }
  if (s.k <= 2) {
    const t = s.k === 2 ? s.t : 0, n = s.k === 1 ? s.n / 3 : 1;
    zvijanje(h, t, w, d, th, 0.3, JW, JH, 2.5, null, (zOdF) => JAB.forEach((q, i) => {
      const g = kl(n * JAB.length - i); if (g <= 0 || (t > 0 && q[2] < t + 0.05)) return;
      jabolcnaKocka(h, [q[0] * me(1, 0.88, t), 0.013 + (1 - g) * 0.05, zOdF(q[2])], 0.0105, i, 0);
    }), null);
    return;
  }
  const n = s.k === 3 ? 0 : s.k === 4 ? s.n : 9;
  if (s.k >= 5) { strudeljKos(h, -0.034, 0.034, s.p, { od0: 1, od1: 1, q: 1, m: mat([0, 0, 0], [0, -Math.PI / 2, 0]) }); return; }
  const a = rez(n, 0), b = rez(n, 1), g = 0.022;
  if (a <= 0 && b <= 0) { strudeljKos(h, -0.15, 0.15, s.p, { od0: 0, od1: 0, q: 1 }); return; }
  strudeljKos(h, -0.15 - a * g, -0.05 - a * g, s.p, { od0: 0, od1: a, q: 0 });
  if (b > 0) { strudeljKos(h, -0.05, 0.05, s.p, { od0: a, od1: b, q: 0 }); strudeljKos(h, 0.05 + b * g, 0.15 + b * g, s.p, { od0: b, od1: 0, q: 0 }); }
  else strudeljKos(h, -0.05, 0.15, s.p, { od0: a, od1: 0, q: 0 });
};

/* ---------- potica ---------- */

function orehi(c: Parameters<FBarva>[0], x: number, y: number, z: number, p: number, f = 210): void {
  const n = sum(x, y, z, f); c.je(0x8a5a3a, 0.25).v(0x5b3621, gl(0.45, 0.2, n)).v(0xd9a56a, gl(0.62, 0.8, n) * 0.9); osmodi(c, p);
}
const PW = 0.086, PH = 0.076, POB = 2.7;
export function kovinskiModel(h: Zmes, rx: number, rz: number, H: number, ex: number, nu: number, rebra = 0): void {
  const pr: [number, number][] = [[0, 0], [0.9, 0], [0.94, 0.05], [1, 0.94], [1.045, 0.95], [1.045, 1], [0.985, 1], [0.93, 0.08], [0.9, 0.05], [0, 0.05]], e = 2 / ex, f = (x: number): number => Math.sign(x) * Math.pow(Math.abs(x), e);
  h.ploskev(nu, pr.length - 1, (u, v, p) => { const q = pr[Math.round(v * (pr.length - 1))]!, a = u * Math.PI * 2, k = 1 - (rebra && q[1] > 0.04 && q[1] < 0.93 ? (Math.round(u * nu) % 2) * rebra : 0); p.set(f(Math.sin(a)) * rx * q[0] * k, q[1] * H, f(Math.cos(a)) * rz * q[0] * k); },
    (c, _x, y, _z, _a, _b, _c, _u, v) => { c.je(0xb4b0ab, 2).senca(v > 0.68 ? 0.3 * (1 - y / H) : 0); }, { zu: true });
}
function poticaKos(h: Zmes, x0: number, x1: number, p: number, o: { od0: number; od1: number; q: number; orehi: number; m?: Matrix4; y?: number }): void {
  const r = gl(0, 1, p), H = PH * me(0.82, 1, r), W = PW * me(0.96, 1, r), m = o.m ?? mat([0, o.y ?? 0, 0]);
  plasc(h, x0, x1, W, H, POB, o.q ? 5 : 4, o.q ? 28 : 20, (c, x, y, z, _nx, ny) => {
    peka(c, p, 0.5 + (sum(x, y, z, 60) - 0.5) * 0.4 + gl(0.6, 1, y / H) * 0.12 + gl(0.2, 0, y / H) * 0.2, [0xe0a05a, 0xbd7234, 0x84441c]); c.senca(gl(0.1, 0, y / H) * 0.2); c.lesk = 0.15 * r; c.prah = 0.4 * r * gl(0.55, 1, ny) * (p > 1 ? 0.3 : 1);
  }, { guba: 0.02, zap0: !o.od0, zap1: !o.od1, m });
  for (const [od, x, sm] of [[o.od0, x0, -1], [o.od1, x1, 1]] as const) {
    if (!od) continue;
    lice(h, x, sm, W, H, POB, o.q ? 28 : 20, [1, 0.955, 0.93, 0.5, 0], (c, xx, y, z, _a, _b, _c, _u, v) => { if (v < 0.1) peka(c, p, 0.7, ZLATA); else if (v < 0.3) peka(c, p, 0.2, ZLATA); else { c.je(p > 0 ? 0xfbe2ab : TESTO).v(0xe8bd74, sum(xx, y, z, 150) * 0.5); osmodi(c, p, 0.8); } }, (i) => (i ? 0.0004 : 0), m);
    // spirala nadeva
    const nu = o.q ? 60 : 36, T = 2.35, yc = H * 0.44;
    h.ploskev(nu, 2, (u, v, q) => {
      const fi = u * T * Math.PI * 2, ro = 0.86 - 0.335 * (fi / (Math.PI * 2)) * 0.98, sir = 0.082 * gl(0, 0.05, u) * me(1, 0.75, u) * gl(1.02, 0.94, u) * (0.85 + 0.35 * sum(fi * 1.4, 0, 0, 1)), R = ro + (v - 0.5) * 2 * sir, [z0, y0] = prerez(-fi - 0.6, W, H, POB), kr = 1 - Math.pow(R, 1.6), z = me(z0, Math.cos(-fi - 0.6) * W * 0.5, kr), y = me(y0, yc + Math.sin(-fi - 0.6) * H * 0.52, kr);
      q.set(x + sm * (0.0011 + (v === 0.5 ? 0.0009 * sum(fi * 5, 1, 0, 1) : 0)), yc + (y - yc) * R, z * R);
    }, (c, xx, y, z) => orehi(c, xx, y, z, p), { obrni: sm === 1, m });
  }
  if (o.orehi > 0) {
    const rn = nakljucje(21), n = o.q ? 6 : 3, xs = (x0 + x1) / 2, lx = (x1 - x0) * (o.q ? 0.32 : 0.36);
    for (let i = 0; i < n; i++) { const a = 0.0058 * (0.8 + rn() * 0.4) * o.orehi, z = (rn() - 0.5) * 0.034, x = xs + (((i * 5) % n) / (n - 1) - 0.5) * 2 * lx, K = mat([x, H * (0.995 - 14 * z * z) + a * 0.45, z], [rn(), rn() * 6, rn()]).premultiply(m); h.krogla(a * 1.25, a * 0.85, a, 7, 5, (c, xx, y, zz, _a, ny) => { c.je(0xe3b375, 0.25).v(0xb97a3d, sum(xx, y, zz, 400) * 0.9).v(0x8d562a, gl(0.2, -0.8, ny) * 0.6); osmodi(c, p); }, { m: K, def: (q) => { const e = 1 + (sum(q.x, q.y, q.z, 330) - 0.5) * 0.6; q.multiplyScalar(e); } }); }
  }
}
const potica: Graditelj = ({ h }, s) => {
  const w = 0.31, d = 0.3, th = 0.006;
  if (s.k === 0) { razvaljano(h, s.t, 0.076, 0.076, w, d, th); return; }
  if (s.k === 1) {
    plosca(h, w, d, th, { ex: 6 });
    if (s.t > 0) { const dd = d * 0.93, W = w * 0.92 * s.t; preproga(h, W, dd, th * 0.9, 0.004, [-w * 0.46 + W / 2, 0, 0], Math.max(4, Math.round(28 * s.t)), 26, (c, x, y, z) => orehi(c, x, y, z, 0, 88)); }
    return;
  }
  if (s.k === 2) { zvijanje(h, s.t, w, d, th, 0.29, PW * 0.96, PH * 0.82, POB, null, () => undefined, 1); return; }
  if (s.k === 3 || s.k === 4) {
    const t = s.k === 3 ? s.t : 1; if (t > 0) kovinskiModel(h, 0.158, 0.053, 0.056, 7, 56);
    poticaKos(h, -0.145, 0.145, s.p, { od0: 0, od1: 0, q: 0, orehi: 0, y: t > 0 ? me(0.09, 0.0035, t) : 0 }); return;
  }
  if (s.k >= 6) { poticaKos(h, -0.027, 0.027, s.p, { od0: 1, od1: 1, q: 1, orehi: 1, m: mat([0, 0, 0], [0, -Math.PI / 2, 0]) }); return; }
  const c = [rez(s.n, 0), rez(s.n, 1), rez(s.n, 2)], g = 0.018; let x = -0.145, od = 0, dx = 0;
  for (let i = 0; i < 4; i++) { const cc = i < 3 ? c[i]! : 1; if (i < 3 && cc <= 0) continue; const x1 = -0.145 + 0.0725 * (i + 1); poticaKos(h, x + dx, x1 + dx, s.p, { od0: od, od1: i < 3 ? 1 : 0, q: 0, orehi: 1 }); x = x1; od = 1; dx += cc * g; }
};

/* ---------- burek ---------- */

const OBR = 2.45, R0 = 0.0055, KOR = 0.0232;
const spir = (fi: number): number => R0 + KOR * fi / (Math.PI * 2) - 0.0075 * gl(OBR * Math.PI * 2 - 1.5, OBR * Math.PI * 2, fi);
const burek: Graditelj = ({ h }, s) => {
  const w = 0.42, d = 0.28, th = 0.0045;
  if (s.k === 0) { razvaljano(h, s.t, 0.07, 0.07, w, d, th); return; }
  if (s.k === 1) { const g = gl(0, 1, s.t) * 0.012; for (const x of [-1, 1]) plosca(h, w / 2 - 0.002 * s.t, d, th, { na: [x * (w / 4 + g), 0, 0], ex: 9 }); return; }
  const sirček = (n: number, zf: (f: number) => number, od: number, k: number): void => { const r = nakljucje(8); for (let i = 0; i < 18; i++) { const f = 0.05 + r() * 0.42, x = (r() - 0.5) * 0.18, a = 0.006 + r() * 0.004, g = kl(n * 18 - i); if (g > 0 && f > od) kapljica(h, [x * k, th * 0.8 + (1 - g) * 0.05, zf(f)], a * 1.2, a * 1.3, a, 0xfff6dc, { nu: 8, nv: 5, lesk: 0.25, nemir: 0.7, f: 130 }); } };
  if (s.k === 2) { plosca(h, w / 2, d, th, { ex: 9 }); sirček(s.t, (f) => d / 2 - f * d, -1, 1); return; }
  const zv = s.k === 3 ? s.t : 1, pol = s.k < 4 ? 0 : s.k === 4 ? s.t : 1, r = gl(0, 1, s.p);
  if (zv < 0.6) { const t = zv / 0.6; zvijanje(h, t, w / 2, d, th, 0.2, 0.05, 0.044, 2, null, (z) => sirček(1, z, t + 0.04, 1), null); return; }
  const raz = gl(0.6, 1, zv), Rv = me(0.0225, 0.0113, raz) * (1 + 0.12 * r), FM = OBR * Math.PI * 2;
  // s = 0 zunanji konec, 1 središče polža
  const arc = (fi: number): number => R0 * fi + KOR * fi * fi / (Math.PI * 4), LL = arc(FM), dolz = me(0.2, 0.43, raz);
  const fiPri = (a: number): number => { const A = KOR / (Math.PI * 4); return (-R0 + Math.sqrt(R0 * R0 + 4 * A * a)) / (2 * A); };
  const T: Vector3[] = [], N = 96, fu = fiPri(LL * pol), tx = Math.atan2(spir(fu), KOR / (Math.PI * 2)), smer = fu + tx;
  for (let i = 0; i <= N; i++) {
    const a = LL * (1 - i / N), mer = me(dolz / LL, 1, gl(0, 0.35, pol));
    if (a <= LL * pol) { const fi = fiPri(a), q = spir(fi); T.push(new Vector3(Math.cos(fi) * q, 0.0055 * (1 - a / LL), Math.sin(fi) * q)); }
    else { const e = (a - LL * pol) * mer, q = spir(fu); T.push(new Vector3(Math.cos(fu) * q + Math.cos(smer) * e, 0, Math.sin(fu) * q + Math.sin(smer) * e)); }
  }
  const zas = me(smer, FM, gl(0.8, 1, pol)), cs = Math.cos(zas), sn = Math.sin(zas); let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (const q of T) { const x = q.x * cs + q.z * sn, z = -q.x * sn + q.z * cs; q.x = x; q.z = z; x0 = Math.min(x0, x); x1 = naj(x1, x); z0 = Math.min(z0, z); z1 = naj(z1, z); }
  for (const q of T) { q.x -= (x0 + x1) / 2; q.z -= (z0 + z1) / 2; }
  const pot = (v: number, p: Vector3): void => { const x = v * N, i = Math.min(N - 1, Math.floor(x)); p.lerpVectors(T[i]!, T[i + 1]!, x - i); p.y += Rv * 0.92; };
  const guba = (v: number, a: number): number => Math.sin(a * 3 + v * 84 + sum(v * 20, 0, 0, 1) * 1.6);
  h.cev(pot, 126, (v, a) => Rv * me(1, me(0.5, 1, gl(0, 0.12, v)) * me(0.85, 1, gl(1, 0.94, v)), raz) * (1 + (0.055 * guba(v, a) + 0.02) * raz + (sum(v * 60, Math.cos(a), Math.sin(a), 1.4) - 0.5) * 0.09), 12, (c, x, y, z, _nx, ny, _nz, u, v) => {
    const g = guba(v, u * Math.PI * 2), a = u * Math.PI * 2;
    peka(c, s.p, 0.24 + g * 0.42 + gl(0.1, 1, ny) * 0.3 + (sum(v * 90, a * 0.8, 0, 1) - 0.5) * 0.5, LISTNATO); c.senca((gl(0.75, -0.2, ny) * 0.46 + gl(-0.3, -1, g) * 0.14) * me(0.6, 1, pol)); c.lesk = 0.35 * r; if (r === 0) c.prah = 0.14; void x; void y; void z;
  }, { kapa: 0.02, sirina: 1.04 });
  if (pol > 0.95) { const p = new Vector3(), rn = nakljucje(4); for (const v of [0.17, 0.3, 0.42, 0.55, 0.66, 0.8, 0.97]) { pot(v, p); const l = Math.hypot(p.x, p.z) || 1, k = v > 0.9 ? 0.4 : v < 0.45 && v !== 0.3 ? (l + Rv * 0.72) / l : (l - Rv * 0.8) / l, a = 0.0055 + rn() * 0.002; kapljica(h, [p.x * k, p.y + (k > 1 ? -0.006 : 0.003), p.z * k], a * 1.3, a * 1.3, a, 0xfff3d2, { nu: 9, nv: 5, lesk: 0.35, nemir: 0.6, f: 160, p: s.p }); } }
};

export const ZVITKI = { strudelj, potica, burek };
