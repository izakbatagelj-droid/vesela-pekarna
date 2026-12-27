import type { StrankaId } from './stranke';

/** Kratke zgodbice, ki jih gost pove, medtem ko pri pultu čaka na naročilo, ali ko ga igralec ogovori. */
export const ZGODBICE: Record<StrankaId, string[]> = {
  marica: ['Ko sem bila majhna, sem pred to pekarno stala s kovancem v dlani. Dišalo je kot zdaj.', 'Moj mož mi je v tej vrsti podaril prvi krof. Pol ga je prej pojedel sam.',
    'Na polici doma imam še sladkornico iz stare pekarne. Notri hranim gumbe.', 'Moj vnuk pravi, da pletem hitreje, kot on teče. In ima prav.'],
  vid: ['Veš, da sem nekoč štel luknjice v kruhu? Pri dvesto me je premagala lakota.', 'Moj maček zna odpreti hladilnik. Zdaj ga učimo, da ga tudi zapre.',
    'Ali krof sploh ve, da je okrogel? O tem sem razmišljal celo pot.', 'Sosedu sem razlagal o tvojem kruhu. Zaspal je, ampak z nasmehom.'],
  ana: ['Berem knjigo o svetilničarju. Vsak večer speče hlebec za ladje, ki se izgubijo.', 'Včasih sedem k oknu in ugibam, kam hodijo ljudje. Večina jih pride sem.',
    'V knjižnici sem našla kazalo iz posušene marjetice. Pustila sem ga za naslednjega.', 'Najraje imam prvo stran knjige. Takrat je še vse mogoče.'],
  oskar: ['Nekoč sem ocenil juho s petimi zvezdicami. Kuhar je jokal, jaz pa tudi. Bila je čebulna.', 'Moja prva kritika je bila o maminih palačinkah. Teden dni sem pomival posodo.',
    'Enkrat sem pozabil beležko. Tisti dan sem prvič zares užival v kosilu.', 'Natakar mi je prinesel napačno jed. Bila je boljša od prave.'],
  pika: ['Za rojstni dan si želim zmaja. Lahko je majhen. In naj zna prižigati svečke!', 'Včeraj sem napihnila tak balon, da me je skoraj odnesel do cerkve!',
    'Moja torta bo imela sedem nadstropij. In dvigalo za jagode!', 'Psa sem naučila peti vse najboljše. Zna samo drugi del.'],
  brin: ['Zadnjič mi je medved ukradel malico. Pustil mi je borovnice. Poštena menjava.', 'Moja babica pravi, da imam dva želodca. Drugi je samo za burek.',
    'V gozdu sem delil sendvič z veverico. Vzela je večji kos.', 'Ko mi kruli v trebuhu, sosedje zaprejo okna. Mislijo, da grmi.'],
  maja: ['Učenec mi je rekel, da je nalogo pojedel pes. Potem je pes res prišel v šolo.', 'Danes smo računali s piškoti. Na koncu jih je ostalo nič. Vsi so dobili petico.',
    'Na izletu smo šteli krave. Ena nam je odgovorila, zato smo začeli znova.', 'Moja rdeča pisala ponoči počivajo. Jaz pa takrat popravljam zvezke.'],
  nika: ['Našla sem polža in ga poimenovala Strela. Dirkava že od torka!', 'Če jem mafin z zaprtimi očmi, je dvakrat večji. Preizkusi!',
    'Danes sem v lužo skočila z obema nogama. Luža se je smejala!', 'Moja čopka sta dvojčka. Prvemu je ime Skok, drugi pa si ime še izbira.'],
  tim: ['Enkrat sem tako hitel, da sem v šolo prišel v copatih. Bila je sobota.', 'Moj rekord do postaje je ena minuta. S krofom v ustih pa dve.',
    'Brat pravi, naj hodim počasi. Tega nisem slišal do konca.', 'Enkrat sem prehitel svojo senco. Skoraj.'],
  ela: ['Na morju sem poskusila sladoled z oljčnim oljem. Zvenelo je čudno, bilo pa je čudovito.', 'Doma imam zvezek okusov. Dež ima okus po kovancu, sneg pa po tišini.',
    'Poskusila sem čokolado s čilijem. Najprej je bila sladka, potem pa zelo glasna.', 'Babica pravi, da je najboljša začimba lakota. Jaz stavim na cimet.'],
  zala: ['Svojim rožam vsako jutro zapojem. Tulipani poslušajo, kaktus pa se dela, da spi.', 'Naša vrtnica je stara sto let. Posadila jo je pekovka iz te hiše.',
    'Čebele me že poznajo. Ena mi vsako jutro sede na klobuk.', 'Nekoč sem zalila umetno rožo. Tri tedne. Bila je zelo hvaležna.'],
  vinko: ['Nekoč mi je sredi koncerta počila struna. Občinstvo je mislilo, da je to finale.', 'Moja harmonika zna oponašati kravo. Krave niso navdušene, jaz pa sem.',
    'Moj pes tuli v molu. Skupaj sva pravi duet.', 'Na poroki sem igral valček tako dolgo, da sta ženin in nevesta zaspala.'],
  neza: ['Pozimi spim s tremi odejami in psom. Pes pravi, da je preveč odej.', 'Naredila sem snežaka in mu dala šal. Potem me je zeblo, pa sva si ga delila.',
    'Moja kapa ima svojo kapo. Za posebno mrzle dni.', 'Poleti me je zeblo v senci. Zato poletje preživim na soncu, s puloverjem.'],
  jaka: ['Srečal sem kita, ki se je bal globine. Držal se je moje barke vse do pristana.', 'Nekoč sem v steklenici našel pismo. Pisalo je samo: prinesi kruh. Zato sem tu.',
    'Galeb mi je ukradel kosilo. Naslednji dan je prinesel ribo. Zdaj sva posadka.', 'V viharju sem pel. Morje se je umirilo, verjetno iz vljudnosti.'],
  sara: ['Na vrhu klanca sem prehitela kolesarja. Potem sem videla, da popravlja verigo.', 'Moje kolo ima ime. Grom. Navzgor je bolj Pihljaj.',
    'Danes me je prehitel polž. Imel je veter v hrbet.', 'Mama pravi, naj se ustavim in povoham rože. Povoham jih med vožnjo.'],
};
/** Ko na pladnju nekaj ni prav, podrobnost pa piše v oblačku. */
export const NI_PRAV = 'Hm, to še ni čisto prav.';
export const NEKAJ_MANJKA = 'Še nekaj manjka, prosim.';
export const NEKAJ_ODVEC = 'Nekaj je odveč.';
