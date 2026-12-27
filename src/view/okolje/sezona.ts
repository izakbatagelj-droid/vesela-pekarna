/** Okraski poglavij v prostoru (okna, okenska polica, vrata) in podobe svetlobe. */
import { OKNA, SOBA, VRATA } from '../../data/postavitev';
import { cev, krogla, obroc, valj, vrtenina, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { mulberry } from '../kit/snovi';
import { JUTRO, type PodobaSvetlobe } from '../kit/svetloba';
import { uvCelice } from './atlas';
import { kvader, letev, mesaj, odtenek, potLoka, type T2 } from './pomoc';
import { list, nalepka, rastlina, Zbir } from './rastline';
import { OKNO } from './soba';
import type { Poglavje } from './ulica';

export const PODOBE: Record<Poglavje, PodobaSvetlobe> = {
  1: { ...JUTRO, nebo: 0xfffefb, tla: 0xf6e8d4, odsevSpodaj: 0xe6d3ba, mocNeba: 1.6 },
  2: { ...JUTRO, sonce: 0xfff4e0, mocSonca: 2.15, smer: [-1.8, 5.4, 1.8], nebo: 0xfefef8, tla: 0xf2e8cc, odsevSpodaj: 0xe0d2b4, mocNeba: 1.6 },
  3: { sonce: 0xffe8cc, mocSonca: 1.7, smer: [-1.4, 5.6, 1.2], nebo: 0xfff6ea, tla: 0xeed2b6, mocNeba: 1.45, odsevZgoraj: 0xfff0dc, odsevSredina: 0xf3dcc0, odsevSpodaj: 0xd8b698, mocOdseva: 0.48, osvetlitev: 0.98 },
  4: { ...JUTRO, sonce: 0xfffaf0, mocSonca: 2.2, smer: [-2.2, 5.4, 1.8], nebo: 0xf6fcff, tla: 0xf6ead8, odsevSpodaj: 0xe6d6c0, mocNeba: 1.55, odsevSredina: 0xf0f0ea, osvetlitev: 1.02 },
  5: { sonce: 0xffe8cc, mocSonca: 1.85, smer: [-2.6, 4.8, 1.5], nebo: 0xfff2ea, tla: 0xf0d4bc, mocNeba: 1.5, odsevZgoraj: 0xffece4, odsevSredina: 0xf7dece, odsevSpodaj: 0xdcb8a0, mocOdseva: 0.5, osvetlitev: 1.0 },
};
/** Barva in moč lis: okna (sonce) ter krogi luči (večer). */
export const LISE: Record<Poglavje, { okna: number; luci: number; barva: number }> = {
  1: { okna: 0.034, luci: 0.01, barva: 0xffe0b4 }, 2: { okna: 0.034, luci: 0.01, barva: 0xffe6c0 }, 3: { okna: 0.0, luci: 0.085, barva: 0xffc27c }, 4: { okna: 0.036, luci: 0.01, barva: 0xffefd4 }, 5: { okna: 0.045, luci: 0.06, barva: 0xffb070 },
};

const POLICA_Y = 0.887, PZ = SOBA.z0 + 0.09;

function vrc(z: Zbir, x: number, r: number, h: number, barva: number, znak: boolean, na: V3 = [x, POLICA_Y, PZ]): void {
  z.g.dodaj(vrtenina([[0, 0], [r * 0.75, 0], [r, h * 0.3], [r * 0.96, h * 0.5], [r * 0.66, h * 0.82], [r * 0.74, h], [r * 0.66, h], [r * 0.58, h * 0.82], [0, h * 0.7]], 18), { barva, snov: 'lesk', na, dno: 0.15 });
  z.g.dodaj(obroc(h * 0.24, r * 0.12, 14, 7), { barva, snov: 'lesk', na: [na[0] + r * 1.02, na[1] + h * 0.56, na[2]], merilo: [0.75, 1, 1] });
  if (znak) nalepka(z.a, 'znak', [na[0], na[1] + h * 0.36, na[2] + r * 0.995], 0, r * 0.48, r, true);
}
function pentlja(z: Zbir, na: V3, v: number, b: number): void {
  for (const s of [-1, 1]) {
    z.g.dodaj(krogla(v, 12, 8), { barva: b, na: [na[0] + s * v * 0.95, na[1] + v * 0.18, na[2]], merilo: [1, 0.62, 0.42], kot: [0, 0, s * 0.35] }); z.g.dodaj(krogla(v * 0.5, 8, 6), { barva: odtenek(b, 0.72), na: [na[0] + s * v * 1.15, na[1] + v * 0.2, na[2] + v * 0.22], merilo: [1, 0.55, 0.5], kot: [0, 0, s * 0.35] });
    z.g.dodaj(kvader(v * 0.55, v * 2.0, v * 0.12, v * 0.05), { barva: odtenek(b, 0.94), na: [na[0] + s * v * 0.5, na[1] - v * 1.0, na[2] - 0.004], kot: [0, 0, s * 0.35] });
  }
  z.g.dodaj(krogla(v * 0.34, 10, 8), { barva: odtenek(b, 1.05), na, merilo: [1, 1, 0.8] });
}
/** Smrekova veja po poti z lučkami. */
function smrecje(z: Zbir, pot: (f: number) => V3, dol: number, seme: number, debel = 0.085, lucka = 0.13): void {
  const q = mulberry(seme), n = Math.round(dol / 0.026);
  for (let i = 0; i < n; i++) {
    const f = (i + q() * 0.5) / n, p = pot(f), e = pot(Math.min(1, f + 0.02)), tx = e[0] - p[0], ty = e[1] - p[1], tl = Math.hypot(tx, ty) || 1;
    for (let k = 0; k < 3; k++) { const a = i * 1.3 + k * 2.1, c = Math.cos(a), s = Math.sin(a); list(z.l, 'ozek', p, [(tx / tl) * 0.55 - (ty / tl) * c, (ty / tl) * 0.55 + (tx / tl) * c, Math.max(-0.1, s) * 0.9], [0, 0.4, 1], debel * (0.8 + q() * 0.5), mesaj(0x1f5a35, 0x4f9448, q()), mesaj(0x2f7a44, 0x7fb860, q()), 0.3, 0, 0, false); }
  }
  for (let i = 0; i < dol / lucka; i++) { const p = pot((i + 0.5) / (dol / lucka)); z.g.dodaj(krogla(0.017, 8, 6), { barva: 0xffe6a0, snov: 'sij', na: [p[0], p[1] + (i % 2 ? 0.025 : -0.03), p[2] + 0.06] }); }
}
function storz(z: Zbir, na: V3, r: number): void {
  for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) { const a = k * 0.8976 + i * 0.45, R = r * Math.sin(((i + 0.8) / 5.4) * Math.PI) * 0.9; z.g.dodaj(krogla(r * 0.32, 5, 4), { barva: i % 2 ? 0x8a5632 : 0x6f4226, na: [na[0] + Math.cos(a) * R, na[1] + r * 0.25 + i * r * 0.4, na[2] + Math.sin(a) * R], merilo: [1, 0.55, 1] }); }
}

