# Vesela pekarna • navodila za razvoj igre

V odprtem repozitoriju zgradi **Veselo pekarno**, celotno igro v slovenščini za brskalnik na očalih **Meta Quest 3**. Igralec vodi pekarno od prve prodane žemlje do odprtja velike mestne poslovalnice. V ospredju je delo z rokami. Igralec razvalja testo, ga nadeva z jabolki in zvije. Skozi steklo opazuje, kako se štrudelj zapeče, nato pa Zali izroči topel zavitek.

Prevzemi vloge razvijalca WebXR, oblikovalca igre, 3D-umetnika in preizkuševalca. Čez noč delaj samostojno. Za običajne razvojne odločitve me ne sprašuj. Piši kodo, zaganjaj igro, primerjaj posnetke z referencami in odpravljaj napake. Ne ustavi se pri načrtu, predstavitveni različici ali prvem igralnem dnevu. Dokončaj vseh 30 dni in vse spodaj opisane funkcije.

## 1. Začni tukaj

1. Preglej stanje Gita, navodila repozitorija, obstoječe datoteke in vse slike v priloženi mapi `reference/`. Ohrani uporabnikove spremembe. Delaj samo v korenu repozitorija `izakbatagelj-droid/vesela-pekarna`. Uporabi razvojno vejo oblačne seje, ki izhaja iz `main`, ob nadaljevanju pa ohrani že opravljeno delo. Upoštevaj dogovor v `CLAUDE.md`.
2. **Pred posegi v kodo igre najprej pripravi `NACRT.md`.** Vanjo prepiši vse zahteve kot preverljive naloge, razvrščene po mejnikih spodaj. Vpiši tudi število izdelkov, strank, dni in dosežkov. Za vsako nalogo predvidi način preverjanja. Če načrt že obstaja, ga posodobi brez izgube prejšnjih rezultatov. Kljukico dodaj šele, ko funkcija deluje in je preverjena. Poleg navedi dokaz, denimo ime testa ali posnetka. Loči »izvedeno«, »preverjeno v emulatorju« in »preverjeno na očalih«.
3. Ne čakaj na moje odgovore. Vsako pomembno odprto odločitev sprejmi sam in v `ODLOCITVE.md` kratko zapiši razlog, učinek na igralca in način preverjanja. Za ločene dele lahko uporabiš več agentov. Eden se lahko posveti modelom, drugi vsebini, tretji testom. Dodeli jim ločene datoteke. Najprej uskladi podatkovne tipe in dogodke. Ti skrbiš za združevanje sprememb, preizkuse in Git.
4. Po vsakem mejniku naj bodo v načrtu zadnji preverjeni commit, trenutna naloga, morebitna ovira in naslednja konkretna poteza. Ob nadaljevanju preberi načrt, odločitve in `git status`, preveri zadnje delujoče stanje in nadaljuj. Če manjka dostop do naprave ali GitHuba, dokončaj vse neodvisno delo.

## 2. Prva igralna zanka

Najprej izdelaj prijemanje, peko, naročila in plačilo. Pred dodajanjem preostale vsebine v VR odigraj prizor z referenčne slike 01.

> Gospa Marica naroči **2 krofa**. Z levo roko primeš skledo, z desno dodaš sestavine. Zaženeš mešalnik, testo razdeliš in oblikuješ. Pripraviš dva zlata krofa, ju napolniš z marmelado in posuješ s sladkorjem. Na pladenj položiš samo enega. Marica reče »Še en krof, prosim.« Dodaš drugega, zapakiraš oba in pritisneš rumeni gumb blagajne. Zaslišiš kovance, Marica se nasmehne in na vrsto stopi naslednji gost.

To je obvezni integracijski preizkus, ki ga moraš znati ponoviti iz svežega stanja. Na začetku uporabi samostojno testno naročilo. Ko bo zgodba povezana, isti prizor preizkusi še četrti dan. Preizkusi še peko kruha od moke do pečice, zažgan hlebec, koš in uspešno novo peko. Zamenjaj roki. Ob hitrem dvojnem pritisku, sočasnem pritisku z obema rokama in ponovnem nalaganju strani je plačilo še vedno samo eno. Prvi mejnik je končan, ko celoten postopek uspe z vhodi kontrolerjev.

## 3. Tehnična podlaga

- Uporabi **Meta Immersive Web SDK (IWSDK), TypeScript v strogem načinu, Vite in WebXR `immersive-vr`**. Preveri različico Node.js in možnosti nameščenega generatorja. Izhodišče je `npm create @iwsdk@latest`. Za postavitev brez vprašanj lahko uporabiš spodnji enakovredni ukaz, če trenutna različica podpira te zastavice.
- V obstoječi projekt vključi SDK brez prepisovanja datotek. Če je mapa zaradi načrta in referenc že zasedena in generator zahteva prepis, generator zaženi v prazni začasni mapi in prenesi potrebne datoteke brez drugega imenika `.git`. Če generator odpove, SDK nastavi ročno po uradni dokumentaciji. Shrani zaklepno datoteko odvisnosti.

