import { narisiIkono } from './ikone';
import type { Plosca } from './plosca';
import { BARVE, brezGumbov, glava, gumb, kartica, listanje, odstavek, potrditev, slika, trak, vrstica, vrsticaZIkono, zaobljen, znacka, type Ikone, type Potrditev } from './risba';
import { besedila } from '../../data/besedila';

/* ---------- 9 trgovina ---------- */
export interface VnosTrgovine {
  id: string; ime: string; ikona: string; stopnja: number; najvisja: number; ucinek: string;
  /** Brez cene = najvišja stopnja. */ cena?: number;
  /** Razlog, zakaj nakup ni mogoč (»Odpre se 8. dan.«, »Manjka ti 40 kovancev.«). */ zaklep?: string;
}
export interface ModelTrgovine { kovanci: number; vnosi: readonly VnosTrgovine[]; stran?: number; sporocilo?: string; potrditev?: Potrditev }
export const NAPRAV_NA_STRAN = 4;
/** Gumbi: kupi.<id>, prejsnja, naslednja, nazaj; v oknu potrdi, preklici. */
export function zaslonTrgovina(p: Plosca, m: ModelTrgovine, ikone: Ikone): void {
  p.narisi((c, w, h, d0) => {
    const d = m.potrditev ? brezGumbov : d0, st = m.stran ?? 0, strani = Math.ceil(m.vnosi.length / NAPRAV_NA_STRAN);
    glava(c, d, w, besedila.zasloniTrgovina.trgovina, { nazaj: true, kovanci: m.kovanci, ikona: 'trgovina' });
    const W = (w - 92 - 18) / 2, H = 238;
    m.vnosi.slice(st * NAPRAV_NA_STRAN, (st + 1) * NAPRAV_NA_STRAN).forEach((v, i) => {
      const x = 46 + (i % 2) * (W + 18), y = 128 + Math.floor(i / 2) * (H + 16), vse = v.cena === undefined;
      kartica(c, x, y, W, H, { r: 26 });
      zaobljen(c, x + 16, y + 16, 118, 118, 24); c.fillStyle = BARVE.bledoTurkizna; c.fill(); slika(c, ikone, v.ikona, x + 75, y + 75, 98, v.ime);
      vrstica(c, v.ime, x + 150, y + 38, W - 168, { vel: 28 });
      for (let s = 0; s < v.najvisja; s++) { zaobljen(c, x + 150 + s * 36, y + 60, 30, 13, 6); c.fillStyle = s < v.stopnja ? BARVE.turkizna : '#E3D2AE'; c.fill(); }
      vrstica(c, `${v.stopnja} / ${v.najvisja}`, x + 158 + v.najvisja * 36, y + 67, 80, { vel: 20, barva: BARVE.drugotno });
      odstavek(c, v.ucinek, x + 150, y + 82, W - 166, 60, { vel: 22, min: 19, razmik: 1.08 });
      if (vse) { kartica(c, x + 16, y + 154, W - 32, 66, { barva: BARVE.bledoTurkizna, rob: BARVE.turkizna }); narisiIkono(c, 'opravljeno', x + 54, y + 187, 42); vrstica(c, besedila.zasloniTrgovina.najvisjaStopnja, x + 88, y + 187, W - 120, { vel: 26 }); }
      else if (v.zaklep) gumb(c, d, { id: `kupi.${v.id}`, napis: v.zaklep, ikona: 'kljucavnica', x: x + 16, y: y + 152, w: W - 32, h: 72, vel: 22, onemogocen: true });
      else gumb(c, d, { id: `kupi.${v.id}`, napis: besedila.zasloniTrgovina.za(v.stopnja ? besedila.zasloniTrgovina.nadgradi : besedila.zasloniTrgovina.kupi, v.cena), ikona: 'kovanec', ikonaDesno: true, x: x + 16, y: y + 150, w: W - 32, h: 76, vrsta: 'glavni', vel: 28 });
    });
    if (strani > 1) listanje(c, d, w / 2, 656, st, strani);
    else odstavek(c, m.sporocilo ?? besedila.zasloniTrgovina.zaZgodboNePotrebujesNobenegaNakupa, 60, 634, w - 120, 46, { vel: 23, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.drugotno });
    if (m.potrditev) potrditev(c, d0, w, h, m.potrditev);
  });
}

