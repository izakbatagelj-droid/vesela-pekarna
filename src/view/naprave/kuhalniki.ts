import { Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Matrix4, Object3D, RingGeometry, CircleGeometry, type BufferGeometry } from 'three';
import { cev, Gradnik, kapsula, krogla, skatla, valj, vrtenina, zaobljena, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { snov } from '../kit/snovi';
import { Para } from './delci';
import { Nalepke, type StanjeNapisa } from './nalepke';
import { EMAJL, blizje, izrez, nogice, obris, pravokotnik, prijem, rocajX, sestavi, TEMNA, Zar, type Naprava } from './skupno';

const L = 'lesk' as const;
/** Nagnjen pultek z zaslončkom pred napravo; hrbet je na z0, vrh na višini h. Vrne zaslonček. */
function pultek(g: Gradnik, z0: number, h: number): Nalepke {
  const w = 0.2, y0 = h * 0.36, dz = 0.058, nagib = -Math.atan2(dz, h - y0), sy = -Math.sin(nagib), cz = Math.cos(nagib);
  g.dodaj(izrez(obris([[-(z0 - 0.02), 0.006, 0.006], [-(z0 + 0.062), 0.006, 0.01], [-(z0 + 0.062), y0, 0.012], [-(z0 + 0.004), h, 0.014], [-(z0 - 0.02), h, 0.006]]), w, 0.009, { os: 'x' }), { barva: P.vanilija, snov: L });
  const y = (y0 + h) / 2, z = z0 + 0.033, na = (d: number): V3 => [0, y + sy * d, z + cz * d];
  g.dodaj(izrez(pravokotnik(w - 0.018, 0.0585, 0.026), 0.008, 0.003), { barva: P.turkiznaTemna, snov: L, na: na(0.0005), kot: [nagib, 0, 0] });
  return new Nalepke().zaslon(0.168, na(0.0052), [nagib, 0, 0]).koncaj();
}
const _m = new Matrix4();

/** Cvrtnik s štirimi mesti na (±0,06, 0,1, ±0,06) in steklenim pokrovom. */
export class Cvrtnik implements Naprava {
  readonly koren = new Group();
  /** Cilj zaprtosti pokrova 0..1. */
  zaprt = 0; cvre = false;
  readonly rocaj: Object3D;
  private tecaj = new Group(); private nal: Nalepke; private para = new Para(0, 0.17, -0.02, 0.07); private k = 0; private c = 0;
  private mehurcki: InstancedMesh; private faza = new Float32Array(26);
  constructor() {
    this.koren.name = 'cvrtnik';
    const g = new Gradnik();
    nogice(g, [[-0.095, -0.09], [0.095, -0.09], [-0.095, 0.09], [0.095, 0.09]], 0.018, 0.016);
    const plasc = pravokotnik(0.26, 0.256, 0.055); plasc.holes.push(pravokotnik(0.228, 0.224, 0.042));
    g.dodaj(izrez(plasc, 0.112, 0.007, { os: 'y' }), { barva: EMAJL, snov: L, na: [0, 0.068, 0] });
    g.dodaj(izrez(pravokotnik(0.25, 0.246, 0.05), 0.01, 0.003, { os: 'y' }), { barva: EMAJL, snov: L, na: [0, 0.018, 0] });
    const rob = pravokotnik(0.262, 0.258, 0.056); rob.holes.push(pravokotnik(0.226, 0.222, 0.04));
    g.dodaj(izrez(rob, 0.016, 0.0065, { os: 'y' }), { barva: P.vanilija, snov: L, na: [0, 0.126, 0] });
    // olje: rahlo valovita jantarna gladina, ob robu temnejša
    g.dodaj(new CircleGeometry(0.15, 28).rotateX(-Math.PI / 2), { snov: L, na: [0, 0.106, 0], merilo: [0.8, 1, 0.78], barva: (x, _y, z, _a, _b, _c, c) => { c.set(0xf2a92c).lerp(new Color(0xb8650f), Math.min(1, Math.hypot(x, z) / 0.15) ** 2); } });
    this.nal = pultek(g, 0.124, 0.083);
    this.koren.add(sestavi(g, 'cvrtnik', 0.55)); this.koren.add(this.nal.mreza);

    const p = new Gradnik(), okvir = pravokotnik(0.254, 0.25, 0.055, 0, -0.125); okvir.holes.push(pravokotnik(0.214, 0.21, 0.04, 0, -0.125));
    p.dodaj(izrez(okvir, 0.018, 0.007, { os: 'y' }), { barva: EMAJL, snov: L, na: [0, 0.009, 0] });
    p.dodaj(kupola(0.216, 0.212, 0.05), { barva: 0x9fb0aa, snov: 'steklo', na: [0, 0.012, 0.125] });
    p.dodaj(valj(0.012, 0.012, 0.13, 12), { barva: P.turkiznaTemna, snov: L, na: [0, 0.006, 0.004], kot: [0, 0, Math.PI / 2] });
    rocajX(p, 0.15, 0.0145, [0, 0.016, 0.29], 0.044);
    this.tecaj.position.set(0, 0.135, -0.125); this.koren.add(this.tecaj);
    this.rocaj = prijem(this.tecaj, sestavi(p, 'pokrov'), [0, 0.016, 0.29], 'rocaj');

    const b = new Gradnik(); b.dodaj(krogla(1, 8, 5), { barva: 0xffd98a, snov: L });
    this.mehurcki = new InstancedMesh(b.geometrije().get(L)!, snov(L), 26); this.mehurcki.name = 'mehurcki'; this.mehurcki.frustumCulled = false; this.mehurcki.visible = false;
    this.mehurcki.instanceMatrix.setUsage(DynamicDrawUsage); for (let i = 0; i < 26; i++) this.faza[i] = i / 26;
    this.koren.add(this.mehurcki, this.para.mreza);
  }
  napis(stanje: StanjeNapisa, besedilo: string, delez: number): void { this.nal.napis(stanje, besedilo, delez); }
  posodobi(dt: number): void {
    this.k = blizje(this.k, MathUtils.clamp(this.zaprt, 0, 1), dt, 9); this.tecaj.rotation.x = -(1 - this.k) * 1.75;
    this.c = blizje(this.c, this.cvre ? 1 : 0, dt, 4); this.para.posodobi(dt, this.c);
    this.mehurcki.visible = this.c > 0.02; if (!this.mehurcki.visible) return;
    for (let i = 0; i < 26; i++) {
      const f = this.faza[i] = (this.faza[i]! + dt * (1.3 + (i % 5) * 0.22)) % 1, a = i * 2.3999, q = i % 3 ? 0.052 + (i % 4) * 0.004 : 0.022;
      const mx = i & 1 ? 0.056 : -0.056, mz = i & 2 ? 0.056 : -0.056, r = this.c * (0.0048 + (i % 4) * 0.0014) * Math.sin(Math.PI * Math.sqrt(f));
      this.mehurcki.setMatrixAt(i, _m.makeScale(r, r * 0.8, r).setPosition(MathUtils.clamp(mx + Math.cos(a) * q, -0.104, 0.104), 0.1065, MathUtils.clamp(mz + Math.sin(a) * q, -0.1, 0.1)));
    }
    this.mehurcki.instanceMatrix.needsUpdate = true;
  }
}
/** Nizka steklena kupola nad zaobljenim pravokotnikom. */
function kupola(w: number, d: number, h: number): BufferGeometry {
  const g = zaobljena(w, h * 2, d, h * 0.86, 4), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
  return g;
}

/** Kuhalna plošča s ponvijo; dno ponve je na y = 0,05. */
export class Ponev implements Naprava {
  readonly koren = new Group(); greje = false;
  private nal: Nalepke; private zar: Zar; private para = new Para(0, 0.07, 0, 0.05); private c = 0;
  constructor() {
    this.koren.name = 'ponev';
    const g = new Gradnik();
    nogice(g, [[-0.08, -0.075], [0.08, -0.075], [-0.08, 0.075], [0.08, 0.075]], 0.016, 0.012);
    g.dodaj(izrez(pravokotnik(0.216, 0.21, 0.05), 0.027, 0.01, { os: 'y' }), { barva: EMAJL, snov: L, na: [0, 0.0225, 0] });
    g.dodaj(vrtenina([[0.09, 0.034], [0.09, 0.039], [0.086, 0.041], [0, 0.041]], 32), { barva: TEMNA, snov: L });
    // ponev z debelim zaobljenim robom
    const pan = 0x4d4a4b;
    g.dodaj(vrtenina([[0, 0.043], [0.08, 0.043], [0.089, 0.048], [0.1, 0.074], [0.1015, 0.0785], [0.0985, 0.08], [0.0955, 0.077], [0.086, 0.054], [0.081, 0.05], [0, 0.05]], 40), { snov: L, barva: (x, y, z, _a, ny, _b, c) => { c.set(ny > 0.9 && Math.hypot(x, z) < 0.084 ? 0x5c5757 : pan); if (y > 0.076) c.set(0x7a7573); } });
    g.dodaj(cev([[0.09, 0.066, 0], [0.115, 0.074, 0], [0.13, 0.078, 0]], 0.008, 6, 8), { barva: pan, snov: L, kot: [0, 0.38, 0] });
    g.dodaj(kapsula(0.0135, 0.075, 12), { barva: P.rumena, snov: L, na: [0.168 * Math.cos(0.38), 0.083, -0.168 * Math.sin(0.38)], kot: [0, 0.38, Math.PI / 2 + 0.06] });
    this.nal = pultek(g, 0.1, 0.056);
    this.koren.add(sestavi(g, 'ponev', 0.5));
    this.zar = new Zar(new RingGeometry(0.076, 0.0885, 40, 1).rotateX(-Math.PI / 2).translate(0, 0.0418, 0), (_x, _y, _z, c) => { c.setRGB(1, 0.27, 0.04); });
    this.koren.add(this.nal.mreza, this.zar.mreza, this.para.mreza);
  }
  napis(stanje: StanjeNapisa, besedilo: string, delez: number): void { this.nal.napis(stanje, besedilo, delez); }
  posodobi(dt: number, t: number): void {
    this.c = blizje(this.c, this.greje ? 1 : 0, dt, 3); this.zar.moc(this.c * (0.9 + 0.1 * Math.sin(t * 4))); this.para.posodobi(dt, this.c * 0.7);
  }
}

/** Mreža vafljevih grebenov v krogu. */
function satje(g: Gradnik, r: number, y: number): void {
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.03, l = 2 * Math.sqrt(r * r - u * u) - 0.008;
    g.dodaj(skatla(0.007, 0.006, l), { barva: 0x6a5f58, snov: L, na: [u, y, 0] }).dodaj(skatla(l, 0.006, 0.007), { barva: 0x6a5f58, snov: L, na: [0, y, u] });
  }
}
export class PekacZaVaflje implements Naprava {
  readonly koren = new Group(); zaprt = 0; greje = false; readonly rocaj: Object3D;
  private tecaj = new Group(); private nal: Nalepke; private para = new Para(0, 0.1, 0.02, 0.08); private k = 0; private c = 0;
  constructor() {
    this.koren.name = 'vafelj';
    const g = new Gradnik();
    nogice(g, [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]], 0.016, 0.014);
    g.dodaj(vrtenina([[0, 0.01], [0.086, 0.01], [0.096, 0.018], [0.1, 0.034], [0.1, 0.058], [0.097, 0.065], [0.091, 0.067], [0.088, 0.064], [0, 0.064]], 40), { snov: L, barva: (x, y, z, _a, _d, _b, c) => { c.set(Math.hypot(x, z) < 0.0895 && y > 0.0635 ? 0x4a4340 : EMAJL); } });
    satje(g, 0.088, 0.065);
    g.dodaj(zaobljena(0.085, 0.052, 0.034, 0.012), { barva: EMAJL, snov: L, na: [0, 0.042, -0.094] });
    this.nal = pultek(g, 0.097, 0.06);
    this.koren.add(sestavi(g, 'vafelj', 0.45)); this.koren.add(this.nal.mreza, this.para.mreza);
    const p = new Gradnik(), z0 = 0.1;
    const pokrov = new Gradnik();
    pokrov.dodaj(vrtenina([[0, 0.004], [0.088, 0.004], [0.091, 0.0], [0.098, 0.002], [0.101, 0.008], [0.1, 0.022], [0.09, 0.038], [0.066, 0.048], [0.03, 0.052], [0, 0.0525]], 40), { snov: L, barva: (x, _y, z, _a, ny, _b, c) => { c.set(ny < -0.5 && Math.hypot(x, z) < 0.0895 ? 0x4a4340 : P.vanilija); } });
    pokrov.dodaj(vrtenina([[0.1005, 0.007], [0.1035, 0.009], [0.1035, 0.017], [0.1, 0.02]], 40), { barva: EMAJL, snov: L });
    satje(pokrov, 0.086, 0.003);
    p.vkljuci(pokrov, [0, 0, z0]); rocajX(p, 0.12, 0.0145, [0, 0.036, 0.22], 0.035);
    p.dodaj(valj(0.011, 0.011, 0.075, 12), { barva: TEMNA, snov: L, na: [0, 0.004, 0], kot: [0, 0, Math.PI / 2] });
    this.tecaj.position.set(0, 0.0715, -z0); this.koren.add(this.tecaj);
    this.rocaj = prijem(this.tecaj, sestavi(p, 'pokrov'), [0, 0.036, 0.22], 'rocaj');
  }
  napis(stanje: StanjeNapisa, besedilo: string, delez: number): void { this.nal.napis(stanje, besedilo, delez); }
  posodobi(dt: number): void {
    this.k = blizje(this.k, MathUtils.clamp(this.zaprt, 0, 1), dt, 9); this.tecaj.rotation.x = -(1 - this.k) * 1.72;
    this.c = blizje(this.c, this.greje ? 1 : 0, dt, 3); this.para.posodobi(dt, this.c * this.k);
  }
}

