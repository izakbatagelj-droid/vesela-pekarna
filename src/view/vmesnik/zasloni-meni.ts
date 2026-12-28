import { narisiIkono } from './ikone';
import type { Plosca } from './plosca';
import {
  BARVE, brezGumbov, glava, gumb, kartica, kovanci, listici, odstavek, okrogla, potrditev, slika, vrstica, vrsticaZIkono, zaobljen, znacka, zvezdice,
  type Ikone, type Potrditev,
} from './risba';
import { besedila } from '../../data/besedila';

export type Tezavnost = 'lahka' | 'srednja' | 'tezka';
export const IME_TEZAVNOSTI: Record<Tezavnost, string> = { lahka: besedila.zasloniMeni.lahka, srednja: besedila.zasloniMeni.srednja, tezka: besedila.zasloniMeni.tezka };
/** Ikone poglavij po vrsti (0..4). */
export const IKONE_POGLAVIJ = ['vas', 'trznica', 'zima', 'morje', 'mesto'] as const;

/* ---------- 1 glavni meni ---------- */
export type MeniId = 'nadaljuj' | 'zgodba' | 'neskoncni' | 'brezcasa' | 'prosto' | 'minigre' | 'trgovina' | 'okraski' | 'dosezki' | 'nastavitve' | 'kako' | 'menjaj';
export interface ModelMenija {
  /** Npr. »4. dan • Majhna pekarna«. */
  nadaljujPodnapis: string;
  zvezdice: number; kovanci: number;
  /** Zaklenjene možnosti z razlogom. */
  onemogoceno?: Partial<Record<MeniId, string>>;
}
/** Gumbi: nadaljuj, zgodba, neskoncni, brezcasa, prosto, minigre, trgovina, okraski, dosezki, nastavitve, kako, menjaj. */
export function zaslonMeni(p: Plosca, m: ModelMenija, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    const G = (id: MeniId, napis: string, ikona: string, x: number, y: number, W: number, H: number): void => {
      const raz = m.onemogoceno?.[id];
      gumb(c, d, { id, napis, ikona: raz ? 'kljucavnica' : ikona, x, y, w: W, h: H, vrsta: 'miren', vel: 25, ...(raz ? { onemogocen: true, podnapis: raz } : {}) }, ikone);
    };
    // levo: znamka in glavno dejanje
    narisiIkono(c, 'zemljica', 218, 134, 156); listici(c, 126, 134, 44); listici(c, 310, 134, 44, true);
    vrstica(c, besedila.zasloniMeni.vesela, 218, 252, 340, { vel: 74, naslovna: true, poravnava: 'sredina' });
    vrstica(c, 'pekarna', 218, 326, 340, { vel: 74, naslovna: true, poravnava: 'sredina' });
    kartica(c, 60, 386, 316, 62, { r: 31 });
    narisiIkono(c, 'zvezda', 100, 417, 42); vrstica(c, `${m.zvezdice} / 90`, 126, 417, 90, { vel: 25 });
    kovanci(c, m.kovanci, 356, 417, 25, true);
    const raz = m.onemogoceno?.nadaljuj;
    gumb(c, d, { id: 'nadaljuj', napis: besedila.zasloniMeni.nadaljuj, podnapis: raz ?? m.nadaljujPodnapis, ikona: 'igraj', x: 56, y: 474, w: 324, h: 132, vrsta: 'glavni', vel: 42, r: 34, onemogocen: !!raz }, ikone);
    vrstica(c, besedila.zasloniMeni.doberDanVPekarni, 218, 642, 320, { vel: 22, poravnava: 'sredina', barva: BARVE.drugotno });
    // desno: dve skupini
    const X = 416, W = w - X - 50, W2 = (W - 16) / 2;
    vrstica(c, besedila.zasloniMeni.igraj, X + 4, 66, W, { vel: 30 });
    G('zgodba', besedila.zasloniMeni.zgodba, 'knjiga', X, 92, W2, 72); G('neskoncni', besedila.zasloniMeni.neskoncniDan, 'neskoncno', X + W2 + 16, 92, W2, 72);
    G('brezcasa', besedila.zasloniMeni.brezCasa, 'list', X, 178, W2, 72); G('prosto', besedila.zasloniMeni.prostoPecenje, 'gneti', X + W2 + 16, 178, W2, 72);
    G('minigre', besedila.zasloniMeni.miniIgre, 'igre', X, 264, W, 72);
    vrstica(c, besedila.zasloniMeni.pekarna, X + 4, 378, W, { vel: 30 });
    G('trgovina', besedila.zasloniMeni.trgovina, 'trgovina', X, 404, W2, 78); G('okraski', besedila.zasloniMeni.okraski, 'copic', X + W2 + 16, 404, W2, 78);
    G('dosezki', besedila.zasloniMeni.dosezki, 'pokal', X, 498, W2, 78); G('nastavitve', besedila.zasloniMeni.nastavitve, 'zobnik', X + W2 + 16, 498, W2, 78);
    G('kako', besedila.zasloniMeni.kakoIgram, 'vprasaj', X, 592, W2, 78); G('menjaj', besedila.zasloniMeni.menjajIgro, 'shrani', X + W2 + 16, 592, W2, 78);
  });
}

