# Stanje projekta

- **Veja:** `claude/jolly-edison-n4mzng`
- **Zahtevek:** [izakbatagelj-droid/vesela-pekarna#3](https://github.com/izakbatagelj-droid/vesela-pekarna/pull/3), združitev po uspešnih preizkusih je naročnik odobril 27. 12. 2026
- **Zadnji v celoti preverjeni commit igre:** `53744e1` (poznejši commiti spreminjajo samo preizkuse in dokumente)

## Zadnji rezultati

| Preverjanje | Rezultat |
|---|---|
| `npm run typecheck` | uspe |
| `npm test` | 286 od 286 |
| `npm run build` | uspe, `dist/` brez emulatorja in referenc |
| `npm run simulacija` | lahka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 3765, dosežkov 22; srednja: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 3971, dosežkov 22; tezka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4416, dosežkov 22 |
| `npm run e2e` | vsi scenariji uspejo, 0 napak konzole (opomba spodaj) |
| Preverjanje na GitHubu | uspešno |
| Fizična očala Quest 3 | naročnik in Jakob sta igrala prejšnjo različico; dostave, novih prijemov in odlaganja še ne; 72 FPS ni izmerjenih |

Nabor je tekel na treh zaporednih gradnjah. Na končni so bili ponovljeni `dan 6`, `govor`, `stran` in `kruh`. Na predzadnji (`533784f`, brez spremembe glasnosti) so uspeli `dan 1`, `marica` z obema rokama, `odlaganje`, `dve-roki`, `dobava`, `torta`, `vadnica`, `recepti` in `puscica`. `meniji`, `svet`, `mini`, `hoja` in `zmogljivost` so uspeli na `d899b9e`; poznejši popravek prijema iz druge roke in glasnosti jih ne zadeva. V 6. dnevu je preizkusni igralec postregel 5 od 6 gostov (2 zvezdici).

Emulatorski scenariji tečejo v aktivni seji `immersive-vr` (IWER) nad produkcijsko gradnjo zgornjega commita. Nekateri scenariji začnejo s pripravljenim stanjem; igranje poteka z gibi in gumbi.

| Scenarij | Kaj odigra z gibi in gumbi krmilnikov |
|---|---|
| `dan` (1, 6) | cel 1. dan od nove igre do uvoda v 2. dan in cel 6. dan z mešanimi naročili, cvrenjem, čajem in vrečkami; preizkus ne kliče pravil |
| `govor` | naročilo na glas, usta ob posnetku, zgodbica, ogovor s sprožilcem, premor |
| `marica` (desna, leva) | 2 krofa, manjkajoči kos, vrečka, hkraten in dvojen pritisk, ponovno nalaganje |
| `kruh` | peka, zažgano, koš, nova peka, padec, predaja, obrat, premor, pomoč, knjiga |
| `vadnica` | sede: cela vadnica, napačni gumbi, prva žemlja, izstop in ponovni vstop, izguba krmilnika |
| `torta` | biskvit, krema z vrtenjem stojala, sadje, svečka, posip, razveljavitev, obnova, tri pijače |
| `recepti` | vse ročne kretnje 11 receptov (testo in peka pripravljena z razvojnim ukazom) |
| `svet` | nakupi, okraski, robot, vsi načini, mini igra, 30. dan in slavje, polna shramba, omrežje |
| `meniji` | vsak gumb zaslonov (od 30 dni vzorec) in pot nazaj |
| `mini` | preostale štiri mini igre do rezultata |
| `hoja`, `puscica` | hoja do vseh postaj, trki, prag; puščica, ki vsako stvar pokaže samo prvič |
| `dobava` | naročilo, kombi, nošenje in odpakiranje škatel, odprtje pekarne |
| `odlaganje` | predmeti na poljubnih ravnih površinah |
| `dve-roki` | sosednja krofa z obema rokama: 12 parov v cvrtniku, 30 na deski |
| `stran` | začetna stran brez očal, na telefonu in z emulatorjem |

## Prestani dnevi po težavnosti

Simulacija ne uporablja nadgradenj, kliče le javne ukaze in ne dodaja denarja, izdelkov ali zvezdic. Testi posebej preverijo še vmesno shranjevanje, ponovitev neuspelega dne, pot z nakupi in igralce, ki se motijo.

| Dan | lahka: ★ / poskusi / gostje / odšli / zaslužek | srednja | težka |
|---:|---|---|---|
| 1 | 3 / 1 / 4 / 0 / 24 | 3 / 1 / 5 / 0 / 28 | 3 / 1 / 6 / 0 / 32 |
| 2 | 3 / 1 / 5 / 0 / 40 | 3 / 1 / 6 / 0 / 52 | 3 / 1 / 7 / 0 / 59 |
| 3 | 3 / 1 / 5 / 0 / 30 | 3 / 1 / 6 / 0 / 35 | 3 / 1 / 7 / 0 / 53 |
| 4 | 3 / 1 / 5 / 0 / 47 | 3 / 1 / 6 / 0 / 57 | 3 / 1 / 7 / 0 / 73 |
| 5 | 3 / 1 / 5 / 0 / 40 | 3 / 1 / 6 / 0 / 49 | 3 / 1 / 7 / 0 / 66 |
| 6 | 3 / 1 / 5 / 0 / 57 | 3 / 1 / 6 / 0 / 60 | 3 / 1 / 7 / 0 / 71 |
| 7 | 3 / 1 / 5 / 0 / 63 | 3 / 1 / 6 / 0 / 74 | 3 / 1 / 7 / 0 / 88 |
| 8 | 3 / 1 / 5 / 0 / 63 | 3 / 1 / 6 / 0 / 66 | 3 / 1 / 7 / 0 / 71 |
| 9 | 3 / 1 / 5 / 0 / 75 | 3 / 1 / 6 / 0 / 78 | 3 / 1 / 7 / 0 / 92 |
| 10 | 3 / 1 / 5 / 0 / 90 | 3 / 1 / 6 / 0 / 98 | 3 / 1 / 7 / 0 / 105 |
| 11 | 3 / 1 / 5 / 0 / 89 | 3 / 1 / 6 / 0 / 97 | 3 / 1 / 7 / 0 / 115 |
| 12 | 3 / 1 / 5 / 0 / 78 | 3 / 1 / 6 / 0 / 87 | 3 / 1 / 7 / 0 / 95 |
| 13 | 3 / 1 / 5 / 0 / 54 | 3 / 1 / 6 / 0 / 59 | 3 / 1 / 7 / 0 / 79 |
| 14 | 3 / 1 / 5 / 0 / 51 | 3 / 1 / 6 / 0 / 66 | 3 / 1 / 7 / 0 / 85 |
| 15 | 3 / 1 / 5 / 0 / 78 | 3 / 1 / 6 / 0 / 79 | 3 / 1 / 7 / 0 / 108 |
| 16 | 3 / 1 / 5 / 0 / 62 | 3 / 1 / 6 / 0 / 72 | 3 / 1 / 7 / 0 / 92 |
| 17 | 3 / 1 / 6 / 0 / 71 | 3 / 1 / 7 / 0 / 84 | 3 / 1 / 8 / 0 / 103 |
| 18 | 3 / 1 / 7 / 0 / 86 | 3 / 1 / 8 / 0 / 98 | 3 / 1 / 9 / 0 / 108 |
| 19 | 3 / 1 / 6 / 0 / 59 | 3 / 1 / 7 / 0 / 61 | 3 / 1 / 8 / 0 / 82 |
| 20 | 3 / 1 / 6 / 0 / 72 | 3 / 1 / 7 / 0 / 78 | 3 / 1 / 7 / 1 / 91 |
| 21 | 3 / 1 / 6 / 0 / 84 | 3 / 1 / 7 / 0 / 93 | 3 / 1 / 8 / 0 / 99 |
| 22 | 3 / 1 / 6 / 0 / 76 | 3 / 1 / 7 / 0 / 85 | 3 / 1 / 8 / 0 / 87 |
| 23 | 3 / 1 / 8 / 0 / 85 | 3 / 1 / 9 / 0 / 90 | 3 / 1 / 10 / 0 / 102 |
| 24 | 3 / 1 / 6 / 0 / 80 | 3 / 1 / 7 / 0 / 83 | 3 / 1 / 8 / 0 / 106 |
| 25 | 3 / 1 / 6 / 0 / 77 | 3 / 1 / 7 / 0 / 81 | 3 / 1 / 8 / 0 / 106 |
| 26 | 3 / 1 / 6 / 0 / 92 | 3 / 1 / 7 / 0 / 96 | 3 / 1 / 8 / 0 / 136 |
| 27 | 3 / 1 / 7 / 0 / 111 | 3 / 1 / 8 / 0 / 116 | 3 / 1 / 9 / 0 / 158 |
| 28 | 3 / 1 / 6 / 0 / 115 | 3 / 1 / 7 / 0 / 130 | 3 / 1 / 8 / 0 / 140 |
| 29 | 3 / 1 / 7 / 0 / 127 | 3 / 1 / 8 / 0 / 137 | 3 / 1 / 9 / 0 / 160 |
| 30 | 3 / 1 / 9 / 0 / 137 | 3 / 1 / 10 / 0 / 143 | 3 / 1 / 11 / 0 / 180 |

Igralec z napakami (počasen, meša sestavine, izpušča predmete, pozablja peko): na lahki stopnji vsak dan uspe v največ dveh poskusih, na srednji povprečnemu igralcu 99 % dni v prvem, na težki 94 %. To so ocene modela, ne pravih ljudi.

## Zmogljivost

Obremenitveni prizor (`?obremenitev`): šest gostov, 24 izdelkov, tri pečice, robot, torta s 60 okraski. Programski izris, zato je uporaben le za štetje.

| Pogled | Klici na oko | Trikotniki na oko |
|---|---:|---:|
| prodaja | 85 | 163.644 |
| kuhinja | 76 | 105.106 |
| okraševanje | 73 | 160.524 |

Koda na sličico v oblaku: mediana 1,1 ms, 95. percentil 3,0 ms (merjeno ob drugih preizkusih). Najdaljše združevanje mirujočih predmetov 8,8 ms, priprava prostora ob menjavi poglavja 39 ms. Po petih krogih vseh poglavij geometrije (250) in teksture (78) ne rastejo. **72 FPS na Quest 3 ostaja nepreverjenih.**

## Odprto

1. Preizkus nove različice na očalih: nošenje škatel, prijem, odlaganje kamor koli, 72 FPS.
2. Dejanska težavnost in dolžina dni pri pravih igralcih; dostava dan podaljša.
3. Obvestilo o dosežku je v mini igri lahko delno za ploščo rezultata.
4. Čas nalaganja na očalih ni izmerjen.

## Naslednji korak

Igranje v dvoje po `PROMPT_IGRA_V_DVOJE.md` na ločeni veji (naročnik ga bo dal Codexu). Slaščičarna in pizzerija sta ustavljeni, vrstni red je v `ZELJE.md`.
