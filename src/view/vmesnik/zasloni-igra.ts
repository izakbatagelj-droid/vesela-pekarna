import { Group } from 'three';
import { platno } from '../kit/snovi';
import { narisiIkono } from './ikone';
import { Plosca } from './plosca';
import {
  BARVE, glava, gumb, kartica, kovanci, nastaviPisavo, odstavek, okrogla, slika, trak, vezi, vrstica, zaobljen, znacka, zvezdice, type Ikone, type Platno,
} from './risba';
import { besedila } from '../../data/besedila';

/* ---------- 13 pomoč za trenutno opravilo ---------- */
export interface ModelPomoci { naslov: string; povedi: readonly string[]; ikona?: string }
/** Gumb: zapri. */
export function zaslonPomoc(p: Plosca, m: ModelPomoci, ikone: Ikone): void {
  p.narisi((c, w, h, d) => {
    const m0 = 40, L = m.ikona ? 208 : m0 + 10;
    if (m.ikona) { const yi = 112 + (h - 152) / 2; zaobljen(c, m0, yi - 72, 144, 144, 32); c.fillStyle = BARVE.bledoTurkizna; c.fill(); slika(c, ikone, m.ikona, m0 + 72, yi, 118); }
    vrstica(c, m.naslov, m0 + 10, 72, w - 2 * m0 - 84, { vel: 38, min: 26 });
    odstavek(c, m.povedi.join('\n'), L, 112, w - L - m0, h - 112 - 40, { vel: 34, min: 20, navpicno: 'sredina' });
    okrogla(c, d, 'zapri', w - m0 - 28, 72, 58, 'kriz', 'nevaren');
  });
}

/* ---------- 15 vadnica in kako igram ---------- */
export interface ModelVadnice { naslov: string; povedi: readonly string[]; korak?: number; korakov?: number; preskoci?: boolean; /** kratka pohvala po pravilnem dejanju */ uspeh?: boolean }
/** Plošča z obliko 'vadnica'. Gumb: preskoci. */
export function tablaVadnice(p: Plosca, m: ModelVadnice, _ikone: Ikone): void {
  p.narisi((c, w, h, d) => {
    const y0 = p.polje.y, m0 = 62;
    narisiIkono(c, m.uspeh ? 'opravljeno' : 'zemljica', w / 2, y0 - 14, 112);
    vrstica(c, m.naslov, w / 2, y0 + 80, w - 110, { vel: 58, poravnava: 'sredina' });
    odstavek(c, m.povedi.join('\n'), m0, y0 + 122, w - 2 * m0, h - y0 - 122 - 132, { vel: 50, min: 28, navpicno: 'sredina', razmik: 1.2 });
    if (m.korak !== undefined && m.korakov) { // napredek: številka in trak
      vrstica(c, `${m.korak} / ${m.korakov}`, m0, h - 86, 90, { vel: 24, barva: BARVE.drugotno }); trak(c, m0 + 92, h - 96, w - 2 * m0 - 92 - (m.preskoci === false ? 0 : 218), 20, m.korak / m.korakov);
    }
    if (m.preskoci !== false) gumb(c, d, { id: 'preskoci', napis: besedila.zasloniIgra.preskoci, x: w - m0 - 200, y: h - 122, w: 200, h: 74, vrsta: 'glavni', vel: 29, r: 37 });
  });
}
/** Stalna tabla. Gumba (če `gumbi`): vadnica, zapri. */
export function tablaKakoIgram(p: Plosca, m: { gumbi: boolean; hoja?: boolean }, _ikone: Ikone): void {
  const v = [['stranski', besedila.zasloniIgra.stranskiGumb, besedila.zasloniIgra.drziInPrimiSpustiInOdlozi], ['sprozilec', besedila.zasloniIgra.sprozilec, besedila.zasloniIgra.izberiZazeniNapravoAliOgovori],
    m.hoja === false ? ['palica', besedila.zasloniIgra.levaPalicaNaprej, besedila.zasloniIgra.pokaziCiljSpustiPalicoInSe] : ['palica', besedila.zasloniIgra.levaPalica, besedila.zasloniIgra.hodiPoPekarni], ['palica', besedila.zasloniIgra.desnaPalica, besedila.zasloniIgra.nagniLevoAliDesnoInSe],
    ['tipkaA', besedila.zasloniIgra.desniKontroler, besedila.zasloniIgra.odpriAliZapriPomoc], ['tipkaX', besedila.zasloniIgra.leviKontroler, besedila.zasloniIgra.odpriAliZapriKnjigoReceptov], ['tipkaY', besedila.zasloniIgra.leviKontroler, besedila.zasloniIgra.odpriPremorAliNadaljuj]] as const;
  p.narisi((c, w, h, d) => {
    glava(c, d, w, besedila.zasloniIgra.kakoIgram, { zapri: m.gumbi });
    const y0 = 126, r = (h - y0 - (m.gumbi ? 136 : 52)) / v.length;
    v.forEach(([ik, ime, opis], i) => {
      const y = y0 + i * r; if (i % 2 === 0) { zaobljen(c, 44, y, w - 88, r, 18); c.fillStyle = '#FFE8BE'; c.fill(); }
      narisiIkono(c, ik, 92, y + r / 2, r - 12); vrstica(c, ime, 136, y + r / 2, 250, { vel: 26 }); vrstica(c, opis, 396, y + r / 2, w - 396 - 56, { vel: 25 });
    });
    if (m.gumbi) gumb(c, d, { id: 'vadnica', napis: besedila.zasloniIgra.ponoviVadnico, ikona: 'ponovi', x: w / 2 - 180, y: h - 118, w: 360, h: 76, vrsta: 'glavni', vel: 28 });
  });
}

