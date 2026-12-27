/** Osnovni gradniki sinteze. Vse deluje na BaseAudioContext, zato teče tudi v OfflineAudioContext. */

export type Barva = 'beli' | 'roza' | 'rjavi';
export type Val = 'harmonika' | 'klarinet' | 'piscal' | 'trobenta' | 'godala' | 'glas' | 'robot';

/** Relativne jakosti alikvotov; PeriodicWave jih sam normalizira. */
const VALOVI: Record<Val, number[]> = {
  harmonika: [1, .62, .7, .42, .36, .2, .22, .12, .1, .06, .05],
  klarinet: [1, .04, .55, .05, .3, .05, .14, .03, .06],
  piscal: [1, .22, .09, .03, .015],
  trobenta: [.7, 1, .85, .7, .5, .36, .24, .16, .1, .07, .04],
  godala: [1, .5, .33, .22, .14, .09, .06, .03],
  glas: Array.from({ length: 28 }, (_, i) => 1 / (i + 1) ** 0.95),
  robot: [1, 0, .4, 0, .25, 0, .16, 0, .1, 0, .06],
};

export const frekvenca = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Skupne medpomnilnike in valove ustvari enkrat na kontekst. */
export class Zaloga {
  private sumi = new Map<Barva, AudioBuffer>();
  private valovi = new Map<Val, PeriodicWave>();
  private strune = new Map<string, { b: AudioBuffer; f: number }>();
  private posebni = new Map<string, AudioBuffer>();
  constructor(readonly ctx: BaseAudioContext) {}

  val(v: Val): PeriodicWave {
    let w = this.valovi.get(v);
    if (!w) {
      const h = VALOVI[v], im = new Float32Array(h.length + 1);
      h.forEach((x, i) => { im[i + 1] = x; });
      this.valovi.set(v, w = this.ctx.createPeriodicWave(new Float32Array(im.length), im));
    }
    return w;
  }

  /** Brezšivna zanka šuma (konec se prelije v začetek). */
  sum(barva: Barva): AudioBuffer {
    let b = this.sumi.get(barva);
    if (b) return b;
    const sr = this.ctx.sampleRate, n = Math.floor(sr * 2.7), x = Math.floor(sr * .1);
    const s = new Float32Array(n + x);
    let a0 = 0, a1 = 0, a2 = 0, r = 0;
    for (let i = 0; i < s.length; i++) {
      const w = Math.random() * 2 - 1;
      if (barva === 'beli') s[i] = w;
      else if (barva === 'roza') {
        a0 = .99765 * a0 + w * .099046; a1 = .963 * a1 + w * .2965164; a2 = .57 * a2 + w * 1.0526913;
        s[i] = a0 + a1 + a2 + w * .1848;
      } else s[i] = r = r * .985 + w * .1;
    }
    b = this.ctx.createBuffer(1, n, sr);
    const c = b.getChannelData(0);
    for (let i = 0; i < n; i++) c[i] = i < x ? s[i] * Math.sqrt(i / x) + s[n + i] * Math.sqrt(1 - i / x) : s[i];
    // Enaka jakost vseh barv.
    let e = 0; for (let i = 0; i < n; i++) e += c[i] * c[i];
    const k = .3 / Math.sqrt(e / n || 1); for (let i = 0; i < n; i++) c[i] *= k;
    this.sumi.set(barva, b);
    return b;
  }

