# Odločitve

Vsaka vrstica: odločitev, razlog, učinek na igralca, preverjanje.

1. **IWSDK za svet, sejo XR, izvor igralca in semantične vnose; lasten prijem in trki.** Vgrajeni moduli za prijem, fiziko (Havok, 2 MB WASM) in gibanje so izklopljeni. Razlog: pravilo »en predmet, en lastnik«, poravnava na mesta in vrnitev po 2 s živijo v pravilih igre, ne v fizikalnem pogonu. Učinek: nič ne odleti s pulta. Preverjanje: testi lastništva, emulator.
2. **Ena pot za pravila.** VR, testi in simulacija kličejo iste ukaze razreda `Igra`. Kretnje v VR se pretvorijo v ukaz `delaj(...)` z enotami dela. Preverjanje: simulacija 30 dni.
3. **Modeli krmilnikov IWSDK z jsDelivr so izklopljeni.** Specifikacija zahteva vse vire z istega izvora. Rokavice in krmilnik v vadnici so modelirani v kodi. Preverjanje: seznam omrežnih zahtevkov v e2e.
4. **Pekač je obenem pladenj za prenos.** Izdelki gredo na pekač, pekač v pečico in nato v vitrino. Učinek: manj nošenja po en kos. Pekačev je za enega več, kot je pečic (rezervni pladenj).
5. **Sendvič nastane iz pečene žemlje**, kot pravi preglednica receptov, čeprav slika 05 kaže toast. Specifikacija ima prednost pred ilustracijo.
6. **Pisavi Baloo 2 in Caprasimo (OFL)** sta priloženi lokalno, s šumniki. Napisi v VR so izrisani na platno in se osvežijo samo ob spremembi.
7. **Ena kretnja, en korak.** Kretnje brez gumba: dlan ali orodje se premika po kosu, pravila štejejo pot v metrih, ne sličic. Učinek: gib je enak pri 36 in 120 slikah na sekundo. Preverjanje: `tests/kretnje.test.ts`.
8. **Napačna mešanica se zavrne takoj.** V skledo gre samo sestavina, s katero je še mogoč kak odklenjen recept. Učinek: igralec ne more pokvariti cele serije, zadnjo sestavino pa lahko vzame nazaj (B ali gumb »Razveljavi«).
9. **Vitrina je vsak dan prazna.** Zaloga se ne prenaša v naslednji dan. Razlog: cilji dneva so primerljivi in merljivi. Pred prvim gostom je 20–40 sekund za pripravo.
10. **Zvezdice.** Druga in tretja štejeta le, če je dosežen glavni cilj istega dne. Hrani se najboljši rezultat dneva.
11. **Težavnost.** Vpliva na čas prihodov, potrpljenje, število dodatnih gostov, največ kosov na vrsto, čas do zažganega in pogostost namigov. Doseg rok in velikost tarč sta enaka. Večje naročilo dobi več potrpljenja.
12. **Neskončni dan** se konča prostovoljno ali po treh gostih, ki odidejo nepostreženi, da ima rekord pomen. Pravilo pove obvestilo ob začetku.
13. **Napitek se ohladi po 75 sekundah samo v zimskem poglavju.** Vsako poglavje ima eno svoje pravilo: potrpežljivi gostje, izdelek dneva, topli napitki, dva vala, dobro ime.
14. **Dlan ne tone skozi pult.** Če je prava roka pod ploščo, se vidna rokavica s predmetom zadrži na njej. Globlje od 22 cm pod ploščo prijem ni mogoč.
15. **Odprtje knjige ali pomoči ne izpusti predmeta.** Čas stoji. Če igralec medtem spusti stranski gumb, se predmet po zaprtju varno odloži. Testo in masa se nikoli ne izgubita.
16. **Drobtinček je talni robot (0,95 m)** in ne namizni kot na sliki 03, ker mora pladenj peljati do vitrine. Pokličeš ga z žarkom od daleč.
17. **Prosto pečenje, vadnica in mini igre odložijo začeti dan** in ga po izhodu vrnejo. Drugi načini pred prekinitvijo vprašajo.
18. **Statična karta senc.** Sence se izrišejo samo ob spremembi prizora, premični predmeti imajo mehko stično senco. Razlog: Quest 3.
19. **Seja zahteva 72 Hz**, če brskalnik to podpira, ker je to cilj specifikacije (privzeto je na Quest 3 lahko več).
20. **Tipka B** ni v preglednici specifikacije. Dodana je kot bližnjica za razveljavitev. V skledi in pri torti je ista funkcija tudi na gumbu ob postaji, pri pijačah (odstrani limono, odlije sok) pa samo na tipki B.
21. **Emulator brez CLI IWSDK.** `iwsdk dev up` zažene strežnik, njegov upravljani brskalnik pa se v oblaku ne prenese (`cdn.playwright.dev` je zunaj dovoljenega omrežja). Zato `scripts/e2e` vstavi isti emulator IWER neposredno v nameščeni Chromium in preizkuša produkcijsko gradnjo. Na domačem računalniku deluje tudi `npm run dev:iwsdk`, če Playwright sme prenesti brskalnik; tega nisem mogel potrditi.
22. **Brez fizikalnega pogona (dopolnitev točke 1).** »Telesa za zaznavanje trkov« iz specifikacije niso izvedena dobesedno. Predmeti imajo določena mesta in padec na tla z vrnitvijo; dlan se ustavi na pultu, prijem pa je dovoljen do 22 cm pod ploščo, da sedeč igralec ne izgubi predmeta.
23. **Tipka X** da prednost pripetemu receptu in testu, ki je že v skledi, šele nato trenutnemu naročilu. Tako se knjiga sredi dela ne preklopi na drug recept.
24. **Prosto pečenje šteje dosežke za peko**, tudi »Cela knjiga«. Zgodbe, kovancev in zvezdic ne spremeni.
25. **Besedila so v `src/data`.** Izdelki, recepti, gostje, dnevi, dosežki in nadgradnje imajo svoje podatkovne datoteke, skoraj vsi drugi stavki in napisi so v `src/data/besedila.ts`, razdeljeni po datoteki, ki jih uporablja. Slovnične oblike sestavlja `src/core/slovnica.ts`. Ob kodi ostajajo kratka imena orodij in posod (»valjar«, »kozarec«), nekaj kratkih napisov, naslovi skladb in tehnični nizi; naslov in opis strani sta v `index.html`.
26. **30. dan** zahteva štiri znane goste in nazadnje Marico, da se cilj ujema z besedilom.
27. **Posneti glasovi gostov.** Na željo naročnika gostje govorijo z glasovi ElevenLabs (model eleven_v4), zato pravilo »vsi zvoki v kodi« zanje ne velja več. Vsa naročila zgodbe na vseh težavnostih, pozdravi, zahvale in po štiri zgodbice na gosta so posneti v celoti. Naključna naročila v drugih načinih so sestavljena iz kosov (»Prosim za« + »dva krofa« + »in« + »en čaj«), ker vseh kombinacij ni mogoče posneti. Naključni gostje naročajo samo količine, ki jih znajo izgovoriti. Slovenski rojeni govorec je na voljo le eden (Vid), drugi glasovi so večjezični. Preverjanje: `tests/govor.test.ts` in emulatorski scenarij `govor`; naročnik je poslušal vzorec vseh 15 glasov in mu je všeč, v igri na očalih pa jih še ni slišal.
28. **Zgodbice in ogovor.** Gost pri pultu po 11 sekundah tišine pove zgodbico, po nadaljnjih 28 pa še eno, dokler ni preveč nestrpen. Prazna roka s sprožilcem ga ogovori prej. Med govorom se glasba umakne, usta pa berejo zapis, izračunan iz črk in glasnosti posnetka. Preverjanje: `tests/govor.test.ts` in scenarij `govor`.
