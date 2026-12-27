import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import posnetki from '../src/data/posnetki.json';
import { izgovorljive, kosGovora, kosiGovora, normaliziraj } from '../src/core/govor';
import { prosnja } from '../src/core/slovnica';
import { prilagodi } from '../src/core/narocila';
import { DNEVI } from '../src/data/dnevi';
import { ZGODBICE } from '../src/data/pogovori';
import { STRANKE, STRANKA_IDS } from '../src/data/stranke';
import { Igra } from '../src/core/igra';
import { cakaj, nova } from './pomoc';

describe('govor gostov', () => {
  it('kosi so znotraj datotek, usta pa trajajo toliko kot zvok', () => {
    for (const [kdo, k] of Object.entries(posnetki)) {
      const f = new URL(`../public/glas/${kdo}.bin`, import.meta.url); expect(existsSync(f), kdo).toBe(true); const v = statSync(f).size;
      for (const [kljuc, x] of Object.entries(k as unknown as Record<string, [number, number, number, string, string]>)) {
        expect(kljuc).toBe(normaliziraj(kljuc)); expect(x[0] + x[1], `${kdo} ${kljuc}`).toBeLessThanOrEqual(v); expect(x[3].length).toBe(x[4].length); expect(Math.abs(x[3].length / 30 - x[2]), `${kdo} ${kljuc}`).toBeLessThan(0.06); expect(/[8-9a-z]/.test(x[3]), `${kdo} ${kljuc}: usta`).toBe(true);
      }
    }
  });
  it('vsak gost ima glas za pozdrav, zahvalo in obe zgodbici', () => {
    for (const k of STRANKA_IDS) { const s = STRANKE[k]; for (const b of [s.prvic[0]!, ...s.znova, ...s.hvala, s.nestrpno[0]!, s.odhod[0]!, ...ZGODBICE[k]]) expect(kosGovora(k, normaliziraj(b)), `${k}: ${b}`).toBeDefined(); }
  });
  it('vsa naročila zgodbe na vseh težavnostih so izgovorjena v celoti', () => {
    for (const d of DNEVI) for (const g of d.gostje) for (const n of [2, 3, 5]) {
      const v = prilagodi(g, 3, n), b = prosnja(v, STRANKE[g.kdo].slog === 2 ? 1 : STRANKE[g.kdo].slog), kosi = kosiGovora(g.kdo, b);
      expect(kosi.join(' '), `${d.n}. dan, ${g.kdo}: ${b}`).toBe(normaliziraj(b)); expect(kosi, 'celo naročilo v enem posnetku').toHaveLength(1); for (const x of v) expect(izgovorljive(g.kdo, x.izdelek)).toContain(x.n);
    }
  });
  it('neposnet stavek izpusti, napako na pladnju pa pove na splošno', () => {
    expect(kosiGovora('brin', 'Tega ni v posnetkih. Tri žemlje, prosim.')).toEqual(['tri žemlje', 'prosim']);
    expect(kosiGovora('brin', 'Neznan stavek.')).toEqual([]); expect(kosiGovora('brin', 'En krof? Tega nisem naročil.', true)).toEqual(['nekaj je odveč']); expect(kosiGovora('brin', 'Še trije kruhi, prosim.', true)).toEqual(['še nekaj manjka prosim']); expect(kosiGovora('brin', 'Še en burek, prosim.', true)).toEqual(['še', 'en burek', 'prosim']); expect(kosiGovora('brin', 'Pet tort je odveč.', true)).toEqual(['nekaj je odveč']); expect(kosiGovora('brin', 'Štrudelj mora še v peko.', true)).toEqual(['hm to še ni čisto prav']);
  });
  it('gost med čakanjem pove dve različni zgodbici, ogovorjen pa še naslednjo', () => {
    const g: Igra = nova({ gostje: [{ kdo: 'brin', kaj: [{ izdelek: 'kruh', n: 1 }], embalaza: 'brez' }] }), vse: string[] = [];
    for (let i = 0; i < 60; i++) { cakaj(g, 1); for (const d of g.preberiDogodke()) if (d.t === 'govor') vse.push(d.besedilo); }
    expect(new Set(vse.filter((b) => ZGODBICE.brin.includes(b))).size).toBe(2);
    cakaj(g, 9); g.preberiDogodke(); expect(g.ogovori().ok).toBe(true); expect(g.preberiDogodke().filter((d) => d.t === 'govor')).toHaveLength(1);
    expect(g.ogovori().ok).toBe(true); expect(g.preberiDogodke()).toHaveLength(0); // ne prekine samega sebe
  });
});