  /** Ubrana struna (Karplus-Strong), en vzorec na štiri poltone. */
  struna(midi: number, vrsta: 'kitara' | 'bas' | 'pizz'): { b: AudioBuffer; hitrost: number } {
    const m = Math.round(midi / 4) * 4, kljuc = vrsta + m;
    let s = this.strune.get(kljuc);
    if (!s) {
      const sr = this.ctx.sampleRate, N = Math.max(2, Math.round(sr / frekvenca(m) - .5));
      const sek = vrsta === 'pizz' ? .55 : 1.7, n = Math.floor(sr * sek);
      const b = this.ctx.createBuffer(1, n, sr), y = b.getChannelData(0), l = new Float32Array(N);
      // Vzbujanje: mehčan šum, ubran blizu petine strune.
      let p = 0; const k = vrsta === 'bas' ? .14 : vrsta === 'pizz' ? .3 : .42;
      for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) l[i] = p += k * ((Math.random() * 2 - 1) - p);
      const c = Float32Array.from(l), z = Math.max(1, Math.round(N * .19));
      let sr0 = 0; for (let i = 0; i < N; i++) { l[i] = c[i] - c[(i + N - z) % N]; sr0 += l[i]; }
      for (let i = 0; i < N; i++) l[i] -= sr0 / N;
      const t60 = vrsta === 'pizz' ? .45 : vrsta === 'bas' ? 2 : 2.4, g = 10 ** (-3 * (N / sr) / t60);
      let vrh = 0;
      for (let i = 0, j = 0; i < n; i++) {
        const j2 = j + 1 === N ? 0 : j + 1;
        y[i] = l[j]; l[j] = g * .5 * (l[j] + l[j2]); j = j2;
        vrh = Math.max(vrh, Math.abs(y[i]));
      }
      const r = Math.floor(sr * .08);
      for (let i = 0; i < n; i++) y[i] = y[i] / (vrh || 1) * Math.min(1, (n - 1 - i) / r);
      this.strune.set(kljuc, s = { b, f: sr / (N + .5) });
    }
    return { b: s.b, hitrost: frekvenca(midi) / s.f };
  }

  /** Zanka z naključnimi dogodki (prasketanje, kapljice, ptice), ovita čez rob. */
  dogodki(kljuc: string, sekund: number, napolni: (dodaj: (t: number, d: number, f: (t: number) => number) => void) => void): AudioBuffer {
    let b = this.posebni.get(kljuc);
    if (!b) {
      const sr = this.ctx.sampleRate, n = Math.floor(sr * sekund);
      b = this.ctx.createBuffer(1, n, sr);
      const y = b.getChannelData(0);
      napolni((t, d, f) => {
        const z = Math.floor(t * sr), k = Math.floor(d * sr);
        for (let i = 0; i < k; i++) y[(z + i) % n] += f(i / sr);
      });
      this.posebni.set(kljuc, b);
    }
    return b;
  }

  odmev(sek = 1.5): AudioBuffer {
    const sr = this.ctx.sampleRate, n = Math.floor(sr * sek), b = this.ctx.createBuffer(2, n, sr);
    for (let k = 0; k < 2; k++) {
      const y = b.getChannelData(k); let p = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, a = .55 * Math.exp(-3.2 * t) + .02; // višine ugasnejo prej kot nizki toni
        p += a * ((Math.random() * 2 - 1) - p);
        y[i] = p * Math.min(1, t / .012) * Math.exp(-4.6 * t / sek) * (1 - i / n);
      }
    }
    return b;
  }
}

/** Napad ≥ 3 ms, nato izzven (ali vzdrževanje s spustom r); konča natanko pri nič. */
export function ovojnica(p: AudioParam, t: number, a: number, d: number, v: number, r?: number): number {
  a = Math.max(.003, a); d = Math.max(d, a + .01);
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + a);
  if (r === undefined) p.exponentialRampToValueAtTime(Math.max(1e-6, v * .0015), t + d);
  else { r = Math.max(.008, Math.min(r, d - a)); p.setValueAtTime(v, t + d - r); p.linearRampToValueAtTime(v * .0015, t + d); }
  p.linearRampToValueAtTime(0, t + d + .006);
  return t + d + .01;
}

export interface OTon { f: number; f2?: number; t?: number; d: number; a?: number; r?: number; v?: number; tip?: OscillatorType; val?: Val; lp?: number; lp2?: number; razglas?: number; tremolo?: number }
export interface OSum { t?: number; d: number; a?: number; r?: number; v?: number; barva?: Barva; tip?: BiquadFilterType; f: number; f2?: number; q?: number }

