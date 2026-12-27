import { Box3, ExtrudeGeometry, Matrix4, Quaternion, Shape, Vector3 } from 'three';
import { Gradnik, kapsula, skatla, valj, zaobljena, type V3 } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { BARVE, kartica, trak, vrstica, type Platno } from '../../view/vmesnik/risba';
import { narisiIkono } from '../../view/vmesnik/ikone';
import { CAS_PEKE, MESTA_PECIC, RESETKI, type Pecice, type Pecivo } from '../pravila/pecice';
import type { Roka } from '../pravila/skupno';
import { izdelek } from './modeli';
import { blizje, Mnozica, Napisi, Prikaz, Zaloga } from './osnova';
import { besedila } from '../../data/besedila';

const W = 0.236, H = 0.3, GL = 0.2, Z0 = -0.225; // Z0 = hrbet pečice
type Stopnja = '0' | '0.5' | '1' | '1.5' | '2';
const _m = new Matrix4(), _p = new Vector3(), _q = new Quaternion(), _s = new Vector3(1, 1, 1);

function zaobljenShape(w: number, h: number, r: number, y = 0): Shape {
  const s = new Shape(), a = w / 2; s.moveTo(-a + r, y); s.lineTo(a - r, y); s.absarc(a - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(a, y + h - r); s.absarc(a - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-a + r, y + h); s.absarc(-a + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-a, y + r); s.absarc(-a + r, y + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
const izrez = (o: Shape, d: number, f = 0.007, b = 1): ExtrudeGeometry => new ExtrudeGeometry(o, { depth: d - 2 * f, bevelEnabled: true, bevelSize: f, bevelThickness: f, bevelOffset: -f, bevelSegments: b, curveSegments: b > 1 ? 8 : 3 });

function telo(): Gradnik {
  const g = new Gradnik(), lok = new Shape(), a = W / 2, r = 0.07;
  lok.moveTo(-a + 0.02, 0.014); lok.lineTo(a - 0.02, 0.014); lok.absarc(a - 0.02, 0.034, 0.02, -Math.PI / 2, 0, false); lok.lineTo(a, H - r); lok.absarc(a - r, H - r, r, 0, Math.PI / 2, false);
  lok.lineTo(-a + r, H); lok.absarc(-a + r, H - r, r, Math.PI / 2, Math.PI, false); lok.lineTo(-a, 0.034); lok.absarc(-a + 0.02, 0.034, 0.02, Math.PI, Math.PI * 1.5, false);
  lok.holes.push(new Shape(zaobljenShape(0.182, 0.136, 0.02, 0.052).getPoints(4)));
  g.dodaj(izrez(lok, GL, 0.01, 2), { barva: 0xfff1d6, snov: 'lesk', na: [0, 0, Z0 + 0.01] });
  // turkizni okvir ustja
  const ok = zaobljenShape(0.21, 0.164, 0.03, 0.038); ok.holes.push(new Shape(zaobljenShape(0.178, 0.132, 0.018, 0.054).getPoints(4)));
  g.dodaj(izrez(ok, 0.018, 0.005), { barva: P.turkizna, snov: 'lesk', na: [0, 0, Z0 + GL - 0.004] });
  g.dodaj(skatla(0.186, 0.14, 0.006), { barva: (_x, y, _z, _a, _b, _c, c) => { c.setRGB(0.95, 0.36 + Math.max(0, 0.07 - Math.abs(y - 0.03)) * 4.2, 0.08); }, snov: 'sij', na: [0, 0.12, Z0 + 0.014] });
  g.dodaj(skatla(0.186, 0.006, 0.17), { barva: 0x6b4a38, na: [0, 0.054, Z0 + 0.1] });
  for (const x of [-0.09, 0.09]) g.dodaj(skatla(0.006, 0.13, 0.17), { barva: 0xb5672c, na: [x, 0.12, Z0 + 0.1] }).dodaj(valj(0.017, 0.019, 0.018, 10), { barva: 0x4a403b, na: [x * 0.92, 0.009, Z0 + 0.04] }).dodaj(valj(0.017, 0.019, 0.018, 10), { barva: 0x4a403b, na: [x * 0.92, 0.009, Z0 + 0.17] });
  return g;
}
function vrata(): Gradnik { // tečaj v izhodišču, spodaj
  const g = new Gradnik(), o = zaobljenShape(0.186, 0.138, 0.02); o.holes.push(new Shape(zaobljenShape(0.144, 0.086, 0.016, 0.018).getPoints(4)));
  g.dodaj(izrez(o, 0.014, 0.004), { barva: P.turkizna, snov: 'lesk' }).dodaj(skatla(0.15, 0.092, 0.003), { barva: 0xffd9a0, snov: 'steklo', na: [0, 0.061, 0.006] })
    .dodaj(kapsula(0.0095, 0.1, 12), { barva: P.rumena, snov: 'lesk', na: [0, 0.119, 0.026], kot: [0, 0, Math.PI / 2] });
  for (const x of [-0.045, 0.045]) g.dodaj(valj(0.006, 0.006, 0.02, 10), { barva: P.rumenaTemna, snov: 'lesk', na: [x, 0.119, 0.016], kot: [Math.PI / 2, 0, 0] });
  return g;
}
function pekac(): Gradnik {
  const g = new Gradnik(), o = zaobljenShape(0.162, 0.112, 0.016, -0.056); o.holes.push(new Shape(zaobljenShape(0.148, 0.098, 0.011, -0.049).getPoints(3)));
  return g.dodaj(izrez(o, 0.014, 0.003), { barva: 0x5b5450, snov: 'lesk', kot: [-Math.PI / 2, 0, 0] }).dodaj(skatla(0.152, 0.004, 0.102), { barva: 0x6f6762, na: [0, 0.003, 0] });
}

const STANJA = [
  { b: '#174844', p: '#cfe6da', n: besedila.pecicePrikaz.prazna, i: '' }, { b: '#9a4a12', p: '#fff3cf', n: besedila.pecicePrikaz.pece, i: 'ura' }, { b: '#17642a', p: '#ffffff', n: besedila.pecicePrikaz.peceno, i: 'kljukica' },
  { b: '#c9452f', p: '#ffffff', n: besedila.pecicePrikaz.pohiti, i: 'opozorilo' }, { b: '#33211a', p: '#ffc4b4', n: besedila.pecicePrikaz.zazgano, i: 'kriz' },
] as const;

export class PrikazPecic extends Prikaz<Pecice> {
  private vrata: Mnozica; private pekaci: Mnozica; private crte: Mnozica; private napisi: Napisi; private kosi: Zaloga<`${Pecivo}|${Stopnja}`>;
  private odprtost = [0, 0, 0, 0]; private merila = new Map<string, number>();
  constructor(g: Pecice) {
    super(g, besedila.pecicePrikaz.izzivSPecicami);
    const vse = new Gradnik(), t = telo(); for (let i = 0; i < 4; i++) vse.vkljuci(t, [MESTA_PECIC[i]!.x, 0, 0]);
    for (const r of RESETKI) { // hladilni rešetki
      for (let i = 0; i < 7; i++) vse.dodaj(valj(0.0032, 0.0032, 0.115, 6), { barva: 0xd9d6cf, snov: 'lesk', na: [r.x + (i - 3) * 0.027, r.y - 0.005, r.z], kot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.055, 0.055]) { vse.dodaj(valj(0.0048, 0.0048, 0.184, 8), { barva: P.koralna, snov: 'lesk', na: [r.x, r.y - 0.009, r.z + z], kot: [0, 0, Math.PI / 2] }); for (const x of [-0.08, 0.08]) vse.dodaj(valj(0.0048, 0.0048, 0.034, 8), { barva: P.koralna, snov: 'lesk', na: [r.x + x, 0.018, r.z + z] }); }
    }
    vse.dodaj(zaobljena(0.37, 0.007, 0.15, 0.003), { barva: P.turkiznaSvetla, na: [0, 0.0035, 0.18] }).dodaj(zaobljena(0.35, 0.002, 0.13, 0.001), { barva: P.vanilija, na: [0, 0.0072, 0.18] });
    this.staticno(vse, 'pecice');
    this.vrata = this.hrani(new Mnozica(vrata(), 4, this.koren)); this.pekaci = this.hrani(new Mnozica(pekac(), 14, this.koren, { senca: true }));
    this.crte = this.hrani(new Mnozica(new Gradnik().dodaj(zaobljena(1, 0.008, 0.004, 0.0019, 1), { barva: P.bela, snov: 'sij' }), 8, this.koren, { barve: true }));
    this.kosi = this.hrani(new Zaloga<`${Pecivo}|${Stopnja}`>((k) => { const [v, s] = k.split('|') as [Pecivo, Stopnja]; return new Mnozica(izdelek(v, Number(s)), 48, this.koren, { senca: true }); }));
    this.napisi = this.hrani(new Napisi(STANJA.map((s) => (c: Platno, w: number, h: number) => {
      c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, h * 0.42); c.fillStyle = s.b; c.fill(); c.lineWidth = 7; c.strokeStyle = BARVE.turkizna; c.stroke();
      if (s.i) narisiIkono(c, s.i, h * 0.6, h / 2, h * 0.52, s.p); vrstica(c, s.n, s.i ? h * 1 : w / 2, h / 2, w - h * (s.i ? 1.25 : 0.6), { vel: h * 0.5, barva: s.p, poravnava: s.i ? 'levo' : 'sredina' });
    }), [0, 1, 2, 3].map((i) => ({ na: [MESTA_PECIC[i]!.x, 0.249, Z0 + GL + 0.0012] as V3, w: 0.156, h: 0.041 })), 3.8, this.koren));
  }
  /** Največja ploskvena mera izdelka, da trije kosi lepo zapolnijo pekač. */
  private merilo(v: Pecivo): number {
    let m = this.merila.get(v);
    if (m === undefined) { const s = new Box3().setFromObject(izdelek(v)).getSize(new Vector3()); m = v === 'kruh' ? Math.min(0.12 / s.x, 0.09 / s.z) : Math.min(0.063 / Math.max(s.x, s.z), 0.05 / s.y); this.merila.set(v, m); }
    return m;
  }
  private pladenj(v: Pecivo, pec: number, x: number, y: number, z: number, s = 1): void {
    this.pekaci.dodaj(x, y, z, 0, s);
    const st: Stopnja = pec < 0.34 ? '0' : pec < 0.95 ? '0.5' : pec < 1.45 ? '1' : pec < 1.98 ? '1.5' : '2', m = this.kosi.za(`${v}|${st}`), k = this.merilo(v) * s;
    if (v === 'kruh') { m.dodaj(x, y + 0.006, z, 0, k); return; }
    for (const [dx, dz] of [[-0.042, -0.018], [0.04, -0.02], [0, 0.021]] as const) m.dodaj(x + dx * s, y + 0.006, z + dz * s, 0.2, k * 0.95);
  }
  protected narisi(dt: number, roke: Record<'leva' | 'desna', Roka>): void {
    const g = this.g; this.vrata.nov(); this.pekaci.nov(); this.kosi.nov(); this.crte.nov();
    for (let i = 0; i < 4; i++) {
      const m = MESTA_PECIC[i]!; this.odprtost[i] = blizje(this.odprtost[i]!, g.vrata[i] ? 1 : 0, dt, 9);
      this.vrata.dodajM(_m.compose(_p.set(m.x, 0.05, Z0 + GL + 0.006), _q.setFromAxisAngle(X, this.odprtost[i]! * 1.5), _s));
      this.senca(m.x, Z0 + GL / 2 + 0.01, 0.19);
      const p = g.vPecici(i), s = p ? g.stanje(p) : 'surovo';
      this.napisi.nastavi(i, !p ? 0 : s === 'surovo' ? 1 : s === 'zazgano' ? 4 : p.opozorjen && this.t % 0.6 < 0.42 ? 3 : 2);
      if (p) {
        const c = CAS_PEKE[p.vrsta], d = s === 'surovo' ? p.peka / c : s === 'peceno' && !g.mirna ? 1 - (p.peka - c) / g.okno : s === 'peceno' ? 1 : 0, w = 0.13;
        this.crte.dodajM(_m.compose(_p.set(m.x, 0.217, Z0 + GL + 0.002), _q.identity(), _v.set(w, 1, 1))).barva(0x5d4a3c);
        if (d > 0.02) this.crte.dodajM(_m.compose(_p.set(m.x - (w * (1 - d)) / 2, 0.217, Z0 + GL + 0.0045), _q.identity(), _v.set(w * d, 0.8, 1))).barva(s === 'surovo' ? 0xffb02e : 0x58c46a);
      }
    }
    for (const p of g.pladnji) {
      const pec = g.pecenost(p);
      if (p.roka) { const r = roke[p.roka].p; this.pladenj(p.vrsta, pec, r.x, r.y - 0.03, r.z - 0.03); this.senca(r.x, r.z - 0.03, 0.1); } else { const m = MESTA_PECIC[p.mesto]!; this.pladenj(p.vrsta, pec, m.x, m.y - (p.mesto < 4 ? 0.016 : 0.003), m.z - (p.mesto < 4 ? 0.065 : 0)); if (p.mesto > 3) this.senca(m.x, m.z, 0.11, 0.009); }
    }
    for (const o of g.oddani) { const m = RESETKI[o.resetka]!, u = Math.max(0, (o.t - 1.3) / 0.5); this.pladenj(o.vrsta, g.pecenost(o), m.x, m.y + u * 0.08, m.z, 1 - u); this.senca(m.x, m.z, 0.12); }
    this.vrata.konec(); this.pekaci.konec(); this.kosi.konec(); this.crte.konec();
  }
  protected kljucTable(): string { const g = this.g; return `${g.pecenih}|${g.zazganih}|${g.pladnji.map((p) => p.mesto).join()}`; }
  protected vsebina(c: Platno, x: number, y: number, w: number): void {
    const g = this.g, X = x + w / 2, s = w / 3, ostane = g.skupaj - g.pecenih - g.zazganih;
    ([['opravljeno', g.pecenih, besedila.pecicePrikaz.peceno, BARVE.zelena], ['pecica', ostane, besedila.pecicePrikaz.seCaka, BARVE.turkizna], ['kriz', g.zazganih, besedila.pecicePrikaz.zazgano, BARVE.koralnaTemna]] as const).forEach(([i, n, ime, b], k) => {
      const cx = X + (k - 1) * s; kartica(c, cx - s / 2 + 8, y, s - 16, 134, { r: 24 });
      narisiIkono(c, i, cx - 44, y + 50, 62, b); vrstica(c, String(n), cx + 40, y + 52, 100, { vel: 62, poravnava: 'sredina' }); vrstica(c, ime, cx, y + 108, s - 30, { vel: 27, poravnava: 'sredina' });
    });
    trak(c, x + 10, y + 152, w - 20, 26, (g.pecenih + g.zazganih) / Math.max(1, g.skupaj));
  }
}
const X = new Vector3(1, 0, 0), _v = new Vector3();
