import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DELI_LIKA, preberi } from '../src/view/liki/priprava';
import { LIKI } from '../src/view/liki/videz';

const M = 'src/view/liki/', b = readFileSync(`${M}liki.bin`), { kazalo, liki } = preberi(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);

describe('vnaprej pripravljeni liki', () => {
  it('datoteka ustreza trenutni kodi (sicer: node scripts/speci-like.mjs)', () => {
    const h = createHash('sha1'); for (const f of ['gradnja', 'obraz', 'oblacila', 'videz', 'priprava', 'telo']) h.update(readFileSync(`${M}${f}.ts`));
    expect(kazalo.odtis).toBe(h.digest('hex').slice(0, 12));
  });
  it('vseh 15 likov je v proračunu 7000 trikotnikov in brez neveljavnih števil', () => {
    expect([...liki.keys()]).toEqual([...LIKI]);
    for (const [id, g] of liki) {
      const tr = DELI_LIKA.reduce((s, d) => s + g[d].index!.count / 3 * (d === 'nadlaket' ? 2 : 1), 0);
      expect(tr, id).toBeLessThanOrEqual(7000);
      for (const d of DELI_LIKA) expect(g[d].getAttribute('position').array.every(Number.isFinite), `${id}/${d}`).toBe(true);
    }
  });
});
