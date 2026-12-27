import type { OrodjeId, PostajaId, SestavinaId } from '../core/tipi';

/**
 * Tloris v metrih. Svet: y gor, ulica proti -z, kuhinja proti +z, začetek igralca (0,0,0) gleda proti -z.
 * Vsaka postaja ima lokalni okvir: izhodišče je na VRHU delovne plošče, +x je igralčeva desna,
 * +z kaže proti igralcu, -z stran od njega. Vse na ravni pulta se dviga skupaj z višino pulta.
 */
export const VISINA_PULTA = 0.92;

export const SOBA = { x0: -4, x1: 4, z0: -3.6, z1: 2.4, visina: 2.9 } as const;

export interface Okvir { x: number; z: number; /** zasuk okoli y */ yaw: number }
export const OKVIRJI: Record<PostajaId | 'pecica2' | 'pecica3' | 'razklad' | 'prag', Okvir> = {
  prodaja: { x: 0, z: -0.5, yaw: 0 },
  vitrina: { x: -0.9, z: -0.5, yaw: 0 },
  mesanje: { x: 2.45, z: 2.0, yaw: Math.PI },
  testo: { x: 1.2, z: 2.0, yaw: Math.PI },
  pecica: { x: -0.05, z: 2.0, yaw: Math.PI },
  pecica2: { x: -0.8, z: 2.0, yaw: Math.PI },
  pecica3: { x: -1.55, z: 2.0, yaw: Math.PI },
  stedilnik: { x: -2.7, z: 2.0, yaw: Math.PI },
  okras: { x: -3.6, z: 0.55, yaw: Math.PI / 2 },
  pijace: { x: 3.6, z: 0.25, yaw: -Math.PI / 2 },
  trgovina: { x: 3.5, z: 1.95, yaw: (-3 * Math.PI) / 4 },
  razklad: { x: 3.66, z: -0.8, yaw: -Math.PI / 2 },
  prag: { x: 2.43, z: -3.98, yaw: 0 }, // zunaj pred vrati; višina ne sledi pultu
};

/** Talni cilji teleporta: svetovni položaj in pogled (yaw 0 gleda proti -z). */
export const CILJI: { postaja: PostajaId | 'razklad' | 'prag'; ime: string; x: number; z: number; yaw: number }[] = [
  { postaja: 'prodaja', ime: 'Prodaja', x: 0, z: -0.035, yaw: 0 },
  { postaja: 'vitrina', ime: 'Vitrina', x: -0.95, z: -0.035, yaw: 0 },
  { postaja: 'mesanje', ime: 'Mešanje', x: 2.4, z: 1.535, yaw: Math.PI },
  { postaja: 'testo', ime: 'Testo', x: 1.15, z: 1.535, yaw: Math.PI },
  { postaja: 'pecica', ime: 'Pečica', x: -0.05, z: 1.42, yaw: Math.PI },
  { postaja: 'pecica', ime: 'Dodatni pečici', x: -1.2, z: 1.42, yaw: Math.PI },
  { postaja: 'stedilnik', ime: 'Štedilnik', x: -2.72, z: 1.535, yaw: Math.PI },
  { postaja: 'okras', ime: 'Okraševanje', x: -3.135, z: 0.55, yaw: Math.PI / 2 },
  { postaja: 'pijace', ime: 'Pijače', x: 3.135, z: 0.25, yaw: -Math.PI / 2 },
  { postaja: 'trgovina', ime: 'Trgovina', x: 2.95, z: 1.2, yaw: (-3 * Math.PI) / 4 },
  { postaja: 'vitrina', ime: 'Velika vitrina', x: -1.85, z: -0.035, yaw: 0 }, // za kupljeni razširitvi
  { postaja: 'prag', ime: 'Vrata', x: 2.55, z: -3.45, yaw: 0 },
  { postaja: 'razklad', ime: 'Razklad', x: 3.17, z: -0.8, yaw: -Math.PI / 2 },
];

