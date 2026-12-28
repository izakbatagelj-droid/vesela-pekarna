import type { DogodekId, Embalaza } from '../data/dnevi';
import type { NadgradnjaId, VidezId } from '../data/nadgradnje';
import type { StevecId } from '../data/dosezki';
import type { StrankaId } from '../data/stranke';
import type { BarvaKreme, IzdelekId, Okras, OrodjeId, SestavinaId, StanjePeke, ZeljaTorte } from './tipi';

export type Tezavnost = 'lahka' | 'srednja' | 'tezka';
export type Nacin = 'zgodba' | 'neskoncni' | 'brezCasa' | 'prosto';
export const RAZLICICA = 2;

export type VrstaPredmeta = 'sestavina' | 'kos' | 'orodje' | 'skleda' | 'pekac' | 'paket' | 'okras' | 'porcija' | 'dostava';

/**
 * Predmet ima stabilen id in natanko eno mesto (niz):
 *   roka.leva | roka.desna | roka2.leva | roka2.desna | tla | robot | <mesto iz postavitve> | pekac:<id>/<i> | paket:<id>/<i>
 */
export interface Predmet {
  id: number;
  v: VrstaPredmeta;
  /** sestavina / orodje / izdelek / vrsta embalaže / vrsta okrasa */
  ref: string;
  mesto: string;
  /** Zadnje varno mesto, kamor se vrne s tal. 'vir' pomeni, da se vrne v posodo. */
  varno: string;
  /** Čas sveta (ne ure dneva), ko je padel na tla. */
  naTleh?: number;
  tla?: [number, number, number];
  // kos hrane
  korak?: number;
  napredek?: number;
  /** Sekunde toplote v trenutnem koraku peke. */
  toplota?: number;
  /** Sekunde čez pečeno. */
  prepeka?: number;
  stanje?: StanjePeke;
  kakovost?: number;
  limona?: boolean;
  okrasi?: Okras[];
  /** Kos je že štet med izdelane. */
  stet?: boolean;
  /** Čas, ko je bil topel napitek pripravljen. */
  gotovOb?: number;
  // orodje
  barva?: BarvaKreme;
  // paket
  odprt?: boolean;
  // skleda
  vsebina?: SestavinaId[];
  zmes?: { izdelek: IzdelekId; porcij: number } | null;
  /** dostavljena škatla: po en zavoj vsake sestavine */
  zavoji?: SestavinaId[];
}

export interface Vrstica { izdelek: IzdelekId; n: number }
export interface Narocilo {
  id: number;
  vrstice: Vrstica[];
  embalaza: Embalaza;
  paketov: number;
  limona?: boolean;
  torta?: ZeljaTorte;
  placano: boolean;
  /** Koliko napačnih poskusov je bilo. */
  napak: number;
}

export type StanjeGosta = 'prihaja' | 'caka' | 'poskusa' | 'odhaja';
export interface Gost {
  id: number;
  kdo: StrankaId;
  stanje: StanjeGosta;
  /** Čas do konca trenutne faze (hoja, poskušanje, odhod). */
  faza: number;
  /** Mesto v vrsti, 0 = pri pultu. */
  mesto: number;
  potrpljenje: number;
  najvec: number;
  narocilo: Narocilo | null;
  dogodek?: DogodekId;
  krog: number;
  krogov: number;
  spremstvoOd?: number;
  zadovoljen?: boolean;
  /** Povprečna kakovost, ki jo kritik po pokušini oceni. */
  ocena?: number;
  /** Sekunde od zadnjega stavka pri pultu in število povedanih zgodbic. */
  tisina?: number; zgodbic?: number;
  /** Prejeti izdelki, da jih gost odnese v roki. */
  nosi?: { izdelek: IzdelekId; embalaza: Embalaza };
}

export interface Prihod { ob: number; indeks: number; val?: number }

export interface StatistikaDneva {
  postrezenih: number; odslo: number; zasluzek: number; napitnine: number; prodano: Partial<Record<IzdelekId, number>>;
  speceno: Partial<Record<IzdelekId, number>>; zazganih: number; odlicnih: number; paketov: number; mesanih: number[];
  parov: number; zapored: number; najZapored: number; dogodki: DogodekId[]; gostje: { kdo: StrankaId; izdelki: IzdelekId[] }[]; vitrinaNajvec: Partial<Record<IzdelekId, number>>; napak: number; /** dejansko izplačana nagrada ob koncu dneva */ nagrada?: number;
}

export interface Robot { stanje: 'miruje' | 'pobira' | 'vozi' | 'caka' | 'vraca'; cas: number; pekac: number | null; izvor: string; sporocilo: string }