/* ---------- 10 okraski ---------- */
export interface Razlicica { id: string; ime: string; /** 1–3 barve za vzorec */ barve: readonly string[]; cena: number; kupljeno: boolean; vRabi: boolean; zaklep?: string }
export interface ModelOkraskov {
  kovanci: number; skupine: readonly { id: string; ime: string; ikona: string }[]; skupina: string; razlicice: readonly Razlicica[];
  /** izbrana (označena) različica */ izbrana: string; predogled?: boolean; potrdiNapis?: string; /** razlog, zakaj potrditev ni mogoča */ potrdiRazlog?: string; /** izbrana različica je že v rabi: ni kaj vrniti */ vRabi?: boolean;
}
/** Gumbi: skupina.<id>, razlicica.<id>, predogled, potrdi, vrni, nazaj. */
export function zaslonOkraski(p: Plosca, m: ModelOkraskov, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniTrgovina.okraski, { nazaj: true, kovanci: m.kovanci, ikona: 'copic' });
    const n = m.skupine.length, r = 552 / n;
    m.skupine.forEach((s, i) => gumb(c, d, { id: `skupina.${s.id}`, napis: s.ime, ikona: s.ikona, x: 46, y: 126 + i * r, w: 236, h: r - 8, vrsta: s.id === m.skupina ? 'glavni' : 'miren', izbran: s.id === m.skupina, vel: 23, r: 20 }, ikone));
    const X = 306, W = (w - X - 46 - 16) / 2, H = 200;
    m.razlicice.slice(0, 4).forEach((v, i) => {
      const x = X + (i % 2) * (W + 16), y = 126 + Math.floor(i / 2) * (H + 14), on = v.id === m.izbrana;
      gumb(c, d, { id: `razlicica.${v.id}`, x, y, w: W, h: H, vrsta: 'miren', izbran: on, r: 26, onemogocen: !!v.zaklep });
      c.save(); zaobljen(c, x + 18, y + 18, W - 36, 86, 18); c.clip(); // vzorec
      c.fillStyle = v.barve[0] ?? BARVE.vanilija; c.fillRect(x, y, W, H);
      if (v.barve[1]) { c.fillStyle = v.barve[1]; for (let q = 0; q < 8; q += 2) c.fillRect(x + 18 + q * (W - 36) / 8, y, (W - 36) / 8, H); }
      if (v.barve[2]) { c.fillStyle = v.barve[2]; c.fillRect(x, y + 84, W, 20); }
      c.restore(); zaobljen(c, x + 18, y + 18, W - 36, 86, 18); c.strokeStyle = BARVE.rob; c.lineWidth = 3; c.stroke();
      vrstica(c, v.ime, x + 20, y + 128, W - 40, { vel: 25 });
      const yy = y + 164;
      if (v.zaklep) { narisiIkono(c, 'kljucavnica', x + 36, yy, 34); vrstica(c, v.zaklep, x + 60, yy, W - 76, { vel: 20, barva: BARVE.sivoBesedilo }); }
      else if (v.vRabi) { narisiIkono(c, 'opravljeno', x + 36, yy, 34); vrstica(c, besedila.zasloniTrgovina.izbrano, x + 60, yy, W - 76, { vel: 22, barva: BARVE.zelena }); }
      else if (v.kupljeno) { narisiIkono(c, 'kljukica', x + 36, yy, 34, BARVE.turkiznaTemna); vrstica(c, besedila.zasloniTrgovina.kupljeno, x + 60, yy, W - 76, { vel: 22 }); }
      else { narisiIkono(c, 'kovanec', x + 36, yy, 34); vrstica(c, String(v.cena), x + 60, yy, 100, { vel: 24 }); }
      if (on) narisiIkono(c, 'opravljeno', x + W - 32, y + 32, 40);
    });
    const Y = 566, b = (w - X - 46 - 24) / 3;
    gumb(c, d, { id: 'predogled', napis: besedila.zasloniTrgovina.predogled, ikona: 'oko', x: X, y: Y, w: b, h: 104, vrsta: 'pomozni', izbran: !!m.predogled, vel: 24 });
    gumb(c, d, { id: 'vrni', napis: besedila.zasloniTrgovina.vrniPrejsnje, x: X + b + 12, y: Y, w: b, h: 104, vrsta: 'miren', vel: 24, onemogocen: !!m.vRabi });
    gumb(c, d, { id: 'potrdi', napis: m.potrdiNapis ?? besedila.zasloniTrgovina.potrdi, x: X + 2 * (b + 12), y: Y, w: b, h: 104, vrsta: 'glavni', vel: 28, onemogocen: !!m.potrdiRazlog, ...(m.potrdiRazlog ? { podnapis: m.potrdiRazlog } : {}) });
  });
}

