# Vesela pekarna • nočna seja v oblaku

Ta paket je namenjen razvoju igre v Claude Code. Vsebuje specifikacijo, deset referenčnih slik in ukaza za delo v oblaku. Igra bo nastala v korenu repozitorija `izakbatagelj-droid/vesela-pekarna`.

## Priprava GitHuba

Če projekt že obstaja, preskoči ustvarjanje. Če imaš ločen paket za Windows z lokalnim Gitom, lahko uporabiš navodila v njem. Izberi samo en način.

1. Za ročno pripravo odpri [obrazec za ločen zasebni repozitorij](https://github.com/new?owner=izakbatagelj-droid&name=vesela-pekarna&visibility=private&description=Vesela+pekarna+%7C+WebXR+%7C+Meta+Quest+3). Preveri lastnika, ime `vesela-pekarna` in možnost **Private**. Če začenjaš iz praznega spletnega obrazca, vklopi **Add README**, da dobiš začetno vejo. Preveri, da se imenuje `main`.
2. Odpri [ciljni repozitorij](https://github.com/izakbatagelj-droid/vesela-pekarna) in preveri, ali že vsebuje `CLAUDE.md`, `Vesela_pekarna_PROMPT.md` in mapo `reference/`. Če jih še nima, jih lahko v nov, prazen projekt dodaš z **Add file → Upload files**. Povleci vsebino razpakiranega ZIP-a tako, da bo `CLAUDE.md` v korenu. V tem primeru Claude že ima vse gradivo in mu ZIP-a ni treba ponovno prilagati.
3. V [Claude Code](https://claude.ai/code?repositories=izakbatagelj-droid%2Fvesela-pekarna) poveži GitHub in dovoli dostop do tega repozitorija. Če želiš gradivo priložiti neposredno, izberi datoteko `Vesela_pekarna_Claude.zip`, če seja to sprejme. Če je ne sprejme, uporabi nalaganje na GitHub iz prejšnjega koraka.

## Zagon

[Odpri Claude Code s predizbranim projektom in ukazom](https://claude.ai/code?repositories=izakbatagelj-droid%2Fvesela-pekarna&prompt=%2Fgoal%20V%20izakbatagelj-droid%2Fvesela-pekarna%20v%20korenu%20projekta%20samostojno%20dokon%C4%8Daj%20celotno%20VR-igro%20Vesela%20pekarna%20za%20Quest%203.%20%C4%8Ce%20je%20prilo%C5%BEen%20ZIP%2C%20ga%20odpri.%20Preberi%20CLAUDE.md%20in%20Vesela_pekarna_PROMPT.md%20ter%20si%20oglej%20vseh%2010%20slik%20v%20reference%2F.%20Za%C4%8Dni%20z%20NACRT.md%20in%20prvo%20prodajo%20dveh%20krofov%20Marici.%20Nadaljuj%20skozi%20vse%20mejnike%20brez%20%C4%8Dakanja%20na%20moje%20odgovore.%20Po%20vsakem%20ve%C4%8Djem%20delu%20preveri%20igro%2C%20posodobi%20STANJE.md%2C%20naredi%20commit%20in%20push%20na%20dodeljeno%20razvojno%20vejo.%20Cilj%20je%20izpolnjen%2C%20ko%20delujejo%20vse%20zahtevane%20funkcije%2C%20uspejo%20typecheck%2C%20testi%20in%20build%2C%20simulacija%20kon%C4%8Da%2030%2F30%20dni%20na%20vsaki%20te%C5%BEavnosti%20in%20je%20odprt%20PR%20v%20main%20brez%20zdru%C5%BEitve.%20V%20pogovoru%20poka%C5%BEi%20rezultate%2C%20posnetke%20in%20povezavo%20do%20PR.%20%C4%8Ce%20manjka%20zunanji%20dostop%2C%20dokon%C4%8Daj%20vse%20ostalo%2C%20dokumentiraj%20omejitev%20in%20pripravi%20prenosljivo%20predajo.%20Ne%20izmi%C5%A1ljaj%20si%20testov%20na%20o%C4%8Dalih%20ali%20meritev%20FPS.)

Povezava izpolni obrazec, sama ne pošlje sporočila. Pred pošiljanjem preveri, da je izbran pravi projekt in izvorna veja `main`. Izberi okolje **Cloud** in način **Auto**, če je na voljo. Uporabi okolje z dostopom do potrebnih odvisnosti npm. Način Plan čaka na odobritev načrta. Preveri, da se je ukaz prenesel v celoti. Po potrebi kopiraj eno vrstico iz [GOAL.txt](GOAL.txt).

Če se ukaz ob prvem sporočilu ne aktivira, v že odprti seji preveri meni `/` in uporabi `/goal` s celotnim pogojem. Če tvoj odjemalec tega ukaza ne ponuja, lahko isto besedilo uporabiš brez predpone. V tem primeru ne računaj na samodejno nadaljevanje med posameznimi odgovori.

Ko se delo v oblaku začne, preveri, ali Claude vidi vseh deset slik, pravi repozitorij in svojo razvojno vejo. Pri običajni oblačni seji brez uporabe lokalne mape lahko računalnik ugasneš. Cilj je vezan na rezultate. Omejitve porabe, manjkajoč dostop ali tehnična napaka lahko delo prekinejo. Nikoli ne prilagaj gesel ali žetonov.

## Zjutraj ali po prekinitvi

V isti seji preveri `/goal`, zavihek **Changes**, zadnji potisnjeni commit in `STANJE.md`. Če delo še poteka, novega cilja ni treba pošiljati. Če je zastalo ali se je zaključilo prezgodaj, nadaljuj na zadnji razvojni veji in pošlji [NADALJUJ.txt](NADALJUJ.txt). Pred tem odpravi morebitno napako s prijavo ali dostopom. Pri novi seji izberi že potisnjeno razvojno vejo kot izhodišče. Rezultate preglej v [zahtevkih za združitev](https://github.com/izakbatagelj-droid/vesela-pekarna/pulls).

## Objava

Razvoj poteka na ločeni veji. Claude naj pusti zahtevek v `main` odprt. Sam projekt ostane zaseben. Pred kasnejšo objavo preveri načrt GitHub in nastavitve Pages. GitHub Free podpira Pages za javne repozitorije. Za Pages iz zasebnega osebnega repozitorija je potreben ustrezen plačljivi načrt. Vidnosti ne spreminjaj samodejno.

## Dokumentacija

- [Claude Code in ukaz /goal](https://code.claude.com/docs/en/goal)
- [Začetek oblačne seje](https://code.claude.com/docs/en/web-quickstart)
- [Oblačne seje in omejitve](https://code.claude.com/docs/en/claude-code-on-the-web)
- [Podpora za GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
