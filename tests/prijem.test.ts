import { describe, expect, it } from 'vitest';
import { KOSI, MESTA, OKVIRJI } from '../src/data/postavitev';
import { DOSEG_KOSA, ocenaTarce } from '../src/vr/interakcija';

describe('prijem in koš, kot ju je razkril cel dan s krmilniki', () => {
  it('dlan nad kosom ne vzame sosednjega kosa iz druge roke, predaja tik ob njem pa deluje', () => {
    const lezi = ocenaTarce(0.033, 0.055, false), soseda = ocenaTarce(0.118, 0.055, true); // izmerjeno pri cvrtniku, razmik 12 cm
    expect(soseda - lezi).toBeGreaterThan(0.05); // več kot 5 cm rezerve za netočen gib (prej 1,8 cm)
    expect(ocenaTarce(0.03, 0.055, true)).toBeLessThan(ocenaTarce(0.03, 0.055, false));
    // stvar v roki sega pred prste: izmerjeno pri cvrtniku 7,2 cm od dlani, ki je 3,3 cm od svojega krofa
    expect(ocenaTarce(0.072, 0.055, true, 0, 0.033)).toBeGreaterThan(ocenaTarce(0.033, 0.055, false) + 0.03);
    // hlebec v roki nad pekačem: rob pekača (r 5,5 cm, prednost 1 cm) ga ne sme izpodriniti
    expect(ocenaTarce(0.06, 0.055, true)).toBeLessThan(ocenaTarce(0.02, 0.055, false, 0.01));
  });
  it('nobeno odlagalno mesto ni v dosegu koša', () => {
    for (const m of MESTA) {
      const o = OKVIRJI[m.postaja], c = Math.cos(o.yaw), s = Math.sin(o.yaw), x = o.x + m.na[0] * c + m.na[2] * s, z = o.z - m.na[0] * s + m.na[2] * c;
      for (const k of KOSI) expect(Math.hypot(k.x - x, k.z - z), `${m.id} ob košu`).toBeGreaterThan(DOSEG_KOSA + 0.02);
    }
  });
});
