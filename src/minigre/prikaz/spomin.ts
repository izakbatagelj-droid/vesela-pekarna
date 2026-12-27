import { Box3, Vector3 } from 'three';
import type { IzdelekId } from '../../core/tipi';
import { IZDELKI } from '../../data/izdelki';
import { Gradnik, uvSkatla, valj, zaobljena } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { BARVE, kartica, vrstica, type Platno } from '../../view/vmesnik/risba';
import { narisiIkono } from '../../view/vmesnik/ikone';
import { ROKI, sklon, type Roka } from '../pravila/skupno';
import { MESTA, PLADENJ, type Spomin } from '../pravila/spomin';
import { izdelek } from './modeli';
import { Mnozica, Prikaz, VRH, Zaloga } from './osnova';
import { besedila } from '../../data/besedila';

export class PrikazSpomina extends Prikaz<Spomin> {
  private s: Zaloga<IzdelekId>; private merilo = new Map<IzdelekId, { m: number; y: number; h: number }>(); private sveze = new Map<number, number>();
  constructor(g: Spomin) {
    super(g, besedila.spominPrikaz.preizkusSpomina); this.odstotki = true;
    this.s = this.hrani(new Zaloga<IzdelekId>((k) => new Mnozica(izdelek(k), 20, this.koren, { senca: true })));
    const d = new Gradnik();
    // stopničasta polica
    d.dodaj(uvSkatla(zaobljena(0.74, 0.07, 0.115, 0.014), 1.2), { barva: P.lesSvetel, snov: 'les', na: [0, 0.035, -0.04] }).dodaj(uvSkatla(zaobljena(0.74, 0.23, 0.09, 0.014), 1.2), { barva: P.les, snov: 'les', na: [0, 0.115, -0.135] });
    for (const [y, z] of [[0.036, 0.0185], [0.19, -0.0895]] as const) d.dodaj(zaobljena(0.7, 0.03, 0.008, 0.004), { barva: P.turkizna, snov: 'lesk', na: [0, y, z] });
    // pladenj z ročajema
    d.dodaj(zaobljena(PLADENJ.w, 0.012, PLADENJ.d, 0.006), { barva: P.koralna, snov: 'lesk', na: [PLADENJ.x, 0.008, PLADENJ.z] }).dodaj(zaobljena(PLADENJ.w - 0.03, 0.004, PLADENJ.d - 0.03, 0.002), { barva: P.vanilija, snov: 'lesk', na: [PLADENJ.x, 0.0155, PLADENJ.z] });
    for (const s of [-1, 1]) {
      d.dodaj(zaobljena(0.014, 0.024, PLADENJ.d + 0.006, 0.006), { barva: P.koralna, snov: 'lesk', na: [PLADENJ.x + (s * PLADENJ.w) / 2, 0.013, PLADENJ.z] }).dodaj(zaobljena(PLADENJ.w + 0.012, 0.024, 0.014, 0.006), { barva: P.koralna, snov: 'lesk', na: [PLADENJ.x, 0.013, PLADENJ.z + (s * PLADENJ.d) / 2] });
    }
    for (const m of MESTA) d.dodaj(valj(0.034, 0.034, 0.001, 24), { barva: 0xf3dcb4, na: [m.x, 0.018, m.z] });
    this.staticno(d, 'polica'); this.dodajGumba(g.gumba, besedila.spominPrikaz.potrdi);
  }
  /** Vsi izdelki dobijo primerljivo velikost, da jih lahko primeš in zložiš na pladenj. */
  private vel(k: IzdelekId): { m: number; y: number; h: number } {
    let v = this.merilo.get(k);
    if (!v) { const b = new Box3().setFromObject(izdelek(k)), s = b.getSize(new Vector3()); v = { m: 0.082 / Math.max(s.x, s.y, s.z), y: -b.min.y, h: s.y }; this.merilo.set(k, v); }
    return v;
  }
  private daj(k: IzdelekId, x: number, y: number, z: number, s = 1, ry = 0.35, rx = 0): void { const v = this.vel(k); this.s.za(k).dodaj(x, y + v.y * v.m * s, z, ry, v.m * s, rx); }

