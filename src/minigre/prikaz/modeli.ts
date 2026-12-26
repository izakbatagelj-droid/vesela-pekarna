import { Color, type BufferGeometry, type Group } from 'three';
import type { IzdelekId, SestavinaId } from '../../core/tipi';
import { RECEPTI } from '../../data/recepti';
import { Gradnik, cev, kapsula, krogla, obroc, preoblikuj, sum3, valj, vrtenina, zaobljena, type Barva } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { kos } from '../../view/hrana';

/** Izdelek iz skupne zbirke hrane; `pecenost` 0 surovo, 1 pečeno, 2 zažgano. */
export function izdelek(id: IzdelekId, pecenost = 1): Group {
  const k = RECEPTI[id].koraki, konec = pecenost === 1;
  return kos({ izdelek: id, korak: konec ? k.length : k.findIndex((q) => q.op === 'peci'), napredek: 0, pecenost });
}

const _b = new Color();
const lisast = (a: number, b: number, f = 90): Barva => (x, y, z, _x, _y, _z, c) => { c.set(a); const d = sum3(x * f, y * f, z * f); c.lerp(_b.set(b), d * d); };
const list = (g: Gradnik, na: [number, number, number], kot: [number, number, number], s = 1, barva: number = P.zelena, sirina = 0.45): void => {
  g.dodaj(preoblikuj(krogla(1, 10, 8), (v) => { const u = (v.z + 1) / 2; v.x *= sirina * (1 - u * 0.45); v.y = v.y * 0.09 + Math.abs(v.x) * 0.35; }), { barva, snov: 'lesk', na, kot, merilo: 0.026 * s });
};
const jabolko = (): BufferGeometry => preoblikuj(krogla(0.038, 22, 16), (v) => { const r = Math.hypot(v.x, v.z); v.y -= 0.014 * Math.exp(-((r / 0.012) ** 2)) * Math.sign(v.y); v.y *= 0.95; const k = 1 + v.y * 2.4; v.x *= k; v.z *= k; });