```sh
npx @iwsdk/create@latest . --yes --target vr --language ts --physics --grabbing --locomotion --no-git
```

- Igra v celoti teče v brskalniku. Za obisk zadostuje statično gostovanje prek HTTPS. Brez lastnega strežniškega dela, računov, plačil, oglasov, sledilnikov, analitike in pošiljanja napredka. Vse potrebne vire naloži z istega izvora. Razvojni emulator izključi iz produkcijskega paketa.
- Loči pravila igre od prikaza in vhodov. Naročila, denar, recepte, uro, napredovanje in shranjevanje moraš znati preizkusiti tudi brez očal. Pravila in prikaz naj uporabljajo isto stanje igre. Vsak kos hrane ima stabilen ID, trenutno stanje in točno eno lokacijo oziroma lastnika.
- Ustvari ločene, tipizirane podatkovne datoteke za izdelke, recepte, stranke, dneve, poglavja, nadgradnje in dosežke, na primer v `src/data/`. Slovenska besedila zberi na enem mestu. Ob testiranju preveri enoličnost ID-jev in vse povezave med datotekami. Za teste naj bo mogoče nastaviti seme naključnega generatorja in nadzirati čas.
- Modele sestavi v kodi iz preprostih 3D-oblik. Z vmesnikom Web Audio API v kodi ustvari izvirne zvoke in glasbo. Mešalnik, vrata pečice, zvonec, blagajna in uspeh naj zvenijo različno. Zvok omogoči po uporabnikovi gesti. Omogoči ločeno nastavljanje glasnosti glasbe in učinkov ter izklop zvoka. Brez tujih likov, znamk, prenesenih pesmi ali zunanjih 3D-modelov.

## 4. Prostor, občutek v rokah in udobje

- Uredi povezano pekarno. Spredaj so vhod, prodajni pult, vitrina in vrsta gostov. Zadaj uredi kuhinjo s shrambo, delovno površino za testo, pečico ter postaje za okraševanje, pijače in pakiranje. Skozi okna se vidi živahna ulica. Postavitev naj omogoča, da se igralec obrne in takoj razume, kam sodi izdelek. Igralec lahko naročilo pogleda tudi v kuhinji.
- Na vsakem delovnem mestu naj igralec brez koraka ali sklanjanja doseže vse, kar tam potrebuje. Za začetek jih razporedi v lok približno 30–55 cm pred igralcem. Višino pulta umeri glede na položaj glave, ponudi sedeči in stoječi položaj ter ročno prilagoditev. Skupaj premakni vidne modele, tarče, prijemna mesta in telesa za zaznavanje trkov. Nikoli ne popravljaj višine z vsiljenim premikom glave.
- Uporabi velike tarče. Očrtaj najbližji dosegljivi predmet in dovoli prijem tudi ob rahlem zgrešenem gibu. Predmet ob odlaganju nežno poravnaj. Loči položaj prijema od žarka za izbiro. Predmet naj se ujema z dlanjo, tudi ko zapestje obračaš. Podpri predajo med rokama. Prepovej dvojno lastništvo, prijem skozi pult in hkratno upravljanje naprave skozi meni.
- Predmet na tleh se **po 2 sekundah** vrne na zadnje varno prosto mesto. Če ga prej pobereš, prekliči vrnitev. Koš je namerno odlagališče in ničesar ne vrača. Ob polni polici uporabi rezervni pladenj. Pri teleportu se predmeti v rokah premaknejo z igralcem. Preveri trke tudi pri hitrih gibih.
- Premikanje s kontrolerjema omogoči samo s teleportom na označena mesta in obratom po korakih. Brez drsenja, zibanja, tresenja ali samodejnega pomikanja pogleda. Ob izgubi fokusa, snetju očal ali premoru zaustavi uro, pečico in dogodke. Stranke medtem ne izgubljajo potrpljenja. Nadaljuj brez časovnega preskoka. Po izgubi sledilnega signala varno odloži predmet, če prijema ni mogoče obnoviti.

## 5. Kontrolerja in uvod

Uporabi semantične vnose IWSDK, preverjene za oba kontrolerja Quest 3. Izklopi privzete vezave, ki bi podvojile dejanje ali vključile drsno gibanje.

