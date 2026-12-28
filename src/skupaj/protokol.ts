import type { Gost, Predmet, Shranjeno, Tek } from '../core/stanje';

export type Tocka = [number, number, number];
export type Zasuk = [number, number, number, number];
export interface DelPoze { p: Tocka; q: Zasuk }
export interface Poza {
  n: number;
  glava: DelPoze;
  leva: (DelPoze & { stisk: number; kazalec: number }) | null;
  desna: (DelPoze & { stisk: number; kazalec: number }) | null;
}

type Entiteta = { id: number };
interface RazlikaSeznama<T extends Entiteta> { spremembe: T[]; odstrani: number[] }
export interface Razlika {
  profil?: Partial<Shranjeno['profil']>;
  brezJutra?: true;
  tek?: Partial<Omit<Tek, 'predmeti' | 'gostje'>>;
  predmeti?: RazlikaSeznama<Predmet>;
  gostje?: RazlikaSeznama<Gost>;
}

function spremembe<T extends object>(prej: T, zdaj: T): Partial<T> | undefined {
  const izid: Partial<T> = {};
  for (const k of Object.keys(zdaj) as (keyof T)[]) {
    if (JSON.stringify(prej[k]) !== JSON.stringify(zdaj[k])) izid[k] = zdaj[k];
  }
  return Object.keys(izid).length ? izid : undefined;
}

function seznam<T extends Entiteta>(prej: T[], zdaj: T[]): RazlikaSeznama<T> | undefined {
  const stari = new Map(prej.map((x) => [x.id, x]));
  const razlika: T[] = [];
  for (const x of zdaj) {
    if (JSON.stringify(stari.get(x.id)) !== JSON.stringify(x)) razlika.push(x);
    stari.delete(x.id);
  }
  return razlika.length || stari.size ? { spremembe: razlika, odstrani: [...stari.keys()] } : undefined;
}

export function izlociSpremembe(prej: Shranjeno, zdaj: Shranjeno): Razlika {
  const d: Razlika = {};
  const profil = spremembe(prej.profil, zdaj.profil);
  if (profil) d.profil = profil;
  if (prej.tek && zdaj.tek) {
    const { predmeti: stari, gostje: stariGostje, ...stariTek } = prej.tek;
    const { predmeti, gostje, ...tek } = zdaj.tek;
    if (prej.tek.jutro && !zdaj.tek.jutro) d.brezJutra = true;
    const delta = spremembe(stariTek, tek);
    if (delta) d.tek = delta;
    const p = seznam(stari, predmeti);
    const g = seznam(stariGostje, gostje);
    if (p) d.predmeti = p;
    if (g) d.gostje = g;
  }
  return d;
}

function uporabiSeznam<T extends Entiteta>(prej: T[], d?: RazlikaSeznama<T>): T[] {
  if (!d) return prej;
  const poId = new Map(prej.map((x) => [x.id, x]));
  for (const i of d.odstrani) poId.delete(i);
  for (const x of d.spremembe) poId.set(x.id, x);
  return [...poId.values()];
}

export function uporabiSpremembe(prej: Shranjeno, d: Razlika): Shranjeno {
  const stanje: Shranjeno = {
    ...prej,
    profil: { ...prej.profil, ...d.profil },
    tek: prej.tek && {
      ...prej.tek, ...d.tek,
      predmeti: uporabiSeznam(prej.tek.predmeti, d.predmeti),
      gostje: uporabiSeznam(prej.tek.gostje, d.gostje),
    },
  };
  if (d.brezJutra && stanje.tek) delete stanje.tek.jutro;
  return stanje;
}

export function podpis(s: Shranjeno): number {
  // Podpis sprememb je namenjen zaznavi neusklajenosti med replikama.
  const niz = JSON.stringify(s, (_k, x: unknown) =>
    x !== null && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
      : x);
  let h = 2166136261;
  for (let i = 0; i < niz.length; i++) h = Math.imul(h ^ niz.charCodeAt(i), 16777619);
  return h >>> 0;
}
