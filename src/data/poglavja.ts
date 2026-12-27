export type PoglavjeId = 1 | 2 | 3 | 4 | 5;
export type Mehanika = 'osnove' | 'izdelekDneva' | 'topliNapitki' | 'valovi' | 'dobroIme';

export interface Poglavje {
  id: PoglavjeId; ime: string; opis: string; dni: [number, number]; mehanika: Mehanika; pravilo: string;
}
export const POGLAVJA: Poglavje[] = [
  { id: 1, ime: 'Majhna pekarna', opis: 'Vaški trg, koralna tenda in jutranje sonce.', dni: [1, 6], mehanika: 'osnove', pravilo: 'Gostje so potrpežljivi. Spoznaj svojo pekarno.' },
  { id: 2, ime: 'Vaška tržnica', opis: 'Zelena tenda, stojnice in pisane zastavice.', dni: [7, 12], mehanika: 'izdelekDneva', pravilo: 'Izdelek dneva prinese dvojno napitnino.' },
  { id: 3, ime: 'Zimski praznik', opis: 'Sneg, lučke, smrečje in topel večer.', dni: [13, 18], mehanika: 'topliNapitki', pravilo: 'Topel napitek hitro postrezi. Sčasoma se ohladi.' },
  { id: 4, ime: 'Morska promenada', opis: 'Modra tenda, jadrnice in limonovec.', dni: [19, 24], mehanika: 'valovi', pravilo: 'Gostje pridejo v dveh valovih. Premor izkoristi za zalogo.' },
  { id: 5, ime: 'Velika mestna pekarna', opis: 'Medenina, mestni most in večerna svetloba.', dni: [25, 30], mehanika: 'dobroIme', pravilo: 'Vsak zadovoljen gost zapored dvigne dobro ime in zaslužek.' },
];
export const poglavjeDneva = (dan: number): Poglavje => POGLAVJA[Math.min(4, Math.floor((dan - 1) / 6))]!;