| Vhod | Kaj se mora zgoditi |
|---|---|
| Stranski gumb na levi ali desni | Drži za prijem. Spusti za odlaganje. |
| Sprožilec na levi ali desni | Izberi, zaženi napravo ali nanašaj okras, kjer se konica dotika torte. |
| Leva palica naprej | Pokaži lok in cilj. Ob vrnitvi v sredino izvedi en teleport na veljavno mesto. |
| Desna palica levo ali desno | En obrat za 30° na odklon. Pred novim korakom počakaj na nevtralni položaj. |
| A na desnem kontrolerju | Odpri ali zapri pomoč za trenutno opravilo. |
| X na levem kontrolerju | Odpri ali zapri knjigo receptov pri receptu za trenutno naročilo. |
| Y na levem kontrolerju | Odpri premor oziroma nadaljuj. |

Na spletni strani pred vstopom prikaži **Vesela pekarna**, velik gumb **Začni igro** in kratka slovenska navodila. Vnaprej preveri podporo za XR. Sejo zahtevaj neposredno ob kliku na gumb. Ob zavrnitvi ali nepodprti napravi razloži težavo in ponudi smiselno ponovno preverjanje. Preizkusi izstop in ponovni vstop.

Ob prvem igranju vodi igralca skozi interaktivno vadnico. Pokaži povečano 3D-podobo ustreznega kontrolerja, osvetli samo obravnavani gumb in na tabli prikaži eno ali dve kratki povedi. Začni z »Drži stranski gumb. Primi valjar.« Napreduj šele po pravilnem dejanju, tudi pri spuščanju, teleportu, obratu ter odpiranju in zapiranju pomoči, knjige in premora. Napačen gumb ne preskoči koraka. Med vajo ne teče prodajni dan. Dodaj **Preskoči**, stalno tablo **Kako igram?** in možnost **Ponovi vadnico**. Ob prvi uporabi vsake naprave prikaži kratek namig. Zabeleži ga ločeno za vsako mesto za shranjevanje.

## 6. Recepti, peka in pakiranje

Vsak izdelek ima svoj model, ikono, ceno, dan odklepa in recept s sestavinami, količinami, številom porcij, napravami in zaporedjem opravil. V knjigi pokaži naslednji korak, opravljene korake in pogoje za odklep. Omogoči listanje in pripenjanje recepta ob delovno površino. Knjiga naj daje namige. Igralec naj vse korake opravi z rokami.

| Izdelek | Prepoznavno opravilo |
|---|---|
| Kruh | Zmešaj moko, vodo, kvas in sol. Zamesi, oblikuj in zareži hlebec. Speci ga. |
| Žemlja | Testo razdeli na manjše kose. Na sredini vsakega naredi zarezo. |
| Rogljiček | Razvaljaj masleno testo. Trikotnik zvij od širokega roba proti konici. |
| Krof | Oblikuj kroglico. V zaprti napravi jo ocvri, nato jo napolni z marmelado in posuj s sladkorjem. Krof ima svetel obroč in nima luknje. |
| Piškot | Izreži obliko, dodaj koščke čokolade in prestavi na pekač. |
| Mafin | Odmeri maso v modelčke in dodaj borovnice. |
| Štrudelj | Razporedi jabolka, zvij testo in ga po peki razreži. |
| Potica | Namaži orehov nadev, zvij in položi v model. Na rezini se vidi spirala. |
| Burek | Dodaj sir, zvij testo v dolgo vrv in jo zavij v polža. |
| Pica | Raztegni testo, razmaži omako ter razporedi sir in dodatke. |
| Pita | Napolni podlago s sadjem in prekrižaj trakove testa. |
| Palačinka | Vlij maso v ponev, obrni palačinko, jo namaži in prepogni. |
| Torta | Speci biskvit, sestavi plasti in jih prostoročno okrasi na vrtljivem stojalu. |
| Vafelj | Odmeri maso, zapri pekač za vaflje in ga pravočasno odpri. |
| Presta | Razvaljaj dolgo vrv, prekrižaj konca in dodaj grobo sol. |
| Sendvič | Prereži žemljo, zloži nadev, pokrij in zavij. |
| Kakav | V toplo mleko vmešaj kakav in dodaj smetano. |
| Sok | Stisni sadje in do oznake napolni kozarec. |
| Čaj | Dodaj vrečko v skodelico, nalij vodo in vrečko pravočasno odstrani. |

Pri pekovskih izdelkih poveži sestavine, mešanje, oblikovanje, peko, okraševanje in pakiranje, kjer je posamezni korak smiseln. Pijače imajo svojo postajo. Omogoči pripravo zaloge vnaprej. Dve roki lahko hkrati opravljata različni dejanji. Ob manjši napaki ponudi popravek zadnjega koraka.

