import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Zvok, type Ucinek, type Zanka } from '../src/view/zvok';
import { UCINKI } from '../src/view/zvok/ucinki';
import { ZANKE } from '../src/view/zvok/zanke';
import { GLASOVI } from '../src/view/zvok/govor';
import { NAJVEC_OSCILATORJEV, dogodkiTakta } from '../src/view/zvok/glasba';
import { SKLADBE, akord, melodija, razredi, steviloTaktov, type SkladbaId } from '../src/view/zvok/skladbe';

/** Lažni kontekst: šteje vozlišča, čas premika test. */
class Param {
  value = 0; cilji: number[] = [];
  private v(x: number, ...t: number[]): this { if (![x, ...t].every(Number.isFinite)) throw new Error('Neveljavna vrednost parametra'); this.value = x; this.cilji.push(x); return this; }
  setValueAtTime(x: number, t: number): this { return this.v(x, t); }
  linearRampToValueAtTime(x: number, t: number): this { return this.v(x, t); }
  exponentialRampToValueAtTime(x: number, t: number): this { if (x <= 0) throw new Error('Eksponentna rampa mora biti pozitivna'); return this.v(x, t); }
  setTargetAtTime(x: number, t: number, k: number): this { return this.v(x, t, k); }
  cancelScheduledValues(): this { return this; }
  cancelAndHoldAtTime(): this { return this; }
}
class Vozlisce {
  gain = new Param(); frequency = new Param(); detune = new Param(); Q = new Param(); pan = new Param(); playbackRate = new Param(); threshold = new Param(); knee = new Param(); ratio = new Param(); attack = new Param(); release = new Param();
  positionX = new Param(); positionY = new Param(); positionZ = new Param();
  type = ''; buffer: unknown = null; loop = false; curve: Float32Array | null = null; onended: (() => void) | null = null; zacetek = -1; konec = Infinity;
  constructor(readonly vrsta: string) {}
  connect(x: unknown): unknown { return x; } disconnect(): void { /* prazno */ } setPeriodicWave(): void { /* prazno */ }
  start(t = 0): void { if (this.zacetek >= 0) throw new Error('Dvojni start'); this.zacetek = t; }
  stop(t = 0): void { if (this.zacetek < 0) throw new Error('Stop pred startom'); this.konec = Math.min(this.konec, t); }
}
class LaznikKontekst {
  currentTime = 0; sampleRate = 8000; state = 'suspended'; destination = new Vozlisce('cilj'); vozlisca: Vozlisce[] = [];
  listener = Object.fromEntries(['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'].map((k) => [k, new Param()]));
  private n(v: string): Vozlisce { const x = new Vozlisce(v); this.vozlisca.push(x); return x; }
  createGain(): Vozlisce { return this.n('gain'); } createOscillator(): Vozlisce { return this.n('osc'); } createBufferSource(): Vozlisce { return this.n('buf'); }
  createBiquadFilter(): Vozlisce { return this.n('filter'); } createPanner(): Vozlisce { return this.n('panner'); } createStereoPanner(): Vozlisce { return this.n('stereo'); }
  createDynamicsCompressor(): Vozlisce { return this.n('kompresor'); } createWaveShaper(): Vozlisce { return this.n('omejilnik'); } createConvolver(): Vozlisce { return this.n('odmev'); }
  createPeriodicWave(): object { return {}; }
  createBuffer(k: number, n: number, sr: number): object { const d = Array.from({ length: k }, () => new Float32Array(n)); return { duration: n / sr, length: n, getChannelData: (i: number) => d[i] }; }
  resume(): Promise<void> { this.state = 'running'; return Promise.resolve(); }
  suspend(): Promise<void> { this.state = 'suspended'; return Promise.resolve(); }
  close(): Promise<void> { this.state = 'closed'; return Promise.resolve(); }
  viri(): Vozlisce[] { return this.vozlisca.filter((v) => v.zacetek >= 0); }
}

let ctx: LaznikKontekst, ustvarjenih: number, z: Zvok;
const teci = (sek: number): void => { for (let i = 0; i < Math.round(sek / .06); i++) { if (ctx.state === 'running') ctx.currentTime += .06; vi.advanceTimersByTime(60); } };
beforeEach(() => { vi.useFakeTimers(); ustvarjenih = 0; ctx = new LaznikKontekst(); z = new Zvok(() => { ustvarjenih++; return ctx as unknown as AudioContext; }); });
afterEach(() => { z.unici(); vi.useRealTimers(); });

