# Vesela pekarna

Slovenska pekarna v navidezni resničnosti za **Meta Quest 3**. Prvo naročilo sta dva krofa za gospo Marico. V 30 dneh se majhna pekarna razvije v veliko mestno pekarno.

![Koncept prodajnega pulta, naročila in blagajne](reference/01-prodaja.jpg)

## Začni razvoj

V repozitoriju so specifikacija igre, navodila za delo in deset konceptnih slik. Prikazane slike so likovne reference. Ko bo igra delovala, naj ta stran vsebuje navodila za igranje in rezultate preverjanj.

**[Odpri Claude Code s pripravljenim ukazom](https://claude.ai/code?repositories=izakbatagelj-droid%2Fvesela-pekarna&prompt=%2Fgoal%20V%20izakbatagelj-droid%2Fvesela-pekarna%20v%20korenu%20projekta%20samostojno%20dokon%C4%8Daj%20celotno%20VR-igro%20Vesela%20pekarna%20za%20Quest%203.%20%C4%8Ce%20je%20prilo%C5%BEen%20ZIP%2C%20ga%20odpri.%20Preberi%20CLAUDE.md%20in%20Vesela_pekarna_PROMPT.md%20ter%20si%20oglej%20vseh%2010%20slik%20v%20reference%2F.%20Za%C4%8Dni%20z%20NACRT.md%20in%20prvo%20prodajo%20dveh%20krofov%20Marici.%20Nadaljuj%20skozi%20vse%20mejnike%20brez%20%C4%8Dakanja%20na%20moje%20odgovore.%20Po%20vsakem%20ve%C4%8Djem%20delu%20preveri%20igro%2C%20posodobi%20STANJE.md%2C%20naredi%20commit%20in%20push%20na%20dodeljeno%20razvojno%20vejo.%20Cilj%20je%20izpolnjen%2C%20ko%20delujejo%20vse%20zahtevane%20funkcije%2C%20uspejo%20typecheck%2C%20testi%20in%20build%2C%20simulacija%20kon%C4%8Da%2030%2F30%20dni%20na%20vsaki%20te%C5%BEavnosti%20in%20je%20odprt%20PR%20v%20main%20brez%20zdru%C5%BEitve.%20V%20pogovoru%20poka%C5%BEi%20rezultate%2C%20posnetke%20in%20povezavo%20do%20PR.%20%C4%8Ce%20manjka%20zunanji%20dostop%2C%20dokon%C4%8Daj%20vse%20ostalo%2C%20dokumentiraj%20omejitev%20in%20pripravi%20prenosljivo%20predajo.%20Ne%20izmi%C5%A1ljaj%20si%20testov%20na%20o%C4%8Dalih%20ali%20meritev%20FPS.)**

1. Dovoli dostop do projekta `izakbatagelj-droid/vesela-pekarna`. Kot izhodišče izberi vejo `main`.
2. Odpri sejo v oblaku in izberi način **Auto**, če je na voljo. Če je vnosno polje prazno, vanj kopiraj [GOAL.txt](GOAL.txt). Vse gradivo je že v projektu.
3. Pošlji ukaz in preveri, ali je cilj aktiven. Ob prekinitvi na zadnji razvojni veji uporabi [NADALJUJ.txt](NADALJUJ.txt).

## Gradivo za izvedbo

| Datoteka | Kaj najdeš v njej |
| --- | --- |
| [Vesela_pekarna_PROMPT.md](Vesela_pekarna_PROMPT.md) | Recepti, stranke, 30 dni zgodbe, upravljanje in merila za preizkuse |
| [CLAUDE.md](CLAUDE.md) | Vrstni red izdelave, delo z vejami, preverjanje in predaja |
| [Galerija slik](reference/) | Deset prizorov za oblikovanje prostorov, izdelkov, likov in vmesnika |

Igro razvijaj na ločeni veji. Odpri zahtevek za združitev v `main` in ga pusti v pregled. Rezultate emulatorja in meritve na fizičnih očalih zabeleži ločeno.
