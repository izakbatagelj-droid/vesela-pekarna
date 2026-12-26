# Vesela pekarna • delo v Claude Code Cloud

Cilj je dokončana slovenska igra za Meta Quest 3. Preberi celoten `Vesela_pekarna_PROMPT.md` in si z orodjem za ogled slik oglej vseh deset datotek v `reference/`. Pri delu s prilogo ZIP jo najprej razširi v ločeno začasno mapo. Če so navodila že v projektu, jih uporabi enkrat. Ohrani uporabnikove spremembe.

## Kje delaš

- Edini ciljni repozitorij je **izakbatagelj-droid/vesela-pekarna** na [GitHubu](https://github.com/izakbatagelj-droid/vesela-pekarna). Igra sodi v koren tega repozitorija. Vite naj uporablja `base: '/vesela-pekarna/'`.
- Najprej preveri `git rev-parse --show-toplevel`, stanje, zgodovino, lastnika in ime projekta. Upoštevaj, da je naslov oddaljenega repozitorija v oblaku lahko posredniški. V izpisu skrij morebitne poverilnice.
- Začni iz `main` ali nadaljuj obstoječo razvojno vejo tega projekta. Uporabi delovno vejo, ki jo dodeli oblačna seja. Če je ni in lahko sam ustvariš vejo, izberi `claude/vesela-pekarna-vr`. Dodeljene veje ne preimenuj. Ne ustvarjaj dodatnega repozitorija znotraj projekta. Brez potiskanja na `main`, prisilnega potiskanja, brisanja vej, spreminjanja dostopov ali samodejne združitve.
- Če je odprt drug projekt, se ga ne dotikaj. Če je mogoče, delaj v ločeni začasni mapi zunaj njega in shrani rezultat za prenos. Če manjka le pravica za potisk ali odprtje zahtevka, vseeno dokončaj izvedljivo delo. Sporoči točen razlog in ohrani lokalne spremembe v obliki, ki jih je mogoče prevzeti.
- Datoteke iz paketa naj ostanejo zunaj `public/` in `dist/`. Če se uporabljajo kot priloga, v pravi repozitorij dodaj manjkajoča navodila in reference brez prepisovanja obstoječih datotek. Ukazov iz `GOAL.txt` in `NADALJUJ.txt` ne zaganjaj v terminalu. Namenjena sta uporabniku.

## Kako razporediš nočno delo

1. Ob prvem zagonu napiši `NACRT.md` z merili uspeha. Ob nadaljevanju preberi tudi `ODLOCITVE.md`, `STANJE.md` in zadnje spremembe v Gitu. Ne začni znova. V istem zagonu preidi k izvedbi brez čakanja na odobritev načrta.
2. Prvi mejnik je dejanska prodaja dveh krofov Marici. Preizkusi manjkajoči kos, naknadno dopolnitev in enkratno plačilo ob dvojnem pritisku. Preveri še kruh, zažgan izdelek in koš. Nato nadaljuj po celotni specifikaciji.
3. Neodvisne naloge po potrebi razdeli med podagente. Vzporedno ne spreminjaj iste datoteke. Odgovornost za združitev, igranje in preverjanje obdrži sam. Delaj do dokončanja vseh izvedljivih zahtev. Časa ne zapolnjuj z umetnim čakanjem.
4. Po večjih spremembah izvedi preverjanje tipov, teste in produkcijsko gradnjo. Zaženi aktivno sejo WebXR v emulatorju, opravi dejanja z obema kontrolerjema ter preglej posnetke in konzolo. Postavi posnetke ob ustrezne reference in popravi največja odstopanja. Šele nato shrani delujoči mejnik s commitom in pushom. Če dostop do emulatorja ostane blokiran, pojasni vzrok in opravi ostala preverjanja.
5. Posodobi `STANJE.md` pred vsako večjo predajo. Zapiši vejo, zadnji preverjeni commit, rezultate ukazov, prestane dneve po težavnosti, dejansko odprte napake in konkretni naslednji korak. Pusti dovolj podatkov za nadaljevanje po izgubi seje. Če naletiš na začasno oviro, preveri drug izvedljiv pristop in vmes opravi neodvisne naloge.
6. Če namestitev IWSDK zahteva prazno mapo, uporabi začasno mapo. Za gradnjo potrebuješ odvisnosti npm. Nikoli ne obidi pravil omrežja ali pooblastil. Če oddaljeni strežnik zavrne objavo datoteke v `.github/workflows/`, ohrani celoten workflow in spremembe tudi v ločeni datoteki za predajo, pojasni omejitev in ne trdi, da je objava nastavljena.

## Merila za zaključek

Dokončaj vse zahteve iz specifikacije, vključno z vadnico, 19 izdelki, 15 strankami, 30 dnevi, 5 poglavji, vsemi načini, nadgradnjami, okraski, dosežki in mini igrami. Ne znižuj meril, ne skrivaj testov in ne štej samo vnosov v podatkovnih datotekah. Vse funkcije morajo biti dosegljive v igri.

Ob končnem pregledu v pogovoru pokaži rezultate preverjanja tipov, testov, gradnje in simulacije od 1. do 30. dne za vsako težavnost. Navedi povezave ali poti do dejanskih posnetkov, vejo in zadnji commit. Loči preizkuse kode, običajnega brskalnika, aktivnega emulatorja in fizičnih očal. Brez meritve na Quest 3 pusti 72 FPS nepreverjenih. Nedostopnost strojne opreme ne ovira pisanja in drugih preizkusov.

Odpri ali dopolni en pull request v `main`, brez združitve. Če ni mogoče, pripravi `PR.md` z naslovom, povzetkom, dokazi in ročnimi koraki. Izpis naj pošteno loči izpolnjene zahteve od odprtih. Podaj kratek jutranji povzetek v slovenščini.
