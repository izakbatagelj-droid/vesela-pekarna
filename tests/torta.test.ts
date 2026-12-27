import { describe, expect, it } from 'vitest';
import type { Okras } from '../src/core/tipi';
import { PRIMER_TORTE, torta } from '../src/view/hrana/torta';
import { Model } from '../src/view/hrana/zmes';

const zgradi = (okrasi: Okras[]): { tr: number; ms: number } => { const m = new Model(), t = performance.now(); torta(m, { id: 'torta', k: 4, n: 0, t: 0, p: 1, okrasi } as never); return { tr: m.h.trikotnikov, ms: performance.now() - t }; };
describe('torta', () => {
  it('nov okras zgradi samo ta okras', () => {
    zgradi(PRIMER_TORTE); const osnova = zgradi(PRIMER_TORTE), dodan: Okras = { v: 'krema', kot: 1.234, r: 0.4, b: 'roza' }, vec = zgradi([...PRIMER_TORTE.slice(1), dodan]); expect(vec.tr).toBe(osnova.tr); // vrtnica zamenja vrtnico
    const casi: number[] = []; for (let i = 0; i < 12; i++) casi.push(zgradi([...PRIMER_TORTE.slice(0, 14), { ...dodan, kot: i * 0.31 }]).ms); casi.sort((a, b) => a - b); expect(casi[6]!).toBeLessThan(8); console.log(`nov okras: mediana ${casi[6]!.toFixed(2)} ms`);
  });
  it('60 okrasov ostane v proračunu', () => { expect(zgradi(Array.from({ length: 60 }, (_, i): Okras => ({ v: (['krema', 'krema', 'posip', 'jagoda', 'borovnica', 'svecka'] as const)[i % 6]!, kot: i * 0.7, r: 0.25 + ((i * 37) % 60) / 100, b: 'vanilija' }))).tr).toBeLessThan(12_000); });
});
