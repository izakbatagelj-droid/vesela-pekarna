/**
 * Izvirne skladbe za Veselo pekarno. Zapis takta: »C5/1 E5/.5 -/.5« (ton/dobe, - je pavza).
 * Tu so samo note in oblika; zvočila in razporejanje so v glasba.ts.
 */
export type SkladbaId = 'meni' | 1 | 2 | 3 | 4 | 5 | 'mini' | 'slavje';
export type Zvocilo = 'harmonika' | 'klarinet' | 'piscal' | 'trobenta' | 'celesta' | 'vibrafon' | 'marimba' | 'kitara';
export type Slog = 'valcek' | 'trznica' | 'zima' | 'bossa' | 'swing' | 'zibanje' | 'poskocna' | 'praznik';
/** Takt: akordi (presledek deli takt na pol) in melodija. */
export type Takt = readonly [akordi: string, melodija: string];
export interface Nastop {
  del: string; mel: Zvocilo;
  /** Drugi glas pod melodijo. */
  drugi?: Zvocilo;
  /** Prestavitev melodije v oktavah. */
  oktava?: number;
  /** Okrašena ponovitev z menjalnimi in prehajalnimi toni. */
  okras?: true;
  /** Tišja zasedba spremljave. */
  redko?: true;
}
export interface Skladba { ime: string; tempo: number; dob: 3 | 4; lestvica: string; slog: Slog; swing?: number; deli: Record<string, readonly Takt[]>; oblika: readonly Nastop[] }

const MENI_A: Takt[] = [
  ['C', 'G4/.5 C5/.5 E5/1 D5/.5 C5/.5 E5/1'], ['Am', 'C5/.5 E5/.5 A5/1 G5/.5 E5/.5 C5/1'],
  ['F', 'F5/1 A5/.5 G5/.5 F5/1 C5/1'], ['G', 'D5/1.5 E5/.5 D5/1 B4/1'],
  ['C', 'G4/.5 C5/.5 E5/1 D5/.5 C5/.5 E5/1'], ['Em', 'B4/.5 E5/.5 G5/1 B5/1 G5/1'],
  ['F G', 'A5/1 F5/1 D5/.5 G5/.5 B4/1'], ['C', 'C5/2 E5/.5 C5/.5 -/1'],
];
const ZIMA_A: Takt[] = [
  ['F', 'C5/1 A5/1 G5/.5 F5/.5 C5/1'], ['Am', 'E5/1.5 C5/.5 E5/2'], ['Dm', 'D5/1 A5/1 F5/.5 E5/.5 D5/1'], ['Bb', 'F5/1.5 D5/.5 F5/2'],
  ['F', 'C5/1 A5/1 C6/1 A5/1'], ['Dm', 'F5/1 A5/.5 G5/.5 F5/1 D5/1'], ['Gm', 'Bb5/1 A5/.5 G5/.5 D5/1 G5/1'], ['C', 'E5/1 G5/1 C5/2'],
];
const BOSSA_A: Takt[] = [
  ['Gmaj7', 'D5/1.5 B4/.5 F#5/2'], ['Gmaj7', 'E5/.5 D5/1 B4/.5 D5/2'], ['Am7', 'C5/1.5 E5/.5 G5/2'], ['D7', 'F#5/.5 E5/1 C5/.5 A4/2'],
  ['Bm7', 'D5/1.5 F#5/.5 A5/2'], ['E7', 'G#5/.5 B5/1 G#5/.5 E5/2'], ['Am7', 'E5/.5 G5/1 E5/.5 C5/1 B4/1'], ['D7', 'A4/1 C5/1 F#5/1 E5/1'],
];
const SWING_A: Takt[] = [
  ['F6 D7', 'A4/.5 C5/.5 F5/1 F#5/.5 D5/1.5'], ['Gm7 C7', 'G5/1 F5/.5 D5/.5 E5/1 -/1'], ['Am7 D7', 'C5/.5 E5/.5 G5/1 F#5/.5 D5/1.5'], ['Gm7 C7', 'Bb4/.5 D5/.5 F5/1 E5/2'],
  ['F7', 'A5/1 F5/.5 Eb5/.5 C5/1 A4/1'], ['Bb6 Bdim7', 'Bb4/.5 D5/.5 G5/1 G#5/1 F5/1'], ['F6 D7', 'A5/1.5 F5/.5 F#5/1 A5/1'], ['Gm7 C7', 'Bb5/.5 A5/.5 G5/1 E5/1 -/1'],
];