export interface Tek {
  nacin: Nacin; dan: number; seme: number; rng: number; tezavnost: Tezavnost;
  /** Ura dneva v sekundah; teče samo med igro. */
  cas: number;
  trajanje: number;
  predmeti: Predmet[]; naslednjiId: number;
  gostje: Gost[]; prihodi: Prihod[]; placana: number[]; naslednjeNarocilo: number;
  /** Specifikacije gostov (za neskončni dan nastajajo sproti). */
  seznam: import('../data/dnevi').GostSpec[];
  mesalnik: { deluje: boolean; preostalo: number; skupaj: number };
  pecice: { odprta: boolean }[]; cvrtnikZaprt: boolean; vafeljZaprt: boolean;
  robot: Robot; stat: StatistikaDneva; dobroIme: number;
  /** Jutro pred odprtjem: ura in gostje čakajo, da igralec naroči in odpakira sestavine. */
  jutro?: 'naroci' | 'dostava';
  /** Kombi na poti: sekunde do prihoda in škatle. */
  kombi?: { cez: number; skatle: SestavinaId[][] } | null;
  val: number; koncan: boolean; pripet: IzdelekId | null;
  /** Glavni in dodatna cilja; doseženo se ne izgubi (razen »nihče ne odide«). */
  cilji: [boolean, boolean, boolean];
}

export interface Nastavitve {
  glasba: number; ucinki: number; tiho: boolean; sede: boolean; visinaPulta: number; vibracije: boolean;
  /** Prosta hoja z levo palico; false = teleport na označena mesta. */ hoja: boolean;
  /** Puščica nad stvarjo za naslednji korak. */ puscica: boolean;
  /** Sestavine se v zgodbi porabljajo; pripelje jih kombi. */ dobava: boolean;
}

export interface Profil {
  kovanci: number;
  /** Porcije sestavin v posodah. */
  zaloga: Partial<Record<SestavinaId, number>>;
  /** Najvišji odklenjeni dan 1..30. */
  dan: number;
  /** Najboljši rezultat po dnevih 0..3. */
  zvezdice: number[];
  koncano: boolean;
  tezavnost: Tezavnost;
  nadgradnje: Record<NadgradnjaId, number>;
  videz: Record<VidezId, number>;
  kupljeno: string[];
  dosezki: string[];
  stevci: Partial<Record<StevecId, number>>;
  videno: { recepti: IzdelekId[]; gostje: StrankaId[]; mini: string[] };
  spomin: Partial<Record<StrankaId, { obiskov: number; zadnji: IzdelekId; zadovoljen: boolean }>>;
  nastavitve: Nastavitve;
  vadnica: { koncana: boolean; korak: number };
  namigi: string[];
  rekordi: { neskoncni: { val: number; postrezenih: number; zasluzek: number } | null; mini: Record<string, number> };
}

export interface Shranjeno { razlicica: number; profil: Profil; tek: Tek | null; /** Zgodbeni dan, ki čaka med drugim načinom. */ odlozen?: Tek }

export type Dogodek =
  | { t: 'premik'; id: number; iz: string; v: string }
  | { t: 'nov'; id: number } | { t: 'odstranjen'; id: number; razlog: 'prodano' | 'kos' | 'porabljeno' | 'vir' | 'pretvorjeno' }
  | { t: 'delo'; id: number; op: import('./tipi').Opravilo; koncan: boolean }
  | { t: 'razdeljeno'; iz: number; novi: number[] }
  | { t: 'sestavina'; s: SestavinaId } | { t: 'mesanje'; start: boolean; izdelek?: IzdelekId }
  | { t: 'naprava'; naprava: string; odprta: boolean }
  | { t: 'peceno'; id: number; naprava: string } | { t: 'opozorilo'; id: number; naprava: string } | { t: 'zazgano'; id: number; naprava: string }
  | { t: 'izdelano'; id: number; izdelek: IzdelekId }
  | { t: 'prihod'; gost: number } | { t: 'priPultu'; gost: number; besedilo: string } | { t: 'odhod'; gost: number; zadovoljen: boolean }
  | { t: 'govor'; gost: number; besedilo: string; razpolozenje: 'vesel' | 'zaskrbljen'; napaka?: true }
  | { t: 'prodano'; gost: number; narocilo: number; zasluzek: number; napitnina: number }
  | { t: 'zavrnjeno'; gost: number; besedilo: string } | { t: 'paket'; id: number; odprt: boolean }
  | { t: 'cilj'; i: 0 | 1 | 2 } | { t: 'dosezek'; id: string } | { t: 'posebno'; id: DogodekId; uspeh: boolean; besedilo: string }
  | { t: 'robot'; stanje: Robot['stanje']; besedilo: string } | { t: 'namig'; besedilo: string } | { t: 'val'; n: number } | { t: 'konecDneva' }
  | { t: 'kombi'; faza: 'naroceno' | 'prisel' } | { t: 'odpakirano'; id: number; s: SestavinaId | null; prazna: boolean } | { t: 'odprto' }
  | { t: 'nakup'; id: string } | { t: 'shrani'; razlog: string } | { t: 'padec'; id: number } | { t: 'vrnitev'; id: number };

export interface Izid { ok: boolean; razlog?: string }
export const DA: Izid = { ok: true };
export const NE = (razlog: string): Izid => ({ ok: false, razlog });
export type { OrodjeId };
