import { narisiIkono } from './ikone';
import { mulberry } from '../kit/snovi';
import type { Plosca } from './plosca';
import { BARVE, gumb, kartica, kovanci, listici, odstavek, okrogla, slika, vrstica, vrsticaZIkono, znacka, zvezdice, type Ikone, type Platno } from './risba';
import { IKONE_POGLAVIJ } from './zasloni-meni';
import { besedila } from '../../data/besedila';

/* ---------- 4 uvod v dan ---------- */
export interface ModelUvoda {
  dan: number; poglavje: string; poglavjeSt: number; naslov: string; zgodba: string; cilj: string; izziva: readonly [string, string];
  /** ime izdelka v imenovalniku */ novRecept?: { id: string; ime: string };
  /** najboljši dosedanji rezultat pri ponovitvi */ najboljse?: number;
  gumb?: string;
}
/** Gumba: odpri, nazaj. */
export function zaslonUvod(p: Plosca, m: ModelUvoda, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    okrogla(c, d, 'nazaj', 78, 78, 64, 'levo');
    narisiIkono(c, IKONE_POGLAVIJ[m.poglavjeSt] ?? 'vas', 158, 76, 74);
    vrstica(c, besedila.zasloniDan.dan(m.dan), 208, 58, 300, { vel: 40 }); vrstica(c, m.poglavje, 208, 98, 340, { vel: 23, barva: BARVE.drugotno });
    if (m.najboljse) { vrstica(c, besedila.zasloniDan.najboljse, w - 218, 78, 170, { vel: 21, poravnava: 'desno', barva: BARVE.drugotno }); zvezdice(c, m.najboljse, 3, w - 130, 78, 46, 48); }
    const L = m.novRecept ? 540 : 880;
    odstavek(c, m.naslov, 56, 136, L, 96, { vel: 46, min: 32, navpicno: 'sredina', razmik: 1.02 });
    odstavek(c, m.zgodba, 56, 240, L, 118, { vel: 26, min: 21 });
    if (m.novRecept) {
      kartica(c, 632, 136, 314, 220, { barva: BARVE.bledoTurkizna, rob: BARVE.turkizna, r: 28, debelina: 4 });
      znacka(c, besedila.zasloniDan.novRecept, 789, 166, { sredina: true, vel: 22 });
      slika(c, ikone, m.novRecept.id, 789, 250, 126, m.novRecept.ime); vrstica(c, m.novRecept.ime, 789, 332, 280, { vel: 29, poravnava: 'sredina' });
    }
    kartica(c, 54, 376, w - 108, 88, { barva: BARVE.bledoRumena, rob: BARVE.rumenaTemna, r: 24, debelina: 4 });
    narisiIkono(c, 'zvezda', 104, 420, 62); vrstica(c, besedila.zasloniDan.glavniCilj, 148, 401, 300, { vel: 21, barva: '#6B4A08' });
    odstavek(c, m.cilj, 148, 411, w - 226, 46, { vel: 30, navpicno: 'sredina' });
    const W2 = (w - 108 - 18) / 2;
    m.izziva.forEach((s, i) => {
      const x = 54 + i * (W2 + 18); kartica(c, x, 480, W2, 94, { r: 22 });
      narisiIkono(c, 'zvezda', x + 42, 527, 46); odstavek(c, s, x + 78, 486, W2 - 94, 82, { vel: 24, navpicno: 'sredina' });
    });
    gumb(c, d, { id: 'odpri', napis: m.gumb ?? besedila.zasloniDan.odpriPekarno, ikona: 'igraj', ikonaDesno: true, x: w / 2 - 230, y: 590, w: 460, h: 92, vrsta: 'glavni', vel: 38, r: 34 });
  });
}

