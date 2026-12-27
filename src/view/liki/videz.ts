import { Vector3, type BufferGeometry } from 'three';
import { zaobljena, type V3 } from '../kit/geo';
import { enakomerno, glad, krivulja, kupola, mreza, plosca, polni, pramen, Sestava, zmes, type BarvaTocke } from './gradnja';
import { Lobanja, zgradiObraz, type OblikaGlave, type OpisObraza } from './obraz';
import { cvet, Glava, kapa, KROGLA, odtenek, Trup, znak, type MereTrupa } from './oblacila';

export type LikId = 'marica' | 'vid' | 'ana' | 'oskar' | 'pika' | 'brin' | 'maja' | 'nika' | 'tim' | 'ela' | 'zala' | 'vinko' | 'neza' | 'jaka' | 'sara';
export const LIKI: readonly LikId[] = ['marica', 'vid', 'ana', 'oskar', 'pika', 'brin', 'maja', 'nika', 'tim', 'ela', 'zala', 'vinko', 'neza', 'jaka', 'sara'];

const KOZA = {
  svetla: { osnova: 0xffc79c, nos: 0xf8a078, lica: 0xf98a6a, uho: 0xf19a70 },
  medena: { osnova: 0xf4b27a, nos: 0xea935e, lica: 0xf08258, uho: 0xdd8450 },
  temna: { osnova: 0xb5663e, nos: 0xc26c44, lica: 0xc95a3c, uho: 0x96502f },
  rjava: { osnova: 0xa45b38, nos: 0xb4623d, lica: 0xbd5437, uho: 0x86452a },
} as const;

interface Okoncina {
  /** Barva rokava po dolžini roke 0 (rama) … 1 (zapestje). */
  rokav: number | ((t: number) => number); manseta?: number; /** Do kod sega rokav (kratek = 0.5). */ rokavDo?: number; polnost?: number;
  hlace: number; cevlji: number; podplat?: number; gola?: boolean;
}
export interface Opis {
  koza: (typeof KOZA)[keyof typeof KOZA]; lobanja?: Partial<OblikaGlave>; obraz: OpisObraza; /** odprtost ust pri nasmehu */ odprta?: number;
  trup: MereTrupa; velikostGlave: number; nagib?: number; udi: Okoncina;
  /** Mirovna drža dlani v prostoru trupa, delež [x v širini w, t po trupu, z]. Leva je pri +x. */
  levo?: V3; desno?: V3; /** roka, ki maha: 1 = +x */ mahaj?: 1 | -1;
  glava(g: Glava): void; oblacila(t: Trup): void;
  /** Predmet v desnici (Oskarjeva beležka). */ vDesni?(s: Sestava): void;
}

const ODR: MereTrupa = { hem: 0.32, vrat: 0.97, w: 1.08 }, OTR: MereTrupa = { hem: 0.24, vrat: 0.71, w: 0.9 };
const SIVI = 0xe9e0dc, RJAVI = 0x6b3b22, KOSTANJ = 0x5a2f22, CRNI = 0x3a2f30, RYZI = 0xc9541c;
/** Lasje: svetlejši vrh, temnejši spodaj in rahli prameni. */
const las = (hex: number, temno?: number): BarvaTocke => (p, n, c) => { c.set(hex); const t = temno ?? 0; zmes(c, t || 0x1a0d08, (t ? 0.55 : 0.22) * (1 - glad(-0.2, 0.18, p.y)) + (t ? 0 : 0.08) * Math.max(0, -n.y)); };
const NAZAJ: [number, number][] = [[-20, 80], [-42, 104], [-90, 126], [-138, 104], [-160, 80]];

const priponka = (g: Glava, barva: number): void => { g.s.par(KROGLA(10, 7), { na: [g.L.o.rx + 0.034, -0.104, 0.004], merilo: 0.0155, barva, vlakno: 0 }); };