/* ---------- 2 shranjene igre ---------- */
export interface MestoIgre { dan: number; poglavje: string; poglavjeSt: number; zvezdice: number; kovanci: number; tezavnost: Tezavnost; /** npr. »Poškodovan zapis. Obnovi kopijo.« */ opozorilo?: string; /** ali obstaja dobra varnostna kopija */ obnovljivo?: boolean }
export interface ModelMest { mesta: readonly (MestoIgre | null)[]; /** indeks trenutno igrane */ izbrano?: number; potrditev?: Potrditev; nazaj?: boolean; sporocilo?: string }
/** Gumbi: mesto.N.nadaljuj, mesto.N.izbrisi, mesto.N.nova, mesto.N.obnovi (ob opozorilu), nazaj; v oknu potrdi, preklici. */
export function zaslonMest(p: Plosca, m: ModelMest, ikone: Ikone): void {
  p.narisi((c, w, h, d0) => {
    const d = m.potrditev ? brezGumbov : d0;
    glava(c, d, w, besedila.zasloniMeni.izberiIgro, { nazaj: m.nazaj ?? false });
    const W = 286, R = (w - 3 * W - 92) / 2;
    m.mesta.forEach((s, i) => {
      const x = 46 + i * (W + R), y = 134, H = 470, cx = x + W / 2;
      kartica(c, x, y, W, H, { r: 28, ...(m.izbrano === i ? { rob: BARVE.turkizna, debelina: 6 } : {}) });
      znacka(c, besedila.zasloniMeni.mesto(i + 1), cx, y + 36, { sredina: true, vel: 22 });
      if (!s) {
        narisiIkono(c, 'plus', cx, y + 190, 96, '#CDB58C');
        vrstica(c, besedila.zasloniMeni.praznoMesto, cx, y + 284, W - 30, { vel: 27, poravnava: 'sredina', barva: BARVE.drugotno });
        gumb(c, d, { id: `mesto.${i}.nova`, napis: besedila.zasloniMeni.novaIgra, x: x + 20, y: y + H - 100, w: W - 40, h: 80, vrsta: 'glavni', vel: 30 });
        return;
      }
      narisiIkono(c, IKONE_POGLAVIJ[s.poglavjeSt] ?? 'vas', cx, y + 112, 96);
      vrstica(c, besedila.zasloniMeni.dan(s.dan), cx, y + 192, W - 30, { vel: 38, poravnava: 'sredina' });
      odstavek(c, s.poglavje, x + 18, y + 214, W - 36, 34, { vel: 23, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.drugotno });
      if (s.opozorilo) {
        vrsticaZIkono(c, ikone, 'opozorilo', s.opozorilo, x + 18, y + 254, W - 36, 84, { vel: 21, ikonaVel: 42 });
      } else {
        narisiIkono(c, 'zvezda', x + 44, y + 282, 38); vrstica(c, `${s.zvezdice} / 90`, x + 68, y + 282, 90, { vel: 23 });
        kovanci(c, s.kovanci, x + W - 20, y + 282, 23, true);
        vrstica(c, besedila.zasloniMeni.tezavnost(IME_TEZAVNOSTI[s.tezavnost].toLowerCase()), cx, y + 324, W - 30, { vel: 20, poravnava: 'sredina', barva: BARVE.drugotno });
      }
      gumb(c, d, { id: `mesto.${i}.${s.opozorilo ? 'obnovi' : 'nadaljuj'}`, napis: s.opozorilo ? besedila.zasloniMeni.obnovi : besedila.zasloniMeni.nadaljuj, x: x + 20, y: y + H - 114, w: W - 118, h: 88, vrsta: 'glavni', vel: 27, onemogocen: !!s.opozorilo && s.obnovljivo === false });
      gumb(c, d, { id: `mesto.${i}.izbrisi`, ikona: 'smeti', x: x + W - 86, y: y + H - 114, w: 66, h: 88, vrsta: 'nevaren' });
    });
    odstavek(c, m.sporocilo ?? besedila.zasloniMeni.vsakaIgraImaSvojNapredekShranjuje, 60, 618, w - 120, 52, { vel: 23, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.drugotno });
    if (m.potrditev) potrditev(c, d0, w, h, m.potrditev);
  });
}

