# Vesela pekarna

Slovenska pekarna v navidezni resničnosti za brskalnik na očalih **Meta Quest 3**. Zamesiš testo, ga razvaljaš, zviješ in spečeš, nato gostu izročiš topel zavitek. Začneš s prvo žemljo in po 30 dneh odpreš veliko mestno pekarno.

![Prodaja v aktivni seji WebXR (emulator)](docs/posnetki/prodaja.jpg)

Slika je posnetek dejanske igre v emulatorju IWER. Konceptne reference so v mapi [`reference/`](reference/).

## Kaj je v igri

- **19 izdelkov** z lastnim receptom, modelom v vseh vmesnih korakih, ceno in dnevom odklepa.
- **15 gostov** s celim telesom, mimiko, hojo, značajem in spominom na prejšnji obisk.
- **30 dni v petih poglavjih**: vaški trg, tržnica, zimski praznik, morska promenada, mesto. Vsako poglavje doda svoje pravilo.
- **Pet posebnih dogodkov**: Maričin spomin, Oskarjeva ocena, Pikina torta, šolska skupina, trije krogi za Brina.
- **Štirje načini** (Zgodba, Neskončni dan, Brez časa, Prosto pečenje) in **tri težavnosti**.
- **Trgovina, okraski, 30 dosežkov, pet mini iger**, robot Drobtinček in tri ločena mesta za shranjevanje.
- **Dobava sestavin (zgodba).** Zjutraj v naročilnici izbereš sestavine, kombi jih pripelje pred vrata, ti pa škatle odneseš na mizo ob vratih in jih odpakiraš. Ura steče šele, ko je pekarna odprta. Posode se med peko praznijo: rumen znak pomeni malo, rdeč prazno. Sredi dneva naročiš na tablici ob mizi. Nujnih sestavin nikoli ne zmanjka zaradi denarja: razliko plača Marica. Izklop: Nastavitve → »Dobava: ne«.
- **Odlaganje kamor koli.** Skodelico, sestavino, orodje ali izdelek lahko pustiš na pultu, mizici, stolu, klopi ali okenski polici. Rumen krog pokaže, kam bo stvar šla.
- Gumb **Poglej demo** na začetni strani predvaja kratek predstavitveni video z zvokom.
- Rumena puščica z napisom te vsako novo stvar nauči prvič: katero sestavino vzeti, kam jo dati, kaj odpreti. Ko jo enkrat opraviš, puščice zanjo ni več. Vrne se, če dolgo ne napreduješ ali pritisneš A. Izklopiš jo v nastavitvah.
- Gostje govorijo slovensko: naročijo na glas, se zahvalijo in med čakanjem povejo zgodbico. Usta sledijo glasu. S prazno roko pokaži na gosta pri pultu in pritisni sprožilec, da ti pove zgodbico. Če še govori, počakaj, da konča.
- Vsi modeli, zvočni učinki in glasba nastanejo v kodi, posneti so le glasovi gostov. Enoigralski način uporablja vire s strani igre.

## Igra v dvoje

[Predaja krofa v dveh sejah WebXR](docs/posnetki/dvoje-predaja.jpg) · [Skupni povzetek](docs/posnetki/dvoje-povzetek.jpg) · [Soigralec](docs/posnetki/dvoje-soigralec.jpg)

1. Na obeh očalih odpri isti naslov igre v brskalniku Meta Quest. Izberita **Igraj skupaj**. V istem prostoru stojta dovolj narazen in vsak v svojem varnem območju.
2. Prvi izbere **Odpri pekarno**. Drugemu pove štirimestno kodo ali pošlje povezavo s `?soba=1234`. Drugi izbere **Pridruži se** in vnese kodo z velikimi tipkami.
3. Na obeh očalih izberita **Vstopi v pekarno**. Gostitelj izbere svoje mesto za shranjevanje in zgodbeni dan. Gost se lahko pridruži tudi sredi dneva. Predmet, ki ga drži soigralec, primeš s stranskim gumbom kot predmet na pultu.
4. Gostitelj začne in zaključi dan. Napredek in kovanci se beležijo pri gostitelju. Tudi soigralec lahko v igri izbere nadgradnjo ali okras. Če gost izgubi povezavo, se njegova predmeta varno odložita in v eni minuti se lahko vrne z isto kodo. Med gostovim lokalnim premorom gostitelj lahko igra naprej. Kadar gostitelj ustavi igro, to vidi tudi gost.