/** Velike cele sestavine za lovljenje: porcije iz zbirke hrane (žlica, vrček) so med padanjem premalo razločne. Središče v izhodišču, premer okrog 9 cm. */
export function sestavina(s: SestavinaId): Gradnik {
  const g = new Gradnik(), L = 'lesk' as const;
  switch (s) {
    case 'moka':
      g.dodaj(preoblikuj(zaobljena(0.07, 0.078, 0.05, 0.018, 3), (v) => { const k = 1 - Math.max(0, v.y) * 5; v.x *= 1 + 0.1 * Math.cos(v.y * 30); v.z *= k > 0.5 ? k : 0.5; }), { barva: 0xfff3dc, na: [0, -0.006, 0], dno: 0.18 })
        .dodaj(zaobljena(0.076, 0.016, 0.03, 0.007, 2), { barva: P.turkizna, na: [0, 0.038, 0] })
        .dodaj(krogla(0.018, 16, 10), { barva: P.rumena, na: [0, -0.008, 0.024], merilo: [1, 1.15, 0.35] });
      for (const [x, y] of [[-0.007, 0.004], [0.007, 0.004], [0, 0.012], [-0.007, -0.01], [0.007, -0.01]] as const) g.dodaj(krogla(0.0045, 7, 5), { barva: 0xa9652a, na: [x, y - 0.008, 0.031], kot: [0, 0, x * -70] });
      break;
    case 'voda':
      g.dodaj(vrtenina([[0, -0.045], [0.022, -0.041], [0.036, -0.024], [0.036, -0.008], [0.026, 0.014], [0.012, 0.036], [0, 0.054]], 24), { barva: (_x, y, _z, _a, ny, _c, c) => { c.set(0x3f9fe0).lerp(_b.set(0xbfe8ff), Math.max(0, Math.min(1, 0.3 + ny * 0.4 + y * 4))); }, snov: L })
        .dodaj(krogla(0.009, 10, 8), { barva: P.bela, snov: L, na: [-0.014, -0.004, 0.028], merilo: [0.7, 1.3, 0.4] });
      break;
    case 'mleko':
      g.dodaj(vrtenina([[0, -0.05], [0.029, -0.05], [0.032, -0.044], [0.032, 0.006], [0.027, 0.02], [0.015, 0.032], [0.015, 0.045], [0, 0.045]], 24), { barva: 0xfffdf7, snov: L })
        .dodaj(valj(0.018, 0.018, 0.014, 20), { barva: 0x4f8fd0, snov: L, na: [0, 0.047, 0] }).dodaj(valj(0.0328, 0.0328, 0.026, 24), { barva: 0x4f8fd0, snov: L, na: [0, -0.02, 0] })
        .dodaj(krogla(0.01, 12, 8), { barva: 0xfffdf7, snov: L, na: [0, -0.02, 0.031], merilo: [1, 1, 0.35] });
      break;
    case 'kvas':
      g.dodaj(zaobljena(0.066, 0.044, 0.05, 0.007), { barva: lisast(0xe8cfa0, 0xb98f5c), na: [0, 0, 0] }).dodaj(zaobljena(0.036, 0.0475, 0.0535, 0.006), { barva: P.koralna, snov: L, na: [-0.018, 0, 0] })
        .dodaj(krogla(0.009, 10, 8), { barva: P.vanilija, snov: L, na: [-0.018, 0, 0.027], merilo: [1, 1, 0.3] });
      break;
    case 'sol':
      g.dodaj(vrtenina([[0, -0.045], [0.026, -0.045], [0.029, -0.038], [0.022, 0.018], [0, 0.018]], 20), { barva: 0xf3f8fa, snov: L }).dodaj(vrtenina([[0.024, 0.014], [0.025, 0.03], [0.017, 0.044], [0, 0.049]], 20), { barva: P.kovina, snov: L });
      for (const [x, z] of [[0, 0], [0.008, 0], [-0.008, 0], [0, 0.008], [0, -0.008]] as const) g.dodaj(krogla(0.0022, 6, 5), { barva: P.crna, snov: L, na: [x, 0.0475, z] });
      g.dodaj(zaobljena(0.026, 0.024, 0.006, 0.003), { barva: P.turkizna, snov: L, na: [0, -0.016, 0.0245], kot: [-0.12, 0, 0] });
      break;
    case 'sladkor':
      for (const [x, y, z, r] of [[-0.022, -0.018, 0, 0.2], [0.022, -0.018, 0.004, -0.25], [0, 0.02, 0, 0.5]] as const) g.dodaj(zaobljena(0.037, 0.037, 0.037, 0.006), { barva: lisast(0xffffff, 0xd8e2ea, 260), na: [x, y, z], kot: [0, r, 0] });
      break;
    case 'maslo':
      g.dodaj(zaobljena(0.084, 0.036, 0.046, 0.007), { barva: 0xffdc62, snov: L, na: [0, 0.004, 0] }).dodaj(zaobljena(0.018, 0.034, 0.044, 0.006), { barva: 0xffe88f, snov: L, na: [0.052, 0, 0.004], kot: [0, 0, -0.35] })
        .dodaj(zaobljena(0.118, 0.008, 0.066, 0.004), { barva: P.turkiznaSvetla, snov: L, na: [0.006, -0.019, 0] });
      break;
    case 'jajce':
      g.dodaj(preoblikuj(krogla(0.036, 22, 18), (v) => { v.y *= 1.28; const k = 1 - v.y * 3.2; v.x *= k; v.z *= k; }), { barva: (_x, y, _z, _a, _b2, _c, c) => { c.set(0xd99a68).lerp(_b.set(0xf0bd92), Math.max(0, Math.min(1, y * 14 + 0.5))); }, snov: L });
      break;
    case 'paradiznik':
      g.dodaj(preoblikuj(krogla(0.042, 24, 16), (v) => { const f = Math.atan2(v.z, v.x), k = 1 + 0.03 * Math.cos(f * 5); v.x *= k; v.z *= k; v.y *= 0.84; }), { barva: 0xe23a22, snov: L });
      for (let i = 0; i < 5; i++) g.dodaj(kapsula(0.0042, 0.02, 8), { barva: P.zelenaTemna, na: [0.014 * Math.cos(i * 1.257), 0.035, 0.014 * Math.sin(i * 1.257)], kot: [0, -i * 1.257, 1.35], merilo: 1 });
      g.dodaj(kapsula(0.004, 0.012, 8), { barva: P.zelenaTemna, na: [0, 0.043, 0] });
      break;
    case 'limona':
      g.dodaj(preoblikuj(krogla(0.034, 24, 18), (v) => { const k = Math.abs(v.x) / 0.034; v.x *= 1.24 + 0.22 * k ** 6; }), { barva: lisast(0xffd92e, 0xf0b81c, 160), snov: L }); list(g, [0.03, 0.026, 0], [0.2, 1.9, 0], 0.9);
      break;
    case 'sir': {
      const k = preoblikuj(zaobljena(0.09, 0.05, 0.07, 0.006, 4), (v) => { v.z *= 0.12 + 0.88 * (0.5 - v.x / 0.09); });
      g.dodaj(k, { barva: 0xffc93c, snov: L });
      for (const [x, y, r] of [[-0.024, 0.006, 0.0085], [0.002, -0.01, 0.0065], [-0.004, 0.014, 0.0045], [0.02, 0.008, 0.005]] as const) g.dodaj(krogla(r, 12, 8), { barva: 0xd8921c, na: [x, y, 0.0362 * (0.12 + 0.88 * (0.5 - x / 0.09)) * 0.965], merilo: [1, 1, 0.22], kot: [0, 0.33, 0] });
      break;
    }
    case 'jabolka':
      g.dodaj(jabolko(), { barva: (x, y, z, _a, _b2, _c, c) => { c.set(0x8dbf3a).lerp(_b.set(0xe0452c), Math.max(0, Math.min(1, 0.5 + x * 14 + sum3(x * 60, y * 25, z * 60) * 0.5))); }, snov: L })
        .dodaj(kapsula(0.0032, 0.018, 8), { barva: P.lesTemen, na: [0.002, 0.036, 0], kot: [0, 0, -0.25] }); list(g, [0.016, 0.043, 0], [0.1, 1.5, 0.3], 0.9);
      break;
    case 'cesnje':
      for (const x of [-0.024, 0.024]) {
        g.dodaj(jabolko(), { barva: 0xb4122c, snov: L, na: [x, -0.02 - x * 0.12, 0], merilo: 0.62 }).dodaj(krogla(0.005, 8, 6), { barva: 0xffb3bd, snov: L, na: [x - 0.008, -0.01 - x * 0.12, 0.02], merilo: [1, 1.2, 0.4] })
          .dodaj(cev([[x, -0.008, 0], [x * 0.7, 0.022, 0], [0.004, 0.048, 0]], 0.0026, 8, 6), { barva: P.zelenaTemna });
      }
      list(g, [0.022, 0.045, 0], [0.1, 1.5, -0.3], 1);
      break;
    default: // bazilika: vejica, z licem listov obrnjena k igralcu
      for (const [f, d, m, b] of [[0, 0.026, 1.25, P.zelena], [1.15, 0.026, 1.15, 0x5a9a38], [-1.15, 0.026, 1.15, 0x5a9a38], [2.0, 0.02, 0.85, P.zelena], [-2.0, 0.02, 0.85, P.zelena], [0.5, 0.012, 0.7, P.zelenaSvetla], [-0.6, 0.012, 0.7, P.zelenaSvetla]] as const)
        list(g, [Math.sin(f) * d, Math.cos(f) * d + 0.004, m < 0.8 ? 0.012 : 0], [-1.3, f, 0], m, b, 0.72);
      g.dodaj(kapsula(0.0036, 0.03, 8), { barva: P.zelenaTemna, na: [0, -0.024, -0.002] });
  }
  return g;
}