export interface ModelNoveIgre { mesto: number; izbrana: Tezavnost }
/** Gumbi: tezavnost.lahka, tezavnost.srednja, tezavnost.tezka, zacni, nazaj. */
export function zaslonNoveIgre(p: Plosca, m: ModelNoveIgre, ikone: Ikone): void {
  const opisi: [Tezavnost, string, string][] = [
    ['lahka', 'vesel', besedila.zasloniMeni.gostjeSoZeloPotrpezljiviPecicaTe],
    ['srednja', 'zemljica', besedila.zasloniMeni.praviPekovskiDanNarocilJeRavno],
    ['tezka', 'ura', besedila.zasloniMeni.gostjePrihajajoHitrejeNarocilaSoVecja]];
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniMeni.izberiTezavnost, { nazaj: true });
    opisi.forEach(([id, ik, opis], i) => {
      const y = 134 + i * 132, on = m.izbrana === id;
      gumb(c, d, { id: `tezavnost.${id}`, x: 60, y, w: w - 120, h: 118, vrsta: 'miren', izbran: on, r: 28 });
      slika(c, ikone, ik, 128, y + 54, 82);
      vrstica(c, IME_TEZAVNOSTI[id], 192, y + 54, 160, { vel: 33 });
      odstavek(c, opis, 366, y + 12, 480, 84, { vel: 24, navpicno: 'sredina' });
      narisiIkono(c, on ? 'opravljeno' : 'prazno', w - 102, y + 54, 50);
    });
    vrstica(c, besedila.zasloniMeni.tezavnostLahkoPoznejeSpremenisVNastavitvah, w / 2, 552, w - 120, { vel: 23, poravnava: 'sredina', barva: BARVE.drugotno });
    gumb(c, d, { id: 'zacni', napis: besedila.zasloniMeni.zacniIgro, ikona: 'igraj', ikonaDesno: true, x: w / 2 - 190, y: 580, w: 380, h: 94, vrsta: 'glavni', vel: 38, r: 34 });
  });
}

/* ---------- 3 izbira dneva ---------- */
export interface ModelIzbireDni { poglavja: readonly string[]; /** 30 vnosov po vrsti */ dnevi: readonly { zvezdice: number; odklenjen: boolean; trenutni?: boolean }[]; zvezdice: number }
/** Gumbi: dan.1 … dan.30, nazaj. */
export function zaslonDni(p: Plosca, m: ModelIzbireDni, _ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniMeni.izberiDan, { nazaj: true });
    vrstica(c, `${m.zvezdice} / 90`, w - 52, 78, 130, { vel: 28, poravnava: 'desno' }); narisiIkono(c, 'zvezda', w - 172, 78, 44);
    for (let r = 0; r < 5; r++) {
      const y = 122 + r * 111, dn = m.dnevi.slice(r * 6, r * 6 + 6), od = dn.some((q) => q.odklenjen);
      kartica(c, 42, y, w - 84, 103, { r: 24, barva: od ? BARVE.kartica : '#F6EBD3' });
      narisiIkono(c, IKONE_POGLAVIJ[r]!, 92, y + 51, 66);
      odstavek(c, m.poglavja[r] ?? '', 134, y + 10, 144, 83, { vel: 23, navpicno: 'sredina' });
      dn.forEach((q, i) => {
        const x = 290 + i * 110, st = r * 6 + i + 1;
        gumb(c, d, { id: `dan.${st}`, x, y: y + 9, w: 102, h: 86, vrsta: q.trenutni ? 'glavni' : 'miren', onemogocen: !q.odklenjen, r: 20 });
        if (q.odklenjen) { vrstica(c, String(st), x + 51, y + 34, 80, { vel: 34, poravnava: 'sredina' }); zvezdice(c, q.zvezdice, 3, x + 51, y + 68, 27, 28); }
        else { vrstica(c, String(st), x + 30, y + 48, 40, { vel: 26, poravnava: 'sredina', barva: BARVE.sivoBesedilo }); narisiIkono(c, 'kljucavnica', x + 68, y + 47, 38); }
      });
    }
  });
}