/* ---------- 16 oblaček ---------- */
export interface VrsticaNarocila { id: string; /** »2 krofa« */ napis: string; pripravljeno?: boolean }
export interface ModelNarocila { vrstice: readonly VrsticaNarocila[]; /** kratke posebne želje: »Brez limone«, »2 svečki« */ zelje?: readonly { ikona: string; napis: string; izpolnjeno?: boolean }[]; embalaza?: { vrsta: 'vrecka' | 'skatla'; napis: string } }
export interface ModelGovora { ime: string; stavek: string }
export type SmerRepka = 'levo' | 'desno';

let meri: Platno | undefined;
const vrsticVStavku = (s: string, w: number, vel: number): number => {
  meri ??= platno(8, 8)[1]; nastaviPisavo(meri, vel); let n = 1, v = '';
  for (const b of vezi(s).split(' ')) { const q = v ? `${v} ${b}` : b; if (v && meri.measureText(q).width > w) { n++; v = b; } else v = q; }
  return n;
};

/**
 * Oblaček ob gostu. Izhodišče `koren` je KONICA repka: postavi jo tik ob glavo in obraz ostane viden.
 * smer 'desno': gost stoji desno od oblačka (kot na sliki 01); 'levo': gost je levo.
 */
export class Oblacek {
  readonly koren = new Group();
  private p: Plosca | null = null; private kljuc = '';
  private readonly W = 0.62;
  constructor(private smer: SmerRepka = 'desno', private pikNaMeter = 900) { this.koren.name = 'oblacek'; }
  get plosca(): Plosca | null { return this.p; }
  nastaviSmer(s: SmerRepka): void { if (s !== this.smer) { this.smer = s; this.kljuc = ''; } }
  private pripravi(visina: number): Plosca {
    const rep = 0.085, H = Math.round((visina + rep) * 1000) / 1000, k = `${this.smer}${H}`;
    if (this.p && k === this.kljuc) return this.p;
    this.p?.dispose(); const z = this.smer === 'desno' ? 1 : -1, kon = z * this.W * 0.36;
    const p = new Plosca(this.W, H, this.pikNaMeter, { oblika: 'oblacek', dodatek: rep, polmer: Math.min(0.1, visina / 2), debelina: 0.022, repek: { x: z * this.W * 0.27, konica: kon } });
    p.koren.position.set(-kon, H / 2 - 0.011, 0); this.koren.add(p.koren); this.p = p; this.kljuc = k; return p;
  }
  nastaviNarocilo(m: ModelNarocila, ikone: Ikone): void {
    const n = m.vrstice.length, r = n === 1 ? 172 : n <= 3 ? 112 : 88, dod = [...(m.zelje ?? []).map((z) => ({ ...z })), ...(m.embalaza ? [{ ikona: m.embalaza.vrsta as string, napis: m.embalaza.napis, izpolnjeno: false }] : [])];
    const vd = Math.ceil(dod.length / 2), H = 48 + n * r + (vd ? vd * 62 + 12 : 0), p = this.pripravi(H / 1000);
    p.narisi((c, w) => {
      m.vrstice.forEach((v, i) => {
        const cy = 24 + (i + 0.5) * r, iv = n === 1 ? 156 : r * 0.92, x = n === 1 ? 126 : 96;
        slika(c, ikone, v.id, x, cy, iv, v.napis.replace(/^\d+\s*/, '')); const tx = x + iv / 2 + 24, W = w - tx - (v.pripravljeno ? 100 : 40);
        vrstica(c, v.napis, tx, cy, W, { vel: n === 1 ? 66 : n <= 3 ? 50 : 44, min: 30, barva: v.pripravljeno ? BARVE.zelena : BARVE.besedilo });
        if (v.pripravljeno) narisiIkono(c, 'opravljeno', w - 70, cy, 58);
      });
      if (vd) {
        const y0 = 24 + n * r; c.strokeStyle = BARVE.rob; c.lineWidth = 4; c.setLineDash([2, 12]); c.lineCap = 'round'; c.beginPath(); c.moveTo(50, y0 + 6); c.lineTo(w - 50, y0 + 6); c.stroke(); c.setLineDash([]);
        dod.forEach((z, i) => {
          const sam = dod.length % 2 === 1 && i === dod.length - 1, W = sam ? w - 96 : (w - 96) / 2, x = 48 + (sam ? 0 : (i % 2) * W), y = y0 + 12 + Math.floor(i / 2) * 62;
          slika(c, ikone, z.ikona, x + 26, y + 31, 50); vrstica(c, z.napis, x + 60, y + 31, W - 68, { vel: 30, min: 22, barva: z.izpolnjeno ? BARVE.zelena : BARVE.besedilo });
          if (z.izpolnjeno) narisiIkono(c, 'opravljeno', x + 40, y + 46, 24);
        });
      }
    });
  }
  nastaviGovor(m: ModelGovora): void {
    const w0 = this.W * 1000 - 104, n = Math.min(5, vrsticVStavku(m.stavek, w0, 42)), H = 86 + n * 50 + 30, p = this.pripravi(H / 1000);
    p.narisi((c, w) => { znacka(c, m.ime, 48, 58, { vel: 28 }); odstavek(c, m.stavek, 52, 90, w - 104, n * 50, { vel: 42, min: 26, navpicno: 'sredina' }); });
  }
  posodobi(dt: number): void { this.p?.posodobi(dt); }
  dispose(): void { this.p?.dispose(); this.p = null; this.koren.removeFromParent(); }
}