export const SKLADBE: Record<SkladbaId, Skladba> = {
  meni: {
    ime: 'Nasmejana žemljica', tempo: 96, dob: 4, lestvica: 'C D E F G A B', slog: 'zibanje',
    deli: {
      A: MENI_A,
      B: [['F', 'A5/1.5 G5/.5 F5/1 A5/1'], ['C', 'G5/1.5 F5/.5 E5/2'], ['Dm', 'F5/1.5 E5/.5 D5/1 F5/1'], ['Am', 'E5/1 C5/1 A4/2'],
        ['F', 'A5/1 C6/1 A5/1 F5/1'], ['C', 'G5/1 E5/1 C5/2'], ['D7', 'F#5/1 A5/1 F#5/1 D5/1'], ['G', 'G5/2 D5/1 B4/1']],
    },
    oblika: [{ del: 'A', mel: 'celesta', redko: true }, { del: 'A', mel: 'piscal', okras: true }, { del: 'B', mel: 'klarinet', drugi: 'celesta' }, { del: 'A', mel: 'celesta', drugi: 'klarinet' },
      { del: 'B', mel: 'piscal', okras: true, redko: true }, { del: 'A', mel: 'kitara', oktava: -1, okras: true }],
  },
  1: {
    ime: 'Vaško jutro', tempo: 142, dob: 3, lestvica: 'G A B C D E F#', slog: 'valcek',
    deli: {
      A: [['G', 'D5/1 B4/.5 D5/.5 G5/1'], ['G', 'F#5/1 E5/.5 D5/.5 B4/1'], ['C', 'C5/1 E5/1 G5/1'], ['G', 'D5/2 B4/1'],
        ['Am', 'C5/1 B4/.5 C5/.5 E5/1'], ['D7', 'D5/1 C5/1 A4/1'], ['G', 'B4/1 D5/1 G5/1'], ['D7', 'A5/2 F#5/1'],
        ['G', 'D5/1 B4/.5 D5/.5 G5/1'], ['G7', 'F5/1 E5/.5 D5/.5 B4/1'], ['C', 'C5/1 E5/1 A5/1'], ['Cm', 'G5/2 Eb5/1'],
        ['G', 'D5/1 G5/1 B5/1'], ['D7', 'A5/1 C6/.5 A5/.5 F#5/1'], ['G', 'G5/2 D5/1'], ['G', 'G5/1 -/2']],
      B: [['Em', 'E5/1.5 F#5/.5 G5/1'], ['Em', 'B5/2 G5/1'], ['B7', 'F#5/1.5 G5/.5 A5/1'], ['B7', 'F#5/2 D#5/1'],
        ['Am', 'E5/1 C5/1 E5/1'], ['B7', 'D#5/1 F#5/1 A5/1'], ['Em', 'G5/1 F#5/.5 E5/.5 B4/1'], ['Em', 'E5/3'],
        ['C', 'G5/1 E5/.5 G5/.5 C6/1'], ['G', 'B5/2 G5/1'], ['Am', 'A5/1 E5/.5 A5/.5 C6/1'], ['D7', 'A5/2 F#5/1'],
        ['G', 'G5/1 D5/1 G5/1'], ['Em', 'B5/1 A5/.5 G5/.5 E5/1'], ['A7', 'C#5/1 E5/1 A5/1'], ['D7', 'F#5/1 E5/1 D5/1']],
      C: [['C', 'E5/1 G5/2'], ['G7', 'F5/1 D5/2'], ['G7', 'B4/1 D5/1 F5/1'], ['C', 'E5/3'],
        ['F', 'A5/1 G5/.5 F5/.5 C5/1'], ['C', 'G5/2 E5/1'], ['D7', 'F#5/1 E5/1 D5/1'], ['G7', 'D5/1 G5/2'],
        ['C', 'E5/1 G5/2'], ['C7', 'Bb5/1 G5/2'], ['F', 'A5/1 C6/1 A5/1'], ['F', 'F5/3'],
        ['C', 'E5/1 G5/1 C6/1'], ['G7', 'B5/1 A5/.5 G5/.5 F5/1'], ['C', 'E5/1 C5/2'], ['D7', 'D5/1 E5/1 F#5/1']],
    },
    oblika: [{ del: 'A', mel: 'harmonika' }, { del: 'A', mel: 'harmonika', drugi: 'klarinet', okras: true }, { del: 'B', mel: 'klarinet', drugi: 'harmonika' }, { del: 'A', mel: 'harmonika', drugi: 'harmonika' },
      { del: 'C', mel: 'piscal', redko: true }, { del: 'C', mel: 'klarinet', drugi: 'piscal', okras: true }, { del: 'B', mel: 'harmonika', okras: true }, { del: 'A', mel: 'harmonika', drugi: 'klarinet' }],
  },
  2: {
    ime: 'Na tržnici', tempo: 118, dob: 4, lestvica: 'D E F# G A B C#', slog: 'trznica',
    deli: {
      A: [['D', 'F#5/.5 A5/.5 F#5/.5 D5/.5 E5/.5 F#5/.5 A4/1'], ['D', 'D5/.5 E5/.5 F#5/.5 G5/.5 A5/1 A5/1'], ['G', 'B5/.5 A5/.5 G5/.5 B5/.5 A5/.5 G5/.5 D5/1'], ['A', 'E5/.5 F#5/.5 G5/.5 E5/.5 C#5/1 A4/1'],
        ['D', 'F#5/.5 A5/.5 F#5/.5 D5/.5 E5/.5 F#5/.5 A4/1'], ['Bm', 'D5/.5 E5/.5 F#5/.5 D5/.5 B5/1 F#5/1'], ['Em A', 'G5/.5 F#5/.5 E5/.5 G5/.5 E5/.5 D5/.5 C#5/.5 E5/.5'], ['D', 'D5/1 F#5/.5 D5/.5 D5/1 -/1']],
      B: [['G', 'B5/1 B5/.5 A5/.5 G5/1 D5/1'], ['D', 'A5/1 A5/.5 G5/.5 F#5/1 D5/1'], ['A', 'E5/.5 A5/.5 G5/.5 E5/.5 C#5/.5 E5/.5 G5/1'], ['D', 'F#5/1 A5/.5 F#5/.5 D5/2'],
        ['G', 'B5/1 D6/.5 B5/.5 G5/1 B5/1'], ['D', 'A5/1 F#5/.5 A5/.5 D5/2'], ['E7', 'E5/.5 G#5/.5 B5/.5 G#5/.5 E5/1 D5/1'], ['A', 'C#5/.5 E5/.5 A5/.5 G5/.5 E5/1 -/1']],
      C: [['D', 'A4/1.5 D5/.5 F#5/2'], ['C', 'E5/1.5 G5/.5 E5/2'], ['G', 'D5/1.5 G5/.5 B5/2'], ['D', 'A5/1.5 F#5/.5 D5/2'],
        ['Bm', 'B4/.5 D5/.5 F#5/1 B5/2'], ['F#m', 'A5/.5 F#5/.5 C#5/1 F#5/2'], ['G', 'G5/.5 A5/.5 B5/1 G5/1 D5/1'], ['A', 'E5/.5 F#5/.5 G5/.5 F#5/.5 E5/1 C#5/1']],
    },
    oblika: [{ del: 'A', mel: 'piscal', redko: true }, { del: 'A', mel: 'piscal', drugi: 'marimba' }, { del: 'B', mel: 'klarinet', drugi: 'marimba' }, { del: 'A', mel: 'marimba', okras: true },
      { del: 'C', mel: 'klarinet', redko: true }, { del: 'C', mel: 'piscal', drugi: 'klarinet' }, { del: 'B', mel: 'marimba', drugi: 'piscal', okras: true }, { del: 'A', mel: 'piscal', drugi: 'klarinet', okras: true }],
  },
  3: {
    ime: 'Sneg na okenski polici', tempo: 88, dob: 4, lestvica: 'F G A Bb C D E', slog: 'zima',
    deli: {
      A: ZIMA_A, Z: [...ZIMA_A.slice(0, 6), ['Gm C', 'Bb5/1 G5/1 E5/1 G5/1'], ['F', 'F5/3 -/1']],
      B: [['Bb', 'D5/.5 F5/.5 Bb5/1 A5/1 F5/1'], ['C', 'E5/.5 G5/.5 C6/1 Bb5/1 G5/1'], ['Am', 'C5/.5 E5/.5 A5/1 G5/1 E5/1'], ['Dm', 'F5/2 D5/2'],
        ['Bb', 'D5/.5 F5/.5 Bb5/1 D6/1 Bb5/1'], ['F', 'C6/1 A5/1 F5/2'], ['G7', 'B4/.5 D5/.5 G5/1 F5/1 D5/1'], ['C', 'E5/1 G5/1 C5/2']],
      C: [['Dm', 'A5/3 F5/1'], ['Bb', 'Bb5/2 F5/2'], ['F', 'C6/3 A5/1'], ['C', 'G5/4'], ['Dm', 'A5/2 D5/2'], ['Bb', 'F5/2 D5/2'], ['Gm', 'Bb5/1 A5/1 G5/2'], ['C7', 'E5/2 G5/2']],
    },
    oblika: [{ del: 'A', mel: 'celesta', redko: true }, { del: 'Z', mel: 'celesta', drugi: 'celesta', okras: true }, { del: 'B', mel: 'piscal' }, { del: 'Z', mel: 'celesta', drugi: 'piscal' },
      { del: 'C', mel: 'klarinet', redko: true }, { del: 'B', mel: 'celesta', drugi: 'klarinet', okras: true }, { del: 'A', mel: 'piscal', drugi: 'celesta' }, { del: 'Z', mel: 'celesta', okras: true }],
  },
  4: {
    ime: 'Pristanišče ob petih', tempo: 124, dob: 4, lestvica: 'G A B C D E F#', slog: 'bossa',
    deli: {
      A: BOSSA_A, Z: [...BOSSA_A.slice(0, 6), ['Am7 D7', 'E5/.5 C5/1 A4/.5 C5/1 F#5/1'], ['G6', 'G5/3 -/1']],
      B: [['Cmaj7', 'E5/1 G5/.5 B5/1.5 G5/1'], ['Cm6', 'A5/1 G5/.5 Eb5/1.5 C5/1'], ['Bm7', 'D5/1 F#5/.5 A5/1.5 F#5/1'], ['E7', 'G#5/2 E5/1 D5/1'],
        ['Am7', 'C5/1 E5/.5 G5/1.5 E5/1'], ['D7', 'F#5/1 A5/.5 C6/1.5 A5/1'], ['Gmaj7', 'B5/3 F#5/1'], ['D7', 'F#5/1 E5/1 C5/1 A4/1']],
      C: [['Em7', 'B4/.5 E5/.5 G5/1.5 F#5/.5 E5/1'], ['A7', 'C#5/1.5 E5/.5 G5/2'], ['Am7', 'A4/.5 C5/.5 E5/1.5 D5/.5 C5/1'], ['D7', 'A4/1.5 C5/.5 F#5/2'],
        ['Em7', 'B5/1 G5/1.5 F#5/.5 E5/1'], ['A7', 'G5/1 E5/1.5 D5/.5 C#5/1'], ['Am7', 'C5/1 E5/1 G5/1 A5/1'], ['D7', 'A5/1.5 F#5/.5 D5/2']],
    },
    oblika: [{ del: 'A', mel: 'kitara', redko: true }, { del: 'Z', mel: 'piscal' }, { del: 'B', mel: 'klarinet' }, { del: 'Z', mel: 'piscal', drugi: 'klarinet' },
      { del: 'C', mel: 'kitara', okras: true }, { del: 'B', mel: 'piscal', drugi: 'vibrafon' }, { del: 'A', mel: 'vibrafon', okras: true }, { del: 'Z', mel: 'kitara', drugi: 'piscal' }],
  },
  5: {
    ime: 'Tramvaj do pekarne', tempo: 134, dob: 4, lestvica: 'F G A Bb C D E', slog: 'swing', swing: .64,
    deli: {
      A: SWING_A, Z: [...SWING_A.slice(0, 6), ['Gm7 C7', 'Bb5/.5 A5/.5 G5/1 E5/.5 G5/.5 C5/1'], ['F6', 'F5/1 -/.5 F5/.5 F5/1 -/1']],
      B: [['A7', 'C#5/.5 E5/.5 G5/1.5 E5/.5 C#5/1'], ['A7', 'A5/1 G5/.5 E5/1.5 -/1'], ['D7', 'F#5/.5 A5/.5 C6/1.5 A5/.5 F#5/1'], ['D7', 'D5/1 F#5/.5 A5/1.5 -/1'],
        ['G7', 'B4/.5 D5/.5 F5/1.5 D5/.5 B4/1'], ['G7', 'G5/1 F5/.5 D5/1.5 -/1'], ['C7', 'E5/.5 G5/.5 Bb5/1 G5/.5 E5/.5 C5/1'], ['C7', 'D5/.5 E5/.5 G5/1 Bb5/.5 G5/.5 E5/1']],
    },
    oblika: [{ del: 'A', mel: 'vibrafon', redko: true }, { del: 'Z', mel: 'trobenta' }, { del: 'B', mel: 'klarinet' }, { del: 'Z', mel: 'trobenta', drugi: 'klarinet' },
      { del: 'A', mel: 'klarinet', okras: true }, { del: 'Z', mel: 'vibrafon', okras: true }, { del: 'B', mel: 'trobenta', drugi: 'vibrafon' }, { del: 'Z', mel: 'vibrafon', drugi: 'trobenta' }],
  },
  mini: {
    ime: 'Hitre roke', tempo: 148, dob: 4, lestvica: 'C D E F G A B', slog: 'poskocna',
    deli: {
      A: [['C', 'E5/.5 -/.5 G5/.5 E5/.5 C5/1 G4/1'], ['C', 'C5/.5 D5/.5 E5/.5 G5/.5 E5/1 C5/1'], ['F', 'F5/.5 -/.5 A5/.5 F5/.5 C5/1 F5/1'], ['G', 'D5/.5 E5/.5 F5/.5 D5/.5 B4/1 G4/1'],
        ['C', 'E5/.5 -/.5 G5/.5 E5/.5 C6/1 G5/1'], ['Am', 'A5/.5 G5/.5 E5/.5 C5/.5 A4/1 C5/1'], ['D7 G', 'D5/.5 F#5/.5 A5/1 G5/.5 F5/.5 D5/1'], ['C', 'C5/1 G5/.5 E5/.5 C5/1 -/1']],
      B: [['Am', 'A5/1 E5/.5 C5/.5 A4/1 C5/1'], ['Em', 'B4/.5 E5/.5 G5/1 E5/2'], ['F', 'A5/1 F5/.5 A5/.5 C6/1 A5/1'], ['C', 'G5/1 E5/1 C5/2'],
        ['Dm', 'D5/.5 F5/.5 A5/1 F5/1 D5/1'], ['Am', 'C5/.5 E5/.5 A5/1 E5/2'], ['D7', 'F#5/.5 A5/.5 D5/1 F#5/1 A5/1'], ['G', 'G5/.5 F5/.5 D5/.5 B4/.5 G4/1 -/1']],
    },
    oblika: [{ del: 'A', mel: 'marimba' }, { del: 'A', mel: 'piscal', drugi: 'marimba' }, { del: 'B', mel: 'klarinet' }, { del: 'A', mel: 'marimba', okras: true },
      { del: 'B', mel: 'piscal', drugi: 'klarinet', okras: true }, { del: 'A', mel: 'klarinet', drugi: 'marimba' }],
  },
  slavje: {
    ime: 'Torta za vse', tempo: 126, dob: 4, lestvica: 'G A B C D E F#', slog: 'praznik',
    deli: {
      A: [['G', 'B4/.5 D5/.5 G5/1 G5/.5 A5/.5 B5/1'], ['C', 'C6/1 A5/.5 G5/.5 E5/1 G5/1'], ['G', 'B5/1 G5/.5 D5/.5 B4/1 D5/1'], ['D', 'A5/1.5 G5/.5 F#5/1 D5/1'],
        ['G', 'B4/.5 D5/.5 G5/1 G5/.5 A5/.5 B5/1'], ['C', 'C6/1 E5/.5 G5/.5 C6/1 A5/1'], ['D7', 'A5/.5 B5/.5 C6/.5 A5/.5 F#5/1 A5/1'], ['G', 'G5/1 B5/.5 G5/.5 G5/1 -/1']],
      B: [['Em', 'E5/1 G5/1 B5/1 G5/1'], ['Bm', 'F#5/1 D5/1 B4/2'], ['C', 'C5/.5 E5/.5 G5/1 E5/1 G5/1'], ['G', 'D5/1 B4/1 G5/2'],
        ['Am', 'A5/1 E5/.5 A5/.5 C6/1 A5/1'], ['Em', 'B5/1 G5/1 E5/2'], ['A7', 'C#5/.5 E5/.5 A5/1 G5/1 E5/1'], ['D', 'F#5/1 A5/1 D5/1 -/1']],
    },
    oblika: [{ del: 'A', mel: 'trobenta', drugi: 'harmonika' }, { del: 'A', mel: 'harmonika', drugi: 'klarinet', okras: true }, { del: 'B', mel: 'klarinet', drugi: 'harmonika' }, { del: 'A', mel: 'trobenta', drugi: 'klarinet' },
      { del: 'B', mel: 'harmonika', okras: true }, { del: 'A', mel: 'celesta', drugi: 'trobenta' }],
  },
};

