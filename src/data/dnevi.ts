import type { IzdelekId, ZeljaTorte } from '../core/tipi';
import { IZDELKI } from './izdelki';
import type { StrankaId } from './stranke';

export type Embalaza = 'brez' | 'vrecka' | 'skatla';
export type DogodekId = 'spomin' | 'kritik' | 'rojstniDan' | 'sola' | 'brin' | 'slovesnost';

export interface GostSpec {
  kdo: StrankaId;
  kaj: { izdelek: IzdelekId; n: number }[];
  embalaza: Embalaza;
  paketov?: number;
  /** true = z limono, false = izrecno brez */
  limona?: boolean;
  torta?: ZeljaTorte;
  dogodek?: DogodekId;
  /** Brin: naročilo se ponovi v več krogih. */
  krogov?: number;
  /** Učenci ob Maji; stojijo v vrsti, naroča pa samo ona. */
  spremstvo?: StrankaId[];
}

export type Cilj =
  | { t: 'prodaj'; izdelek: IzdelekId; n: number }
  | { t: 'speci'; izdelek: IzdelekId; n: number }
  | { t: 'postrezi'; n: number }
  | { t: 'gost'; kdo: StrankaId; izdelek?: IzdelekId }
  | { t: 'dogodek'; id: DogodekId }
  | { t: 'vitrina'; izdelek: IzdelekId; n: number }
  | { t: 'zasluzi'; n: number }
  | { t: 'kakovost'; n: number }
  | { t: 'paketi'; n: number }
  | { t: 'mesano'; vrst: number; n: number }
  | { t: 'par'; n: number }
  | { t: 'zapored'; n: number }
  | { t: 'nihceOdide' }
  | { t: 'brezZazganih' };
export interface CiljDneva { cilj: Cilj; besedilo: string }

export interface Dan {
  n: number; naslov: string; zgodba: string; nov?: IzdelekId;
  glavni: CiljDneva; izziva: [CiljDneva, CiljDneva];
  gostje: GostSpec[]; nagrada: number; izdelekDneva?: IzdelekId;
}

/** Kratek zapis: g('marica', 'krof2 caj1', 'v', {...}). */
function g(kdo: StrankaId, kaj: string, e: 'b' | 'v' | 's' = 'b', x: Partial<GostSpec> = {}): GostSpec {
  return {
    kdo, embalaza: e === 'b' ? 'brez' : e === 'v' ? 'vrecka' : 'skatla',
    kaj: kaj.split(' ').map((s) => {
      const m = /^([a-z]+)(\d)$/.exec(s);
      if (!m || !(m[1]! in IZDELKI)) throw new Error(`Neveljavno naročilo: ${s}`);
      return { izdelek: m[1] as IzdelekId, n: Number(m[2]) };
    }), ...x,
  };
}
const c = (cilj: Cilj, besedilo: string): CiljDneva => ({ cilj, besedilo });
const nihce = c({ t: 'nihceOdide' }, 'Nihče naj ne odide lačen.');
const cista = c({ t: 'brezZazganih' }, 'Ničesar ne zažgi.');

