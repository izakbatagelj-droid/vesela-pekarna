import type { Platno } from './sint';

export type Ucinek = 'prijem'|'odlozi'|'padec'|'sestavina'|'tekocina'|'mesalnikStart'|'mesalnikKonec'|'gneti'|'valjar'|'rez'|'oblikuj'|'namazi'|'posip'|'napolni'|'zvij'|'obrni'|'vrataPecicaOdpri'|'vrataPecicaZapri'|'cvrtje'|'peceno'|'surovo'|'opozoriloPeke'|'zazgano'|'zvonecVrat'|'hupa'|'blagajna'|'kovanci'|'uspeh'|'napaka'|'gumb'|'hover'|'stran'|'teleport'|'obrat'|'zvezdica'|'dosezek'|'odklep'|'konecDneva'|'pakiranje'|'kos'|'robot'|'robotCaka'|'stisni'|'svecke'|'korak';

export interface OpisUcinka {
  /** Glasnost učinka pred skupnim vodilom (umerjeno s scripts/zvok-izris.mjs). */
  moc: number;
  /** 1 = droben, 2 = običajen, 3 = pomemben; pomembnejši ob gneči izpodrine manj pomembnega. */
  prednost: 1 | 2 | 3;
  /** Naključni odklon višine v poltonih. */
  odklon?: number;
  /** Delež odmeva. */
  odmev?: number;
  /** HRTF samo tam, kjer je smer sporočilo. */
  hrtf?: true;
  /** Sliši se tudi v premoru (vmesnik). */
  vmesnik?: true;
  /** Glasbo za toliko sekund nežno utiša. */
  dusi?: number;
  igraj: (p: Platno) => void;
}

const nakljucno = (a: number, b: number): number => a + Math.random() * (b - a);
/** Niz tonov: [frekvenca, čas]. */
const niz = (p: Platno, vrsta: 'les' | 'celesta' | 'zvonec', d: number, v: number, toni: [number, number][]): void => toni.forEach(([f, t]) => p.zvon(f, t, d, v, vrsta));

