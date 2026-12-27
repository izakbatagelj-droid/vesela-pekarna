# Stanje projekta

- **Veja:** `claude/jolly-edison-n4mzng`
- **Zahtevek:** [izakbatagelj-droid/vesela-pekarna#1](https://github.com/izakbatagelj-droid/vesela-pekarna/pull/1), združitev po uspešnem preizkusu je naročnik odobril 27. 12. 2026
- **Zadnji v celoti preverjeni commit igre:** `1016de0` (poznejši commiti spreminjajo samo preizkus govora, dokumente in posnetke zaslona)

## Zadnji rezultati

| Preverjanje | Rezultat |
|---|---|
| `npm run typecheck` | uspe |
| `npm test` | 242 od 242 |
| `npm run build` | uspe, `dist/` brez emulatorja in referenc |
| `npm run simulacija` | lahka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 3949, dosežkov 22; srednja: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4168, dosežkov 22; tezka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4678, dosežkov 22 |
| `npm run e2e` | vseh 12 zagonov uspe, 0 napak konzole |
| Preverjanje na GitHubu | uspešno |
| Fizična očala Quest 3 | **ni preizkušeno, naprave ni na voljo** |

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
| prodaja | 78 | 161.838 |
| kuhinja | 84 | 105.694 |
| okraševanje | 72 | 161.592 |

Koda na sličico v oblaku: mediana 0,8 ms, 95. percentil 1,0 ms (ob treh pogledih posamič 0,7–1,6 ms). Najdaljši enkratni sunek pri združevanju mirujočih predmetov je bil 3,8 ms (v prejšnjih meritvah do 16 ms), priprava prostora ob menjavi poglavja 16 ms. Po petih krogih vseh poglavij geometrije (244) in teksture (76) ne rastejo. **72 FPS na Quest 3 ostaja nepreverjenih.**

## Odprto

1. Preizkus na očalih: 15 korakov v `README.md`, predvsem 72 FPS, doseg, berljivost, občutek prijema.
2. Naročnik je poslušal vzorca glasov in mu je všeč. Učinkov, glasbe in govora v igri še ni slišal nihče.
3. Dejanska težavnost in dolžina dni pri pravih igralcih. Preizkusni igralec je v enem od zagonov 6. dne izgubil prvo gostjo (Maja, trije izdelki), v zadnjem pa postregel vseh šest.
4. Obvestilo o dosežku je v mini igri lahko delno za ploščo rezultata.
5. Čas nalaganja na očalih ni znan.

## Naslednji korak

Na očalih odpri https://izakbatagelj-droid.github.io/vesela-pekarna/ in opravi 15 preizkusov iz `README.md`. Nato `?obremenitev` in zapis vrednosti s table.