export function sezona(p: Poglavje): Zbir {
  const z = new Zbir(), g = z.g, zs = SOBA.z0 + 0.05;
  if (p === 1) {
    vrc(z, -1.72, 0.062, 0.15, 0xfff1da, true); rastlina(z, 'pelargonija', [-1.72, POLICA_Y + 0.12, PZ], 0.12, 3);
    g.dodaj(vrtenina([[0, 0], [0.1, 0], [0.14, 0.09], [0.13, 0.095], [0.095, 0.02], [0, 0.02]], 18), { barva: 0xc98c4e, na: [0.02, POLICA_Y, PZ] }); for (let i = 0; i < 6; i++) g.dodaj(krogla(0.043, 9, 6), { barva: odtenek(0xe0392b, 0.95 + (i % 3) * 0.06), snov: 'lesk', na: [0.02 + Math.cos(i * 1.257) * 0.065 * (i ? 1 : 0), POLICA_Y + 0.075 + (i ? 0 : 0.04), PZ + Math.sin(i * 1.257) * 0.065 * (i ? 1 : 0)] });
  } else if (p === 2) {
    vrc(z, -1.7, 0.072, 0.18, 0xfff6e6, true); rastlina(z, 'marjetica', [-1.7, POLICA_Y + 0.14, PZ], 0.15, 3);
    vrc(z, 0.02, 0.05, 0.12, P.rumena, false); rastlina(z, 'marjetica', [0.02, POLICA_Y + 0.09, PZ], 0.1, 5);
    const B = [P.koralna, P.rumena, P.turkizna, 0xf7913d, 0x6f9fd8, 0xa978cf]; // zastavice pod prvim tramom
    for (let r = 0; r < 3; r++) { const xa = -3.3 + r * 1.65; g.dodaj(cev(Array.from({ length: 9 }, (_, i): V3 => { const f = i / 8; return [xa + f * 1.65, 2.812 - 0.64 * f * (1 - f), zs + 0.102]; }), 0.006, 14, 4), { barva: 0xfff3dc }); // vrvica
      for (let i = 0; i < 8; i++) { const f = (i + 0.5) / 8, x = xa + f * 1.65, y = 2.78 - 0.16 * 4 * f * (1 - f) + 0.03, k = (z.l.p.length / 3), c = B[(i + r) % 6]!; list(z.l, 'srce', [x, y, zs + 0.1], [0, -1, 0], [0, 0, 1], 0.0001, c); void k; const v: V3[] = [[x - 0.075, y + (0.5 - f) * -0.1, zs + 0.1], [x + 0.075, y - (0.5 - f) * -0.1, zs + 0.1], [x, y - 0.17, zs + 0.11]]; z.l.stiri(v[2]!, v[1]!, [x, y, zs + 0.1], v[0]!, [0, 0, 1], [[0, 0], [0, 0], [0, 0], [0, 0]], c); } }
  } else if (p === 3) {
    const b = OKNA.map((o) => o.x), y0 = 2.56;
    const vrv = (xa: number, xb: number, ya: number, yb: number, s: number, seme: number): void => smrecje(z, (f) => [xa + (xb - xa) * f, ya + (yb - ya) * f - s * 4 * f * (1 - f), zs + 0.02], Math.abs(xb - xa) * 1.08, seme);
    vrv(b[0]!, b[1]!, y0, y0, 0.17, 1); vrv(b[1]!, b[2]!, y0, y0, 0.17, 2); vrv(-3.4, b[0]!, y0 - 0.02, y0, 0.12, 3); vrv(b[2]!, 1.72, y0, y0 - 0.02, 0.12, 4);
    for (const x of b) pentlja(z, [x, y0 + 0.015, zs + 0.09], 0.082, 0xd92f2a);
    smrecje(z, (f) => [VRATA.x + Math.cos(f * 6.283) * 0.0001, 0, 0], 0.02, 1, 0.001, 99); // drži vrstni red semen
    // luč s svečo, storži, bodika
    const lx = -1.7, k = 0x3a3238; g.dodaj(kvader(0.15, 0.02, 0.15, 0.005), { barva: k, snov: 'lesk', na: [lx, POLICA_Y + 0.012, PZ] }); g.dodaj(kvader(0.15, 0.018, 0.15, 0.005), { barva: k, snov: 'lesk', na: [lx, POLICA_Y + 0.24, PZ] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.dodaj(kvader(0.014, 0.23, 0.014, 0.003), { barva: k, snov: 'lesk', na: [lx + sx * 0.065, POLICA_Y + 0.125, PZ + sz * 0.065] });
    g.dodaj(kvader(0.108, 0.2, 0.108, 0.003), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(0xffc45a).lerp({ r: 1, g: 0.35, b: 0.06 } as never, Math.max(0, y * 4)); }, snov: 'sij', na: [lx, POLICA_Y + 0.125, PZ] });
    for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.571; g.dodaj(kvader(0.018, 0.045, 0.006, 0.002), { barva: 0xfff7d0, snov: 'sij', na: [lx + Math.cos(a) * 0.018, POLICA_Y + 0.12 + Math.sin(a) * 0.018, PZ + 0.056], kot: [0, 0, a - 1.571] }); }
    g.dodaj(vrtenina([[0.1, 0.25], [0.06, 0.3], [0.03, 0.33], [0, 0.34]], 4), { barva: k, snov: 'lesk', na: [lx, POLICA_Y, PZ], kot: [0, Math.PI / 4, 0] }).dodaj(obroc(0.03, 0.006, 14, 6), { barva: k, snov: 'lesk', na: [lx, POLICA_Y + 0.365, PZ] });
    storz(z, [lx - 0.17, POLICA_Y, PZ + 0.02], 0.055); storz(z, [lx + 0.18, POLICA_Y, PZ + 0.01], 0.06); storz(z, [0.1, POLICA_Y, PZ], 0.055);
    for (const x of [0.0, 1.35, -3.1]) { for (let i = 0; i < 7; i++) { const a = i * 0.9; list(z.l, 'oval', [x, POLICA_Y + 0.02, PZ], [Math.cos(a), 0.3, Math.sin(a)], [0, 1, 0], 0.11, 0x2f7a3c, 0x5aa552); } for (let i = 0; i < 4; i++) g.dodaj(krogla(0.02, 8, 6), { barva: 0xd9271f, snov: 'lesk', na: [x + Math.cos(i * 1.7) * 0.025, POLICA_Y + 0.05, PZ + 0.03 + Math.sin(i * 1.7) * 0.025] }); }
  } else if (p === 4) {
    const [u0, v0, u1, v1] = uvCelice('porcelan'), w = 0.18; for (let i = 0; i < 27; i++) for (let j = 0; j < 4; j++) { const x = -3.28 + i * w, y = 0.115 + j * w * 0.94; z.a.stiri([x, y, SOBA.z0 + 0.012], [x + w, y, SOBA.z0 + 0.012], [x + w, y + w * 0.94, SOBA.z0 + 0.012], [x, y + w * 0.94, SOBA.z0 + 0.012], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], odtenek(0xffffff, 0.94 + ((i * 7 + j * 3) % 5) * 0.015)); }
    // skleda limon, školjke, vrč
    g.dodaj(vrtenina([[0, 0], [0.06, 0], [0.07, 0.015], [0.13, 0.085], [0.122, 0.09], [0.06, 0.03], [0, 0.03]], 20), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(y > 0.05 && y < 0.075 ? 0x3f74c4 : 0xf7f8fa); }, snov: 'lesk', na: [-1.7, POLICA_Y, PZ] });
    for (let i = 0; i < 6; i++) g.dodaj(krogla(0.042, 9, 6), { barva: odtenek(0xffd22e, 0.95 + (i % 3) * 0.05), snov: 'lesk', na: [-1.7 + (i ? Math.cos(i * 1.257) * 0.06 : 0), POLICA_Y + (i ? 0.085 : 0.13), PZ + (i ? Math.sin(i * 1.257) * 0.06 : 0)], merilo: [1.3, 0.95, 0.95], kot: [0, i, 0.3] }); for (let i = 0; i < 4; i++) list(z.l, 'oval', [-1.7, POLICA_Y + 0.13, PZ + 0.02], [Math.cos(i * 1.7), 0.35, Math.sin(i * 1.7)], [0, 1, 0], 0.1, 0x4f9a35, 0x86c050);
    for (const [x, r] of [[0.02, 0.05], [0.16, 0.034], [1.45, 0.045]] as const) for (let i = 0; i < 6; i++) g.dodaj(krogla(r * (1 - i * 0.15), 12, 8), { barva: i % 2 ? 0xf3cdae : 0xfde8d2, na: [x + i * r * 0.42, POLICA_Y + r * (0.95 - i * 0.13), PZ + 0.02], merilo: [0.5, 1, 1] });
    vrc(z, -3.05, 0.06, 0.16, 0x4f86d0, false); rastlina(z, 'hortenzija', [-3.05, POLICA_Y + 0.12, PZ], 0.12, 5, 0xa9a0ec);
  } else {
    const M = 0xe8bd62, zz = SOBA.z0 + 0.052;
    for (const o of OKNA) { for (const [d, w] of [[0.055, 0.014], [0.16, 0.02]] as const) g.dodaj(letev(potLoka(o.x, OKNO.sirina + d * 2, OKNO.y0 + 0.06, OKNO.vrh + d, 0, 22), w, 0.02, false, 0.005), { barva: M, snov: 'lesk', na: [0, 0, zz] }); }
    const pah = (x: number, y: number, v: number, ob: number, dz = 0): void => { for (let i = -2; i <= 2; i++) g.dodaj(kvader(v * 0.2, v * (1 - Math.abs(i) * 0.12), 0.018, 0.006), { barva: i % 2 ? odtenek(M, 0.88) : odtenek(M, 1.12), snov: 'lesk', na: [x + Math.sin(i * 0.42) * v * 0.55, y + ob * Math.cos(i * 0.42) * v * 0.55, zz + dz + 0.006 + (i % 2 ? 0 : 0.004)], kot: [0, 0, -ob * i * 0.42] }); g.dodaj(krogla(v * 0.17, 10, 8), { barva: M, snov: 'lesk', na: [x, y, zz + dz + 0.015], merilo: [1, 1, 0.6] }); };
    for (const x of [-3.4, -1.7, 0, 1.7]) { pah(x, 2.4, 0.3, 1, x === -3.4 || x === 1.7 ? 0.046 : 0); // zunanja dva sta pred lesenima stebroma
      for (const s of [-1, 1]) g.dodaj(kvader(0.012, 1.42, 0.014, 0.004), { barva: M, snov: 'lesk', na: [x + s * 0.028, 1.6, zz] }); }
    g.dodaj(kvader(5.3, 0.022, 0.03, 0.006), { barva: M, snov: 'lesk', na: [-0.85, 2.79, zz - 0.02] }); g.dodaj(kvader(5.3, 0.012, 0.03, 0.004), { barva: M, snov: 'lesk', na: [-0.85, 2.745, zz - 0.02] }); pah(VRATA.x, 2.24, 0.2, 1);
    for (const x of [-3.4, 1.7]) { // stenski svetilki
      const y = 2.1, d = zz + 0.12; g.dodaj(kvader(0.07, 0.34, 0.03, 0.01), { barva: M, snov: 'lesk', na: [x, y, zz + 0.02] }).dodaj(kvader(0.03, 0.03, 0.1, 0.006), { barva: M, snov: 'lesk', na: [x, y + 0.1, zz + 0.07] });
      ([[0.072, 0.1, 0.09], [0.056, 0.12, -0.02], [0.036, 0.1, -0.125]] as const).forEach(([r, h, dy]) => { g.dodaj(valj(r, r, h, 8), { barva: 0xffe7b0, snov: 'sij', na: [x, y + dy, d] }); g.dodaj(valj(r + 0.008, r + 0.008, 0.012, 8), { barva: M, snov: 'lesk', na: [x, y + dy + h / 2, d] }); for (let i = 0; i < 8; i++) { const a = i * 0.785; g.dodaj(valj(0.0035, 0.0035, h, 4), { barva: M, snov: 'lesk', na: [x + Math.cos(a) * r, y + dy, d + Math.sin(a) * r] }); } });
      g.dodaj(vrtenina([[0, -0.21], [0.02, -0.19], [0.012, -0.175]], 8), { barva: M, snov: 'lesk', na: [x, y, d] });
    }
    g.dodaj(vrtenina([[0, 0], [0.05, 0], [0.045, 0.02], [0.075, 0.1], [0.06, 0.17], [0.045, 0.19], [0.055, 0.21], [0.04, 0.2], [0, 0.17]], 18), { barva: (x, _y, zq, _a, _b, _c, c) => { c.set(0xfff3e2).multiplyScalar(0.93 + 0.07 * Math.cos(Math.atan2(zq, x) * 9)); }, snov: 'lesk', na: [-1.7, POLICA_Y, PZ] }); rastlina(z, 'hortenzija', [-1.7, POLICA_Y + 0.17, PZ], 0.17, 8);
    vrc(z, 0.02, 0.05, 0.12, M, false); rastlina(z, 'pelargonija', [0.02, POLICA_Y + 0.09, PZ], 0.1, 9, 0xf9d9e4);
  }
  return z;
}
void ({} as T2);