export function modelSklede(): Gradnik {
  const g = new Gradnik();
  g.dodaj(vrtenina([[0, 0], [0.055, 0], [0.06, 0.006], [0.058, 0.012], [0.095, 0.04], [0.12, 0.085], [0.128, 0.104], [0.127, 0.11], [0.121, 0.11], [0.112, 0.084], [0.086, 0.044], [0.05, 0.02], [0, 0.017]], 40), { barva: P.turkizna, snov: 'lesk', dno: 0.2 })
    .dodaj(obroc(0.1245, 0.0058, 44, 10), { barva: P.vanilija, snov: 'lesk', na: [0, 0.108, 0], kot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 9; i++) { const f = (i * Math.PI * 2) / 9; g.dodaj(krogla(0.0095, 12, 8), { barva: i % 3 ? P.vanilija : P.rumena, snov: 'lesk', na: [0.1125 * Math.sin(f), 0.068, 0.1125 * Math.cos(f)], kot: [0.55, f, 0], merilo: [1, 1, 0.35] }); }
  return g;
}

/** Vrečka s kremo: izhodišče v dlani, konica v točki `konica`. */
export function vreckaKreme(konica: { y: number; z: number }, barva: number, pas: number): Gradnik {
  const L = Math.hypot(konica.y, konica.z), kot = Math.atan2(-konica.z, -konica.y), d = new Gradnik();
  const gube = (g: BufferGeometry, n: number, a: number): BufferGeometry => preoblikuj(g, (v) => { const f = Math.atan2(v.z, v.x), k = 1 + a * Math.cos(f * n); v.x *= k; v.z *= k; });
  d.dodaj(gube(vrtenina([[0.013, -L + 0.034], [0.026, -L + 0.06], [0.037, -0.02], [0.039, 0.01], [0.03, 0.036], [0.014, 0.053]], 28), 7, 0.018), { barva })
    .dodaj(obroc(0.0155, 0.0055, 24, 8), { barva: pas, snov: 'lesk', na: [0, 0.054, 0], kot: [Math.PI / 2, 0, 0] })
    .dodaj(gube(vrtenina([[0.013, 0.055], [0.024, 0.072], [0.038, 0.094], [0.034, 0.101], [0.014, 0.09], [0, 0.086]], 36), 6, 0.13), { barva })
    .dodaj(vrtenina([[0.0052, -L], [0.0062, -L], [0.0165, -L + 0.04], [0.0125, -L + 0.041]], 20), { barva: 0xa9adb0, snov: 'kovina' });
  return new Gradnik().vkljuci(d, [0, 0, 0], [kot, 0, 0]);
}

/** Kepica iztisnjene kreme z zasukanimi grebeni. */
export function kepicaKreme(r = 0.0125): Gradnik {
  const K = 14, g = preoblikuj(vrtenina([[r * 0.95, 0], [r * 1.12, r * 0.32], [r * 0.9, r * 0.62], [r * 0.82, r * 0.86], [r * 0.6, r * 1.12], [r * 0.3, r * 1.42], [0, r * 1.72]], K), (v) => {
    const f = Math.atan2(v.z, v.x) + v.y * 75, k = 1 + 0.085 * Math.cos(f * 4); v.x *= k; v.z *= k;
  });
  return new Gradnik().dodaj(brezSiva(g, K), { barva: P.bela, snov: 'lesk', dno: 0.2 });
}

/** Preoblikovana vrtenina ima na stiku dvojna oglišča; poenoti normale, da šiv ni viden. */
function brezSiva(g: BufferGeometry, seg: number): BufferGeometry {
  const n = g.getAttribute('normal'), v = n.count / (seg + 1);
  for (let i = 0; i < v; i++) { const b = seg * v + i, x = n.getX(i) + n.getX(b), y = n.getY(i) + n.getY(b), z = n.getZ(i) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

export function modelTorte(r: number, dno: number, vrh: number): Gradnik {
  const g = new Gradnik(), h = vrh - dno;
  const rob = (y0: number, y1: number, R: number, n: number, a: number, barva: number): void => {
    // glazura z valovitim spodnjim robom
    const o = preoblikuj(vrtenina([[R - 0.006, y0], [R, y0 + 0.004], [R, y0 + (y1 - y0) * 0.5], [R, y1 - 0.014], [R - 0.005, y1 - 0.004], [R - 0.016, y1], [0, y1]], 96), (v) => {
      const k = Math.max(0, 1 - (v.y - y0) / ((y1 - y0) * 0.55)); if (Math.hypot(v.x, v.z) > R * 0.8) v.y += a * k * Math.pow(Math.abs(Math.sin((Math.atan2(v.z, v.x) * n) / 2)), 0.7) - a * k * 0.6;
    });
    g.dodaj(brezSiva(o, 96), { barva, snov: 'lesk' });
  };
  g.dodaj(vrtenina([[0, dno], [r - 0.012, dno], [r - 0.004, dno + 0.008], [r - 0.004, dno + h * 0.5]], 64), { barva: 0xe9b05a, dno: 0.2 });
  rob(dno + h * 0.3, vrh - 0.012, r, 12, -0.012, 0xffefd0); rob(dno + h * 0.62, vrh, r + 0.0045, 12, -0.013, 0xf592a4);
  return g;
}