  protected override ponastavi(): void { this.sveze.clear(); }
  protected narisi(dt: number, roke: Record<'leva' | 'desna', Roka>): void {
    const g = this.g; this.s.nov();
    g.ponudba.forEach((k, i) => { const m = g.polica[i]!; this.daj(k, m.x, m.y - 0.005, m.z, 1.12); });
    g.pladenj.forEach((k, i) => {
      if (!k) { this.sveze.delete(i); return; }
      const t = Math.min(1, (this.sveze.get(i) ?? 0) + dt * 4); this.sveze.set(i, t);
      this.daj(k, MESTA[i]!.x, MESTA[i]!.y - 0.002, MESTA[i]!.z, 0.94 * (1 + 0.18 * Math.sin(t * Math.PI))); this.senca(MESTA[i]!.x, MESTA[i]!.z, 0.045, 0.0192);
    });
    for (const i of ROKI) { const k = g.vRoki[i], r = roke[i]; if (k) { this.daj(k, r.p.x, r.p.y - 0.035, r.p.z - 0.02, 1.1); this.senca(r.p.x, r.p.z, 0.05, g.nadPladnjem(r.p) ? 0.0195 : 0.0025); } }
    if (g.faza === 'igra' && g.del !== 'sestavi') g.narocilo.forEach((v, i) => { const [x, y, z] = this.predTablo(this.stolpec(i, 48, 744), VRH + 84, 0.05); 
      // plosko pecivo na tabli nagnemo k igralcu, da se vidi lice
      const o = this.vel(v.izdelek), s = o.m * 1.2, n = o.h * o.m < 0.045 ? 0.95 : 0.2, h = (o.h / 2 - o.y) * s;
      this.s.za(v.izdelek).dodaj(x, y - h * Math.cos(n), z - h * Math.sin(n), n > 0.5 ? 0.35 : Math.sin(this.t * 1.2 + i) * 0.45, s, n);
     });
    this.s.konec();
  }
  private stolpec(i: number, x: number, w: number): number { const n = this.g.narocilo.length; return x + w / 2 + (i - (n - 1) / 2) * Math.min(178, w / n); }
  protected kljucTable(): string { const g = this.g; return `${g.krog}|${g.del}|${g.pravilno}|${g.del === 'pokazi' ? Math.ceil(g.ura) : 0}|${g.del === 'sestavi' ? g.pladenj.filter(Boolean).length : 0}`; }
  protected vsebina(c: Platno, x: number, y: number, w: number, h: number): void {
    const g = this.g, X = x + w / 2, n = g.pladenj.filter(Boolean).length;
    if (g.del === 'sestavi') {
      for (let i = -1; i <= 1; i++) { kartica(c, X + i * 128 - 56, y + 8, 112, 118, { r: 24, barva: BARVE.turkizna, rob: BARVE.turkiznaTemna, debelina: 5 }); vrstica(c, '?', X + i * 128, y + 68, 100, { vel: 78, poravnava: 'sredina', barva: '#FFFFFF' }); }
      vrstica(c, besedila.spominPrikaz.narociloOdNaPladnju(g.krog + 1, g.krogov, n, sklon(n, ['kos', 'kosa', 'kosi', 'kosov'])), X, y + 166, w, { vel: 28, poravnava: 'sredina' }); return;
    }
    g.narocilo.forEach((v, i) => {
      const cx = this.stolpec(i, x, w), s = Math.min(178, w / g.narocilo.length) - 12, o = IZDELKI[v.izdelek].imenovalnik, ima = g.pladenj.filter((p) => p === v.izdelek).length, ok = ima === v.kolicina;
      kartica(c, cx - s / 2, y, s, h - 4, { r: 22, rob: g.del === 'preveri' ? (ok ? BARVE.zelena : BARVE.koralna) : BARVE.rob, debelina: g.del === 'preveri' ? 6 : 2.5 });
      vrstica(c, `${v.kolicina} ${sklon(v.kolicina, o as [string, string, string, string])}`, cx, y + h - 34, s - 14, { vel: 28, poravnava: 'sredina' });
      if (g.del === 'preveri') narisiIkono(c, ok ? 'kljukica' : 'kriz', cx + s / 2 - 24, y + 25, 36, ok ? BARVE.zelena : BARVE.koralnaTemna);
    });
    if (g.del === 'pokazi') { c.beginPath(); c.arc(x + 32, y + 32, 28, 0, 7); c.fillStyle = BARVE.rumena; c.fill(); vrstica(c, String(Math.ceil(g.ura)), x + 32, y + 33, 50, { vel: 34, poravnava: 'sredina' }); }
  }
}
