import type { Opravilo } from '../../core/tipi';

/**
 * Ikone vmesnika, narisane s potmi SVG v polju 100 × 100. Iste poti uporabljata platno v VR in spletna stran.
 * Barva 'C' pomeni trenutno barvo (za enobarvne znake na gumbih).
 */
export type Sloj = readonly [d: string, polnilo: string | null, poteza?: string, debelina?: number];

const k = (x: number, y: number, r: number): string => e(x, y, r, r);
const e = (x: number, y: number, a: number, b: number): string => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0Z`;
const p = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

const T = '#338D81', Tt = '#1F6A63', Ts = '#8FC9B4', K = '#F36D54', Kt = '#C9503C', Ru = '#FFD348', Rt = '#E9A21F', V = '#FFF0D4', B = '#07383A',
  L = '#D6A06C', Lt = '#A56A3A', S = '#C9CDCB', St = '#8D9A98', Te = '#F5E2B8', Tet = '#DDBE84', Sk = '#D98A3A', Skt = '#A9581F', Ko = '#F6C39B', Kot = '#D9925F', Z = '#6FAA3C';

function zvezda(cx: number, cy: number, R: number, r: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${(cx + q * Math.cos(a)).toFixed(1)} ${(cy + q * Math.sin(a)).toFixed(1)}`;
  }
  return d + 'Z';
}
const kljukica = 'M27 53L43 69L74 34';
const roka = 'M30 58V30a6 6 0 0 1 12 0V22a6 6 0 0 1 12 0V26a6 6 0 0 1 12 0V34a6 6 0 0 1 12 0V62c0 18-10 29-26 29c-12 0-18-6-24-15L16 60c-4-7 4-13 9-8Z';
const pecicaTelo: Sloj[] = [
  [p(8, 22, 84, 62, 22), V, '#D9BE94', 3], [p(18, 34, 64, 42, 9), T], [p(24, 42, 52, 28, 5), '#5A3222'], [p(28, 60, 44, 6, 3), '#3A2A24'],
  [e(40, 56, 9, 7), Sk], [e(60, 56, 9, 7), Sk], [p(27, 37, 46, 7, 3.5), Ru, Rt, 1.5], [p(36, 25, 28, 6, 3), Tt], [p(16, 84, 12, 6, 2), B], [p(72, 84, 12, 6, 2), B],
];
const hlebec = (x: number, y: number, a: number, b: number): Sloj => [e(x, y, a, b), Te, Tet, 3];

