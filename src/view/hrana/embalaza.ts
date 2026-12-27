import { gl, kl, mat, me, type FBarva, type Zmes } from './zmes';
import { sum } from './skupno';
import { dodajZnak } from './znak';

const KR = 0xd9aa78, KRT = 0xb98654;
const papir: FBarva = (c, x, y, z, _a, _b, _c, _u, v) => { c.je(KR, -0.1).v(KRT, (sum(x, y, z, 24) - 0.5) * 0.3 + gl(0.03, 0, y) * 0.25); void v; };

/** Vrečka 0,16 × 0,20 × 0,10 m. */
export function vrecka(h: Zmes, odprta: boolean): void {
  const W = 0.078, D = 0.048, V = odprta ? 0.2 : 0.183;
  // oglat tloris: 4 stranice z ostrimi pregibi; stranski ploskvi imata pregib navznoter
  const G: [number, number, number][] = [[-1, 1, 0], [0, 1, 0], [1, 1, 0], [1, 0, 1], [1, -1, 0], [0, -1, 0], [-1, -1, 0], [-1, 0, 1], [-1, 1, 0]];
  const vis = odprta ? [0, 0.02, 0.34, 0.7, 1] : [0, 0.02, 0.36, 0.72, 0.9, 1];
  const tocka = (i: number, t: number): [number, number, number] => { const g = G[i]!, y = t * V, sk = odprta ? me(1, 1.0, t) : me(1, 0.13, gl(0.02, 1.0, t)), pr = g[2] * (odprta ? 0.09 : 0.3 * gl(0.1, 0.9, t)) * W; return [g[0] * W * (odprta ? me(0.98, 1, t) : me(0.98, 0.95, t)) - Math.sign(g[0]) * pr, y, g[1] * D * sk]; };
  for (let i = 0; i < 8; i++) {
    const nt = vis.length - 1;
    h.ploskev(3, nt, (u, v, p) => { const t = vis[Math.round(v * nt)]!, a = tocka(i, t), b = tocka(i + 1, t); p.set(me(a[0], b[0], u), a[1] + (odprta && v === 1 ? (Math.round(u * 3) % 2) * 0.004 : 0), me(a[2], b[2], u) + Math.sin(u * Math.PI) * 0.0012 * Math.sign(a[2] + b[2]) * Math.sin(t * 3)); }, (c, x, y, z, a, b, cc, u, v) => { papir(c, x, y, z, a, b, cc, u, v); c.senca(i === 2 || i === 3 || i === 6 || i === 7 ? 0.1 : 0); }, { dvojna: odprta });
  }
  h.ploskev(1, 1, (u, v, p) => p.set((u - 0.5) * 2 * W * 0.98, odprta ? 0.001 : 0, (v - 0.5) * 2 * D), KRT, { dvojna: odprta });
  const nag = odprta ? 0 : -0.2;
  if (!odprta) { // zavihan vrh
    h.krogla(W * 0.99, 0.0165, 0.0068, 16, 8, (c, x, y, z, a, b, cc, u, v) => { papir(c, x, y, z, a, b, cc, u, v); c.svetleje(0.04); }, { e: 7, m: mat([0, 0.186, 0.004], [-0.12, 0, 0]) });
  }
  dodajZnak(h, mat([0, 0.092, odprta ? D + 0.0006 : 0.0315], [nag, 0, 0]), 0.031, { podlaga: 0xfff3dc, lod: 1 });
}