/* ---------- 5 povzetek dneva ---------- */
export interface ModelPovzetka {
  uspeh: boolean; /** »4. dan je uspel!« / »Skoraj ti je uspelo.« */ naslov: string; podnaslov?: string;
  zasluzek: number; gostje: number; odhodi?: number;
  /** 3 zvezdice: glavni cilj in dva izziva */ zvezdice: readonly { opis: string; dosezeno: boolean }[];
  nagrada?: string; /** naslednji odklep */ odklep?: { id: string; besedilo: string };
  /** Drugi način: vrednost namesto zvezdic, npr. rekord neskončnega dne. */ rekord?: { besedilo: string; nov: boolean };
  gost?: boolean;
  /** Naslednji dan na voljo. */ naprej: boolean; naprejNapis?: string;
}
/** Gumbi: naprej, ponovi (ne pri rekordu), meni. */
export function zaslonPovzetek(p: Plosca, m: ModelPovzetka, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    vrstica(c, m.naslov, w / 2, 80, w - 260, { vel: 50, poravnava: 'sredina' });
    if (m.uspeh) { listici(c, 136, 84, 46); listici(c, w - 136, 84, 46, true); }
    if (m.podnaslov) odstavek(c, m.podnaslov, 80, 114, w - 160, 40, { vel: 25, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.drugotno });
    // levo zvezdice
    kartica(c, 50, 164, 540, 332, { r: 28 });
    if (m.rekord) {
      narisiIkono(c, 'pokal', 320, 264, 140); if (m.rekord.nov) znacka(c, besedila.zasloniDan.novRekord, 320, 360, { sredina: true, barva: BARVE.koralnaTemna, vel: 24 });
      odstavek(c, m.rekord.besedilo, 80, 386, 480, 92, { vel: 30, poravnava: 'sredina', navpicno: 'sredina' });
    } else {
      m.zvezdice.forEach((z, i) => {
        const vel = i === 1 ? 104 : 86; narisiIkono(c, z.dosezeno ? 'zvezda' : 'zvezdaPrazna', 320 + (i - 1) * 112, 232 - (i === 1 ? 8 : 0), vel);
      });
      m.zvezdice.forEach((z, i) => {
        const y = 296 + i * 64; narisiIkono(c, z.dosezeno ? 'opravljeno' : 'prazno', 90, y + 30, 40);
        odstavek(c, z.opis, 124, y, 446, 60, { vel: 25, navpicno: 'sredina', barva: z.dosezeno ? BARVE.besedilo : BARVE.drugotno });
      });
    }
    // desno izkupiček
    const X = 610, W = w - X - 50;
    kartica(c, X, 164, W, 92); vrstica(c, besedila.zasloniDan.zasluzek, X + 22, 210, 150, { vel: 25 }); kovanci(c, m.zasluzek, X + W - 22, 210, 34, true);
    kartica(c, X, 268, W, 72); vrstica(c, besedila.zasloniDan.postrezeniGostje, X + 22, 304, 230, { vel: 25 }); vrstica(c, String(m.gostje), X + W - 24, 304, 70, { vel: 34, poravnava: 'desno' });
    let y = 352;
    if (m.odhodi) { vrstica(c, besedila.zasloniDan.odsliBrezNarocila(m.odhodi), X + 22, y + 14, W - 40, { vel: 20, barva: BARVE.drugotno }); y += 32; }
    if (m.nagrada) { const H = m.odklep ? (496 - y - 12) / 2 : 496 - y; kartica(c, X, y, W, H, { barva: BARVE.bledoRumena, rob: BARVE.rumenaTemna }); vrsticaZIkono(c, ikone, 'darilo', m.nagrada, X + 16, y + 4, W - 30, H - 8, { vel: 22, ikonaVel: Math.min(50, H - 14) }); y += H + 12; }
    if (m.odklep) { const H = 496 - y; kartica(c, X, y, W, H, { barva: BARVE.bledoTurkizna, rob: BARVE.turkizna }); vrsticaZIkono(c, ikone, m.odklep.id, m.odklep.besedilo, X + 14, y + 4, W - 28, H - 8, { vel: 22, ikonaVel: Math.min(62, H - 10) }); }
    if (!m.nagrada && !m.odklep) { kartica(c, X, y, W, 496 - y); vrsticaZIkono(c, ikone, m.uspeh ? 'vesel' : 'zemljica', m.uspeh ? besedila.zasloniDan.danesJeSloOdlicno : besedila.zasloniDan.maricaTeSpodbujaPoskusiSeEnkrat, X + 18, y + 6, W - 34, 484 - y, { vel: 24, ikonaVel: 60 }); }
    if (m.gost) {
      vrstica(c, besedila.dvoje.samoGostitelj, w / 2, 565, w - 100, { vel: 28, poravnava: 'sredina' });
      gumb(c, d, { id: 'nazajVSplet', napis: besedila.dvoje.koncajPovezavo, ikona: 'hisa', x: w / 4, y: 616, w: w / 2, h: 62, vrsta: 'pomozni', vel: 24 });
      return;
    }
    const glavniPonovi = !m.naprej;
    gumb(c, d, { id: glavniPonovi ? 'ponovi' : 'naprej', napis: glavniPonovi ? besedila.zasloniDan.poskusiZnova : m.naprejNapis ?? besedila.zasloniDan.naslednjiDan, ikona: glavniPonovi ? 'ponovi' : 'igraj', ikonaDesno: !glavniPonovi, x: 50, y: 520, w: w - 100, h: 84, vrsta: 'glavni', vel: 36, r: 32 });
    const b = (w - 118) / 2;
    const samoMeni = glavniPonovi || !!m.rekord;
    if (!samoMeni) gumb(c, d, { id: 'ponovi', napis: besedila.zasloniDan.ponoviDan, ikona: 'ponovi', x: 50, y: 616, w: b, h: 62, vrsta: 'pomozni', vel: 24 });
    gumb(c, d, { id: 'meni', napis: besedila.zasloniDan.glavniMeni, ikona: 'hisa', x: samoMeni ? 50 : 68 + b, y: 616, w: samoMeni ? w - 100 : b, h: 62, vrsta: 'pomozni', vel: 24 });
  });
}

