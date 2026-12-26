/** Stene, tla, strop, okna in vrata. Ploskve so razdeljene na celice, da nosijo zastrtost in odtenek vsake ploščice. */
import { type BufferGeometry } from 'three';
import { OKNA, SOBA, VRATA } from '../../data/postavitev';
import { Gradnik, krogla, valj, vrtenina, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { uvCelice, uvDeske, type Celica } from './atlas';
import { deska, Kup, kvader, letev, lok, mesaj, odtenek, potLoka, type T2, type Uv4 } from './pomoc';

export const OKNO = { sirina: 1.4, y0: 0.85, vrh: 2.45 } as const;
export const OKNO_KUHINJA = { x: 1.97, sirina: 0.92, y0: 1.27, vrh: 2.36 } as const;
export const OKNO_OKRAS = { z: 0.55, sirina: 1.0, y0: 1.4, vrh: 2.36 } as const;

interface Luknja { x: number; sirina: number; y0: number; vrh: number }
interface Vzorec { uv: Uv4; barva: number }
type Vzorcenje = (iu: number, iv: number, y: number, s: number) => Vzorec;

const hes = (a: number, b: number): number => { let n = Math.imul(a + 71, 374761393) ^ Math.imul(b + 13, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

/** Stena iz celic; odprtine z lokom so izrezane po stolpcih (rob pokrije okvir). */
function stena(k: Kup, o: V3, u: V3, n: V3, W: number, H: number, nu: number, nv: number, luknje: Luknja[], f: Vzorcenje, skrito?: (a0: number, a1: number, y1: number) => boolean): void {
  const du = W / nu, dv = H / nv;
  const t = (a: number, y: number): V3 => [o[0] + u[0] * a, o[1] + y, o[2] + u[2] * a];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    if (skrito?.(i * du, (i + 1) * du, (j + 1) * dv)) continue;
    const a0 = i * du, a1 = a0 + du, y0 = j * dv, y1 = y0 + dv, { uv, barva } = f(i, j, y0 + dv / 2, a0 + du / 2);
    const U = (a: number): number => uv[0] + ((a - a0) / du) * (uv[2] - uv[0]), V = (y: number): number => uv[1] + ((y - y0) / dv) * (uv[3] - uv[1]);
    const kos = (x0: number, x1: number, s0: number, s1: number, z0: number, z1: number): void => { // spodaj s0,s1 zgoraj z0,z1
      if (z0 - s0 < 1e-4 && z1 - s1 < 1e-4) return;
      k.stiri(t(x0, s0), t(x1, s1), t(x1, Math.max(z1, s1)), t(x0, Math.max(z0, s0)), n, [[U(x0), V(s0)], [U(x1), V(s1)], [U(x1), V(z1)], [U(x0), V(z0)]], barva);
    };
    const L = luknje.find((l) => a1 > l.x - l.sirina / 2 && a0 < l.x + l.sirina / 2 && y1 > l.y0 && y0 < l.vrh);
    if (!L) { kos(a0, a1, y0, y0, y1, y1); continue; }
    const rob = [a0, a1, L.x - L.sirina / 2, L.x + L.sirina / 2, a0 + du / 3, a0 + (2 * du) / 3].filter((x) => x >= a0 && x <= a1).sort((x, y) => x - y), vr = lok(L.x, L.sirina, L.vrh);
    for (let q = 1; q < rob.length; q++) {
      const x0 = rob[q - 1]!, x1 = rob[q]!; if (x1 - x0 < 1e-5) continue; const m = (x0 + x1) / 2;
      if (Math.abs(m - L.x) >= L.sirina / 2) { kos(x0, x1, y0, y0, y1, y1); continue; }
      const sp = Math.min(y1, L.y0); if (sp > y0) kos(x0, x1, y0, y0, sp, sp);
      const v0 = Math.max(y0, vr(x0)), v1 = Math.max(y0, vr(x1)); if (v0 < y1 || v1 < y1) kos(x0, x1, Math.min(v0, y1), Math.min(v1, y1), y1, y1);
    }
  }
}

export const LUKNJE = {
  spredaj: [...OKNA.map((q) => ({ x: q.x - SOBA.x0, sirina: OKNO.sirina + 0.06, y0: OKNO.y0, vrh: OKNO.vrh + 0.03 })), { x: VRATA.x - SOBA.x0, sirina: VRATA.sirina + 0.06, y0: -1, vrh: VRATA.visina + 0.03 }],
  zadaj: [{ x: SOBA.x1 - OKNO_KUHINJA.x, sirina: OKNO_KUHINJA.sirina + 0.06, y0: OKNO_KUHINJA.y0 - 0.03, vrh: OKNO_KUHINJA.vrh + 0.03 }],
  levo: [{ x: SOBA.z1 - OKNO_OKRAS.z, sirina: OKNO_OKRAS.sirina + 0.06, y0: OKNO_OKRAS.y0 - 0.03, vrh: OKNO_OKRAS.vrh + 0.03 }],
};
/** Meja med delom za goste in kuhinjo na stranskih stenah. */
export const MEJA_Z = -0.9;
const VRST = 20; // višina ploščice 0.145 m

function vzorecSten(v: number): (del: 'gost' | 'kuhinja' | 'okras' | 'pijace', iu: number, iv: number) => Vzorec {
  const pl = (c: Celica, barva: number, iu: number, iv: number, j = 0.05): Vzorec => ({ uv: uvCelice(c), barva: odtenek(barva, 1 - j + hes(iu, iv) * j) });
  const blok = (c: Celica, barva: number, iu: number, iv: number, n = 2): Vzorec => ({ uv: uvCelice(c, iu % n, iv % n, n), barva });
  const redek = (iu: number, iv: number, m: number): boolean => iv > 6 && (iu * 3 + iv * 5) % m === 0 && hes(iu, iv + 50) > 0.45;
  return (del, iu, iv) => {
    const spodaj = iv < 6, pas = iv < 10, h = hes(iu, iv + 9);
    if (del === 'gost') {
      if (spodaj) return blok('opaz', [0xe2a870, 0xfffaf0, 0xffcfa6, 0x6b9bd0][v]!, iu, iv);
      return [(): Vzorec => blok('omet', 0xfff3e2, iu, iv, 4), (): Vzorec => blok('vejice', 0xffffff, iu, iv, 2), (): Vzorec => blok('crte', 0xffffff, iu, iv, 2), (): Vzorec => blok('omet', 0xeef3f7, iu, iv, 4)][v]!();
    }
    const bar = del !== 'kuhinja' && pas;
    switch (v) {
      case 1: return bar ? pl('ploscica', (iu + iv) & 1 ? 0x6fb79c : 0xfdf6e6, iu, iv, 0.07) : pl('opeka', iv === 10 || iv === 11 ? 0x7fc4a8 : 0xd4ecdc, iu, iv, 0.04);
      case 2: return bar ? pl('ploscica', [0xffb37e, 0xfff0d8, 0xffd59c][(iu + iv) % 3]!, iu, iv, 0.05) : redek(iu, iv, 11) ? pl('breskev', 0xfff2de, iu, iv) : pl('ploscica', (iv >> 1) & 1 ? 0xffdcb8 : 0xfff0dc, iu, iv);
      case 3: return pas ? (((iu + iv) & 1) === 0 || !bar ? { uv: uvCelice('porcelan'), barva: 0xffffff } : pl('ploscica', 0xf3f6fa, iu, iv)) : redek(iu, iv, 9) ? pl('modricvet', 0xf7f8f8, iu, iv) : pl('ploscica', 0xf5f6f4, iu, iv);
      default: {
        if (bar) return pl('ploscica', (iu + iv) & 1 ? (h > 0.6 ? 0x8cc7b0 : h > 0.25 ? 0x9ad0b9 : 0x74b7a0) : 0xfff4e4, iu, iv, 0.05);
        return redek(iu, iv, 13) ? pl('cvet', 0xfff2e2, iu, iv, 0) : pl('ploscica', 0xfff0df, iu, iv, 0.055);
      }
    }
  };
}

export function stene(v: number): BufferGeometry {
  const k = new Kup(), { x0, x1, z0, z1, visina: H } = SOBA, W = x1 - x0, D = z1 - z0, f = vzorecSten(v), nu = 56, nd = 40;
  stena(k, [x0, 0, z0], [1, 0, 0], [0, 0, 1], W, H, nu, VRST, LUKNJE.spredaj, (i, j) => f('gost', i, j));
  stena(k, [x1, 0, z1], [-1, 0, 0], [0, 0, -1], W, H, nu, VRST, LUKNJE.zadaj, (i, j) => f('kuhinja', i, j), (a0, a1, y) => y < 0.5 && x1 - a1 > -3.35 && x1 - a0 < 2.95); // za omarami
  stena(k, [x0, 0, z1], [0, 0, -1], [1, 0, 0], D, H, nd, VRST, LUKNJE.levo, (i, j, _y, s) => f(z1 - s < MEJA_Z ? 'gost' : 'okras', i, j));
  stena(k, [x1, 0, z0], [0, 0, 1], [-1, 0, 0], D, H, nd, VRST, [], (i, j, _y, s) => f(z0 + s < MEJA_Z ? 'gost' : 'pijace', i, j));
  return k.geometrija();
}

const TLA: { deska: [number, number]; a: number; b: number; celica: Celica; celicaB: Celica }[] = [
  { deska: [0xe2a568, 0xd29255], a: 0xfff3e0, b: 0xb7d6bf, celica: 'talna', celicaB: 'talna' },
  { deska: [0x9c6238, 0x83502c], a: 0xffefdc, b: 0xf2937c, celica: 'talna', celicaB: 'talna' },
  { deska: [0xd58a5c, 0xc2734a], a: 0xffffff, b: 0xe9a27e, celica: 'rozeta', celicaB: 'talna' },
  { deska: [0xf0d8b4, 0xe4c69c], a: 0xfbfaf4, b: 0x92b8dc, celica: 'teraco', celicaB: 'talna' },
];
export const KORAK_TAL = 2 / 15;
export function tla(v: number): BufferGeometry {
  const k = new Kup(), t = TLA[v]!, g = KORAK_TAL, nx = 60, nz = 45, meja = 23;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = SOBA.x0 + i * g, z = SOBA.z0 + j * g; if (z > 1.95 && x > -3.25 && x < 2.8) continue; let uv: Uv4, b: number;
    if (j < meja) {
      const ci = Math.floor(i / 3), cj = Math.floor((j + 1) / 3), a = ((ci + cj) & 1) === 0;
      uv = uvCelice(a ? t.celica : t.celicaB, i % 3, 2 - ((j + 1) % 3), 3); b = odtenek(a ? t.a : t.b, 0.95 + hes(ci, cj) * 0.07);
    } else {
      const zam = (j * 4) % 9, d = Math.floor((i + zam) / 9), s = hes(d, j);
      uv = uvDeske(Math.floor(s * 16), (i + zam) % 9, 9); b = odtenek(mesaj(t.deska[0], t.deska[1], hes(d + 40, j)), 0.95 + s * 0.1);
    }
    const [u0, v0, u1, v1] = uv;
    k.stiri([x, 0, z + g], [x + g, 0, z + g], [x + g, 0, z], [x, 0, z], [0, 1, 0], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], b);
  }
  return k.geometrija();
}

