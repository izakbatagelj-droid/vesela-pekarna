export type SkupinaDosezkov = 'peka' | 'strezba' | 'gostje' | 'napredek' | 'mini';
/** Števci, ki jih povečujejo pravila igre (Igra.stej) ob dejanskih dogodkih. */
export type StevecId =
  | 'speceno' | 'receptov' | 'brezZazgane' | 'okrasov' | 'zavrzeno' | 'popolnih'
  | 'postrezenih' | 'prodanih' | 'paketov' | 'zaporedoma' | 'zasluzeno' | 'pijac'
  | 'maricaSpomin' | 'kritik' | 'rojstniDan' | 'sola' | 'brin' | 'razlicnihGostov'
  | 'dan' | 'zvezdic' | 'poglavij' | 'nadgradenj' | 'okrasil' | 'valov'
  | 'miniIgranih' | 'miniRazlicnih' | 'miniTriZvezdice' | 'miniSpomin' | 'miniPresta';
export interface Dosezek { id: string; skupina: SkupinaDosezkov; ime: string; opis: string; stevec: StevecId; cilj: number }

export const IMENA_SKUPIN: Record<SkupinaDosezkov, string> = { peka: 'Peka', strezba: 'Strežba', gostje: 'Posebni gostje', napredek: 'Napredek', mini: 'Mini igre' };

const d = (skupina: SkupinaDosezkov, id: string, ime: string, opis: string, stevec: StevecId, cilj: number): Dosezek => ({ id, skupina, ime, opis, stevec, cilj });
export const DOSEZKI: Dosezek[] = [
  d('peka', 'prva-peka', 'Prvi vonj', 'Speci svoj prvi izdelek.', 'speceno', 1),
  d('peka', 'peka-50', 'Vroča pečica', 'Speci 50 izdelkov.', 'speceno', 50),
  d('peka', 'peka-200', 'Mojstrska roka', 'Speci 200 izdelkov.', 'speceno', 200),
  d('peka', 'vsi-recepti', 'Cela knjiga', 'Pripravi vseh 19 različnih izdelkov.', 'receptov', 19),
  d('peka', 'brez-zazgane', 'Nič zažganega', 'Zapored speci 20 izdelkov, ne da bi kaj zažgal.', 'brezZazgane', 20),
  d('peka', 'okraski-50', 'Sladka umetnost', 'Na torte nanesi 50 okraskov.', 'okrasov', 50),
  d('strezba', 'prva-prodaja', 'Prvi kovanci', 'Postrezi prvega gosta.', 'postrezenih', 1),
  d('strezba', 'gostov-50', 'Znan obraz', 'Postrezi 50 gostov.', 'postrezenih', 50),
  d('strezba', 'zapored-10', 'Brez napake', 'Zapored brez napake postrezi 10 naročil.', 'zaporedoma', 10),
  d('strezba', 'paketov-25', 'Lepo zavito', 'Predaj 25 paketov.', 'paketov', 25),
  d('strezba', 'pijac-20', 'Na zdravje', 'Prodaj 20 pijač.', 'pijac', 20),
  d('strezba', 'popolnih-40', 'Zlata skorja', 'Prodaj 40 izdelkov odlične kakovosti.', 'popolnih', 40),
  d('gostje', 'marica', 'Kot nekoč', 'Marica se spomni prejšnjega obiska.', 'maricaSpomin', 1),
  d('gostje', 'oskar', 'Lepe besede', 'Oskar te oceni vsaj s štirico.', 'kritik', 1),
  d('gostje', 'pika', 'Vse najboljše!', 'Izpolni Pikine rojstnodnevne želje.', 'rojstniDan', 1),
  d('gostje', 'maja', 'Šolski izlet', 'Postrezi Maji in učencem.', 'sola', 1),
  d('gostje', 'brin', 'Sit kot medved', 'Nasiti Brina z vsemi porcijami.', 'brin', 1),
  d('gostje', 'vsi-gostje', 'Vsi smo tu', 'Postrezi vseh 15 gostov.', 'razlicnihGostov', 15),
  d('napredek', 'poglavje-2', 'Na tržnico', 'Odpri drugo poglavje.', 'poglavij', 2),
  d('napredek', 'poglavje-5', 'V mesto', 'Odpri peto poglavje.', 'poglavij', 5),
  d('napredek', 'zvezdic-30', 'Zvezdno nebo', 'Zberi 30 zvezdic.', 'zvezdic', 30),
  d('napredek', 'zvezdic-90', 'Vse zvezde', 'Zberi vseh 90 zvezdic.', 'zvezdic', 90),
  d('napredek', 'nadgradnja', 'Nova oprema', 'Kupi prvo nadgradnjo.', 'nadgradenj', 1),
  d('napredek', 'konec', 'Slovesno odprtje', 'Končaj vseh 30 dni.', 'dan', 30),
  d('napredek', 'valov-5', 'Neskončna vrsta', 'V neskončnem dnevu prestani 5 valov.', 'valov', 5),
  d('mini', 'mini-1', 'Za zabavo', 'Odigraj prvo mini igro.', 'miniIgranih', 1),
  d('mini', 'mini-vse', 'Peteroboj', 'Odigraj vseh pet mini iger.', 'miniRazlicnih', 5),
  d('mini', 'mini-3', 'Tri zvezde', 'V mini igri osvoji tri zvezdice.', 'miniTriZvezdice', 1),
  d('mini', 'mini-spomin', 'Dober spomin', 'Uspešno končaj preizkus spomina.', 'miniSpomin', 1),
  d('mini', 'mini-presta', 'Spretni prsti', 'Uspešno oblikuj preste.', 'miniPresta', 1),
];