- Vsaka pečica ima lastna vrata, pladenj in uro. Razlikuj **Surovo**, **Pečeno** in **Zažgano** z videzom hrane, napisom, simbolom in zvokom. Po zvočnem signalu naj ima igralec dovolj časa, da vzame izdelek iz pečice. Zažgano gre v koš. Surovega ali zažganega izdelka ni mogoče prodati. Igralec lahko vedno začne znova.
- Na torto nanašaj kremo vzdolž poti konice, posuj izbrane dele ter odloži poljubno sadje in svečke. Omogoči vrtenje podstavka in razveljavitev zadnjega okrasa. Omeji število geometrijskih delcev, ohrani videz po prenosu in shranjevanju. Pri rojstnodnevnem naročilu preveri zahtevane okraske, njihovo razporeditev pa prepusti igralcu.
- Pekač, vitrina, vrečka, škatla, skodelica in pladenj imajo dejansko vsebino in omejeno kapaciteto. V vitrini vidiš natanko prodajno zalogo. Paket lahko pred plačilom ponovno odpreš in popraviš. Zaključek koraka potrdi z gibanjem predmeta, kratkim zvokom in po možnosti blagim tresljajem kontrolerja.

## 7. Petnajst ljudi, ki si jih igralec zapomni

Uporabi obraze s slike 04. V vsaki vrstici začni na levi. Značaj naj vpliva na vedenje, pogovor ali naročanje. Daj vsakemu značilen pozdrav in odziv ob naslednjem obisku.

| Mesto | Ime in prepoznavni znak | Značaj | Najljubši izdelek |
|---|---|---|---|
| 1.1 | Marica, okrogla očala in figa | Potrpežljiva redna gostja | krof |
| 1.2 | Vid, rumen pulover | Zgovoren in radoveden | sendvič |
| 1.3 | Ana, moder plašč | Mirna in premišljena | čaj |
| 1.4 | Oskar, baretka in beležka | Natančen kritik | rogljiček |
| 1.5 | Pika, rojstnodnevna kapica | Navdušena slavljenka | torta |
| 2.1 | Brin, karirasta srajca | Zelo lačen in dobrodušen | burek |
| 2.2 | Maja, zelena očala | Organizirana učiteljica | pita |
| 2.3 | Nika, dva čopka | Razigrana | mafin |
| 2.4 | Tim, kapa s ščitnikom | Vedno se mu mudi | pica |
| 2.5 | Ela, rožnat trak | Rada raziskuje nove okuse | vafelj |
| 3.1 | Zala, slamnik z marjetico | Pozorna cvetličarka | štrudelj |
| 3.2 | Vinko, vijoličen metuljček | Šaljiv glasbenik | potica |
| 3.3 | Neža, pletena kapa | Prijazna in zmrzljiva | kakav |
| 3.4 | Jaka, mornarska čepica | Sproščen pripovedovalec | presta |
| 3.5 | Sara, kolesarska čelada | Hitra in odločna | sok |

V vrsti naj bo največ **6 oseb skupaj**, tudi pri šolski skupini. Stranke pridejo skozi vrata, se pomaknejo naprej, pogledajo izdelek, prevzamejo paket in odidejo. Naj se ne prekrivajo. Stranka lahko naroči več vrst izdelkov in več kosov iste vrste hkrati. Pri prvi stranki prikaži oblaček s sliko, imenom in količino vsakega izdelka. Pri več izdelkih sproti označuj pripravljene vrstice. Obraz pokaže prehod od nasmeha do blage zaskrbljenosti. Nihče ne kriči.

Vključi pet različnih dogodkov. Marica se spomni prejšnjega obiska. Oskar po pokušini oceni eno konkretno lastnost. Pika želi izbrane okraske in določeno število svečk. Maja z učenci odda skupno naročilo v več paketih. Brin želi več porcij. Vsak dogodek naj ima lasten potek, odziv in nagrado. Pred odklepom najljubšega izdelka gost izbere kaj dostopnega.

**Prodaja je en zaključen dogodek.** Pred plačilom primerjaj zahtevane in ponujene količine po vrstah, kakovost, posebne želje in embalažo. Pri napaki obdrži pravilne kose in prijazno povej, kaj manjka ali je odveč. Marica lahko reče »Še ena žemlja, prosim.« Ana lahko opomni »Čaj sem naročila brez limone.« Pika lahko pove »Na torti manjka svečka.« Za vsak ID naročila izpelji prodajo samo enkrat. Ob uspehu odstrani izdelke, prištej kovance, osveži cilj, shrani stanje in sprosti mesto. Animacija kovancev je samo prikaz. Če gost odide, očisti naročilo in sprosti uporabne izdelke.

## 8. Trideset dni z začetkom in koncem