const PC: Record<string, number> = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const VRSTE: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9] };

export interface Nota { t: number; d: number; m: number }
export function midi(ime: string): number {
  const x = /^([A-G][#b]?)(\d)$/.exec(ime); if (!x) throw new Error(`Neznan ton ${ime}`);
  return PC[x[1]] + 12 * (Number(x[2]) + 1);
}
export function melodija(zapis: string): { note: Nota[]; dob: number } {
  const note: Nota[] = []; let t = 0;
  for (const z of zapis.split(' ')) { const [n, d] = z.split('/'), dd = Number(d); if (!(dd > 0)) throw new Error(`Slab zapis ${z}`); if (n !== '-') note.push({ t, d: dd, m: midi(n) }); t += dd; }
  return { note, dob: t };
}
/** Akord kot tonski razredi; prvi je temeljni ton. */
export function akord(ime: string): number[] {
  const x = /^([A-G][#b]?)(.*)$/.exec(ime), v = x && VRSTE[x[2]]; if (!x || !v) throw new Error(`Neznan akord ${ime}`);
  return v.map((i) => (PC[x[1]] + i) % 12);
}
export const razredi = (lestvica: string): number[] => lestvica.split(' ').map((n) => PC[n]);
export const steviloTaktov = (s: Skladba): number => s.oblika.reduce((n, o) => n + s.deli[o.del].length, 0);
