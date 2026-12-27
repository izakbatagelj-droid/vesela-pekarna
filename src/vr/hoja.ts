/** Prosta hoja z levo palico: smer je smer pogleda, ovire so pravokotniki in krogi v tlorisu. Brez odvisnosti od three, da jo preverijo testi. */
export interface Pravokotnik { x0: number; x1: number; z0: number; z1: number }
export interface Krog { x: number; z: number; r: number }

/** Polmer telesa: ob pultu ostane igralec natanko tam, kjer so vsa mesta na dosegu. */
export const TELO = 0.2;
export const HITROST = 1.6;
/** Hodljivi del prostora; zadnja stran je rob kuhinjskega pulta. */
export const TLA: Pravokotnik = { x0: -4, x1: 4, z0: -3.78, z1: 1.75 };
/** Stalno pohištvo, odčitano iz modela pekarne (višina 0,12–1,55 m). */
export const POHISTVO: readonly Pravokotnik[] = [
  { x0: -2.75, x1: 1.35, z0: -0.9, z1: -0.25 }, // prodajni pult
  { x0: -4.1, x1: -3.35, z0: -0.25, z1: 1.28 }, // okraševanje
  { x0: 3.35, x1: 4.1, z0: -0.55, z1: 1.05 }, // pijače
  { x0: -4.1, x1: -3.52, z0: -3.6, z1: -1.05 }, // klop
  { x0: 3.15, x1: 4.1, z0: -3.6, z1: -3.0 }, // rastlina ob vratih
  { x0: -4.1, x1: 2.2, z0: -4.4, z1: -3.4 }, { x0: 3.2, x1: 4.1, z0: -4.4, z1: -3.4 }, // sprednja stena; med njima so vrata, kjer se stopi na prag
  { x0: 3.38, x1: 4.1, z0: -1.05, z1: -0.55 }, // miza za razklad
];
export const OKROGLO: readonly Krog[] = [
  { x: 0.68, z: -0.07, r: 0.17 }, { x: 3.62, z: 1.2, r: 0.17 }, // koša
  { x: 3.3, z: -1.8, r: 0.35 }, { x: 3.3, z: -2.3, r: 0.2 }, { x: 3.3, z: -1.2, r: 0.2 }, // miza in stola
  { x: 3.3, z: 1.7, r: 0.27 }, // lutka
];

/** Predznačena razdalja do pravokotnika (znotraj negativna) in smer ven. */
function pravokotnik(o: Pravokotnik, x: number, z: number, n: [number, number]): number {
  const cx = Math.max(o.x0, Math.min(o.x1, x)), cz = Math.max(o.z0, Math.min(o.z1, z)), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
  if (d > 1e-9) { n[0] = dx / d; n[1] = dz / d; return d; }
  const r = [x - o.x0, o.x1 - x, z - o.z0, o.z1 - z], i = r.indexOf(Math.min(...r)); n[0] = i === 0 ? -1 : i === 1 ? 1 : 0; n[1] = i === 2 ? -1 : i === 3 ? 1 : 0; return -r[i]!;
}
function krog(o: Krog, x: number, z: number, n: [number, number]): number { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1e-6; n[0] = dx / d; n[1] = dz / d; return d - o.r; }
const _n: [number, number] = [0, 0];

/**
 * Korak iz (x, z) za (dx, dz) z drsenjem ob ovirah. Kdor se s pravim telesom že nagiba čez oviro, ni odrinjen, globlje vanjo pa s palico ne more.
 */
export function stopi(x: number, z: number, dx: number, dz: number, gibljive: readonly Krog[] = []): [number, number] {
  const L = Math.hypot(dx, dz), delov = Math.max(1, Math.ceil(L / 0.05)); let px = x, pz = z;
  for (let k = 0; k < delov; k++) {
    const zx = px, zz = pz; let nx = px + dx / delov, nz = pz + dz / delov;
    const odrini = (f: (x: number, z: number) => number): void => { const prej = Math.min(TELO, f(zx, zz)), d = f(nx, nz); if (d < prej - 1e-9) { nx += _n[0] * (prej - d); nz += _n[1] * (prej - d); } };
    for (let i = 0; i < 5; i++) {
      for (const o of POHISTVO) odrini((a, b) => pravokotnik(o, a, b, _n)); for (const o of OKROGLO) odrini((a, b) => krog(o, a, b, _n)); for (const o of gibljive) odrini((a, b) => krog(o, a, b, _n));
      odrini((a) => { _n[0] = 1; _n[1] = 0; return a - TLA.x0; }); odrini((a) => { _n[0] = -1; _n[1] = 0; return TLA.x1 - a; }); odrini((_, b) => { _n[0] = 0; _n[1] = 1; return b - TLA.z0; }); odrini((_, b) => { _n[0] = 0; _n[1] = -1; return TLA.z1 - b; });
    }
    // zagozden kot med dvema ovirama: raje obstane, kot da bi šel skoznjo
    if (globina(nx, nz, gibljive) < Math.min(TELO, globina(zx, zz, gibljive)) - 0.0005) break;
    px = nx; pz = nz;
  }
  return [px, pz];
}
/** Najmanjša razdalja do katere koli ovire (negativna, če je točka v njej). */
export function globina(x: number, z: number, gibljive: readonly Krog[] = []): number {
  let d = Math.min(x - TLA.x0, TLA.x1 - x, z - TLA.z0, TLA.z1 - z); for (const o of POHISTVO) d = Math.min(d, pravokotnik(o, x, z, _n)); for (const o of OKROGLO) d = Math.min(d, krog(o, x, z, _n)); for (const o of gibljive) d = Math.min(d, krog(o, x, z, _n)); return d;
}