/* ---------- 7 premor ---------- */
export interface ModelPremora { skupna?: boolean; gost?: boolean; podnaslov?: string; /** Npr. v prostem pečenju »Pospravi in končaj«. */ zakljuciNapis?: string; brezZakljucka?: string; potrditev?: Potrditev }
/** Gumbi: nadaljuj, nastavitve, kako, vadnica, zakljuci, meni; v oknu potrdi, preklici. */
export function zaslonPremor(p: Plosca, m: ModelPremora, ikone: Ikone): void {
  p.narisi((c, w, h, d0) => {
    const d = m.potrditev ? brezGumbov : d0, X = 60, W = w - 120, W2 = (W - 18) / 2;
    vrstica(c, besedila.zasloniMeni.premor, w / 2, 84, W, { vel: 54, poravnava: 'sredina' }); listici(c, w / 2 - 122, 84, 38); listici(c, w / 2 + 122, 84, 38, true);
    vrstica(c, m.podnaslov ?? besedila.zasloniMeni.uraInPecicePocakajo, w / 2, 136, W, { vel: 24, poravnava: 'sredina', barva: BARVE.drugotno });
    gumb(c, d, { id: 'nadaljuj', napis: besedila.zasloniMeni.nadaljuj, ikona: 'igraj', x: X, y: 168, w: W, h: 100, vrsta: 'glavni', vel: 40, r: 34 }, ikone);
    const G = (id: string, napis: string, ikona: string, k: number, r: number, vrsta: 'miren' | 'pomozni' = 'miren', raz?: string): void =>
      gumb(c, d, { id, napis, ikona, x: X + k * (W2 + 18), y: 288 + r * 98, w: W2, h: 82, vrsta, vel: 27, ...(raz ? { onemogocen: true, podnapis: raz } : {}) }, ikone);
    if (!m.gost) G('nastavitve', besedila.zasloniMeni.nastavitve, 'zobnik', 0, 0); G('kako', besedila.zasloniMeni.kakoIgram, 'vprasaj', 1, 0);
    if (!m.skupna) G('vadnica', besedila.zasloniMeni.ponoviVadnico, 'stranski', 0, 1); if (!m.gost) G('zakljuci', m.zakljuciNapis ?? besedila.zasloniMeni.zakljuciDan, 'vrecka', 1, 1, 'miren', m.brezZakljucka);
    gumb(c, d, { id: m.skupna ? 'nazajVSplet' : 'meni', napis: m.skupna ? besedila.dvoje.koncajPovezavo : besedila.zasloniMeni.glavniMeni, ikona: 'hisa', x: X, y: 484, w: W, h: 78, vrsta: 'pomozni', vel: 28 }, ikone);
    if (m.potrditev) potrditev(c, d0, w, h, m.potrditev);
  });
}

