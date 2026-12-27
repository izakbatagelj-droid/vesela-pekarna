import { Vector3 } from 'three';
import { borovnica, deljenje, kapljica, kepa, MASLENA, naj, osmodi, peka, plosca, razvaljano, RJAVA, sum, TESTO, ZLATA, type Graditelj, type Rampa, type S } from './skupno';
import { gl, kl, mat, me, nakljucje, type Model, type V3, type Zmes } from './zmes';

/** Napredek reza i pri skupnem napredku n. */
export const rez = (n: number, i: number): number => kl(n - i);

/* ---------- hlebec z zarezami ---------- */

interface Hlebec {
  /** polosi: vzdolž obročev (x) in počez (z) */
  L: number; D: number; H: number;
  rezi: { s: number; g: number; sir: number; dol: number }[];
  /** zamik obročev, da so zareze poševne */
  strig: number;
  grobo: number; p: number; moka: number; ramp: Rampa; notri: number;
  nu: number; ob: number;
  /** globina zareze v delih višine in višina dvignjenega roba */
  glob?: number; uho?: number;
}

export function hlebec(h: Zmes, o: Hlebec, zasuk = 0): void {
  const vs = new Set<number>([0, 0.015, 0.05, 0.11, 0.19, 0.81, 0.89, 0.95, 0.985, 1]);
  for (let i = 0; i <= o.ob; i++) vs.add(me(0.19, 0.81, i / o.ob));
  for (const r of o.rezi) for (const d of [-1.5, -1, -0.62, -0.25, 0.25, 0.62, 1, 1.5]) vs.add(kl(0.5 + (r.s + d * r.sir) * 0.5));
  const st = [...vs].sort((a, b) => a - b).filter((v, i, a) => i === 0 || i === a.length - 1 || v - a[i - 1]! > 0.008);
  const rezanje = (s: number, vrh: number, zz: number): [number, number, number] => {
    let j = 0, rob = 0, e = 0;
    for (const r of o.rezi) {
      if (r.g <= 0) continue;
      const okno = gl(r.dol, r.dol * 0.6, Math.abs(zz)) * gl(0.05, 0.4, vrh), q = Math.abs(s - r.s) / r.sir;
      j = naj(j, (q < 1 ? 1 - q * q * 0.9 : 0.1 * naj(0, 1.4 - q)) * okno * r.g * (q < 1 ? 1 : 0)); rob = naj(rob, Math.exp(-((q - 1.12) ** 2) * 14) * okno * r.g); e = naj(e, okno * r.g);
    }
    return [j, rob, e];
  };
  const maxg = o.glob ?? 0.17, uho = o.uho ?? 1;
  h.ploskev(o.nu, st.length - 1, (u, v, p) => {
    const s = v * 2 - 1, th = u * Math.PI * 2, konec = v === 0 || v === 1;
    const c = konec ? 0 : Math.pow(1 - Math.pow(Math.abs(s), 2.3), 0.5), cz = Math.cos(th), sy = Math.sin(th);
    const spodaj = sy < 0 ? Math.sign(sy) * Math.pow(-sy, 0.55) * 0.3 : Math.pow(sy, 0.92);
    const g = 1 + (sum(s * 3, cz * 1.4, sy * 1.4, 1.7) - 0.5) * 0.24 * o.grobo;
    const zz = Math.sign(cz) * Math.pow(Math.abs(cz), 0.82) * c, H0 = o.H * (0.3 / 1.3) * Math.pow(c, 0.5);
    let y = H0 + (spodaj > 0 ? spodaj * o.H * 0.77 * Math.pow(c, 0.86) : spodaj * o.H * 0.77 * Math.pow(c, 0.5)) * g;
    const [j, rob] = rezanje(s, sy, zz);
    y += o.H * (rob * 0.055 * uho * (s < 0 ? 1 : 1) - j * maxg);
    p.set(s * o.L + zz * o.strig, naj(0, y), zz * o.D * g);
  }, (c, x, y, z, _nx, ny, _nz, u, v) => {
    const s = v * 2 - 1, th = u * Math.PI * 2, sy = Math.sin(th), cz = Math.cos(th), cc = Math.pow(naj(0, 1 - Math.pow(Math.abs(s), 2.3)), 0.5);
    const [j, rob] = rezanje(s, sy, cz * cc), n = sum(x, y, z, 45), yh = y / o.H;
    const b = 0.42 + (n - 0.5) * 0.42 + gl(0.3, 0.02, yh) * 0.45 - gl(0.42, 0.22, Math.abs(yh - 0.33)) * 0.16 + gl(0.5, 1, yh) * 0.16 + rob * 0.35;
    peka(c, o.p, b, o.ramp);
    if (j > 0.02) { const k = gl(0.05, 0.45, j); const r = c.r, g = c.g, bb = c.b; peka(c, o.p, 0.1 + n * 0.25, [o.notri, o.notri, o.ramp[1]]); c.r = me(r, c.r, k); c.g = me(g, c.g, k); c.b = me(bb, c.b, k); c.senca((1 - o.p * 0.35) * j * 0.12); }
    c.prah = o.moka * gl(0.15, 0.75, ny) * gl(0.3, 0.05, j) * gl(0.3, 0.6, yh) + 0.0;
    c.senca(gl(0.16, 0, yh) * 0.25);
    osmodi(c, o.p, 0);
    if (o.p > 1) c.prah *= 1 - gl(1, 2, o.p) * 0.6;
    c.lesk = 0.12 * kl(o.p);
  }, { zu: true, vs: st, obrni: true, m: zasuk ? mat([0, 0, 0], [0, zasuk, 0]) : undefined });
}