export const OPISI: Record<LikId, Opis> = {
  /* ---------------- 1. vrsta ---------------- */
  marica: {
    koza: KOZA.svetla, lobanja: { rx: 0.185, lica: 0.07 }, obraz: { obrvi: { barva: 0xf3ece6, r: 0.0085, l: 0.022, y: 0.068, lok: 0.008 } }, odprta: 0.85, nagib: 0.09,
    trup: { hem: 0.3, vrat: 0.9, w: 1.2, trebuh: 0.03 }, velikostGlave: 1.3, udi: { rokav: 0xd9433f, hlace: 0xe9c9a2, cevlji: 0x5a3426 },
    levo: [0.62, 0.42, 0.27], desno: [-0.62, 0.42, 0.27],
    glava(g) {
      const b = las(SIVI, 0xc4b2ae);
      g.lasisce(b, [[90, 50], [50, 50], [130, 50], [10, 64], [170, 64], ...NAZAJ], { debelina: 0.03 });
      g.koziNaObraz();
      g.koder(-4, 58, [0.082, 0.05, 0.05], b, { zunaj: 0.012, st: 12, vr: 4 });
      for (const s of [-1, 1]) {
        g.koder(s * 38, 47, [0.072, 0.052, 0.05], b, { zunaj: 0.012, zasuk: -s * 0.75, st: 12, vr: 4 });
        g.koder(s * 72, 22, [0.062, 0.07, 0.056], b, { zunaj: 0.014, st: 12, vr: 4 });
        g.koder(s * 100, -8, [0.06, 0.07, 0.062], b, { zunaj: 0.022, st: 12, vr: 4 });
        g.koder(s * 125, -34, [0.066, 0.066, 0.05], b, { zunaj: 0.012, st: 10 });
        g.koder(s * 112, 42, [0.09, 0.075, 0.04], b, { zunaj: 0.012, vr: 3 });
        g.koder(s * 152, 2, [0.085, 0.09, 0.04], b, { zunaj: 0.012, vr: 3 });
      }
      g.kepa([0, 0.255, -0.03], [0, 1, 0.35], [0.052, 0.062, 0.062], b, { st: 12, do: 2.1 });
      for (const s of [-1, 1]) g.kepa([s * 0.045, 0.245, -0.035], [s * 0.9, 0.7, 0.1], [0.055, 0.06, 0.045], b, { st: 12, do: 2 });
      g.kepa([0, 0.24, -0.085], [0, 0.6, -1], [0.07, 0.05, 0.04], b, { st: 12, do: 2 });
      g.ocala(0x7d1f38, { r: 0.054, x: 0.071 });
    },
    oblacila(t) {
      const R = 0xd9433f, k = 0.27;
      const koti = [-Math.PI, ...enakomerno(8, -2.8, -k - 0.16), -k, -k + 0.012, 0, k - 0.012, k, ...enakomerno(8, k + 0.16, 2.8), Math.PI];
      t.krilo(0xead0ae, 0.17, 0.24, { od: 0.1, zgoraj: -0.022 });
      t.plasc(undefined, { koti, odmik: (a) => (Math.abs(a) < k - 0.005 ? -0.012 : 0.004), celica: (a) => (Math.abs(a) < k ? 0xf3e2c4 : Math.abs(a) < k + 0.16 ? 0xd13d3a : R) });
      const z = 0x7dba93;
      t.obroc(odtenek(z, 0x4f9472, 0.93, 1.03), { t: 0.965, r: 0.135, deb: 0.055, visok: 0.9, val: 0.08, nagib: -0.012 });
      t.s.dodaj(pramen([[0.0, t.y(0.86), 0.2], [0.06, t.y(0.93), 0.2], [0.14, t.y(1.0), 0.13]], (q) => 0.04 + 0.018 * Math.sin(q * 3), { seg: 6, rad: 10, splosc: 0.7, ven: [0, 0.3, 1] }), { barva: z });
      t.trak([[0.02, 0.86], [0.045, 0.74], [0.05, 0.55]], 0.04, z, { odmik: 0.026, deb: 0.014, seg: 5 });
      t.trak([[0.05, 0.88], [0.1, 0.76], [0.12, 0.62]], 0.04, 0x74b28a, { odmik: 0.016, deb: 0.014, seg: 5 });
    },
  },
  vid: {
    koza: KOZA.temna, lobanja: { rx: 0.17, lica: 0.02 }, obraz: { obrvi: { barva: 0x33201c, r: 0.0095, l: 0.021, y: 0.07, lok: 0.006 } }, nagib: -0.03,
    trup: { ...ODR, hem: 0.36, w: 1.02 }, velikostGlave: 1.28, udi: { rokav: 0xe0980f, manseta: 0xd68c0c, hlace: 0x35507c, cevlji: 0xf0e0c4 },
    levo: [0.42, 0.52, 0.225], mahaj: -1,
    glava(g) {
      const b = las(0x4a2b26, 0x2b1714);
      g.lasisce(b, [[90, 53], [55, 53], [125, 53], [15, 62], [165, 62], ...NAZAJ], { debelina: 0.016 });
      g.koziNaObraz();
      const v: [number, number, number][] = [[-20, 46, 0.05], [12, 50, 0.056], [42, 44, 0.048], [-50, 40, 0.05], [70, 32, 0.05], [-78, 30, 0.052], [92, 12, 0.05], [-96, 10, 0.05], [100, -14, 0.042], [-104, -14, 0.042], [-8, 74, 0.056], [48, 68, 0.054], [-68, 66, 0.055], [110, 58, 0.055], [-125, 58, 0.055], [180, 70, 0.06], [115, 28, 0.055], [-118, 26, 0.055], [150, 38, 0.06], [-155, 38, 0.06], [150, 4, 0.06], [-150, 4, 0.06], [180, -20, 0.062], [130, -24, 0.05], [-130, -24, 0.05]];
      for (const [a, e, r] of v) g.koder(a, e, [r, r, r * 0.95], b, { zunaj: 0.006 });
    },
    oblacila(t) {
      const R = 0xe6a012;
      t.plasc(odtenek(R, 0xc67c08, 0.4, 0.75), {});
      t.obroc(0xd9910f, { t: 0.035, r: t.rx(t.y(0.04)) - 0.012, deb: 0.026, visok: 1.1, rebra: true, st: 24 });
      t.obroc(odtenek(0xe6a012, 0xb86f06, 1.02, 1.1), { t: 1.0, r: 0.084, deb: 0.031, visok: 1.4, rebra: true, st: 28 });
      const u = 0x5b3b34;
      t.trak([[0.08, 0.955], [0.115, 0.85], [0.15, 0.65], [0.175, 0.4], [0.19, 0.16]], 0.024, u, { odmik: 0.006, deb: 0.009 });
      t.trak([[0.08, 0.955], [0.09, 0.85], [0.12, 0.6], [0.17, 0.25]], 0.024, u, { odmik: 0.006, deb: 0.009, zadaj: true, seg: 6 });
      t.s.dodaj(mreza(7, 16, (i, j, v) => { const e = -Math.PI / 2 + (Math.PI * i) / 7, a = (j / 16) * 6.283185, sp = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p; v.set(sp(Math.sin(a), 0.6) * sp(Math.cos(e), 0.4) * 0.05, sp(Math.sin(e), 0.6) * 0.085, sp(Math.cos(a), 0.6) * sp(Math.cos(e), 0.4) * 0.115); }, { zapri: true }), { na: [0.245, t.y(0.02), -0.01], barva: odtenek(0x6b463c, 0x432a24, 0.32, 0.5) });
      t.s.dodaj(mreza(4, 12, (i, j, v) => { const f = (j / 12) * 3.14159, h = [0.03, 0.03, -0.05, -0.055, -0.05][i]!, r = i === 4 ? 0.9 : 1; v.set([0.0, 0.012, 0.014, 0.008, 0][i]! , (i < 2 ? 0.08 : h * Math.sin(f) + 0.03), Math.cos(f) * 0.105 * r); }, {}), { na: [0.293, t.y(0.02), -0.01], barva: 0x7a5145 });
    },
  },
  ana: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0x5a3020, r: 0.0052, y: 0.062 } }, trup: { ...ODR, w: 1.06 }, velikostGlave: 1.24, udi: { rokav: 0x4a62ad, hlace: 0xe9d3b2, cevlji: 0x7a4a34 },
    glava(g) {
      const b = las(0x74402a, 0x45211a);
      g.lasisce(b, [[72, 58], [90, 52], [130, 46], [158, 56], [40, 52], [15, 60], [178, 66], ...NAZAJ], { st: 34, vr: 9, debelina: (d) => 0.026 + 0.012 * glad(0.2, 0.9, d.y) });
      g.koziNaObraz();
      // dva zavihana boka paža in zatilje
      g.parPramenov([[0.1, 0.12, -0.075], [0.185, 0.05, -0.09], [0.24, -0.05, -0.1], [0.255, -0.14, -0.09], [0.2, -0.215, -0.07]], krivulja([[0, 0.07], [0.3, 0.085], [0.68, 0.102], [1, 0.07]]), b, { seg: 9, rad: 14, splosc: 0.95 });
      g.s.dodaj(KROGLA(18, 10), { na: [0, -0.06, -0.095], merilo: [0.25, 0.2, 0.125], barva: b, vlakno: 0.6 });
      // pramena čela
      g.pramen([[0.055, 0.176, 0.085], [-0.03, 0.155, 0.128], [-0.12, 0.085, 0.112], [-0.182, 0.02, 0.03], [-0.215, -0.04, -0.05]], krivulja([[0, 0.02], [0.35, 0.044], [0.8, 0.036], [1, 0.03]]), b, { seg: 10, rad: 9, splosc: 0.55, ven: (_t, p, n) => n.set(p.x, p.y * 0.7, p.z + 0.02) });
      g.pramen([[0.065, 0.176, 0.085], [0.12, 0.12, 0.1], [0.172, 0.05, 0.04], [0.215, -0.03, -0.05]], krivulja([[0, 0.018], [0.4, 0.036], [1, 0.024]]), b, { seg: 8, rad: 9, splosc: 0.55, ven: (_t, p, n) => n.set(p.x, p.y * 0.7, p.z + 0.02) });
    },
    oblacila(t) {
      const M = 0x4a62ad, k = 0.27;
      const koti = [-Math.PI, ...enakomerno(8, -2.8, -k - 0.14), -k, -k + 0.012, 0, k - 0.012, k, ...enakomerno(8, k + 0.14, 2.8), Math.PI];
      t.krilo(odtenek(M, 0x35478a, 0.2, 0.5), 0.22, 0.26, { od: 0.1 });
      t.plasc(undefined, { koti, odmik: (a) => (Math.abs(a) < k - 0.005 ? -0.006 : 0.006), celica: (a) => (Math.abs(a) < k ? 0xf0dab4 : M) });
      const z = odtenek(0xf6e3c2, 0xd9b98c, 0.98, 1.12);
      t.obroc(z, { t: 0.965, r: 0.128, deb: 0.054, val: 0.05 }); t.obroc(z, { t: 1.05, r: 0.118, deb: 0.042, val: -0.05, nagib: -0.006 });
      t.trak([[0, 0.9], [0, 0.7], [0, 0.42], [0, 0.22]], 0.052, 0xf3ddb8, { odmik: 0.006, deb: 0.014, seg: 6 });
    },
  },
  oskar: {
    koza: KOZA.svetla, lobanja: { rx: 0.182, lica: 0.06 }, obraz: { obrvi: { barva: 0x5a3428, r: 0.009, l: 0.022, y: 0.076, lok: 0.006 }, usta: { y: -0.122, w: 0.026 } }, nagib: 0.05,
    trup: { ...ODR, w: 1.2, trebuh: 0.035 }, velikostGlave: 1.27, udi: { rokav: 0x6d432f, manseta: 0xf3e2c4, hlace: 0x4a3a34, cevlji: 0x3a2622 },
    desno: [-0.42, 0.52, 0.32], mahaj: 1,
    glava(g) {
      const b = las(0x6b3f2c, 0x40221a);
      g.podKapo = (p) => p.y > 0.15 && p.z < 0.12;
      g.lasisce(b, [[90, 46], [50, 50], [130, 50], [12, 66], [168, 66], ...NAZAJ], { debelina: 0.014, st: 26 });
      g.koziNaObraz({ nos: [0.036, 0.029, 0.034], nosY: -0.044 });
      for (const s of [-1, 1]) {
        g.koder(s * 80, 22, [0.05, 0.04, 0.045], b, { zunaj: 0.012 }); g.koder(s * 100, 4, [0.055, 0.04, 0.06], b, { zunaj: 0.014 });
        g.koder(s * 118, -16, [0.06, 0.04, 0.055], b, { zunaj: 0.012 }); g.koder(s * 130, -36, [0.06, 0.036, 0.04], b, { zunaj: 0.01 }); g.koder(s * 160, -14, [0.08, 0.08, 0.035], b, { zunaj: 0.006 });
      }
      // baretka
      const v = 0x7c1f3a;
      g.s.dodaj(kapa([[0.17, -0.012], [0.19, -0.016], [0.225, 0.008], [0.238, 0.04], [0.215, 0.078], [0.15, 0.106], [0.07, 0.118], [0, 0.12]], { st: 22, globina: 0.95 }), { na: [-0.022, 0.125, -0.022], kot: [-0.14, 0, 0.2], barva: odtenek(v, 0x561128, 0.1, 0.22) });
      g.s.dodaj(pramen([[-0.045, 0.238, -0.03], [-0.045, 0.262, -0.026], [-0.035, 0.275, -0.026]], 0.012, { seg: 3, rad: 7 }), { barva: v });
      // brki
      g.parPramenov([[0.004, -0.083, g.L.z(0, -0.083) + 0.014], [0.036, -0.095, g.L.z(0.036, -0.095) + 0.014], [0.068, -0.088, g.L.z(0.068, -0.09) + 0.009], [0.084, -0.068, g.L.z(0.084, -0.07) + 0.006]], krivulja([[0, 0.013], [0.35, 0.0215], [0.75, 0.014], [1, 0.006]]), las(0x5e3626), { seg: 8, rad: 8, splosc: 0.75, ven: [0, 0, 1] });
      g.ocala(0x2a2a2c, { r: 0.05, x: 0.07 });
    },
    oblacila(t) {
      const J = 0x74482f, k = 0.3;
      const koti = [-Math.PI, ...enakomerno(8, -2.8, -k - 0.16), -k, -k + 0.012, 0, k - 0.012, k, ...enakomerno(8, k + 0.16, 2.8), Math.PI];
      t.plasc(undefined, { koti, vr: 10, odmik: (a) => (Math.abs(a) < k - 0.005 ? -0.014 : 0.004), vlakno: 2.2, celica: (a) => (Math.abs(a) < k ? 0xf6e6c8 : J) });
      t.obroc(0xf6e6c8, { t: 0.995, r: 0.068, deb: 0.02, visok: 1.4, st: 16 });
      rever(t, 0x74482f);
      t.gumbi(0xe6cfa4, [0.66, 0.5, 0.34], 0.011, 0, -0.012);
      t.metuljcek(0x8c2038, 0.9, 0.055);
      robec(t, 0xf3dfae, 0.125, 0.66);
    },
    vDesni(s) {
      s.dodaj(mreza(3, 4, (i, j, v) => { const f = (j / 4) * 6.283185 + 0.785, r = [0, 1, 1, 0][i]!; v.set(Math.cos(f) * r * 0.075, Math.sin(f) * r * 0.1, (i < 2 ? -1 : 1) * 0.009); }, { zapri: true }), { barva: 0xf1dfba, vlakno: 0 });
      s.dodaj(plosca(4), { na: [0, 0, 0.0055], kot: [0, 0, 0.785], merilo: [0.071, 0.071, 0.009], barva: 0xfff1d6, vlakno: 0 });
      for (let i = 0; i < 4; i++) s.dodaj(pramen([[-0.036 + i * 0.024, 0.062, 0.016], [-0.036 + i * 0.024, 0.084, 0.012], [-0.036 + i * 0.024, 0.08, -0.008]], 0.003, { seg: 3, rad: 4 }), { barva: 0x9a7a4a, vlakno: 0 });
    },
  },
  pika: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0xb84a18, r: 0.0055, l: 0.018, y: 0.064 }, pege: 0xdf8250 }, odprta: 0.9, nagib: 0.03,
    trup: { ...OTR }, velikostGlave: 1.15, udi: { rokav: 0x2f8f8c, hlace: 0xf6ead8, cevlji: 0xf2bf2a },
    glava(g) {
      const b = las(RYZI, 0x9a3710);
      g.lasisce(b, [[90, 50], [50, 50], [130, 50], [10, 64], [170, 64], ...NAZAJ], { debelina: 0.018, st: 24 });
      g.koziNaObraz();
      const v: [number, number, number, number][] = [[2, 54, 0.06, 0.01], [-34, 46, 0.056, 0.01], [44, 42, 0.052, 0.01], [-60, 26, 0.05, 0.012], [64, 20, 0.046, 0.012], [-76, 46, 0.064, 0.02], [78, 44, 0.064, 0.02], [-96, 20, 0.074, 0.05], [96, 20, 0.074, 0.05], [-106, -12, 0.08, 0.06], [106, -12, 0.08, 0.06], [-116, -42, 0.076, 0.05], [116, -42, 0.076, 0.05], [-20, 74, 0.058, 0.01], [100, 72, 0.06, 0.012], [-130, 40, 0.074, 0.02], [130, 40, 0.074, 0.02], [-138, 4, 0.078, 0.03], [138, 4, 0.078, 0.03], [180, 50, 0.08, 0.012], [180, 10, 0.084, 0.02], [-148, -34, 0.074, 0.03], [148, -34, 0.074, 0.03], [180, -32, 0.076, 0.02]];
      g.s.dodaj(KROGLA(12, 7), { na: [0, -0.02, -0.09], merilo: [0.27, 0.24, 0.13], barva: b, vlakno: 0.6 });
      for (const [a, e, r, z] of v) g.koder(a, e, [r, r * 0.94, r], b, { zunaj: z, do: z > 0.04 ? 2.3 : 1.75 });
      // kapica: papirnat stožec s pikami
      const K: V3 = [0.07, 0.178, 0.0], kot: V3 = [0.02, 0, -0.3], h = 0.19, R = 0.075;
      const c = new Sestava();
      c.dodaj(kapa([[R * 0.9, -0.004], [R, 0], [R * 0.5, h * 0.5], [0.006, h]], { st: 14 }), { barva: 0xfaebcf, vlakno: 0 });
      const pike: [number, number, number][] = [[0.1, 0.2, 0xe2553f], [-0.75, 0.32, 0x4f9ed4], [0.95, 0.36, 0x6aa03f], [0.15, 0.55, 0xc05aa8], [-0.55, 0.7, 0x4f9ed4], [-1.5, 0.14, 0xe2553f], [1.7, 0.18, 0xc05aa8], [1.0, 0.68, 0xf0b52c], [-2.4, 0.3, 0x6aa03f], [2.6, 0.45, 0x4f9ed4], [-2.0, 0.62, 0xf0b52c], [-0.35, 0.1, 0xf0b52c]];
      for (const [a, q, hex] of pike) { const r = R * (1 - q); c.dodaj(plosca(8), { na: [Math.sin(a) * r, h * q, Math.cos(a) * r], kot: [-0.37 * Math.cos(a), a, 0], merilo: [0.0135, 0.0135, 0.003], barva: hex, vlakno: 0 }); }
      c.dodaj(KROGLA(12, 8), { na: [0, h + 0.012, 0], merilo: 0.026, barva: 0xf6b81f });
      g.s.vkljuci(c.koncaj({ ao: false }), K, kot);
    },
    oblacila(t) {
      const T = 0x359a94;
      t.krilo(odtenek(T, 0x23726f, 0.17, 0.4), 0.19, 0.225, { od: 0.2, val: 0.035, st: 24 });
      t.plasc(odtenek(T, 0x2a807c, 0.35, 0.6), { od: 0.12 });
      t.bubi(0xfbeedd, { sirina: 0.105, t: 1.0 });
      t.gumbi(0xf6bf1e, [0.7, 0.48], 0.0225);
    },
  },
  /* ---------------- 2. vrsta ---------------- */
  brin: {
    koza: KOZA.svetla, lobanja: { rx: 0.185, lica: 0.04 }, odprta: 0.9, nagib: 0.05,
    obraz: { obrvi: { barva: 0xb8611c, r: 0.011, l: 0.02, y: 0.066, lok: 0.006, x: 0.07 }, oci: { x: 0.06, y: 0, hx: 0.0165, hy: 0.0305 }, usta: { y: -0.098, w: 0.043, povrsina: new Lobanja({ rx: 0.205, gor: 0.2, dol: 0.235, rz: 0.198, lica: 0.1 }) } },
    trup: { ...ODR, w: 1.4, trebuh: 0.05, vrat: 0.95 }, velikostGlave: 1.3, udi: { rokav: (t) => (Math.floor(t * 7.99) % 2 ? 0x7d2430 : 0xd93a2b), manseta: 0xc9322a, hlace: 0x3e5680, cevlji: 0x6a432c, polnost: 1.12 },
    glava(g) {
      const b: BarvaTocke = (p, _n, c) => { c.set(0xdf7d1c); zmes(c, 0xa84f0e, 0.6 * (1 - glad(-0.24, -0.06, p.y))); };
      g.podKapo = (p) => p.y > 0.13;
      g.lasisce(b, [[90, 40], [30, 60], [150, 60], [0, 66], [180, 66], ...NAZAJ], { debelina: 0.012, st: 24, vr: 6 });
      g.koziNaObraz({ nos: [0.04, 0.032, 0.036], nosY: -0.034, uhoY: -0.04 });
      // brada: del večje lobanje pod črto lic
      const B = new Lobanja({ rx: 0.203, gor: 0.2, dol: 0.232, rz: 0.186, lica: 0.1 }), d = new Vector3();
      const vrh = krivulja([[-1.75, 0.1], [-1.25, 0.06], [-0.9, -0.035], [-0.5, -0.05], [0, -0.06], [0.5, -0.05], [0.9, -0.035], [1.25, 0.06], [1.75, 0.1]]);
      const N = 30;
      g.s.dodaj(mreza(9, N, (i, j, v) => {
        const a = -2.2 + (4.4 * j) / N, y0 = vrh(a) / (vrh(a) > 0 ? 0.2 : 0.232), e0 = Math.asin(Math.max(-0.99, Math.min(0.99, y0))), t = Math.max(0, i - 1) / 8, e = e0 + (-Math.PI / 2 - e0) * (1 - Math.pow(1 - t, 1.0));
        d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
        B.tocka(d, v, i === 0 ? -0.045 : (j % 3 === 0 ? -0.0035 : 0) - (i === 1 ? 0.008 : 0));
      }, { obrni: true }), { barva: b, vlakno: 1 });
      g.parPramenov([[0.0, -0.066, B.z(0, -0.066) + 0.008], [0.045, -0.078, B.z(0.045, -0.078) + 0.012], [0.088, -0.066, B.z(0.088, -0.066) + 0.006], [0.112, -0.046, B.z(0.11, -0.05) + 0.0]], krivulja([[0, 0.016], [0.45, 0.026], [0.85, 0.017], [1, 0.012]]), (_p, n, c) => { c.set(0xf09530); zmes(c, 0xb85c12, 0.6 * glad(0.1, -0.8, n.y)); }, { seg: 8, rad: 9, splosc: 0.7, ven: [0, 0, 1] });
      pletena(g, 0x56683f, 0x46572f, { na: [0, 0.095, -0.012], kot: [-0.16, 0, 0.08], r: 0.193, h: 0.17 });
    },
    oblacila(t) {
      const n = 24, koti = polni(n), ys = enakomerno(11, t.y(0), t.y(1)), dy = ys[1]! - ys[0]!;
      const karo = (a: number, y: number): number => { const i = Math.floor(((a + Math.PI) / (2 * Math.PI)) * n + 0.5) % 2, j = Math.floor((y - ys[0]!) / dy + 0.01) % 2; return i && j ? 0x642330 : i || j ? 0xa82a2c : 0xe2402c; };
      t.plasc(undefined, { koti, ys, celica: karo });
      t.trak([[0, 0.94], [0, 0.7], [0, 0.35], [0, 0.05]], 0.02, 0xc7342c, { odmik: 0.002, deb: 0.006, seg: 6 });
      t.gumbi(0xf3e0bc, [0.62, 0.42, 0.22], 0.0165, 0, 0.006);
      srajcni(t, 0xd13a2c);
      for (const s of [-1, 1]) {
        t.trak([[s * 0.115, 0.9], [s * 0.138, 0.8], [s * 0.155, 0.6], [s * 0.16, 0.35], [s * 0.155, 0.06]], 0.027, 0x6b4432, { odmik: 0.006, deb: 0.008 });
        t.trak([[s * 0.1, 0.94], [s * 0.13, 0.82], [s * 0.1, 0.5], [s * 0.05, 0.2], [s * 0.04, 0.05]], 0.027, 0x6b4432, { odmik: 0.006, deb: 0.008, zadaj: true, seg: 6 });
        t.polozi(zaobljena(0.066, 0.026, 0.012, 0.005, 1), s * 0.158, 0.44, 0.016, 1, 0xd9a441);
      }
    },
  },
  maja: {
    koza: KOZA.medena, obraz: { obrvi: { barva: 0x4a2822, r: 0.0055, y: 0.074 } }, odprta: 0.6, nagib: -0.09,
    trup: { ...ODR, w: 1.02, trebuh: 0.025 }, velikostGlave: 1.24, udi: { rokav: 0x4f8233, hlace: 0xb87048, cevlji: 0x5a3228 },
    glava(g) {
      const b = las(KOSTANJ, 0x3a1b18);
      g.lasisce(b, [[58, 60], [80, 52], [125, 40], [152, 48], [172, 64], [30, 58], [8, 64], ...NAZAJ], { vr: 7, debelina: (d) => 0.026 + 0.014 * glad(0.1, 0.8, d.y) });
      g.koziNaObraz();
      g.pramen([[0.08, 0.16, 0.085], [0.0, 0.165, 0.125], [-0.09, 0.115, 0.13], [-0.155, 0.03, 0.09], [-0.186, -0.03, 0.03]], krivulja([[0, 0.02], [0.4, 0.046], [0.8, 0.036], [1, 0.012]]), b, { seg: 10, rad: 9, splosc: 0.55, ven: (_t, p, n) => n.set(p.x, p.y * 0.8, p.z) });
      g.pramen([[0.085, 0.165, 0.08], [0.13, 0.12, 0.085], [0.168, 0.05, 0.05], [0.18, 0.0, 0.01]], krivulja([[0, 0.016], [0.5, 0.03], [1, 0.012]]), b, { seg: 7, rad: 8, splosc: 0.6, ven: (_t, p, n) => n.set(p.x, p.y * 0.8, p.z) });
      g.pramen([[-0.03, 0.2, 0.04], [-0.11, 0.165, 0.055], [-0.18, 0.06, 0.02], [-0.2, -0.05, -0.05]], krivulja([[0, 0.02], [0.5, 0.045], [1, 0.03]]), b, { seg: 8, rad: 8, splosc: 0.6, ven: (_t, p, n) => n.set(p.x, p.y * 0.8, p.z) });
      // figa na temenu in polne lase na zatilju
      g.s.dodaj(KROGLA(16, 10), { na: [-0.075, 0.235, -0.055], merilo: [0.096, 0.084, 0.088], kot: [0, 0, 0.35], barva: b });
      g.pramen([[-0.16, 0.22, -0.05], [-0.1, 0.3, -0.03], [0.0, 0.27, -0.03]], 0.028, b, { seg: 6, rad: 7 });
      g.s.dodaj(KROGLA(14, 9), { na: [-0.09, -0.07, -0.1], merilo: [0.145, 0.13, 0.1], barva: b });
      g.s.dodaj(KROGLA(12, 7), { na: [0.09, -0.07, -0.1], merilo: [0.12, 0.12, 0.09], barva: b });
      priponka(g, 0xfaf0e0);
      g.ocala(0x567c42, { r: 0.043, rx: 0.053, x: 0.071, deb: 0.0068, macje: 1 });
    },
    oblacila(t) {
      const Z = 0x588c38;
      t.krilo(odtenek(0x8a5236, 0x643723, 0.2, 0.45), 0.2, 0.215, { od: 0.1, val: 0.02, st: 24 });
      t.plasc(odtenek(Z, 0x3d6b26, 0.4, 0.75), {});
      t.trak([[0, 0.93], [0, 0.6], [0, 0.05]], 0.018, 0x4f8232, { odmik: 0.001, deb: 0.005, seg: 7 });
      t.bubi(0xfbeedd, { sirina: 0.12, t: 1.0 }); t.gumbi(0xf4bd22, [0.76, 0.6, 0.42, 0.24], 0.0145, 0, 0.005);
    },
  },
  nika: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: CRNI, r: 0.0055, l: 0.019, y: 0.064 } }, odprta: 0.9, nagib: 0.02,
    trup: { ...OTR }, velikostGlave: 1.15, udi: { rokav: (t) => (Math.floor(t * 5.99) % 2 ? 0xfbe9c8 : 0xeca514), manseta: 0xfbe9c8, hlace: 0x3c4f86, cevlji: 0xe0573f },
    levo: [0.56, 0.6, 0.215], desno: [-0.56, 0.6, 0.215], mahaj: 1,
    glava(g) {
      const b = las(CRNI, 0x1e1719);
      g.lasisce(b, [[88, 61], [110, 48], [140, 46], [160, 58], [68, 48], [40, 46], [20, 58], ...NAZAJ], { debelina: (d) => 0.02 + 0.014 * glad(0.1, 0.9, d.y) });
      g.koziNaObraz();
      g.parPramenov([[0.012, 0.186, 0.066], [0.075, 0.155, 0.105], [0.14, 0.085, 0.09], [0.182, 0.0, 0.02]], krivulja([[0, 0.016], [0.45, 0.042], [1, 0.016]]), b, { seg: 8, rad: 9, splosc: 0.5, ven: (_t, p, n) => n.set(p.x, p.y * 0.8, p.z) });
      const e = (s: number): void => {
        g.pramen([[s * 0.17, -0.06, -0.055], [s * 0.25, -0.07, -0.04]], 0.03, b, { seg: 2, rad: 8 });
        g.s.dodaj(pramen(Array.from({ length: 8 }, (_, i): V3 => { const f = (i / 8) * 6.283185; return [0, Math.cos(f) * 0.03, Math.sin(f) * 0.03]; }), 0.0125, { zapri: true, seg: 12, rad: 6 }), { na: [s * 0.244, -0.066, -0.03], kot: [0, -s * 0.5, -s * 0.25], barva: 0xf4bf22, vlakno: 0.4 });
        for (const [dx, dy, dz] of [[0.062, -0.155, 0.02], [0.105, -0.12, -0.015], [0.03, -0.14, -0.045]] as const)
          g.pramen([[s * 0.25, -0.07, -0.035], [s * (0.26 + dx * 0.7), -0.07 + dy * 0.3, -0.035 + dz], [s * (0.255 + dx), -0.07 + dy, -0.035 + dz]], krivulja([[0, 0.018], [0.55, 0.04], [0.85, 0.036], [1, 0.022]]), b, { seg: 6, rad: 9 });
      };
      e(1); e(-1);
    },
    oblacila(t) {
      const ys = [0, 0.13, 0.26, 0.39, 0.52, 0.65, 0.78, 0.88, 0.955, 1].map((q) => t.y(q));
      t.plasc(undefined, { ys, celica: (_a, y) => (ys.findIndex((q) => q > y) % 2 ? 0xf0a916 : 0xfbe9c8) });
      t.obroc(0xfbe9c8, { t: 0.985, r: 0.074, deb: 0.016, visok: 1.1 });
      t.nahrbtnik(0x4459a3, 0x3a4d92);
    },
  },
  tim: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0x9a4218, r: 0.0055, l: 0.019, y: 0.064 }, pege: 0xe08a58 }, odprta: 0.6, nagib: -0.05,
    trup: { ...OTR, hem: 0.255 }, velikostGlave: 1.15, udi: { rokav: 0x4a7c33, hlace: 0x51607c, cevlji: 0xf3ead8, podplat: 0x4a7c33 },
    levo: [0.56, 0.6, 0.215], desno: [-0.56, 0.6, 0.215], mahaj: 1,
    glava(g) {
      const b = las(0xb4541e, 0x7e3410);
      g.podKapo = (p) => p.y > 0.13;
      g.lasisce(b, [[90, 44], [50, 50], [130, 50], [12, 64], [168, 64], ...NAZAJ], { debelina: 0.014, st: 24, vr: 6 });
      g.koziNaObraz();
      for (const [a, e, r, z] of [[8, 40, 0.044, 0.35], [34, 36, 0.042, -0.5], [56, 26, 0.04, -0.7], [74, 10, 0.038, 0], [-30, 38, 0.034, 0.5], [-66, 24, 0.04, 0], [-82, 6, 0.04, 0], [-94, -8, 0.036, 0], [96, -4, 0.036, 0], [120, -24, 0.05, 0], [-120, -24, 0.05, 0], [150, -8, 0.06, 0], [-150, -8, 0.06, 0]] as const) g.koder(a, e, [r * 1.15, r * 0.85, r * 0.9], b, { zunaj: 0.01, zasuk: z });
      // kapa s ščitnikom, obrnjena rahlo vstran
      const Z = 0x4f8436, K = 0xf5e3bf, k = new Sestava(), st = 24;
      const prof: [number, number][] = [[0.186, -0.004], [0.198, 0], [0.2, 0.03], [0.192, 0.07], [0.165, 0.112], [0.115, 0.142], [0.055, 0.157], [0, 0.16]];
      k.dodaj(kapa(prof, { st, globina: 1.0, celica: (_i, a) => { const q = ((a + Math.PI) % (2 * Math.PI)) - Math.PI; return Math.abs(q) < 0.79 ? K : Z; } }), {});
      k.dodaj(kupola(7, 2), { na: [0, 0.157, 0], kot: [-1.57, 0, 0], merilo: [0.016, 0.016, 0.01], barva: Z });
      // ščitnik
      const sc = (d: number, obrni: boolean): BufferGeometry => mreza(4, 12, (i, j, v) => { const q = (j / 12) * 2 - 1, a = q * 1.02, r0 = 0.186, L = 0.125 * Math.sqrt(Math.max(0, 1 - q * q * 0.96)), r = r0 + (L * i) / 4; v.set(Math.sin(a) * r0 + Math.sin(a) * (r - r0) * 0.55, 0.012 - 0.35 * (r - r0) * (0.4 + (r - r0) * 3) - 0.05 * q * q + (i === 4 ? 0 : d), Math.cos(a) * r0 + (r - r0)); }, { obrni });
      k.dodaj(sc(0.007, true), { barva: Z }); k.dodaj(sc(-0.007, false), { barva: 0x3d6b28 });
      g.s.vkljuci(k.koncaj({ ao: false }), [-0.006, 0.108, -0.018], [-0.3, 0.42, 0.1]);
    },
    oblacila(t) {
      const Z = 0x4f8436, k = 0.42;
      const koti = [-Math.PI, ...enakomerno(8, -2.8, -k - 0.14), -k, -k + 0.012, 0, k - 0.012, k, ...enakomerno(8, k + 0.14, 2.8), Math.PI];
      t.plasc(undefined, { koti, odmik: (a) => (Math.abs(a) < k - 0.005 ? -0.01 : 0.005), celica: (a) => (Math.abs(a) < k ? 0xf6e5c4 : Z) });
      t.obroc(0x477530, { t: 0.03, r: t.rx(t.y(0.03)) - 0.008, deb: 0.02, rebra: true, st: 22 });
      t.obroc(odtenek(0xf6e5c4, 0xd8bb8c, 0.72, 0.84), { t: 0.985, r: 0.098, deb: 0.036, st: 18, visok: 0.85, z: -0.018, nagib: -0.026 });
      t.s.dodaj(KROGLA(10, 6), { na: [0, t.y(0.93), -0.125], merilo: [0.115, 0.07, 0.05], barva: 0xf0dcb8 });
      for (const s of [-1, 1]) t.trak([[s * 0.03, 0.87], [s * 0.032, 0.75], [s * 0.03, 0.6]], 0.006, 0xfff3da, { odmik: 0.008, deb: 0.006, seg: 4 });
      t.nahrbtnik(0x8c5cb4, 0x7a4aa4);
    },
  },
  ela: {
    koza: KOZA.rjava, obraz: { obrvi: { barva: 0x2e1a17, r: 0.0055, y: 0.064 } }, nagib: 0,
    trup: { ...OTR }, velikostGlave: 1.15, udi: { rokav: 0xea6c93, manseta: 0xfbe9cf, hlace: 0x4a6aa8, cevlji: 0xf6efe2, podplat: 0xea6c93 },
    glava(g) {
      const b = las(0x4e2e28, 0x2e1815);
      g.lasisce(b, [[90, 44], [64, 45], [116, 45], [35, 54], [145, 54], [8, 64], [172, 64], ...NAZAJ], { debelina: 0.017 });
      g.koziNaObraz();
      const lok = (d: number): V3[] => Array.from({ length: 9 }, (_, i) => { const f = (-0.42 + (i / 8) * (Math.PI + 0.84)), p = g.L.tocka(new Vector3(Math.cos(f) * 0.95, Math.sin(f) * 0.95, 0.22 + 0.08 * Math.max(0, Math.sin(f))), new Vector3(), d); return [p.x, p.y, p.z]; });
      g.s.dodaj(pramen(lok(0.02), 0.03, { seg: 15, rad: 6, splosc: 0.42, ven: (_t, p, n) => n.set(p.x, p.y, 0.17) }), { barva: 0xf07fa6 });
      for (const s of [-1, 1]) {
        const c = new Vector3(s * 0.25, 0.185, -0.055);
        g.s.dodaj(KROGLA(7, 5), { na: [c.x, c.y, c.z], merilo: 0.105, barva: b, vlakno: 0.6 });
        const sm: [number, number][] = [[0, 0], [0, 48], [60, 40], [120, 40], [180, 40], [240, 40], [300, 40], [30, 4], [75, 0], [105, 6], [150, 0], [210, 2], [270, 0], [330, 0], [60, -42], [130, -42], [200, -42], [300, -42], [0, 85]];
        for (const [a, e] of sm) { const A = (a * Math.PI) / 180, E = (e * Math.PI) / 180, n: V3 = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)]; if (n[0] * s < -0.75) continue; g.kepa([c.x + n[0] * 0.092, c.y + n[1] * 0.092, c.z + n[2] * 0.088], n, [0.054, 0.054, 0.048], b, { st: 8, vr: 3 }); }
      }
    },
    oblacila(t) {
      const R = 0xf07398;
      t.plasc(odtenek(R, 0xcb4a74, 0.28, 0.55), {});
      t.obroc(0xe4658c, { t: 0.035, r: t.rx(t.y(0.035)) - 0.01, deb: 0.02, rebra: true, st: 26 });
      t.obroc(odtenek(0xfbe9cf, 0xe0c19a, 0.75, 0.83), { t: 0.99, r: 0.07, deb: 0.021, visok: 1.15, rebra: true, st: 28 });
      const k = t.naklon(0, 0.56); cvet(t.s, t.na(0, 0.56, 0.004), k, 0.062, 5, 0xfdf3e0, 0xf4bd22, true);
    },
  },
  /* ---------------- 3. vrsta ---------------- */
  zala: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0x6b3b26, r: 0.0058, y: 0.064 } }, nagib: 0.05,
    trup: { ...ODR }, velikostGlave: 1.25, udi: { rokav: 0xf6e2be, rokavDo: 0.46, polnost: 1.22, hlace: 0xe9c9a2, cevlji: 0x8a5232 },
    glava(g) {
      const b = las(RJAVI, 0x46231a);
      g.podKapo = (p) => p.y > 0.145;
      g.lasisce(b, [[72, 62], [95, 52], [130, 50], [158, 56], [45, 54], [20, 60], [178, 66], ...NAZAJ], { debelina: 0.02, st: 24, vr: 6 });
      g.koziNaObraz();
      g.pramen([[0.04, 0.17, 0.09], [-0.05, 0.14, 0.13], [-0.13, 0.06, 0.1], [-0.19, -0.03, 0.02]], krivulja([[0, 0.02], [0.45, 0.042], [1, 0.02]]), b, { seg: 8, rad: 9, splosc: 0.55, ven: (_t, p, n) => n.set(p.x, p.y * 0.7, p.z) });
      g.pramen([[0.07, 0.17, 0.085], [0.13, 0.11, 0.09], [0.18, 0.02, 0.03]], krivulja([[0, 0.016], [0.5, 0.034], [1, 0.016]]), b, { seg: 7, rad: 9, splosc: 0.55, ven: (_t, p, n) => n.set(p.x, p.y * 0.7, p.z) });
      for (const s of [-1, 1]) {
        g.pramen([[s * 0.15, 0.06, -0.08], [s * 0.21, -0.04, -0.09], [s * 0.235, -0.13, -0.075], [s * 0.18, -0.2, -0.05]], krivulja([[0, 0.05], [0.6, 0.075], [1, 0.055]]), b, { seg: 6, rad: 10 });
        g.pramen([[s * 0.14, -0.1, -0.09], [s * 0.17, -0.19, -0.075], [s * 0.1, -0.225, -0.07]], 0.062, b, { seg: 3, rad: 9 });
      }
      g.s.dodaj(KROGLA(12, 7), { na: [0, -0.09, -0.1], merilo: [0.18, 0.14, 0.09], barva: b });
      // slamnik
      const S: BarvaTocke = (p, n, c) => { c.set(0xefb74a); zmes(c, 0xc98a26, 0.35 * (0.5 + 0.5 * Math.sin(Math.hypot(p.x, p.z) * 420)) + (n.y < -0.2 ? 0.3 : 0)); };
      const k = new Sestava(), val = (v: Vector3, a: number, i: number): void => { if (i < 4) v.y += [0.0, 0.02, 0.02, 0.012][i]! * Math.cos(2 * a) - (i > 0 ? 0.02 * Math.max(0, -Math.cos(a)) : 0); };
      k.dodaj(kapa([[0.17, -0.006], [0.325, -0.03], [0.332, -0.02], [0.27, -0.002], [0.19, 0.012], [0.186, 0.05], [0.178, 0.095], [0.15, 0.122], [0.08, 0.133], [0, 0.135]], { st: 23, globina: 0.96, premik: val }), { barva: S, vlakno: 1.4 });
      k.dodaj(kapa([[0.19, 0.01], [0.194, 0.012], [0.19, 0.05], [0.185, 0.052]], { st: 20, globina: 0.96 }), { barva: 0xe2922c });
      cvet(k, [-0.115, 0.05, 0.165], [-0.15, -0.55, 0.1], 0.058, 6, 0xfdf6ea, 0xf4b81e);
      for (const [z, d] of [[2.5, 0], [3.7, 0.012]] as const) k.dodaj(pramen([[0, 0, 0], [0.045, 0, 0.012], [0.088, 0, 0]], (t) => 0.004 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), { seg: 6, rad: 6, splosc: 0.3, ven: [0, 0, 1], konec: false }), { na: [-0.128, 0.05 - d, 0.158], kot: [-0.1, -0.6, z], barva: 0x4f8a34 });
      g.s.vkljuci(k.koncaj({ ao: false }), [-0.004, 0.128, -0.02], [-0.16, 0, 0.17]);
    },
    oblacila(t) {
      const Z = 0x3f7a3c, K = 0xf8e6c6, k = 0.95, ys = [0, 0.12, 0.219, 0.35, 0.5, 0.664, 0.67, 0.78, 0.9, 1].map((q) => t.y(q));
      const koti = [-Math.PI, ...enakomerno(5, -2.6, -k - 0.25), -k, -k + 0.012, ...enakomerno(5, -k + 0.25, k - 0.25), k - 0.012, k, ...enakomerno(5, k + 0.25, 2.6), Math.PI];
      const pr = (a: number, y: number): boolean => y < t.y(0.665) && (Math.abs(a) < k || y < t.y(0.22));
      t.krilo(odtenek(Z, 0x2c5a2c, 0.2, 0.45), 0.21, 0.24, { od: 0.12, val: 0.02, st: 24, zgoraj: 0.006 });
      t.plasc(undefined, { koti, ys, odmik: (a, y) => (pr(Math.abs(a) > k ? a + Math.sign(a) * 0.01 : a, y) ? 0.008 : 0), celica: (a, y) => (pr(a, y) ? Z : K) });
      srajcni(t, 0xfbeed6, 0.052);
      for (const s of [-1, 1]) {
        t.trak([[s * 0.1, 0.95], [s * 0.118, 0.8], [s * 0.118, 0.63]], 0.0215, Z, { odmik: 0.01, deb: 0.008, seg: 5 });
        t.trak([[s * 0.1, 0.95], [s * 0.09, 0.7], [s * 0.05, 0.3]], 0.0215, Z, { odmik: 0.006, deb: 0.007, seg: 5, zadaj: true });
      }
      t.gumbi(0xf4b81e, [0.63], 0.019, 0.118, 0.016); t.gumbi(0xf4b81e, [0.63], 0.019, -0.118, 0.016); t.gumbi(0xf3dfb8, [0.76], 0.008, 0, 0);
      znak(t.s, t.na(0, 0.46, 0.008), t.naklon(0, 0.46), 0.058);
    },
  },
  vinko: {
    koza: KOZA.rjava, lobanja: { rx: 0.174, dol: 0.205, lica: 0.02 }, obraz: { obrvi: { barva: 0xf2ebe6, r: 0.0085, l: 0.022, y: 0.072, lok: 0.007 }, usta: { y: -0.112, w: 0.024 }, oci: { x: 0.062, y: 0, hx: 0.0175, hy: 0.0315 } }, nagib: 0.06,
    trup: { ...ODR, w: 1.06 }, velikostGlave: 1.26, udi: { rokav: 0x6a3a80, manseta: 0xf8e6c6, hlace: 0x4a2a60, cevlji: 0x2e2224 },
    glava(g) {
      const b = las(0xeee6e2, 0xc6b6b2);
      g.lasisce(b, [[90, 48], [55, 50], [125, 50], [15, 64], [165, 64], ...NAZAJ], { debelina: 0.016, st: 26 });
      g.koziNaObraz({ nos: [0.037, 0.028, 0.034], nosY: -0.042 });
      const v: [number, number, number, number][] = [[-8, 60, 0.07, 0.052], [34, 54, 0.05, 0.046], [-44, 48, 0.054, 0.05], [58, 38, 0.046, 0.044], [-72, 28, 0.046, 0.046], [76, 20, 0.044, 0.046], [-90, 6, 0.042, 0.044], [92, 2, 0.042, 0.044], [20, 78, 0.06, 0.05], [-100, 56, 0.06, 0.055], [110, 52, 0.06, 0.055], [180, 62, 0.07, 0.06], [-125, 22, 0.06, 0.06], [125, 20, 0.06, 0.06], [180, 24, 0.08, 0.07], [-125, -18, 0.06, 0.05], [125, -18, 0.06, 0.05], [165, -18, 0.07, 0.06], [-165, -18, 0.07, 0.06]];
      for (const [a, e, r, q] of v) g.koder(a, e, [r, q, 0.044], b, { zunaj: 0.006 });
      const Lz = g.L, br = 0xf4eeea;
      g.parPramenov([[0.004, -0.076, Lz.z(0, -0.076) + 0.012], [0.038, -0.09, Lz.z(0.038, -0.09) + 0.013], [0.066, -0.09, Lz.z(0.066, -0.09) + 0.009], [0.082, -0.072, Lz.z(0.082, -0.074) + 0.006]], krivulja([[0, 0.014], [0.35, 0.021], [0.75, 0.018], [1, 0.009]]), br, { seg: 8, rad: 8, splosc: 0.75, ven: [0, 0, 1] });
      // kozja bradica v obliki polmeseca
      const bt = ([[-0.05, -0.122], [-0.045, -0.15], [0, -0.166], [0.045, -0.15], [0.05, -0.122]] as const).map(([x, y]): V3 => [x, y, Lz.z(x, y) + 0.002]);
      g.s.dodaj(pramen(bt, (t) => 0.006 + 0.025 * Math.sin(Math.PI * t) ** 1.3, { seg: 10, rad: 8, splosc: 0.7, ven: [0, 0.25, 1] }), { barva: br });
    },
    oblacila(t) {
      const V = 0x74428c, k = 0.32;
      const koti = [-Math.PI, ...enakomerno(8, -2.8, -k - 0.16), -k, -k + 0.012, 0, k - 0.012, k, ...enakomerno(8, k + 0.16, 2.8), Math.PI];
      t.plasc(undefined, { koti, odmik: (a) => (Math.abs(a) < k - 0.005 ? -0.014 : 0.004), celica: (a) => (Math.abs(a) < k ? 0xfaebcf : V) });
      t.obroc(0xfaebcf, { t: 0.995, r: 0.068, deb: 0.02, visok: 1.5, st: 16 });
      rever(t, V);
      t.trak([[0, 0.86], [0, 0.6], [0, 0.1]], 0.016, 0xf6e4c4, { odmik: -0.013, deb: 0.005, seg: 5 });
      t.gumbi(0xecd6ac, [0.7, 0.54, 0.38, 0.22], 0.0105, 0, -0.008);
      t.metuljcek(0x7c4698, 0.9, 0.06);
      robec(t, 0xf4b81e, 0.12, 0.64);
    },
  },
  neza: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0x6b3b26, r: 0.0058, y: 0.062 } }, nagib: -0.02,
    trup: { ...ODR, w: 1.08 }, velikostGlave: 1.24, udi: { rokav: 0xf6e8d0, polnost: 1.12, hlace: 0x8a5a40, cevlji: 0x6b4028 },
    glava(g) {
      const b = las(0x7e4626, 0x4e2818);
      g.podKapo = (p) => p.y > 0.13;
      g.lasisce(b, [[72, 62], [95, 50], [130, 48], [160, 58], [45, 50], [18, 58], ...NAZAJ], { debelina: 0.018, vr: 6 });
      g.koziNaObraz();
      const ven = (_t: number, p: Vector3, n: Vector3): void => { n.set(p.x, p.y * 0.3, p.z + 0.03); };
      g.pramen([[0.04, 0.165, 0.09], [-0.05, 0.135, 0.13], [-0.13, 0.05, 0.1], [-0.188, -0.04, 0.02]], krivulja([[0, 0.02], [0.45, 0.04], [1, 0.022]]), b, { seg: 8, rad: 9, splosc: 0.55, ven });
      g.pramen([[0.055, 0.165, 0.088], [0.12, 0.115, 0.1], [0.172, 0.03, 0.05], [0.19, -0.04, 0.02]], krivulja([[0, 0.018], [0.45, 0.034], [1, 0.02]]), b, { seg: 8, rad: 9, splosc: 0.55, ven });
      for (const s of [-1, 1]) {
        g.pramen([[s * 0.15, 0.08, -0.07], [s * 0.205, -0.01, -0.075], [s * 0.25, -0.11, -0.065], [s * 0.225, -0.2, -0.035], [s * 0.25, -0.29, -0.01], [s * 0.21, -0.36, 0.02]], krivulja([[0, 0.04], [0.45, 0.064], [0.8, 0.052], [1, 0.012]]), b, { seg: 11, rad: 9 });
        g.pramen([[s * 0.13, 0.02, -0.1], [s * 0.17, -0.12, -0.115], [s * 0.15, -0.24, -0.12], [s * 0.16, -0.35, -0.1]], krivulja([[0, 0.06], [0.6, 0.07], [1, 0.02]]), b, { seg: 6, rad: 7 });
      }
      g.pramen([[0, 0.02, -0.12], [0, -0.13, -0.14], [0, -0.25, -0.15], [0, -0.36, -0.14]], krivulja([[0, 0.09], [0.6, 0.095], [1, 0.03]]), b, { seg: 5, rad: 8, splosc: 0.7, ven: [0, 0, 1] });
      pletena(g, 0x35908d, 0x277370, { na: [0, 0.088, -0.014], kot: [-0.18, 0, 0], r: 0.196, h: 0.168 });
      const c: V3 = [0, 0.278, -0.05];
      g.s.dodaj(KROGLA(12, 8), { na: c, merilo: 0.056, barva: (p, n, q) => { q.set(0x3a9a96); zmes(q, 0x277370, 0.5 * (0.5 - 0.5 * n.y) + 0.25 * Math.abs(Math.sin(p.x * 190) * Math.sin(p.y * 170))); }, vlakno: 2 });
    },
    oblacila(t) {
      const K: BarvaTocke = (p, _n, c) => { c.set(0xfbf0da); zmes(c, 0xe0c69c, 0.3 * (1 - glad(0.3, 0.7, p.y)) + 0.16 * Math.abs(Math.sin(p.x * 110 + Math.sin(p.y * 70)) * Math.sin(p.y * 120))); };
      t.krilo(K, 0.2, 0.262, { od: 0.1 }); t.plasc(K, { vr: 9, st: 24, odmik: (a, y) => 0.006 + 0.004 * Math.sin(a * 13 + y * 60) * Math.sin(y * 95), vlakno: 1.8 });
      const r = 0x8a5230; for (const q of [0.68, 0.46, 0.24]) t.gumbi(r, [q], 0.0215, -0.012, 0.008);
      const z = odtenek(0xf5bb1c, 0xcf8a08, 0.95, 1.12);
      t.obroc(z, { t: 0.95, r: 0.138, deb: 0.054, val: 0.07, nagib: -0.008 }); t.obroc(z, { t: 1.045, r: 0.122, deb: 0.046, val: -0.07 });
      t.trak([[0.075, 0.9], [0.09, 0.76], [0.092, 0.58], [0.09, 0.5]], 0.05, 0xf2b417, { odmik: 0.02, deb: 0.016, seg: 6 });
    },
  },
  jaka: {
    koza: KOZA.svetla, lobanja: { rx: 0.192, dol: 0.205, lica: 0.13, rz: 0.17 }, odprta: 1, nagib: 0.05,
    obraz: { obrvi: { barva: 0xa5632c, r: 0.0105, l: 0.023, y: 0.066, lok: 0.007 }, oci: { x: 0.06, y: 0, hx: 0.016, hy: 0.03 }, usta: { w: 0.044 }, pege: 0xec9d72 },
    trup: { ...ODR, w: 1.32, trebuh: 0.05 }, velikostGlave: 1.27, udi: { rokav: (t) => (Math.floor(t * 6.99) % 2 ? 0x3f5190 : 0xfaebd0), manseta: 0x3f5190, hlace: 0x35457c, cevlji: 0xf3e6d0, polnost: 1.08 },
    glava(g) {
      const b = las(0xb0692e, 0x7c4218);
      g.podKapo = (p) => p.y > 0.14;
      g.lasisce(b, [[90, 42], [50, 50], [130, 50], [10, 66], [170, 66], ...NAZAJ], { debelina: 0.014, vr: 6, st: 26 });
      g.koziNaObraz({ nos: [0.04, 0.032, 0.038], nosY: -0.036, uhoY: -0.045 });
      for (const s of [-1, 1]) { g.koder(s * 66, 22, [0.04, 0.03, 0.03], b, { zunaj: 0.01, zasuk: s }); g.koder(s * 82, 12, [0.032, 0.046, 0.034], b, { zunaj: 0.01, zasuk: s * 0.3 }); g.koder(s * 104, 2, [0.05, 0.05, 0.036], b, { zunaj: 0.008 }); g.koder(s * 130, -18, [0.06, 0.055, 0.036], b, { zunaj: 0.006 }); }
      const k = new Sestava(), N = 0x3c4c8a, B = 0xfaeedb;
      k.dodaj(kapa([[0.168, -0.006], [0.182, 0.0], [0.186, 0.045], [0.18, 0.05]], { st: 28 }), { barva: odtenek(N, 0x2c3a70, -0.01, 0.05) });
      k.dodaj(kapa([[0.17, 0.042], [0.2, 0.048], [0.232, 0.085], [0.23, 0.115], [0.19, 0.138], [0.1, 0.146], [0, 0.147]], { st: 28, premik: (v, a) => { v.y += 0.012 * Math.cos(a); } }), { barva: odtenek(B, 0xdcc4a0, 0.04, 0.1) });
      // sidro
      const sd = new Sestava(), t = (p: V3[], r = 0.0045): void => { sd.dodaj(pramen(p, r, { seg: 6, rad: 5 }), { barva: N, vlakno: 0 }); };
      t([[0, 0.026, 0], [0, -0.028, 0]]); t([[-0.013, 0.014, 0], [0.013, 0.014, 0]]); t([[-0.028, -0.006, 0], [-0.017, -0.026, 0], [0, -0.031, 0], [0.017, -0.026, 0], [0.028, -0.006, 0]]);
      sd.dodaj(pramen(Array.from({ length: 6 }, (_, i): V3 => [Math.cos(i * 1.0472) * 0.007, 0.033 + Math.sin(i * 1.0472) * 0.007, 0]), 0.0034, { zapri: true, seg: 8, rad: 4 }), { barva: N, vlakno: 0 });
      k.vkljuci(sd.koncaj({ ao: false }), [0, 0.088, 0.222], [0.55, 0, 0], 0.92);
      g.s.vkljuci(k.koncaj({ ao: false }), [-0.008, 0.112, -0.02], [-0.18, 0, 0.12]);
    },
    oblacila(t) {
      const N = 0x3f5190, ys = [0, 0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88, 1].map((q) => t.y(q));
      t.plasc(undefined, { ys, celica: (_a, y) => (ys.findIndex((q) => q > y) % 2 ? N : 0xfaebd0) });
      // mornarski ovratnik: rob okoli ramen, zadaj kvadrat
      const o = odtenek(0x40528f, 0x2f3e74, 0.8, 0.98);
      t.s.dodaj(mreza(5, 28, (i, j, v) => { const a = (j / 28) * 6.283185 - Math.PI + 1e-4, sp = Math.max(0, Math.cos(a)), q = [0, 0.25, 0.65, 1, 1, 0.9][i]!, d = [0.004, 0.014, 0.015, 0.013, 0.004, -0.004][i]!, l = 0.25 + 0.1 * sp ** 6 + 0.06 * Math.max(0, -Math.cos(a)) + 0.02 * Math.abs(Math.sin(2 * a)); t.tocka(a, t.y(1.0 - l * q - 0.1 * sp ** 8 * (1 - q)), v, d); }, { zapri: true, obrni: true }), { barva: o });
      const V = t.na(0, 0.65, 0.02);
      t.s.dodaj(KROGLA(10, 7), { na: V, merilo: [0.027, 0.029, 0.021], barva: N });
      for (const s of [-1, 1]) t.trak([[s * 0.008, 0.64], [s * 0.05, 0.53], [s * 0.056, 0.4]], (q) => 0.014 + 0.026 * Math.sin(Math.min(1, q * 1.25) * 2.2), o, { odmik: 0.014, deb: 0.012, seg: 5 });
    },
  },
  sara: {
    koza: KOZA.svetla, obraz: { obrvi: { barva: 0x7a4526, r: 0.0055, y: 0.062 } }, nagib: 0,
    trup: { ...ODR, w: 1.02 }, velikostGlave: 1.24, udi: { rokav: 0xee5f52, hlace: 0x4a4450, cevlji: 0xf6efe2, podplat: 0xee5f52 },
    glava(g) {
      const b = las(0x8a4f2a, 0x583018);
      g.podKapo = (p) => p.y > 0.13;
      g.lasisce(b, [[72, 58], [95, 50], [130, 49], [160, 60], [45, 50], [18, 60], ...NAZAJ], { debelina: 0.016, vr: 6 });
      g.koziNaObraz();
      g.pramen([[0.03, 0.15, 0.1], [-0.05, 0.13, 0.13], [-0.12, 0.07, 0.115], [-0.172, 0.0, 0.05]], krivulja([[0, 0.018], [0.45, 0.034], [1, 0.012]]), b, { seg: 7, rad: 8, splosc: 0.5, ven: (_t, p, n) => n.set(p.x, p.y * 0.5, p.z) });
      g.pramen([[0.05, 0.15, 0.1], [0.115, 0.105, 0.105], [0.17, 0.01, 0.05]], krivulja([[0, 0.016], [0.5, 0.03], [1, 0.012]]), b, { seg: 6, rad: 8, splosc: 0.5, ven: (_t, p, n) => n.set(p.x, p.y * 0.5, p.z) });
      // konjski rep na levi strani zatilja
      const rep = (o: V3, r: number, k: V3): void => { g.pramen([[0.1, -0.07, -0.13], [0.21 + o[0], -0.045 + o[1], -0.13 + o[2]], [0.31 + o[0], -0.12 + o[1], -0.1 + o[2]], [0.3 + k[0], -0.24 + k[1], -0.07 + k[2]], [0.23 + k[0], -0.31 + k[1], -0.06 + k[2]]], krivulja([[0, 0.026], [0.35, 0.05 * r], [0.7, 0.056 * r], [1, 0.012]]), b, { seg: 10, rad: 9 }); };
      rep([0, 0, 0], 1.1, [0, 0, 0]); rep([0.045, 0.012, -0.02], 0.8, [0.075, 0.06, -0.03]);
      g.s.dodaj(pramen(Array.from({ length: 7 }, (_, i): V3 => { const f = (i / 7) * 6.283185; return [0, Math.cos(f) * 0.027, Math.sin(f) * 0.027]; }), 0.011, { zapri: true, seg: 10, rad: 6 }), { na: [0.125, -0.06, -0.133], barva: 0xee5f52, vlakno: 0 });
      // čelada z zračniki
      const V = 0xb989d6, st = 24, vr = 9, d = new Vector3(), H = new Lobanja({ rx: 0.214, gor: 0.19, dol: 0.17, rz: 0.222, lica: 0, p: 2.1 });
      const el = (i: number): number => [0, 0, 8, 19, 27, 42, 58, 68, 90][Math.max(0, i - 1)]! * (Math.PI / 180), zr = (i: number, j: number): boolean => (i === 4 || i === 5 || i === 6) && j % 3 === 1;
      const k = new Sestava();
      k.dodaj(mreza(vr, st, (i, j, v) => {
        const a = ((j - 0.5) / st) * 6.283185, e = el(i); d.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
        const not = (i === 5 || i === 6) && (j % 3 === 1 || j % 3 === 2); H.tocka(d, v, i === 0 ? -0.045 : i === 1 ? -0.004 : not ? -0.022 : 0.0);
        if (i < 2) v.y -= 0.002; v.y += 0.018 * Math.cos(a) * Math.cos(e) - 0.018 * Math.max(0, -Math.cos(a)) * Math.cos(e);
      }, { zapri: true, celica: (i, j) => (i === 0 ? 0x5b4a55 : zr(i, j) ? 0x40343c : i === 1 ? 0xa676c6 : V) }), { vlakno: 0 });
      g.s.vkljuci(k.koncaj({ ao: false }), [0, 0.092, -0.012], [-0.14, 0, 0]);
      const L = g.L, q = new Vector3(), lok: V3[] = []; for (let i = 0; i <= 10; i++) { const f = Math.PI + (i / 10) * Math.PI, x = Math.cos(f), y = Math.sin(f); L.tocka(d.set(x, y, 0.42 - 0.12 * Math.abs(x)).normalize(), q, 0.005); lok.push([q.x, q.y, q.z]); }
      lok.unshift([lok[0]![0] - 0.002, 0.09, 0.04]); lok.push([lok[lok.length - 1]![0] + 0.002, 0.09, 0.04]);
      g.s.dodaj(pramen(lok, 0.0072, { seg: 20, rad: 6 }), { barva: 0x3e343a, vlakno: 0 });
    },
    oblacila(t) {
      const K = 0xf2685a;
      t.plasc(odtenek(K, 0xcf4438, 0.38, 0.75), {});
      t.obroc(odtenek(K, 0xc93f35, 1.02, 1.1), { t: 1.0, r: 0.074, deb: 0.017, visok: 2.0, st: 20 });
      t.trak([[0, 1.0], [0, 0.93], [0, 0.6], [0, 0.03]], 0.0085, 0xfbe9cf, { odmik: 0.002, deb: 0.006, seg: 9 });
      t.s.dodaj(plosca(8), { na: [0, t.y(0.975), t.na(0, 0.97)[2] + 0.018], merilo: [0.011, 0.02, 0.01], barva: 0xf6e2be });
      t.obroc(0xd9493f, { t: 0.03, r: t.rx(t.y(0.03)) - 0.01, deb: 0.02, st: 24 });
    },
  },
};

