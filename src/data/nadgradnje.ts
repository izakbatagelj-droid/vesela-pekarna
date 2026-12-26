export type NadgradnjaId = 'pecica' | 'mesalnik' | 'vitrina' | 'robot';
export interface Nadgradnja { id: NadgradnjaId; ime: string; stopnje: { cena: number; odDne: number; ucinek: string }[] }

export const NADGRADNJE: Record<NadgradnjaId, Nadgradnja> = {
  pecica: { id: 'pecica', ime: 'Dodatna pečica', stopnje: [
    { cena: 90, odDne: 3, ucinek: 'Druga pečica s svojo uro in pekačem.' },
    { cena: 220, odDne: 12, ucinek: 'Tretja pečica s svojo uro in pekačem.' } ] },
  mesalnik: { id: 'mesalnik', ime: 'Hitrejši mešalnik', stopnje: [
    { cena: 60, odDne: 2, ucinek: 'Testo je gotovo v 60 % časa.' },
    { cena: 150, odDne: 9, ucinek: 'Testo je gotovo v 35 % časa.' } ] },
  vitrina: { id: 'vitrina', ime: 'Večja vitrina', stopnje: [
    { cena: 70, odDne: 4, ucinek: 'Šest dodatnih mest v vitrini.' },
    { cena: 160, odDne: 13, ucinek: 'Še šest dodatnih mest v vitrini.' } ] },
  robot: { id: 'robot', ime: 'Pomočnik Drobtinček', stopnje: [
    { cena: 180, odDne: 7, ucinek: 'Na ukaz odnese poln pekač v vitrino.' } ] },
};

export type VidezId = 'stene' | 'tla' | 'pult' | 'luci' | 'rastline' | 'izvesek' | 'predpasnik';
/** Različica 0 je vedno brezplačna in kupljena. */
export const CENE_VIDEZA: Record<VidezId, [0, number, number, number]> = {
  stene: [0, 30, 45, 70], tla: [0, 30, 45, 70], pult: [0, 25, 40, 60], luci: [0, 20, 35, 55],
  rastline: [0, 15, 25, 40], izvesek: [0, 20, 35, 50], predpasnik: [0, 15, 25, 40],
};
