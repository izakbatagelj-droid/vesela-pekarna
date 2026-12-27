import { frekvenca, ovojnica, type Zaloga } from './sint';
import { SKLADBE, akord, melodija, razredi, steviloTaktov, type Nastop, type Skladba, type SkladbaId, type Zvocilo } from './skladbe';

type Kanal = 'mel' | 'drugi' | 'sprem' | 'bas' | 'tolk';
type Glasilo = Zvocilo | 'godala' | 'bas' | 'pizz' | 'boben' | 'metlica' | 'cinela' | 'ropotulja' | 'tamburin' | 'palcki' | 'plosk';
/** Dogodek v dobah od začetka takta; p = prednost pri omejenem številu oscilatorjev. */
interface Dogodek { t: number; d: number; i: Glasilo; k: Kanal; m: number; v: number; p: 1 | 2 | 3 }

export const NAJVEC_OSCILATORJEV = 24;
/** Koliko oscilatorjev porabi zvočilo (strune in tolkala so medpomnilniki). */
const CENA: Partial<Record<Glasilo, number>> = { harmonika: 2, klarinet: 1, piscal: 1, trobenta: 1, celesta: 2, vibrafon: 2, marimba: 2, godala: 1, boben: 1, palcki: 1 };
const KANALI: Record<Kanal, { g: number; pan: number; odmev: number }> = {
  mel: { g: 1, pan: .06, odmev: .24 }, drugi: { g: .55, pan: -.32, odmev: .28 }, sprem: { g: .62, pan: .3, odmev: .2 }, bas: { g: .95, pan: 0, odmev: .04 }, tolk: { g: .6, pan: -.18, odmev: .12 },
};

