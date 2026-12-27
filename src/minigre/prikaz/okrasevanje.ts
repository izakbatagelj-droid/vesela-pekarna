import { Group, Matrix4, Quaternion, Vector3 } from 'three';
import { Gradnik, obroc, valj, vrtenina } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { kartica, vrstica, type Platno } from '../../view/vmesnik/risba';
import { IME_VZORCA, KONICA, NAJVEC_KEPIC, STOJALO, TORTA, VRECKI, type Okrasevanje } from '../pravila/okrasevanje';
import { ROKI, type Roka } from '../pravila/skupno';
import { kepicaKreme, modelTorte, vreckaKreme } from './modeli';
import { Mnozica, Prikaz } from './osnova';
import { besedila } from '../../data/besedila';

const KREMA = { leva: 0x6b3a22, desna: 0xfff1cf } as const, DNO = 0.088;
const _m = new Matrix4(), _p = new Vector3(), _s = new Vector3(1, 1, 1);

/** Neuporabljena vrečka stoji pokonci v lončku s konico navzdol. */
const POKONCI = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.atan2(-KONICA.z, -KONICA.y));
export class PrikazOkrasevanja extends Prikaz<Okrasevanje> {
  private torta = new Group(); private vrecke: Record<'leva' | 'desna', Mnozica>;
  private kepice: Mnozica; private pike: Mnozica; private rdeca: Mnozica; private narisanih = -1; private pokritih = -1; private krog = -1;
  private vrh: Record<'leva' | 'desna', { p: Vector3; q: Quaternion }> = { leva: { p: new Vector3(), q: new Quaternion() }, desna: { p: new Vector3(), q: new Quaternion() } };
  constructor(g: Okrasevanje) {
    super(g, besedila.okrasevanjePrikaz.hitroOkrasevanje); this.odstotki = true;
    this.torta.position.set(TORTA.x, 0, TORTA.z); this.koren.add(this.torta);
    const R = STOJALO.r, st = new Gradnik();
    st.dodaj(vrtenina([[0, 0], [0.1, 0], [0.104, 0.01], [0.085, 0.024], [0.045, 0.034], [0.045, 0.056], [0, 0.056]], 40), { barva: P.turkizna, snov: 'lesk' })
      .dodaj(vrtenina([[0, 0.054], [R - 0.02, 0.054], [R, 0.06], [R + 0.004, 0.072], [R, 0.084], [R - 0.012, 0.0885], [R - 0.02, 0.086], [0, 0.086]], 64), { barva: P.turkizna, snov: 'lesk', dno: 0.2 });
    // oznake na robu pokažejo, da se stojalo vrti
    for (let i = 0; i < 12; i++) st.dodaj(valj(0.0075, 0.0075, 0.004, 14), { barva: i % 3 ? P.vanilija : P.rumena, snov: 'lesk', na: [Math.cos(i * 0.5236) * (R - 0.017), 0.088, Math.sin(i * 0.5236) * (R - 0.017)] });
    this.staticno(st.vkljuci(modelTorte(TORTA.r, DNO, TORTA.vrh)), 'torta', this.torta);
    this.kepice = this.hrani(new Mnozica(kepicaKreme(), NAJVEC_KEPIC / 2, this.torta, { barve: true }));
    this.pike = this.hrani(new Mnozica(new Gradnik().dodaj(valj(0.0034, 0.0034, 0.0016, 8), { barva: 0xa3123f, snov: 'sij' }), 200, this.torta));
    this.rdeca = this.hrani(new Mnozica(new Gradnik().dodaj(obroc(0.011, 0.0022, 20, 6), { barva: P.rumena, snov: 'sij' }), 2, this.koren));
    this.vrecke = { leva: this.hrani(new Mnozica(vreckaKreme(KONICA, 0xd9a47c, P.rumena), 1, this.koren)), desna: this.hrani(new Mnozica(vreckaKreme(KONICA, 0xffeccb, P.turkizna), 1, this.koren)) };
    const lonca = new Gradnik();
    for (const k of ROKI) { const v = VRECKI[k]; lonca.dodaj(vrtenina([[0, 0], [0.038, 0], [0.043, 0.008], [0.05, 0.062], [0.053, 0.066], [0.05, 0.07], [0.044, 0.064], [0.036, 0.01], [0, 0.01]], 28), { barva: k === 'leva' ? P.rumena : P.koralna, snov: 'lesk', na: [v.x, 0, v.z] }); this.vrh[k].p.set(v.x, v.y, v.z); this.vrh[k].q.copy(POKONCI); }
    this.staticno(lonca, 'lonca'); this.dodajGumba(g.gumba, besedila.okrasevanjePrikaz.koncaj);
  }
  protected override ponastavi(): void { this.krog = -1; }
  protected narisi(dt: number, roke: Record<'leva' | 'desna', Roka>): void {
    const g = this.g; this.torta.rotation.y = g.kot;
    // nova torta mehko poskoči na stojalo
    if (this.krog !== g.krog) { this.krog = g.krog; this.narisanih = this.pokritih = -1; }
    this.senca(TORTA.x, TORTA.z, 0.27); this.senca(VRECKI.leva.x, VRECKI.leva.z, 0.075); this.senca(VRECKI.desna.x, VRECKI.desna.z, 0.075);
    if (this.narisanih !== g.kepice.length) {
      this.narisanih = g.kepice.length; this.kepice.nov();
g.kepice.forEach((k, i) => { if (i % 2 === 0) this.kepice.dodaj(k.x, TORTA.vrh - 0.001, k.z, i * 0.9, i % 4 ? 1.12 : 1.3).barva(KREMA[k.barva]); });
      this.kepice.konec();
    }
    const n = g.pokrite.reduce((a, b) => a + (b ? 1 : 0), 0);
    if (n !== this.pokritih) {
      this.pokritih = n; this.pike.nov();
      g.tarce.forEach((t, i) => { if (!g.pokrite[i]) this.pike.dodaj(t.x, TORTA.vrh + 0.001, t.z, 0, i % 2 ? 0.75 : 1.15); });
      this.pike.konec();
    }
    this.rdeca.nov();
    for (const k of ROKI) {
      const kdo = ROKI.find((i) => g.vrecka[i] === k), v = this.vrh[k], a = 1 - Math.exp(-dt * 14);
      if (kdo) {
        const r = roke[kdo]; v.p.set(r.p.x, r.p.y, r.p.z); v.q.set(r.q.x, r.q.y, r.q.z, r.q.w);
        const t = g.konica(r), d = t.y - TORTA.vrh, stisk = g.brizga[kdo] ? 0.95 + 0.025 * Math.sin(this.t * 22) : 1;
        _s.set(stisk, 1, stisk);
        // obroč na torti kaže, kam bo padla krema
        if (Math.hypot(t.x - TORTA.x, t.z - TORTA.z) < TORTA.r && d < 0.14 && d > -0.08) this.rdeca.dodaj(t.x, TORTA.vrh + 0.004, t.z, 0, d < 0.055 ? 1 : 1 + (d - 0.055) * 12, Math.PI / 2, 0);
      } else { v.p.lerp(_p.set(VRECKI[k].x, VRECKI[k].y, VRECKI[k].z), a); v.q.slerp(POKONCI, a); _s.set(1, 1, 1); }
      this.vrecke[k].nov().dodajM(_m.compose(v.p, v.q, _s)).konec();
    }
    this.rdeca.konec();
  }
  protected kljucTable(): string { const g = this.g; return `${g.krog}|${Math.round(g.pokritost * 50)}|${Math.round(g.natancnost * 50)}`; }
  protected vsebina(c: Platno, x: number, y: number, w: number, h: number): void {
    const g = this.g, s = h, cx = x + s / 2 + 26, cy = y + s / 2, m = (s * 0.44) / TORTA.r;
    kartica(c, x + 26, y, s, s, { r: 26 });
    c.beginPath(); c.arc(cx, cy, s * 0.45, 0, 7); c.fillStyle = '#F8B5C0'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#EE8FA0'; c.stroke();
    c.fillStyle = '#8A1236'; for (const t of g.tarce) { c.beginPath(); c.arc(cx + t.x * m, cy + t.z * m, 4.6, 0, 7); c.fill(); }
    const X = x + s + 62, W = w - s - 74;
    vrstica(c, besedila.okrasevanjePrikaz.tortaOd(g.krog + 1, g.vzorci.length, IME_VZORCA[g.vzorci[g.krog]!]), X, y + 26, W, { vel: 29 });
    this.napredek(c, X, y + 72, W, g.pokritost, besedila.okrasevanjePrikaz.pokritVzorec); this.napredek(c, X, y + 144, W, g.natancnost, besedila.okrasevanjePrikaz.natancnost);
  }
}
