import type { Platno } from './sint';

export type Razpolozenje = 'vesel' | 'zaskrbljen';
interface Glas { f0: number; /** velikost govorne cevi: >1 = otroški, <1 = globok */ cev: number; tempo: number; pev: number; sapa: number; svet: number; /** izravnava glasnosti */ moc: number }

/** Vsak lik ima svojo višino, barvo, hitrost in pevnost. */
export const GLASOVI: Record<string, Glas> = {
  marica: { f0: 218, cev: 1.02, tempo: .86, pev: .9, sapa: .5, svet: .5, moc: 1.79 },
  vid: { f0: 142, cev: .95, tempo: 1.16, pev: 1.2, sapa: .3, svet: .8, moc: 2.75 },
  ana: { f0: 205, cev: 1.08, tempo: .84, pev: .6, sapa: .7, svet: .4, moc: 2.42 },
  oskar: { f0: 118, cev: .88, tempo: .92, pev: .55, sapa: .25, svet: .7, moc: 3.23 },
  pika: { f0: 325, cev: 1.32, tempo: 1.22, pev: 1.7, sapa: .4, svet: .9, moc: 1.74 },
  brin: { f0: 98, cev: .82, tempo: .88, pev: .9, sapa: .4, svet: .5, moc: 3.62 },
  maja: { f0: 232, cev: 1.1, tempo: 1.02, pev: .8, sapa: .3, svet: .8, moc: 1.98 },
  nika: { f0: 352, cev: 1.38, tempo: 1.18, pev: 1.5, sapa: .5, svet: .7, moc: 1.42 },
  tim: { f0: 268, cev: 1.2, tempo: 1.4, pev: 1, sapa: .4, svet: .9, moc: 1.80 },
  ela: { f0: 246, cev: 1.14, tempo: 1.08, pev: 1.35, sapa: .6, svet: .6, moc: 2.07 },
  zala: { f0: 188, cev: 1.04, tempo: .9, pev: 1.05, sapa: .6, svet: .45, moc: 2.36 },
  vinko: { f0: 131, cev: .9, tempo: 1, pev: 2, sapa: .3, svet: .75, moc: 2.69 },
  neza: { f0: 260, cev: 1.06, tempo: .8, pev: .8, sapa: .9, svet: .35, moc: 1.92 },
  jaka: { f0: 108, cev: .9, tempo: .78, pev: 1.1, sapa: .5, svet: .45, moc: 3.31 },
  sara: { f0: 222, cev: 1.16, tempo: 1.32, pev: .75, sapa: .25, svet: 1, moc: 1.98 },
  drobtincek: { f0: 440, cev: 1.3, tempo: 1.15, pev: 1.4, sapa: 0, svet: 1, moc: 0.49 },
};
const SAMOGLASNIKI: [number, number][] = [[780, 1250], [500, 1850], [330, 2250], [520, 920], [360, 760]];
const LESTVICA = [0, 2, 4, 7, 9, 12];

/** Izmišljeni zlogi: en oscilator, dva formanta in malo sape za celoten stavek. */
export function govori(p: Platno, lik: string, zlogov: number, raz: Razpolozenje): void {
  const g = GLASOVI[lik] ?? GLASOVI.marica, robot = lik === 'drobtincek', vesel = raz === 'vesel', c = p.z.ctx;
  const n = Math.max(1, Math.min(16, Math.round(zlogov))), dz = .145 / g.tempo * (vesel ? 1 : 1.18);
  const o = c.createOscillator(), g1 = c.createGain(), g2 = c.createGain(), amp = c.createGain(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), lp = c.createBiquadFilter();
  o.setPeriodicWave(p.z.val(robot ? 'robot' : 'glas'));
  f1.type = f2.type = 'bandpass'; f1.Q.value = robot ? 2 : 4; f2.Q.value = 7; lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.value = 2600 + 2200 * g.svet;
  g1.gain.value = 1; g2.gain.value = .45 + .5 * g.svet; amp.gain.value = 0;
  o.connect(f1); o.connect(f2); f1.connect(g1); f2.connect(g2); g1.connect(amp); g2.connect(amp); amp.connect(lp); lp.connect(p.cilj);
  let t = p.t0 + .005, prej = -1;
  const f0 = g.f0 * (vesel ? 1.04 : .94) * p.vis;
  o.frequency.setValueAtTime(f0, t); amp.gain.setValueAtTime(0, t);
  let beseda = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    let s = Math.floor(Math.random() * 5); if (s === prej) s = (s + 2) % 5; prej = s;
    const zadnji = i === n - 1, d = dz * (.85 + Math.random() * .35) * (zadnji ? 1.5 : 1);
    // Melodija stavka: vesel se dviga in zaniha, zaskrbljen se spušča.
    const x = n > 1 ? i / (n - 1) : 1;
    let st = vesel ? g.pev * (1.8 * Math.sin(i * 2.1 + g.f0) + (zadnji ? 3 : 1.2 * x)) : g.pev * (.7 * Math.sin(i * 1.7) - 2.6 * x);
    if (robot) st = LESTVICA[Math.floor(Math.random() * (vesel ? 6 : 3))] - (vesel ? 0 : 4 * x);
    const f = f0 * 2 ** (st / 12), [a, b] = SAMOGLASNIKI[s];
    if (robot) { o.frequency.setValueAtTime(f, t); } else { o.frequency.linearRampToValueAtTime(f, t + d * .4); o.frequency.linearRampToValueAtTime(f * (vesel && zadnji ? 1.1 : .96), t + d); }
    f1.frequency.setTargetAtTime(a * g.cev, t, .018); f2.frequency.setTargetAtTime(b * g.cev, t, .022);
    const v = g.moc * (.8 + Math.random() * .3) * (vesel ? 1 : .8) * (1 - .15 * x);
    amp.gain.linearRampToValueAtTime(v, t + .028); amp.gain.setValueAtTime(v, t + d * .55); amp.gain.linearRampToValueAtTime(.02 * g.moc, t + d * .97);
    if (g.sapa && Math.random() < .5) p.sum({ f: (2400 + 1800 * Math.random()) * g.cev, t: t - p.t0, d: .05, a: .012, v: .16 * g.sapa * g.moc, q: 1.2 });
    t += d;
    if (!zadnji && --beseda <= 0) { beseda = 2 + Math.floor(Math.random() * 3); amp.gain.linearRampToValueAtTime(0, t + .01); t += dz * .55; amp.gain.setValueAtTime(0, t); }
  }
  amp.gain.linearRampToValueAtTime(0, t + .03);
  p.vir(o, p.t0, t + .05);
}