const kruh: Graditelj = ({ h }, s) => {
  if (s.k === 0) { // gnetenje: vdolbine dlani, vse bolj gladka krogla
    const f = s.n % 1, d = s.t >= 1 ? 0 : Math.sin(f * Math.PI);
    kepa(h, me(0.088, 0.083, s.t), me(0.074, 0.088, s.t), { gladko: s.t, dlan: d * 0.9, nu: 40, nv: 24, seme: Math.floor(s.n) * 0.7 });
    return;
  }
  if (s.k === 1) { deljenje(h, 0.176, 0.15, 0.088, [s.t]); return; }
  const o = s.k === 2 ? s.t : 1, r = kl(s.p), rast = 1 + 0.12 * r, vrti = s.k === 2 && s.t < 1 ? Math.sin(s.n * Math.PI * 2) * 0.05 : 0;
  const n = s.k === 3 ? s.n : s.k > 3 ? 3 : 0;
  hlebec(h, {
    L: me(0.05, 0.0715, o) * rast * (1 + vrti), D: me(0.064, 0.048, o) * rast * (1 - vrti), H: me(0.066, 0.062, o) * (1 + 0.14 * r),
    rezi: [-0.47, 0.0, 0.47].map((x, i) => ({ s: x, g: rez(n, i) * me(0.55, 1, r), sir: me(0.07, 0.095, r), dol: 0.84 })),
    strig: 0.03 * o, grobo: 1 - o, p: s.p, moka: s.p > 0 ? 0.5 : 0.3, ramp: RJAVA, notri: 0xd99548, nu: 30, ob: 16,
  });
};

export function zemljica(m: Model, p: number, reza: number, meritev = 1): void {
  const r = kl(p), rast = (1 + 0.1 * r) * meritev;
  hlebec(m.h, {
    L: 0.034 * rast, D: 0.0485 * rast, H: 0.039 * (1 + 0.14 * r) * meritev,
    glob: 0.13, uho: 0.5, rezi: [{ s: -0.2, g: reza * me(0.8, 1.05, r), sir: me(0.09, 0.185, r), dol: 0.88 }],
    strig: 0, grobo: 0, p, moka: 0.1, ramp: ZLATA, notri: 0xf9dfa0, nu: 30, ob: 9,
  }, Math.PI / 2 - 0.0);
}
const zemlja: Graditelj = (m, s) => {
  if (s.k === 0) { deljenje(m.h, 0.2, 0.1, 0.055, [rez(s.n, 0), rez(s.n, 1), rez(s.n, 2)]); return; }
  zemljica(m, s.p, s.k === 1 ? s.t : 1);
};