### Povezava in zasebnost

- Skupna igra uporablja brezplačni [PeerServer Cloud](https://peerjs.com/server/cloud) na `0.peerjs.com` za srečanje očal. Signalni strežnik prejme identifikator sobe, naključni ID gosta, naslov IP in signalne podatke, potrebne za WebRTC. Nastavitev strežnika je v `src/skupaj/soba.ts`.
- Brskalnik potrebuje WebRTC. PeerJS privzeto uporablja Google STUN in ponuja javna posrednika TURN PeerJS. STUN pomaga odkriti dosegljivi naslov IP, TURN pa lahko posreduje šifriran promet med očaloma, kadar neposredna povezava odpove. Dosegljivost je odvisna od omrežja in javnih storitev. [Dokumentacija PeerJS](https://peerjs.com/docs/)
- Namestitev in račun za igranje nista potrebna. Po povezavi očali izmenjujeta poze, dejanja in gostiteljevo igralno stanje. Gostova shranjena igra, kontaktni podatki in mikrofon se ne uporabljajo. Kodo deli z osebo, s katero želiš igrati.
- Na voljo je zgodba. Vadnica, mini igre in drugi načini so dostopni iz enoigralskega menija.

### Kratek preizkus na dveh Quest 3

- Vpišita kodo povabila z velikimi gumbi, vstopita in si pomahajta. Preverita, koliko časa mine od klika **Igraj skupaj** do trenutka, ko se vidita.
- Skupaj dvignita isti predmet s pulta. Nato si ga podajta iz roke v roko in preverita, da je vsakič v eni roki. Poskusita tudi s škatlo za dostavo.
- Zaključita zgodbeni dan. Poskusita hkrati potrditi isto prodajo in primerjajta zaslužek ter povzetek.
- Med igro naj gost odpre premor in nato zapusti sobo s predmetom v roki. Gostitelj naj preveri uro in odloženi predmet. Gost naj se vrne v eni minuti in po izhodu preveri svojo prej shranjeno igro.
- Ponovita na dveh različnih omrežjih. Zapišita morebitne prekinitve, zamik rok in občutek pri predaji skozi očala.

## Krmiljenje

| Vhod | Kaj naredi |
|---|---|
| Stranski gumb (levi ali desni) | Drži za prijem, spusti za odlaganje |
| Sprožilec (levi ali desni) | Izbere, zažene napravo, zapre paket, nanaša kremo, s prazno roko ogovori gosta pri pultu |
| Leva palica | Hoja v smeri pogleda; skozi pulte, stene in goste ne gre. V **Nastavitvah → Premik: skok** jo zamenja teleport na označena mesta |
| Desna palica levo ali desno | En obrat za 30° |
| A | Pomoč za trenutno opravilo |
| B | Razveljavi zadnji okras ali zadnjo sestavino |
| X | Knjiga receptov |
| Y | Premor |

Za gnetenje, oblikovanje, zvijanje in podobno samo premikaš dlan po testu. Orodje primeš in z njim narediš gib. Rumeni gumb blagajne lahko tudi potisneš z dlanjo.

## Zagon na računalniku

Potrebuješ Node.js 22.12 ali novejši.

```bash
npm ci
```

```bash
npm run dev
```

Stran je na `http://127.0.0.1:8081/vesela-pekarna/`. Z `npm run dev:iwsdk` zaženeš še razvojna orodja in emulator IWSDK (ob prvem zagonu preneseta svoj brskalnik). V običajnem brskalniku brez očal gumb »Poglej pekarno« odpre pogled v prostor.

Uporabni dodatki k naslovu: `?razvoj` pokaže preizkus šumnikov, `?meritev` tablo z meritvami, `?obremenitev` ponovljiv prizor s šestimi gosti, polno vitrino, tremi pečicami, robotom in okrašeno torto.

## Takoj na očala, brez objave

Računalnik in očala naj bosta v istem omrežju Wi-Fi.

```bash
npm run ocala
```

Ukaz zgradi igro in izpiše naslov, na primer `https://192.168.1.20:8443/vesela-pekarna/`. Odpri ga v brskalniku na očalih. Ker je potrdilo narejeno na tvojem računalniku, brskalnik enkrat opozori: izberi **Advanced → Proceed**. Če se stran ne odpre, v požarnem zidu dovoli Node.js za zasebno omrežje. To pot sem preveril le do odgovora strežnika, na očalih še ne.

## Preverjanje

| Ukaz | Kaj preveri |
|---|---|
| `npm run typecheck` | Strogi TypeScript |
| `npm test` | Pravila, podatke, slovnico, shranjevanje, zvok, govor gostov, mini igre in simulacijo 30 dni |
| `npm run build` | Produkcijsko gradnjo v `dist/` |
| `npm run simulacija` | Izpiše rezultate po dnevih za vse tri težavnosti (`-- tezka` za eno) |
| `npm run simulacija -- --dvoje` | Istih 30 dni z menjavo štirih rok in predajo pri strežbi |
| `node scripts/e2e/dvoje.mjs` | Po gradnji poveže dva konteksta IWER prek lokalnega PeerServerja |
| `node scripts/e2e/zmogljivost.mjs --dvoje` | Po gradnji izmeri dodani izris in omrežni promet za dve seji |
| `npm run e2e` | Po gradnji odigra scenarije v aktivni seji WebXR z emulatorjem IWER, tudi cel 1. in 6. dan ter govor gostov (18 zagonov, v počasnem programskem izrisu lahko trajajo več kot uro; `-- marica` za izbranega) |

Zadnji rezultati so v [STANJE.md](STANJE.md), odločitve v [ODLOCITVE.md](ODLOCITVE.md), načrt z dokazi v [NACRT.md](NACRT.md).

## Urejanje vsebine

| Datoteka | Vsebina |
|---|---|
| `src/data/pogovori.ts` | Zgodbice gostov. Posnetki so v `public/glas`, njihovo kazalo v `src/data/posnetki.json`. Če stavek spremeniš, se izpiše, gost pa ga izpusti ali zamrmra, dokler ga ne posnameš znova. `scripts/glasovi` pripravi seznam in razreže posnetke, govor ustvariš posebej v ElevenLabs |
| `src/data/besedila.ts` | Skoraj vsi stavki, napisi in namigi zunaj drugih podatkovnih datotek |
| `src/data/izdelki.ts`, `recepti.ts` | Oblike besed, cene, dnevi odklepa, sestavine in koraki |
| `src/data/stranke.ts` | Značaj, potrpljenje in stavki gostov (tudi ti so posneti) |
| `src/data/dnevi.ts`, `poglavja.ts` | Zgodba, cilji, gostje in naročila |
| `src/data/nadgradnje.ts`, `dosezki.ts` | Trgovina, cene videza, dosežki |
| `src/data/postavitev.ts` | Tloris, mesta predmetov, talni cilji |
| `src/core/tezavnost.ts` | Časi, potrpljenje in omejitve po težavnosti |

Testi preverijo enoličnost ID-jev, povezave med datotekami in to, da je vsak dan izvedljiv. Opozorijo tudi, če po spremembi naročil, zgodbic ali glavnih stavkov manjka posnetek. Zgradba kode je opisana v [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md). Po spremembi likov poženi `node scripts/speci-like.mjs`.

## Objava na GitHub Pages

1. V repozitoriju odpri **Settings → Pages** in pri **Source** izberi **GitHub Actions**. Za zasebni osebni repozitorij potrebuješ ustrezen plačljivi načrt.
2. Združi zahtevek v `main`. Postopek `objava.yml` preveri tipe, teste in gradnjo ter nato objavi `dist/`.
3. Igra bo na `https://izakbatagelj-droid.github.io/vesela-pekarna/`.

Zahtevek za združitev sproži samo preverjanje, objave ne.

## Kaj ni preverjeno in znane omejitve

- **Igra ni bila preizkušena na fizičnih očalih.** Cilj 72 slik na sekundo je zato nepreverjen, prav tako občutek prijema, tresljaji, berljivost skozi leče in glasnost.
- Naročnik je poslušal vzorec vseh 15 glasov in mu je všeč. Učinkov, glasbe in govora v sami igri še ni poslušal nihče; zvoki so le izmerjeni (glasnost, kliki, podobnost).
- Usta v emulatorju sledijo posnetku. Kako prepričljivo je to na očalih, še ni preverjeno.
- Pri redkejših napakah na pladnju gost pove le splošno pripombo (»Še nekaj manjka, prosim.«, »Nekaj je odveč.«), podrobnost pa piše v oblačku.
- Čas nalaganja na očalih ni izmerjen. V oblačnem brskalniku s programskim izrisom traja 10–25 sekund.
- Simulirani igralec se ne zmoti. Da simulacija doseže vse zvezdice, še ne pomeni, da je težavnost za ljudi prav uglašena.
- Sledenje rokam brez kontrolerjev ni podprto.

## 15 preizkusov za lastnika očal

1. **Vstop.** Odpri stran v brskalniku na očalih in pritisni »Začni igro«. Pričakovano: brskalnik vpraša za dovoljenje, nato stojiš za pultom in pred tabo je izbira igre.
2. **Vadnica.** Izberi »Nova igra« in lahko stopnjo. Sledi tabli in vmes namenoma pritisni napačen gumb. Pričakovano: vaja napreduje samo ob pravilnem dejanju, osvetljen je le pravi gumb.
3. **Obe roki.** Pri mešanju z levo in desno izmenično dodajaj sestavine, nato krof iz ene roke primi z drugo. Pričakovano: obe roki delujeta enako, krof je vedno le v eni.
4. **Doseg sede.** Sedi, v nastavitvah izberi »Sedim« in »Umeri višino«. Obišči vsa mesta. Pričakovano: vse na delovnem mestu dosežeš brez vstajanja in sklanjanja.
5. **Hoja in teleport.** Z levo palico pojdi okoli prodajnega pulta med goste in nazaj. Nato v nastavitvah izberi »Premik: skok«, pomeri v krog in spusti palico. Pričakovano: v ovire ne prideš in ne postane ti slabo; pri skoku se premakneš enkrat.
6. **Obrat.** Desno palico nagni in zadrži. Pričakovano: natanko en obrat za 30°, naslednji šele po vrnitvi palice v sredino.
7. **Padec.** Žemljo spusti na tla, drugo poberi pred iztekom dveh sekund. Pričakovano: prva se po dveh sekundah vrne na varno mesto, druga ostane v roki.
8. **Pečica.** Speci kruh in ga enkrat pusti predolgo. Pričakovano: jasno ločiš »Surovo«, »Pečeno« in »Zažgano« po napisu, videzu in zvoku. Zažgan kruh gre v koš.
9. **Okraševanje.** V prostem pečenju pripravi torto. Z eno roko vrti stojalo, z drugo drži sprožilec na vrečki s kremo. Pričakovano: krema sledi konici, B odstrani zadnji okras.
10. **Naročilo.** Poslušaj naročilo za dva krofa, na pladenj položi enega in počakaj. Nato s prazno roko pokaži na gosta in pritisni sprožilec. Pričakovano: gost naroči na glas in premika usta, reče »Še en krof, prosim.«, prvi krof ostane, ob ogovoru pa pove zgodbico.
11. **Plačilo.** Popolno naročilo potrdi z zelo hitrim dvojnim pritiskom z obema rokama. Pričakovano: kovanci se prištejejo enkrat, na vrsto pride naslednji gost.
12. **Šumniki.** V nastavitvah odpri preizkus črk. Pričakovano: č, š, ž, Č, Š, Ž in »Že pečeš štrudelj?« so ostri in pravilni.
13. **Premor.** Med peko pritisni Y, nato še gumb Meta in snemi očala. Pričakovano: ura, peka in potrpljenje stojijo, nadaljuješ brez časovnega preskoka.
14. **Obnova.** Takoj po plačilu osveži stran in nadaljuj. Pričakovano: dan, kovanci in naročila so enaki, plačilo ni podvojeno.
15. **Obremenitev.** Naslovu dodaj `?obremenitev`, počakaj minuto in pet minut glej po prostoru. Pričakovano: gibanje je tekoče. Zapiši vrednosti s table (mediana, 95. percentil) na začetku in koncu.

## Licence

Pisavi Baloo 2 in Caprasimo sta pod licenco SIL OFL 1.1 ([besedili](public/licence/)). Igra uporablja Meta Immersive Web SDK in three.js. Glasovi gostov so ustvarjeni z umetno inteligenco [ElevenLabs](https://elevenlabs.io) na brezplačnem računu: pred objavo ali kakršno koli komercialno rabo preveri njihove pogoje (navedba vira, nekomercialna raba).
