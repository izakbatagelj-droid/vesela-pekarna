import type { Plosca } from './plosca';
import { BARVE, glava, gumb, kartica, odstavek, slika, vrstica, znacka, zaobljen, type Ikone } from './risba';
import { besedila } from '../../data/besedila';

export interface VnosDobave { id: string; ime: string; zaloga: number; kolicina: number; cena: number; /** danes jo potrebuješ */ nujno: boolean }
export interface ModelDobave { kovanci: number; vnosi: readonly VnosDobave[]; cena: number; skatel: number; najvecSkatel: number; jutro: boolean; sporocilo: string; lahko: boolean }
/** Tapni sestavino: 0, 1, 2, 3 zavoji in spet 0. Gumbi: s.<sestavina>, naroci, brez, nazaj. */
export function zaslonDobava(p: Plosca, m: ModelDobave, ikone: Ikone): void {
  p.narisi((c, w, _h, d) => {
    const T = besedila.dobava, st = m.vnosi.length <= 6 ? 3 : 4, vrst = Math.max(2, Math.ceil(m.vnosi.length / st)), R = 10, W = (w - 92 - (st - 1) * R) / st, H = Math.min(200, (430 - (vrst - 1) * R) / vrst), nizka = H < 100;
    glava(c, d, w, T.naslov, { nazaj: !m.jutro, kovanci: m.kovanci, ikona: 'vrecka' });
    m.vnosi.forEach((v, i) => {
      const x = 46 + (i % st) * (W + R), y = 122 + Math.floor(i / st) * (H + R), on = v.kolicina > 0, V = Math.min(H - 14, W * 0.42, 124), tx = x + V + 14, tw = W - V - 24;
      gumb(c, d, { id: `s.${v.id}`, x, y, w: W, h: H - 6, vrsta: 'miren', r: 20 });
      if (on) { zaobljen(c, x + 3, y + 3, W - 6, H - 14, 17); c.fillStyle = BARVE.bledoTurkizna; c.fill(); c.strokeStyle = BARVE.turkizna; c.lineWidth = 4; c.stroke(); }
      slika(c, ikone, v.id, x + 8 + V / 2, y + H / 2 - 4, V, v.ime);
      vrstica(c, v.ime, tx, y + H * (nizka ? 0.3 : 0.24), tw, { vel: nizka ? 19 : 25 });
      vrstica(c, T.naZalogi(v.zaloga), tx, y + H * (nizka ? 0.64 : 0.48), nizka ? tw - 44 : tw, { vel: nizka ? 16 : 20, barva: v.zaloga <= 3 ? '#B33A22' : BARVE.drugotno });
      if (on) znacka(c, `×${v.kolicina}`, x + W - (nizka ? 30 : 38), y + H - (nizka ? 26 : 38), { barva: BARVE.turkizna, vel: nizka ? 19 : 26, sredina: true });
      else if (!nizka) vrstica(c, T.zaKovancev(v.cena), tx, y + H * 0.74, tw, { vel: 19, barva: BARVE.drugotno });
    });
    kartica(c, 46, 560, w - 92, 40, { rob: null, barva: '#FFF6E0', r: 18 });
    odstavek(c, m.sporocilo, 60, 562, w - 120, 36, { vel: 21, poravnava: 'sredina', navpicno: 'sredina', barva: BARVE.drugotno });
    const n = m.skatel > 0;
    gumb(c, d, { id: 'naroci', napis: n ? T.naroci(m.cena) : T.izberi, ...(n ? { ikona: 'kovanec', ikonaDesno: true, podnapis: T.skatel(m.skatel, m.najvecSkatel) } : {}), x: m.jutro ? w / 2 - 30 : 200, y: 608, w: m.jutro ? w / 2 - 16 : w - 400, h: 80, vrsta: 'glavni', vel: 28, onemogocen: !n || !m.lahko });
    if (m.jutro) gumb(c, d, { id: 'brez', napis: T.brez, x: 46, y: 608, w: w / 2 - 94, h: 80, vrsta: 'miren', vel: 23 });
  });
}
