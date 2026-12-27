import { Plosca, type OkvirPlosce } from './plosca';

/** Priporočene velikosti plošč (m), gostota teksture in oblika. Zasloni so umerjeni nanje. */
export const VELIKOSTI = {
  zaslon: [1.0, 0.72, 1400, {}],
  premor: [0.72, 0.6, 1400, {}],
  pomoc: [0.64, 0.36, 1400, { polmer: 0.05 }],
  vadnica: [0.72, 0.56, 1300, { oblika: 'vadnica', polmer: 0.075, debelina: 0.03 }],
  kako: [0.96, 0.72, 1300, {}],
  tablaNarocil: [0.96, 0.62, 1200, {}],
  stanje: [0.46, 0.34, 1300, { polmer: 0.045, debelina: 0.02 }],
  obvestilo: [0.62, 0.155, 1300, { polmer: 0.0775, debelina: 0.018 }],
  sumniki: [0.7, 0.5, 1300, {}],
  zmogljivost: [0.42, 0.24, 1200, { polmer: 0.03, debelina: 0.014 }],
} as const satisfies Record<string, readonly [number, number, number, OkvirPlosce]>;
export type VrstaPlosce = keyof typeof VELIKOSTI;
export const ustvariPlosco = (v: VrstaPlosce): Plosca => { const [w, h, g, o] = VELIKOSTI[v]; return new Plosca(w, h, g, o); };

export { Plosca, type OkvirPlosce } from './plosca';
export * from './ikone';
export { BARVE, VEL, type Gumb, type Ikone, type Potrditev } from './risba';
export * as risba from './risba';
export * from './zasloni-meni';
export * from './zasloni-dan';
export * from './zasloni-trgovina';
export * from './zasloni-dobava';
export * from './zasloni-igra';
export * from './knjiga';
