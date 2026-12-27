import type { StrankaId } from './stranke';

/** Kratke zgodbice, ki jih gost pove, medtem ko pri pultu čaka na naročilo, ali ko ga igralec ogovori. */
export const ZGODBICE: Record<StrankaId, [string, string]> = {
  marica: ['Ko sem bila majhna, sem pred to pekarno stala s kovancem v dlani. Dišalo je kot zdaj.', 'Moj mož mi je v tej vrsti podaril prvi krof. Pol ga je prej pojedel sam.'],
  vid: ['Veš, da sem nekoč štel luknjice v kruhu? Pri dvesto me je premagala lakota.', 'Moj maček zna odpreti hladilnik. Zdaj ga učimo, da ga tudi zapre.'],
  ana: ['Berem knjigo o svetilničarju. Vsak večer speče hlebec za ladje, ki se izgubijo.', 'Včasih sedem k oknu in ugibam, kam hodijo ljudje. Večina jih pride sem.'],
  oskar: ['Nekoč sem ocenil juho s petimi zvezdicami. Kuhar je jokal, jaz pa tudi. Bila je čebulna.', 'Moja prva kritika je bila o maminih palačinkah. Teden dni sem pomival posodo.'],
  pika: ['Za rojstni dan si želim zmaja. Lahko je majhen. In naj zna prižigati svečke!', 'Včeraj sem napihnila tak balon, da me je skoraj odnesel do cerkve!'],
  brin: ['Zadnjič mi je medved ukradel malico. Pustil mi je borovnice. Poštena menjava.', 'Moja babica pravi, da imam dva želodca. Drugi je samo za burek.'],
  maja: ['Učenec mi je rekel, da je nalogo pojedel pes. Potem je pes res prišel v šolo.', 'Danes smo računali s piškoti. Na koncu jih je ostalo nič. Vsi so dobili petico.'],
  nika: ['Našla sem polža in ga poimenovala Strela. Dirkava že od torka!', 'Če jem mafin z zaprtimi očmi, je dvakrat večji. Preizkusi!'],
  tim: ['Enkrat sem tako hitel, da sem v šolo prišel v copatih. Bila je sobota.', 'Moj rekord do postaje je ena minuta. S krofom v ustih pa dve.'],
  ela: ['Na morju sem poskusila sladoled z oljčnim oljem. Zvenelo je čudno, bilo pa je čudovito.', 'Doma imam zvezek okusov. Dež ima okus po kovancu, sneg pa po tišini.'],
  zala: ['Svojim rožam vsako jutro zapojem. Tulipani poslušajo, kaktus pa se dela, da spi.', 'Naša vrtnica je stara sto let. Posadila jo je pekovka iz te hiše.'],
  vinko: ['Nekoč mi je sredi koncerta počila struna. Občinstvo je mislilo, da je to finale.', 'Moja harmonika zna oponašati kravo. Krave niso navdušene, jaz pa sem.'],
  neza: ['Pozimi spim s tremi odejami in psom. Pes pravi, da je preveč odej.', 'Naredila sem snežaka in mu dala šal. Potem me je zeblo, pa sva si ga delila.'],
  jaka: ['Srečal sem kita, ki se je bal globine. Držal se je moje barke vse do pristana.', 'Nekoč sem v steklenici našel pismo. Pisalo je samo: prinesi kruh. Zato sem tu.'],
  sara: ['Na vrhu klanca sem prehitela kolesarja. Potem sem videla, da popravlja verigo.', 'Moje kolo ima ime. Grom. Navzgor je bolj Pihljaj.'],
};
/** Ko na pladnju nekaj ni prav, podrobnost pa piše v oblačku. */
export const NI_PRAV = 'Hm, to še ni čisto prav.';