Zgodba naj ima prepoznaven lok. Marica na začetku pomaga odpreti pekarno. Na koncu se vrne na praznovanje in naroči dva krofa, tako kot nekoč. Pred vsakim dnem pokaži glavni cilj, dve dodatni nalogi in morebitni novi recept. Po dnevu pokaži zaslužek, dosežene zvezdice, napredek in naslednji odklep. Prva zvezdica za glavni cilj odpre naslednji dan. Druga in tretja nagradita dodatna izziva. Ob ponovitvi ohrani najboljši rezultat. Neuspešen dan je mogoče takoj ponoviti.

Vsaka celica v zadnjem stolpcu spodnje preglednice opisuje šest zaporednih dni. Vsakemu dnevu določi merljive cilje, število gostov, sestavo naročil, posebni dogodek, meje za zvezdice in nagrado. Recept odkleni pred prvim naročilom zanj. Zagotovi vse nujne naprave in sestavine. Poglavje spremeni tudi način igranja.

| Dnevi in kraj | Videz | Zaporedje osrednjih nalog |
|---|---|---|
| 1–6 · Majhna pekarna | Vaški trg, koralna tenda, jutranje sonce | 1. Prodaj prvo žemljo. 2. Speci kruh. 3. Napolni vitrino s piškoti. 4. Postrezi Marici dva krofa. 5. Dodaj čaj. 6. Pripravi mešano naročilo brez napake. |
| 7–12 · Vaška tržnica | Zelena tenda, stojnice, zastavice | 7. Zvij rogljičke. 8. Speci mafine. 9. Pripravi jabolčni štrudelj. 10. Sestavi sadno pito. 11. Postrezi šolski skupini. 12. Postrezi kritiku rogljiček in čaj. |
| 13–18 · Zimski praznik | Sneg, lučke, smrečje, topel večer | 13. Zmešaj kakav. 14. Oblikuj preste. 15. Speci potico. 16. Obrni palačinke. 17. Sestavi praznične pakete. 18. Uskladi tople napitke in pecivo v polni vrsti. |
| 19–24 · Morska promenada | Modra tenda, jadrnice, limonovec | 19. Stisni sok. 20. Zloži sendviče. 21. Pripravi pico. 22. Zapeci vaflje. 23. Postrezi izletnikom v dveh valovih. 24. Pripravi malico za posadko. |
| 25–30 · Velika mestna pekarna | Medenina, mestni most, večerna svetloba | 25. Zvij burek. 26. Okrasi torto. 27. Nasiti Brina. 28. Izpolni Pikine želje. 29. Navduši kritika. 30. Priredi slovesno odprtje, postrezi znanim gostom in nazadnje Marici izroči dva krofa. |

Po 30. dnevu prikaži slavje, skupno število zvezdic od 90, kratek pregled vseh poglavij ter izbiro ponovitve in drugih načinov. Igralec naj nikoli ne potrebuje izbirne nadgradnje, popolnega rezultata ali denarja za osnovne sestavine, da bi lahko nadaljeval.

## 9. Načini igranja, trgovina in izzivi

| Način | Pravila |
|---|---|
| Zgodba | Vseh 30 dni, odklepanje, trgovina in največ tri zvezdice na dan. |
| Neskončni dan | Naročila prihajajo v vedno zahtevnejših valovih. Ponudi prostovoljen zaključek, povzetek in osebni rekord. |
| Brez časa | Stranke počakajo, dan nima časovne omejitve, pečica in druge naprave se pri idealnem rezultatu ustavijo. |
| Prosto pečenje | Vsi recepti, naprave in okraski so na voljo za ustvarjanje brez naročil. Ponudi čiščenje delovne površine. Ne spreminjaj zgodbenega napredka. |

Ponudi **lahko, srednjo in težko** stopnjo. Spreminjaj čas med prihodi, potrpljenje, zapletenost naročil, čas za odvzem iz pečice in količino namigov. Lahka stopnja naj dopušča učenje. V načinu Brez časa stranke vedno počakajo. Ohranita naj se doseg rok in velikost tarč.

- **Trgovina.** Prikaži ceno, trenutno stanje kovancev, stopnjo, učinek in razlog za zaklenjen nakup. Dodatne pečice omogočijo sočasno peko z ločenimi urami. Hitrejši mešalnik dejansko skrajša pripravo. Večja vitrina doda uporabna mesta. Robot **Drobtinček** na ukaz odnese pripravljen pladenj do proste police. Če je vitrina polna, počaka in pove, zakaj. Igralcu prepusti okraševanje in plačilo. Preizkusi nakup vsake nadgradnje in njeno delovanje po ponovnem zagonu.
- **Okraski in predpasnik.** Izbiraj med več različicami sten, tal, pulta, luči, rastlin, izveska in predpasnika. Ponudi predogled, potrditev in vrnitev na prejšnji videz. Predpasnik pokaži na pekovski lutki ali v predogledu igralca. Kupljene izbire se ohranijo tudi pri menjavi poglavja.
- **Vsaj 25 dosežkov.** Pripravi najmanj pet iz vsake skupine. Skupine so peka, strežba, posebni gostje, napredek in mini igre. Vsak dosežek ima ime, opis, merljiv pogoj, prikaz napredka ter enkratno obvestilo ob izpolnitvi. Vsak pogoj sproži v testu.
- **Pet različnih mini iger.** Pri lovljenju s skledo prestrezaj prave sestavine. Pri hitrem okraševanju čim natančneje posnemi vzorec. Pri oblikovanju prest sledi poti testa. Pri preizkusu spomina sestavi naročilo, ki se za hip prikaže in nato izgine. V izzivu z več pečicami pravočasno prestavljaj pladnje. Vsaka ima navodila, začetek, svoj nadzor, merilo uspeha, rezultat, ponovitev in izhod. Omogoči mirno vajo brez kazni. Ob vrnitvi v pekarno ohrani prejšnje stanje.

