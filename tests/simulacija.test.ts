import { describe, expect, it } from 'vitest';
import { simuliraj } from '../src/sim/simulacija';
import { POCASEN } from '../src/sim/igralec';

describe('simulacija 30 dni', () => {
  for (const tezavnost of ['lahka', 'srednja', 'tezka'] as const) {
    it(`${tezavnost}: 30/30 brez nadgradenj, z vmesnim shranjevanjem`, () => { const r = simuliraj({ tezavnost, vmesnoShranjevanje: true }); expect(r.napaka).toBeNull(); expect(r.dni).toBe(30); expect(r.igra.profil.koncano).toBe(true); expect(Object.values(r.igra.profil.nadgradnje).every((x) => x === 0)).toBe(true); });
    it(`${tezavnost}: pot do 90 zvezdic z nakupi`, () => { const r = simuliraj({ tezavnost, nadgradnje: true, zvezdice90: true }); expect(r.napaka).toBeNull(); expect(r.zvezdic).toBe(90); expect(r.igra.profil.dosezki).toEqual(expect.arrayContaining(['zvezdic-90', 'konec', 'vsi-recepti', 'vsi-gostje', 'marica', 'oskar', 'pika', 'maja', 'brin'])); });
  }
  it('počasnejši igralec na lahki stopnji konča zgodbo', () => { const r = simuliraj({ tezavnost: 'lahka', tempo: POCASEN }); expect(r.napaka).toBeNull(); expect(r.dni).toBe(30); });
});