/** Zavihka suknjiča. */
function rever(t: Trup, zgoraj: number): void {
  t.s.par(mreza(2, 7, (i, j, v) => {
    const q = j / 7, y = t.y(0.955 - 0.5 * q), sir = q < 0.36 ? 0.045 + 0.035 * (q / 0.36) : q < 0.4 ? 0.055 : 0.082 * (1 - (q - 0.4) / 0.6) + 0.004, x = (i === 0 ? 0.052 - 0.002 * q : i === 1 ? 0.052 + sir * 0.55 : 0.052 + sir) * (0.95 + 0.15 * t.m.w);
    t.tocka(t.kot(Math.min(x, t.rx(y) * 0.93), y), y, v, i === 0 ? 0.007 : i === 1 ? 0.017 : 0.006);
  }, { obrni: true }), { barva: zgoraj });
}
/** Robček v žepku (na levi prsni strani). */
function robec(t: Trup, barva: number, x: number, q: number): void {
  const k = t.naklon(x, q), p = t.na(x, q, 0.008);
  for (const [dx, s, z] of [[-0.01, 1, 0.12], [0.012, 0.86, -0.15]] as const) t.s.dodaj(kupola(3, 2, 1.55), { na: [p[0] + dx, p[1] + 0.004, p[2]], kot: [k[0], k[1], z - 0.52], merilo: [0.03 * s, 0.03 * s, 0.009], barva });
  t.trak([[x - 0.034, q - 0.02], [x + 0.034, q - 0.02]], 0.0045, 0x54311f, { odmik: 0.008, deb: 0.005, seg: 2 });
}
/** Srajčni ovratnik s konicama. */
function srajcni(t: Trup, barva: number, sir = 0.06): void {
  t.s.par(mreza(3, 14, (i, j, v) => {
    const q = (j / 14) ** 1.6, a = 0.1 + (Math.PI - 0.1) * q, konica = Math.exp(-(((q - 0.12) / 0.13) ** 2)) * 0.6 + 0.62, l = [0, 0.55, 1, 0.98][i]! * sir * konica * (q < 0.02 ? 0.75 : 1);
    t.tocka(a, t.y(0.995) - l * 0.95, v, [0.012, 0.02, 0.017, 0.006][i]!);
  }, { obrni: true }), { barva });
}
/** Pletena kapa z zavihkom. */
function pletena(g: Glava, barva: number, temna: number, o: { na: V3; kot: V3; r: number; h: number }): void {
  const st = 28, { r, h } = o;
  const k = new Sestava();
  k.dodaj(kapa([[r * 0.99, 0.022], [r * 0.92, h * 0.66], [r * 0.6, h * 0.95], [r * 0.28, h * 1.03], [0, h * 1.05]], { st, rebra: 4, rebro: 0.012 }), { barva: (p, _n, c) => { c.set(barva); zmes(c, temna, Math.round((Math.atan2(p.x, p.z) / 6.283185) * st + st) % 4 === 0 ? 0.8 : 0); }, vlakno: 1.4 });
  k.dodaj(kapa([[r * 0.95, -0.014], [r * 1.09, 0.012], [r * 1.07, 0.042], [r * 0.99, 0.052], [r * 0.93, 0.05]], { st, rebra: 2, rebro: 0.005 }), { barva: (p, _n, c) => { c.set(barva); zmes(c, temna, (Math.round((Math.atan2(p.x, p.z) / 6.283185) * st + st) % 2 === 0 ? 0.6 : 0) + 0.2 * (1 - glad(-0.02, 0.02, p.y))); }, vlakno: 1.4 });
  g.s.vkljuci(k.koncaj({ ao: false }), o.na, o.kot);
}

