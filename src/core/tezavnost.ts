import type { Tezavnost } from './stanje';
import { besedila } from '../data/besedila';

export interface Pravila {
  ime: string;
  /** Sekunde do prvega gosta in med prihodi. */
  prviPrihod: number; razmik: number;
  /** Osnovno potrpljenje v sekundah pri pultu. */
  potrpljenje: number;
  /** Kako hitro kopni potrpljenje tistim, ki še niso na vrsti. */
  vVrsti: number;
  /** Omejitvi navadnih naročil. */
  najvecVrst: number; najvecKosov: number;
  /** Dodatni gostje na dan. */
  dodatnih: number;
  /** Sekunde po »Pečeno«, preden se izdelek zažge. */
  oknoPeke: number;
  /** Trajanje dneva v sekundah. */
  trajanje: number;
  /** Po koliko sekundah brez napredka se pokaže namig. */
  namigPo: number;
}
export const PRAVILA: Record<Tezavnost, Pravila> = {
  lahka: { ime: besedila.tezavnost.lahka, prviPrihod: 30, razmik: 42, potrpljenje: 420, vVrsti: 0.3, najvecVrst: 3, najvecKosov: 2, dodatnih: 0, oknoPeke: 40, trajanje: 1500, namigPo: 8 },
  srednja: { ime: besedila.tezavnost.srednja, prviPrihod: 25, razmik: 27, potrpljenje: 230, vVrsti: 0.4, najvecVrst: 3, najvecKosov: 3, dodatnih: 1, oknoPeke: 25, trajanje: 1300, namigPo: 18 },
  tezka: { ime: besedila.tezavnost.tezka, prviPrihod: 20, razmik: 23, potrpljenje: 205, vVrsti: 0.45, najvecVrst: 3, najvecKosov: 5, dodatnih: 2, oknoPeke: 15, trajanje: 1150, namigPo: 60 },
};
/** Topel napitek je svež toliko sekund (tretje poglavje). */
export const HLAJENJE = 75;
export const NAJVEC_OSEB = 6;
export const VRNITEV_S_TAL = 2;
