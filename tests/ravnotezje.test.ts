import { describe, expect, it } from 'vitest';
import { izmeri, type Meritev } from '../src/sim/simulacija';
import { IZKUSEN, POVPRECEN, ZACETNIK } from '../src/sim/igralec';

const povp = (m: Meritev[], f: (x: Meritev) => number): number => m.reduce((a, x) => a + f(x), 0) / m.length;

describe('ravnotežje z igralcem, ki se moti', () => {
  it('nerodni začetnik na lahki stopnji opravi vsak dan v največ dveh poskusih', () => {
    const m = izmeri('lahka', ZACETNIK, 4);
    expect(m.filter((x) => x.vDveh < 1).map((x) => x.dan)).toEqual([]);
    expect(povp(m, (x) => x.zazganih), 'začetnik mora res delati napake').toBeGreaterThan(0.3);
    expect(povp(m, (x) => x.cas) / 60).toBeLessThan(11);
  });
  it('srednja je izziv, težka zahtevna in brez nadgradenj izvedljiva', () => {
    const s = izmeri('srednja', POVPRECEN, 3), t = izmeri('tezka', POVPRECEN, 3), i = izmeri('tezka', IZKUSEN, 3);
    expect(povp(s, (x) => x.prvic)).toBeGreaterThan(0.9); expect(povp(t, (x) => x.odslo)).toBeGreaterThan(povp(s, (x) => x.odslo) * 2);
    expect(povp(t, (x) => x.zvezdic)).toBeLessThan(povp(s, (x) => x.zvezdic)); expect(povp(i, (x) => x.prvic)).toBeGreaterThan(0.9);
    for (const x of [s, i]) { const min = povp(x, (y) => y.cas) / 60; expect(min).toBeGreaterThan(5); expect(min).toBeLessThan(10); }
  });
});