describe('Zvok', () => {
  it('pred gesto je tih in ne vrže izjem', () => {
    z.ucinek('uspeh', { na: [0, 1, 0] }); z.zanka('pecica', 'a', true); z.zanka('pecica', 'a', false); z.glasba(1); z.glasba(null); z.govor('marica', 4); z.glasnost(1, 1, false); z.poslusalec([0, 0, 0], [0, 0, -1], [0, 1, 0]); z.premor(true); z.premor(false);
    expect(ustvarjenih).toBe(0); expect(z.pripravljen).toBe(false);
  });
  it('omogoči ustvari en sam kontekst in prevzame prejšnje želje', () => {
    z.glasba(2); z.zanka('mesalnik', 'm1', true, [1, 1, 0]); z.omogoci(); z.omogoci(); z.omogoci();
    expect(ustvarjenih).toBe(1); expect(z.pripravljen).toBe(true); expect(ctx.viri().length).toBeGreaterThan(3);
  });
  it('brez podpore za zvok igra teče naprej', () => {
    const n = new Zvok(() => { throw new Error('ni zvoka'); }); n.omogoci(); n.ucinek('gumb'); n.glasba(1); n.premor(true); n.unici(); expect(n.pripravljen).toBe(false);
  });
  it('vsak učinek, zanka in glas res sproži vire, ki se tudi ustavijo', () => {
    z.omogoci();
    for (const u of Object.keys(UCINKI) as Ucinek[]) { const p = ctx.viri().length; z.ucinek(u); const novi = ctx.viri().slice(p); expect(novi.length, u).toBeGreaterThan(0); for (const v of novi) expect(v.konec, u).toBeLessThan(ctx.currentTime + 4); teci(4); }
    expect(z.dejavnih).toBe(0);
    for (const v of Object.keys(ZANKE) as Zanka[]) { const p = ctx.viri().length; z.zanka(v, 'x', true); z.zanka(v, 'x', true); const n = ctx.viri().slice(p); expect(n.length, v).toBeGreaterThan(0); expect(n.every((x) => x.konec === Infinity)).toBe(true); z.zanka(v, 'x', false); expect(n.every((x) => x.konec < Infinity), v).toBe(true); }
    for (const l of Object.keys(GLASOVI)) for (const r of ['vesel', 'zaskrbljen'] as const) { const p = ctx.viri().length; z.govor(l, 6, [0, 1, -1], r); expect(ctx.viri().length, l).toBeGreaterThan(p); teci(5); }
    expect(Object.keys(UCINKI)).toHaveLength(45); expect(Object.keys(GLASOVI)).toHaveLength(16);
    expect(new Set(Object.values(GLASOVI).map((g) => `${g.f0}/${g.cev}`)).size).toBe(16);
  });
  it('glasnost je omejena, izklop utiša in ne troši virov', () => {
    z.omogoci(); z.glasnost(5, Number.NaN, false); expect((z as unknown as Record<string, Vozlisce>).vGlasba.gain.value).toBeLessThan(1); expect((z as unknown as Record<string, Vozlisce>).vUcinki.gain.value).toBe(0); z.glasnost(1, 1, true);
    const p = ctx.viri().length; z.ucinek('uspeh'); z.govor('vid', 5); z.glasba(1); teci(2); expect(ctx.viri().length).toBe(p + 1); // le mirujoči vibrato skladbe
const v = z as unknown as Record<'izhod', Vozlisce>; expect(v.izhod.gain.value).toBe(0);
    z.glasnost(1, 1, false); expect(v.izhod.gain.value).toBe(1); z.ucinek('uspeh'); teci(1); expect(ctx.viri().length).toBeGreaterThan(p + 10);
  });
  it('omejilnik zagotovi vrh pod -3 dBFS', () => {
    z.omogoci(); const k = ctx.vozlisca.find((v) => v.vrsta === 'omejilnik')!.curve!; expect(Math.max(...k.map(Math.abs))).toBeLessThan(10 ** (-3 / 20)); expect(k[(k.length - 1) / 2]).toBe(0);
  });
  it('omeji hkratne glasove in ponavljanja', () => {
    z.omogoci(); z.ucinek('gumb'); const p = ctx.viri().length; z.ucinek('gumb'); expect(ctx.viri().length).toBe(p); // isti trenutek
    for (let k = 0; k < 4; k++) { for (const u of Object.keys(UCINKI) as Ucinek[]) z.ucinek(u); expect(z.dejavnih).toBeLessThanOrEqual(14); ctx.currentTime += .07; }
    for (const l of Object.keys(GLASOVI)) z.govor(l, 9); expect(z.dejavnih).toBeLessThanOrEqual(14);
  });
  it('premor ustavi razporejanje, dovoli vmesnik in nadaljuje v istem taktu', () => {
    z.omogoci(); z.glasba(1); teci(3); z.premor(true); z.premor(true); const p = ctx.viri().length; teci(2); z.ucinek('uspeh'); z.govor('ana', 3); expect(ctx.viri().length).toBe(p); expect(ctx.state).toBe('suspended');
    for (const v of ctx.viri()) if (v.konec !== Infinity) expect(v.konec).toBeLessThan(ctx.currentTime + .2);
    z.ucinek('gumb'); expect(ctx.viri().length).toBeGreaterThan(p); expect(ctx.state).toBe('running'); teci(1.5); expect(ctx.state).toBe('suspended');
    const q = ctx.viri().length; z.premor(false); teci(1); const novi = ctx.viri().slice(q); expect(novi.length).toBeGreaterThan(2); expect(novi.length).toBeLessThan(40); expect(novi.every((v) => v.zacetek >= ctx.currentTime - 1.2)).toBe(true);
  });
  it('po zastoju zavihka ne nadomešča zamujenih not', () => {
    z.omogoci(); z.glasba(2); teci(1); const p = ctx.viri().length; ctx.currentTime += 60; vi.advanceTimersByTime(60); expect(ctx.viri().length - p).toBeLessThan(25);
  });
  it('glasba ostane pod mejo oscilatorjev, tudi ob menjavah', () => {
    z.omogoci(); for (const s of Object.keys(SKLADBE)) { z.glasba((Number(s) || s) as SkladbaId, 1); teci(12); }
    const d = ctx.viri().filter((v) => v.vrsta === 'osc').flatMap((v) => [[v.zacetek, 1], [Math.min(v.konec, 1e6), -1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let n = 0, m = 0; for (const [, x] of d) m = Math.max(m, n += x);
    expect(m).toBeGreaterThan(5); expect(m).toBeLessThanOrEqual(NAJVEC_OSCILATORJEV);
  });
  it('uniči sprosti vire in je dokončen', () => {
    z.omogoci(); z.glasba(3); z.zanka('dez', 'd', true); teci(1); z.unici(); z.unici(); expect(ctx.state).toBe('closed'); expect(vi.getTimerCount()).toBe(0); expect(ctx.viri().every((v) => v.konec < Infinity)).toBe(true);
    z.omogoci(); z.ucinek('gumb'); z.glasba(1); z.premor(true); expect(ustvarjenih).toBe(1);
  });
});

describe('Skladbe', () => {
  for (const [id, s] of Object.entries(SKLADBE)) it(`${id}: ${s.ime} ima polne takte, obliko in skladne tone`, () => {
    const les = razredi(s.lestvica); let poudarjenih = 0, akordnih = 0;
    expect(steviloTaktov(s)).toBeGreaterThanOrEqual(32); expect(Object.keys(s.deli).length).toBeGreaterThanOrEqual(2);
    for (const [ime, del] of Object.entries(s.deli)) del.forEach(([a, m], i) => {
      const x = melodija(m), ak = a.split(' ').map(akord); expect(x.dob, `${ime}${i + 1}`).toBe(s.dob);
      for (const n of x.note) {
        const h = ak[Math.min(ak.length - 1, Math.floor(n.t / s.dob * ak.length))]; expect(les.includes(n.m % 12) || h.includes(n.m % 12), `${ime}${i + 1} ton ${n.m}`).toBe(true);
        if (n.t === 0 || n.d >= 1.5) { poudarjenih++; if (h.includes(n.m % 12)) akordnih++; }
      }
    });
    expect(akordnih / poudarjenih).toBeGreaterThan(.8);
    for (let t = 0; t < steviloTaktov(s) * 2; t++) for (const e of dogodkiTakta((Number(id) || id) as SkladbaId, t, 1)) { expect(e.t).toBeGreaterThanOrEqual(0); expect(e.t).toBeLessThan(s.dob); expect(e.d).toBeGreaterThan(0); if (e.m) { expect(e.m).toBeGreaterThan(33); expect(e.m).toBeLessThan(100); } }
  });
  it('so med seboj različne', () => { expect(new Set(Object.values(SKLADBE).map((s) => `${s.tempo}${s.slog}`)).size).toBe(8); });
});