/* ---------- krof ---------- */

const krof: Graditelj = ({ h }, s) => {
  if (s.k === 0) { deljenje(h, 0.19, 0.095, 0.052, [rez(s.n, 0), rez(s.n, 1), rez(s.n, 2)]); return; }
  if (s.k === 1 && s.t < 1) { const w = Math.sin(s.t * Math.PI * 4) * 0.08 * (1 - s.t); kepa(h, me(0.029, 0.034, s.t) * (1 + w), me(0.044, 0.048, s.t) * (1 - w), { gladko: s.t, rz: me(0.037, 0.034, s.t) * (1 - w), nu: 28, nv: 18 }); return; }
  const r = gl(0, 0.85, s.p), polno = s.k < 3 ? 0 : s.k === 3 ? s.t : 1, sladko = s.k < 4 ? 0 : s.k === 4 ? s.t : 1;
  const R = me(0.034, 0.0465, r) * (1 + polno * 0.02), H = me(0.048, 0.061, r) * (1 + polno * 0.05), yp = 0.47;
  const vs = [0, 0.1, 0.2, 0.28, 0.34, 0.385, 0.42, 0.455, 0.49, 0.525, 0.56, 0.6, 0.66, 0.74, 0.82, 0.91, 1];
  h.hleb({
    rx: R, rz: R, H, ep: me(2.1, 2.35, r), nu: 34, nv: 16, vs, def: (p) => {
      const q = p.y / H - yp; const w = Math.exp(-q * q * 95) * 0.05 * r; p.x *= 1 - w; p.z *= 1 - w;
      const v = 1 + (sum(p.x, p.y, p.z, 30) - 0.5) * 0.035; p.x *= v; p.z *= v; if (p.y > H * 0.6) p.y *= 1 + (sum(p.x, 1, p.z, 34) - 0.5) * 0.05;
    },
  }, (c, x, y, z, _nx, ny) => {
    const q = y / H - yp + (sum(x, 0, z, 32) - 0.5) * 0.03, pas = gl(0.135, 0.075, Math.abs(q)), n = sum(x, y, z, 60);
    peka(c, s.p, 0.5 + gl(0.1, 0.45, Math.abs(q)) * 0.36 + (n - 0.5) * 0.22, [0xf3b458, 0xd98432, 0xa8551c]);
    if (pas > 0 && s.p > 0) { const a = c.r, b = c.g, d = c.b; peka(c, s.p, 0, [0xfde9b4, 0xfadb98, 0xe8b45e], 0xf8e3b6); c.r = me(a, c.r, pas); c.g = me(b, c.g, pas); c.b = me(d, c.b, pas); }
    c.senca(gl(0.12, 0, y / H) * 0.25); c.lesk = 0.22 * r * (1 - pas); c.prah = sladko * (0.9 * gl(0.05, 0.85, ny) * gl(0.55, 0.74, y / H)) * (s.p > 1 ? 0.3 : 1);
    if (s.p === 0) c.prah = 0.12;
  });
  if (polno > 0) { // mesto polnjenja na obroču, desno spredaj
    const a = 0.95, sx = Math.sin(a), cz = Math.cos(a);
    kapljica(h, [sx * R * 0.93, H * yp - 0.0065 * polno, cz * R * 0.93], 0.0098 * polno, 0.0145 * polno, 0.0085 * polno, 0xc4142c, { kot: [0, a, 0], nu: 12, nv: 6, nemir: 0.3, lesk: 1, p: s.p });
    kapljica(h, [sx * R * 0.965, H * yp - 0.0135 * polno, cz * R * 0.965], 0.0046 * polno, 0.012 * polno, 0.0044 * polno, 0xc4142c, { nu: 8, nv: 5, nemir: 0.2, lesk: 1, p: s.p });
  }
};