/** Ožemalnik za agrume: kupica se vrti med stiskanjem, posoda kaže količino soka. */
export class Ozemalnik implements Naprava {
  readonly koren = new Group(); delez = 0; stiska = false;
  private sok: Group; private stozec: Group; private d = 0; private v = 0;
  constructor() {
    this.koren.name = 'ozemalnik';
    const g = new Gradnik();
    nogice(g, [[-0.045, -0.045], [0.045, -0.045], [-0.045, 0.045], [0.045, 0.045]], 0.015, 0.012);
    g.dodaj(vrtenina([[0, 0.009], [0.078, 0.009], [0.086, 0.016], [0.086, 0.03], [0.078, 0.042], [0.069, 0.047], [0.066, 0.045], [0, 0.045]], 36), { barva: EMAJL, snov: L });
    g.dodaj(vrtenina([[0.066, 0.13], [0.072, 0.126], [0.086, 0.136], [0.093, 0.152], [0.09, 0.156], [0.082, 0.146], [0.05, 0.138], [0, 0.138]], 36), { barva: P.vanilija, snov: L });
    g.dodaj(vrtenina([[0.068, 0.12], [0.074, 0.122], [0.074, 0.13], [0.068, 0.132]], 36), { barva: EMAJL, snov: L });
    // dulec spredaj in držaj zadaj
    g.dodaj(cev([[0, 0.06, 0.06], [0, 0.06, 0.082], [0, 0.056, 0.096], [0, 0.044, 0.101]], 0.0095, 12, 10), { barva: P.rumena, snov: L });
    g.dodaj(valj(0.017, 0.017, 0.012, 16), { barva: P.rumenaTemna, snov: L, na: [0, 0.061, 0.07], kot: [Math.PI / 2, 0, 0] });
    g.dodaj(cev([[0.062, 0.115, -0.03], [0.108, 0.112, -0.052], [0.115, 0.08, -0.056], [0.102, 0.045, -0.05], [0.066, 0.036, -0.032]], 0.0095, 18, 10), { barva: EMAJL, snov: L });
    g.dodaj(vrtenina([[0.068, 0.045], [0.07, 0.05], [0.07, 0.122]], 32), { barva: 0xe8f7f4, snov: 'steklo' });
    this.koren.add(sestavi(g, 'ozemalnik', 0.4));
    const s = new Gradnik(); s.dodaj(new CylinderGeometry(0.0655, 0.0655, 1, 30).translate(0, 0.5, 0), { barva: (_x, y, _z, _a, ny, _b, c) => { c.set(ny > 0.5 ? 0xffb93a : y > 0.5 ? 0xffa81f : 0xf58a12); }, snov: L });
    this.sok = sestavi(s, 'sok'); this.sok.position.y = 0.0462; this.sok.visible = false;
    const st = new Gradnik(), geo = krogla(1, 40, 12), p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), k = 1 + 0.13 * Math.cos(a * 8) * r; p.setXYZ(i, x * k * 0.037, Math.max(0, y) * 0.054, z * k * 0.037); }
    geo.computeVertexNormals(); st.dodaj(geo, { barva: (x, _y, z, _a, _b, _c, q) => { q.set(P.vanilija).multiplyScalar(0.78 + 0.22 * (0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 8))); }, snov: L });
    this.stozec = sestavi(st, 'stozec'); this.stozec.position.y = 0.138;
    this.koren.add(this.sok, this.stozec);
  }
  posodobi(dt: number): void {
    this.d = blizje(this.d, MathUtils.clamp(this.delez, 0, 1), dt, 5); this.sok.visible = this.d > 0.01; this.sok.scale.y = Math.max(0.001, this.d * 0.068);
    this.v = blizje(this.v, this.stiska ? 1 : 0, dt, 6); this.stozec.rotation.y = (this.stozec.rotation.y + dt * 7 * this.v) % (Math.PI * 2);
  }
}