/* ---------- 8 nastavitve ---------- */
export interface ModelNastavitev {
  /** 0..10 */ glasba: number; /** 0..10 */ ucinki: number; zvok: boolean; polozaj: 'sedim' | 'stojim';
  /** višina pulta v centimetrih */ visinaCm: number; vibracije: boolean; tezavnost: Tezavnost; /** prosta hoja namesto teleporta */ hoja?: boolean; puscica?: boolean; dobava?: boolean;
}
/** Gumbi: glasba.manj, glasba.vec, ucinki.manj, ucinki.vec, zvok, polozaj.sedim, polozaj.stojim, visina.manj, visina.vec, visina.umeri, vibracije, tezavnost.lahka|srednja|tezka, hoja, puscica, dobava, sumniki, nazaj. */
export function zaslonNastavitve(p: Plosca, m: ModelNastavitev, _ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniMeni.nastavitve, { nazaj: true });
    const W = 446, X = [46, w - 46 - W] as const;
    const polje = (k: 0 | 1, y: number, h: number, ikona: string, naslov: string): number => { kartica(c, X[k], y, W, h); narisiIkono(c, ikona, X[k] + 42, y + 36, 40, BARVE.turkiznaTemna); vrstica(c, naslov, X[k] + 74, y + 36, W - 96, { vel: 26 }); return X[k]; };
    const stopnje = (id: string, x: number, y: number, n: number): void => {
      okrogla(c, d, `${id}.manj`, x + 52, y, 64, 'minus', 'pomozni', n <= 0); okrogla(c, d, `${id}.vec`, x + W - 52, y, 64, 'plus', 'pomozni', n >= 10);
      for (let i = 0; i < 10; i++) { zaobljen(c, x + 100 + i * 25, y - 14, 18, 28, 7); c.fillStyle = i < n ? BARVE.turkizna : '#EBDCBD'; c.fill(); }
    };
    const stikalo = (id: string, x: number, y: number, on: boolean): void => {
      gumb(c, d, { id, x: x + W - 176, y: y - 32, w: 156, h: 64, napis: on ? besedila.zasloniMeni.vklopljeno : besedila.zasloniMeni.izklopljeno, vrsta: on ? 'pomozni' : 'miren', vel: 21, r: 32 });
    };
    let x = polje(0, 126, 138, 'nota', besedila.zasloniMeni.glasba); stopnje('glasba', x, 216, m.glasba);
    x = polje(0, 276, 138, 'zvocnik', besedila.zasloniMeni.ucinki); stopnje('ucinki', x, 366, m.ucinki);
    x = polje(0, 426, 72, m.zvok ? 'zvocnik' : 'zvocnikIzklop', besedila.zasloniMeni.zvok); stikalo('zvok', x, 463, m.zvok);
    x = polje(0, 510, 72, 'vibracije', besedila.zasloniMeni.vibracije); stikalo('vibracije', x, 547, m.vibracije);
    x = polje(1, 126, 138, m.polozaj === 'sedim' ? 'sedi' : 'stoji', besedila.zasloniMeni.kakoIgras);
    const w2 = (W - 52) / 2;
    gumb(c, d, { id: 'polozaj.sedim', napis: besedila.zasloniMeni.sedim, x: x + 20, y: 184, w: w2, h: 66, vrsta: m.polozaj === 'sedim' ? 'glavni' : 'miren', izbran: m.polozaj === 'sedim', vel: 25 });
    gumb(c, d, { id: 'polozaj.stojim', napis: besedila.zasloniMeni.stojim, x: x + 32 + w2, y: 184, w: w2, h: 66, vrsta: m.polozaj === 'stojim' ? 'glavni' : 'miren', izbran: m.polozaj === 'stojim', vel: 25 });
    x = polje(1, 276, 222, 'visina', besedila.zasloniMeni.visinaPulta);
    okrogla(c, d, 'visina.manj', x + 52, 366, 64, 'minus'); okrogla(c, d, 'visina.vec', x + W - 52, 366, 64, 'plus');
    vrstica(c, besedila.zasloniMeni.cm(m.visinaCm), x + W / 2, 366, 200, { vel: 36, poravnava: 'sredina' });
    gumb(c, d, { id: 'visina.umeri', napis: besedila.zasloniMeni.umeriVisino, ikona: 'dlan', x: x + 60, y: 414, w: W - 120, h: 70, vrsta: 'glavni', vel: 26 });
    x = polje(1, 510, 152, 'tezavnost', besedila.zasloniMeni.tezavnost2); const w3 = (W - 56) / 3;
    (['lahka', 'srednja', 'tezka'] as const).forEach((t, i) => gumb(c, d, { id: `tezavnost.${t}`, napis: IME_TEZAVNOSTI[t], x: x + 18 + i * (w3 + 10), y: 576, w: w3, h: 70, vrsta: m.tezavnost === t ? 'glavni' : 'miren', izbran: m.tezavnost === t, vel: 23 }));
    gumb(c, d, { id: 'hoja', napis: m.hoja === false ? besedila.zasloniMeni.premikSkok : besedila.zasloniMeni.premikHoja, x: X[0], y: 594, w: 114, h: 68, vrsta: 'glavni', vel: 19 });
    gumb(c, d, { id: 'puscica', napis: m.puscica === false ? besedila.zasloniMeni.puscicaNe : besedila.zasloniMeni.puscicaDa, x: X[0] + 121, y: 594, w: 118, h: 68, vrsta: m.puscica === false ? 'miren' : 'glavni', vel: 19 });
    gumb(c, d, { id: 'dobava', napis: m.dobava === false ? besedila.dobava.dobavaNe : besedila.dobava.dobavaDa, x: X[0] + 246, y: 594, w: 118, h: 68, vrsta: m.dobava === false ? 'miren' : 'glavni', vel: 19 });
    gumb(c, d, { id: 'sumniki', napis: besedila.zasloniMeni.crkeCSZ, x: X[0] + 371, y: 594, w: W - 371, h: 68, vrsta: 'miren', vel: 19 });
  });
}