## 10. Shranjevanje in slovenščina

V brskalniku zagotovi **tri neodvisna mesta za shranjevanje**. Vsako pokaže dan, poglavje, zvezdice in kovance. Dodaj novo igro, nadaljevanje in potrjeno brisanje izbranega mesta. Shrani različico podatkov, nastavitve, vadnico, odklepe, nadgradnje, videz, dosežke, najboljše rezultate in stanje tekočega dne. Uporabi različne ključe tudi za različne projekte na istem izvoru GitHub Pages.

Samodejno shrani po vsaki prodaji, nakupu in koncu dneva ter ob premoru. Po ponovnem odprtju obnovi zadnje varno stanje brez izgube plačila ali podvojenih naročil. Preveri stare različice, poškodovan zapis, zavrnjen dostop in polno shrambo. Ob težavi ponudi obnovitev zadnje veljavne kopije ali jasno povej, da se igra trenutno ne shranjuje. Ne prepiši tiho obstoječe igre.

Vsa besedila, napake, namigi, meniji in spletna stran naj bodo v naravni slovenščini. Igralca tikaj. Uporabljaj kratke stavke. Preveri tudi sporočila, ki jih ustvari SDK. Oblike hrani za vsak izdelek posebej. Loči imenovalnik na seznamu od tožilnika v stavku in upoštevaj spol govorca.

- V testih preveri oblike »1 krof«, »2 krofa«, »3 krofi«, »4 krofi«, »5 krofov«.
- Naročilo se glasi »Prosim za tri krofe.« Drugi primeri so »Dve žemlji, prosim.«, »En čaj, prosim.« in »Manjkata dve svečki.«
- V razvojni različici na strani in v VR prikaži preizkus **č š ž Č Š Ž** ter »Že pečeš štrudelj?«. Preveri dejansko izrisane znake in prelome. Po potrebi priloži ustrezno lokalno pisavo z licenco in v nabor znakov za VR vključi šumnike.

## 11. Likovna smer in reference

Pred modeliranjem odpri slike iz mape `reference/`. Preglednica opisuje ključne podrobnosti vsake slike. Gre za konceptne slike. Ustvari prave prostorske modele, ločene premične dele in živo besedilo. Slik ne lepi na stene kot navidezno trgovino in jih ne priloži produkcijskemu paketu. Če do slik nimaš dostopa, sledi spodnjim opisom in to zabeleži. Zahteve za igranje, pravilna razporeditev gumbov in udobje imajo prednost pred ilustracijo.

| Slika | Kaj prenesi v igro |
|---|---|
| `01-prodaja.jpg` | Pogled izza pulta, vitrina levo, pladenj na sredini, blagajna desno. Obraz ostane viden ob oblačku. |
| `02-kuhinja.jpg` | Mešalnik, deska in pečica z velikim ročajem. Jasne silhuete in stanje pečice nad vrati. |
| `03-okrasitev.jpg` | Dve roki, vrtljiv podstavek, konica ob kremi, dostopne skodelice, škatla in Drobtinček. |
| `04-stranke.jpg` | Petnajst različnih pričesk, barv oblačil in obrazov. V igri dodaj celo telo, mimiko in hojo. |
| `05-izdelki.jpg` | Razločljive oblike 16 jedi, treh pijač in vrečke. Vrečka je embalaža. |
| `06-vadnica.jpg` | Povezava med osvetljenim gumbom, kratkim glagolskim navodilom in predmetom v prostoru. |
| `07-poglavja.jpg` | Poglavja od drugega do petega po vrsticah. Pult ostaja prepoznaven, pogled skozi okno, svetloba in dogodki se spreminjajo. |
| `08-prostor.jpg` | Razmerja med postajami in prost prehod za pultom. Dodaj dovolj talnih ciljev tudi pri prodaji in pijačah. |
| `09-knjiga.jpg` | Odprta knjiga na stojalu, izdelek in sestavine levo, koraki desno, rumeno poudarjen trenutni korak. Dodaj količine. |
| `10-zacetek.jpg` | Spletna stran s pročeljem, nasmejano žemljico, dvema kratkima navodiloma in enim velikim gumbom za vstop. |