const BELA = 0xfff1de, ROZA = 0xf294a4;
/** Stranica s trdimi navpičnimi črtami; a -> b po tleh, višina H. */
function crtasta(h: Zmes, a: readonly [number, number, number], b: readonly [number, number, number], gor: readonly [number, number, number], n: number, dvojna = false, notri = 0xf9d9d2): void {
  const us: number[] = [0]; for (let i = 1; i < n; i++) us.push(i / n - 1e-4, i / n + 1e-4); us.push(1);
  const f = (u: number, v: number, p: { set(x: number, y: number, z: number): unknown }): void => { p.set(me(a[0], b[0], u) + gor[0] * v, me(a[1], b[1], u) + gor[1] * v, me(a[2], b[2], u) + gor[2] * v); };
  h.ploskev(0, 1, f, (c, _x, _y, _z, _a, _b, _c, u, v) => { c.je(Math.floor(Math.min(u, 0.9999) * n) % 2 ? BELA : ROZA, -0.1).senca((1 - v) * 0.06); }, { us });
  if (dvojna) h.ploskev(1, 1, f, (c, _x, _y, _z, _a, _b, _c, _u, v) => { c.je(notri, -0.1).senca((1 - v) * 0.16); }, { obrni: true });
}
/** Škatla 0,24 × 0,14 × 0,24 m; odprta ima pokrov zadaj. */
export function skatla(h: Zmes, odprta: boolean): void {
  const S = 0.118, H = 0.13;
  crtasta(h, [-S, 0, S], [S, 0, S], [0, H, 0], 9, odprta); crtasta(h, [S, 0, S], [S, 0, -S], [0, H, 0], 9, odprta); crtasta(h, [S, 0, -S], [-S, 0, -S], [0, H, 0], 9, odprta); crtasta(h, [-S, 0, -S], [-S, 0, S], [0, H, 0], 9, odprta);
  h.ploskev(1, 1, (u, v, p) => p.set((u - 0.5) * 2 * S, 0.0015, (0.5 - v) * 2 * S), (c) => c.je(0xf9d9d2, -0.1).senca(0.12), { dvojna: true });
  if (!odprta) {
    h.krogla(0.12, 0.0075, 0.12, 24, 8, (c) => c.je(0xf7a5b2, -0.1), { e: 14, m: mat([0, H + 0.002, 0]) });
    crtasta(h, [-0.1202, H - 0.02, 0.1202], [0.1202, H - 0.02, 0.1202], [0, 0.0215, 0], 1); crtasta(h, [0.1202, H - 0.02, 0.1202], [0.1202, H - 0.02, -0.1202], [0, 0.0215, 0], 1); crtasta(h, [-0.1202, H - 0.02, -0.1202], [-0.1202, H - 0.02, 0.1202], [0, 0.0215, 0], 1); crtasta(h, [0.1202, H - 0.02, -0.1202], [-0.1202, H - 0.02, -0.1202], [0, 0.0215, 0], 1);
  } else { // pokrov s tremi zavihki, nagnjen nazaj
    const k = 0.42, gy = Math.cos(k), gz = -Math.sin(k), L = 0.2, T: [number, number, number] = [0, L * gy, L * gz];
    const roza: FBarva = (c, _x, _y, _z, _a, _b, _c, _u, v) => c.je(0xf9b9c1, -0.1).senca((1 - v) * 0.08), vrh = [H + T[1], -S + T[2]] as const;
    h.ploskev(1, 1, (u, v, p) => p.set((u - 0.5) * 2 * S, H + T[1] * v, -S + T[2] * v), roza, { dvojna: true });
    h.ploskev(1, 1, (u, v, p) => p.set((u - 0.5) * 2 * S * (1 - v * 0.08), vrh[0] - 0.012 * v, vrh[1] + 0.045 * v), roza, { dvojna: true });
    for (const s of [-1, 1]) h.ploskev(1, 1, (u, v, p) => p.set(s * (S + 0.018 * u), H + T[1] * me(0.06, 0.96, v) - 0.004 * u, -S + T[2] * v + 0.045 * u * me(0.5, 1, v)), roza, { dvojna: true });
    for (const s of [-1, 1]) h.ploskev(1, 1, (u, v, p) => p.set(s * (S + 0.05 * u), H + 0.022 * u, me(0.9, -0.9, v) * S * (1 - u * 0.12)), roza, { dvojna: true });
  }
  dodajZnak(h, mat([0, odprta ? 0.066 : 0.056, S + (odprta ? 0.0006 : 0.0006)]), odprta ? 0.043 : 0.041, { podlaga: 0xfff3dc });
}

export function zlozenKup(h: Zmes, v: 'vrecka' | 'skatla'): void {
  const n = 7, W = v === 'vrecka' ? 0.076 : 0.1, D = v === 'vrecka' ? 0.095 : 0.09, d = v === 'vrecka' ? 0.0042 : 0.0055;
  for (let i = 0; i < n; i++) {
    const m = mat([Math.sin(i * 2.3) * 0.0025, d * (i + 0.5), Math.cos(i * 1.7) * 0.0025], [0, Math.sin(i * 3.1) * 0.035, 0]);
    h.krogla(W, d * 0.46, D, 12, 6, (c, x, _y, _z, _a, ny) => { if (v === 'vrecka') { c.je(i % 2 ? KR : 0xcf9c69, -0.1).senca(ny < 0.5 ? 0.12 : 0); } else c.je(i % 2 ? ROZA : BELA, -0.1).senca(ny < 0.5 ? 0.06 : 0); void x; }, { e: 14, m });
  }
  const y = d * n;
  if (v === 'skatla') { const us: number[] = [0]; for (let i = 1; i < 9; i++) us.push(i / 9 - 1e-4, i / 9 + 1e-4); us.push(1); h.ploskev(0, 1, (u, w, p) => p.set((u - 0.5) * 2 * W * 0.97, y + 0.0002, (0.5 - w) * 2 * D * 0.97), (c, _x, _y, _z, _a, _b, _c, u) => c.je(Math.floor(Math.min(u, 0.9999) * 9) % 2 ? BELA : ROZA, -0.1), { us }); }
  else h.krogla(W * 0.99, 0.0016, 0.012, 12, 5, (c) => c.je(0xe3b685, -0.1), { e: 8, m: mat([0, y + 0.001, -D + 0.014]) });
  dodajZnak(h, mat([0, y + 0.0004, v === 'vrecka' ? 0.012 : 0], [-Math.PI / 2, 0, 0]), v === 'vrecka' ? 0.036 : 0.043, { podlaga: 0xfff3dc }); void kl;
}