export const DNEVI: Dan[] = [
  { n: 1, naslov: 'Prva žemlja', zgodba: 'Marica ti je pomagala prebarvati izvesek. Danes se vrata prvič odprejo.', nov: 'zemlja', nagrada: 10,
    glavni: c({ t: 'prodaj', izdelek: 'zemlja', n: 1 }, 'Prodaj prvo žemljo.'),
    izziva: [c({ t: 'postrezi', n: 4 }, 'Postrezi štiri goste.'), nihce],
    gostje: [g('marica', 'zemlja1'), g('vid', 'zemlja2', 'v'), g('ana', 'zemlja1'), g('nika', 'zemlja2')] },
  { n: 2, naslov: 'Vonj po kruhu', zgodba: 'Po vasi se je razneslo, da spet diši. Zdaj vsi sprašujejo po kruhu.', nov: 'kruh', nagrada: 12,
    glavni: c({ t: 'speci', izdelek: 'kruh', n: 2 }, 'Speci dva kruha.'),
    izziva: [c({ t: 'postrezi', n: 5 }, 'Postrezi pet gostov.'), cista],
    gostje: [g('ana', 'kruh1', 'v'), g('brin', 'zemlja3'), g('zala', 'kruh1 zemlja1', 'v'), g('tim', 'zemlja1'), g('jaka', 'kruh1')] },
  { n: 3, naslov: 'Polna vitrina', zgodba: 'Otroci tiščijo noske ob steklo. Vitrina naj se napolni s piškoti.', nov: 'piskot', nagrada: 14,
    glavni: c({ t: 'vitrina', izdelek: 'piskot', n: 6 }, 'V vitrino postavi šest piškotov.'),
    izziva: [c({ t: 'prodaj', izdelek: 'piskot', n: 6 }, 'Prodaj šest piškotov.'), c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.')],
    gostje: [g('nika', 'piskot2'), g('ela', 'piskot1 zemlja1'), g('tim', 'piskot2', 'v'), g('vid', 'piskot2 kruh1', 'v'), g('neza', 'zemlja2'), g('pika', 'piskot2')] },
  { n: 4, naslov: 'Dva krofa za Marico', zgodba: 'Marica danes praznuje sto dni nove strehe. Želi si dva krofa.', nov: 'krof', nagrada: 16,
    glavni: c({ t: 'gost', kdo: 'marica', izdelek: 'krof' }, 'Marici postrezi dva krofa.'),
    izziva: [c({ t: 'kakovost', n: 4 }, 'Prodaj štiri odlične izdelke.'), c({ t: 'zapored', n: 3 }, 'Zapored brez napake postrezi tri goste.')],
    gostje: [g('marica', 'krof2', 'v', { dogodek: 'spomin' }), g('vid', 'krof1 zemlja1'), g('sara', 'krof1', 'v'), g('vinko', 'piskot2 krof1'), g('ana', 'kruh1', 'v'), g('ela', 'krof2')] },
  { n: 5, naslov: 'Čaj ob oknu', zgodba: 'Na polici je zasijal nov čajnik. Ana je že našla svoj stol ob oknu.', nov: 'caj', nagrada: 18,
    glavni: c({ t: 'prodaj', izdelek: 'caj', n: 3 }, 'Prodaj tri čaje.'),
    izziva: [c({ t: 'paketi', n: 2 }, 'Predaj dva paketa.'), nihce],
    gostje: [g('ana', 'caj1', 'b', { limona: false }), g('zala', 'caj1 krof1', 'b', { limona: true }), g('brin', 'zemlja3', 'v'), g('neza', 'caj2', 'b', { limona: true }), g('oskar', 'krof2', 'v'), g('jaka', 'kruh1 piskot2')] },
  { n: 6, naslov: 'Vsega po malem', zgodba: 'Jutri se začne tržnica. Vsa vas nakupuje za goste, sezname pa imajo dolge.', nagrada: 20,
    glavni: c({ t: 'mesano', vrst: 3, n: 1 }, 'Brez napake pripravi mešano naročilo treh izdelkov.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), c({ t: 'zasluzi', n: 60 }, 'Zasluži 60 kovancev.')],
    gostje: [g('maja', 'zemlja2 piskot2 krof1', 'v'), g('vid', 'krof1 caj1', 'b', { limona: true }), g('tim', 'zemlja1', 'v'), g('ela', 'piskot2 kruh1 zemlja1', 'v'), g('vinko', 'krof2'), g('zala', 'kruh1 caj1', 'b', { limona: false })] },

  { n: 7, naslov: 'Rogljički na trgu', zgodba: 'Na trgu stojijo stojnice in ti si med njimi. Danes dišijo rogljički.', nov: 'rogljicek', nagrada: 22, izdelekDneva: 'rogljicek',
    glavni: c({ t: 'prodaj', izdelek: 'rogljicek', n: 5 }, 'Prodaj pet rogljičkov.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), cista],
    gostje: [g('ana', 'rogljicek1 caj1', 'b', { limona: true }), g('oskar', 'rogljicek2', 'v'), g('sara', 'rogljicek1', 'v'), g('brin', 'zemlja3 rogljicek1'), g('nika', 'piskot2'), g('marica', 'rogljicek2', 'v')] },
  { n: 8, naslov: 'Borovnice z gozda', zgodba: 'Zala je prinesla košaro borovnic. Iz njih bodo nastali mafini.', nov: 'mafin', nagrada: 24, izdelekDneva: 'mafin',
    glavni: c({ t: 'prodaj', izdelek: 'mafin', n: 5 }, 'Prodaj pet mafinov.'),
    izziva: [c({ t: 'kakovost', n: 8 }, 'Prodaj osem odličnih izdelkov.'), nihce],
    gostje: [g('nika', 'mafin2'), g('zala', 'mafin1 caj1', 'b', { limona: false }), g('vid', 'mafin1 krof1', 'v'), g('tim', 'rogljicek1', 'v'), g('ela', 'mafin1 rogljicek1'), g('jaka', 'kruh1 mafin2', 'v')] },
  { n: 9, naslov: 'Jabolka za Zalo', zgodba: 'Sadovnjak je poln. Zala sanja o toplem štrudlju, kot ga je pekla babica.', nov: 'strudelj', nagrada: 26, izdelekDneva: 'strudelj',
    glavni: c({ t: 'prodaj', izdelek: 'strudelj', n: 3 }, 'Prodaj tri štrudlje.'),
    izziva: [c({ t: 'paketi', n: 3 }, 'Predaj tri pakete.'), c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.')],
    gostje: [g('zala', 'strudelj1', 'v'), g('vinko', 'strudelj2'), g('ana', 'strudelj1 caj1', 'b', { limona: true }), g('neza', 'mafin2', 'v'), g('brin', 'strudelj2 zemlja2', 'v'), g('maja', 'rogljicek2 mafin1')] },
  { n: 10, naslov: 'Pita s češnjami', zgodba: 'Na stojnici čez cesto prodajajo češnje. Maja ima že recept za pito.', nov: 'pita', nagrada: 28, izdelekDneva: 'pita',
    glavni: c({ t: 'prodaj', izdelek: 'pita', n: 3 }, 'Prodaj tri sadne pite.'),
    izziva: [c({ t: 'zasluzi', n: 90 }, 'Zasluži 90 kovancev.'), nihce],
    gostje: [g('maja', 'pita1', 's'), g('ela', 'pita1 caj1', 'b', { limona: false }), g('sara', 'zemlja1 mafin1', 'v'), g('marica', 'pita1 krof2', 'v'), g('vid', 'pita1 rogljicek1', 'v'), g('pika', 'mafin2')] },
  { n: 11, naslov: 'Šolski izlet', zgodba: 'Maja pelje učence na izlet. Malico želi v treh paketih, da ne bo prepira.', nagrada: 32, izdelekDneva: 'zemlja',
    glavni: c({ t: 'dogodek', id: 'sola' }, 'Postrezi šolski skupini.'),
    izziva: [c({ t: 'postrezi', n: 5 }, 'Postrezi pet naročil.'), c({ t: 'zapored', n: 4 }, 'Zapored brez napake postrezi štiri goste.')],
    gostje: [g('ana', 'caj1', 'b', { limona: true }), g('maja', 'zemlja4 piskot3 mafin2', 'v', { dogodek: 'sola', paketov: 3, spremstvo: ['nika', 'tim', 'ela'] }), g('brin', 'zemlja3 strudelj1'), g('jaka', 'rogljicek2', 'v'), g('neza', 'caj1 krof1', 'b', { limona: true })] },
  { n: 12, naslov: 'Oskar piše', zgodba: 'Oskar je odprl beležko. O tvojih rogljičkih bo pisal v časopisu.', nagrada: 34, izdelekDneva: 'rogljicek',
    glavni: c({ t: 'dogodek', id: 'kritik' }, 'Oskar naj te oceni vsaj s štirico.'),
    izziva: [c({ t: 'kakovost', n: 10 }, 'Prodaj deset odličnih izdelkov.'), cista],
    gostje: [g('vid', 'rogljicek2', 'v'), g('oskar', 'rogljicek1 caj1', 'b', { dogodek: 'kritik', limona: false }), g('zala', 'strudelj1 caj1', 'b', { limona: true }), g('marica', 'krof2', 'v'), g('nika', 'mafin2 piskot2'), g('sara', 'rogljicek1', 'v')] },

  { n: 13, naslov: 'Prvi sneg', zgodba: 'Čez noč je zapadel sneg. Neža drgne dlani in vpraša po kakavu.', nov: 'kakav', nagrada: 34,
    glavni: c({ t: 'prodaj', izdelek: 'kakav', n: 4 }, 'Prodaj štiri kakave.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), nihce],
    gostje: [g('neza', 'kakav1'), g('nika', 'kakav1 piskot2'), g('ana', 'caj1 mafin1', 'b', { limona: true }), g('vinko', 'kakav2'), g('tim', 'krof2', 'v'), g('ela', 'kakav1 rogljicek1')] },
  { n: 14, naslov: 'Prekrižane preste', zgodba: 'Jaka trdi, da zna presto zvezati kot mornarski vozel. Pokaži mu, kako se to dela.', nov: 'presta', nagrada: 36,
    glavni: c({ t: 'prodaj', izdelek: 'presta', n: 6 }, 'Prodaj šest prest.'),
    izziva: [c({ t: 'paketi', n: 3 }, 'Predaj tri pakete.'), cista],
    gostje: [g('jaka', 'presta3', 'v'), g('sara', 'presta1', 'v'), g('neza', 'kakav1 presta1'), g('brin', 'presta2 kruh1', 'v'), g('marica', 'caj1 krof1', 'b', { limona: false }), g('pika', 'presta1 kakav1')] },
  { n: 15, naslov: 'Orehova spirala', zgodba: 'Pred praznikom vsaka hiša diši po potici. Tvoja mora imeti najlepšo spiralo.', nov: 'potica', nagrada: 38,
    glavni: c({ t: 'prodaj', izdelek: 'potica', n: 5 }, 'Prodaj pet rezin potice.'),
    izziva: [c({ t: 'zasluzi', n: 90 }, 'Zasluži 90 kovancev.'), nihce],
    gostje: [g('vinko', 'potica2'), g('marica', 'potica1 kakav1'), g('zala', 'potica1 caj1', 'b', { limona: true }), g('maja', 'potica2 presta1', 's'), g('oskar', 'potica1 rogljicek1', 'v'), g('neza', 'kakav2')] },
  { n: 16, naslov: 'Palačinke v zraku', zgodba: 'Zunaj sneži, na štedilniku pa cvrči. Vsi čakajo na trenutek, ko se palačinka obrne.', nov: 'palacinka', nagrada: 40,
    glavni: c({ t: 'prodaj', izdelek: 'palacinka', n: 5 }, 'Prodaj pet palačink.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), c({ t: 'zapored', n: 5 }, 'Zapored brez napake postrezi pet gostov.')],
    gostje: [g('nika', 'palacinka2'), g('neza', 'kakav1 palacinka1'), g('ela', 'palacinka1 caj1', 'b', { limona: false }), g('tim', 'presta1', 'v'), g('pika', 'palacinka2 kakav1'), g('vid', 'potica1 krof1', 'v')] },
  { n: 17, naslov: 'Praznični paketi', zgodba: 'Pod smreko na trgu je prostor za darila. Zavij jih v pisane škatle.', nagrada: 42,
    glavni: c({ t: 'paketi', n: 5 }, 'Predaj pet prazničnih paketov.'),
    izziva: [c({ t: 'kakovost', n: 12 }, 'Prodaj dvanajst odličnih izdelkov.'), nihce],
    gostje: [g('marica', 'potica2 piskot2', 's'), g('ana', 'piskot3', 's'), g('jaka', 'presta3', 's'), g('vinko', 'potica1 krof2', 's'), g('neza', 'kakav1 piskot1'), g('maja', 'mafin2 presta1', 's'), g('zala', 'potica1', 's')] },
  { n: 18, naslov: 'Praznični večer', zgodba: 'Lučke gorijo, pevci pojejo in vrsta sega do vrat. Vsak si želi nekaj toplega.', nagrada: 46,
    glavni: c({ t: 'par', n: 5 }, 'Petim gostom postrezi topel napitek in pecivo.'),
    izziva: [c({ t: 'postrezi', n: 8 }, 'Postrezi osem gostov.'), c({ t: 'zasluzi', n: 80 }, 'Zasluži 80 kovancev.')],
    gostje: [g('neza', 'kakav1 presta1'), g('ana', 'caj1 potica1', 'b', { limona: true }), g('nika', 'kakav1 palacinka1'), g('vinko', 'caj1 potica1', 'b', { limona: false }), g('ela', 'kakav1 piskot2'), g('zala', 'caj1 krof1', 'b', { limona: true }), g('brin', 'presta3'), g('marica', 'kakav1 krof1')] },

  { n: 19, naslov: 'Pomaranče na soncu', zgodba: 'Nova poslovalnica gleda na morje. Sara je prikolesarila in išče nekaj svežega.', nov: 'sok', nagrada: 46,
    glavni: c({ t: 'prodaj', izdelek: 'sok', n: 5 }, 'Prodaj pet sokov.'),
    izziva: [c({ t: 'postrezi', n: 7 }, 'Postrezi sedem gostov.'), nihce],
    gostje: [g('sara', 'sok1'), g('jaka', 'sok1 presta1'), g('tim', 'sok1 krof1'), g('ana', 'rogljicek1 caj1', 'b', { limona: true }), g('nika', 'sok2 mafin1'), g('pika', 'sok1 piskot2'), g('marica', 'krof2', 'v')] },
  { n: 20, naslov: 'Malica za na plažo', zgodba: 'Na plaži ni kuhinje, je pa lakota. Sendviči gredo v papir in na brisačo.', nov: 'sendvic', nagrada: 48,
    glavni: c({ t: 'prodaj', izdelek: 'sendvic', n: 4 }, 'Prodaj štiri sendviče.'),
    izziva: [c({ t: 'paketi', n: 4 }, 'Predaj štiri pakete.'), cista],
    gostje: [g('vid', 'sendvic1 sok1', 'v'), g('sara', 'sendvic1', 'v'), g('brin', 'sendvic2 kruh1', 'v'), g('tim', 'sok1'), g('maja', 'sendvic1 piskot2', 'v'), g('ela', 'presta1 sok1'), g('jaka', 'zemlja3', 'v')] },
  { n: 21, naslov: 'Pica z razgledom', zgodba: 'Tim je zavohal baziliko že na avtobusu. Prvič je prišel prezgodaj.', nov: 'pica', nagrada: 52,
    glavni: c({ t: 'prodaj', izdelek: 'pica', n: 4 }, 'Prodaj štiri pice.'),
    izziva: [c({ t: 'zasluzi', n: 95 }, 'Zasluži 95 kovancev.'), c({ t: 'postrezi', n: 7 }, 'Postrezi sedem gostov.')],
    gostje: [g('tim', 'pica1'), g('nika', 'pica1 sok1'), g('vinko', 'pica1 caj1', 'b', { limona: true }), g('zala', 'strudelj1', 'v'), g('ela', 'pica1 sok1'), g('sara', 'sendvic1', 'v'), g('ana', 'pica1', 's')] },
  { n: 22, naslov: 'Vroči vaflji', zgodba: 'Ela zbira okuse z vseh obal. Vaflja z morskim zrakom še nima na seznamu.', nov: 'vafelj', nagrada: 54,
    glavni: c({ t: 'prodaj', izdelek: 'vafelj', n: 6 }, 'Prodaj šest vafljev.'),
    izziva: [c({ t: 'kakovost', n: 12 }, 'Prodaj dvanajst odličnih izdelkov.'), nihce],
    gostje: [g('ela', 'vafelj2'), g('pika', 'vafelj1 sok1'), g('nika', 'vafelj2 sok1'), g('oskar', 'caj1 rogljicek1', 'b', { limona: false }), g('neza', 'kakav1 vafelj1'), g('tim', 'pica1', 's'), g('jaka', 'vafelj1 presta1', 'v')] },
  { n: 23, naslov: 'Dva vala izletnikov', zgodba: 'Pripluli bosta dve ladji. Med njima bo le kratek predah.', nagrada: 58,
    glavni: c({ t: 'postrezi', n: 7 }, 'Postrezi sedem izletnikov v dveh valovih.'),
    izziva: [c({ t: 'zapored', n: 6 }, 'Zapored brez napake postrezi šest gostov.'), c({ t: 'zasluzi', n: 95 }, 'Zasluži 95 kovancev.')],
    gostje: [g('vid', 'sendvic1 sok1'), g('sara', 'sok1 krof1'), g('jaka', 'presta2', 'v'), g('ana', 'caj1 pita1', 'b', { limona: true }), g('brin', 'pica1 zemlja2'), g('nika', 'vafelj1 sok1'), g('zala', 'strudelj2', 'v'), g('marica', 'krof2 caj1', 'b', { limona: false })] },
  { n: 24, naslov: 'Malica za posadko', zgodba: 'Jakova barka odpluje ob mraku. Posadka potrebuje dva poštena paketa.', nagrada: 62,
    glavni: c({ t: 'gost', kdo: 'jaka', izdelek: 'sendvic' }, 'Jaki pripravi malico za posadko.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), c({ t: 'paketi', n: 3 }, 'Predaj tri pakete.')],
    gostje: [g('ela', 'vafelj1 caj1', 'b', { limona: true }), g('tim', 'pica1', 's'), g('jaka', 'sendvic3 presta3 krof2', 'v', { paketov: 2 }), g('sara', 'sok1 mafin1'), g('neza', 'kakav1 rogljicek1'), g('vinko', 'potica2', 'v')] },

  { n: 25, naslov: 'Burek ob mostu', zgodba: 'Mestna pekarna se blešči od medenine. Prvi kupec je Brin in pravi, da je majhen zajtrk premajhen.', nov: 'burek', nagrada: 62,
    glavni: c({ t: 'prodaj', izdelek: 'burek', n: 4 }, 'Prodaj štiri bureke.'),
    izziva: [c({ t: 'postrezi', n: 7 }, 'Postrezi sedem gostov.'), cista],
    gostje: [g('brin', 'burek2'), g('vid', 'burek1 sok1'), g('ana', 'caj1 strudelj1', 'b', { limona: false }), g('sara', 'burek1', 'v'), g('maja', 'pita1 rogljicek2', 's'), g('jaka', 'burek1 presta1', 'v'), g('nika', 'mafin2')] },
  { n: 26, naslov: 'Prva torta', zgodba: 'Na sredi nove kuhinje stoji vrtljivo stojalo. Čaka na tvojo prvo torto.', nov: 'torta', nagrada: 66,
    glavni: c({ t: 'prodaj', izdelek: 'torta', n: 1 }, 'Okrasi in prodaj torto.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.'), c({ t: 'zasluzi', n: 95 }, 'Zasluži 95 kovancev.')],
    gostje: [g('ela', 'caj1 rogljicek1', 'b', { limona: true }), g('vinko', 'torta1', 's', { torta: { krema: 'vanilija', jagode: 3 } }), g('tim', 'burek1', 'v'), g('marica', 'potica1 kakav1'), g('zala', 'vafelj1 sok1'), g('oskar', 'krof2', 'v')] },
  { n: 27, naslov: 'Brin je zares lačen', zgodba: 'Brin je podrl drevo, ga razžagal in zložil. Zdaj bi jedel. In še malo. In še malo.', nagrada: 68,
    glavni: c({ t: 'dogodek', id: 'brin' }, 'Nasiti Brina s tremi porcijami.'),
    izziva: [c({ t: 'postrezi', n: 6 }, 'Izpolni šest naročil.'), nihce],
    gostje: [g('sara', 'sok1 krof1'), g('brin', 'burek1 kruh1', 'b', { dogodek: 'brin', krogov: 3 }), g('ana', 'caj1', 'b', { limona: true }), g('nika', 'palacinka2'), g('neza', 'kakav1 potica1'), g('vid', 'sendvic1', 'v')] },
  { n: 28, naslov: 'Pikin rojstni dan', zgodba: 'Pika je na kapico prilepila še eno piko. Torta mora imeti rožnato kremo, jagode in štiri svečke.', nagrada: 72,
    glavni: c({ t: 'dogodek', id: 'rojstniDan' }, 'Izpolni Pikine želje za torto.'),
    izziva: [c({ t: 'paketi', n: 4 }, 'Predaj štiri pakete.'), c({ t: 'postrezi', n: 6 }, 'Postrezi šest gostov.')],
    gostje: [g('nika', 'mafin2', 'v'), g('ela', 'vafelj1 sok1'), g('pika', 'torta1', 's', { dogodek: 'rojstniDan', torta: { krema: 'roza', jagode: 3, svecke: 4 } }), g('tim', 'pica1', 's'), g('maja', 'piskot4', 'v'), g('vinko', 'potica1 caj1', 'b', { limona: true })] },
  { n: 29, naslov: 'Oskarjeva zadnja stran', zgodba: 'Jutri izide članek o najboljši pekarni. Oskar mora danes še enkrat pokusiti.', nagrada: 76,
    glavni: c({ t: 'dogodek', id: 'kritik' }, 'Navduši Oskarja z oceno vsaj štiri.'),
    izziva: [c({ t: 'kakovost', n: 12 }, 'Prodaj dvanajst odličnih izdelkov.'), c({ t: 'zapored', n: 6 }, 'Zapored brez napake postrezi šest gostov.')],
    gostje: [g('sara', 'sok1 sendvic1'), g('zala', 'strudelj1 caj1', 'b', { limona: true }), g('oskar', 'rogljicek2 potica1 caj1', 'b', { dogodek: 'kritik', limona: false }), g('jaka', 'presta2 krof1', 'v'), g('ela', 'pita1', 's'), g('brin', 'burek2 zemlja2'), g('neza', 'kakav1 vafelj1')] },
  { n: 30, naslov: 'Slovesno odprtje', zgodba: 'Nad vrati visi trak, na mostu igra godba. Vsi so prišli. Zadnja v vrsti je Marica.', nagrada: 100,
    glavni: c({ t: 'gost', kdo: 'marica', izdelek: 'krof' }, 'Postrezi znanim gostom in na koncu Marici izroči dva krofa.'),
    izziva: [c({ t: 'postrezi', n: 9 }, 'Postrezi devet gostov.'), nihce],
    gostje: [g('vid', 'sendvic1 sok1'), g('ana', 'caj1 rogljicek1', 'b', { limona: false }), g('nika', 'mafin2'), g('brin', 'burek2'), g('ela', 'vafelj1 sok1'), g('neza', 'kakav1 potica1'), g('jaka', 'presta2', 'v'), g('zala', 'strudelj1', 'v'), g('vinko', 'potica1 caj1', 'b', { limona: true }), g('marica', 'krof2', 'v', { dogodek: 'slovesnost' })] },
];

/** Recepti, ki jih odklene napredovanje do danega dne. */
export const odklenjeniDo = (dan: number): IzdelekId[] => (Object.keys(IZDELKI) as IzdelekId[]).filter((i) => IZDELKI[i].dan <= dan).sort((a, b) => IZDELKI[a].dan - IZDELKI[b].dan);
