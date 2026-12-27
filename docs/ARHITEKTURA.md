# Arhitektura

```
src/core      pravila igre (čisti TypeScript, brez DOM in three)
src/data      izdelki, recepti, stranke, pogovori, kazalo posnetkov, dnevi, poglavja, nadgradnje, dosežki, besedila, postavitev
src/sim       igralec za simulacijo, ki kliče iste ukaze kot VR
src/view      prikaz: kit (gradnik, snovi, svetloba, pisave), hrana, naprave, okolje, liki, vmesnik, zvok
src/minigre   mini igre: pravila (brez prikaza) in prikaz
src/stran     začetna spletna stran
src/vr        IWSDK: seja, vnosi, roke, prijem, teleport, kretnje
dev/          razvojna galerija modelov (ni v produkciji)
```

Pravila hranijo stanje, prikaz ga bere. Prikaz nikoli ne spreminja stanja mimo ukazov.

## Hoja, puščica, dobava, prijem

- `src/vr/hoja.ts`: tloris ovir in korak z drsenjem; brez odvisnosti od three.
- `src/core/vodnik.ts`: ena sama naslednja poteza (`tarca`, `napis`) in kaj igralec že zna; `src/vr/puscica.ts` jo pokaže.
- `src/core/dobava.ts` + `src/data/dobava.ts`: potrebe dneva, predlog, cene, škatle. Stanje: `profil.zaloga`, `tek.jutro`, `tek.kombi` in predmeti vrste `dostava`. Kombi: `src/view/okolje/kombi.ts`, znaki na posodah: `src/vr/zaloga.ts`.
- `src/vr/prijemi.ts`: preglednica prijemov; lega v roki izhaja iz mej modela.
- `src/core/prosto.ts` + `src/vr/povrsine.ts`: prosta mesta `prosto:<p|s>/x,y,z,yaw` in višinski zemljevid ravnih površin.

## Govor gostov

`src/core/govor.ts` besedilo iz oblačka razdeli na posnete kose, `src/view/zvok/index.ts` jih predvaja zaporedoma iz `public/glas`. Odprtost ust je izračunana vnaprej (30 vrednosti na sekundo) in shranjena v `src/data/posnetki.json`. Če posnetka ni, lik mrmra s sintetičnim glasom iz `src/view/zvok/govor.ts`.

## Pravila za modele

- Vse iz kode, z razredom `Gradnik` (`src/view/kit/geo.ts`): ena mreža na material, barve v ogliščih. Ne uvajaj novih materialov brez močnega razloga; skupni so v `snovi.ts`.
- Enote so metri, y gor, izhodišče na dnu predmeta (y = 0 je podlaga). Sprednja stran gleda proti **+z** (proti igralcu oziroma, pri likih, v smer hoje/pogleda).
- Uvozi `three` neposredno iz `three`; `three/examples/jsm/...` je dovoljen.
- Animacija: `update(dt)` brez dodeljevanja pomnilnika na sličico.
- Proračun za ves prizor na Quest 3: ≤ 150 mrež in ≤ 300 tisoč trikotnikov v pogledu.
- Slovenščina v vidnih besedilih, pravilni šumniki. Besedilo na platnu: `BESEDILNA` 800 in `NASLOVNA` iz `kit/pisave.ts`.
- Slog: mehke, zaobljene glinene oblike, nasičene vesele barve iz `kit/paleta.ts`, kot v `reference/*.jpg`.

## Preverjanje modela

`dev/gal-<ime>.ts` izvozi `galerija: Record<string, () => Object3D>`. Posnetek:

```
node scripts/slika.mjs "m=<ime>&id=a,b&razmik=0.3&kam=0,0.3,0.6&cilj=0,0.05,0" /pot/slika.png 1400 900
```

Izpiše napake konzole in število trikotnikov. Sliko odpri in primerjaj z referenco.