export const UCINKI: Record<Ucinek, OpisUcinka> = {
  prijem: { moc: 3.58, prednost: 2, odklon: 1, igraj: (p) => { p.ton({ f: 320, f2: 540, d: .075, v: .4 }); p.sum({ f: 1800, d: .03, v: .16 }); } },
  odlozi: { moc: 2.79, prednost: 2, odklon: 1, igraj: (p) => { p.ton({ f: 300, f2: 170, d: .11, v: .5 }); p.sum({ f: 900, d: .05, v: .5, barva: 'roza' }); } },
  padec: { moc: 2.80, prednost: 2, odklon: 1.5, igraj: (p) => { for (const [t, v] of [[0, 1], [.17, .45], [.27, .2]]) { p.ton({ f: 150, f2: 72, t, d: .14, v: .6 * v }); p.sum({ tip: 'lowpass', f: 900, t, d: .08, v: .5 * v, barva: 'roza' }); } } },
  sestavina: { moc: 2.10, prednost: 2, odklon: 2, igraj: (p) => { p.sum({ f: 1500, f2: 700, d: .16, a: .012, v: .5, barva: 'roza', q: .8 }); p.ton({ f: 420, f2: 260, t: .03, d: .07, v: .2 }); } },
  tekocina: { moc: 0.84, prednost: 2, odklon: 1, igraj: (p) => {
    p.sum({ f: 900, f2: 1500, d: .62, a: .06, r: .2, v: .14, barva: 'roza', q: 1.4 });
    for (let i = 0; i < 8; i++) { const f = nakljucno(330, 560) * (1 + i * .07); p.ton({ f, f2: f * 1.55, t: .03 + i * .07 + nakljucno(0, .025), d: .07, a: .01, v: .22 }); }
  } },
  mesalnikStart: { moc: 1.54, prednost: 2, odmev: .05, igraj: (p) => {
    p.ton({ f: 900, f2: 600, d: .035, v: .12, tip: 'triangle' });
    p.ton({ f: 42, f2: 112, t: .03, d: .75, a: .09, r: .3, v: .5, tip: 'sawtooth', lp: 260, lp2: 760 });
    p.ton({ f: 84, f2: 226, t: .03, d: .75, a: .12, r: .3, v: .2, tip: 'triangle' });
    p.sum({ f: 300, f2: 1000, t: .03, d: .75, a: .15, r: .3, v: .14, barva: 'roza' });
  } },
  mesalnikKonec: { moc: 0.54, prednost: 2, odmev: .08, igraj: (p) => {
    p.ton({ f: 110, f2: 40, d: .6, a: .02, r: .4, v: .42, tip: 'sawtooth', lp: 700, lp2: 200 });
    p.ton({ f: 220, f2: 80, d: .6, a: .02, r: .4, v: .16, tip: 'triangle' });
    p.zvon(784, .5, .4, .3, 'les'); p.zvon(1047, .64, .5, .3, 'les');
  } },
  gneti: { moc: 1.10, prednost: 1, odklon: 2, igraj: (p) => { p.sum({ tip: 'lowpass', f: 480, f2: 190, d: .26, a: .05, v: .8, barva: 'rjavi' }); p.ton({ f: 105, f2: 150, d: .2, a: .05, v: .35 }); p.sum({ f: 640, f2: 380, t: .1, d: .14, a: .04, v: .2, q: 3, barva: 'roza' }); } },
  valjar: { moc: 1.06, prednost: 1, odklon: 1, igraj: (p) => { p.sum({ f: 260, f2: 420, d: .34, a: .08, r: .15, v: .55, barva: 'rjavi', q: 1.2 }); for (let i = 0; i < 5; i++) p.ton({ f: 190 + 14 * i, t: .03 + i * .055, d: .045, a: .008, v: .15, tip: 'triangle' }); } },
  rez: { moc: 0.81, prednost: 2, odklon: 1.5, igraj: (p) => { p.sum({ f: 2600, f2: 5200, d: .1, a: .015, v: .32, q: 1.6 }); p.zvon(410, .085, .09, .42, 'les'); } },
  oblikuj: { moc: 0.95, prednost: 1, odklon: 2, igraj: (p) => { p.ton({ f: 260, f2: 370, d: .11, a: .02, v: .28 }); p.sum({ tip: 'lowpass', f: 700, d: .13, a: .03, v: .32, barva: 'roza' }); p.ton({ f: 370, f2: 290, t: .1, d: .1, a: .02, v: .2 }); } },
  namazi: { moc: 1.52, prednost: 1, odklon: 2, igraj: (p) => { p.sum({ f: 700, f2: 1700, d: .3, a: .07, r: .16, v: .34, q: 2.2, barva: 'roza' }); p.sum({ f: 380, f2: 560, t: .02, d: .24, a: .06, v: .2, q: 4, barva: 'roza' }); } },
  posip: { moc: 4.61, prednost: 1, odklon: 1, igraj: (p) => { for (let i = 0; i < 9; i++) p.sum({ f: nakljucno(4800, 8200), t: i * .032 + nakljucno(0, .015), d: .035, v: nakljucno(.12, .32), q: 3 }); } },
  napolni: { moc: 0.71, prednost: 2, odklon: 1, igraj: (p) => { p.ton({ f: 170, f2: 430, d: .34, a: .05, r: .1, v: .3, tip: 'triangle' }); p.sum({ f: 420, f2: 950, d: .32, a: .06, r: .1, v: .28, q: 3, barva: 'roza' }); p.ton({ f: 620, f2: 880, t: .34, d: .07, v: .3 }); } },
  zvij: { moc: 1.13, prednost: 2, odklon: 1, igraj: (p) => { p.sum({ f: 500, f2: 1900, d: .32, a: .1, v: .4, q: 1.6, barva: 'roza' }); [392, 494, 587].forEach((f, i) => p.ton({ f, f2: f * 1.06, t: .05 + i * .075, d: .1, a: .012, v: .15 })); } },
  obrni: { moc: 1.59, prednost: 2, odklon: 1, igraj: (p) => { p.sum({ f: 600, f2: 2400, d: .22, a: .09, v: .32, barva: 'roza' }); p.ton({ f: 300, f2: 700, d: .2, a: .03, v: .16 }); p.ton({ f: 200, f2: 110, t: .24, d: .1, v: .45 }); p.sum({ f: 5200, t: .25, d: .22, a: .01, v: .13, q: .8 }); } },
  vrataPecicaOdpri: { moc: 1.51, prednost: 2, odmev: .1, igraj: (p) => {
    p.sum({ f: 1700, d: .04, v: .4, q: 2 }); p.zvon(520, 0, .1, .2, 'zvonec');
    p.ton({ f: 210, f2: 330, t: .06, d: .3, a: .06, r: .1, v: .1, tip: 'sawtooth', lp: 1300 });
    p.sum({ tip: 'lowpass', f: 380, f2: 900, t: .1, d: .5, a: .16, v: .42, barva: 'rjavi' });
  } },
  vrataPecicaZapri: { moc: 2.04, prednost: 2, odmev: .12, igraj: (p) => {
    p.ton({ f: 320, f2: 220, d: .16, a: .04, r: .06, v: .08, tip: 'sawtooth', lp: 1200 });
    p.ton({ f: 125, f2: 62, t: .16, d: .22, v: .7 }); p.sum({ tip: 'lowpass', f: 1100, f2: 300, t: .16, d: .13, v: .5, barva: 'roza' });
    p.zvon(390, .165, .2, .16, 'zvonec'); p.sum({ f: 2100, t: .25, d: .035, v: .28, q: 2 });
  } },
  cvrtje: { moc: 1.48, prednost: 2, igraj: (p) => { p.sum({ f: 3000, f2: 5600, d: .85, a: .04, v: .32, q: .7 }); for (let i = 0; i < 9; i++) { const f = nakljucno(260, 620); p.ton({ f, f2: f * 1.8, t: .02 + i * .07 + nakljucno(0, .04), d: .05, a: .006, v: .16 }); } } },
  peceno: { moc: 0.57, prednost: 3, odmev: .2, hrtf: true, igraj: (p) => { niz(p, 'celesta', .9, .34, [[1046.5, 0], [1318.5, .16], [1568, .32]]); p.zvon(2093, .32, .7, .1); } },
  surovo: { moc: 0.45, prednost: 2, odmev: .1, hrtf: true, igraj: (p) => niz(p, 'les', .16, .4, [[392, 0], [329.6, .14]]) },
  opozoriloPeke: { moc: 0.71, prednost: 3, odmev: .12, hrtf: true, igraj: (p) => niz(p, 'les', .22, .5, [[659.3, 0], [523.3, .15], [659.3, .5], [523.3, .65]]) },
  zazgano: { moc: 0.69, prednost: 3, odmev: .1, hrtf: true, igraj: (p) => { p.sum({ tip: 'lowpass', f: 1500, f2: 350, d: .6, a: .06, v: .42, barva: 'roza' }); [311, 277, 233].forEach((f, i) => p.ton({ f, f2: f * .97, t: .1 + i * .2, d: i === 2 ? .45 : .2, a: .02, r: .1, v: .26, val: 'klarinet', lp: 1300 })); } },
  hupa: { moc: 0.8, prednost: 3, odmev: .25, hrtf: true, igraj: (p) => { for (const [t, d] of [[0, .13], [.2, .26]] as const) for (const [f, v] of [[392, .3], [494, .22]] as const) p.ton({ f, t, d, a: .012, r: .06, v, val: 'robot', lp: 1700 }); } },
  zvonecVrat: { moc: 0.90, prednost: 3, odmev: .3, hrtf: true, igraj: (p) => { for (const [f, t, v] of [[1480, 0, 1], [1865, .085, .75], [1480, .19, .6], [1865, .3, .42], [1480, .43, .25]]) p.zvon(f, t, .85, .26 * v, 'zvonec'); } },
  blagajna: { moc: 0.73, prednost: 3, odmev: .15, igraj: (p) => {
    p.sum({ f: 1300, d: .045, v: .5, q: 1.4 }); p.sum({ f: 800, t: .06, d: .05, v: .45, q: 1.4 });
    p.sum({ tip: 'lowpass', f: 650, t: .08, d: .2, a: .05, v: .5, barva: 'roza' }); p.ton({ f: 170, f2: 95, t: .25, d: .1, v: .5 });
    p.zvon(2637, .14, .75, .22, 'celesta'); p.zvon(3136, .15, .65, .16, 'celesta');
  } },
  kovanci: { moc: 0.69, prednost: 2, odklon: 1, odmev: .1, igraj: (p) => { for (let i = 0; i < 6; i++) p.zvon(nakljucno(3300, 4700), i * .062 + nakljucno(0, .02), .16, nakljucno(.14, .28), 'zvonec'); } },
  uspeh: { moc: 0.70, prednost: 3, odmev: .25, dusi: .9, igraj: (p) => { [523.3, 659.3, 784, 1046.5].forEach((f, i) => { p.zvon(f, i * .095, i === 3 ? .8 : .35, .34, 'les'); p.ton({ f, t: i * .095, d: i === 3 ? .7 : .14, a: .012, r: i === 3 ? .5 : .05, v: .12, val: 'piscal' }); }); [659.3, 784].forEach((f) => p.ton({ f, t: .285, d: .7, a: .015, r: .5, v: .09, val: 'piscal' })); } },
  napaka: { moc: 0.55, prednost: 3, odmev: .08, vmesnik: true, igraj: (p) => { p.ton({ f: 330, d: .13, a: .012, r: .06, v: .32, val: 'klarinet', lp: 1100 }); p.ton({ f: 262, t: .15, d: .22, a: .012, r: .14, v: .32, val: 'klarinet', lp: 1000 }); } },
  gumb: { moc: 0.79, prednost: 2, odklon: .4, vmesnik: true, igraj: (p) => { p.zvon(698, 0, .1, .4, 'les'); p.zvon(932, .045, .12, .26, 'les'); } },
  hover: { moc: 2.09, prednost: 1, odklon: .5, vmesnik: true, igraj: (p) => { p.ton({ f: 1180, d: .045, a: .006, v: .2 }); } },
  stran: { moc: 1.61, prednost: 2, odklon: 1.5, vmesnik: true, igraj: (p) => { p.sum({ f: 2300, f2: 5000, d: .2, a: .06, v: .32, q: .8 }); p.sum({ f: 3600, f2: 1500, t: .16, d: .13, a: .02, v: .24, q: 1 }); } },
  teleport: { moc: 0.40, prednost: 2, odmev: .2, igraj: (p) => { p.ton({ f: 280, f2: 840, d: .24, a: .03, r: .12, v: .26 }); p.ton({ f: 420, f2: 1260, t: .03, d: .24, a: .03, r: .12, v: .12 }); p.sum({ f: 900, f2: 3000, d: .26, a: .09, v: .16, barva: 'roza' }); } },
  obrat: { moc: 1.98, prednost: 1, igraj: (p) => { p.sum({ f: 800, f2: 1300, d: .11, a: .03, v: .36, barva: 'roza', q: 1.2 }); p.ton({ f: 480, f2: 400, d: .06, a: .008, v: .13 }); } },
  zvezdica: { moc: 0.47, prednost: 3, odmev: .3, igraj: (p) => niz(p, 'celesta', .55, .3, [[1568, 0], [2349, .07], [3136, .14]]) },
  dosezek: { moc: 1.20, prednost: 3, odmev: .3, dusi: 1.8, igraj: (p) => {
    [[392, 0, .12], [523.3, .13, .12], [659.3, .26, .12], [784, .39, .9]].forEach(([f, t, d]) => p.ton({ f, t, d, a: .02, r: d > .5 ? .55 : .04, v: .24, val: 'trobenta', lp: 2200 }));
    [523.3, 659.3].forEach((f) => p.ton({ f, t: .39, d: .9, a: .03, r: .55, v: .13, val: 'trobenta', lp: 1700 }));
    niz(p, 'celesta', .6, .14, [[1568, .45], [2093, .55], [2637, .65], [3136, .75]]);
  } },
  odklep: { moc: 0.69, prednost: 3, odmev: .3, dusi: 1.3, igraj: (p) => { p.sum({ f: 1900, d: .04, v: .35, q: 2 }); p.zvon(300, .07, .1, .35, 'les'); niz(p, 'celesta', .8, .25, [[587.3, .18], [740, .26], [880, .34], [1174.7, .42], [1480, .5]]); } },
  konecDneva: { moc: 0.79, prednost: 3, odmev: .3, dusi: 3, igraj: (p) => {
    const m: [number, number, number][] = [[659.3, 0, .3], [784, .28, .3], [1046.5, .56, .5], [880, .98, .3], [784, 1.26, .3], [1046.5, 1.54, 1.2]];
    m.forEach(([f, t, d]) => { p.zvon(f, t, d + .3, .26); p.ton({ f: f / 2, t, d, a: .03, r: .12, v: .1, val: 'harmonika' }); });
    ([[48, 0], [55, .28], [53, .98], [48, 1.54], [55, 1.54], [64, 1.54]] as [number, number][]).forEach(([n, t]) => p.struna(n, 'kitara', t, 1.1, .28));
  } },
  pakiranje: { moc: 3.25, prednost: 2, odklon: 1.5, igraj: (p) => { for (let i = 0; i < 8; i++) p.sum({ f: nakljucno(1300, 3600), t: i * .04 + nakljucno(0, .025), d: nakljucno(.03, .07), a: .005, v: nakljucno(.14, .42), q: 1.5 }); } },
  kos: { moc: 1.12, prednost: 2, odklon: 1, odmev: .08, igraj: (p) => { p.sum({ f: 1300, f2: 500, d: .16, a: .05, v: .3, barva: 'roza' }); p.ton({ f: 190, f2: 105, t: .15, d: .14, v: .5 }); p.zvon(255, .15, .2, .26, 'zvonec'); } },
  robot: { moc: 0.34, prednost: 2, odklon: 1, odmev: .1, hrtf: true, igraj: (p) => { [[620, 930, 0], [930, 780, .12], [780, 1240, .22]].forEach(([f, f2, t]) => p.ton({ f, f2, t, d: .09, a: .008, r: .03, v: .3, val: 'robot', lp: 3200 })); } },
  robotCaka: { moc: 0.31, prednost: 1, odmev: .1, hrtf: true, igraj: (p) => { p.ton({ f: 700, f2: 560, d: .16, a: .02, r: .07, v: .22, val: 'robot', lp: 2000 }); p.ton({ f: 700, f2: 930, t: .24, d: .2, a: .02, r: .09, v: .22, val: 'robot', lp: 2200 }); } },
  stisni: { moc: 1.42, prednost: 2, odklon: 2, igraj: (p) => { p.sum({ f: 1100, f2: 480, d: .24, a: .03, v: .5, q: 4, barva: 'roza' }); p.ton({ f: 520, f2: 240, d: .18, a: .02, v: .2 }); for (let i = 0; i < 3; i++) p.ton({ f: 700, f2: 1150, t: .2 + i * .06, d: .045, v: .16 }); } },
  svecke: { moc: 0.82, prednost: 2, odmev: .15, igraj: (p) => { p.sum({ f: 2900, f2: 1300, d: .3, a: .05, v: .3, q: .9 }); p.sum({ tip: 'lowpass', f: 500, t: .12, d: .35, a: .08, v: .25, barva: 'rjavi' }); niz(p, 'celesta', .5, .12, [[1760, .2], [2217, .3]]); } },
  korak: { moc: 2.66, prednost: 1, odklon: 3, igraj: (p) => { p.ton({ f: 210, f2: 130, d: .08, v: .4 }); p.sum({ f: 850, d: .06, a: .006, v: .5, barva: 'roza' }); } },
};