/* ---------- piškot ---------- */

const PISK: V3[] = [[0, 0, 0.004], [-0.024, 0, -0.012], [0.02, 0, -0.022], [0.028, 0, 0.01], [-0.02, 0, 0.022], [0.008, 0, 0.032], [-0.004, 0, -0.034]];
const piskot: Graditelj = ({ h }, s) => {
  if (s.k === 0) { razvaljano(h, s.t, 0.072, 0.07, 0.4, 0.28, 0.011); return; }
  if (s.k === 1) {
    plosca(h, 0.4, 0.28, 0.011, { ex: 5.5 });
    for (let i = 0; i < 6; i++) {
      const g = rez(s.n, i); if (g <= 0) continue;
      const x = ((i % 3) - 1) * 0.118, z = i < 3 ? -0.062 : 0.062, m = mat([x, 0, z]);
      h.vrt([[0.0515, 0.0117], [0.0475, 0.0122], [0.045, 0.0119]], 26, (c, _x, _y, _z, _a, _b, _c, _u, v) => { c.je(TESTO).senca((v > 0.3 && v < 0.8 ? 0.42 : 0.06) * g); }, { m });
      h.hleb({ rx: 0.0455, rz: 0.0455, H: 0.0085 + 0.007 * g, ep: 6, nu: 26, nv: 8, m, y: 0.002, prah: 0.2 }, (c, _x, _y, _z, _a, ny) => { c.je(TESTO).svetleje(0.04).senca(ny < 0.5 ? 0.1 : 0); });
    }
    return;
  }
  const r = kl(s.p), ck = s.k === 2 ? s.t : 1, R = me(0.0445, 0.0475, r), H = me(0.0135, 0.021, r);
  h.hleb({
    rx: R, rz: R, H, ep: me(5, 2.7, r), nu: 30, nv: 14, def: (p, rho, _a, v) => {
      const b = (sum(p.x, 0, p.z, 62) - 0.5) * r; p.x *= 1 + b * 0.07; p.z *= 1 + b * 0.07; if (v > 0) p.y += (sum(p.x, 3, p.z, 95) - 0.45) * 0.0075 * r * gl(1.05, 0.7, rho) + (sum(p.x, 9, p.z, 210) - 0.5) * 0.002 * r;
    },
  }, (c, x, y, z, _nx, ny) => {
    const rob = Math.hypot(x, z) / R, n = me(sum(x, y, z, 130), sum(x, y, z, 75), 0.5);
    peka(c, s.p, 0.36 + gl(0.6, 1, rob) * 0.32 + (n - 0.5) * 1.15 - gl(0.35, 0.9, y / H) * 0.05, [0xfacb76, 0xe59a42, 0xb1631f]); c.senca(gl(0.25, 0, y / H) * 0.25 + (ny < 0 ? 0.1 : 0)); if (r === 0) c.prah = 0.12;
  });
  const rn = nakljucje(3);
  PISK.forEach((q, i) => {
    const g = kl(ck * PISK.length - i), a = 0.0079 * (0.84 + rn() * 0.36), rho = Math.hypot(q[0], q[2]) / R, vrh = H * (0.5 + 0.5 * Math.pow(naj(0, 1 - Math.pow(rho, me(5, 2.7, r))), 1 / me(5, 2.7, r)));
    if (g <= 0) return;
    h.krogla(a, a * 0.78, a * 0.92, 9, 6, (c, _x, _y, _z, _a, ny) => { c.je(0x54281a, 0.6).v(0x8a5038, gl(0.3, 1, ny) * 0.4); osmodi(c, s.p, 0.6); }, { m: mat([q[0], vrh + 0.001 + (1 - g) * 0.03, q[2]], [q[2] * 9, rn() * 6, -q[0] * 9]) });
  });
};

/* ---------- mafin ---------- */