/** Delovne plošče (svetovni pravokotniki, vrh na višini pulta). */
export const PLOSCE = [
  { ime: 'prodajni pult', x0: -2.75, x1: 1.35, z0: -0.85, z1: -0.25 },
  { ime: 'kuhinjski pult', x0: -3.4, x1: 3.0, z0: 1.75, z1: 2.38 },
  { ime: 'okraševanje', x0: -3.98, x1: -3.35, z0: -0.15, z1: 1.3 },
  { ime: 'pijače', x0: 3.35, x1: 3.98, z0: -0.5, z1: 1.0 },
] as const;

export type T3 = readonly [number, number, number];
export interface Mesto { id: string; postaja: keyof typeof OKVIRJI; na: T3; /** zasuk okoli y v okviru postaje */ yaw?: number }

const mreza = (id: string, postaja: Mesto['postaja'], xs: number[], zs: number[], y = 0): Mesto[] =>
  zs.flatMap((z, r) => xs.map((x, c) => ({ id: `${id}.${r * xs.length + c}`, postaja, na: [x, y, z] as T3 })));

/** Vitrina: glavni del 3 police × 4 mesta, nato dve razširitvi po 3 × 2. Police od zgoraj navzdol. */
export const VITRINA = { x: -0.3, sirina: 0.8, globina: 0.42, visina: 0.56, police: [0.37, 0.2, 0.035], razX: [-0.95, -1.45], razSirina: 0.46 } as const;
const vit: Mesto[] = [];
VITRINA.police.forEach((y, r) => [-0.285, -0.095, 0.095, 0.285].forEach((dx, c) => vit.push({ id: `vitrina.${r * 4 + c}`, postaja: 'vitrina', na: [VITRINA.x + dx, y, -0.08 + r * 0.045] })));
VITRINA.razX.forEach((x, m) => VITRINA.police.forEach((y, r) => [-0.1, 0.1].forEach((dx, c) => vit.push({ id: `vitrina.${12 + m * 6 + r * 2 + c}`, postaja: 'vitrina', na: [x + dx, y, -0.08 + r * 0.045] }))));

/** Vsa mesta, na katera se predmet poravna. Id pred piko določa vrsto mesta. */
export const MESTA: Mesto[] = [
  ...mreza('prodaja', 'prodaja', [-0.1875, -0.0625, 0.0625, 0.1875], [-0.06, 0.07], 0.018),
  { id: 'paket.0', postaja: 'prodaja', na: [-0.2, 0, -0.225] },
  { id: 'paket.1', postaja: 'prodaja', na: [0, 0, -0.225] },
  { id: 'paket.2', postaja: 'prodaja', na: [0.2, 0, -0.225] },
  ...vit,
  { id: 'pekac.vitrina', postaja: 'vitrina', na: [0.38, 0, 0.02] },
  { id: 'skleda.mesalnik', postaja: 'mesanje', na: [-0.2, 0.05, 0.03] },
  { id: 'skleda.testo', postaja: 'testo', na: [-0.43, 0, -0.175] },
  { id: 'deska.velika', postaja: 'testo', na: [0, 0.03, 0] },
  ...mreza('deska', 'testo', [-0.2, 0, 0.2], [-0.1, 0.1], 0.03),
  { id: 'pekac.testo', postaja: 'testo', na: [-0.5, 0, 0.06] },
  { id: 'pekac.pecica1', postaja: 'pecica', na: [0, 0.09, 0] },
  { id: 'pekac.pecica2', postaja: 'pecica2', na: [0, 0.09, 0] },
  { id: 'pekac.pecica3', postaja: 'pecica3', na: [0, 0.09, 0] },
  ...mreza('cvrtnik', 'stedilnik', [-0.49, -0.37], [-0.1, 0.02], 0.1),
  { id: 'ponev.0', postaja: 'stedilnik', na: [-0.08, 0.05, -0.02] },
  { id: 'vafelj.0', postaja: 'stedilnik', na: [0.24, 0.07, -0.02] },
  { id: 'pekac.stedilnik', postaja: 'stedilnik', na: [0.555, 0, 0.02] },
  { id: 'stojalo.0', postaja: 'okras', na: [0, 0.11, 0] },
  ...mreza('pijace', 'pijace', [-0.15, 0, 0.15], [0.08], 0.01),
  { id: 'razklad.0', postaja: 'razklad', na: [0, 0, 0] },
  ...[0, 1, 2].map((i): Mesto => ({ id: `prag.${i}`, postaja: 'prag', na: [0, -0.37 + i * 0.262, 0], yaw: [0.08, -0.06, 0.05][i]! })), // skladovnica na vozičku; najprej gre zgornja
];