/* ---------- sestavljanje geometrij ---------- */

export interface GeometrijeLika { trup: BufferGeometry; glava: BufferGeometry; obraz: BufferGeometry; nadlaket: BufferGeometry; podlaketL: BufferGeometry; podlaketD: BufferGeometry; noge: BufferGeometry; mere: MereLika; /** Indeksi poenostavljenega združenega telesa (glej telo.ts); le v vnaprej pripravljenih likih. */ dalec?: Uint16Array }
export interface MereLika { visina: number; vrat: number; glavaY: number; rama: V3; lu: number; lf: number; kolk: number; g: number }

const shramba = new Map<LikId, GeometrijeLika>();
/** Vstavi vnaprej pripravljene geometrije (glej priprava.ts). */
export function vstaviGeometrije(id: LikId, g: GeometrijeLika): void { if (!shramba.has(id)) shramba.set(id, g); }
export function geometrijeLika(id: LikId): GeometrijeLika {
  const s = shramba.get(id); if (s) return s;
  const n = sestavi(OPISI[id]); shramba.set(id, n); return n;
}

function dlan(s: Sestava, y: number, k: number, koza: Opis['koza']): void {
  // mehka pest: dlan, štirje prsti in palec; prsti gledajo proti +z in se zvijejo navznoter (−x)
  const b: BarvaTocke = (_p, n, c) => { c.set(koza.osnova); zmes(c, koza.nos, 0.35 * Math.max(0, -n.y)); };
  s.dodaj(KROGLA(9, 6), { na: [0, y - 0.034 * k, 0], merilo: [0.036 * k, 0.047 * k, 0.045 * k], barva: b, vlakno: 0 });
  const T = (a: V3, b2: V3, c: V3): V3[] => [a, b2, c].map((q): V3 => [q[0] * k, y + q[1] * k, q[2] * k]), O = { seg: 2, rad: 5 };
  for (let i = 0; i < 4; i++) {
    const z = -0.0285 + i * 0.019, l = [0.92, 1, 1, 0.88][i]!, r = 0.0128 * k;
    s.dodaj(pramen(T([0.012, -0.052, z], [0, -0.08 * l, z], [-0.024, -0.076 * l, z * 0.95]), r, O), { barva: b, vlakno: 0, drza: pramen(T([0.006, -0.05, z], [0.004, -0.078 * l, z * 1.35], [0, -0.108 * l, z * 1.7]), r, O) });
  }
  s.dodaj(pramen(T([-0.008, -0.022, 0.036], [-0.018, -0.045, 0.05], [-0.022, -0.062, 0.04]), 0.0138 * k, O), { barva: b, vlakno: 0, drza: pramen(T([-0.004, -0.02, 0.034], [-0.006, -0.036, 0.056], [-0.006, -0.056, 0.074]), 0.0138 * k, O) });
}