const MAF: [number, number][] = [[0.15, 0.1], [0.62, 1.05], [0.66, 2.9], [0.7, 4.4], [0.6, 5.6]];
const RM = 0.032, HM = 0.037;
export function papirnatiModelcek(h: Zmes, p: number): void {
  const N = 30;
  h.ploskev(N * 2, 3, (u, v, q) => { const k = Math.round(u * N * 2) % 2, a = u * Math.PI * 2, y = [0, 0, HM, HM][Math.round(v * 3)]!, R = (v === 0 ? 0 : me(0.0245, RM, y / HM)) * (k ? 0.945 : 1.01) - (v === 1 ? 0.0012 : 0); q.set(Math.sin(a) * R, y, Math.cos(a) * R); },
    (c, _x, y, _z, _a, _b, _c, u) => { const k = Math.round(u * N * 2) % 2; c.je(0xbb7435).v(0xdc9a55, gl(0, HM, y) * 0.45 + (k ? 0 : 0.2)).senca(k ? 0.24 : 0); osmodi(c, p, 0.7); }, { zu: true });
  h.ploskev(N, 1, (u, v, q) => { const a = u * Math.PI * 2, R = v ? 0.0235 : RM * 0.965; q.set(Math.sin(a) * R, v ? 0.0015 : HM, Math.cos(a) * R); }, (c, _x, _y, _z, _a, _b, _c, _u, v) => { c.je(0xdca568).senca(v * 0.35); osmodi(c, p, 0.7); }, { zu: true });
}
const mafin: Graditelj = ({ h }, s) => {
  papirnatiModelcek(h, s.p);
  const nivo = s.k === 0 ? s.t : 1, r = gl(0.05, 0.95, s.p), jag = s.k === 0 ? 0 : s.k === 1 ? s.t : 1; if (nivo <= 0) return;
  const y0 = 0.002 + nivo * (HM - 0.006), Rn = me(0.0235, RM * 0.96, (y0 - 0.0) / HM), RK = me(Rn, 0.0412, r), dv = r * 0.0285 + 0.0015;
  const vrh = (rho: number, a: number): number => y0 + r * 0.004 + dv * Math.pow(naj(0, 1 - Math.pow(rho, 2.5)), 0.6) + (sum(Math.sin(a) * rho, 2, Math.cos(a) * rho, 5.5) - 0.5) * 0.009 * r + (sum(Math.sin(a) * rho, 6, Math.cos(a) * rho, 9) - 0.5) * 0.003 * r;
  const prof = [0.86, 0.97, 1, 0.95, 0.85, 0.72, 0.56, 0.4, 0.22, 0];
  h.ploskev(26, prof.length - 1, (u, v, p) => {
    const j = Math.round(v * (prof.length - 1)), a = u * Math.PI * 2, rho = prof[j]!, n = 1 + (sum(Math.sin(a), rho, Math.cos(a), 3.2) - 0.5) * 0.09 * r;
    const R = RK * n; p.set(Math.sin(a) * R * rho, j === 0 ? HM * (r > 0.02 ? 1 : 0) + (r > 0.02 ? -0.003 : y0) : j === 1 ? me(y0, HM - 0.002, r) : vrh(rho, a), Math.cos(a) * R * rho);
  }, (c, x, y, z, _nx, _ny, _nz, _u, v) => {
    peka(c, s.p, 0.4 + (sum(x, y, z, 105) - 0.5) * 0.8 + gl(0.25, 0, v) * 0.35, [0xf9cf80, 0xe6a048, 0xb9702a], 0xf9e2a6); c.senca(gl(0.14, 0, v) * 0.3 * r); c.lesk = (1 - r) * 0.45;
  }, { zu: true });
  MAF.forEach(([rho, a], i) => {
    const g = kl(jag * MAF.length - i); if (g <= 0) return;
    const y = vrh(rho, a), b = 0.0072; borovnica(h, [Math.sin(a) * rho * RK, y - b * 0.12 + (1 - g) * 0.03, Math.cos(a) * rho * RK], b, [Math.cos(a) * rho * 0.9 * r, 0, -Math.sin(a) * rho * 0.9 * r], 9, 6, s.p);
  });
};

/* ---------- rogljiček ---------- */

