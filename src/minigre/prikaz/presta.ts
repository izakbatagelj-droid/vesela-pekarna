import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
import { Gradnik, krogla, obroc, sum3, uvSkatla, valj, zaobljena } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';
import { snov, snovDodatna, teksturaMehka } from '../../view/kit/snovi';
import { BARVE, kartica, vrstica, type Platno } from '../../view/vmesnik/risba';
import type { T2 } from '../pravila/krivulje';
import { DESKA, IME_OBLIKE, type Presta } from '../pravila/presta';
import { Mnozica, Prikaz } from './osnova';
import { besedila } from '../../data/besedila';

const RAD = 10, NAJ = 260, R = 0.0175;
const _c = new Color(), _d = new Color();

/** Testena vrv, ki sledi položenim točkam. Medpomnilniki so stalni, na novo se računa samo konec. */
class Vrv {
  readonly mreza: Mesh<BufferGeometry>;
  private pos = new BufferAttribute(new Float32Array(NAJ * RAD * 3), 3); private nor = new BufferAttribute(new Float32Array(NAJ * RAD * 3), 3); private col = new BufferAttribute(new Float32Array(NAJ * RAD * 3), 3);
  constructor() {
    const g = new BufferGeometry(), ix: number[] = [];
    for (let i = 0; i < NAJ - 1; i++) for (let j = 0; j < RAD; j++) { const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD); ix.push(a, a + RAD, b, b, a + RAD, b + RAD); }
    for (const a of [this.pos, this.nor, this.col]) a.setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', this.col); g.setAttribute('uv', new BufferAttribute(new Float32Array(NAJ * RAD * 2), 2)); g.setIndex(ix);
    this.mreza = new Mesh(g, snov('glina')); this.mreza.frustumCulled = false; this.mreza.receiveShadow = true;
  }
  /** pecenost 0..1 obarva testo zlato rjavo. */
  oblikuj(t: readonly T2[], dvig: readonly number[], konec: T2, pecenost: number): void {
    const n = Math.min(NAJ, t.length + 1), T = (i: number): T2 => (i < t.length ? t[i]! : konec);
    const s = 1 + pecenost * 0.22;
    for (let i = 0; i < n; i++) {
      const a = T(Math.max(0, i - 2)), b = T(Math.min(n - 1, i + 2)), q = T(i); let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      // sredina vrvi je debelejša, konca se zožita kot pri pravi presti
      const k = i / Math.max(1, n - 1), z = Math.min(1, 0.45 + Math.min(i, n - 1 - i) * 0.09), r = R * s * z * (0.86 + 0.2 * Math.sin(k * Math.PI)) * (i === 0 || i === n - 1 ? 0.05 : 1), y0 = R * s * 0.9 + (dvig[i] ?? 0) * s;
      for (let j = 0; j < RAD; j++) {
        const f = (j / RAD) * Math.PI * 2, c = Math.cos(f), u = Math.sin(f), v = i * RAD + j, nx = -tz * c, nz = tx * c, w = 1 + (sum3(q.x * 60, j * 0.8, q.z * 60) - 0.5) * 0.1;
        this.pos.setXYZ(v, q.x + nx * r * w, y0 + u * r * (u < 0 ? 0.85 : 0.95) * w, q.z + nz * r * w); this.nor.setXYZ(v, nx, u, nz);
        const g = 0.72 + 0.28 * (u * 0.5 + 0.5);
        _c.set(0xfbe6bb); if (pecenost) _c.lerp(_d.set(u > 0.1 ? 0xb5642a : 0xd99a4f), pecenost * (0.85 + 0.15 * w)); _c.multiplyScalar(g); this.col.setXYZ(v, _c.r, _c.g, _c.b);
      }
    }
    for (const a of [this.pos, this.nor, this.col]) a.needsUpdate = true;
    this.mreza.geometry.setDrawRange(0, (n - 1) * RAD * 6);
  }
  dispose(): void { this.mreza.removeFromParent(); this.mreza.geometry.dispose(); }
}

