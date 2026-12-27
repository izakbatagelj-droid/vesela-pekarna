# Naloga: »Igraj skupaj« za dvoje očal

Delaš v repozitoriju `izakbatagelj-droid/vesela-pekarna`: slovenska VR-pekarna za Meta Quest 3 (WebXR, IWSDK 1.3, three, TypeScript strict, Vite). Igra za enega igralca je dokončana in objavljena na https://izakbatagelj-droid.github.io/vesela-pekarna/. Dodaj način za dva igralca. Enoigralska igra mora ostati nespremenjena.

## Kaj želi naročnik

Naročnik in njegov brat imata vsak svoja očala Quest 3. Oba v brskalniku na očalih odpreta isti link in:

1. na začetni strani pritisneta **»Igraj skupaj«**;
2. prvi izbere **»Odpri pekarno«** in dobi kratko kodo, drugi izbere **»Pridruži se«** in jo vpiše;
3. oba sta v isti pekarni, **se vidita, si mahata, si podajata stvari in skupaj igrata dneve**.

Brez računa, prijave, namestitve in plačljive storitve. Čim manj korakov.

## Preden začneš

- Preberi `CLAUDE.md` (veljajo tudi zate pravila o repozitoriju, kakovosti in poštenem poročanju), `README.md`, `ODLOCITVE.md`, `STANJE.md` in `ZELJE.md`. Če kje piše drugače kot tukaj, za to nalogo velja ta dokument.
- Začni iz najnovejšega `main`. Preveri, da ta že vsebuje dostavo s kombijem (`src/core/dobava.ts`). Če je ni, se ustavi in to povej naročniku.
- Delaj na svoji veji `codex/igra-v-dvoje`. Ne potiskaj na `main` ali na veje `claude/*`, ne potiskaj prisilno in ne združuj. Na koncu odpri osnutek zahtevka v `main`; potisk na `main` sam objavi igro.
- **Pizzerije in slaščičarne ne delaj.** Naročnik ju je ustavil.
- Vsa besedila v igri so slovenska in sodijo v `src/data/besedila.ts`. Koda uporablja slovenska imena; drži se sloga.

## Kako je igra zgrajena

- `src/core/igra.ts`, razred `Igra`: vsa pravila v čistem TypeScriptu brez three. Stanje dneva je `tek` (`Tek` v `src/core/stanje.ts`), napredek je `profil`. Stanje se spreminja le z javnimi ukazi (`vzemi`, `poloti`, `spusti`, `vzemiSestavino`, `delaj`, `placaj`, `naroci`, `odpakiraj` …) in s `posodobi(dt)`. Ukazi vrnejo `Izid`, posledice gredo v vrsto `dogodki`, ki jo prazni `preberiDogodke()`. `izvozi()` in `uvozi()` že znata cel posnetek stanja.
- Vsak predmet ima natanko eno `mesto`: `roka.leva`, `roka.desna`, mesto na pultu, `pekac:<id>/<i>`, `paket:<id>/<i>`, `prosto:…`, `tla`, `robot`.
- `src/vr/aplikacija.ts`: glavna zanka `slicica`, zasloni, dogodki v zvok in učinke, shranjevanje. `src/vr/interakcija.ts`: prijem in odlaganje. `src/vr/predmeti.ts`: prikaz predmetov. `src/vr/gostje.ts`: stranke. `src/vr/teleport.ts` in `hoja.ts`: gibanje in trki. `src/vr/plosce.ts`: gumbi v VR. `src/view/liki`: liki in rokavice. `src/stran`: spletna stran pred vstopom v VR.

**Glavna past:** koda povsod predpostavlja natanko dve roki. Tip `Roka` je `'leva' | 'desna'`, `rokaMesta()` v `predmeti.ts` pa vsako mesto, ki ni `roka.leva`, šteje za desno roko. Preglej vsako rabo `Roka`, `vRoki`, `'roka.` in `startsWith('roka`, preden dodaš drugega igralca.

## Predlagana zasnova

Od nje lahko odstopiš, če preizkus pokaže boljšo pot. Razlog zapiši v `ODLOCITVE.md`.

**Ena očala vodijo.** Igralec, ki odpre pekarno, je gostitelj. Samo pri njem teče `Igra.posodobi` in samo tam se izvajajo ukazi. Drugi pošlje ukaz, gostitelj ga preveri in izvede v vrstnem redu prihoda, nato razpošlje novo stanje. Tako se ista stvar ne more podvojiti, tudi če jo oba primeta hkrati: eden jo dobi, drugi dobi običajen »ni uspelo«.

**Roke drugega igralca.** Vsak ukaz, ki prejme roko, mora vedeti, čigava je. Predlog mest: gostitelj obdrži `roka.leva` in `roka.desna`, drugi dobi `roka2.leva` in `roka2.desna`. Stari shranjeni zapisi morajo delovati naprej. Predaja iz roke v roko že obstaja (`vzemi` predmeta iz druge roke), razširi jo na oba igralca.

**Povezava.** GitHub Pages je statičen, zato za srečanje očal potrebuješ zunanjo signalno storitev, podatki pa naj gredo neposredno prek WebRTC. Predlog: knjižnica PeerJS z njenim brezplačnim javnim strežnikom. Pred odločitvijo sam preveri trenutno dokumentacijo, omejitve in delovanje v Meta Quest Browserju. Naslov strežnika naj bo na enem mestu, da ga je mogoče zamenjati. Knjižnica se naloži šele ob »Igraj skupaj«, da enoigralska igra ostane brez omrežja.
- Koda: 4 številke, velike tipke, brez tipkovnice. Interni identifikator sobe naj ima predpono igre. Če je koda zasedena, tiho izberi drugo.
- Kodo pokaži in vpiši **na spletni strani pred vstopom v VR**, gostitelju pa jo pokaži še na tabli v pekarni. Podpri tudi link `?soba=1234`.
- V omrežje ne pošiljaj imen, e-pošte ali shranjenih iger drugega igralca. V dokumentaciji navedi, katera zunanja storitev se uporablja in kaj vidi.