/* ---------- 17 kuhinjska tabla naročil ---------- */
export interface GostNaTabli { id: string; ime: string; /** 0..1; null = počaka brez omejitve */ potrpljenje: number | null; vrstice: readonly { id: string; kolicina: number; pripravljeno?: boolean }[]; prvi?: boolean; barva?: string; opomba?: string }
/** Portret iz `ikone.get(gost.id)`, če obstaja; sicer krog z začetnico. Brez gumbov. */
export function tablaNarocil(p: Plosca, m: { gostje: readonly GostNaTabli[]; prazno?: string }, ikone: Ikone): void {
  p.narisi((c, w, h) => {
    vrstica(c, besedila.zasloniIgra.narocila, w / 2, 66, 400, { vel: 42, poravnava: 'sredina' });
    if (!m.gostje.length) { narisiIkono(c, 'vesel', w / 2, h / 2 - 20, 130); vrstica(c, m.prazno ?? besedila.zasloniIgra.trenutnoNihceNeCaka, w / 2, h / 2 + 88, w - 120, { vel: 32, poravnava: 'sredina' }); return; }
    const W = (w - 84 - 28) / 3, H = (h - 100 - 44 - 14) / 2;
    m.gostje.slice(0, 6).forEach((g, i) => {
      const x = 42 + (i % 3) * (W + 14), y = 100 + Math.floor(i / 3) * (H + 14);
      kartica(c, x, y, W, H, { barva: g.prvi ? BARVE.bledoRumena : BARVE.kartica, rob: g.prvi ? BARVE.rumenaTemna : BARVE.rob, r: 22, debelina: g.prvi ? 5 : 2.5 });
      if (ikone.has(g.id)) slika(c, ikone, g.id, x + 42, y + 38, 60, g.ime);
      else { c.beginPath(); c.arc(x + 42, y + 38, 27, 0, 7); c.fillStyle = g.barva ?? BARVE.turkizna; c.fill(); vrstica(c, g.ime[0] ?? '', x + 42, y + 38, 50, { vel: 32, poravnava: 'sredina', barva: '#FFFFFF' }); }
      vrstica(c, g.ime, x + 78, y + 38, W - 92 - (g.prvi ? 92 : 0), { vel: 30 }); if (g.prvi) znacka(c, besedila.zasloniIgra.naVrsti, x + W - 100, y + 38, { vel: 19, najvec: 92 });
      const n = g.vrstice.length, st = n <= 3 ? n : n === 4 ? 2 : 3, vr = Math.ceil(n / st), y0 = y + 74, HH = H - 74 - 52 - (g.opomba ? (g.opomba.length > 24 ? 50 : 28) : 0), cw = (W - 24) / st, ch = HH / vr;
      g.vrstice.slice(0, 6).forEach((v, j) => {
        const cx = x + 12 + (j % st) * cw, cy = y0 + (Math.floor(j / st) + 0.5) * ch, iv = Math.min(ch * 0.96, cw * 0.52, 78), sk = iv + 44, x0 = cx + (cw - sk) / 2;
        slika(c, ikone, v.id, x0 + iv / 2, cy, iv); vrstica(c, `${v.kolicina}×`, x0 + iv + 6, cy, 44, { vel: Math.min(32, ch * 0.7) }); if (v.pripravljeno) narisiIkono(c, 'opravljeno', x0 + iv * 0.86, cy + iv * 0.32, 26);
      });
      if (g.opomba && g.opomba.length > 24) odstavek(c, g.opomba, x + 12, y + H - 100, W - 24, 50, { vel: 20, min: 15, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.koralnaTemna });
      else if (g.opomba) vrstica(c, g.opomba, x + W / 2, y + H - 62, W - 24, { vel: 21, min: 17, poravnava: 'sredina', barva: BARVE.koralnaTemna });
      const q = g.potrpljenje ?? 1, ob = q > 0.6 ? 'vesel' : q > 0.28 ? 'miren' : 'zaskrbljen';
      narisiIkono(c, ob, x + 32, y + H - 28, 40);
      if (g.potrpljenje === null) vrstica(c, besedila.zasloniIgra.pocakaBrezSkrbi, x + 60, y + H - 28, W - 74, { vel: 21, barva: BARVE.drugotno });
      else trak(c, x + 60, y + H - 38, W - 78, 20, q, q > 0.6 ? '#5AA53F' : q > 0.28 ? '#F0B429' : BARVE.koralna);
    });
  });
}

