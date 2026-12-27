import type { IzdelekId, Korak, Recept, SestavinaId } from '../core/tipi';

const peci = (naprava: NonNullable<Korak['naprava']>, sekund: number, opis: string): Korak => ({
  op: 'peci', naprava, sekund, enot: 1, opis,
  postaja: naprava === 'pecica' ? 'pecica' : naprava === 'skodelica' ? 'pijace' : 'stedilnik',
});
const t = (op: Korak['op'], enot: number, opis: string, x: Partial<Korak> = {}): Korak => ({
  op, enot, opis, postaja: 'testo', ...x,
});
const p = (op: Korak['op'], enot: number, opis: string, x: Partial<Korak> = {}): Korak => ({
  op, enot, opis, postaja: 'pijace', ...x,
});

export const RECEPTI: Record<IzdelekId, Recept> = {
  kruh: {
    id: 'kruh', donos: 2, velikost: 3,
    mesanica: { sestavine: { moka: 2, voda: 1, kvas: 1, sol: 1 }, sekund: 5, vrsta: 'testo', porcij: 2 },
    koraki: [
      t('gneti', 4, 'Pregneti testo z dlanmi.'),
      t('razdeli', 1, 'Testo razpolovi s strgalom.', { orodje: 'strgalo', kosov: 2 }),
      t('oblikuj', 2, 'Oblikuj hlebec s kroženjem dlani.'),
      t('zarezi', 3, 'Trikrat zareži hlebec.', { orodje: 'noz' }),
      peci('pecica', 14, 'Speci kruh.'),
    ],
  },
  zemlja: {
    id: 'zemlja', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, voda: 1, kvas: 1, sol: 1 }, sekund: 4, vrsta: 'testo', porcij: 4 },
    koraki: [
      t('razdeli', 3, 'Testo razdeli na štiri kose.', { orodje: 'strgalo', kosov: 4 }),
      t('zarezi', 1, 'Zareži žemljo po sredini.', { orodje: 'noz' }),
      peci('pecica', 10, 'Speci žemlje.'),
    ],
  },
  rogljicek: {
    id: 'rogljicek', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, maslo: 1, mleko: 1, kvas: 1 }, sekund: 4, vrsta: 'testo', porcij: 4 },
    koraki: [
      t('razvaljaj', 3, 'Razvaljaj masleno testo.', { orodje: 'valjar' }),
      t('razdeli', 3, 'Nareži testo na trikotnike.', { orodje: 'strgalo', kosov: 4 }),
      t('zvij', 1, 'Zvij trikotnik od širokega roba proti konici.'),
      peci('pecica', 11, 'Speci rogljičke.'),
    ],
  },
  krof: {
    id: 'krof', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, jajce: 1, mleko: 1, kvas: 1 }, sekund: 4, vrsta: 'testo', porcij: 4 },
    koraki: [
      t('razdeli', 3, 'Testo razdeli na štiri kose.', { orodje: 'strgalo', kosov: 4 }),
      t('oblikuj', 1, 'Oblikuj gladko kroglico.'),
      peci('cvrtnik', 8, 'Zapri cvrtnik in ocvri krofe.'),
      t('napolni', 1, 'Napolni krof z marmelado.', { orodje: 'brizga' }),
      t('posuj', 1, 'Posuj krof s sladkorjem.', { orodje: 'sito' }),
    ],
  },
  piskot: {
    id: 'piskot', donos: 6, velikost: 1,
    mesanica: { sestavine: { moka: 1, maslo: 1, sladkor: 1 }, sekund: 3, vrsta: 'testo', porcij: 6 },
    koraki: [
      t('razvaljaj', 2, 'Razvaljaj testo za piškote.', { orodje: 'valjar' }),
      t('izrezi', 6, 'Izreži šest piškotov z modelčkom.', { orodje: 'modelcek', kosov: 6 }),
      t('dodaj', 1, 'Dodaj koščke čokolade.', { sestavina: 'cokolada' }),
      peci('pecica', 8, 'Speci piškote.'),
    ],
  },
  mafin: {
    id: 'mafin', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, jajce: 1, sladkor: 1, mleko: 1 }, sekund: 3, vrsta: 'masa', porcij: 4 },
    koraki: [
      t('nalij', 1, 'Z zajemalko odmeri maso v modelček na pekaču.'),
      t('dodaj', 1, 'Dodaj borovnice.', { sestavina: 'borovnice' }),
      peci('pecica', 10, 'Speci mafine.'),
    ],
  },
  strudelj: {
    id: 'strudelj', donos: 3, velikost: 6,
    mesanica: { sestavine: { moka: 1, voda: 1, maslo: 1 }, sekund: 4, vrsta: 'testo', porcij: 3 },
    koraki: [
      t('razvaljaj', 3, 'Testo razvaljaj na tanko.', { orodje: 'valjar' }),
      t('dodaj', 3, 'Razporedi jabolka.', { sestavina: 'jabolka' }),
      t('zvij', 2, 'Zvij testo z obema rokama.'),
      peci('pecica', 13, 'Speci štrudelj.'),
      t('narezi', 2, 'Štrudelj razreži na tri kose.', { orodje: 'noz', kosov: 3 }),
    ],
  },
  potica: {
    id: 'potica', donos: 4, velikost: 6,
    mesanica: { sestavine: { moka: 1, mleko: 1, kvas: 1, jajce: 1, sladkor: 1 }, sekund: 5, vrsta: 'testo', porcij: 4 },
    koraki: [
      t('razvaljaj', 3, 'Razvaljaj kvašeno testo.', { orodje: 'valjar' }),
      t('namazi', 3, 'Namaži orehov nadev.', { sestavina: 'orehi' }),
      t('zvij', 2, 'Zvij testo z nadevom.'),
      t('nalij', 1, 'Položi zvitek v model na pekaču.'),
      peci('pecica', 15, 'Speci potico.'),
      t('narezi', 3, 'Potico nareži na štiri rezine.', { orodje: 'noz', kosov: 4 }),
    ],
  },
  burek: {
    id: 'burek', donos: 2, velikost: 3,
    mesanica: { sestavine: { moka: 1, voda: 1, sol: 1, maslo: 1 }, sekund: 4, vrsta: 'testo', porcij: 2 },
    koraki: [
      t('razvaljaj', 3, 'Testo razvaljaj na tanko.', { orodje: 'valjar' }),
      t('razdeli', 1, 'Testo razpolovi.', { orodje: 'strgalo', kosov: 2 }),
      t('dodaj', 1, 'Dodaj sir.', { sestavina: 'sir' }),
      t('vrv', 1, 'Zvij testo v dolgo vrv.'),
      t('polz', 1, 'Vrv zavij v polža.'),
      peci('pecica', 13, 'Speci burek.'),
    ],
  },
  pica: {
    id: 'pica', donos: 2, velikost: 3,
    mesanica: { sestavine: { moka: 2, voda: 1, kvas: 1 }, sekund: 4, vrsta: 'testo', porcij: 2 },
    koraki: [
      t('razdeli', 1, 'Testo razpolovi.', { orodje: 'strgalo', kosov: 2 }),
      t('raztegni', 2, 'Testo raztegni z obema rokama.'),
      t('namazi', 2, 'Razmaži paradižnikovo omako.', { sestavina: 'omaka' }),
      t('dodaj', 1, 'Potresi sir po omaki.', { sestavina: 'sir' }),
      t('dodaj', 1, 'Dodaj paradižnik.', { sestavina: 'paradiznik' }),
      t('dodaj', 1, 'Dodaj baziliko.', { sestavina: 'bazilika' }),
      peci('pecica', 11, 'Speci pico.'),
    ],
  },
  pita: {
    id: 'pita', donos: 2, velikost: 3,
    mesanica: { sestavine: { moka: 1, maslo: 1, sladkor: 1, jajce: 1 }, sekund: 4, vrsta: 'testo', porcij: 2 },
    koraki: [
      t('razdeli', 1, 'Testo razpolovi.', { orodje: 'strgalo', kosov: 2 }),
      t('razvaljaj', 2, 'Razvaljaj podlago za pito.', { orodje: 'valjar' }),
      t('dodaj', 2, 'Podlago napolni s češnjami.', { sestavina: 'cesnje' }),
      t('prekrizaj', 2, 'Prekrižaj trakove testa.'),
      peci('pecica', 12, 'Speci pito.'),
    ],
  },
  palacinka: {
    id: 'palacinka', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, jajce: 1, mleko: 1 }, sekund: 3, vrsta: 'masa', porcij: 4 },
    koraki: [
      { op: 'nalij', enot: 1, opis: 'Vlij maso v ponev.', postaja: 'stedilnik' },
      peci('ponev', 5, 'Počakaj, da se spodnja stran zapeče.'),
      { op: 'obrni', orodje: 'lopatka', enot: 1, opis: 'Obrni palačinko z lopatko.', postaja: 'stedilnik' },
      peci('ponev', 4, 'Zapeci še drugo stran.'),
      { op: 'namazi', sestavina: 'marmelada', enot: 1, opis: 'Namaži marmelado.', postaja: 'stedilnik' },
      { op: 'prepogni', enot: 1, opis: 'Palačinko prepogni.', postaja: 'stedilnik' },
    ],
  },
  torta: {
    id: 'torta', donos: 1, velikost: 6,
    mesanica: { sestavine: { moka: 2, jajce: 2, sladkor: 1 }, sekund: 5, vrsta: 'masa', porcij: 1 },
    koraki: [
      t('nalij', 1, 'Maso vlij v tortni model na pekaču.'),
      peci('pecica', 13, 'Speci biskvit.'),
      { op: 'namazi', sestavina: 'krema', enot: 3, opis: 'Biskvit položi na stojalo. Sestavi plasti s kremo.', postaja: 'okras' },
      { op: 'okrasi', enot: 3, opis: 'Okrasi torto po svoje.', postaja: 'okras' },
    ],
  },
  vafelj: {
    id: 'vafelj', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 1, mleko: 1, maslo: 1, sladkor: 1 }, sekund: 3, vrsta: 'masa', porcij: 4 },
    koraki: [
      { op: 'nalij', enot: 1, opis: 'Odmeri maso v pekač za vaflje.', postaja: 'stedilnik' },
      peci('vafelj', 7, 'Zapri pekač in ga pravočasno odpri.'),
    ],
  },
  presta: {
    id: 'presta', donos: 4, velikost: 1,
    mesanica: { sestavine: { moka: 2, voda: 1, sol: 1 }, sekund: 4, vrsta: 'testo', porcij: 4 },
    koraki: [
      t('razdeli', 3, 'Testo razdeli na štiri kose.', { orodje: 'strgalo', kosov: 4 }),
      t('vrv', 1, 'Razvaljaj dolgo vrv z dlanmi.'),
      t('prekrizaj', 1, 'Prekrižaj konca vrvi.'),
      t('posuj', 1, 'Dodaj grobo sol.', { orodje: 'soljenka' }),
      peci('pecica', 10, 'Speci preste.'),
    ],
  },
  sendvic: {
    id: 'sendvic', donos: 1, velikost: 1, izIzdelka: 'zemlja',
    koraki: [
      t('zarezi', 1, 'Pečeno žemljo položi na desko in jo prereži.', { orodje: 'noz' }),
      t('dodaj', 1, 'Dodaj solato.', { sestavina: 'solata' }),
      t('dodaj', 1, 'Dodaj sir.', { sestavina: 'sir' }),
      t('dodaj', 1, 'Dodaj paradižnik.', { sestavina: 'paradiznik' }),
      t('pokrij', 1, 'Pokrij sendvič z zgornjo polovico.'),
      t('zavij', 1, 'Zavij sendvič v papir.'),
    ],
  },
  kakav: {
    id: 'kakav', donos: 1, velikost: 1, posoda: 'skodelica',
    koraki: [
      p('nalij', 1, 'Nalij toplo mleko.', { sestavina: 'toplomleko' }),
      p('dodaj', 1, 'Dodaj kakav.', { sestavina: 'kakavprah' }),
      p('mesaj', 2, 'Premešaj z žlico.', { orodje: 'zlica' }),
      p('dodaj', 1, 'Dodaj smetano.', { sestavina: 'smetana' }),
    ],
  },
  sok: {
    id: 'sok', donos: 1, velikost: 1, posoda: 'kozarec',
    koraki: [
      p('stisni', 2, 'Stisni dve polovici pomaranče na ožemalniku.', { sestavina: 'pomaranca' }),
      p('nalij', 1, 'Napolni kozarec do oznake.'),
    ],
  },
  caj: {
    id: 'caj', donos: 1, velikost: 1, posoda: 'salcka',
    koraki: [
      p('dodaj', 1, 'Dodaj čajno vrečko.', { sestavina: 'cajvrecka' }),
      p('nalij', 1, 'Nalij vročo vodo.', { sestavina: 'vrocavoda' }),
      peci('skodelica', 6, 'Počakaj, da se čaj namoči.'),
      p('odstrani', 1, 'Pravočasno odstrani vrečko.'),
    ],
  },
};

/** Sestavine, ki stojijo ob mešalniku. */
export const OSNOVNE: SestavinaId[] = ['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce'];

export function ima(r: Recept, s: SestavinaId): boolean {
  return !!r.mesanica?.sestavine[s] || r.koraki.some((k) => k.sestavina === s);
}
