import { SOBA } from '../data/postavitev';

/**
 * Prosto mesto na kateri koli ravni površini: `prosto:<p|s>/<x>,<y>,<z>,<yaw>` v milimetrih in stopinjah.
 * p = višina je merjena od vrha pulta (dvigne se s pultom), s = od tal.
 */
export interface ProstoMesto { pult: boolean; x: number; y: number; z: number; yaw: number }
const OBLIKA = /^prosto:([ps])\/(-?\d{1,4}),(-?\d{1,4}),(-?\d{1,4}),(-?\d{1,3})$/;
export const jeProsto = (m: string): boolean => m.startsWith('prosto:');
export const zapisiProsto = (m: ProstoMesto): string => { const c = (v: number): number => Math.round(v * 1000) || 0; return `prosto:${m.pult ? 'p' : 's'}/${c(m.x)},${c(m.y)},${c(m.z)},${Math.round((m.yaw * 180) / Math.PI) % 360 || 0}`; };
export function beriProsto(m: string): ProstoMesto | null {
  const r = OBLIKA.exec(m); if (!r) return null; const [x, y, z, a] = [r[2], r[3], r[4], r[5]].map(Number) as [number, number, number, number];
  if (x / 1000 < SOBA.x0 || x / 1000 > SOBA.x1 || z / 1000 < SOBA.z0 || z / 1000 > SOBA.z1 || Math.abs(y) > 2000) return null;
  return { pult: r[1] === 'p', x: x / 1000, y: y / 1000, z: z / 1000, yaw: (a * Math.PI) / 180 };
}
/** Toliko stvari je lahko hkrati odloženih po pekarni; več bi upočasnilo izris na očalih. */
export const NAJVEC_PROSTIH = 30;