/** Pekač 0,36 × 0,26 m; šest mest za kose velikosti 1 v lokalnih koordinatah pekača. */
export const PEKAC = { sirina: 0.36, globina: 0.26, rob: 0.02, mesta: [[-0.11, 0.012, -0.06], [0, 0.012, -0.06], [0.11, 0.012, -0.06], [-0.11, 0.012, 0.06], [0, 0.012, 0.06], [0.11, 0.012, 0.06]] as T3[] } as const;

/** Neomejeni viri sestavin (posode), stalna mesta. */
export const VIRI: { sestavina: SestavinaId; postaja: Mesto['postaja']; na: T3 }[] = [
  ...(['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce'] as SestavinaId[]).map((s, i) => ({
    sestavina: s, postaja: 'mesanje' as const, na: [0.05 + (i % 4) * 0.135, 0, i < 4 ? -0.15 : 0.05] as T3,
  })),
  { sestavina: 'marmelada', postaja: 'stedilnik', na: [0.42, 0, -0.17] },
  { sestavina: 'jabolka', postaja: 'testo', na: [-0.27, 0.1, -0.255] }, // kontekstna polica, glej NADEVNA_MESTA
  { sestavina: 'krema', postaja: 'okras', na: [-0.18, 0, -0.21] },
  { sestavina: 'toplomleko', postaja: 'pijace', na: [0.32, 0, -0.18] },
  { sestavina: 'vrocavoda', postaja: 'pijace', na: [0.47, 0, -0.15] },
  { sestavina: 'kakavprah', postaja: 'pijace', na: [0.3, 0, 0.08] },
  { sestavina: 'smetana', postaja: 'pijace', na: [0.42, 0, 0.1] },
  { sestavina: 'cajvrecka', postaja: 'pijace', na: [0.54, 0, 0.08] },
  { sestavina: 'limona', postaja: 'pijace', na: [-0.3, 0, 0.12] },
  { sestavina: 'pomaranca', postaja: 'pijace', na: [-0.2, 0, -0.22] },
];

/**
 * Dvignjena polička za desko s štirimi posodicami. Kaže le nadeve, ki jih potrebuje trenutni recept,
 * da so vedno na dosegu roke.
 */
export const NADEVNA_MESTA: T3[] = [[-0.27, 0.1, -0.255], [-0.09, 0.1, -0.255], [0.09, 0.1, -0.255], [0.27, 0.1, -0.255]];

export const ORODJA: { orodje: OrodjeId; barva?: 'vanilija' | 'roza' | 'cokolada'; postaja: Mesto['postaja']; na: T3; yaw?: number }[] = [
  { orodje: 'valjar', postaja: 'testo', na: [0.385, 0, 0], yaw: Math.PI / 2 },
  { orodje: 'noz', postaja: 'testo', na: [0.48, 0, 0.12] },
  { orodje: 'strgalo', postaja: 'testo', na: [0.48, 0, 0] },
  { orodje: 'modelcek', postaja: 'testo', na: [0.48, 0, -0.14] },
  { orodje: 'brizga', postaja: 'testo', na: [0.59, 0, 0.12] },
  { orodje: 'sito', postaja: 'testo', na: [0.59, 0, -0.01] },
  { orodje: 'soljenka', postaja: 'testo', na: [0.555, 0, -0.115] },
  { orodje: 'lopatka', postaja: 'stedilnik', na: [0.1, 0, 0.17] },
  { orodje: 'zlica', postaja: 'pijace', na: [0.24, 0, -0.05] },
  { orodje: 'kremavrecka', barva: 'vanilija', postaja: 'okras', na: [0.36, 0, 0.14] },
  { orodje: 'kremavrecka', barva: 'roza', postaja: 'okras', na: [0.44, 0, 0.02] },
  { orodje: 'kremavrecka', barva: 'cokolada', postaja: 'okras', na: [0.52, 0, -0.1] },
  { orodje: 'posipalnik', postaja: 'okras', na: [-0.5, 0, 0.1] },
];

