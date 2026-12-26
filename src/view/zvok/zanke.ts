import type { Zaloga } from './sint';

export type Zanka = 'mesalnik' | 'pecica' | 'cvrtnik' | 'ponev' | 'dez' | 'ambient';

/** Glasnost zanke (umerjeno) in čas mehkega začetka ter konca. */
export const ZANKE: Record<Zanka, { moc: number; vstop: number; izstop: number }> = {
  mesalnik: { moc: 0.76, vstop: .5, izstop: .5 },
  pecica: { moc: 0.50, vstop: 1, izstop: .8 },
  cvrtnik: { moc: 0.43, vstop: .5, izstop: .6 },
  ponev: { moc: 0.58, vstop: .5, izstop: .6 },
  dez: { moc: 0.31, vstop: 2.5, izstop: 2.5 },
  ambient: { moc: 0.27, vstop: 3, izstop: 2 },
};

const nak = (a: number, b: number): number => a + Math.random() * (b - a);

function vsebina(z: Zaloga, v: Zanka): AudioBuffer {
  const kratek = (f: number, d: number, g: number, dvig = 0) => (t: number): number =>
    g * Math.min(1, t / .002) * Math.exp(-5 * t / d) * Math.max(0, 1 - t / d) * Math.sin(2 * Math.PI * (f * t + dvig * t * t));
  if (v === 'cvrtnik') return z.dogodki(v, 4.3, (dodaj) => { for (let i = 0; i < 230; i++) { const d = nak(.02, .06), f = nak(260, 950); dodaj(nak(0, 4.3), d, kratek(f, d, nak(.08, .4), f * 6)); } });
  if (v === 'ponev') return z.dogodki(v, 3.7, (dodaj) => { for (let i = 0; i < 130; i++) { const d = nak(.006, .016); dodaj(nak(0, 3.7), d, kratek(nak(2200, 6500), d, nak(.05, .4))); } });
  if (v === 'dez') return z.dogodki(v, 5.9, (dodaj) => { for (let i = 0; i < 240; i++) { const d = nak(.012, .035); dodaj(nak(0, 5.9), d, kratek(nak(1100, 3600), d, nak(.02, .2), 9000)); } });
  // Ambient: redko ptičje čivkanje in zelo tih žvenket skodelic.
  return z.dogodki(v, 17, (dodaj) => {
    for (const [t0, f0, n] of [[1.2, 3100, 3], [5.9, 2700, 4], [8.3, 3400, 2], [13.1, 2900, 5]]) for (let i = 0; i < n; i++) {
      const f = f0 * nak(.94, 1.08), d = .085;
      dodaj(t0 + i * .14, d, (t) => .085 * Math.sin(Math.PI * t / d) ** 2 * Math.sin(2 * Math.PI * (f * t + 2600 * t * t) + 2.5 * Math.sin(2 * Math.PI * 38 * t)));
    }
    for (const t0 of [3.7, 10.6, 15.4]) dodaj(t0, .35, (t) => .03 * Math.min(1, t / .003) * Math.exp(-13 * t) * (1 - t / .35) * (Math.sin(2 * Math.PI * 2150 * t) + .5 * Math.sin(2 * Math.PI * 4720 * t)));
  });
}

/** Zgradi zanko proti cilju in vrne vire (ustavi jih klicatelj po iztišanju). */
export function zgradiZanko(z: Zaloga, v: Zanka, cilj: AudioNode, t: number): AudioScheduledSourceNode[] {
  const c = z.ctx, viri: AudioScheduledSourceNode[] = [];
  const gain = (g: number, kam: AudioNode): GainNode => { const n = c.createGain(); n.gain.value = g; n.connect(kam); return n; };
  const filter = (tip: BiquadFilterType, f: number, q: number, kam: AudioNode): BiquadFilterNode => { const n = c.createBiquadFilter(); n.type = tip; n.frequency.value = f; n.Q.value = q; n.connect(kam); return n; };
  const osc = (tip: OscillatorType, f: number, kam: AudioNode | AudioParam): void => { const o = c.createOscillator(); o.type = tip; o.frequency.value = f; o.connect(kam as AudioNode); o.start(t); viri.push(o); };
  const buf = (b: AudioBuffer, kam: AudioNode, hitrost = 1): void => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = hitrost; s.connect(kam); s.start(t, Math.random() * b.duration); viri.push(s); };
  switch (v) {
    case 'mesalnik': {
      const am = gain(.75, cilj); osc('sine', 2.6, gain(.22, am.gain as unknown as AudioNode));
      osc('sawtooth', 112, filter('lowpass', 620, .6, gain(.26, am)));
      osc('triangle', 225.5, gain(.09, am));
      const plosk = gain(.12, cilj); osc('sine', 2.6, gain(.11, plosk.gain as unknown as AudioNode));
      buf(z.sum('roza'), filter('bandpass', 620, 1.5, plosk));
      break;
    }
    case 'pecica':
      buf(z.sum('rjavi'), filter('lowpass', 420, .5, gain(.34, cilj)));
      osc('sine', 100, gain(.06, cilj)); osc('sine', 151, gain(.025, cilj));
      break;
    case 'cvrtnik':
      buf(vsebina(z, v), gain(.7, cilj)); buf(z.sum('roza'), filter('bandpass', 1500, .7, gain(.16, cilj)));
      break;
    case 'ponev':
      buf(vsebina(z, v), gain(.6, cilj)); buf(z.sum('beli'), filter('bandpass', 5200, .8, gain(.22, cilj)));
      break;
    case 'dez':
      buf(vsebina(z, v), gain(.6, cilj)); buf(z.sum('roza'), filter('highpass', 700, .5, gain(.3, cilj)));
      break;
    case 'ambient':
      buf(vsebina(z, v), gain(1, cilj)); buf(z.sum('rjavi'), filter('bandpass', 300, .5, gain(.13, cilj)));
      break;
  }
  return viri;
}
