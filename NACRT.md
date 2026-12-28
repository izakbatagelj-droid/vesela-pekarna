# NAČRT • Vesela pekarna

Števila, ki jih mora izpolniti končna igra: **19 izdelkov, 15 strank, 30 dni, 5 poglavij, 4 načini, 3 težavnosti, 5 posebnih dogodkov, 5 mini iger, najmanj 25 dosežkov (5 skupin po 5), 3 mesta za shranjevanje, 90 zvezdic, 15 preizkusov za lastnika očal.**

Oznake dokazov: **T** = samodejni test, **E** = aktivna seja WebXR v emulatorju IWER, **B** = običajen brskalnik, **O** = fizična očala. Kljukica pomeni, da je naloga izvedena in preverjena z navedenim dokazom. Ničesar ne označujem kot **O**, ker očal v tem okolju ni.

- Zadnji preverjeni commit: glej `STANJE.md`
- Trenutna naloga: preizkus na očalih po 15 korakih v README.md
- Ovire: ni fizičnih očal (meritve 72 FPS ostanejo nepreverjene)

## M1 · Osnova in prva prodaja

- [x] IWSDK + strogi TypeScript + Vite, `base: '/vesela-pekarna/'`, zaklepna datoteka (preverjanje: typecheck, build) — **dokaz:** typecheck, `tests/gradnja.test.ts`, gradnja
- [x] Emulator ni v produkcijskem paketu (T: pregled `dist/`) — **dokaz:** T: `gradnja.test.ts`, pregled `dist/assets`
- [x] Vstop v `immersive-vr`, obe roki, prijem, odlaganje, predaja med rokama (E) — **dokaz:** E: `marica`, `kruh`, `vadnica`
- [x] En predmet = en lastnik, stabilni ID-ji (T) — **dokaz:** T: `igra.test.ts` »predmet ima eno mesto«
- [x] Skleda, sestavine, mešalnik, delitev, oblikovanje (T, E) — **dokaz:** T: vsi recepti; E: `marica-mesanje-*.png`
- [x] Cvrenje, marmelada, sladkor, krof s svetlim obročem brez luknje (T, E) — **dokaz:** T, E: `marica-sladkor-*.png`
- [x] Marica: 2 krofa, delni pladenj, »Še en krof, prosim.«, dopolnitev, pakiranje, plačilo (T, E) — **dokaz:** T: »prva prodaja«; E: `marica` z desno in levo roko, `marica-se-en-*.png`
- [x] Dvojni pritisk, obe roki hkrati, ponovno nalaganje: samo eno plačilo (T, E) — **dokaz:** T, E: `marica` (hkraten in ponovljen pritisk, osvežitev strani)
- [x] Kruh od moke do pečice, zažgan hlebec, koš, nova peka (T, E) — **dokaz:** T, E: `kruh`, `kruh-zazgano.png`
- [x] Isti postopek z zamenjanima rokama (E) — **dokaz:** E: `marica leva`

## M2 · Pekarna v merilu

- [x] Prodaja, vitrina, blagajna, mešanje, testo, pečice, štedilnik, okraševanje, pijače, trgovina/shramba (B, E) — **dokaz:** E: `postaja-*.png`, `pogled-*.png`
- [x] Teleport na označena mesta, obrat 30° na odklon (E) — **dokaz:** E: `kruh`, `meniji`. Na željo naročnika je od 27. 12. 2026 privzeta prosta hoja s trki (T: `hoja.test.ts`, E: `hoja`)
- [x] Puščica in napis za vsak naslednji korak (T, E) — **dokaz:** T: `vodnik.test.ts` (igralec, ki sledi samo puščici, konča vseh 19 receptov in 30 dni); E: `puscica`
- [x] Umerjanje višine pulta, sede/stoje, ročna prilagoditev brez premika glave (T, E) — **dokaz:** E: `vadnica` (sede, 0,55 m), `sede-*.png`
- [x] Vrnitev s tal po 2 s, preklic ob prijemu, koš ničesar ne vrača (T, E) — **dokaz:** T: »s tal se vrne«; E: `kruh`
- [x] Premor, izguba fokusa in sledenja ustavijo uro (T, E) — **dokaz:** T: »premor ustavi uro«; E: `kruh` (Y), `vadnica` (izstop, izguba krmilnika)
- [x] Obroba najbližjega predmeta, odpuščanje pri prijemu, ločen žarek (E) — **dokaz:** E: `marica-se-en-*.png`
- [x] Vadnica s 3D-kontrolerjem, vsi gumbi, Preskoči, Ponovi, tabla »Kako igram?« (T, E) — **dokaz:** E: `vadnica`, `vadnica-*.png`
- [x] Knjiga receptov: listanje, pripenjanje, količine, trenutni korak, pogoji odklepa (T, E) — **dokaz:** E: `kruh`, `knjiga.png`, `pripeta-kartica.png`
- [x] Namig ob prvi uporabi vsake naprave, ločeno po mestih (T) — **dokaz:** koda `namigNaprave`, shranjeno v `profil.namigi` po mestih; E: videno v `vadnica`
- [x] Spletna stran: naslov, Začni igro, navodila, preverjanje XR, napake, ponovni vstop (B, E) — **dokaz:** B, E: `vadnica` (izstop in ponovni vstop), `docs/posnetki/stran.jpg`