function trikotnik(h: Zmes, t: number, barva = true): void {
  // široki rob spredaj (+z), konica zadaj; z zvijanjem ostaja vse krajši
  const L = 0.15, W = 0.065, z0 = me(L / 2, -L / 2, t);
  if (t > 0.93) return;
  h.hleb({ rx: 1, rz: 1, H: 0.0065, ex: 9, ep: 6, nu: 40, nv: 9, prah: 0.2, def: (p) => { const f = (1 - p.z) / 2, z = me(z0, -L / 2, f), w = W * kl((z + L / 2) / L) + 0.004; p.x *= w; p.z = z; } }, (c, _x, _y, _z, _a, ny) => { c.je(TESTO).senca(ny < 0.4 ? 0.1 : 0); void barva; });
}
const rogljicek: Graditelj = ({ h }, s) => {
  if (s.k === 0) { razvaljano(h, s.t, 0.07, 0.07, 0.42, 0.26, 0.0075); return; }
  if (s.k === 1) { // trikotniki: E zgoraj na sredini, M spodaj na sredini
    const w = 0.21, d = 0.13, T: [number, number][][] = [[[-w, d], [-w, -d], [0, -d]], [[-w, d], [0, d], [0, -d]], [[0, d], [w, d], [0, -d]], [[w, d], [w, -d], [0, -d]]];
    T.forEach((tr, i) => {
      const g = 0.7 * ((i > 0 ? rez(s.n, i - 1) : 0) + (i < 3 ? rez(s.n, i) : 0)), cx = (tr[0]![0] + tr[1]![0] + tr[2]![0]) / 3, cz = (tr[0]![1] + tr[1]![1] + tr[2]![1]) / 3;
      const k = 1 - 0.035 * g, dx = (rez(s.n, 0) * (i > 0 ? 1 : 0) + rez(s.n, 1) * (i > 1 ? 1 : 0) + rez(s.n, 2) * (i > 2 ? 1 : 0)) * 0.012 - (s.n * 0.012) / 2;
      const P0 = tr.map(([x, z]) => [cx + (x - cx) * k + dx, cz + (z - cz) * k] as const);
      // smer oglišč mora ostati pozitivna, sicer se ploskev obrne
      const [A, B, C] = P0 as [readonly [number, number], readonly [number, number], readonly [number, number]];
      const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), [a, b] = cr < 0 ? [A, B] : [B, A];
      h.hleb({ rx: 1, rz: 1, H: 0.0075, ex: 40, ep: 14, nu: 40, nv: 8, prah: 0.24, def: (p) => { const f = (1 - p.z) / 2, u = (p.x + 1) / 2, x = me(a[0], b[0], u), z = me(a[1], b[1], u); p.x = me(x, C[0], f); p.z = me(z, C[1], f); } }, (c, _x, _y, _z, _n, ny) => { c.je(TESTO).senca(ny < 0.4 ? 0.12 : 0); });
    });
    return;
  }
  const t = s.k === 2 ? s.t : 1, r = gl(0, 1, s.p), krivo = gl(0.45, 1, t), L = 0.15;
  if (t < 1) trikotnik(h, t);
  if (t <= 0) return;
  const dol = me(0.128, 0.128, t), deb = me(0.006, 0.025, Math.pow(t, 0.6)) * (1 + 0.15 * r), kot = krivo * 0.98, zam = me(L / 2, -L / 2, t) * (1 - krivo);
  const N = 5, zav = gl(0.05, 0.9, t), vs: number[] = [0, 0.004, 0.012, 0.035];
  for (let i = 0; i < N; i++) for (const q of i < 2 ? [0.02, 0.1, 0.2, 0.36, 0.56, 0.8] : i > 2 ? [0.2, 0.44, 0.64, 0.8, 0.9, 0.98] : [0.03, 0.12, 0.25, 0.5, 0.75, 0.88, 0.97]) vs.push(me(0.06, 0.94, (i + q) / N)); vs.push(0.965, 0.988, 0.996, 1);
  const seg = (v: number, th: number): [number, number] => { // [krajevni položaj 0..1 od sredine navzven, indeks pasu]
    const s0 = (v - 0.06) / 0.88 * N - N / 2; const zam2 = Math.sin(th) * 0.0, a = Math.abs(s0 + zam2) + 0.5; return [a - Math.floor(a), Math.floor(a)];
  };
  const Rk = dol / (2 * naj(0.02, kot));
  h.cev((v, p) => { const a = (v * 2 - 1) * kot; p.set(Math.sin(a) * Rk * (1 - 0.06 * krivo), -deb * 0.62 * zav * Math.pow(Math.abs(v * 2 - 1), 1.35), zam + (1 - Math.cos(a)) * Rk - krivo * 0.022); }, 0, (v, th) => {
    const a = Math.abs(v * 2 - 1), osn = deb * me(1, (1 - 0.66 * Math.pow(a, 1.35)), zav) * (v === 0 || v === 1 ? 0 : v < 0.013 || v > 0.987 ? 0.8 : 1), [q] = seg(v, th);
    return osn * (1 + zav * (0.2 * gl(1, 0.72, q) + 0.07 * gl(0, 0.6, q) - 0.17));
  }, 17, (c, x, y, z, _nx, ny, _nz, u, v) => {
    const th = u * Math.PI * 2, [q] = seg(v, th), hr = gl(1, 0.78, q) * (0.55 + 0.45 * gl(0, 0.5, q)), g = 1 - (v > 0.05 && v < 0.95 ? hr : 0.4);
    const zil = (sum(th * 0.35, v * 60, 0, 1.6) - 0.5) * 0.3;
    peka(c, s.p, 0.02 + hr * 0.42 + gl(0, 0.9, ny) * 0.46 * hr + zil * 0.7 + gl(0.1, 0, naj(v < 0.5 ? v : 1 - v, 0)) * 0.3, MASLENA);
    c.senca((g * 0.32 * (1 - 0.35 * r) + gl(0.2, -0.6, ny) * 0.18) * zav); c.lesk = 0.62 * r * (0.4 + 0.6 * hr); if (r === 0) c.prah = 0.14;
  }, { vs, sirina: 1.02, nagib: (v, th) => (v < 0.5 ? -1 : 1) * gl(0, 0.16, Math.abs(v - 0.5)) * gl(0.5, 0.4, Math.abs(v - 0.5)) * Math.sin(th) * 0.42 * zav, m: mat([0, deb * 0.98, 0]) });
};