/* ---------- 11 dosežki ---------- */
export type SkupinaDosezkov = 'peka' | 'strezba' | 'gostje' | 'napredek' | 'minigre';
export interface ModelDosezkov {
  skupina: SkupinaDosezkov; opravljenih: number; vseh: number;
  /** vsi iz izbrane skupine; zaslon sam razdeli strani po 5 */ seznam: readonly { ime: string; opis: string; vrednost: number; cilj: number; dosezen: boolean }[]; stran?: number;
}
export const DOSEZKOV_NA_STRAN = 5;
/** Gumbi: skupina.peka|strezba|gostje|napredek|minigre, prejsnja, naslednja, nazaj. */
export function zaslonDosezki(p: Plosca, m: ModelDosezkov, _ikone: Ikone): void {
  const sk = [['peka', besedila.zasloniTrgovina.peka, 'pecica'], ['strezba', besedila.zasloniTrgovina.strezba, 'vrecka'], ['gostje', besedila.zasloniTrgovina.gostje, 'vesel'], ['napredek', besedila.zasloniTrgovina.napredek, 'zvezda'], ['minigre', besedila.zasloniTrgovina.miniIgre, 'igre']] as const;
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniTrgovina.dosezki, { nazaj: true, ikona: 'pokal' });
    vrstica(c, `${m.opravljenih} / ${m.vseh}`, w - 50, 78, 130, { vel: 30, poravnava: 'desno' });
    const b = (w - 92 - 40) / 5;
    sk.forEach(([id, napis, ikona], i) => gumb(c, d, { id: `skupina.${id}`, napis, ikona, x: 46 + i * (b + 10), y: 126, w: b, h: 68, vrsta: id === m.skupina ? 'glavni' : 'miren', izbran: id === m.skupina, vel: 22 }));
    const st = m.stran ?? 0, strani = Math.ceil(m.seznam.length / DOSEZKOV_NA_STRAN), H = strani > 1 ? 80 : 92;
    m.seznam.slice(st * DOSEZKOV_NA_STRAN, (st + 1) * DOSEZKOV_NA_STRAN).forEach((q, i) => {
      const y = 208 + i * H; kartica(c, 46, y, w - 92, H - 9, { barva: q.dosezen ? BARVE.bledoRumena : BARVE.kartica, rob: q.dosezen ? BARVE.rumenaTemna : BARVE.rob, r: 20 });
      const cy = y + (H - 9) / 2; narisiIkono(c, q.dosezen ? 'pokal' : 'kljucavnica', 92, cy, q.dosezen ? 58 : 46);
      vrstica(c, q.ime, 136, cy - 16, 500, { vel: 26 }); vrstica(c, q.opis, 136, cy + 16, 508, { vel: 21, barva: BARVE.drugotno });
      if (q.dosezen) { narisiIkono(c, 'opravljeno', w - 92, cy, 46); znacka(c, besedila.zasloniTrgovina.dosezeno, w - 260, cy, { barva: BARVE.zelena }); }
      else { trak(c, 664, cy - 4, 276, 20, q.vrednost / q.cilj); vrstica(c, `${q.vrednost} / ${q.cilj}`, 802, cy - 20, 270, { vel: 20, poravnava: 'sredina' }); }
    });
    listanje(c, d, w / 2, 654, st, strani);
  });
}