Uporabi zaobljene oblike, les medene barve, vaniljeva ozadja `#FFF0D4`, turkizne naprave `#338D81`, koralne poudarke `#F36D54`, rumene gumbe za glavna dejanja `#FFD348` in temno besedilo `#07383A`. Pekarna naj bo svetla, vesela in prijazna tudi do mlajših. Izogni se strašljivim prizorom in nenadnim glasnim zvokom. Prepoznavni znak je nasmejana žemljica. Igra naj deluje živo z mežikanjem, odzivi rok, premiki testa in kratkimi animacijami. Plošče zasidraj v prostor, prepreči prekrivanje in ohrani pogled na delo. Rezultata ne sporočaj samo z barvo ali zvokom.

## 12. Zaporedje izvedbe in preverjanje

1. **Osnova in celotna prva prodaja.** Postavi SDK, vstop v XR, obe roki, odlaganje, trke, pečico, naročilo, napako in plačilo iz poglavja 2. Vključi minimalni prostor, testni naročili in osnovni zapis prodaje.
2. **Pekarna v merilu.** Dokončaj vse postaje, teleport, obrate, sedeče igranje, pomoč, vadnico, knjigo in prvi igralni dan.
3. **Vsa hrana in gostje.** Poveži 19 receptov, okraševanje, pijače, embalažo, 15 strank, vrsto in posebne dogodke.
4. **Celotna igra.** Poveži 30 dni, pet podob pekarne, trgovino, tri mesta za shranjevanje, vse načine, težavnosti, dosežke in mini igre.
5. **Končni pregled.** Izpopolni animacije, zvok, čitljivost, slovenščino in zmogljivost. Preveri produkcijski paket, postopek objave in dokumentacijo.

**Po vsakem večjem delu** izvedi `npm run typecheck`, `npm test` v enkratnem načinu in `npm run build`. Dodaj manjkajoče skripte. V emulatorju WebXR odigraj pravkar dodani del in ponovi vsaj eno prodajo. Preglej dejanske posnetke zaslona ter napake in opozorila v konzoli. Po popravku teste ponovi. V načrt zapiši rezultat. Vsak delujoč mejnik shrani z opisnim commitom in ga potisni na razvojno vejo. Ne pošiljaj znano pokvarjene različice ali začasnih datotek.

Za IWSDK preveri ukaze svoje različice. V podprtem okolju lahko uporabiš spodnji potek. Po ukazu za preverjanje stanja v emulatorju IWER **uporabi gumbe in premakni oba kontrolerja**. Nato zajemi sliko.

```sh
npx @iwsdk/cli dev up
npx @iwsdk/cli xr enter
npx @iwsdk/cli xr status
npx @iwsdk/cli browser screenshot --output-file artifacts/prodaja.png
npx @iwsdk/cli browser logs
```

Potrdi aktivno sejo XR in shrani različno poimenovane posnetke za posamezne prizore. Če emulator odpove, poskusi ugotoviti vzrok in ga odpraviti. Če ostane nedosegljiv, zapiši napako in prizadete preizkuse, izvedi dostopne teste ter posebej opiši pregled običajnega brskalnika. Posnetek iz običajnega brskalnika sam ne dokazuje delovanja VR.

### Obvezni samodejni preizkusi

- Preveri pravilne, napačne, delne, odvečne in ponovljene izdelke v naročilu, posebne želje, odhod stranke, preklic in zgornjo mejo vrste.
- Preveri točen zaslužek, hkratno potrditev, premalo kovancev, dvojni nakup, nakup najvišje stopnje in obnovo tik po plačilu.
- Preveri odklepe, zvezdice, vseh 25 ali več dosežkov, vseh 19 receptov, razlike med načini in ločenost treh shranjenih iger. Preveri premor, vrnitev po dveh sekundah in pravočasen ponovni prijem.
- **Za vsako težavnost začni z novo shranjeno igro in po vrsti preigraj vseh 30 dni.** Uporabi ista pravila kot igra. Simuliraj dovoljena dejanja, porabljen čas, čakanje na naprave, naročila in plačila. Test ne sme neposredno dodajati denarja, izdelkov, odklepov ali zvezdic. Vključi pot brez izbirnih nadgradenj, vmesno shranjevanje, ponovitev neuspešnega dne in pot do 90 zvezdic. V poročilu prikaži rezultate po dnevih in za vsako težavnost posebej. Ob neuspehu izpiši dan, seme in razlog. Ločeno poročaj o simulaciji in ročnem igranju.

