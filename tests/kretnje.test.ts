import { describe, expect, it } from 'vitest';
import { RECEPTI } from '../src/data/recepti';
import { IZDELEK_IDS } from '../src/data/izdelki';
import type { Opravilo } from '../src/core/tipi';
import { Kretnja } from '../src/vr/kretnje';

const dt = 1 / 72;
const potek = (op: Opravilo, f: (t: number) => { x?: number; y?: number; z?: number; s?: boolean; n?: number }, sek = 3): number => { const k = new Kretnja(); let v = 0; for (let t = 0; t < sek; t += dt) { const p = f(t); v += k.posodobi(op, { x: p.x ?? 0, y: p.y ?? 0.02, z: p.z ?? 0, kx: 0, ky: 0, kz: 0, r: 0.07, sprozilec: !!p.s, dt, nagib: p.n ?? 0 }); } return v; };
const krog = (t: number): { x: number; z: number } => ({ x: Math.cos(t * 8) * 0.05, z: Math.sin(t * 8) * 0.05 });
describe('kretnje', () => {
  const vse = new Set(IZDELEK_IDS.flatMap((i) => RECEPTI[i].koraki.map((k) => k.op)));
  for (const op of vse) { if (op === 'dodaj' || op === 'peci' || op === 'okrasi') continue; it(`${op}: gib naredi delo, mirna roka ne`, () => {
    const mirna = potek(op, () => ({ y: 0.02 })), rez = ['zarezi', 'razdeli', 'izrezi', 'narezi'].includes(op), giba = potek(op, (t) => rez ? { y: 0.06 + Math.sin(t * 8) * 0.07 } : op === 'obrni' ? { y: 0.05 + Math.sin(t * 12) * 0.06 } : ['napolni', 'nalij', 'odstrani', 'stisni'].includes(op) ? { ...krog(t), s: true } : krog(t));
    expect(mirna).toBeLessThanOrEqual(1); if (!rez) expect(mirna).toBe(0); expect(giba).toBeGreaterThanOrEqual(1);
  }); }
  it('rez šteje enkrat na zamah in ne med vlečenjem', () => { expect(potek('zarezi', (t) => ({ y: 0.08 - Math.min(0.08, t) }), 1)).toBe(1); expect(potek('zarezi', (t) => ({ y: 0.07 + Math.cos(t * Math.PI * 2) * 0.07 }), 3)).toBe(3); });
  it('teleport ali preskok sledenja ne naredi dela; daleč od kosa se nič ne zgodi', () => { expect(potek('oblikuj', (t) => ({ x: Math.floor(t * 72) % 2 ? 0.4 : 0 }))).toBe(0); expect(potek('gneti', (t) => ({ ...krog(t), x: 1 + krog(t).x }))).toBe(0); });
  it('hitrost sličic ne vpliva na količino dela', () => { const m = (h: number): number => { const k = new Kretnja(); let v = 0; for (let t = 0; t < 2; t += 1 / h) { const p = krog(t); v += k.posodobi('oblikuj', { x: p.x, y: 0.02, z: p.z, kx: 0, ky: 0, kz: 0, r: 0.07, sprozilec: false, dt: 1 / h, nagib: 0 }); } return v; }; expect(m(36) / m(120)).toBeCloseTo(1, 1); });
});