/* ---------- 6 slavje ---------- */
export interface ModelSlavja { skupna?: boolean; zvezdice: number; sporocilo: string; poglavja: readonly { ime: string; zvezdice: number; opis: string }[]; gostje: number; kovanci: number }
function konfeti(c: Platno, w: number): void {
  const b = [BARVE.koralna, BARVE.rumena, BARVE.turkizna, '#8FC9B4', '#6CBFE8'];
  const r = mulberry(30);
  for (let i = 0; i < 70; i++) {
    const x = 40 + r() * (w - 80), y = 36 + r() * 250; if (Math.abs(x - w / 2) < 335) continue;
    c.save(); c.translate(x, y); c.rotate(r() * 6); c.fillStyle = b[i % 5]!;
    if (i % 3) c.fillRect(-7, -3.5, 14, 7); else { c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); } c.restore();
  }
}
/** Gumbi: dnevi, neskoncni, brezcasa, prosto, meni. */
export function zaslonSlavje(p: Plosca, m: ModelSlavja, _ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    konfeti(c, w);
    vrstica(c, besedila.zasloniDan.cestitamo, w / 2, 82, 600, { vel: 74, naslovna: true, poravnava: 'sredina' });
    odstavek(c, m.sporocilo, 180, 128, w - 360, 66, { vel: 26, poravnava: 'sredina', navpicno: 'sredina' });
    kartica(c, w / 2 - 250, 204, 500, 86, { barva: BARVE.bledoRumena, rob: BARVE.rumenaTemna, r: 43, debelina: 4 });
    narisiIkono(c, 'zvezda', w / 2 - 195, 247, 72); vrstica(c, `${m.zvezdice} / 90`, w / 2 - 148, 247, 200, { vel: 46 });
    vrstica(c, besedila.zasloniDan.gostje(m.gostje.toLocaleString('sl-SI')), w / 2 + 224, 232, 176, { vel: 22, poravnava: 'desno' }); kovanci(c, m.kovanci, w / 2 + 224, 264, 22, true);
    const W = (w - 92 - 4 * 12) / 5;
    m.poglavja.forEach((q, i) => {
      const x = 46 + i * (W + 12); kartica(c, x, 300, W, 226, { r: 24 });
      narisiIkono(c, IKONE_POGLAVIJ[i] ?? 'vas', x + W / 2, 358, 96);
      odstavek(c, q.ime, x + 8, 410, W - 16, 66, { vel: 26, min: 21, poravnava: 'sredina', navpicno: 'sredina', razmik: 1.05 });
      narisiIkono(c, 'zvezda', x + W / 2 - 46, 498, 34); vrstica(c, `${q.zvezdice} / 18`, x + W / 2 - 22, 498, 100, { vel: 25 });
    });
    gumb(c, d, { id: 'dnevi', napis: besedila.zasloniDan.ponoviIzbraniDan, ikona: 'ponovi', x: 46, y: 538, w: 440, h: 70, vrsta: 'glavni', vel: 28 });
    gumb(c, d, { id: 'meni', napis: besedila.zasloniDan.glavniMeni, ikona: 'hisa', x: 504, y: 538, w: 450, h: 70, vrsta: 'pomozni', vel: 28 });
    if (m.skupna) return;
    const b = (w - 92 - 24) / 3;
    ([['neskoncni', besedila.zasloniDan.neskoncniDan, 'neskoncno'], ['brezcasa', besedila.zasloniDan.brezCasa, 'list'], ['prosto', besedila.zasloniDan.prostoPecenje, 'gneti']] as const).forEach(([id, napis, ikona], i) =>
      gumb(c, d, { id, napis, ikona, x: 46 + i * (b + 12), y: 618, w: b, h: 60, vrsta: 'miren', vel: 23 }));
  });
}
