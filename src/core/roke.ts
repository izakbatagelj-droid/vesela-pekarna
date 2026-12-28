import type { Roka } from './tipi';

export type Igralec = 1 | 2;
export type MestoRoke = 'roka.leva' | 'roka.desna' | 'roka2.leva' | 'roka2.desna';
export type RokaIgralca = Roka | MestoRoke;

const MESTA: Record<Igralec, Record<Roka, MestoRoke>> = {
  1: { leva: 'roka.leva', desna: 'roka.desna' },
  2: { leva: 'roka2.leva', desna: 'roka2.desna' },
};

export const ROKI = ['leva', 'desna'] as const;

export function rokaIgralca(igralec: Igralec, stran: Roka): MestoRoke {
  return MESTA[igralec][stran];
}

export function mestoRoke(roka: RokaIgralca): MestoRoke {
  return roka === 'leva' || roka === 'desna' ? rokaIgralca(1, roka) : roka;
}

export function jeRoka(mesto: string): mesto is MestoRoke {
  return mesto === 'roka.leva' || mesto === 'roka.desna' || mesto === 'roka2.leva' || mesto === 'roka2.desna';
}

export function stranRoke(mesto: MestoRoke): Roka {
  return mesto.endsWith('.leva') ? 'leva' : 'desna';
}