**Dva tokova podatkov.**
- Lega glave in obeh rok ter stisk prstov: približno 20-krat na sekundo, nezanesljiv in neurejen kanal, glajenje pri prejemniku.
- Ukazi, dogodki in spremembe stanja: zanesljiv in urejen kanal. Ob vstopu celoten posnetek, nato samo spremembe, občasno preverjanje ujemanja in po potrebi nov posnetek.

**Odzivnost.** Drugi igralec mora predmet v roki videti takoj, ne šele po odgovoru. Prijem napovej lokalno in ga razveljavi, če ga gostitelj zavrne.

**Videz soigralca.** Prijazen lik v slogu igre in referenc v `reference/`: glava, zgornji del telesa s predpasnikom in rokavici, ki sledita pravim rokam. Predpasnik naj bo druge barve kot domač. Predmet v njegovi roki mora biti viden. Soigralec je ovira za hojo, a igralca ne sme ujeti v kot.

**Pravila skupne igre.**
- Uporablja se gostiteljev napredek, denar in shranjevanje. Shranjene igre drugega se ne sme dotakniti nič; preveri s testom.
- Zgodbeni dnevi z obstoječimi cilji. Težavnost za dva prilagodi šele, ko osnova deluje, in jo podpri s simulacijo.
- Premor, meni ali snete naprave enega igralca ne smejo tiho ustaviti drugega. Jasno pokaži, kdo je ustavil igro. Dan začne in konča gostitelj, povzetek vidita oba.
- Vadnica in mini igre v prvi različici ostanejo za enega; gumbe v skupni igri skrij ali onemogoči z razlago.
- Ob prekinitvi drugemu iz rok varno odloži predmete, 60 sekund omogoči vrnitev z isto kodo, gostitelj pa igra naprej. Če odide gostitelj, drugi dobi jasno sporočilo in pot nazaj na začetek.
- Različici igre se morata ujemati. Če se ne, naj oba dobita napis »Osveži stran«.

**Varnost v sobi.** Igralca sta morda v istem prostoru, igra pa ne pozna njunega medsebojnega položaja. Pred začetkom naj piše, naj stojita dovolj narazen in vsak v svojem varnem območju. Poravnave dveh prostorov ne dodajaj.

## Vrstni red

Po vsakem koraku zaženi preverjanja, naredi commit in push. Naslednjega ne začni, dokler prejšnji ne deluje. Delaš čez noč in naročnik ne odgovarja: razumne odločitve sprejmi sam in jih zapiši v `ODLOCITVE.md`. Če zmanjka časa, naj bo zadnji potisnjeni commit delujoč; bolje dokončana koraka 1 in 2 kot štirje napol.

1. **Najmanjši preizkus:** povezava s kodo, dva lika, ki se vidita in mahata, ter predaja enega krofa iz roke v roko. Potrdi ga z dvema emulatorjema, odpri osnutek zahtevka in nadaljuj.
2. Vsi ukazi in naprave za oba, sočasna uporaba, dostava s škatlami.
3. Cel dan za dva od naročila do povzetka, premor, prekinitev in vrnitev.
4. Uravnoteženje, videz, zvok soigralčevih dejanj, dokumentacija.

## Preverjanje

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run simulacija
npm run e2e
```

- Obstoječih testov ne briši, ne preskakuj in ne rahljaj. Celoten `e2e` traja dolgo.
- Dodaj teste pravil: hkraten prijem iste stvari, predaja med igralcema, dvojno plačilo, izguba povezave s polnimi rokami, uvoz starega zapisa, nedotaknjen zapis drugega igralca.
- Dodaj scenarij `scripts/e2e/dvoje.mjs`: dva ločena konteksta brskalnika, vsak s svojim emulatorjem IWER, povezana prek **lokalnega** signalnega strežnika. Odigrata prodajo dveh krofov s predajo med igralcema, nato prekinitev in vrnitev. Emulator in testni strežnik ne smeta priti v `dist/`.
- Izmeri zamudo in število podatkov na sekundo ter zmogljivost z `scripts/e2e/zmogljivost.mjs`. Drugi lik ne sme bistveno povečati števila klicev za izris.
- Loči teste kode, emulator in fizična očala. Povezave med dvema pravima očaloma, gladkosti in občutka predaje **ne moreš potrditi sam**; to napiši in pripravi kratek seznam za naročnika.
- Zjutraj naj naročnika čaka kratko poročilo v slovenščini: kaj deluje, kaj ni preizkušeno, povezava do zahtevka in koraki za preizkus na dveh očalih. Povej mu, da bo nova različica na linku šele, ko odobri združitev.

## Končano je, ko

- oba prideta v isto pekarno z linkom in kodo v manj kot minuti;
- se vidita, si podajata stvari in od začetka do povzetka odigrata cel dan;
- se noben predmet ali plačilo ne podvoji in prekinitev ne uniči napredka;
- enoigralska igra in vsi stari testi delujejo kot prej;
- so `README.md`, `ODLOCITVE.md`, `STANJE.md` in `ZELJE.md` posodobljeni in je odprt osnutek zahtevka v `main`.