/** Strop s tramovi: ločena skupina, ne meče sence. */
export function strop(): Gradnik {
  const g = new Gradnik(), k = new Kup(), { x0, x1, z0, z1, visina: H } = SOBA, n = 20, m = 15, dx = (x1 - x0) / n, dz = (z1 - z0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const x = x0 + i * dx, z = z0 + j * dz;
    k.stiri([x, H, z], [x + dx, H, z], [x + dx, H, z + dz], [x, H, z + dz], [0, -1, 0], [[0, 0], [0, 0], [0, 0], [0, 0]], odtenek(0xfbe8cc, 0.98 + hes(i, j) * 0.02));
  }
  g.surovo('glina', k.geometrija());
  for (const z of [-2.8, -1.72, -0.15, 1.15]) g.dodaj(deska(x1 - x0, 0.15, 0.13, 'x', 0.02), { barva: 0xcb8f58, snov: 'les', na: [0, H - 0.075, z] });
  return g;
}

/** Vse, kar je pritrjeno na stene: okvirji, police oken, letve. */
export function okvirji(g: Gradnik): void {
  const { x0, x1, z0, z1, visina: H } = SOBA, T = P.turkizna, zs = z0 - 0.1;
  // velika okna: okvirji se stikajo v skupne stebre
  for (const o of OKNA) {
    const r = 0.145, w = OKNO.sirina + r;
    g.dodaj(letev(potLoka(o.x, w, OKNO.y0 + r / 2, OKNO.vrh + r / 2), r + 0.012, 0.29, true, 0.022), { barva: T, snov: 'lesk', na: [0, 0, zs] });
    g.dodaj(letev(potLoka(o.x, OKNO.sirina - 0.02, OKNO.y0 + 0.1, OKNO.vrh - 0.01, 0, 16), 0.045, 0.08, true, 0.01), { barva: odtenek(T, 0.9), snov: 'lesk', na: [0, 0, zs + 0.02] });
    g.dodaj(kvader(OKNO.sirina, 0.06, 0.09, 0.014), { barva: T, snov: 'lesk', na: [o.x, 1.8, zs + 0.02] });
  }
  g.dodaj(deska(5.02, 0.05, 0.27, 'x', 0.016), { barva: 0xdba26a, snov: 'les', na: [-0.85, 0.862, z0 + 0.075] });
  g.dodaj(deska(4.96, 0.05, 0.03, 'x', 0.01), { barva: 0xb5773f, snov: 'les', na: [-0.85, 0.815, z0 + 0.02] });
  for (const x of [-3.36, 1.66]) g.dodaj(deska(0.1, H, 0.09, 'y', 0.018), { barva: 0xd89f68, snov: 'les', na: [x, H / 2, z0 + 0.045] });
  // vrata
  g.dodaj(letev(potLoka(VRATA.x, VRATA.sirina + 0.13, -0.05, VRATA.visina + 0.065), 0.135, 0.3, false, 0.022), { barva: T, snov: 'lesk', na: [0, 0, zs] });
  g.dodaj(deska(VRATA.sirina + 0.1, 0.03, 0.34, 'x', 0.01), { barva: 0xa86b3c, snov: 'les', na: [VRATA.x, 0.004, zs] });
  // kuhinjsko okno
  const K = OKNO_KUHINJA, kr = 0.1;
  const mreza = (x: number, w: number, y0: number, vrh: number): Gradnik => {
    const q = new Gradnik();
    q.dodaj(letev(potLoka(0, w + kr - 0.03, y0 + kr / 2 - 0.02, vrh + kr / 2 - 0.02), kr, 0.24, true, 0.02), { barva: T, snov: 'lesk' });
    q.dodaj(kvader(w, 0.045, 0.05, 0.01), { barva: T, snov: 'lesk', na: [0, y0 + (vrh - y0) * 0.6, 0.02] }).dodaj(kvader(0.045, vrh - y0, 0.05, 0.01), { barva: T, snov: 'lesk', na: [0, (y0 + vrh) / 2, 0.02] });
    void x; return q;
  };
  g.vkljuci(mreza(K.x, K.sirina, K.y0, K.vrh), [K.x, 0, z1 + 0.07], [0, Math.PI, 0]);
  g.dodaj(deska(1.24, 0.045, 0.21, 'x', 0.014), { barva: 0xcf935a, snov: 'les', na: [K.x, K.y0 - 0.03, z1 - 0.085] });
  const O = OKNO_OKRAS;
  g.vkljuci(mreza(0, O.sirina, O.y0, O.vrh), [x0 - 0.07, 0, O.z], [0, Math.PI / 2, 0]);
  g.dodaj(deska(1.3, 0.045, 0.15, 'x', 0.014), { barva: 0xcf935a, snov: 'les', na: [x0 + 0.055, O.y0 - 0.03, O.z], kot: [0, Math.PI / 2, 0] });
  // letve ob tleh, pod stropom in na meji
  const L = 0xd2975f;
  for (const [a, b] of [[-4, VRATA.x - 0.62], [VRATA.x + 0.62, 4]] as T2[]) g.dodaj(deska(b - a, 0.11, 0.03, 'x', 0.01), { barva: L, snov: 'les', na: [(a + b) / 2, 0.055, z0 + 0.015] });
  g.dodaj(deska(x1 - x0, 0.11, 0.03, 'x', 0.01), { barva: L, snov: 'les', na: [0, 0.055, z1 - 0.015] });
  for (const x of [x0 + 0.015, x1 - 0.015]) g.dodaj(deska(0.03, 0.11, z1 - z0, 'z', 0.01), { barva: L, snov: 'les', na: [x, 0.055, (z0 + z1) / 2] });
  for (const s of [-1, 1]) {
    const x = s < 0 ? x0 : x1, dg = MEJA_Z - z0;
    g.dodaj(deska(0.045, 0.05, dg, 'z', 0.012), { barva: L, snov: 'les', na: [x - s * 0.02, 0.885, z0 + dg / 2] });
    g.dodaj(deska(0.1, H, 0.12, 'y', 0.02), { barva: 0xd89f68, snov: 'les', na: [x - s * 0.045, H / 2, MEJA_Z] });
    for (const z of [z0 + 0.05, z1 - 0.05]) g.dodaj(deska(0.09, H, 0.09, 'y', 0.018), { barva: 0xd89f68, snov: 'les', na: [x - s * 0.045, H / 2, z] });
    g.dodaj(deska(0.05, 0.07, z1 - z0, 'z', 0.012), { barva: 0xcb8f58, snov: 'les', na: [x - s * 0.025, H - 0.035, (z0 + z1) / 2] });
  }
  for (const s of [-1, 1]) g.dodaj(deska(x1 - x0, 0.07, 0.05, 'x', 0.012), { barva: 0xcb8f58, snov: 'les', na: [0, H - 0.035, s < 0 ? z0 + 0.025 : z1 - 0.025] });
  // prag med lesom in ploščicami
  g.dodaj(deska(1.25, 0.012, 0.05, 'x', 0.005), { barva: 0xbd804c, snov: 'les', na: [-3.375, 0.006, -0.533] });
  g.dodaj(deska(2.65, 0.012, 0.05, 'x', 0.005), { barva: 0xbd804c, snov: 'les', na: [2.675, 0.006, -0.533] });
}