/* ---------- 18 stanje dneva ---------- */
export interface ModelStanja { /** »4. dan« ali ime načina */ naslov: string; /** »8.40« ali izpuščeno */ ura?: string; /** 0..1 pretečenega dne */ delezDneva?: number; gostje: string; kovanci: number; cilj?: { besedilo: string; vrednost: number; cilj: number }; zvezdice?: number }
/** Majhna tabla brez gumbov. */
export function tablaStanja(p: Plosca, m: ModelStanja, _ikone: Ikone): void {
  p.narisi((c, w, h) => {
    const x = 38, D = w - 38;
    vrstica(c, m.naslov, x, 56, 200, { vel: 36 }); if (m.zvezdice !== undefined) zvezdice(c, m.zvezdice, 3, D - 58, 54, 38, 40);
    c.fillStyle = BARVE.rob; c.fillRect(x, 84, D - x, 3);
    if (m.ura) { narisiIkono(c, 'ura', x + 20, 116, 42); vrstica(c, m.ura, x + 50, 116, 90, { vel: 30 }); } else { narisiIkono(c, 'list', x + 20, 116, 42); vrstica(c, besedila.zasloniIgra.brezUre, x + 50, 116, 120, { vel: 26 }); }
    kovanci(c, m.kovanci, D, 116, 32, true);
    if (m.delezDneva !== undefined) trak(c, x, 144, D - x, 12, m.delezDneva, '#6CBFE8');
    narisiIkono(c, 'oseba', x + 20, 184, 34, BARVE.turkiznaTemna); vrstica(c, m.gostje, x + 50, 184, D - x - 50, { vel: 26 });
    if (m.cilj) {
      const H = h - 210 - 34; zaobljen(c, x - 6, 208, D - x + 12, H, 20); c.fillStyle = BARVE.bledoRumena; c.fill(); const ok = m.cilj.vrednost >= m.cilj.cilj;
      narisiIkono(c, ok ? 'opravljeno' : 'zvezda', x + 24, 208 + H / 2, 44); odstavek(c, m.cilj.besedilo, x + 54, 212, D - x - 62, H - 40, { vel: 25, min: 19, navpicno: 'sredina', razmik: 1.05 });
      trak(c, x + 54, 208 + H - 30, D - x - 150, 16, m.cilj.vrednost / m.cilj.cilj, ok ? '#5AA53F' : BARVE.turkizna); vrstica(c, `${Math.min(m.cilj.vrednost, m.cilj.cilj)} / ${m.cilj.cilj}`, D - 4, 208 + H - 22, 88, { vel: 22, poravnava: 'desno' });
    }
  });
}