/* ---------- presta ---------- */

const RAVNO: V3[] = [], U: V3[] = [], PRE: V3[] = [];
/** Klasična presta: lok zadaj, konca prekrižana in prislonjena spredaj. */
const POL: [number, number, number, number][] = [ // x, z, y zgornjega kraka, y spodnjega kraka
  [-0.0235, 0.0285, 0.013, 0.013], [-0.0135, 0.0185, 0.0165, 0.0125], [-0.0015, 0.0045, 0.0185, 0.0035], [0.0115, -0.009, 0.006, 0.001], [0.0265, -0.0245, 0, 0], [0.0425, -0.0195, 0, 0], [0.0485, 0.0, 0, 0], [0.0385, 0.0205, 0, 0], [0.02, 0.0325, 0, 0]];
for (let i = 0; i < 17; i++) {
  const f = i / 16; RAVNO.push([me(0.15, -0.15, f), 0, 0]);
  const a = me(-0.42, Math.PI + 0.42, f); U.push([Math.cos(a) * 0.056 * (Math.abs(f - 0.5) > 0.42 ? 0.9 : 1), 0, Math.sin(a) * 0.056 - 0.012]);
  if (i < 8) PRE.push([POL[i]![0], POL[i]![2], POL[i]![1]]); else if (i === 8) PRE.push([0, 0, 0.0355]); else PRE.push([-POL[16 - i]![0], POL[16 - i]![3], POL[16 - i]![1]]);
}
PRE[7] = [0.0225, 0, 0.0325]; PRE[9] = [-0.0225, 0, 0.0325]; PRE[6] = [0.0405, 0, 0.0195]; PRE[10] = [-0.0405, 0, 0.0195];

