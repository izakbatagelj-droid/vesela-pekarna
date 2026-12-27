import { describe, expect, it } from 'vitest';
import { CILJI, VRSTA } from '../src/data/postavitev';
import { globina, stopi, TELO, TLA } from '../src/vr/hoja';
import { novProfil } from '../src/core/igra';

describe('prosta hoja', () => {
  it('je privzeta, teleport ostaja izbira', () => { expect(novProfil().nastavitve.hoja).toBe(true); });
  it('naključna hoja nikoli ne pride v pult, steno, pohištvo, gosta ali robota', () => {
    const gibljive = [...VRSTA.map((v) => ({ x: v.x, z: v.z, r: 0.22 })), { x: -2.35, z: 0.88, r: 0.24 }]; let r = 7; const nak = (): number => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) {
      let [x, z] = [CILJI[i % CILJI.length]!.x, 0.3 + (i % 3) * 0.05], kot = nak() * 7;
      for (let n = 0; n < 1500; n++) { if (nak() < 0.05) kot += (nak() - 0.5) * 3; const L = nak() < 0.02 ? 0.4 : 0.03; [x, z] = stopi(x, z, Math.cos(kot) * L, Math.sin(kot) * L, gibljive); expect(globina(x, z, gibljive), `${x.toFixed(2)}, ${z.toFixed(2)}`).toBeGreaterThan(TELO - 0.02); expect(z).toBeLessThan(TLA.z1); }
    }
  });
  it('peš je dosegljiva vsaka postaja in tudi prostor za goste', () => {
    const videno = new Set<string>(), k = (x: number, z: number): string => `${Math.round(x / 0.1)},${Math.round(z / 0.1)}`, vrsta: [number, number][] = [[0, 0.5]]; videno.add(k(0, 0.5));
    while (vrsta.length) { const [x, z] = vrsta.pop()!; for (const [a, b] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]] as const) { const p = stopi(x, z, a, b), q = k(...p); if (!videno.has(q)) { videno.add(q); vrsta.push(p); } } }
    for (const c of CILJI) expect([...videno].some((q) => { const [x, z] = q.split(',').map((v) => Number(v) * 0.1); return Math.hypot(x! - c.x, z! - c.z) < 0.13; }), c.ime).toBe(true);
    expect(videno.has(k(0, -2))).toBe(true); expect(videno.has(k(-3.1, -2))).toBe(true);
  });
  it('ob pultu drsi vzdolž, nagnjenega igralca ne odrine', () => {
    const [x, z] = stopi(0, -0.02, 0.3, -0.3); expect(z).toBeCloseTo(-0.05, 2); expect(x).toBeGreaterThan(0.2);
    expect(stopi(0, -0.3, 0, 0)).toEqual([0, -0.3]); expect(stopi(0, -0.3, 0, -0.2)[1]).toBeGreaterThan(-0.31); expect(stopi(0, -0.3, 0, 0.2)[1]).toBeGreaterThan(-0.2);
  });
});