## M3 · Vsa hrana in gostje

- [x] 19 receptov z lastnim modelom, ikono, ceno, odklepom, koraki (T: vsak recept od začetka do prodaje) — **dokaz:** T: »vsi recepti« (19/19 do prodaje); E: `recepti` (vse kretnje)
- [x] Surovo / Pečeno / Zažgano: videz, napis, simbol, zvok (T, E) — **dokaz:** T, E: `kruh-peceno.png`, `kruh-zazgano.png`
- [x] Prostoročno okraševanje torte, posip, sadje, svečke, vrtenje, razveljavitev, omejitev delcev, ohranitev (T, E) — **dokaz:** T: »okrasi«; E: `torta`
- [x] Vrečka in škatla z vsebino, ponovno odpiranje (T, E) — **dokaz:** T, E: `marica-paket-*.png`
- [x] Vitrina kaže natanko zalogo, omejena kapaciteta, rezervni pladenj (T, E) — **dokaz:** T, E: `sede-vitrina.png`
- [x] 15 strank s celim telesom, mimiko, hojo, pozdravom in spominom na obisk (T, E) — **dokaz:** T: `podatki.test.ts`, `liki.test.ts`; E: `poglavje-*.png`
- [x] Vrsta največ 6 oseb brez prekrivanja (T, E) — **dokaz:** T: »šolska skupina«; E: `obremenitev.png`
- [x] 5 posebnih dogodkov: Maričin spomin, Oskarjeva ocena, Pikina torta, Majina šola, Brinove porcije (T) — **dokaz:** T: `igra.test.ts` »naročila« in simulacija
- [x] Primerjava naročila po vrsti, količini, kakovosti, željah, embalaži; prijazen popravek (T) — **dokaz:** T: »naročila«

## M4 · Celotna igra

- [x] 30 dni z merljivim glavnim ciljem, dvema izzivoma, gosti, nagrado (T) — **dokaz:** T: `podatki.test.ts`, simulacija
- [x] 5 poglavij z lastno podobo in spremenjenim načinom igre (T, E) — **dokaz:** E: `poglavje-1..5.png`; T: simulacija
- [x] Uvod v dan, povzetek dneva, zaključno slavje po 30. dnevu (T, E) — **dokaz:** E: `svet`, `dan30-povzetek.png`, `slavje.png`
- [x] Načini: Zgodba, Neskončni dan, Brez časa, Prosto pečenje (T, E) — **dokaz:** T: »načini«; E: `svet`
- [x] Lahka, srednja, težka (T) — **dokaz:** T: »težavnost spremeni pravila«
- [x] Trgovina: pečice, mešalnik, vitrina, Drobtinček; delovanje po ponovnem zagonu (T, E) — **dokaz:** T: »trgovina in robot«; E: `svet`
- [x] Okraski: stene, tla, pult, luči, rastline, izvesek, predpasnik; predogled, potrditev, vrnitev (T, E) — **dokaz:** T, E: `svet`, `okraski-predogled.png`
- [x] Najmanj 25 dosežkov, vsak sprožen v testu (T) — **dokaz:** 30 dosežkov; T: »vsak dosežek se sproži natanko enkrat«
- [x] 5 mini iger z navodili, rezultatom, ponovitvijo, izhodom, mirno vajo (T, E) — **dokaz:** T: `minigre.test.ts` (67); E: `svet` odigra lovljenje, `mini` ostale štiri
- [x] 3 mesta za shranjevanje, različica, varnostna kopija, poškodovan zapis, polna shramba (T) — **dokaz:** T: `shramba.test.ts`; E: `svet` (polna shramba)
- [x] Simulacija 1.–30. dne: lahka, srednja, težka, brez nadgradenj, vmesno shranjevanje, ponovitev neuspeha, pot do 90 zvezdic (T) — **dokaz:** T: `simulacija.test.ts`, `npm run simulacija`