/** En zvočni dogodek: beleži vire in čas konca, da ga lahko prekinemo in počistimo. */
export class Platno {
  konec: number;
  viri: AudioScheduledSourceNode[] = [];
  constructor(readonly z: Zaloga, readonly t0: number, readonly cilj: AudioNode, readonly vis = 1) { this.konec = t0; }

  vir(s: AudioScheduledSourceNode, t: number, k: number): void { s.start(t); s.stop(k); this.viri.push(s); this.konec = Math.max(this.konec, k); }

  ton(o: OTon): OscillatorNode {
    const c = this.z.ctx, t = this.t0 + (o.t ?? 0), s = c.createOscillator(), g = c.createGain();
    if (o.val) s.setPeriodicWave(this.z.val(o.val)); else s.type = o.tip ?? 'sine';
    s.frequency.setValueAtTime(o.f * this.vis, t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2 * this.vis, t + o.d);
    if (o.razglas) s.detune.value = o.razglas;
    g.gain.value = 0;
    const k = ovojnica(g.gain, t, o.a ?? .004, o.d, o.v ?? .3, o.r);
    let n: AudioNode = s;
    if (o.lp) {
      const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .5; l.frequency.setValueAtTime(o.lp, t);
      if (o.lp2) l.frequency.exponentialRampToValueAtTime(o.lp2, t + o.d);
      s.connect(l); n = l;
    }
    n.connect(g); g.connect(this.cilj); this.vir(s, t, k);
    return s;
  }

  sum(o: OSum): void {
    const c = this.z.ctx, t = this.t0 + (o.t ?? 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.z.sum(o.barva ?? 'beli'); s.loop = true;
    f.type = o.tip ?? 'bandpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f * this.vis, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2 * this.vis, t + o.d);
    g.gain.value = 0;
    const k = ovojnica(g.gain, t, o.a ?? .004, o.d, o.v ?? .3, o.r);
    s.connect(f); f.connect(g); g.connect(this.cilj);
    s.start(t, Math.random() * 2); s.stop(k); this.viri.push(s); this.konec = Math.max(this.konec, k);
  }

  struna(midi: number, vrsta: 'kitara' | 'bas' | 'pizz', t: number, d: number, v: number, lp = 6000): void {
    const c = this.z.ctx, s = c.createBufferSource(), g = c.createGain(), x = this.z.struna(midi, vrsta), f = c.createBiquadFilter();
    t += this.t0; d = Math.min(d, x.b.duration / x.hitrost - .02);
    s.buffer = x.b; s.playbackRate.value = x.hitrost * this.vis; f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = lp;
    g.gain.value = 0; const k = ovojnica(g.gain, t, .003, d, v, .09);
    s.connect(f); f.connect(g); g.connect(this.cilj); this.vir(s, t, k);
  }

  /** Lesena ploščica / čelesta / kovinski zvonec: osnovni ton in hitro izzveneli neharmonični alikvoti. */
  zvon(f: number, t: number, d: number, v: number, vrsta: 'les' | 'celesta' | 'zvonec' = 'celesta'): void {
    const p = vrsta === 'les' ? [[1, 1, 1], [3.93, .32, .22], [9.2, .08, .07]]
      : vrsta === 'celesta' ? [[1, 1, 1], [4, .2, .35]]
        : [[1, .8, 1], [2.32, .5, .7], [4.25, .32, .4], [6.63, .14, .22]];
    for (const [k, j, l] of p) if (f * k * this.vis < 15000 && v * j > .035) this.ton({ f: f * k, t, d: Math.max(.03, d * l), a: .003, v: v * j });
  }

  ustavi(t: number): void { for (const s of this.viri) try { s.stop(t); } catch { /* že ustavljen */ } }
}