function zlepek(T: readonly V3[], s: number, p: Vector3): void {
  const n = T.length - 1, x = s * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = T[naj(0, i - 1)]!, b = T[i]!, c = T[i + 1]!, d = T[Math.min(n, i + 2)]!;
  const w = (k: 0 | 1 | 2): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
  p.set(w(0), w(1), w(2));
}
const presta: Graditelj = ({ h }, s) => {
  if (s.k === 0) { deljenje(h, 0.19, 0.095, 0.052, [rez(s.n, 0), rez(s.n, 1), rez(s.n, 2)]); return; }
  const raz = s.k === 1 ? s.t : 1, kr = s.k < 2 ? 0 : s.k === 2 ? s.t : 1, r = gl(0, 1, s.p), sol = s.k < 3 ? 0 : s.k === 3 ? s.t : 1;
  const T: V3[] = RAVNO.map((a, i) => { const e = gl(0, 0.55, kr), f = gl(0.42, 1, kr), u = U[i]!, q = PRE[i]!, dv = Math.sin(f * Math.PI) * 0.02 * gl(5, 0, Math.min(i, 16 - i)); return [me(me(a[0] * me(0.16, 1, raz), u[0], e), q[0], f), me(0, q[1], f) + dv, me(me(0, u[2], e), q[2], f)]; });
  const R = me(0.03, 0.0078, Math.pow(raz, 0.6)) * me(1, 1.03, kr) * (1 + 0.2 * r);
  const deb = (v: number): number => { const a = Math.abs(v * 2 - 1); return R * me(1, a > 0.72 ? 0.86 : me(1.16, 0.9, gl(0.2, 0.75, a)), raz) * (1 + Math.sin(v * 40) * 0.05 * raz * (1 - kr)); };
  h.cev((v, p) => { zlepek(T, v, p); p.y += R * 0.95; }, 46, (v) => deb(v), 11, (c, x, y, z, _nx, ny, _nz, _u, v) => {
    peka(c, s.p, 0.52 + gl(0, 1, ny) * 0.3 + (sum(x, y, z, 55) - 0.5) * 0.4 - gl(0.2, -0.7, ny) * 0.3, [0xe09a4c, 0xbd6a26, 0x7e3a14]); c.senca(gl(0.1, -0.9, ny) * 0.28 + (Math.abs(v - 0.13) < 0.05 || Math.abs(v - 0.87) < 0.05 ? 0.08 * kr : 0)); c.lesk = 0.42 * r; if (r === 0) c.prah = 0.1;
  }, { kapa: 0.03 * me(4, 1, raz) });
  if (sol > 0) {
    const n = 20, rn = nakljucje(9), p = new Vector3();
    for (let i = 0; i < n; i++) {
      const g = kl(sol * n - i), v = me(0.05, 0.95, ((i * 7) % n + 0.5) / n), a = 0.0016 + rn() * 0.0007, ph = (rn() - 0.5) * 1.7; if (g <= 0) continue;
      zlepek(T, v, p); const rr = deb(v) * 0.98, pre = Math.abs(v - 0.5) > 0.32 && v > 0.5 && Math.abs(v - 0.82) < 0.07; if (pre) continue;
      const T1 = new Vector3(); zlepek(T, Math.min(1, v + 0.01), T1); T1.sub(p).normalize(); const sx = T1.z, sz = -T1.x;
      h.krogla(a, a, a, 4, 3, 0xfffaf0, { m: mat([p.x + sx * Math.sin(ph) * rr, p.y + R * 0.95 + Math.cos(ph) * rr + (1 - g) * 0.04, p.z + sz * Math.sin(ph) * rr], [rn() * 3, rn() * 3, 0]), e: 3 });
    }
  }
};

export const PECIVO = { kruh, zemlja, krof, piskot, mafin, rogljicek, presta } satisfies Partial<Record<S['id'], Graditelj>>;