## M5 · Končni pregled

- [x] Slovnica: 1 krof, 2 krofa, 3 krofi, 4 krofi, 5 krofov; tožilnik v stavku; spol govorca (T) — **dokaz:** T: `podatki.test.ts` »slovnica«
- [x] Preizkus šumnikov na strani in v VR (B, E) — **dokaz:** B: `docs/posnetki/stran.jpg`, E: `zaslon-sumniki.png`
- [x] Zvok: različni učinki, glasba, ločeni glasnosti, izklop (T, B) — **dokaz:** T: `zvok.test.ts`; meritve `scripts/zvok-izris.mjs`. Učinkov in glasbe še ni poslušal nihče.
- [x] Posneti glasovi 15 gostov, naročila na glas, premikanje ust, zgodbice in ogovor s sprožilcem (T, E) — **dokaz:** T: `govor.test.ts`; E: `govor`. Naročnik je poslušal vzorec glasov, v igri na očalih še ne.
- [x] Cel 1. in 6. dan samo z gibi in gumbi krmilnikov (E) — **dokaz:** E: `dan 1`, `dan 6`
- [x] Obremenitveni prizor in prikaz časa, klicev, trikotnikov (E) — **dokaz:** E: `scripts/e2e/zmogljivost.mjs`, `obremenitev.png`
- [x] Workflowa za PR in objavo (pregled YAML, enaki ukazi lokalno) — **dokaz:** zagon »Preverjanje« na GitHubu uspešen; objava bo stekla šele po združitvi
- [x] Gradnja pod `/vesela-pekarna/` brez 404 (B) — **dokaz:** E: `svet` (28 zahtevkov, vsi z istega izvora, brez 404)
- [x] README s 15 preizkusi (pregled) — **dokaz:** pregled
- [x] Pregled 1: vizualna kakovost — **popravljeno:** nevtralnejše stene in les, mehkejše sence in lise, steklena vitrina, krof, piškot in rogljiček bliže referenci, siva svetloba prvega menija, prekrivanje tabel, živi detajli
- [x] Pregled 2: igralnost in VR — **popravljeno:** 63 tarč izven dosega, padec skozi polni pult, slepe ulice mini iger, pritisk na meni v svet, predaja med rokama, izguba testa ob odprtju knjige; **dokaz:** `tests/doseg.test.ts`, E: `meniji`, `mini`
- [x] Pregled 3: napake in zmogljivost — **popravljeno:** puščanje tekstur, klici 232 → 154, zatikanje pri torti, niz in dobro ime ob odhodu gosta, nedosegljiv dosežek; **dokaz:** `tests/nakljucje.test.ts`, `scripts/e2e/zmogljivost.mjs`
- [x] PR v `main`: izakbatagelj-droid/vesela-pekarna#1. Združitev in javno objavo je naročnik odobril 27. 12. 2026 po uspešnem preizkusu.
- [ ] 72 FPS na Quest 3 (O) – **nepreverljivo brez naprave**

## Igra v dvoje • veja `codex/igra-v-dvoje`

Izhodišče je `5a36e93` z dostavo s kombijem. Prva izdaja pokriva zgodbo s 30 dnevi, 19 izdelki in 15 gosti iz obstoječe igre.

- [x] Koda in povabilo, dva navidezna igralca in predaja krofa v aktivnih sejah IWER. Dokaz je `scripts/e2e/dvoje.mjs` z dvema ločenima kontekstoma.
- [x] Usklajene naprave, dostava in pravila za štiri roke. Sočasne ukaze preverja `tests/dvoje.test.ts`, razkladanje in eno plačilo pa `scripts/e2e/dvoje.mjs`.
- [x] Skupen dan, premor, povzetek, odklop, varna odložitev in vrnitev. Preverjeno z dvema aktivnima sejama IWER.
- [x] Meritev omrežja in risanja, simulacija skupnega dela in dokumentacija so v `STANJE.md` in `README.md`.
- [ ] Odprt osnutek PR. Integracija je pri pisanju v repozitorij vrnila HTTP 403, zato sta za predajo shranjena paket Git in `PR.md`.
- [ ] Ročni preizkus na dveh Quest 3, vključno s prijemom in stabilnostjo povezave.