/** Krilo vrat; tečaj v izhodišču, krilo sega proti -x. Lice proti sobi (+z). */
export function krilo(): Gradnik {
  const g = new Gradnik(), w = VRATA.sirina - 0.02, h = VRATA.visina - 0.012, cx = -w / 2, T = 0x2f867a, r = 0.11;
  g.dodaj(letev(potLoka(cx, w - r, r / 2 + 0.012, h - r / 2), r, 0.05, true, 0.012), { barva: T, snov: 'lesk' });
  g.dodaj(kvader(w - r, 0.8, 0.034, 0.008), { barva: odtenek(T, 0.92), snov: 'lesk', na: [cx, 0.46, 0] });
  g.dodaj(kvader(w - r, 0.1, 0.05, 0.012), { barva: T, snov: 'lesk', na: [cx, 0.9, 0] });
  g.dodaj(kvader(0.07, 0.8, 0.05, 0.012), { barva: T, snov: 'lesk', na: [cx, 0.46, 0] });
  for (const s of [-1, 1]) for (const z of [-1, 1]) g.dodaj(kvader(0.27, 0.62, 0.02, 0.01), { barva: odtenek(T, 1.1), snov: 'lesk', na: [cx + s * 0.19, 0.46, z * 0.02] });
  g.dodaj(kvader(0.04, h - 0.95, 0.034, 0.008), { barva: T, snov: 'lesk', na: [cx, (h + 0.95) / 2 - 0.03, 0] });
  g.dodaj(kvader(w - r, 0.04, 0.034, 0.008), { barva: T, snov: 'lesk', na: [cx, 1.48, 0] });
  for (const z of [-1, 1]) g.dodaj(krogla(0.042, 14, 10), { barva: P.rumena, snov: 'lesk', na: [-w + 0.055, 0.98, z * 0.065] }).dodaj(valj(0.017, 0.03, 0.05, 12), { barva: P.rumenaTemna, snov: 'lesk', na: [-w + 0.055, 0.98, z * 0.035], kot: [Math.PI / 2, 0, 0] });
  for (const y of [0.35, 1.5]) g.dodaj(valj(0.012, 0.012, 0.1, 8), { barva: P.medenina, snov: 'lesk', na: [0, y, 0.025] });
  return g;
}
/** Zvonček nad vrati; vrtišče v izhodišču. */
export function zvoncek(): Gradnik {
  const g = new Gradnik();
  g.dodaj(vrtenina([[0.048, -0.085], [0.05, -0.08], [0.036, -0.055], [0.027, -0.025], [0.012, -0.008], [0, -0.006]], 16), { barva: P.medenina, snov: 'lesk' });
  g.dodaj(vrtenina([[0, -0.02], [0.03, -0.055], [0.046, -0.084]], 16), { barva: 0x7a5418, snov: 'lesk' });
  g.dodaj(krogla(0.013, 8, 6), { barva: P.rumenaTemna, snov: 'lesk', na: [0, -0.088, 0] });
  g.dodaj(kvader(0.022, 0.014, 0.022, 0.004), { barva: P.koralna, snov: 'lesk' });
  return g;
}
/** Spredaj in zadaj zunanje lice sledi odprtinam, zato uporabi isti razrez. */
export function lupinaZOkni(): BufferGeometry {
  const k = new Kup(), { x0, x1, z0, z1, visina: H } = SOBA, uv = uvCelice('omet'), f = (): Vzorec => ({ uv, barva: 0xffe6ca });
  const zrc = (l: Luknja[], W: number): Luknja[] => l.map((q) => ({ ...q, x: W - q.x }));
  stena(k, [x1, 0, z0 - 0.2], [-1, 0, 0], [0, 0, -1], 8, H, 20, 6, zrc(LUKNJE.spredaj, 8), f);
  stena(k, [x0, 0, z1 + 0.2], [1, 0, 0], [0, 0, 1], 8, H, 20, 6, zrc(LUKNJE.zadaj, 8), f);
  stena(k, [x0 - 0.2, 0, z0], [0, 0, 1], [-1, 0, 0], 6, H, 15, 6, zrc(LUKNJE.levo, 6), f);
  stena(k, [x1 + 0.2, 0, z1], [0, 0, -1], [1, 0, 0], 6, H, 15, 6, [], f);
  // vrh zidu
  const lista: [number, number, number, number][] = [[x0 - 0.2, x1 + 0.2, z0 - 0.2, z0], [x0 - 0.2, x1 + 0.2, z1, z1 + 0.2], [x0 - 0.2, x0, z0, z1], [x1, x1 + 0.2, z0, z1]];
  for (const [a, b, c, d] of lista) k.stiri([a, H, d], [b, H, d], [b, H, c], [a, H, c], [0, 1, 0], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], 0xdba26a);
  return k.geometrija();
}
