import type { IzdelekId, Spol } from '../core/tipi';

export type StrankaId = 'marica' | 'vid' | 'ana' | 'oskar' | 'pika' | 'brin' | 'maja' | 'nika' | 'tim' | 'ela' | 'zala' | 'vinko' | 'neza' | 'jaka' | 'sara';

export interface Stranka {
  id: StrankaId; ime: string; spol: Spol; znacaj: string; znak: string; najljubsi: IzdelekId;
  /** Množitelj potrpljenja in slog naročanja. */
  potrpljenje: number;
  slog: number;
  /** Rada naroči več kosov (Brin) ali več vrst (Ela). */
  nagib: 'vecKosov' | 'vecVrst' | 'obicajno' | 'eno';
  prvic: string; znova: string; hvala: string; nestrpno: string; odhod: string;
}

const s = (x: Stranka): Stranka => x;
export const STRANKE: Record<StrankaId, Stranka> = {
  marica: s({ id: 'marica', ime: 'Marica', spol: 'ž', znacaj: 'Potrpežljiva redna gostja', znak: 'okrogla očala in figa', najljubsi: 'krof', potrpljenje: 1.5, slog: 0, nagib: 'obicajno', prvic: 'Dobro jutro, zlata duša!', znova: 'Spet jaz! Tu vedno lepo diši.', hvala: 'Hvala, pridna dlan!', nestrpno: 'Nič hudega, še malo počakam.', odhod: 'Pridem raje jutri. Srečno!' }),
  vid: s({ id: 'vid', ime: 'Vid', spol: 'm', znacaj: 'Zgovoren in radoveden', znak: 'rumen pulover', najljubsi: 'sendvic', potrpljenje: 1.15, slog: 2, nagib: 'vecVrst', prvic: 'Živjo! Kaj pa danes pečeš?', znova: 'Živjo! Zadnjič sem vsem povedal zate.', hvala: 'Super! To moram povedati prijateljem.', nestrpno: 'Se kaj zanimivega dogaja zadaj?', odhod: 'Moram naprej. Se vidiva!' }),
  ana: s({ id: 'ana', ime: 'Ana', spol: 'ž', znacaj: 'Mirna in premišljena', znak: 'moder plašč', najljubsi: 'caj', potrpljenje: 1.3, slog: 1, nagib: 'eno', prvic: 'Dober dan. Kako prijetno je tu.', znova: 'Dober dan. Vesela sem, da sem spet tu.', hvala: 'Hvala. Natanko tako sem želela.', nestrpno: 'Brez naglice. Samo ne pozabi name.', odhod: 'Danes nimam več časa. Lep dan.' }),
  oskar: s({ id: 'oskar', ime: 'Oskar', spol: 'm', znacaj: 'Natančen kritik', znak: 'baretka in beležka', najljubsi: 'rogljicek', potrpljenje: 1, slog: 1, nagib: 'obicajno', prvic: 'Pozdravljeni. Pišem o dobrih pekarnah.', znova: 'Spet z beležko. Zadnjič sem si zapisal lepe besede.', hvala: 'Hm, zelo dobro. To si zapišem.', nestrpno: 'Čas si tudi zapisujem.', odhod: 'Škoda. Morda drugič.' }),
  pika: s({ id: 'pika', ime: 'Pika', spol: 'ž', znacaj: 'Navdušena slavljenka', znak: 'rojstnodnevna kapica', najljubsi: 'torta', potrpljenje: 1.1, slog: 2, nagib: 'vecVrst', prvic: 'Živjo! Danes praznujem!', znova: 'Juhu, spet sem tu!', hvala: 'Juhuhu, najlepša hvala!', nestrpno: 'Komaj čakam! Je že?', odhod: 'Zabava me čaka. Adijo!' }),
  brin: s({ id: 'brin', ime: 'Brin', spol: 'm', znacaj: 'Zelo lačen in dobrodušen', znak: 'karirasta srajca', najljubsi: 'burek', potrpljenje: 1.2, slog: 0, nagib: 'vecKosov', prvic: 'Dober dan! Lačen sem kot medved.', znova: 'Vrnil sem se, želodec pa z mano!', hvala: 'Mmm! To je hrana za drvarja.', nestrpno: 'Želodec mi že prepeva.', odhod: 'Grem po jabolko. Drugič pa zares!' }),
  maja: s({ id: 'maja', ime: 'Maja', spol: 'ž', znacaj: 'Organizirana učiteljica', znak: 'zelena očala', najljubsi: 'pita', potrpljenje: 1.1, slog: 0, nagib: 'vecVrst', prvic: 'Dober dan! Imam seznam.', znova: 'Dober dan! Seznam je spet pripravljen.', hvala: 'Odlično. Vse se ujema s seznamom.', nestrpno: 'Pouk se kmalu začne.', odhod: 'Žal moramo v šolo. Nasvidenje!' }),
  nika: s({ id: 'nika', ime: 'Nika', spol: 'ž', znacaj: 'Razigrana', znak: 'dva čopka', najljubsi: 'mafin', potrpljenje: 1, slog: 2, nagib: 'obicajno', prvic: 'Hej! Kako dober vonj!', znova: 'Hej! Spet sem priskakljala!', hvala: 'Njami! Hvala!', nestrpno: 'Skačem na eni nogi. Dvajsetič!', odhod: 'Grem se igrat. Pa-pa!' }),
  tim: s({ id: 'tim', ime: 'Tim', spol: 'm', znacaj: 'Vedno se mu mudi', znak: 'kapa s ščitnikom', najljubsi: 'pica', potrpljenje: 0.75, slog: 1, nagib: 'eno', prvic: 'Zdravo! Malo se mi mudi.', znova: 'Zdravo! Danes se mi res mudi.', hvala: 'Hitro in dobro! Hvala!', nestrpno: 'Avtobus mi bo ušel!', odhod: 'Avtobus! Moram teči!' }),
  ela: s({ id: 'ela', ime: 'Ela', spol: 'ž', znacaj: 'Rada raziskuje nove okuse', znak: 'rožnat trak', najljubsi: 'vafelj', potrpljenje: 1.05, slog: 2, nagib: 'vecVrst', prvic: 'Živjo! Kaj imaš novega?', znova: 'Živjo! Danes poskusim nekaj drugega.', hvala: 'Mmm, nov okus za moj seznam!', nestrpno: 'Medtem si ogledujem police.', odhod: 'Raziskujem naprej. Adijo!' }),
  zala: s({ id: 'zala', ime: 'Zala', spol: 'ž', znacaj: 'Pozorna cvetličarka', znak: 'slamnik z marjetico', najljubsi: 'strudelj', potrpljenje: 1.2, slog: 0, nagib: 'obicajno', prvic: 'Dober dan! Lepe rože imaš na oknu.', znova: 'Dober dan! Rože so spet zrasle.', hvala: 'Hvala. Diši kot moj vrt.', nestrpno: 'Medtem povonjam baziliko.', odhod: 'Rože moram zaliti. Lep dan!' }),
  vinko: s({ id: 'vinko', ime: 'Vinko', spol: 'm', znacaj: 'Šaljiv glasbenik', znak: 'vijoličen metuljček', najljubsi: 'potica', potrpljenje: 1.25, slog: 2, nagib: 'obicajno', prvic: 'Dober dan v tej dišeči dvorani!', znova: 'Bis! Bis! Zato sem se vrnil.', hvala: 'Bravo, maestro! Aplavz!', nestrpno: 'Ta pavza je že kar dolga.', odhod: 'Koncert me kliče. Na svidenje!' }),
  neza: s({ id: 'neza', ime: 'Neža', spol: 'ž', znacaj: 'Prijazna in zmrzljiva', znak: 'pletena kapa', najljubsi: 'kakav', potrpljenje: 1.15, slog: 1, nagib: 'obicajno', prvic: 'Brrr, dober dan! Tu je toplo.', znova: 'Brrr! Spet sem se prišla pogret.', hvala: 'Hvala! Že mi je topleje.', nestrpno: 'Še malo si grejem dlani.', odhod: 'Grem domov pod odejo. Adijo!' }),
  jaka: s({ id: 'jaka', ime: 'Jaka', spol: 'm', znacaj: 'Sproščen pripovedovalec', znak: 'mornarska čepica', najljubsi: 'presta', potrpljenje: 1.35, slog: 0, nagib: 'vecKosov', prvic: 'Ahoj! Zavohal sem te z morja.', znova: 'Ahoj! Imam novo zgodbo o kitu.', hvala: 'Hvala! Mirno morje ti želim.', nestrpno: 'Mornar zna čakati na veter.', odhod: 'Barka odpluje. Ahoj!' }),
  sara: s({ id: 'sara', ime: 'Sara', spol: 'ž', znacaj: 'Hitra in odločna', znak: 'kolesarska čelada', najljubsi: 'sok', potrpljenje: 0.85, slog: 1, nagib: 'eno', prvic: 'Dan! Na hitro, prosim.', znova: 'Dan! Spet z biciklom.', hvala: 'Top! Letim naprej.', nestrpno: 'Kolo me čaka.', odhod: 'Moram naprej. Čav!' }),
};
export const STRANKA_IDS = Object.keys(STRANKE) as StrankaId[];
