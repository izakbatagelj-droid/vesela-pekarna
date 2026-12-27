import { besedila } from '../../data/besedila';
export type VidezKljuc = 'stene' | 'tla' | 'pult' | 'luci' | 'rastline' | 'izvesek';
/** Indeks različice 0..3; 0 je izhodiščni videz iz referenc. */
export type Videz = Record<VidezKljuc, number>;
export const VIDEZ_0: Videz = { stene: 0, tla: 0, pult: 0, luci: 0, rastline: 0, izvesek: 0 };

export const IMENA_VIDEZA: Record<VidezKljuc, { ime: string; razlicice: [string, string, string, string] }> = {
  stene: { ime: besedila.videz.stene, razlicice: [besedila.videz.vaniljevePloscice, besedila.videz.metinaJasa, besedila.videz.breskvineCrte, besedila.videz.modriPorcelan] },
  tla: { ime: besedila.videz.tla, razlicice: [besedila.videz.medeniLesInSahovnica, besedila.videz.orehInKoralnePloscice, besedila.videz.terakotaZRozetami, besedila.videz.belJavorInModraSahovnica] },
  pult: { ime: besedila.videz.pult, razlicice: [besedila.videz.vanilijaInMed, besedila.videz.turkiznaKlasika, besedila.videz.koralniLak, besedila.videz.orehInMedenina] },
  luci: { ime: besedila.videz.luci, razlicice: [besedila.videz.turkizniZvonci, besedila.videz.mlecneKrogle, besedila.videz.pleteneKosare, besedila.videz.medeninastiVenci] },
  rastline: { ime: besedila.videz.rastline, razlicice: [besedila.videz.srcastiListiInZelisca, besedila.videz.beleMarjetice, besedila.videz.disecaSivka, besedila.videz.roznateHortenzije] },
  izvesek: { ime: besedila.videz.izvesek, razlicice: [besedila.videz.lesenOblak, besedila.videz.turkiznaTabla, besedila.videz.velikaZemljica, besedila.videz.medeninastiScit] },
};

export interface BarvePulta { plosca: number; fronta: number; rob: number; gumb: number; letev: number; steber: number }
export const PULTI: readonly BarvePulta[] = [
  { plosca: 0xd2a271, fronta: 0xfff3de, rob: 0xf6e4c8, gumb: 0xffc93a, letev: 0xfff3e0, steber: 0xbd8552 },
  { plosca: 0xe6bd8a, fronta: 0x3f9c8f, rob: 0x2f8175, gumb: 0xffd348, letev: 0x47a698, steber: 0xe0b27c },
  { plosca: 0xffeedd, fronta: 0xf07c6c, rob: 0xd96353, gumb: 0xfff0d4, letev: 0xf4887a, steber: 0xfff0dc },
  { plosca: 0x8a5532, fronta: 0x24564f, rob: 0x1b443f, gumb: 0xe0ac48, letev: 0x2a6159, steber: 0x74452a },
];
