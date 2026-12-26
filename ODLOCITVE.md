# Odločitve

Vsaka vrstica: odločitev, razlog, učinek na igralca, preverjanje.

1. **IWSDK za svet, sejo XR, izvor igralca in semantične vnose; lasten prijem in trki.** Vgrajeni moduli za prijem, fiziko (Havok, 2 MB WASM) in gibanje so izklopljeni. Razlog: pravilo »en predmet, en lastnik«, poravnava na mesta in vrnitev po 2 s živijo v pravilih igre, ne v fizikalnem pogonu. Učinek: nič ne odleti s pulta. Preverjanje: testi lastništva, emulator.
2. **Ena pot za pravila.** VR, testi in simulacija kličejo iste ukaze razreda `Igra`. Kretnje v VR se pretvorijo v ukaz `delaj(...)` z enotami dela. Preverjanje: simulacija 30 dni.
3. **Modeli krmilnikov IWSDK z jsDelivr so izklopljeni.** Specifikacija zahteva vse vire z istega izvora. Rokavice in krmilnik v vadnici so modelirani v kodi. Preverjanje: seznam omrežnih zahtevkov v e2e.
4. **Pekač je obenem pladenj za prenos.** Izdelki gredo na pekač, pekač v pečico in nato v vitrino. Učinek: manj nošenja po en kos. Pekačev je za enega več, kot je pečic (rezervni pladenj).
5. **Sendvič nastane iz pečene žemlje**, kot pravi preglednica receptov, čeprav slika 05 kaže toast. Specifikacija ima prednost pred ilustracijo.
6. **Pisavi Baloo 2 in Caprasimo (OFL)** sta priloženi lokalno, s šumniki. Napisi v VR so izrisani na platno in se osvežijo samo ob spremembi.