/** Kje pot prečka že položeno testo: tam se vrv dvigne čez. */
function dvigi(pot: readonly T2[]): number[] {
  const d = pot.map((p, i) => { let naj = 1; for (let j = 0; j < i - 14; j++) naj = Math.min(naj, Math.hypot(p.x - pot[j]!.x, p.z - pot[j]!.z)); const u = Math.max(0, 1 - naj / 0.042); return Math.min(1, u * 1.7) * R * 1.55; });
  for (let k = 0; k < 3; k++) for (let i = 1; i < d.length - 1; i++) d[i] = (d[i - 1]! + d[i]! * 2 + d[i + 1]!) / 4;
  return d;
}

export class PrikazPreste extends Prikaz<Presta> {
  private vrv = this.hrani(new Vrv()); private pike: Mnozica; private kaz: Mnozica; private kepa: Mnozica; private sol: Mnozica;
  private dvig: number[] = []; private krog = -1; private nap = -1; private peka = 0;
  constructor(g: Presta) {
    super(g, besedila.prestaPrikaz.oblikovanjePrest); this.odstotki = true;
    const d = new Gradnik();
    d.dodaj(uvSkatla(zaobljena(0.56, DESKA.y, 0.4, 0.013), 1.4), { barva: 0xe2ac74, snov: 'les', na: [DESKA.x, DESKA.y / 2, DESKA.z] });
    // skodelica soli in moke ob strani
    d.dodaj(valj(0.055, 0.042, 0.05, 28), { barva: P.koralna, snov: 'lesk', na: [-0.4, 0.025, 0.02] }).dodaj(krogla(0.05, 20, 10), { barva: 0xfff8ec, na: [-0.4, 0.047, 0.02], merilo: [1, 0.35, 1] })
      .dodaj(valj(0.055, 0.042, 0.05, 28), { barva: P.rumena, snov: 'lesk', na: [0.4, 0.025, 0.02] }).dodaj(krogla(0.05, 20, 10), { barva: 0xf4f7fa, na: [0.4, 0.047, 0.02], merilo: [1, 0.35, 1] });
    this.staticno(d, 'deska');
    // mehki madeži moke
    const moka = this.hrani(new Mnozica(new Group().add(new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), snovDodatna('mini-moka', () => new MeshBasicMaterial({ map: teksturaMehka(), color: 0xfff8ea, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })))), 60, this.koren)).nov();
    for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 60); moka.dodaj(DESKA.x + Math.cos(a) * r * 0.2, DESKA.y + 0.0006, DESKA.z + Math.sin(a) * r * 0.125, 0, 0.03 + 0.13 * sum3(i * 1.7, 1.3, 2.1) ** 2); }
    moka.konec();
    this.vrv.mreza.position.set(DESKA.x, DESKA.y, DESKA.z); this.koren.add(this.vrv.mreza);
    this.pike = this.hrani(new Mnozica(new Gradnik().dodaj(valj(0.0062, 0.0062, 0.002, 10), { barva: P.bela, snov: 'sij' }), 140, this.koren, { barve: true }));
    this.kaz = this.hrani(new Mnozica(new Gradnik().dodaj(obroc(0.027, 0.0042, 30, 8), { barva: 0xffb800, snov: 'sij', kot: [Math.PI / 2, 0, 0] }), 2, this.koren));
    this.kepa = this.hrani(new Mnozica(new Gradnik().dodaj(krogla(0.03, 22, 16), { barva: P.rumena, snov: 'lesk' }), 1, this.koren));
    this.sol = this.hrani(new Mnozica(new Gradnik().dodaj(zaobljena(0.0062, 0.005, 0.0062, 0.0014, 2), { barva: P.bela, snov: 'lesk' }), 40, this.koren));
  }
  protected override ponastavi(): void { this.krog = -1; }
  protected narisi(dt: number): void {
    const g = this.g;
    if (this.krog !== g.krog) { this.krog = g.krog; this.dvig = dvigi(g.pot); this.nap = -1; this.peka = 0; }
    const konec = g.sled.length >= g.pot.length && g.pot.length > 0, prej = this.peka;
    this.peka = konec ? Math.min(1, this.peka + dt * 1.1) : 0;
    if (g.kdo || this.nap !== g.sled.length || prej !== this.peka) this.vrv.oblikuj(g.sled, this.dvig, konec ? g.sled[g.sled.length - 1]! : g.konec, this.peka);
    this.nap = g.sled.length;
    const y = DESKA.y + 0.0016;
    this.pike.nov();
    if (!konec) for (let i = 0; i < g.pot.length; i += 3) {
      if (i < g.sled.length) continue;
      const p = g.pot[i]!;
      const val = Math.max(0, 1 - Math.abs(((i - g.sled.length) / 3 - ((this.t * 9) % 26)) / 3)); // svetel val potuje v smeri vleke
      this.pike.dodaj(DESKA.x + p.x, y, DESKA.z + p.z, 0, 0.85 + 0.6 * val).barva(val > 0.25 ? 0xffd348 : 0xe8703f);
    }
    this.pike.konec();
    this.kaz.nov(); this.kepa.nov(); this.sol.nov();
    if (!konec && g.pot.length) {
      const c = g.pot[Math.min(g.pot.length - 1, g.sled.length + 3)]!, u = 1 + 0.12 * Math.sin(this.t * 5);
      this.kaz.dodaj(DESKA.x + c.x, y + 0.004, DESKA.z + c.z, 0, u);
      this.kepa.dodaj(DESKA.x + g.konec.x, DESKA.y + 0.026, DESKA.z + g.konec.z, 0, g.kdo ? 1 : u); this.senca(DESKA.x + g.konec.x, DESKA.z + g.konec.z, 0.045, y);
    }
    if (this.peka > 0.6) for (let i = 6; i < g.sled.length - 4; i += 6) {
      const p = g.sled[i]!, f = i * 2.4, v = this.dvig[i] ?? 0;
      this.sol.dodaj(DESKA.x + p.x + Math.cos(f) * 0.008, DESKA.y + R * 2.2 + v * 1.2 + (1 - this.peka) * 0.12, DESKA.z + p.z + Math.sin(f) * 0.008, f);
    }
    this.kaz.konec(); this.kepa.konec(); this.sol.konec();
  }
  protected kljucTable(): string { const g = this.g; return `${g.krog}|${Math.round(g.napredek * 50)}|${Math.round(g.odstopanje * 1000)}`; }
  protected vsebina(c: Platno, x: number, y: number, w: number, h: number): void {
    const g = this.g, cx = x + 26 + 140, cy = y + h / 2, m = 640;
    kartica(c, x + 26, y, 280, h, { r: 26 });
    const crta = (t: readonly T2[], b: string, d: number): void => { c.beginPath(); t.forEach((p, i) => (i ? c.lineTo(cx + p.x * m, cy + p.z * m) : c.moveTo(cx + p.x * m, cy + p.z * m))); c.strokeStyle = b; c.lineWidth = d; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    crta(g.pot, '#E3C48F', 25); crta(g.pot, '#F6DFAF', 18); crta(g.pot.slice(0, g.sled.length), '#C9783A', 16);
    const X = x + 342, W = w - 354;
    vrstica(c, besedila.prestaPrikaz.od(g.krog + 1, g.oblike.length, IME_OBLIKE[g.oblike[g.krog]!]), X, y + 26, W, { vel: 31 });
    this.napredek(c, X, y + 74, W, g.napredek, besedila.prestaPrikaz.potTesta);
    const mm = Math.round(g.odstopanje * 1000);
    vrstica(c, besedila.prestaPrikaz.odstopanje, X, y + 158, W, { vel: 25 }); vrstica(c, besedila.prestaPrikaz.mm(mm), X + W, y + 158, 120, { vel: 27, poravnava: 'desno', barva: mm > 20 ? BARVE.koralnaTemna : BARVE.zelena });
  }
}
