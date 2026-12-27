# Stanje projekta

- **Veja:** `claude/jolly-edison-n4mzng`
- **Zahtevek:** [izakbatagelj-droid/vesela-pekarna#1](https://github.com/izakbatagelj-droid/vesela-pekarna/pull/1), odprt, brez združitve
- **Zadnji preverjeni commit:** @@COMMIT@@

## Zadnji rezultati

| Preverjanje | Rezultat |
|---|---|
| `npm run typecheck` | uspe |
| `npm test` | @@TESTI@@ |
| `npm run build` | uspe, `dist/` brez emulatorja in referenc |
| `npm run simulacija` | lahka: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4530, dosežkov 22; srednja: 30/30 dni, 90/90 zvezdic, ponovitev 0, kovancev 4805, dosežkov 22; tezka: 30/30 dni, 90/90 zvezdic, ponovitev 3, kovancev 6014, dosežkov 22 |
| `npm run e2e` (aktivna seja WebXR, IWER, produkcijska gradnja) | @@E2E@@ |
| Fizične očale Quest 3 | **ni preizkušeno, naprave ni na voljo** |

Simulacija ne uporablja nadgradenj. Vsak dan začne z istimi pravili kot igra, kliče le javne ukaze in ne dodaja denarja, izdelkov ali zvezdic. Test posebej preveri še vmesno shranjevanje, ponovitev neuspelega dne, pot z nakupi in počasnejšega igralca. Simulirani igralec se pri delu ne moti, zato to ni merilo težavnosti za ljudi.

## Prestani dnevi po težavnosti

| Dan | lahka: ★ / poskusi / gostje / odšli / zaslužek | srednja | težka |
|---:|---|---|---|
| 1 | 3 / 1 / 4 / 0 / 24 | 3 / 1 / 5 / 0 / 28 | 3 / 1 / 6 / 0 / 32 |
| 2 | 3 / 1 / 5 / 0 / 40 | 3 / 1 / 6 / 0 / 60 | 3 / 1 / 7 / 0 / 80 |
| 3 | 3 / 1 / 6 / 0 / 43 | 3 / 1 / 7 / 0 / 46 | 3 / 1 / 8 / 0 / 76 |
| 4 | 3 / 1 / 6 / 0 / 66 | 3 / 1 / 7 / 0 / 81 | 3 / 1 / 8 / 0 / 115 |
| 5 | 3 / 1 / 6 / 0 / 53 | 3 / 1 / 7 / 0 / 71 | 3 / 1 / 8 / 0 / 89 |
| 6 | 3 / 1 / 6 / 0 / 71 | 3 / 1 / 7 / 0 / 75 | 3 / 1 / 8 / 0 / 92 |
| 7 | 3 / 1 / 6 / 0 / 68 | 3 / 1 / 7 / 0 / 86 | 3 / 1 / 8 / 0 / 98 |
| 8 | 3 / 1 / 6 / 0 / 78 | 3 / 1 / 7 / 0 / 90 | 3 / 1 / 8 / 0 / 102 |
| 9 | 3 / 1 / 6 / 0 / 104 | 3 / 1 / 7 / 0 / 123 | 3 / 1 / 8 / 0 / 140 |
| 10 | 3 / 1 / 6 / 0 / 103 | 3 / 1 / 7 / 0 / 116 | 3 / 1 / 8 / 0 / 128 |
| 11 | 3 / 1 / 5 / 0 / 101 | 3 / 1 / 6 / 0 / 109 | 3 / 1 / 7 / 0 / 124 |
| 12 | 3 / 1 / 6 / 0 / 96 | 3 / 1 / 7 / 0 / 104 | 3 / 1 / 8 / 0 / 117 |
| 13 | 3 / 1 / 6 / 0 / 63 | 3 / 1 / 7 / 0 / 77 | 3 / 1 / 8 / 0 / 99 |
| 14 | 3 / 1 / 6 / 0 / 67 | 3 / 1 / 7 / 0 / 79 | 3 / 1 / 8 / 0 / 100 |
| 15 | 3 / 1 / 6 / 0 / 99 | 3 / 1 / 7 / 0 / 105 | 3 / 1 / 8 / 0 / 140 |
| 16 | 3 / 1 / 6 / 0 / 76 | 3 / 1 / 7 / 0 / 85 | 3 / 1 / 8 / 0 / 115 |
| 17 | 3 / 1 / 7 / 0 / 94 | 3 / 1 / 8 / 0 / 102 | 3 / 1 / 9 / 0 / 106 |
| 18 | 3 / 1 / 8 / 0 / 93 | 3 / 1 / 9 / 0 / 101 | 3 / 1 / 8 / 2 / 95 |
| 19 | 3 / 1 / 7 / 0 / 72 | 3 / 1 / 8 / 0 / 77 | 3 / 1 / 9 / 0 / 107 |
| 20 | 3 / 1 / 7 / 0 / 95 | 3 / 1 / 8 / 0 / 101 | 3 / 1 / 8 / 1 / 102 |
| 21 | 3 / 1 / 7 / 0 / 99 | 3 / 1 / 8 / 0 / 106 | 3 / 1 / 9 / 0 / 139 |
| 22 | 3 / 1 / 7 / 0 / 91 | 3 / 1 / 8 / 0 / 93 | 3 / 1 / 9 / 0 / 123 |
| 23 | 3 / 1 / 8 / 0 / 114 | 3 / 1 / 9 / 0 / 115 | 3 / 1 / 10 / 0 / 135 |
| 24 | 3 / 1 / 6 / 0 / 120 | 3 / 1 / 7 / 0 / 122 | 3 / 1 / 7 / 1 / 154 |
| 25 | 3 / 1 / 7 / 0 / 123 | 3 / 1 / 8 / 0 / 129 | 3 / 1 / 9 / 0 / 153 |
| 26 | 3 / 1 / 6 / 0 / 106 | 3 / 1 / 7 / 0 / 116 | 3 / 1 / 8 / 0 / 154 |
| 27 | 3 / 1 / 8 / 0 / 147 | 3 / 1 / 9 / 0 / 162 | 3 / 3 / 10 / 0 / 198 |
| 28 | 3 / 1 / 6 / 0 / 131 | 3 / 1 / 7 / 0 / 139 | 3 / 1 / 8 / 0 / 161 |
| 29 | 3 / 1 / 7 / 0 / 170 | 3 / 1 / 8 / 0 / 172 | 3 / 1 / 9 / 0 / 223 |
| 30 | 3 / 1 / 10 / 0 / 187 | 3 / 1 / 11 / 0 / 199 | 3 / 2 / 12 / 0 / 230 |

## Zmogljivost

Izmerjeno v obremenitvenem prizoru (šest gostov, 24 izdelkov v vitrini, tri pečice s pekači, robot, torta s 60 okraski), v emulatorju s programskim izrisom:

| Pogled | Izrisni klici | Trikotniki |
|---|---:|---:|
| prodaja | 232 | 425.752 |
| kuhinja | 174 | 199.182 |
| okraševanje | 190 | 303.984 |

Koda igre porabi v oblaku približno 1 ms na sličico (95. percentil 1,2 ms). Po petih krogih menjave vseh poglavij število geometrij (275) in tekstur (85) ne raste. Lasten proračun iz `docs/ARHITEKTURA.md` (150 mrež, 300 tisoč trikotnikov) je v najtežjem prizoru **presežen**. Ali to na Quest 3 še da 72 FPS, pokaže šele meritev.

## Odprto

1. Preizkus na očalih: 15 korakov v `README.md`, predvsem 72 FPS, doseg, berljivost in občutek prijema.
2. Nihče še ni poslušal zvoka. Preverjene so le meritve.
3. Če bo slik na sekundo premalo: najprej zmanjšaj trikotnike ulice in likov (6 × ~7000), nato združi izdelke v vitrini.
4. Nalaganje: na očalih bo gradnja prostora trajala dlje kot v oblaku (tam 1,5–2,2 s samo za prostor).

## Naslednji korak

Na očalih odpri objavljeno ali lokalno postreženo stran z `?obremenitev`, zapiši vrednosti s table in jih dodaj sem.