export const IKONE: Record<string, readonly Sloj[]> = {
  zemljica: [
    ['M50 10C76 8 95 26 94 50C93 76 74 92 48 91C22 90 5 74 6 50C7 26 26 12 50 10Z', '#F6BE4A', '#7A431C', 6],
    ['M50 16C72 15 88 30 88 47C88 60 78 40 50 38C28 37 14 58 12 48C13 30 28 18 50 16Z', '#FFD777'],
    ['M32 34Q36 24 46 20M50 34Q54 24 64 19M68 38Q72 29 79 26', null, '#A9581F', 5],
    [k(35, 55, 4.6), '#2A1A12'], [k(65, 55, 4.6), '#2A1A12'], ['M41 62Q50 72 59 62', null, '#2A1A12', 4], [k(25, 65, 6), '#F28C6A'], [k(75, 65, 6), '#F28C6A'],
  ],
  zvezda: [[zvezda(50, 53, 42, 21), '#FFC933', '#E39A12', 7], ['M50 22L56 40L38 44Z', '#FFE68C']],
  zvezdaPrazna: [[zvezda(50, 53, 42, 21), '#F0DDB9', '#D3B98C', 7]],
  kovanec: [[k(50, 50, 42), '#FFC933', '#D88F14', 6], [k(50, 50, 29), '#FFDD70', '#E8AC2E', 4], ['M36 58C36 40 64 40 64 58C64 64 36 64 36 58ZM44 46L41 54M52 44L49 53M59 47L57 54', null, '#B9730F', 4.5]],
  kljucavnica: [['M32 48V33a18 18 0 0 1 36 0V48', null, '#6E8583', 9], [p(20, 44, 60, 46, 12), '#8DA5A2', '#6E8583', 4], [k(50, 62, 7), B], ['M50 64V76', null, B, 6]],
  ura: [[k(50, 52, 38), '#FFFFFF', T, 9], ['M50 52V30M50 52L64 60', null, B, 7], [k(50, 52, 5), K]],
  zvocnik: [['M14 38h16L52 20V80L30 62H14Z', 'C', 'C', 6], ['M64 36Q74 50 64 64M76 26Q92 50 76 74', null, 'C', 7]],
  zvocnikIzklop: [['M14 38h16L52 20V80L30 62H14Z', 'C', 'C', 6], ['M66 38L88 62M88 38L66 62', null, 'C', 8]],
  nota: [['M38 74V24L78 16V64', null, 'C', 8], [e(28, 75, 12, 10), 'C'], [e(68, 66, 12, 10), 'C']],
  srce: [['M50 86C10 58 8 36 20 24C32 13 46 20 50 32C54 20 68 13 80 24C92 36 90 58 50 86Z', K, Kt, 4], ['M24 38Q25 28 34 27', null, '#FFC0B0', 6]],
  levo: [['M62 22L34 50L62 78', null, 'C', 14]],
  desno: [['M38 22L66 50L38 78', null, 'C', 14]],
  gor: [['M22 62L50 34L78 62', null, 'C', 14]],
  dol: [['M22 38L50 66L78 38', null, 'C', 14]],
  kriz: [['M26 26L74 74M74 26L26 74', null, 'C', 15]],
  plus: [['M50 20V80M20 50H80', null, 'C', 15]],
  minus: [['M20 50H80', null, 'C', 15]],
  kljukica: [[kljukica, null, 'C', 13]],
  opravljeno: [[k(50, 50, 42), '#3E9B3A', '#2B7A2B', 5], [kljukica, null, '#FFFFFF', 11]],
  prazno: [[k(50, 50, 38), '#FFF9EC', '#CDB58C', 7]],
  igraj: [['M30 20L78 50L30 80Z', 'C', 'C', 10]],
  premor: [[p(24, 18, 18, 64, 6), 'C'], [p(58, 18, 18, 64, 6), 'C']],
  ponovi: [['M77 38A32 32 0 1 0 82 56', null, 'C', 11], ['M82 16V42H56Z', 'C', 'C', 5]],
  neskoncno: [['M50 50C38 32 12 32 12 50C12 68 38 68 50 50C62 32 88 32 88 50C88 68 62 68 50 50Z', null, 'C', 11]],
  oko: [['M8 50Q50 8 92 50Q50 92 8 50Z', null, 'C', 8], [k(50, 50, 14), 'C']],
  vprasaj: [['M34 36C34 14 68 16 67 38C66 52 50 50 50 66', null, 'C', 12], [k(50, 84, 7), 'C']],
  zobnik: [['M50 8V92M8 50H92M20 20L80 80M80 20L20 80', null, 'C', 15], [k(50, 50, 28), 'C'], [k(50, 50, 12), V]],
  hisa: [['M12 50L50 16L88 50', null, 'C', 11], ['M22 50V84H78V50L50 26Z', 'C'], [p(42, 58, 16, 26, 4), V]],
  smeti: [['M20 28H80M40 26V16H60V26', null, 'C', 9], ['M26 38H74L69 86H31Z', 'C', 'C', 6]],
  shrani: [['M18 18H68L84 34V82H18Z', T, Tt, 6], [p(32, 52, 38, 30, 3), V], [p(34, 18, 28, 18, 2), Ts]],
  pin: [['M36 14H64L60 42Q76 48 76 58H24Q24 48 40 42Z', 'C', 'C', 5], ['M50 58V90', null, 'C', 7]],
  opozorilo: [['M50 14L92 84H8Z', Ru, Rt, 9], ['M50 40V58', null, B, 9], [k(50, 72, 5.5), B]],
  pokal: [['M26 24C4 22 8 52 34 52M74 24C96 22 92 52 66 52', null, Rt, 7], ['M26 14H74C74 44 68 60 50 62C32 60 26 44 26 14Z', '#FFC933', Rt, 5], [p(43, 60, 14, 14, 2), Rt], [p(28, 74, 44, 14, 5), Lt], [zvezda(50, 35, 13, 6.5), '#FFF3C4']],
  igre: [['M28 30H72C92 30 96 78 82 80C72 81 70 66 62 66H38C30 66 28 81 18 80C4 78 8 30 28 30Z', K, Kt, 4], ['M31 40V56M23 48H39', null, V, 7], [k(66, 43, 5), Ru], [k(76, 52, 5), V]],
  trgovina: [['M20 40H80L86 88H14Z', T, Tt, 4], ['M34 46V30a16 16 0 0 1 32 0V46', null, Tt, 7], [e(50, 66, 14, 10), Ru]],
  copic: [['M84 10L46 52L56 62L92 20Z', L, Lt, 4], ['M44 52L57 64C54 86 34 90 12 86C26 78 22 58 44 52Z', K, Kt, 4]],
  list: [['M14 84C10 36 40 12 88 14C90 62 64 90 26 76', Z, '#417F33', 5], ['M14 88Q36 52 66 36', null, '#417F33', 5]],
  krog: [[k(50, 50, 40), 'C']],
  oseba: [[k(50, 32, 20), 'C'], ['M12 90C12 60 30 56 50 56C70 56 88 60 88 90Z', 'C']],
  stoji: [[k(50, 16, 12), 'C'], ['M50 34V62M50 62L38 92M50 62L62 92M32 54L50 38L68 54', null, 'C', 10]],
  sedi: [[k(40, 16, 12), 'C'], ['M40 34V60H66V90M40 40L60 50', null, 'C', 10], ['M22 40V72H50M26 72V92M50 72V92', null, 'C', 6]],
  visina: [['M50 12V88M32 30L50 12L68 30M32 70L50 88L68 70', null, 'C', 11]],
  vibracije: [[p(34, 14, 32, 72, 10), 'C'], ['M22 34V66M10 42V58M78 34V66M90 42V58', null, 'C', 7]],
  tezavnost: [[p(12, 58, 20, 28, 5), 'C'], [p(40, 38, 20, 48, 5), 'C'], [p(68, 14, 20, 72, 5), 'C']],
  knjiga: [['M8 22Q30 12 50 24Q70 12 92 22V82Q70 72 50 84Q30 72 8 82Z', V, T, 7], ['M50 24V84', null, T, 5], ['M18 38Q30 33 41 38M18 52Q30 47 41 52', null, L, 5], [p(60, 38, 22, 20, 4), Ru]],
  robot: [[p(18, 36, 64, 46, 18), T, Tt, 4], [p(27, 46, 46, 26, 11), '#17282B'], ['M35 60Q40 53 45 60M55 60Q60 53 65 60', null, Ru, 4.5], ['M30 36C14 30 22 10 36 16C42 4 60 4 64 16C80 12 86 30 70 36Z', '#FFFFFF', '#D9CBB4', 3], [p(29, 31, 42, 8, 3), Ru]],
  darilo: [[p(14, 40, 72, 48, 6), K, Kt, 4], [p(8, 28, 84, 18, 5), K, Kt, 4], [p(43, 28, 14, 60, 1), Ru], ['M50 28C30 28 24 8 38 10C48 12 50 28 50 28C50 28 52 12 62 10C76 8 70 28 50 28Z', null, Ru, 7]],
  // obrazi potrpljenja
  vesel: [[k(50, 50, 40), Ru, Rt, 5], [k(36, 42, 5.5), B], [k(64, 42, 5.5), B], ['M30 56Q50 82 70 56Z', B], ['M42 66Q50 72 58 66', null, K, 5]],
  miren: [[k(50, 50, 40), Ru, Rt, 5], [k(36, 43, 5.5), B], [k(64, 43, 5.5), B], ['M36 64H64', null, B, 6]],
  zaskrbljen: [[k(50, 50, 40), '#FFB48A', '#E27B50', 5], [k(36, 46, 5.5), B], [k(64, 46, 5.5), B], ['M28 36L40 32M72 36L60 32', null, B, 5], ['M36 70Q50 58 64 70', null, B, 6]],
  // poglavja
  vas: [['M14 50L38 28L62 50V84H14Z', '#FFF9EC', '#D3B98C', 3], ['M8 52L38 22L68 52', null, K, 9], [p(31, 60, 14, 24, 3), T], ['M76 84V52', null, Lt, 7], [k(76, 42, 17), Z]],
  trznica: [[p(18, 40, 6, 48, 2), Lt], [p(76, 40, 6, 48, 2), Lt], ['M10 18H90L94 44H6Z', V, Z, 3], ['M10 18H26L24 44H6ZM42 18H58V44H42ZM74 18H90L94 44H76Z', Z], [p(12, 60, 76, 26, 4), L, Lt, 3], [k(32, 58, 8), K], [k(48, 57, 8), Ru], [k(64, 58, 8), K]],
  zima: [['M50 8V92M14 29L86 71M86 29L14 71M50 24L40 14M50 24L60 14M50 76L40 86M50 76L60 86M28 37L14 40M28 37L25 23M72 63L86 60M72 63L75 77M72 37L86 40M72 37L75 23M28 63L14 60M28 63L25 77', null, '#58A7CF', 7]],
  morje: [['M50 10L84 62H50Z', '#FFFFFF', '#3C8FC4', 4], ['M44 22V62H20Z', '#FFE2A0', '#3C8FC4', 4], ['M12 68H88L76 84H26Z', K, Kt, 4], ['M6 92Q18 84 30 92T54 92T78 92T96 90', null, '#3C8FC4', 6]],
  mesto: [[p(8, 44, 24, 44, 3), '#E8C38A', Lt, 3], [p(36, 16, 28, 72, 3), T, Tt, 3], [p(68, 36, 24, 52, 3), '#E8A98A', Kt, 3], ['M43 28H48M53 28H58M43 42H48M53 42H58M43 56H48M53 56H58M15 56H25M15 68H25M75 48H85M75 62H85', null, Ru, 6], [p(45, 70, 10, 18, 2), V]],
  // naprave in orodja
  mesalnik: [[p(10, 80, 78, 12, 6), T, Tt, 3], ['M14 84V42H40V84Z', T], [p(8, 14, 76, 32, 15), T, Tt, 3], [p(9, 34, 74, 6, 2), V], [p(56, 46, 14, 8, 2), S], ['M44 54H86C86 74 78 80 65 80C52 80 44 74 44 54Z', S, St, 3], [p(20, 50, 9, 22, 4.5), Ru, Rt, 2]],
  pecica: pecicaTelo,
  cvrtnik: [[p(12, 38, 66, 48, 10), T, Tt, 4], [p(18, 32, 54, 12, 4), S, St, 3], ['M70 38L94 20', null, B, 9], [k(34, 32, 11), Sk, Skt, 3], [k(55, 32, 11), Sk, Skt, 3], [k(30, 66, 7), Ru], [k(48, 66, 7), K]],
  ponev: [['M66 56L96 34', null, B, 11], [e(40, 60, 35, 24), '#4D5B5C', '#2F3B3C', 5], [e(40, 57, 24, 14), '#F4CE7A', '#DFA748', 3]],
  vafelj: [[k(50, 48, 40), '#EDB257', '#B9762A', 6], ['M36 14V84M50 9V88M64 14V84M14 34H86M10 48H90M14 62H86', null, '#C98835', 5]],
  vitrina: [['M12 86V46Q12 16 42 16H88V86Z', '#D7EEE8', T, 7], ['M16 50H86M16 70H86', null, L, 5], [e(34, 44, 10, 6), Sk], [e(60, 44, 10, 6), Sk], [e(40, 64, 10, 6), Sk], [e(68, 64, 10, 6), Sk]],
  skodelica: [['M74 42C96 38 96 70 70 68', null, K, 8], ['M16 34H76V60C76 78 66 84 46 84C26 84 16 78 16 60Z', K, Kt, 4], [e(46, 34, 30, 8), '#7A4526', Kt, 3], ['M36 20Q30 13 36 6M54 20Q48 13 54 6', null, '#BFAE94', 5]],
  salcka: [['M72 40C92 38 90 62 66 62', null, T, 7], ['M18 36H74V52C74 70 64 76 46 76C28 76 18 70 18 52Z', '#FFFFFF', T, 5], [e(46, 36, 28, 7), '#D98A3A', T, 3], [e(46, 84, 38, 6), '#FFFFFF', T, 4]],
  kozarec: [['M26 14H74L68 88H32Z', '#EAF6F5', '#8FB9B4', 5], ['M29 40H71L67 84H33Z', '#FFA62B'], ['M58 8L50 40', null, K, 6]],
  vrc: [['M66 34C92 30 90 68 66 66', null, S, 8], ['M22 16H70L68 34V80Q68 88 58 88H32Q22 88 22 80V34Z', '#E6F4F7', '#8FB3BC', 5], ['M26 46H65V78Q65 84 57 84H33Q26 84 26 78Z', '#6CBFE8']],
  skleda: [['M8 36H92C92 70 74 84 50 84C26 84 8 70 8 36Z', S, St, 4], [e(50, 36, 42, 12), Te, St, 4], ['M20 50Q26 68 38 74', null, '#EEF1F0', 5]],
  zajemalka: [['M58 60L90 12', null, Lt, 9], ['M12 54H66C66 78 56 86 39 86C22 86 12 78 12 54Z', S, St, 4], [e(39, 54, 27, 8), '#F4DFA0', St, 3]],
  valjar: [['M12 88L88 12', null, K, 12], ['M30 70L70 30', null, L, 30], ['M27 62L62 27', null, '#EBC295', 6]],
  noz: [['M10 72L64 18C78 26 80 42 66 52L34 72Z', '#E6EAE9', St, 4], ['M70 44L90 70', null, Lt, 13]],
  strgalo: [[p(14, 40, 72, 44, 5), '#E1E6E4', St, 4], [p(10, 22, 80, 24, 10), L, Lt, 4]],
  modelcek: [[k(50, 50, 36), null, St, 10], [k(50, 50, 36), null, '#E6EAE9', 5], [k(38, 44, 5), '#4A2718'], [k(60, 40, 5), '#4A2718'], [k(52, 60, 5), '#4A2718']],
  brizga: [['M50 8V26', null, K, 9], [p(28, 4, 44, 9, 4), K], [p(32, 24, 36, 46, 7), '#F4F7F7', St, 4], [p(35, 40, 30, 27, 4), '#B3122A'], ['M44 70H56L52 94H48Z', S, St, 3]],
  sito: [['M66 50L94 30', null, Lt, 9], ['M8 44H72C72 66 58 74 40 74C22 74 8 66 8 44Z', '#E1E6E4', St, 4], ['M20 54H60M26 64H54M30 46V68M42 46V72M54 46V66', null, St, 2.5], [k(24, 86, 3.5), '#FFFFFF', '#CDB58C', 2], [k(42, 90, 3.5), '#FFFFFF', '#CDB58C', 2], [k(58, 84, 3.5), '#FFFFFF', '#CDB58C', 2]],
  soljenka: [['M26 40H74L68 90H32Z', '#F4F7F7', '#8FB3BC', 4], ['M29 60H71L67 86H33Z', '#FFFFFF', '#D8E3E4', 2], ['M24 40C24 6 76 6 76 40Z', K, Kt, 4], [k(40, 26, 3.5), B], [k(52, 20, 3.5), B], [k(62, 28, 3.5), B]],
  lopatka: [['M62 40L92 8', null, Lt, 10], ['M22 38L64 34L66 58L30 90L10 70Z', S, St, 5], ['M26 56L38 70M36 50L50 64', null, St, 4]],
  zlica: [['M46 52L88 12', null, L, 9], [e(30, 68, 20, 17), L, Lt, 4], [e(30, 66, 12, 9), '#EBC295']],
  kremavrecka: [['M18 14Q50 2 82 14L56 74H44Z', V, '#D3B98C', 4], ['M44 74H56L52 92H48Z', S, St, 3], ['M30 12L48 66M52 9L51 66', null, '#E6CFA5', 4]],
  posipalnik: [[p(28, 36, 44, 52, 8), '#F4F7F7', '#8FB3BC', 4], [p(24, 20, 52, 20, 9), Ru, Rt, 4], ['M38 54L42 60M52 52L58 56M40 74L46 70M56 72L60 78M50 64L52 66', null, K, 5]],
  // opravila
  testo: [hlebec(50, 62, 40, 24), ['M26 54Q40 42 56 44', null, '#FFF6DF', 6]],
  dlan: [[roka, Ko, Kot, 4], ['M42 32V50M54 28V50M66 36V50', null, Kot, 3]],
  gneti: [hlebec(48, 70, 42, 20), ['M38 60C30 44 44 38 52 44C50 30 66 26 70 38C80 32 90 42 84 52C80 62 60 70 38 60Z', Ko, Kot, 4], ['M10 40L18 48M22 28L28 38', null, Rt, 5]],
  zvij: [['M10 74H90', null, Tet, 9], [k(44, 48, 26), Te, Tet, 5], ['M44 48C50 42 56 52 46 57C34 62 28 44 40 36C54 28 66 42 62 54', null, Skt, 5], ['M78 30Q92 44 82 60', null, T, 6], ['M74 58L84 64L90 52Z', T, T, 3]],
  polz: [['M50 50C58 44 64 56 52 62C36 68 26 48 38 36C54 22 80 34 78 56C76 80 46 90 26 76', null, Sk, 13], ['M50 50C58 44 64 56 52 62C36 68 26 48 38 36C54 22 80 34 78 56C76 80 46 90 26 76', null, '#F0B563', 5]],
  vrv: [['M10 64C24 40 36 40 50 56S78 72 90 42', null, Tet, 20], ['M10 64C24 40 36 40 50 56S78 72 90 42', null, Te, 13]],
  prekrizaj: [['M30 84L62 40C76 20 90 36 80 50C70 66 30 66 20 50C10 36 24 20 38 40L70 84', null, Tet, 15], ['M30 84L62 40C76 20 90 36 80 50C70 66 30 66 20 50C10 36 24 20 38 40L70 84', null, Te, 9]],
  raztegni: [[e(50, 52, 30, 22), Te, Tet, 4], ['M18 52H4M10 42L2 52L10 62M82 52H96M90 42L98 52L90 62', null, T, 6]],
  dodaj: [['M50 6V38M38 28L50 40L62 28', null, T, 8], ['M10 52H90C90 78 74 90 50 90C26 90 10 78 10 52Z', V, T, 5]],
  obrni: [[e(50, 74, 36, 12), '#F4CE7A', '#DFA748', 4], ['M18 50C20 10 78 8 82 42', null, T, 8], ['M70 40L84 54L94 36Z', T, T, 4]],
  prepogni: [['M10 76C10 40 40 20 86 24C90 56 60 84 10 76Z', '#F4CE7A', '#DFA748', 5], ['M12 74Q46 66 84 26', null, '#DFA748', 5], ['M24 74Q56 74 78 46', null, '#B3122A', 5]],
  odstrani: [['M18 50H82V62C82 82 68 88 50 88C32 88 18 82 18 62Z', '#FFFFFF', T, 5], ['M50 44V8M38 20L50 8L62 20', null, K, 8]],
  stisni: [[k(50, 56, 32), '#FFA62B', '#E07F12', 5], [k(50, 56, 22), '#FFD08A'], ['M50 36V76M30 56H70M36 42L64 70M64 42L36 70', null, '#FFA62B', 3.5], ['M22 14L30 26M50 8V20M78 14L70 26', null, T, 6]],
  pokrij: [['M12 46C12 14 88 14 88 46Z', Sk, Skt, 4], [p(8, 56, 84, 9, 4), Z], ['M12 72H88V76Q88 88 76 88H24Q12 88 12 76Z', '#EDB257', Skt, 4]],
  okrasi: [[p(16, 56, 68, 32, 6), '#F39BB0', '#D96F8B', 4], ['M16 60Q24 74 33 62T50 62T67 62T84 62V56H16Z', V], [p(30, 36, 40, 20, 5), V, '#E6CFA5', 3], ['M50 36V20', null, T, 6], ['M50 6Q58 15 50 20Q42 15 50 6Z', Ru, Rt, 2]],
  // embalaža
  vrecka: [['M30 10L38 28H62L70 10L60 14L50 8L40 14Z', V, L, 3], ['M36 30C14 48 12 90 24 90H76C88 90 86 48 64 30Z', '#F7DDAE', L, 4], [p(34, 24, 32, 8, 4), K], [e(50, 64, 16, 13), Ru, Skt, 3], [k(44, 63, 2), B], [k(56, 63, 2), B], ['M46 68Q50 72 54 68', null, B, 2.5]],
  skatla: [['M10 40L50 26L90 40V80L50 94L10 80Z', V, '#D3B98C', 4], ['M10 40L50 54L90 40M50 54V94', null, '#D3B98C', 4], ['M30 33L70 47V60', null, K, 7]],
  // kontroler
  stranski: [[p(30, 8, 40, 84, 18), '#FFF9EC', '#CDB58C', 4], [p(39, 34, 22, 40, 11), Ru, Rt, 4]],
  sprozilec: [['M34 8H66Q74 40 62 90H42Q30 60 34 8Z', '#FFF9EC', '#CDB58C', 4], ['M62 18C88 20 92 46 72 58Q64 50 66 38Z', Ru, Rt, 4]],
  palica: [[e(50, 72, 38, 18), '#3A4646'], [p(42, 36, 16, 36, 6), '#59686A'], [e(50, 32, 24, 14), Ru, Rt, 4]],
  tipkaA: [[k(50, 50, 40), '#3A4646', Ru, 7]], tipkaX: [[k(50, 50, 40), '#3A4646', Ru, 7]], tipkaY: [[k(50, 50, 40), '#3A4646', Ru, 7]],
  limona: [['M10 50C18 26 40 18 56 20C74 22 82 34 92 46C84 70 66 82 46 80C28 78 18 66 10 50Z', Ru, Rt, 5]],
  svecka: [[p(38, 38, 24, 52, 5), '#8FC9B4', T, 4], ['M40 54L60 46M40 70L60 62', null, '#FFFFFF', 5], ['M50 6Q64 22 50 34Q36 22 50 6Z', Ru, Rt, 4]],
};
/* Drugačna imena za isto risbo. */
Object.assign(IKONE, {
  oblikuj: IKONE.gneti, predpasnik: [['M34 10V30Q34 38 24 42V88H76V42Q66 38 66 30V10M34 10Q50 34 66 10', T, Tt, 5], ['M34 60H66V74Q66 80 50 80Q34 80 34 74Z', V, Tt, 3]],
  stene: [[p(10, 12, 80, 76, 6), '#F7DDAE', L, 4], ['M10 37H90M10 63H90M36 12V37M64 12V37M24 37V63M50 37V63M76 37V63M36 63V88M64 63V88', null, L, 4]],
  tla: [['M4 82L26 28H74L96 82Z', L, Lt, 4], ['M35 28L24 82M50 28V82M65 28L76 82M16 54H84', null, Lt, 4]],
  pult: [[p(6, 26, 88, 14, 5), L, Lt, 4], [p(12, 40, 76, 46, 4), T, Tt, 4], ['M37 46V80M63 46V80', null, Tt, 4]],
  luci: [['M50 4V26', null, B, 5], ['M16 62C18 34 34 26 50 26C66 26 82 34 84 62Z', T, Tt, 4], ['M38 64A12 14 0 0 0 62 64Z', Ru, Rt, 3], ['M50 84V94M28 80L22 90M72 80L78 90', null, Rt, 6]],
  rastline: [['M50 62C46 40 30 34 14 38C18 54 32 62 50 62ZM50 62C54 40 70 34 86 38C82 54 68 62 50 62ZM50 60C34 40 42 18 50 8C58 18 66 40 50 60Z', Z, '#417F33', 3], ['M26 62H74L68 92H32Z', K, Kt, 4]],
  izvesek: [['M8 14H92', null, Lt, 9], ['M28 16V36M72 16V36', null, L, 5], [p(10, 34, 80, 46, 12), L, Lt, 4], [e(50, 57, 17, 14), Ru, Skt, 4]],
  drobtincek: IKONE.robot,
});