/* ---------- 19 obvestilo ---------- */
export interface ModelObvestila { vrsta: 'dosezek' | 'recept' | 'shranjeno' | 'napaka' | 'namig'; naslov: string; besedilo?: string; ikona?: string }
/** Kratek trak brez gumbov. */
export function trakObvestila(p: Plosca, m: ModelObvestila, ikone: Ikone): void {
  p.narisi((c, w, h) => {
    c.fillStyle = m.vrsta === 'napaka' ? BARVE.bledoKoralna : m.vrsta === 'shranjeno' ? BARVE.bledoTurkizna : m.vrsta === 'namig' ? BARVE.vanilija : BARVE.bledoRumena; c.fillRect(0, 0, w, h);
    const iv = h - 48, ik = m.ikona ?? { dosezek: 'pokal', recept: 'knjiga', shranjeno: 'shrani', napaka: 'opozorilo', namig: 'zemljica' }[m.vrsta];
    slika(c, ikone, ik, 36 + iv / 2, h / 2, iv); const x = 36 + iv + 20, W = w - x - 34;
    if (m.besedilo) { vrstica(c, m.naslov, x, h / 2 - 22, W, { vel: 30 }); odstavek(c, m.besedilo, x, h / 2 - 2, W, h / 2 - 22, { vel: 24, min: 19, razmik: 1.05 }); }
    else odstavek(c, m.naslov, x, 24, W, h - 48, { vel: 34, min: 22, navpicno: 'sredina' });
  });
}

/* ---------- 20 preizkus šumnikov, 21 zmogljivost ---------- */
/** Gumb: zapri. */
export function zaslonSumnikov(p: Plosca, _m: Record<string, never>, _ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    glava(c, d, w, besedila.zasloniIgra.preizkusCrk, { zapri: true, rob: 40 });
    vrstica(c, 'č š ž Č Š Ž', w / 2, 178, w - 100, { vel: 84, poravnava: 'sredina' }); vrstica(c, besedila.zasloniIgra.veselaPekarna, w / 2, 272, w - 100, { vel: 56, poravnava: 'sredina', naslovna: true });
    vrstica(c, besedila.zasloniIgra.zePecesStrudelj, w / 2, 356, w - 100, { vel: 46, poravnava: 'sredina' });
    odstavek(c, besedila.zasloniIgra.zemljaRogljicekPiskotInPalacinkaCakajo, 56, 392, w - 112, 80, { vel: 25, poravnava: 'sredina', navpicno: 'sredina' });
  });
}
export interface ModelZmogljivosti { ms: number; fps: number; p95: number; klici: number; trikotniki: number; dodatno?: string }
export function tablaZmogljivosti(p: Plosca, m: ModelZmogljivosti): void {
  p.narisi((c, w, h) => {
    const s = (v: number, n = 0): string => v.toLocaleString('sl-SI', { minimumFractionDigits: n, maximumFractionDigits: n });
    const v = [[besedila.zasloniIgra.casSlike, besedila.zasloniIgra.ms(s(m.ms, 1))], [besedila.zasloniIgra.slikNaSekundo, s(m.fps)], ['95. percentil', besedila.zasloniIgra.ms(s(m.p95, 1))], [besedila.zasloniIgra.izrisniKlici, s(m.klici)], [besedila.zasloniIgra.trikotniki, s(m.trikotniki)]] as const;
    const r = (h - 60 - (m.dodatno ? 30 : 0)) / v.length;
    v.forEach(([a, b], i) => { const y = 30 + (i + 0.5) * r; vrstica(c, a, 34, y, w * 0.55, { vel: 24 }); vrstica(c, b, w - 34, y, w * 0.4, { vel: 26, poravnava: 'desno', barva: i === 0 && m.ms > 13.9 ? BARVE.koralnaTemna : BARVE.turkiznaTemna }); });
    if (m.dodatno) vrstica(c, m.dodatno, 34, h - 44, w - 68, { vel: 19, barva: BARVE.drugotno });
  });
}
