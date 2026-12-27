# Stanje projekta

- **Veja:** `claude/jolly-edison-n4mzng`
- **Zahtevek:** [izakbatagelj-droid/vesela-pekarna#1](https://github.com/izakbatagelj-droid/vesela-pekarna/pull/1), odprt, nezdružen
- **Zadnji v celoti preverjeni commit igre:** `e501639` (poznejši commiti spreminjajo samo dokumente, če spodaj ne piše drugače)

## Zadnji rezultati

| Preverjanje | Rezultat |
|---|---|
| `npm run typecheck` | uspe |
| `npm test` | 217 od 217 |
| `npm run build` | uspe, `dist/` brez emulatorja in referenc |
| `npm run simulacija` | lahka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 3949, dosežkov 22; srednja: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4244, dosežkov 22; tezka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4934, dosežkov 22 |
| `npm run e2e` | vseh 10 zagonov uspe, 0 napak konzole |
| Preverjanje na GitHubu | uspešno |
| Fizična očala Quest 3 | **ni preizkušeno, naprave ni na voljo** |

Emulatorski scenariji tečejo v aktivni seji `immersive-vr` (IWER) nad produkcijsko gradnjo. `torta` in `mini` sta uspela na `e501639`, ostalih osem na `3faf8c8`; razlika med njima je samo hitrost natakanja soka.

| Scenarij | Kaj odigra z gibi in gumbi krmilnikov |
|---|---|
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
| 2 | 3 / 1 / 5 / 0 / 40 | 3 / 1 / 6 / 0 / 59 | 3 / 1 / 7 / 0 / 78 |
| 3 | 3 / 1 / 5 / 0 / 30 | 3 / 1 / 6 / 0 / 33 | 3 / 1 / 7 / 0 / 62 |
| 4 | 3 / 1 / 5 / 0 / 47 | 3 / 1 / 6 / 0 / 63 | 3 / 1 / 7 / 0 / 95 |
| 5 | 3 / 1 / 5 / 0 / 40 | 3 / 1 / 6 / 0 / 49 | 3 / 1 / 7 / 0 / 77 |
| 6 | 3 / 1 / 5 / 0 / 57 | 3 / 1 / 6 / 0 / 65 | 3 / 1 / 7 / 0 / 79 |
| 7 | 3 / 1 / 5 / 0 / 63 | 3 / 1 / 6 / 0 / 74 | 3 / 1 / 7 / 0 / 98 |
| 8 | 3 / 1 / 5 / 0 / 63 | 3 / 1 / 6 / 0 / 76 | 3 / 1 / 7 / 0 / 86 |
| 9 | 3 / 1 / 5 / 0 / 75 | 3 / 1 / 6 / 0 / 94 | 3 / 1 / 7 / 0 / 114 |
| 10 | 3 / 1 / 5 / 0 / 90 | 3 / 1 / 6 / 0 / 98 | 3 / 1 / 7 / 0 / 115 |
| 11 | 3 / 1 / 5 / 0 / 89 | 3 / 1 / 6 / 0 / 95 | 3 / 1 / 7 / 0 / 114 |
| 12 | 3 / 1 / 5 / 0 / 78 | 3 / 1 / 6 / 0 / 85 | 3 / 1 / 7 / 0 / 103 |
| 13 | 3 / 1 / 5 / 0 / 54 | 3 / 1 / 6 / 0 / 67 | 3 / 1 / 7 / 0 / 86 |
| 14 | 3 / 1 / 5 / 0 / 51 | 3 / 1 / 6 / 0 / 66 | 3 / 1 / 7 / 0 / 79 |
| 15 | 3 / 1 / 5 / 0 / 78 | 3 / 1 / 6 / 0 / 83 | 3 / 1 / 7 / 0 / 118 |
| 16 | 3 / 1 / 5 / 0 / 62 | 3 / 1 / 6 / 0 / 72 | 3 / 1 / 7 / 0 / 102 |
| 17 | 3 / 1 / 6 / 0 / 71 | 3 / 1 / 7 / 0 / 84 | 3 / 1 / 8 / 0 / 103 |
| 18 | 3 / 1 / 7 / 0 / 86 | 3 / 1 / 8 / 0 / 95 | 3 / 1 / 9 / 0 / 113 |
| 19 | 3 / 1 / 6 / 0 / 59 | 3 / 1 / 7 / 0 / 61 | 3 / 1 / 8 / 0 / 85 |
| 20 | 3 / 1 / 6 / 0 / 72 | 3 / 1 / 7 / 0 / 94 | 3 / 1 / 7 / 1 / 102 |
| 21 | 3 / 1 / 6 / 0 / 84 | 3 / 1 / 7 / 0 / 96 | 3 / 1 / 8 / 0 / 100 |
| 22 | 3 / 1 / 6 / 0 / 76 | 3 / 1 / 7 / 0 / 82 | 3 / 1 / 8 / 0 / 96 |
| 23 | 3 / 1 / 8 / 0 / 85 | 3 / 1 / 9 / 0 / 90 | 3 / 1 / 10 / 0 / 111 |
| 24 | 3 / 1 / 6 / 0 / 80 | 3 / 1 / 7 / 0 / 90 | 3 / 1 / 8 / 0 / 126 |
| 25 | 3 / 1 / 6 / 0 / 77 | 3 / 1 / 7 / 0 / 81 | 3 / 1 / 8 / 0 / 108 |
| 26 | 3 / 1 / 6 / 0 / 92 | 3 / 1 / 7 / 0 / 101 | 3 / 1 / 8 / 0 / 140 |
| 27 | 3 / 1 / 7 / 0 / 111 | 3 / 1 / 8 / 0 / 128 | 3 / 1 / 9 / 0 / 152 |
| 28 | 3 / 1 / 6 / 0 / 115 | 3 / 1 / 7 / 0 / 124 | 3 / 1 / 8 / 0 / 147 |
| 29 | 3 / 1 / 7 / 0 / 127 | 3 / 1 / 8 / 0 / 132 | 3 / 1 / 9 / 0 / 184 |
| 30 | 3 / 1 / 9 / 0 / 137 | 3 / 1 / 10 / 0 / 143 | 3 / 1 / 11 / 0 / 193 |

Igralec z napakami (počasen, meša sestavine, izpušča predmete, pozablja peko): na lahki stopnji vsak dan uspe v največ dveh poskusih, na srednji povprečnemu igralcu 99 % dni v prvem, na težki 94 %. To so ocene modela, ne pravih ljudi.

## Zmogljivost

Obremenitveni prizor (`?obremenitev`): šest gostov, 24 izdelkov, tri pečice, robot, torta s 60 okraski. Programski izris, zato je uporaben le za štetje.

| Pogled | Klici na oko | Trikotniki na oko |
|---|---:|---:|
| prodaja | 77 | 160.855 |
| kuhinja | 79 | 88.618 |
| okraševanje | 71 | 165.598 |

Koda na sličico v oblaku: mediana 1,2 ms, 95. percentil 1,5 ms. Najdaljši enkratni sunek pri združevanju mirujočih predmetov je 10,9 ms, priprava prostora ob menjavi poglavja 35 ms. Po petih krogih vseh poglavij geometrije (241) in teksture (76) ne rastejo. **72 FPS na Quest 3 ostaja nepreverjenih.**

## Odprto

1. Preizkus na očalih: 15 korakov v `README.md`, predvsem 72 FPS, doseg, berljivost, občutek prijema.
2. Zvoka še nihče ni poslušal; preverjene so le meritve.
3. Dejanska težavnost in dolžina dni pri pravih igralcih.
4. Obvestilo o dosežku je v mini igri lahko delno za ploščo rezultata.
5. Čas nalaganja na očalih ni znan.

## Naslednji korak

Na računalniku `npm ci` in `npm run ocala`, na očalih odpri izpisani naslov. Nato `?obremenitev` in zapis vrednosti s table.
