# NAČRT • Vesela pekarna

Števila, ki jih mora izpolniti končna igra: **19 izdelkov, 15 strank, 30 dni, 5 poglavij, 4 načini, 3 težavnosti, 5 posebnih dogodkov, 5 mini iger, najmanj 25 dosežkov (5 skupin po 5), 3 mesta za shranjevanje, 90 zvezdic, 15 preizkusov za lastnika očal.**

Oznake dokazov: **T** = samodejni test, **E** = aktivna seja WebXR v emulatorju IWER, **B** = običajen brskalnik, **O** = fizična očala. Kljukica pomeni, da je naloga izvedena in preverjena z navedenim dokazom. Ničesar ne označujem kot **O**, ker očal v tem okolju ni.

- Zadnji preverjeni commit: glej `STANJE.md`
- Trenutna naloga: M1
- Ovire: ni fizičnih očal (meritve 72 FPS ostanejo nepreverjene)

## M1 · Osnova in prva prodaja

- [ ] IWSDK + strogi TypeScript + Vite, `base: '/vesela-pekarna/'`, zaklepna datoteka (preverjanje: typecheck, build)
- [ ] Emulator ni v produkcijskem paketu (T: pregled `dist/`)
- [ ] Vstop v `immersive-vr`, obe roki, prijem, odlaganje, predaja med rokama (E)
- [ ] En predmet = en lastnik, stabilni ID-ji (T)
- [ ] Skleda, sestavine, mešalnik, delitev, oblikovanje (T, E)
- [ ] Cvrenje, marmelada, sladkor, krof s svetlim obročem brez luknje (T, E)
- [ ] Marica: 2 krofa, delni pladenj, »Še en krof, prosim.«, dopolnitev, pakiranje, plačilo (T, E)
- [ ] Dvojni pritisk, obe roki hkrati, ponovno nalaganje: samo eno plačilo (T, E)
- [ ] Kruh od moke do pečice, zažgan hlebec, koš, nova peka (T, E)
- [ ] Isti postopek z zamenjanima rokama (E)

## M2 · Pekarna v merilu

- [ ] Prodaja, vitrina, blagajna, mešanje, testo, pečice, štedilnik, okraševanje, pijače, trgovina/shramba (B, E)
- [ ] Teleport na označena mesta, obrat 30° na odklon, brez drsenja (E)
- [ ] Umerjanje višine pulta, sede/stoje, ročna prilagoditev brez premika glave (T, E)
- [ ] Vrnitev s tal po 2 s, preklic ob prijemu, koš ničesar ne vrača (T, E)
- [ ] Premor, izguba fokusa in sledenja ustavijo uro (T, E)
- [ ] Obroba najbližjega predmeta, odpuščanje pri prijemu, ločen žarek (E)
- [ ] Vadnica s 3D-kontrolerjem, vsi gumbi, Preskoči, Ponovi, tabla »Kako igram?« (T, E)
- [ ] Knjiga receptov: listanje, pripenjanje, količine, trenutni korak, pogoji odklepa (T, E)
- [ ] Namig ob prvi uporabi vsake naprave, ločeno po mestih (T)
- [ ] Spletna stran: naslov, Začni igro, navodila, preverjanje XR, napake, ponovni vstop (B, E)

## M3 · Vsa hrana in gostje

- [ ] 19 receptov z lastnim modelom, ikono, ceno, odklepom, koraki (T: vsak recept od začetka do prodaje)
- [ ] Surovo / Pečeno / Zažgano: videz, napis, simbol, zvok (T, E)
- [ ] Prostoročno okraševanje torte, posip, sadje, svečke, vrtenje, razveljavitev, omejitev delcev, ohranitev (T, E)
- [ ] Vrečka in škatla z vsebino, ponovno odpiranje (T, E)
- [ ] Vitrina kaže natanko zalogo, omejena kapaciteta, rezervni pladenj (T, E)
- [ ] 15 strank s celim telesom, mimiko, hojo, pozdravom in spominom na obisk (T, E)
- [ ] Vrsta največ 6 oseb brez prekrivanja (T, E)
- [ ] 5 posebnih dogodkov: Maričin spomin, Oskarjeva ocena, Pikina torta, Majina šola, Brinove porcije (T)
- [ ] Primerjava naročila po vrsti, količini, kakovosti, željah, embalaži; prijazen popravek (T)

## M4 · Celotna igra

- [ ] 30 dni z merljivim glavnim ciljem, dvema izzivoma, gosti, nagrado (T)
- [ ] 5 poglavij z lastno podobo in spremenjenim načinom igre (T, E)
- [ ] Uvod v dan, povzetek dneva, zaključno slavje po 30. dnevu (T, E)
- [ ] Načini: Zgodba, Neskončni dan, Brez časa, Prosto pečenje (T, E)
- [ ] Lahka, srednja, težka (T)
- [ ] Trgovina: pečice, mešalnik, vitrina, Drobtinček; delovanje po ponovnem zagonu (T, E)
- [ ] Okraski: stene, tla, pult, luči, rastline, izvesek, predpasnik; predogled, potrditev, vrnitev (T, E)
- [ ] Najmanj 25 dosežkov, vsak sprožen v testu (T)
- [ ] 5 mini iger z navodili, rezultatom, ponovitvijo, izhodom, mirno vajo (T, E)
- [ ] 3 mesta za shranjevanje, različica, varnostna kopija, poškodovan zapis, polna shramba (T)
- [ ] Simulacija 1.–30. dne: lahka, srednja, težka, brez nadgradenj, vmesno shranjevanje, ponovitev neuspeha, pot do 90 zvezdic (T)

## M5 · Končni pregled

- [ ] Slovnica: 1 krof, 2 krofa, 3 krofi, 4 krofi, 5 krofov; tožilnik v stavku; spol govorca (T)
- [ ] Preizkus šumnikov na strani in v VR (B, E)
- [ ] Zvok: različni učinki, glasba, ločeni glasnosti, izklop (T, B)
- [ ] Obremenitveni prizor in prikaz časa, klicev, trikotnikov (E)
- [ ] Workflowa za PR in objavo (pregled YAML, enaki ukazi lokalno)
- [ ] Gradnja pod `/vesela-pekarna/` brez 404 (B)
- [ ] README s 15 preizkusi (pregled)
- [ ] Pregled 1: vizualna kakovost
- [ ] Pregled 2: igralnost in VR
- [ ] Pregled 3: napake in zmogljivost
- [ ] PR v `main`, odprt in nezdružen
- [ ] 72 FPS na Quest 3 (O) – **nepreverljivo brez naprave**
