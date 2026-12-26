import {
  BufferGeometry, Color, DynamicDrawUsage, Euler, ExtrudeGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial,
  PlaneGeometry, Quaternion, Shape, Vector3,
} from 'three';
import { Gradnik, skatla, vrtenina } from '../kit/geo';
import { P } from '../kit/paleta';
import { snov, snovDodatna, teksturaMehka } from '../kit/snovi';
import { gladko, KOVANEC } from './skupno';

const _m = new Matrix4(), _q = new Quaternion(), _e = new Euler(), _p = new Vector3(), _s = new Vector3(), _c = new Color();
const nak = (a: number, b: number): number => a + Math.random() * (b - a);

/** Mehke krpice, ki v senčilniku vedno gledajo proti očesu (deluje pravilno za obe očesi). */
const snovOblackov = (): MeshBasicMaterial => snovDodatna('oblacki', () => {
  const m = new MeshBasicMaterial({ map: teksturaMehka(), transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float alfa; varying float vAlfa;')
      .replace('#include <project_vertex>', `vAlfa = alfa;
        vec4 mvPosition = modelViewMatrix * vec4( instanceMatrix[3].xyz, 1.0 );
        mvPosition.xy += position.xy * length( instanceMatrix[0].xyz );
        gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlfa;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlfa;');
  };
  return m;
}) as MeshBasicMaterial;

/** Zaloga delcev z vnaprej dodeljenim pomnilnikom: položaj, hitrost, starost. */
class Zaloga {
  readonly mreza: InstancedMesh;
  protected x: Float32Array; protected v: Float32Array; protected zivi: Float32Array; protected traja: Float32Array;
  private i = 0; protected aktivnih = 0;
  constructor(readonly n: number, geo: BufferGeometry, mat: ConstructorParameters<typeof InstancedMesh>[1]) {
    this.x = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.zivi = new Float32Array(n); this.traja = new Float32Array(n).fill(1);
    const m = this.mreza = new InstancedMesh(geo, mat, n); m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(DynamicDrawUsage);
    _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { m.setMatrixAt(i, _m); m.setColorAt(i, _c.set(0xffffff)); }
  }
  protected nov(px: number, py: number, pz: number, vx: number, vy: number, vz: number, traja: number, barva: number): number {
    const i = this.i; this.i = (i + 1) % this.n;
    if (this.zivi[i]! <= 0) this.aktivnih++;
    const j = i * 3; this.x[j] = px; this.x[j + 1] = py; this.x[j + 2] = pz; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.zivi[i] = this.traja[i] = traja;
    this.mreza.setColorAt(i, _c.set(barva)); this.mreza.instanceColor!.needsUpdate = true; this.mreza.visible = true;
    return i;
  }
}

export class Oblacki extends Zaloga {
  private r0: Float32Array; private r1: Float32Array; private a: Float32Array; private tez: Float32Array; private alfa: InstancedBufferAttribute;
  constructor(n: number) {
    super(n, new PlaneGeometry(2, 2), snovOblackov());
    this.r0 = new Float32Array(n); this.r1 = new Float32Array(n); this.a = new Float32Array(n); this.tez = new Float32Array(n);
    this.alfa = new InstancedBufferAttribute(new Float32Array(n), 1); this.alfa.setUsage(DynamicDrawUsage); this.mreza.geometry.setAttribute('alfa', this.alfa); this.mreza.renderOrder = 6;
  }
  dodaj(px: number, py: number, pz: number, vx: number, vy: number, vz: number, traja: number, barva: number, r0: number, r1: number, alfa: number, tez = 0): void {
    const i = this.nov(px, py, pz, vx, vy, vz, traja, barva); this.r0[i] = r0; this.r1[i] = r1; this.a[i] = alfa; this.tez[i] = tez;
  }
  posodobi(dt: number): void {
    if (!this.aktivnih) return;
    const { x, v } = this, upor = Math.exp(-1.6 * dt);
    for (let i = 0; i < this.n; i++) {
      if (this.zivi[i]! <= 0) continue;
      const j = i * 3; let z = (this.zivi[i]! -= dt);
      if (z <= 0) { this.aktivnih--; z = 0; }
      v[j + 1]! -= this.tez[i]! * dt;
      for (let k = 0; k < 3; k++) { v[j + k]! *= upor; x[j + k]! += v[j + k]! * dt; }
      const q = 1 - z / this.traja[i]!, r = z ? this.r0[i]! + (this.r1[i]! - this.r0[i]!) * Math.sqrt(q) : 0;
      this.mreza.setMatrixAt(i, _m.makeScale(r, r, r).setPosition(x[j]!, x[j + 1]!, x[j + 2]!));
      this.alfa.setX(i, this.a[i]! * Math.min(1, q * 8) * (1 - q));
    }
    this.mreza.instanceMatrix.needsUpdate = this.alfa.needsUpdate = true;
    if (!this.aktivnih) this.mreza.visible = false;
  }
}

/** Trdni drobci s težnostjo in vrtenjem. */
export class Drobci extends Zaloga {
  private rot: Float32Array; private mer: Float32Array; private lebdi: Float32Array;
  constructor(n: number, geo: BufferGeometry) {
    super(n, geo, snov('lesk')); this.rot = new Float32Array(n * 6); this.mer = new Float32Array(n * 3); this.lebdi = new Float32Array(n);
  }
  /** tez: pospešek navzdol (negativen dviga), upor posnema papir. */
  dodaj(px: number, py: number, pz: number, vx: number, vy: number, vz: number, traja: number, barva: number, sx: number, sy: number, sz: number, tez = 5, vrti = 12): void {
    const i = this.nov(px, py, pz, vx, vy, vz, traja, barva); this.mer.set([sx, sy, sz], i * 3); this.lebdi[i] = tez;
    for (let k = 0; k < 3; k++) { this.rot[i * 6 + k] = vrti ? nak(0, 6) : 0; this.rot[i * 6 + 3 + k] = nak(-vrti, vrti); }
  }
  posodobi(dt: number): void {
    if (!this.aktivnih) return;
    const { x, v, rot, mer } = this;
    for (let i = 0; i < this.n; i++) {
      if (this.zivi[i]! <= 0) continue;
      const j = i * 3, r = i * 6; let z = (this.zivi[i]! -= dt); if (z <= 0) { this.aktivnih--; z = 0; }
      const g = this.lebdi[i]!, u = Math.exp(-(g < 3 ? 2.2 : 0.3) * dt);
      v[j + 1]! -= g * dt; for (let k = 0; k < 3; k++) { v[j + k]! *= u; x[j + k]! += v[j + k]! * dt; rot[r + k]! += rot[r + 3 + k]! * dt; }
      const st = z / this.traja[i]!, s = Math.min(1, st * 5) * Math.min(1, (1 - st) * 14 + 0.2);
      this.mreza.setMatrixAt(i, _m.compose(_p.fromArray(x, j), _q.setFromEuler(_e.set(rot[r]!, rot[r + 1]!, rot[r + 2]!)), _s.set(mer[j]! * s, mer[j + 1]! * s, mer[j + 2]! * s)));
    }
    this.mreza.instanceMatrix.needsUpdate = true; if (!this.aktivnih) this.mreza.visible = false;
  }
}

let kov: BufferGeometry | undefined;
/** Kovanec Ø 32 mm, debel 5 mm, leži na y = 0. */
export function geoKovanca(): BufferGeometry {
  if (kov) return kov;
  const g = new Gradnik();
  g.dodaj(vrtenina([[0, 0], [0.015, 0], [0.016, 0.001], [0.016, 0.004], [0.015, 0.005], [0.0125, 0.005], [0.012, 0.0042], [0, 0.0042]], 18),
    { snov: 'lesk', barva: (x, y, z, _a, _b, _d, c) => { c.set(Math.hypot(x, z) < 0.0122 && y > 0.002 ? 0xf5b01e : KOVANEC); } });
  return (kov = g.geometrije().get('lesk')!);
}
function geoSrca(): BufferGeometry {
  const s = new Shape(); s.moveTo(0, -1); s.bezierCurveTo(-0.5, -0.55, -1.1, -0.1, -1, 0.4); s.bezierCurveTo(-0.9, 0.95, -0.25, 1, 0, 0.45); s.bezierCurveTo(0.25, 1, 0.9, 0.95, 1, 0.4); s.bezierCurveTo(1.1, -0.1, 0.5, -0.55, 0, -1);
  const e = new ExtrudeGeometry(s, { depth: 0.2, bevelThickness: 0.25, bevelSize: 0.2, bevelOffset: -0.2, bevelSegments: 2, curveSegments: 4 }); e.translate(0, 0, -0.1);
  const g = new Gradnik(); g.dodaj(gladko(e, 1.1), { barva: 0xffffff, snov: 'lesk' }); return g.geometrije().get('lesk')!;
}
const geoKosck = (): BufferGeometry => { const g = new Gradnik(); g.dodaj(skatla(1, 1, 1), { barva: 0xffffff, snov: 'lesk' }); return g.geometrije().get('lesk')!; };

export type VrstaDelcev = 'moka' | 'para' | 'iskre' | 'kovanci' | 'srcki' | 'konfeti' | 'drobtine';
const PISANE = [P.koralna, P.rumena, P.turkizna, P.roza, P.zelenaSvetla, 0x6aa7e0];

/** Skupni delci za ves prizor (en primerek v svetovnih koordinatah), največ 192 hkrati. */
export class Delci {
  readonly koren = new Group();
  private mehki = new Oblacki(90); private kovanci = new Drobci(24, geoKovanca()); private srcki = new Drobci(18, geoSrca()); private koscki = new Drobci(60, geoKosck());
  constructor() { this.koren.name = 'delci'; this.koren.add(this.mehki.mreza, this.kovanci.mreza, this.srcki.mreza, this.koscki.mreza); }
  sproziN(vrsta: VrstaDelcev, x: number, y: number, z: number, moc = 1): void {
    const st = (n: number): number => Math.max(1, Math.round(n * moc));
    const kot = (): number => nak(0, Math.PI * 2);
    switch (vrsta) {
      case 'moka': for (let i = st(12); i--;) { const k = kot(), h = nak(0.05, 0.3); this.mehki.dodaj(x + Math.cos(k) * 0.02, y, z + Math.sin(k) * 0.02, Math.cos(k) * h, nak(0.05, 0.28), Math.sin(k) * h, nak(0.5, 1.1), 0xfff8ea, 0.008, nak(0.03, 0.06), 0.6, 0.35); } break;
      case 'para': for (let i = st(7); i--;) this.mehki.dodaj(x + nak(-0.04, 0.04), y, z + nak(-0.04, 0.04), nak(-0.04, 0.04), nak(0.12, 0.3), nak(-0.04, 0.04), nak(1, 1.9), 0xffffff, 0.015, nak(0.05, 0.09), 0.42, -0.05); break;
      case 'iskre': for (let i = st(14); i--;) { const k = kot(), h = nak(0.15, 0.5); this.mehki.dodaj(x, y, z, Math.cos(k) * h, nak(0.1, 0.7), Math.sin(k) * h, nak(0.4, 0.8), i % 3 ? 0xffc21f : 0xfff3b0, nak(0.012, 0.022), 0.004, 2.2, 0.9); } break;
      case 'kovanci': for (let i = st(7); i--;) { const k = kot(), h = nak(0.05, 0.28); this.kovanci.dodaj(x, y, z, Math.cos(k) * h, nak(0.9, 1.6), Math.sin(k) * h, nak(0.6, 0.85), 0xffffff, 1, 1, 1, 5); } break;
      case 'srcki': for (let i = st(4); i--;) { const s = nak(0.011, 0.019); this.srcki.dodaj(x + nak(-0.09, 0.09), y + nak(-0.02, 0.05), z + nak(-0.03, 0.05), nak(-0.06, 0.06), nak(0.12, 0.25), 0, nak(1.1, 1.8), i % 2 ? P.koralna : 0xf0527a, s, s, s, -0.15, 0); } break;
      case 'konfeti': for (let i = st(22); i--;) { const k = kot(), h = nak(0.1, 0.8); this.koscki.dodaj(x, y, z, Math.cos(k) * h, nak(0.8, 1.9), Math.sin(k) * h, nak(1.3, 2.4), PISANE[i % 6]!, 0.014, 0.0015, 0.008, 1.5, 9); } break;
      case 'drobtine': for (let i = st(9); i--;) { const k = kot(), h = nak(0.05, 0.3), s = nak(0.003, 0.007); this.koscki.dodaj(x, y, z, Math.cos(k) * h, nak(0.2, 0.7), Math.sin(k) * h, nak(0.35, 0.6), i % 2 ? P.skorja : 0xf0c987, s, s, s, 6); } break;
    }
  }
  sprozi(vrsta: VrstaDelcev, na: { x: number; y: number; z: number }, moc = 1): void { this.sproziN(vrsta, na.x, na.y, na.z, moc); }
  posodobi(dt: number): void { this.mehki.posodobi(dt); this.kovanci.posodobi(dt); this.srcki.posodobi(dt); this.koscki.posodobi(dt); }
}

/** Curek pare nad napravo; viden le, ko deluje. */
export class Para {
  private o = new Oblacki(8); private cas = 0; readonly mreza = this.o.mreza;
  constructor(private x: number, private y: number, private z: number, private r: number) {}
  posodobi(dt: number, moc: number): void {
    if (moc > 0.05 && (this.cas -= dt) <= 0) {
      this.cas = 0.24; const f = Math.random() * 6.28, q = Math.random() * this.r;
      this.o.dodaj(this.x + Math.cos(f) * q, this.y, this.z + Math.sin(f) * q, nak(-0.02, 0.02), 0.13, nak(-0.02, 0.02), 1.5, 0xffffff, 0.016, 0.055, 0.42 * moc, -0.04);
    }
    this.o.posodobi(dt);
  }
}