/* ---------- 12 mini igre ---------- */
export interface ModelMiniIger { igre: readonly { id: string; ime: string; opis: string; ikona: string; rekord?: string; zaklep?: string }[]; mirnaVaja: boolean }
/** Gumbi: igraj.<id>, mirna, nazaj. */
export function zaslonMiniIger(p: Plosca, m: ModelMiniIger, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniTrgovina.miniIgre, { nazaj: true, ikona: 'igre' });
    m.igre.forEach((g, i) => {
      const y = 124 + i * 92; kartica(c, 46, y, w - 92, 84, { r: 22 });
      slika(c, ikone, g.ikona, 96, y + 42, 68, g.ime);
      vrstica(c, g.ime, 144, y + 26, 440, { vel: 26 }); vrstica(c, g.opis, 144, y + 58, 440, { vel: 21, barva: BARVE.drugotno });
      if (g.rekord) { narisiIkono(c, 'pokal', 622, y + 42, 40); vrstica(c, g.rekord, 648, y + 42, 112, { vel: 22 }); } else vrstica(c, besedila.zasloniTrgovina.seBrezRekorda, 604, y + 42, 156, { vel: 20, barva: BARVE.drugotno });
      gumb(c, d, { id: `igraj.${g.id}`, napis: g.zaklep ?? besedila.zasloniTrgovina.igraj, x: 774, y: y + 8, w: 168, h: 68, vrsta: 'glavni', vel: g.zaklep ? 20 : 28, onemogocen: !!g.zaklep });
    });
    kartica(c, 46, 594, w - 92, 84, { barva: BARVE.bledoTurkizna, rob: BARVE.turkizna, r: 24 }); narisiIkono(c, 'list', 96, 636, 56);
    vrstica(c, besedila.zasloniTrgovina.mirnaVaja, 144, 620, 400, { vel: 26 }); vrstica(c, besedila.zasloniTrgovina.brezUreInBrezKazniRekord, 144, 652, 520, { vel: 21, barva: BARVE.drugotno });
    gumb(c, d, { id: 'mirna', napis: m.mirnaVaja ? besedila.zasloniTrgovina.vklopljeno : besedila.zasloniTrgovina.izklopljeno, x: 740, y: 604, w: 202, h: 66, vrsta: m.mirnaVaja ? 'pomozni' : 'miren', vel: 25, r: 33 });
  });
}
export interface ModelNavodil { ime: string; ikona: string; koraki: readonly { ikona: string; besedilo: string }[]; cilj: string; mirna: boolean }
/** Gumba: zacni, nazaj. */
export function zaslonNavodil(p: Plosca, m: ModelNavodil, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, m.ime, { nazaj: true });
    const n = m.koraki.length, r = Math.min(112, 340 / n), y0 = 130 + (340 - r * n) / 2;
    m.koraki.forEach((k, i) => {
      const y = y0 + i * r; kartica(c, 60, y, w - 120, r - 12, { r: 24 });
      vrstica(c, `${i + 1}.`, 100, y + (r - 12) / 2, 50, { vel: 32, poravnava: 'sredina', barva: BARVE.turkiznaTemna });
      vrsticaZIkono(c, ikone, k.ikona, k.besedilo, 136, y, w - 220, r - 12, { vel: 28, ikonaVel: Math.min(76, r - 20) });
    });
    kartica(c, 60, 482, w - 120, 80, { barva: BARVE.bledoRumena, rob: BARVE.rumenaTemna, r: 24 }); narisiIkono(c, m.mirna ? 'list' : 'zvezda', 108, 522, 54);
    odstavek(c, m.cilj, 146, 486, w - 226, 72, { vel: 26, navpicno: 'sredina' });
    gumb(c, d, { id: 'zacni', napis: m.mirna ? besedila.zasloniTrgovina.zacniMirnoVajo : besedila.zasloniTrgovina.zacni, ikona: 'igraj', ikonaDesno: true, x: w / 2 - 210, y: 582, w: 420, h: 92, vrsta: 'glavni', vel: 36, r: 34 });
  });
}
export interface ModelRezultata { ime: string; ikona: string; naslov: string; rezultat: string; opis: string; ocena: 0 | 1 | 2 | 3; rekord?: string; novRekord?: boolean }
/** Gumba: znova, nazaj (Nazaj v pekarno). */
export function zaslonRezultata(p: Plosca, m: ModelRezultata, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    vrstica(c, m.naslov, w / 2, 84, w - 120, { vel: 50, poravnava: 'sredina' }); vrstica(c, m.ime, w / 2, 136, w - 120, { vel: 25, poravnava: 'sredina', barva: BARVE.drugotno });
    kartica(c, 60, 170, w - 120, 380, { r: 32 }); slika(c, ikone, m.ikona, 230, 330, 200, m.ime);
    for (let i = 0; i < 3; i++) narisiIkono(c, i < m.ocena ? 'zvezda' : 'zvezdaPrazna', 530 + i * 104, 246, 92);
    vrstica(c, m.rezultat, 634, 352, 540, { vel: 58, poravnava: 'sredina' });
    odstavek(c, m.opis, 380, 392, 508, 70, { vel: 26, poravnava: 'sredina', navpicno: 'sredina' });
    if (m.novRekord) znacka(c, besedila.zasloniTrgovina.novRekord, 634, 500, { sredina: true, vel: 27, barva: BARVE.koralnaTemna }); else if (m.rekord) vrstica(c, besedila.zasloniTrgovina.rekord(m.rekord), 634, 500, 500, { vel: 25, poravnava: 'sredina', barva: BARVE.drugotno });
    const b = (w - 138) / 2;
    gumb(c, d, { id: 'nazaj', napis: besedila.zasloniTrgovina.nazajVPekarno, ikona: 'hisa', x: 60, y: 576, w: b, h: 96, vrsta: 'pomozni', vel: 30 }); gumb(c, d, { id: 'znova', napis: besedila.zasloniTrgovina.znova, ikona: 'ponovi', x: 78 + b, y: 576, w: b, h: 96, vrsta: 'glavni', vel: 36 });
  });
}