/** Ponovljivo naključje, da ima vsaka ponovitev drobne, a stalne razlike. */
function seme(s: number): () => number { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Glasovi akorda blizu sredine, zato se sosednji akordi vežejo z majhnimi koraki. */
function lega(pc: number[], sredina: number, koliko: number): number[] {
  const izbor = koliko >= pc.length ? pc : pc.length === 4 ? [pc[1], pc[3], pc[2], pc[0]].slice(0, koliko) : pc.slice(0, koliko);
  return izbor.map((p) => sredina - 6 + ((p - (sredina - 6)) % 12 + 12) % 12).sort((a, b) => a - b);
}
const nizko = (p: number, od = 38): number => od + ((p - od) % 12 + 12) % 12;

function spremljava(s: Skladba, imena: string[], naslednji: number, takt: number, n: Nastop, z: number, r: () => number): Dogodek[] {
  const e: Dogodek[] = [], polno = !n.redko;
  const dod = (i: Glasilo, k: Kanal, t: number, d: number, m: number, v: number, p: 1 | 2 | 3 = 2): void => { e.push({ i, k, t, d, m, v, p }); };
  const ak = imena.map(akord), pri = (t: number): number[] => ak[Math.min(ak.length - 1, Math.floor(t / s.dob * ak.length))];
  const akordna = (i: Glasilo, t: number, d: number, v: number, sred = 60, koliko = 3, p: 1 | 2 | 3 = 1): void => lega(pri(t), sred, koliko).forEach((m, j) => dod(i, 'sprem', t + (i === 'kitara' ? j * .025 : 0), d, m, v, p));
  const deli = ak.length > 1, kon = takt % 8 === 7;
  switch (s.slog) {
    case 'valcek':
      dod('bas', 'bas', 0, .95, nizko(ak[0][takt % 2 ? 2 : 0]), .8, 3);
      if (kon && polno) { dod('bas', 'bas', 2, .9, nizko(naslednji) - 1, .5, 2); }
      for (const t of [1, 2]) { akordna('kitara', t, .7, t === 1 ? .42 : .34, 59); if (polno) akordna('harmonika', t, .34, .13, 60, 2); }
      if (z > .3) for (const t of [1, 2]) dod('metlica', 'tolk', t, .2, 0, .22 + .2 * z, 1);
      if (z > .7 && polno) dod('boben', 'tolk', 0, .3, 0, .4, 1);
      break;
    case 'trznica':
      dod('pizz', 'bas', 0, .9, nizko(ak[0][0]), .9, 3); dod('pizz', 'bas', 2, .9, nizko(deli ? ak[1][0] : ak[0][2]), .8, 3);
      for (const t of [.5, 1.5, 2.5, 3.5]) akordna('kitara', t, .32, t % 2 === 1.5 ? .4 : .3, 61);
      if (polno) { for (const t of [1, 3]) dod('tamburin', 'tolk', t, .2, 0, .32 + .15 * z, 1); if (z > .4) for (const t of [.5, 1.5, 2.5, 3.5]) dod('ropotulja', 'tolk', t, .1, 0, .2, 1); }
      if (z > .6) for (const t of [0, 2]) dod('boben', 'tolk', t, .3, 0, .42, 1);
      if (kon && polno) [2, 2.5, 3, 3.5].forEach((t, j) => dod('marimba', 'drugi', t, .4, lega(pri(t), 72, 3)[j % 3], .4, 1));
      break;
    case 'zima': {
      const l = lega(ak[0], 65, 3), l2 = lega(ak[ak.length - 1], 65, 3);
      dod('bas', 'bas', 0, 3.6, nizko(ak[0][0]), .55, 3); if (deli) dod('bas', 'bas', 2, 1.8, nizko(ak[1][0]), .5, 3);
      if (polno) for (let i = 0; i < 8; i++) { const a = i < 4 ? l : l2; dod('celesta', 'sprem', i / 2, .9, [a[0], a[1], a[2], a[1] + 12][i % 4] + (takt % 2 && i > 3 ? 12 : 0), .2, 1); }
      else for (const i of [0, 1, 2, 3]) dod('kitara', 'sprem', i, 1.4, [l[0], l[1], l[2], l[1]][i], .36, 1);
      ak.forEach((a, j) => lega(a, 58, 3).forEach((m) => dod('godala', 'sprem', j * 4 / ak.length, 4 / ak.length + .15, m, .13, 2)));
      if (z > .3) for (const t of [0, 1, 2, 3]) dod('ropotulja', 'tolk', t, .1, 0, (t % 2 ? .24 : .14) + .1 * z, 1);
      break;
    }
    case 'bossa': {
      dod('bas', 'bas', 0, 1.4, nizko(ak[0][0], 36), .85, 3); dod('bas', 'bas', 1.5, .45, nizko(pri(1.5)[2], 36), .5, 2);
      dod('bas', 'bas', 2, 1.4, nizko(deli ? ak[1][0] : ak[0][2], 36), .75, 3); dod('bas', 'bas', 3.5, .45, nizko(deli ? ak[1][0] : ak[0][0], 36), .45, 2);
      for (const [t, d] of takt % 2 ? [[.5, .9], [2, .5], [3, .8]] : [[0, .5], [1, .4], [2.5, 1.2]]) akordna('kitara', t, d, .4, 62, 3);
      if (polno) { for (let i = 0; i < 8; i++) dod('ropotulja', 'tolk', i / 2, .1, 0, i % 4 === 2 ? .3 : .17, 1); for (const t of takt % 2 ? [1, 2.5] : [0, 1.5, 3]) dod('palcki', 'tolk', t, .1, 0, .16 + .12 * z, 1); }
      if (z > .5 && polno) lega(ak[0], 64, 3).forEach((m) => dod('godala', 'sprem', 0, 3.9, m, .08, 1));
      break;
    }
    case 'swing': {
      // Hodeči bas: temeljni ton, akordna tona in približek k naslednjemu.
      const a = ak[0], b = ak[ak.length - 1], cilj = nizko(naslednji, 36);
      const h = deli ? [nizko(a[0], 36), nizko(a[1], 36), nizko(b[0], 36), cilj + (takt % 2 ? 1 : -1)] : [nizko(a[0], 36), nizko(a[1], 36), nizko(a[2], 36), cilj + (r() < .5 ? 1 : -1)];
      h.forEach((m, t) => dod('bas', 'bas', t, .92, m, t % 2 ? .68 : .8, 3));
      for (const t of [0, 1, 2, 3]) akordna('kitara', t, .3, t % 2 ? .3 : .2, 60, 3);
      for (const t of [0, 1, 1.5, 2, 3, 3.5]) dod('cinela', 'tolk', t, .2, 0, (t % 2 === 1 ? .26 : .16) * (polno ? 1 : .6), 1);
      if (polno) { for (const t of [1, 3]) dod('metlica', 'tolk', t, .2, 0, .3 + .2 * z, 1); if (takt % 2 === 0) akordna('vibrafon', 1.5, .8, .13, 65, 3); }
      if (z > .6) for (const t of [0, 2]) dod('boben', 'tolk', t, .25, 0, .28, 1);
      break;
    }
    case 'zibanje': {
      dod('bas', 'bas', 0, 1.9, nizko(ak[0][0]), .7, 3); dod('bas', 'bas', 2, 1.8, nizko(deli ? ak[1][0] : ak[0][2]), .55, 3);
      for (let i = 0; i < 8; i++) { const l = lega(pri(i / 2), 60, 3); dod('kitara', 'sprem', i / 2, 1.1, [l[0], l[2], l[1], l[2], l[0] + 12, l[2], l[1], l[2]][i], i % 4 ? .32 : .42, 1); }
      if (polno) { ak.forEach((a, j) => lega(a, 60, 3).forEach((m) => dod('godala', 'sprem', j * 4 / ak.length, 4 / ak.length + .1, m, .1, 1))); for (const t of [1, 3]) dod('metlica', 'tolk', t, .2, 0, .18 + .2 * z, 1); }
      break;
    }
    case 'poskocna':
      for (const t of [0, 1, 2, 3]) dod('pizz', 'bas', t, .7, nizko(t % 2 && !deli ? pri(t)[2] : pri(t)[0]), t % 2 ? .65 : .9, 3);
      for (const t of [.5, 1.5, 2.5, 3.5]) akordna('marimba', t, .3, .2, 62, 2);
      for (const t of [1, 3]) dod('palcki', 'tolk', t, .1, 0, .24, 1);
      for (let i = 0; i < 8; i++) if (z > .3 || i % 2) dod('ropotulja', 'tolk', i / 2, .1, 0, i % 2 ? .24 : .13, 1);
      if (z > .5) for (const t of [0, 2]) dod('boben', 'tolk', t, .3, 0, .45, 1);
      break;
    case 'praznik':
      dod('bas', 'bas', 0, .9, nizko(ak[0][0]), .9, 3); dod('bas', 'bas', 2, .9, nizko(ak[0][2]), .8, 3);
      if (kon) dod('bas', 'bas', 3, .8, nizko(naslednji) + 2, .6, 2);
      for (const t of [1, 3]) { akordna('kitara', t, .4, .4, 60); akordna('harmonika', t, .3, .12, 62, 2); dod('plosk', 'tolk', t, .2, 0, .3 + .15 * z, 1); }
      for (const t of [0, 2]) dod('boben', 'tolk', t, .3, 0, .45, 1);
      for (const t of [.5, 1.5, 2.5, 3.5]) dod('tamburin', 'tolk', t, .1, 0, .22, 1);
      break;
  }
  return e;
}

/** Čista funkcija: vsi dogodki enega takta (uporabljajo jo tudi testi). */
export function dogodkiTakta(id: SkladbaId, takt: number, zivahnost: number): Dogodek[] {
  const s = SKLADBE[id], vseh = steviloTaktov(s), krog = Math.floor(takt / vseh);
  const najdi = (i: number): { n: Nastop; j: number } => { i %= vseh; for (const n of s.oblika) { if (i < s.deli[n.del].length) return { n, j: i }; i -= s.deli[n.del].length; } return { n: s.oblika[0], j: 0 }; };
  const { n: n0, j } = najdi(takt), nx = najdi(takt + 1), [imena, zapis] = s.deli[n0.del][j];
  // V drugem krogu se zasedbi zamenjata, da zanka ne zveni enako.
  const n: Nastop = krog % 2 && n0.drugi ? { ...n0, mel: n0.drugi, drugi: n0.mel } : n0;
  const r = seme(takt * 7919 + s.tempo), les = razredi(s.lestvica), ak = imena.split(' ').map(akord);
  const e = spremljava(s, imena.split(' '), akord(s.deli[nx.n.del][nx.j][0].split(' ')[0])[0], j, n, zivahnost, r);
  const note = melodija(zapis).note, okt = 12 * (n.oktava ?? 0);
  note.forEach((x, i) => {
    const v = .8 + (x.t === 0 ? .1 : 0) + (r() - .5) * .12, legato = n.mel === 'celesta' || n.mel === 'kitara' || n.mel === 'vibrafon' ? 1.6 : .93;
    const nas = note[i + 1];
    if (n.okras && x.d === 1 && nas && r() < .45) {
      // Okras: prehajalni ton lestvice proti naslednjemu tonu.
      let m = x.m + (nas.m > x.m ? 1 : -1); while (!les.includes(((m % 12) + 12) % 12)) m += nas.m > x.m ? 1 : -1;
      e.push({ i: n.mel, k: 'mel', t: x.t, d: .5 * legato, m: x.m + okt, v, p: 3 }, { i: n.mel, k: 'mel', t: x.t + .5, d: .5 * legato, m: m + okt, v: v * .8, p: 3 });
    } else e.push({ i: n.mel, k: 'mel', t: x.t, d: x.d * legato, m: x.m + okt, v, p: 3 });
    if (n.drugi && x.d >= 1) {
      // Drugi glas: najbližji akordni ton vsaj malo terco nižje.
      const a = ak[Math.min(ak.length - 1, Math.floor(x.t / s.dob * ak.length))]; let m = x.m - 3; while (!a.includes(m % 12)) m--;
      e.push({ i: n.drugi, k: 'drugi', t: x.t, d: x.d * .92, m, v: .7, p: 2 });
    }
  });
  if (s.swing) for (const x of e) if (Math.abs(x.t % 1 - .5) < .01) x.t += s.swing - .5;
  return e.sort((a, b) => a.t - b.t || b.p - a.p);
}

/** Ena predvajana skladba z lastnim vodilom; dve hkrati obstajata samo med prehodom. */
class Predvajalnik {
  readonly izhod: GainNode;
  private kanal = {} as Record<Kanal, GainNode>;
  private vozlisca: AudioNode[] = [];
  private lfo: OscillatorNode; private vib: GainNode;
  private zivi: { s: AudioScheduledSourceNode; k: number; izh: AudioNode; vib?: AudioParam }[] = [];
  private takt = 0; private zacetek: number; private dogodki: Dogodek[] = []; private i = 0; private spb = .5; private odmik: number | null = null;
  konec = Infinity;
  constructor(private z: Zaloga, readonly id: SkladbaId, cilj: AudioNode, odmev: AudioNode, private osc: number[], public zivahnost: number, zdaj: number, prehod: number) {
    const c = z.ctx; this.izhod = c.createGain(); this.izhod.gain.value = 0; this.izhod.connect(cilj);
    const vOdmev = c.createGain(); vOdmev.connect(odmev); vOdmev.gain.value = 0; this.vozlisca.push(this.izhod, vOdmev);
    for (const [k, o] of Object.entries(KANALI) as [Kanal, typeof KANALI[Kanal]][]) {
      const g = c.createGain(), p = c.createStereoPanner(), r = c.createGain(); g.gain.value = o.g; p.pan.value = o.pan; r.gain.value = o.odmev;
      g.connect(p); p.connect(this.izhod); g.connect(r); r.connect(vOdmev); this.kanal[k] = g; this.vozlisca.push(g, p, r);
    }
    this.vOdmev = vOdmev;
    this.lfo = c.createOscillator(); this.lfo.frequency.value = 5.1; this.vib = c.createGain(); this.vib.gain.value = 7; this.lfo.connect(this.vib); this.lfo.start(zdaj);
    this.zacetek = zdaj + .08; this.nalozi(); this.raven(1, zdaj, prehod);
  }
  private vOdmev: GainNode;

  raven(v: number, t: number, sek: number): void { for (const p of [this.izhod.gain, this.vOdmev.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, sek / 4); } }
  private nalozi(): void { this.dogodki = dogodkiTakta(this.id, this.takt, this.zivahnost); this.i = 0; this.spb = 60 / (SKLADBE[this.id].tempo * (1 + .06 * this.zivahnost)); }

  razporedi(zdaj: number, do_: number): void {
    if (this.odmik !== null || zdaj > this.konec) return;
    // Po dolgem zastoju (zavihek v ozadju) ne nadomeščaj zamujenih not.
    const pricakovan = this.zacetek + (this.dogodki[this.i]?.t ?? SKLADBE[this.id].dob) * this.spb;
    if (pricakovan < zdaj - .12) this.zacetek += zdaj + .05 - pricakovan;
    for (;;) {
      const x = this.dogodki[this.i];
      if (!x) {
        const nov = this.zacetek + SKLADBE[this.id].dob * this.spb; if (nov > do_) return;
        this.zacetek = nov; this.takt++; this.nalozi(); continue;
      }
      const t = this.zacetek + x.t * this.spb; if (t > do_) return;
      this.zaigraj(x, Math.max(zdaj, t)); this.i++;
    }
  }

  private zaigraj(x: Dogodek, t: number): void {
    const cena = CENA[x.i] ?? 0;
    // Skupna meja oscilatorjev; spremljava se umakne melodiji.
    if (cena) {
      for (let j = this.osc.length - 1; j >= 0; j--) if (this.osc[j] <= t - 1) this.osc.splice(j, 1);
      let n = 2; for (const k of this.osc) if (k > t) n++;
      if (n + cena > NAJVEC_OSCILATORJEV - (x.p === 1 ? 6 : x.p === 2 ? 2 : 0)) return;
    }
    const c = this.z.ctx, g = c.createGain(), d = x.d * this.spb, f = frekvenca(x.m); g.gain.value = 0;
    let konec = t, zunaj: AudioNode = g;
    const lp = (hz: number): void => { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = .4; l.frequency.value = hz; g.connect(l); zunaj = l; };
    const vir = (s: AudioScheduledSourceNode, k: number, izh: AudioNode = g, vib?: AudioParam): void => { s.stop(k); this.zivi.push({ s, k, izh, vib }); if (cena) this.osc.push(k); };
    const osc = (hz: number, val: Parameters<Zaloga['val']>[0] | null, det = 0, vib = false): void => { const o = c.createOscillator(); if (val) o.setPeriodicWave(this.z.val(val)); o.frequency.value = hz; o.detune.value = det; if (vib) this.vib.connect(o.detune); o.connect(g); o.start(t); vir(o, konec, g, vib ? o.detune : undefined); };
    const zvon = (k: number, dk: number, delez: number, dolzina: number): void => {
      konec = ovojnica(g.gain, t, .003, dolzina, x.v); osc(f, null);
      const g2 = c.createGain(); g2.gain.value = 0; const k2 = ovojnica(g2.gain, t, .003, dolzina * dk, x.v * delez); g2.connect(this.kanal[x.k]);
      const o = c.createOscillator(); o.frequency.value = Math.min(14000, f * k); o.connect(g2); o.start(t); vir(o, k2, g2);
    };
    const sum = (barva: 'beli' | 'roza', tip: BiquadFilterType, hz: number, q: number, dol: number, a: number, moc: number): void => {
      konec = ovojnica(g.gain, t, a, dol, x.v * moc); const s = c.createBufferSource(), l = c.createBiquadFilter(); s.buffer = this.z.sum(barva); s.loop = true; l.type = tip; l.frequency.value = hz; l.Q.value = q;
      s.connect(l); l.connect(g); s.start(t, Math.random() * 2); vir(s, konec);
    };
    const struna = (vrsta: 'kitara' | 'bas' | 'pizz', dol: number, hz: number, moc: number): void => {
      const y = this.z.struna(x.m, vrsta), s = c.createBufferSource(); s.buffer = y.b; s.playbackRate.value = y.hitrost;
      konec = ovojnica(g.gain, t, .003, Math.min(dol, y.b.duration / y.hitrost - .02), x.v * moc, .07); lp(hz); s.connect(g); s.start(t); vir(s, konec);
    };
    switch (x.i) {
      case 'harmonika': konec = ovojnica(g.gain, t, .035, d, x.v * .42, .07); lp(x.k === 'sprem' ? 2200 : 3600); osc(f, 'harmonika', -5); osc(f, 'harmonika', 6); break;
      case 'klarinet': konec = ovojnica(g.gain, t, .03, d, x.v * .62, .07); lp(2600); osc(f, 'klarinet', 0, true); break;
      case 'piscal': konec = ovojnica(g.gain, t, .04, d, x.v * .6, .08); osc(f, 'piscal', 0, true); break;
      case 'trobenta': konec = ovojnica(g.gain, t, .028, d, x.v * .55, .06); lp(1900); osc(f, 'trobenta', 0, true); break;
      case 'godala': konec = ovojnica(g.gain, t, .28, d, x.v, .35); lp(1500); osc(f, 'godala', 0, true); break;
      case 'celesta': zvon(4, .3, .16, Math.max(.7, d)); break;
      case 'vibrafon': zvon(4, .2, .12, Math.max(.9, d * 1.2)); break;
      case 'marimba': zvon(3.93, .18, .28, .34); break;
      case 'kitara': struna('kitara', Math.max(.25, d), x.k === 'mel' ? 5200 : 3200, .95); break;
      case 'bas': struna('bas', d, 1500, 1); break;
      case 'pizz': struna('pizz', d, 2600, 1); break;
      case 'palcki': konec = ovojnica(g.gain, t, .003, .06, x.v); osc(1650, null); break;
      case 'boben': { konec = ovojnica(g.gain, t, .004, .16, x.v); const o = c.createOscillator(); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(52, t + .1); o.connect(g); o.start(t); vir(o, konec); break; }
      case 'metlica': sum('roza', 'bandpass', 2400, .6, .16, .02, 1.1); break;
      case 'cinela': sum('beli', 'highpass', 7200, .5, .12, .003, .7); break;
      case 'ropotulja': sum('beli', 'bandpass', 6200, 1.2, .07, .012, 1); break;
      case 'tamburin': sum('beli', 'bandpass', 7800, 2.5, .15, .004, 1.2); break;
      case 'plosk': sum('roza', 'bandpass', 1500, 1.2, .13, .004, 1.6); break;
    }
    zunaj.connect(this.kanal[x.k]);
  }

  /** Izzvenele note odklopi takoj, da graf (in poraba) ne raste s trajanjem skladbe. */
  pocisti(zdaj: number): void {
    let n = 0;
    for (const v of this.zivi) if (v.k + .05 > zdaj) this.zivi[n++] = v; else { if (v.vib) this.vib.disconnect(v.vib); v.s.disconnect(); v.izh.disconnect(); }
    this.zivi.length = n;
  }
  /** Zapomni si mesto v taktu in ustavi vse, kar še zveni. */
  zadrzi(zdaj: number): void {
    if (this.odmik !== null) return;
    this.odmik = Math.max(0, zdaj - this.zacetek); this.raven(0, zdaj, .06);
    for (const v of this.zivi) if (v.k > zdaj + .12) { v.k = zdaj + .12; try { v.s.stop(v.k); } catch { /* končan */ } } this.osc.length = 0;
  }
  nadaljuj(zdaj: number): void {
    if (this.odmik === null) return;
    const o = this.odmik; this.odmik = null; this.zacetek = zdaj + .1 - o;
    this.i = this.dogodki.findIndex((x) => x.t * this.spb >= o - 1e-6); if (this.i < 0) this.i = this.dogodki.length;
    this.raven(1, zdaj, .4);
  }
  izzveni(zdaj: number, sek = 1.4): void { this.raven(0, zdaj, sek); this.konec = zdaj + sek; }
  unici(): void { for (const v of this.zivi) try { v.s.stop(); } catch { /* končan */ } this.zivi = []; try { this.lfo.stop(); } catch { /* že */ } this.lfo.disconnect(); this.vib.disconnect(); for (const v of this.vozlisca) v.disconnect(); }
}

export class Glasba {
  private igra: Predvajalnik | null = null;
  private odhaja: Predvajalnik[] = [];
  private osc: number[] = [];
  constructor(private z: Zaloga, private cilj: AudioNode, private odmev: AudioNode) {}
  get id(): SkladbaId | null { return this.igra?.id ?? null; }
  predvajaj(id: SkladbaId | null, zivahnost: number, zdaj: number, zadrzano: boolean): void {
    if (this.igra?.id === id) { if (this.igra) this.igra.zivahnost = zivahnost; return; }
    const prehod = this.igra ? 1.4 : .8;
    if (this.igra) { this.igra.izzveni(zdaj); this.odhaja.push(this.igra); this.igra = null; }
    while (this.odhaja.length > 1) this.odhaja.shift()!.unici();
    if (id !== null) { this.igra = new Predvajalnik(this.z, id, this.cilj, this.odmev, this.osc, zivahnost, zdaj, prehod); if (zadrzano) this.igra.zadrzi(zdaj); }
  }
  razporedi(zdaj: number, do_: number): void {
    this.igra?.razporedi(zdaj, do_); this.igra?.pocisti(zdaj);
    this.odhaja = this.odhaja.filter((p) => { if (zdaj > p.konec + .4) { p.unici(); return false; } p.razporedi(zdaj, Math.min(do_, p.konec)); return true; });
  }
  premor(b: boolean, zdaj: number): void {
    if (b) { for (const p of this.odhaja) p.unici(); this.odhaja = []; this.igra?.zadrzi(zdaj); } else this.igra?.nadaljuj(zdaj);
  }
  unici(): void { this.igra?.unici(); for (const p of this.odhaja) p.unici(); this.igra = null; this.odhaja = []; }
}
