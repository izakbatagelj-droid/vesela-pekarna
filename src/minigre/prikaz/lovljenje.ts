import type { SestavinaId } from '../../core/tipi';
import { IZDELKI } from '../../data/izdelki';
import { BARVE, kartica, vrstica, type Platno } from '../../view/vmesnik/risba';
import { narisiIkono } from '../../view/vmesnik/ikone';
import { IME_SESTAVINE, PADANJE, type Lovljenje } from '../pravila/lovljenje';
import { modelSklede, sestavina } from './modeli';
import { blizje, Mnozica, Prikaz, VRH, Zaloga } from './osnova';
import { besedila } from '../../data/besedila';

export class PrikazLovljenja extends Prikaz<Lovljenje> {
  private skleda: Mnozica; private s: Zaloga<SestavinaId>; private poskok = 0; private nagib = 0; private px = 0;
  constructor(g: Lovljenje) {
    super(g, besedila.lovljenjePrikaz.lovljenjeSSkledo);
    this.skleda = this.hrani(new Mnozica(modelSklede(), 1, this.koren, { senca: true }));
    this.s = this.hrani(new Zaloga<SestavinaId>((k) => new Mnozica(sestavina(k), 24, this.koren)));
  }
  protected narisi(dt: number): void {
    const g = this.g, k = g.skleda; this.s.nov();
    this.poskok = Math.max(0, this.poskok - dt * 4);
    this.nagib = blizje(this.nagib, dt > 0 ? Math.max(-0.2, Math.min(0.2, ((this.px - k.x) / Math.max(dt, 1 / 120)) * 0.12)) : 0, dt, 8); this.px = k.x;
    const st = this.poskok * 0.06 * Math.sin(this.poskok * 9);
    this.skleda.nov().dodaj(k.x, k.y, k.z, 0, 1 + st, 0, this.nagib, 1 - st).konec();
    this.senca(k.x, k.z, 0.17);
    // zadnje ujete sestavine ostanejo vidne v skledi
    let n = 0;
    for (const v of g.vrstice) for (let i = 0; i < v.ima && n < 6; i++, n++) { const f = n * 2.1 + 0.6, r = n ? 0.045 : 0; this.s.za(v.s).dodaj(k.x + Math.cos(f) * r, k.y + 0.068 + (n % 2) * 0.012, k.z + Math.sin(f) * r, f, 0.52, 0.35, 0.3); }
    for (const p of g.padajoci) {
      if (p.stanje === 'ujet') { if (p.t === 0) this.poskok = 1; continue; }
      const m = p.stanje === 'mimo' ? Math.max(0, 1 - p.t / 0.45) : Math.min(1, p.t * 5);
      this.s.za(p.s).dodaj(p.x, Math.max(p.y, 0.045 * m) + 0.02, p.z, Math.sin(p.kot * 1.6) * 0.55, 1.12 * m, 0, Math.sin(p.kot * 2) * 0.12);
      // senca na mizi pove, kam bo padlo
      this.senca(p.x, p.z, 0.05 + 0.03 * (1 - p.y / PADANJE.vrh));
    }
    g.vrstice.forEach((v, i) => { const [x, y, z] = this.predTablo(...this.polje(i, 48, VRH, TW), 0.032); this.s.za(v.s).dodaj(x, y, z, Math.sin(this.t * 0.8 + i) * 0.35, 0.78); });
    if (g.faza === 'konec') this.s.nov();
    this.s.konec();
  }
  override dogodek(d: Parameters<Prikaz<Lovljenje>['dogodek']>[0]): void { super.dogodek(d); if (d.id === 'sestavina' || d.id === 'napaka') this.poskok = 1; }
  private polje(i: number, x: number, y: number, w: number): [number, number] { const n = this.g.vrstice.length, s = Math.min(150, w / n); return [x + w / 2 + (i - (n - 1) / 2) * s, y + 66]; }
  protected kljucTable(): string { return `${this.g.recept}${this.g.krog}${this.g.niz}${this.g.vrstice.map((v) => v.ima).join()}`; }
  protected vsebina(c: Platno, x: number, y: number, w: number): void {
    const g = this.g;
    g.vrstice.forEach((v, i) => {
      const [X] = this.polje(i, x, y, w), s = Math.min(150, w / g.vrstice.length) - 10, ok = v.ima >= v.treba;
      kartica(c, X - s / 2, y, s, 174, { r: 18, barva: ok ? BARVE.bledoTurkizna : BARVE.kartica, rob: ok ? BARVE.turkizna : BARVE.rob, debelina: ok ? 5 : 2.5 });
      vrstica(c, IME_SESTAVINE[v.s] ?? v.s, X, y + 124, s - 8, { vel: 25, poravnava: 'sredina' });
      vrstica(c, `${v.ima} / ${v.treba}`, X - (ok ? 13 : 0), y + 153, s, { vel: 24, poravnava: 'sredina' });
      if (ok) narisiIkono(c, 'kljukica', X + 34, y + 151, 26, BARVE.zelena);
    });
    vrstica(c, besedila.lovljenjePrikaz.receptOd(g.krog + 1, g.recepti.length, IZDELKI[g.recept].imenovalnik[0]), x + w / 2, y + 193, w - 180, { vel: 24, poravnava: 'sredina', barva: BARVE.drugotno });
    if (g.niz >= 2) vrstica(c, `Niz ×${g.niz}`, x + w, y + 193, 110, { vel: 25, poravnava: 'desno', barva: BARVE.koralnaTemna });
  }
}
const TW = 744;
