export type VidezKljuc = 'stene' | 'tla' | 'pult' | 'luci' | 'rastline' | 'izvesek';
/** Indeks različice 0..3; 0 je izhodiščni videz iz referenc. */
export type Videz = Record<VidezKljuc, number>;
export const VIDEZ_0: Videz = { stene: 0, tla: 0, pult: 0, luci: 0, rastline: 0, izvesek: 0 };

export const IMENA_VIDEZA: Record<VidezKljuc, { ime: string; razlicice: [string, string, string, string] }> = {
  stene: { ime: 'Stene', razlicice: ['Vaniljeve ploščice', 'Metina jasa', 'Breskvine črte', 'Modri porcelan'] },
  tla: { ime: 'Tla', razlicice: ['Medeni les in šahovnica', 'Oreh in koralne ploščice', 'Terakota z rozetami', 'Bel javor in modra šahovnica'] },
  pult: { ime: 'Pult', razlicice: ['Vanilija in med', 'Turkizna klasika', 'Koralni lak', 'Oreh in medenina'] },
  luci: { ime: 'Luči', razlicice: ['Turkizni zvonci', 'Mlečne krogle', 'Pletene košare', 'Medeninasti venci'] },
  rastline: { ime: 'Rastline', razlicice: ['Srčasti listi in zelišča', 'Bele marjetice', 'Dišeča sivka', 'Rožnate hortenzije'] },
  izvesek: { ime: 'Izvesek', razlicice: ['Lesen oblak', 'Turkizna tabla', 'Velika žemljica', 'Medeninasti ščit'] },
};

export interface BarvePulta { plosca: number; fronta: number; rob: number; gumb: number; letev: number; steber: number }
export const PULTI: readonly BarvePulta[] = [
  { plosca: 0xd29a62, fronta: 0xfbe9cf, rob: 0xf3dcbc, gumb: 0xffc93a, letev: 0xfdeed8, steber: 0xb97a45 },
  { plosca: 0xe6bd8a, fronta: 0x3f9c8f, rob: 0x2f8175, gumb: 0xffd348, letev: 0x47a698, steber: 0xe0b27c },
  { plosca: 0xffeedd, fronta: 0xf07c6c, rob: 0xd96353, gumb: 0xfff0d4, letev: 0xf4887a, steber: 0xfff0dc },
  { plosca: 0x8a5532, fronta: 0x24564f, rob: 0x1b443f, gumb: 0xe0ac48, letev: 0x2a6159, steber: 0x74452a },
];
