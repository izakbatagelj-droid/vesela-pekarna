/** Skupni tipi pravil igre. Ta datoteka ne pozna prikaza, brskalnika ali naključja. */

export type IzdelekId =
  | 'kruh' | 'zemlja' | 'rogljicek' | 'krof' | 'piskot' | 'mafin' | 'strudelj' | 'potica'
  | 'burek' | 'pica' | 'pita' | 'palacinka' | 'torta' | 'vafelj' | 'presta' | 'sendvic'
  | 'kakav' | 'sok' | 'caj';

export type SestavinaId =
  // za mešalnik
  | 'moka' | 'voda' | 'mleko' | 'kvas' | 'sol' | 'sladkor' | 'maslo' | 'jajce'
  // nadevi in dodatki
  | 'marmelada' | 'cokolada' | 'borovnice' | 'jabolka' | 'orehi' | 'sir' | 'omaka' | 'paradiznik'
  | 'bazilika' | 'cesnje' | 'solata' | 'krema'
  // pijače
  | 'kakavprah' | 'smetana' | 'pomaranca' | 'cajvrecka' | 'limona' | 'vrocavoda' | 'toplomleko';

export type OrodjeId =
  | 'valjar' | 'noz' | 'strgalo' | 'modelcek' | 'brizga' | 'sito' | 'soljenka' | 'lopatka'
  | 'zlica' | 'kremavrecka' | 'posipalnik';

export type PostajaId =
  | 'prodaja' | 'vitrina' | 'mesanje' | 'testo' | 'pecica' | 'stedilnik' | 'okras' | 'pijace' | 'trgovina';

export type NapravaId = 'pecica' | 'cvrtnik' | 'ponev' | 'vafelj' | 'skodelica';

/** Kretnja, ki jo prikaz zazna z rokami; pravila štejejo le enote dela. */
export type Opravilo =
  | 'gneti' | 'oblikuj' | 'zarezi' | 'razvaljaj' | 'razdeli' | 'izrezi' | 'dodaj' | 'namazi'
  | 'zvij' | 'polz' | 'vrv' | 'prekrizaj' | 'raztegni' | 'napolni' | 'posuj' | 'peci' | 'obrni'
  | 'prepogni' | 'nalij' | 'mesaj' | 'odstrani' | 'stisni' | 'pokrij' | 'zavij' | 'okrasi' | 'narezi';

export interface Korak {
  op: Opravilo;
  /** S čim: orodje, sestavina ali gole roke. */
  orodje?: OrodjeId;
  sestavina?: SestavinaId;
  /** Koliko enot dela (potegov, zarez, kosov sestavine) dokonča korak. */
  enot: number;
  postaja: PostajaId;
  /** Kratek slovenski napotek (tikanje). */
  opis: string;
  /** Samo za op 'peci'. */
  naprava?: NapravaId;
  sekund?: number;
  /** Po koraku nastane toliko novih kosov (delitev, izrezovanje, rezanje). */
  kosov?: number;
}

export interface Recept {
  id: IzdelekId;
  /** Mešanica v skledi. Brez nje se recept začne s posodo ali z drugim izdelkom. */
  mesanica?: {
    sestavine: Partial<Record<SestavinaId, number>>;
    sekund: number;
    vrsta: 'testo' | 'masa';
    /** Masa se odmerja po porcijah (zajemalka); testo gre iz sklede v enem kosu. */
    porcij: number;
  };
  /** Pijače: igralec vzame posodo s police. */
  posoda?: 'skodelica' | 'kozarec' | 'salcka';
  /** Sendvič: nastane iz pečenega izdelka na deski. */
  izIzdelka?: IzdelekId;
  koraki: Korak[];
  /** Koliko izdelkov da ena serija. */
  donos: number;
  /** Koliko prostora (od 6) zasede kos na pekaču pred morebitnim rezanjem. */
  velikost: 1 | 3 | 6;
}

export type Spol = 'm' | 'ž';
/** [1, 2, 3–4, 5+] */
export type Oblike = readonly [string, string, string, string];

export interface Izdelek {
  id: IzdelekId;
  spol: Spol;
  /** Imenovalnik za sezname: 1 krof, 2 krofa, 3 krofi, 5 krofov. */
  imenovalnik: Oblike;
  /** Tožilnik za stavke: en krof, dva krofa, tri krofe, pet krofov. */
  tozilnik: Oblike;
  cena: number;
  dan: number;
  vrsta: 'jed' | 'pijaca';
  opis: string;
}

export type StanjePeke = 'surovo' | 'peceno' | 'zazgano';
export type Roka = 'leva' | 'desna';

export type BarvaKreme = 'vanilija' | 'roza' | 'cokolada';
export type VrstaOkrasa = 'krema' | 'posip' | 'jagoda' | 'borovnica' | 'svecka';

/** Okras na torti v lokalnih koordinatah: kot [rad] in polmer [0..1] na zgornji ploskvi. */
export interface Okras {
  v: VrstaOkrasa;
  kot: number;
  r: number;
  b?: BarvaKreme;
}

export interface ZeljaTorte {
  krema?: BarvaKreme;
  jagode?: number;
  borovnice?: number;
  svecke?: number;
  posip?: boolean;
}