### Zmogljivost in pregled na očalih

Cilj je stabilnih **72 FPS na Quest 3**. Pri 72 Hz imaš približno 13,9 ms na sliko. Ponovno uporabi geometrijo in materiale, združi statične dele, ponavljajoče modele izrisuj v skupinah, poenostavi trke, omeji prosojnost in dinamične sence. Besedilo posodobi ob spremembi. Po menjavi dneva odstrani stare poslušalce, objekte in porabljene vire.

Pripravi ponovljiv obremenitveni prizor s šestimi gosti, polno vitrino, več delujočimi pečicami, robotom in okrašeno torto. Na voljo naj bo lokalni prikaz časa izrisa, števila izrisnih klicev in trikotnikov. Če imaš očala, po ogrevanju meri vsaj pet minut, zapiši osveževanje, mediano, 95. percentil časa med slikami in izpuščene slike, če je meritev dostopna. Primerjaj začetek in konec preizkusa. **72 FPS lahko potrdiš samo z meritvijo na Quest 3.** Če naprave nimaš, cilj pusti označen kot nepreverjen.

Na koncu obišči vse postaje sede in stoje. Preveri roke, stik predmetov s podlago, vrata, višino pulta, dosegljivost orodij, odlaganje na rob, viden obraz stranke, čitljivost in vrnitev iz vseh menijev. Odpravi lebdenje, prehajanje skozi pult, napačne tarče, gumbe brez odziva, napise »kmalu« in slepe ulice.

## 13. GitHub Pages in predaja

- V `.github/workflows/` dodaj preverjanje zahtevkov za združitev v `main` in gradnjo z objavo ob potisku na `main`. V postopku namesti zaklenjene odvisnosti z `npm ci`, nato preveri tipe, teste in produkcijsko gradnjo. Za objavo uporabi `actions/configure-pages`, `actions/upload-pages-artifact` za `dist` in ločeno opravilo z `actions/deploy-pages` v okolju `github-pages`. Opravilo za objavo naj bo prek `needs` odvisno od uspešne gradnje in naj steče samo ob dogodku `push` na `main`. Pravici `pages: write` in `id-token: write` omeji na objavo. Preveri trenutno podprte različice akcij. Pri preverjanju zahtevka za združitev ne objavljaj strani.
- Za ta repozitorij nastavi Vite `base` na `/vesela-pekarna/`. Vse poti do pisav, ikon, prizorov, profilov, skript za Web Workers in datotek WASM naj upoštevajo to predpono. Lokalno postrezi vsebino gradnje prav pod to podpotjo. Z odpiranjem strani preveri tudi naknadno naložene vire, napačne tipe vsebin in napake 404.
- Odpri **pull request v `main` in ga pusti odprtega**. Če že obstaja za isto vejo, ga dopolni. Dodaj povzetek, posnetke dejanske igre, rezultate in omejitve. Ne združi ga in ne potiskaj neposredno na `main`. Objava nove različice sledi šele po združitvi. Če nimaš dostopa do oddaljenega repozitorija, pripravi lokalne commite in `PR.md` z besedilom zahtevka. Jasno označi, česa nisi mogel oddati ali preveriti.
- Napiši slovenski `README.md`. Pojasni zagon, krmiljenje, urejanje podatkov, testiranje, nastavitev Pages, dejansko delujoče funkcije, znane napake in nepreverjene dele. Dodaj **natanko 15 oštevilčenih preizkusov za lastnika očal**. Vsak naj vsebuje dejanje in pričakovani rezultat. Pokrij vstop v XR, vadnico, obe roki, sedeči doseg, teleport, obrate, padce, pečico, okraševanje, naročila, plačilo, šumnike, premor, obnovo shranjene igre in obremenitev polne pekarne.
- Pred zaključkom primerjaj vsako zahtevo z `NACRT.md`. Manjkajoče izvedljive dele dokončaj in ponovno preizkusi. V zadnjem odgovoru navedi vejo, zadnji commit, povezavo do dejansko odprtega zahtevka, opravljene teste in odprte omejitve. Ne poročaj o objavi, igranju ali meritvah brez dokaza.

### Uradne tehnične reference

Ob izvedbi preveri navodila za dejansko nameščene različice.

- [IWSDK in izvorna koda](https://github.com/meta-quest/immersive-web-sdk)
- [Postavitev projekta in ukazi IWSDK](https://iwsdk.dev/skill.md)
- [Emulator IWER](https://meta-quest.github.io/immersive-web-emulation-runtime/getting-started.html)
- [Vite in GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)
- [GitHub Pages in lastni postopki objave](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

**Začni zdaj.** Preveri repozitorij, pripravi načrt in izvedi prvo prodajo. Nadaljuj po mejnikih do končnega pregleda in odprtega zahtevka.