function sestavi(o: Opis): GeometrijeLika {
  const m = o.trup, H = m.vrat - m.hem, odr = m.vrat > 0.9, gm = o.velikostGlave;
  const L = new Lobanja({ rx: 0.175, gor: 0.19, dol: 0.195, rz: 0.165, lica: 0.05, ...o.lobanja });
  const G = new Glava(L, o.koza); o.glava(G);
  // vrtišče glave je v vratu
  const glavaY = (L.o.dol + (odr ? 0.012 : 0.01)) * gm;
  const glava = G.s.koncaj({ merilo: gm, dvig: glavaY });
  const obraz = zgradiObraz(L, o.obraz); obraz.scale(gm, gm, gm); obraz.translate(0, glavaY, 0);
  for (const a of obraz.morphAttributes.position!) for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * gm, a.getY(i) * gm, a.getZ(i) * gm);
  const T = new Trup(m); o.oblacila(T); T.s.dodaj(mreza(1, 12, (i, j, v) => { const y = T.y(0.975), a = (j / 12) * 6.283185, r = (T.rx(y) - 0.004) * (1 - i); v.set(Math.sin(a) * r, y, Math.cos(a) * r * 0.86); }, { zapri: true }), { barva: o.koza.nos, vlakno: 0 }); const trup = T.s.koncaj({});

  const w = m.w, k = odr ? 1 : 0.84, pol = (o.udi.polnost ?? 1) * k;
  const rama: V3 = [T.rx(T.y(0.78)) * 0.83, T.y(0.79), -0.004], lu = 0.27 * H, lf = 0.235 * H + (odr ? 0.02 : 0.015);
  // roke: v lokalnem prostoru kažejo navzdol (−y)
  const u = o.udi, bar = (t: number): number => (t > (u.rokavDo ?? 1) ? o.koza.osnova : typeof u.rokav === 'number' ? u.rokav : u.rokav(t));
  const rr = 0.075 * pol * (0.85 + 0.15 * w), cev = (s: Sestava, dol: number, r: (q: number) => number, t0: number, t1: number, n: number): void => {
    const vr: [number, number][] = [[0, r(0) * 0.62], [r(0) * 0.72, r(0) * 0.42]].map(([a, b]) => [a!, b!]);
    for (let i = 0; i <= n; i++) vr.push([r(i / n), -(dol * i) / n]);
    vr.push([r(1) * 0.75, -dol - r(1) * 0.55], [0, -dol - r(1) * 0.75]);
    const gg = mreza(vr.length - 1, 10, (i, j, v) => { const q = vr[vr.length - 1 - i]!, a = (j / 10) * 6.283185; v.set(Math.sin(a) * q[0], q[1], Math.cos(a) * q[0]); }, { zapri: true, celica: (i) => { const y = (vr[vr.length - 1 - i]![1] + vr[vr.length - 2 - i]![1]) / 2; return bar(t0 + (t1 - t0) * Math.min(0.999, Math.max(0, -y / dol))); } });
    s.dodaj(gg, { vlakno: bar((t0 + t1) / 2) === o.koza.osnova ? 0 : 1 });
  };
  const na = new Sestava(), kratek = u.rokavDo !== undefined;
  cev(na, lu, (q) => rr * (kratek ? (q < 0.75 ? 0.95 + 0.3 * Math.sin(q * 2.6) : 1.05) : 0.86 + 0.18 * q), 0, kratek ? 0.44 : 0.5, typeof u.rokav === 'function' ? 4 : 3);
  if (o === OPISI.sara) na.dodaj(pramen([[rr * 0.75, 0.05, 0], [rr * 1.08, -0.02, 0], [rr * 1.0, -lu, 0]], 0.0085, { seg: 5, rad: 6, splosc: 0.5, ven: [1, 0, 0] }), { barva: 0xfbe9cf });
  const nadlaket = na.koncaj({ ao: false });
  const pod = (desna: boolean): BufferGeometry => {
    const s = new Sestava();
    cev(s, lf, (q) => (kratek ? rr * (0.72 - 0.1 * q) : rr * (1.05 - 0.14 * q)), kratek ? 0.6 : 0.5, 1, typeof u.rokav === 'function' ? 4 : 3);
    if (!kratek) s.dodaj(mreza(4, 10, (i, j, v) => { const f = (i / 4) * 6.283185 + 0.8, a = (j / 10) * 6.283185, r = rr * 0.82 + Math.cos(f) * rr * 0.21; v.set(Math.sin(a) * r, -lf - 0.004 + Math.sin(f) * rr * 0.26, Math.cos(a) * r); }, { zapri: true }), { barva: u.manseta ?? bar(0.99) });
    dlan(s, -lf - 0.012, 1.0 * (odr ? 1.12 : 0.98), o.koza);
    if (o === OPISI.sara) s.dodaj(pramen([[rr * 0.98, 0, 0], [rr * 0.9, -lf, 0]], 0.0085, { seg: 3, rad: 6, splosc: 0.5, ven: [1, 0, 0] }), { barva: 0xfbe9cf });
    if (desna && o.vDesni) { const p = new Sestava(); o.vDesni(p); s.vkljuci(p.koncaj({ ao: false }), [-0.044, -lf - 0.075, 0.045], [1.45, 0.25, 0.1]); }
    return s.koncaj({ ao: { doseg: 0.05, moc: 0.5, zarkov: 12 } });
  };
  const podlaketL = pod(false), podlaketD = o.vDesni ? pod(true) : podlaketL;

  // noge v eni mreži; hoja so oblike: zamah, dvig leve, dvig desne
  const sn = new Sestava(), kolk = m.hem + 0.05, nx = 0.088 * (0.6 + 0.4 * w) * (odr ? 1 : 0.86), rn = 0.071 * k * (0.7 + 0.3 * w), ck = odr ? 1.05 : 0.9;
  for (const s of [-1, 1]) {
    sn.dodaj(mreza(4, 11, (i, j, v) => { const q = [0, 0, 0.12, 0.55, 1][i]!, a = (j / 11) * 6.283185, r = i === 0 ? rn * 0.6 : rn * (0.98 + 0.12 * q), y = 0.062 * ck + (kolk - 0.062 * ck) * q; v.set(Math.sin(a) * r, y, Math.cos(a) * r); }, { zapri: true }), { na: [s * nx, 0, -0.008], barva: odtenek(u.hlace, 0x2a1c1a, -0.35, 0.16) });
    // čevelj: mehka konica, podplat
    const cz = 0.026 * ck, c = 1.0 * ck, sir = 0.062 * c;
    sn.dodaj(mreza(5, 11, (i, j, v) => { const e = (i / 5) * (Math.PI / 2), a = (j / 11) * 6.283185, ca = Math.cos(a), dolz = ca > 0 ? 0.088 : 0.062, h = 0.066 + 0.012 * Math.max(0, -ca); v.set(Math.sin(a) * sir * Math.cos(e) ** 0.8, 0.014 + Math.sin(e) ** 0.9 * h * c * (1 - 0.18 * Math.max(0, ca) * Math.cos(e)), ca * dolz * c * Math.cos(e) ** 0.8); }, { zapri: true }), { na: [s * (nx + 0.004), 0, cz], kot: [0, s * 0.16, 0], barva: u.cevlji });
    sn.dodaj(mreza(2, 11, (i, j, v) => { const a = (j / 11) * 6.283185, ca = Math.cos(a), r = [1.0, 1.06, 0.98][i]!, dolz = ca > 0 ? 0.088 : 0.062; v.set(Math.sin(a) * sir * r, [0, 0.014, 0.022][i]!, ca * dolz * c * r); }, { zapri: true }), { na: [s * (nx + 0.004), 0, cz], kot: [0, s * 0.16, 0], barva: u.podplat ?? 0x4a332a, vlakno: 0 });
  }
  const noge = sn.koncaj({ ao: { doseg: 0.08, moc: 0.5, zarkov: 12 } });
  noge.morphTargetsRelative = true;
  const pos = noge.getAttribute('position'), KOT = 0.52, dodaj = (f: (x: number, y: number, z: number, v: Vector3) => void): never => { const a = pos.clone(), v = new Vector3(); for (let i = 0; i < pos.count; i++) { f(pos.getX(i), pos.getY(i), pos.getZ(i), v.set(0, 0, 0)); a.setXYZ(i, v.x, v.y, v.z); } return a as never; };
  const zavrti = (y: number, z: number, kot: number, v: Vector3): void => { const d = y - kolk; v.set(0, kolk + d * Math.cos(kot) - z * Math.sin(kot) - y, d * Math.sin(kot) + z * Math.cos(kot) - z); };
  noge.morphAttributes.position = [
    dodaj((x, y, _z, v) => { const d = kolk - y; v.set(0, 0, Math.sign(x) * d * Math.sin(KOT)); }),
    dodaj((x, y, z, v) => { if (x > 0) zavrti(y, z, 0.3 * (1 - y / kolk), v), v.y += 0.05 * (1 - glad(0.05, kolk, y)); }),
    dodaj((x, y, z, v) => { if (x < 0) zavrti(y, z, 0.3 * (1 - y / kolk), v), v.y += 0.05 * (1 - glad(0.05, kolk, y)); }),
  ];
  const visina = m.vrat + glava.boundingBox!.max.y;
  return { trup, glava, obraz, nadlaket, podlaketL, podlaketD, noge, mere: { visina, vrat: m.vrat, glavaY, rama, lu, lf: lf + 0.05, kolk, g: gm} };
}
