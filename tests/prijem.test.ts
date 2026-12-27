import { describe, expect, it } from 'vitest';
import { KOSI, MESTA, OKVIRJI } from '../src/data/postavitev';
import { DOSEG_KOSA, ocenaTarce } from '../src/vr/interakcija';

describe('prijem in koš, kot ju je razkril cel dan s krmilniki', () => {
  it('dlan nad kosom ne vzame sosednjega kosa iz druge roke, predaja tik ob njem pa deluje', () => {
    const lezi = ocenaTarce(0.033, 0.055, false), soseda = ocenaTarce(0.118, 0.055, true); // izmerjeno pri cvrtniku, razmik 12 cm
    expect(soseda - lezi).toBeGreaterThan(0.05); // več kot 5 cm rezerve za netočen gib (prej 1,8 cm)
    expect(ocenaTarce(0.03, 0.055, true)).toBeLessThan(ocenaTarce(0.03, 0.055, false));
    // stvar v roki sega pred prste: 5 cm od dlani ne sme izpodriniti kosa, na katerem je dlan
    for (const d of [0.05, 0.06, 0.07]) expect(ocenaTarce(d, 0.055, true), `${d}`).toBeGreaterThan(ocenaTarce(0.01, 0.055, false));
  });
  it('nobeno odlagalno mesto ni v dosegu koša', () => {
    for (const m of MESTA) {
      const o = OKVIRJI[m.postaja], c = Math.cos(o.yaw), s = Math.sin(o.yaw), x = o.x + m.na[0] * c + m.na[2] * s, z = o.z - m.na[0] * s + m.na[2] * c;
      for (const k of KOSI) expect(Math.hypot(k.x - x, k.z - z), `${m.id} ob košu`).toBeGreaterThan(DOSEG_KOSA + 0.02);
    }
  });
});