const poti = new Map<string, Path2D>();
const pot = (d: string): Path2D => { let q = poti.get(d); if (!q) poti.set(d, q = new Path2D(d)); return q; };

export const imaIkono = (id: string): boolean => id in IKONE;

/** Nariše ikono s središčem v (x, y) in stranico `vel`. Vrne false, če je ni. */
export function narisiIkono(c: CanvasRenderingContext2D, id: string, x: number, y: number, vel: number, barva = B): boolean {
  const s = IKONE[id]; if (!s) return false;
  c.save(); c.translate(x - vel / 2, y - vel / 2); c.scale(vel / 100, vel / 100); c.lineCap = c.lineJoin = 'round';
  for (const [d, f, po, l] of s) {
    const q = pot(d);
    if (po && l) { c.lineWidth = l; c.strokeStyle = po === 'C' ? barva : po; c.stroke(q); }
    if (f) { c.fillStyle = f === 'C' ? barva : f; c.fill(q); }
  }
  if (id.startsWith('tipka')) { c.fillStyle = '#FFFFFF'; c.font = '800 54px "Baloo 2"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(id.slice(5), 50, 67); }
  c.restore();
  return true;
}

/** Ista ikona kot niz SVG (za spletno stran). */
export function ikonaSvg(id: string, atributi = '', barva = B): string {
  const b = (x: string): string => (x === 'C' ? barva : x);
  return `<svg viewBox="0 0 100 100" ${atributi} aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${(IKONE[id] ?? []).map(([d, f, po, l]) =>
    `<path d="${d}" fill="${f ? b(f) : 'none'}"${po && l ? ` stroke="${b(po)}" stroke-width="${l}" paint-order="stroke"` : ''}/>`).join('')}</svg>`;
}

const OPRAVILA: Record<Opravilo, string> = {
  gneti: 'gneti', oblikuj: 'oblikuj', zarezi: 'noz', razvaljaj: 'valjar', razdeli: 'strgalo', izrezi: 'modelcek', dodaj: 'dodaj', namazi: 'zlica',
  zvij: 'zvij', polz: 'polz', vrv: 'vrv', prekrizaj: 'prekrizaj', raztegni: 'raztegni', napolni: 'brizga', posuj: 'sito', peci: 'pecica', obrni: 'obrni',
  prepogni: 'prepogni', nalij: 'vrc', mesaj: 'zlica', odstrani: 'odstrani', stisni: 'stisni', pokrij: 'pokrij', zavij: 'vrecka', okrasi: 'okrasi', narezi: 'noz',
};
/** Ikona za korak recepta. */
export function ikonaKoraka(k: { op: Opravilo; naprava?: string; sestavina?: string; orodje?: string }): string {
  if (k.op === 'peci') return k.naprava === 'skodelica' ? 'ura' : k.naprava ?? 'pecica';
  if (k.op === 'dodaj' && k.sestavina) return k.sestavina;
  if (k.op === 'posuj' && k.orodje) return k.orodje;
  return OPRAVILA[k.op];
}
