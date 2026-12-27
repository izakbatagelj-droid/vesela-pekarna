/** Škatla s sestavinami in miza, na kateri jo igralec odpakira. */
import { Group } from 'three';
import type { SestavinaId } from '../../core/tipi';
import { Gradnik, skatla, valj, zaobljena } from '../kit/geo';
import { posodaVira } from '../hrana';

const LEP = 0xd3a066, TEMEN = 0xb07f48, TRAK = 0xf3e2bd, T = 0x2f867a;
export const ZABOJ = { w: 0.36, h: 0.25, d: 0.27 } as const;
const mreze = new Map<boolean, Gradnik>();
function karton(odprt: boolean): Gradnik {
  let g = mreze.get(odprt); if (g) return g; g = new Gradnik(); mreze.set(odprt, g); const { w, h, d } = ZABOJ, s = 0.008;
  g.dodaj(skatla(w, s, d), { barva: TEMEN, na: [0, s / 2, 0] });
  for (const z of [-1, 1]) g.dodaj(zaobljena(w, h - 0.004, s, 0.003), { barva: LEP, dno: 0.18, na: [0, h / 2, z * (d / 2 - s / 2)] });
  for (const x of [-1, 1]) { g.dodaj(zaobljena(s, h - 0.004, d, 0.003), { barva: 0xc8955b, dno: 0.18, na: [x * (w / 2 - s / 2), h / 2, 0] }); g.dodaj(zaobljena(0.004, 0.028, 0.09, 0.002), { barva: 0x7a5230, na: [x * (w / 2), h * 0.7, 0] }); }
  if (odprt) { for (const z of [-1, 1]) g.dodaj(zaobljena(w - 0.01, s * 0.8, d / 2, 0.003), { barva: 0xdcae76, na: [0, h - 0.052, z * (d / 2 + 0.044)], kot: [z * 0.9, 0, 0] }); for (const x of [-1, 1]) g.dodaj(zaobljena(0.11, s * 0.8, d - 0.02, 0.003), { barva: 0xd8a96f, na: [x * (w / 2 + 0.042), h - 0.033, 0], kot: [0, 0, -x * 0.65] }); }
  else { g.dodaj(zaobljena(w, s, d, 0.003), { barva: 0xdcae76, na: [0, h, 0] }).dodaj(zaobljena(w + 0.004, 0.0035, 0.055, 0.001), { barva: TRAK, na: [0, h + 0.005, 0] }); for (const x of [-1, 1]) g.dodaj(skatla(0.003, 0.07, 0.055), { barva: TRAK, na: [x * (w / 2 + 0.001), h - 0.035, 0] }); }
  // nalepka pekarne na obeh dolgih stranicah
  for (const z of [-1, 1]) { g.dodaj(zaobljena(0.15, 0.1, 0.003, 0.0012), { barva: 0xfff4dd, na: [0.06, h * 0.46, z * (d / 2 + 0.001)] }).dodaj(valj(0.034, 0.034, 0.004, 20), { barva: 0xf2ac3f, na: [0.025, h * 0.46, z * (d / 2 + 0.003)], kot: [Math.PI / 2, 0, 0] }); for (const [y, l] of [[0.52, 0.05], [0.42, 0.035]] as const) g.dodaj(skatla(l, 0.01, 0.002), { barva: T, na: [0.07 + l / 2, h * y, z * (d / 2 + 0.003)] }); }
  return g;
}
const karton3D = new Map<boolean, Group>();
export function zaboj(odprt: boolean, zavoji: readonly SestavinaId[]): Group {
  let k = karton3D.get(odprt); if (!k) { k = karton(odprt).zgradi('zaboj'); karton3D.set(odprt, k); } const v = new Group(); v.add(k.clone());
  if (odprt) zavoji.forEach((s, i) => { const m = posodaVira(s); m.position.set((i % 2 ? 1 : -1) * 0.078, 0.085, (i < 2 ? -1 : 1) * 0.056); m.scale.setScalar(0.88); v.add(m); });
  return v;
}

/** Miza ob vratih; izhodišče je na vrhu plošče, noge segajo pod tla, ker se višina prilagodi igralcu. */
export function mizaZaRazklad(): Group {
  const g = new Gradnik(), LES = 0xb87a45;
  g.dodaj(zaobljena(0.52, 0.036, 0.46, 0.012), { barva: LES, snov: 'les', na: [0, -0.018, 0] }).dodaj(zaobljena(0.46, 0.05, 0.4, 0.01), { barva: 0xf4e6cc, na: [0, -0.06, 0] }).dodaj(zaobljena(0.46, 0.02, 0.38, 0.008), { barva: LES, snov: 'les', na: [0, -0.5, 0] });
  for (const x of [-0.205, 0.205]) for (const z of [-0.17, 0.17]) g.dodaj(zaobljena(0.04, 1.2, 0.04, 0.008), { barva: 0xf4e6cc, na: [x, -0.66, z] });
  return g.zgradi('miza-razklad');
}