/** Ostali viri: okrasi za torto, posode za pijače, embalaža. */
export const DRUGI_VIRI: { id: 'jagoda' | 'borovnica' | 'svecka' | 'skodelica' | 'salcka' | 'kozarec' | 'vrecka' | 'skatla'; postaja: Mesto['postaja']; na: T3 }[] = [
  { id: 'jagoda', postaja: 'okras', na: [-0.42, 0, -0.14] },
  { id: 'borovnica', postaja: 'okras', na: [-0.31, 0, 0.1] },
  { id: 'svecka', postaja: 'okras', na: [0.3, 0, -0.2] },
  { id: 'skodelica', postaja: 'pijace', na: [-0.5, 0, -0.12] },
  { id: 'salcka', postaja: 'pijace', na: [-0.38, 0, -0.18] },
  { id: 'kozarec', postaja: 'pijace', na: [-0.52, 0, 0.06] },
  { id: 'vrecka', postaja: 'prodaja', na: [0.36, 0, 0.1] },
  { id: 'skatla', postaja: 'prodaja', na: [0.45, 0, -0.16] },
];

/** Naprave: položaj modela v okviru postaje. */
export const NAPRAVE = {
  mesalnik: { postaja: 'mesanje', na: [-0.2, 0, -0.06] },
  blagajna: { postaja: 'prodaja', na: [0.7, 0, -0.04] },
  kovancnik: { postaja: 'prodaja', na: [1.0, 0, -0.05] },
  pecica1: { postaja: 'pecica', na: [0, 0, -0.04] },
  pecica2: { postaja: 'pecica2', na: [0, 0, -0.04] },
  pecica3: { postaja: 'pecica3', na: [0, 0, -0.04] },
  cvrtnik: { postaja: 'stedilnik', na: [-0.43, 0, -0.04] },
  ponev: { postaja: 'stedilnik', na: [-0.08, 0, -0.02] },
  vafelj: { postaja: 'stedilnik', na: [0.24, 0, -0.02] },
  stojalo: { postaja: 'okras', na: [0, 0, 0] },
  ozemalnik: { postaja: 'pijace', na: [0.05, 0, -0.2] },
} as const satisfies Record<string, { postaja: Mesto['postaja']; na: T3 }>;
export type ImeNaprave = keyof typeof NAPRAVE;

/** Koši (odprtina na višini pulta). Svetovni x, z. */
export const KOSI = [{ x: 0.42, z: 1.98 }, { x: -2.03, z: 1.98 }, { x: 0.68, z: -0.07 }, { x: 3.62, z: 1.2 }] as const;

/** Vrsta gostov: 0 je pri pultu. Vhod in izhod sta skozi vrata. */
export const VRSTA: readonly { x: number; z: number; yaw: number }[] = [
  { x: 0.02, z: -1.4, yaw: 0 }, { x: 0.72, z: -1.95, yaw: -0.25 }, { x: 1.5, z: -2.45, yaw: -0.45 },
  { x: 0.1, z: -2.65, yaw: 0 }, { x: -0.75, z: -2.35, yaw: 0.3 }, { x: -1.55, z: -2.75, yaw: 0.45 },
];
export const VRATA = { x: 2.7, z: -3.6, sirina: 0.95, visina: 2.1 } as const;
export const OKNA = [{ x: -2.55 }, { x: -0.85 }, { x: 0.85 }] as const; // širina 1.4, parapet 0.85, vrh loka 2.45
