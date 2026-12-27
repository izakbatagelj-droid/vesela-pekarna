import { Group, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import type { World } from '@iwsdk/core';
import { CILJI } from '../data/postavitev';
import { snovDodatna } from '../view/kit/snovi';
import type { Vnos } from './vnos';
import { HITROST, stopi, type Krog } from './hoja';

const PIK = 27, _m = new Matrix4();
/** Premikanje: prosta hoja z levo palico (privzeto) ali teleport na označena mesta; obrat po korakih. Glave nikoli ne obrača ali ziba. */
export class Teleport {
  readonly koren = new Group();
  private lok: InstancedMesh; private meri = false; private cilj = -1; private nevtralna = true;
  private p = new Vector3(); private v = new Vector3(); private glava = new Vector3();
  /** Trenutno mesto igralca (indeks v CILJI). */
  mesto = 0;
  /** Talni krog, ki ga utripajoče pokaže namig (-1: nobeden). */
  namig = -1;
  /** Mesta brez kupljene naprave niso cilj. */
  odprto: (i: number) => boolean = () => true;
  readonly cilji = CILJI;
  /** Začetna hitrost loka v m/s: z enim skokom doseže vsak cilj v pekarni. */
  readonly hitrost = 7.7;
  /** Prosta hoja namesto teleporta; takrat krogov na tleh ni. */
  hoja = true;
  /** Gibljive ovire: gostje in robot. */
  ovire: () => readonly Krog[] = () => [];
  private hx = 0; private hz = 0; private smerH = new Vector3(); private glavaH = new Vector3();
  obTeleportu?: (i: number) => void; /** Igralec je prišel k drugi postaji peš. */ obPrihodu?: (i: number) => void; obObratu?: (smer: -1 | 1) => void;

  constructor(private world: World, private vnos: Vnos, private talni: Group[]) {
    this.lok = new InstancedMesh(new SphereGeometry(0.018, 8, 6), snovDodatna('lok', () => new MeshBasicMaterial({ color: 0x4fd0b8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })), PIK);
    this.lok.frustumCulled = false; this.lok.visible = false; this.lok.renderOrder = 7; this.koren.add(this.lok);
  }
  /** Postavi igralca tako, da je njegova glava nad ciljem in gleda proti postaji. */
  postavi(i: number): void {
    const c = CILJI[i]!, o = this.world.player, h = o.head; this.mesto = i;
    const naprej = this.v.set(0, 0, -1).applyQuaternion(h.quaternion); const yaw = Math.abs(naprej.x) + Math.abs(naprej.z) > 0.2 ? Math.atan2(-naprej.x, -naprej.z) : 0;
    this.postaviNa(c.x, c.z, c.yaw - yaw);
  }
  postaviNa(x: number, z: number, yaw: number): void {
    const o = this.world.player; o.rotation.set(0, yaw, 0); this.glava.set(o.head.position.x, 0, o.head.position.z).applyQuaternion(o.quaternion); o.position.set(x - this.glava.x, 0, z - this.glava.z); o.updateMatrixWorld(true);
  }
  obrni(smer: -1 | 1): void {
    const o = this.world.player; this.glava.copy(o.head.position); this.glava.y = 0; const prej = this.v.copy(this.glava).applyQuaternion(o.quaternion).clone(); o.rotation.y -= (smer * Math.PI) / 6;
    this.glava.applyQuaternion(o.quaternion); o.position.x += prej.x - this.glava.x; o.position.z += prej.z - this.glava.z; o.updateMatrixWorld(true); this.obObratu?.(smer);
  }

  /** Hoja v smeri pogleda; hitrost sledi nagibu palice in se ne zatika. */
  private hodi(dovoljeno: boolean, dt: number): void {
    const L = this.vnos.leva, o = this.world.player, n = L.veljavna && dovoljeno ? Math.hypot(L.palicaX, L.palicaY) : 0, k = 1 - Math.exp(-dt * 14); let vx = 0, vz = 0;
    if (n > 0.18) {
      const v = (HITROST * Math.min(1, (n - 0.18) / 0.72)) / n; this.smerH.set(0, 0, -1).transformDirection(o.head.matrixWorld); if (Math.hypot(this.smerH.x, this.smerH.z) < 0.15) this.smerH.set(0, -this.smerH.y, 0).transformDirection(o.head.matrixWorld);
      const s = Math.hypot(this.smerH.x, this.smerH.z) || 1, fx = this.smerH.x / s, fz = this.smerH.z / s; vx = (-L.palicaY * fx - L.palicaX * fz) * v; vz = (-L.palicaY * fz + L.palicaX * fx) * v;
    }
    this.hx += (vx - this.hx) * k; this.hz += (vz - this.hz) * k; if (!n && Math.hypot(this.hx, this.hz) < 0.03) { this.hx = this.hz = 0; return; }
    if (!dovoljeno) { this.hx = this.hz = 0; return; }
    o.head.getWorldPosition(this.glavaH); const [x, z] = stopi(this.glavaH.x, this.glavaH.z, this.hx * dt, this.hz * dt, this.ovire()); o.position.x += x - this.glavaH.x; o.position.z += z - this.glavaH.z; o.updateMatrixWorld(true);
    let naj = Math.hypot(CILJI[this.mesto]!.x - x, CILJI[this.mesto]!.z - z) - 0.12, m = this.mesto; for (let i = 0; i < CILJI.length; i++) if (this.odprto(i)) { const d = Math.hypot(CILJI[i]!.x - x, CILJI[i]!.z - z); if (d < naj) { naj = d; m = i; } }
    if (m !== this.mesto) { this.mesto = m; this.obPrihodu?.(m); }
  }

  posodobi(dovoljenTeleport: boolean, dovoljenObrat: boolean, t = 0, dt = 0): void {
    if (this.hoja) {
      for (const o of this.talni) o.visible = false; if (this.meri) this.koncaj(); this.namig = -1; this.hodi(dovoljenTeleport, Math.min(dt, 0.1)); const x = this.vnos.desna.palicaX;
      if (Math.abs(x) < 0.35) this.nevtralna = true; else if (Math.abs(x) > 0.7 && this.nevtralna && dovoljenObrat) { this.nevtralna = false; this.obrni(x > 0 ? 1 : -1); } return;
    }
    for (let i = 0; i < this.talni.length; i++) this.talni[i]!.visible = this.odprto(i); if (this.namig === this.mesto) this.konecNamiga();
    if (this.namig >= 0 && !this.meri) { const o = this.talni[this.namig]!; (o.userData.osvetli as (b: boolean) => void)(true); o.scale.setScalar(1.2 + Math.sin(t * 5) * 0.12); }
    const L = this.vnos.leva, D = this.vnos.desna;
    if (Math.abs(D.palicaX) < 0.35) this.nevtralna = true; else if (Math.abs(D.palicaX) > 0.7 && this.nevtralna && dovoljenObrat) { this.nevtralna = false; this.obrni(D.palicaX > 0 ? 1 : -1); }
    const naprej = L.veljavna && dovoljenTeleport && L.palicaY < -0.55 && Math.abs(L.palicaX) < 0.85;
    if (naprej) { this.meri = true; this.narisi(); return; }
    if (this.meri && (!L.veljavna || !dovoljenTeleport)) this.koncaj();
    else if (this.meri && Math.hypot(L.palicaX, L.palicaY) < 0.35) { const c = this.cilj; this.koncaj(); if (c >= 0) { this.postavi(c); this.obTeleportu?.(c); } } else if (this.meri) this.narisi();
  }
  private konecNamiga(): void { const o = this.talni[this.namig]; this.namig = -1; if (o) (o.userData.osvetli as (b: boolean) => void)(false); }
  private koncaj(): void { this.meri = false; this.lok.visible = false; this.cilj = -1; for (const t of this.talni) (t.userData.osvetli as ((b: boolean) => void) | undefined)?.(false); }
  get merim(): boolean { return this.meri; }
  get izbran(): number { return this.cilj; }
  private narisi(): void {
    const r = this.vnos.leva; this.p.copy(r.zarekP); this.v.copy(r.zarekS).multiplyScalar(this.hitrost); this.lok.visible = true; let n = 0, xz: [number, number] | null = null;
    for (let i = 0; i < 80; i++) { this.p.addScaledVector(this.v, 0.02); this.v.y -= 9.8 * 0.02; if (i % 3 === 0 && n < PIK) { const s = 1 - n * 0.013; _m.makeScale(s, s, s).setPosition(this.p); this.lok.setMatrixAt(n++, _m); } if (this.p.y <= 0.02) { xz = [this.p.x, this.p.z]; break; } }
    this.lok.count = n; this.lok.instanceMatrix.needsUpdate = true; this.cilj = -1;
    if (xz) { let naj = 0.85; CILJI.forEach((c, i) => { if (!this.odprto(i)) return; const d = Math.hypot(c.x - xz![0], c.z - xz![1]); if (d < naj) { naj = d; this.cilj = i; } }); }
    this.talni.forEach((t, i) => (t.userData.osvetli as ((b: boolean) => void) | undefined)?.(i === this.cilj));
    (this.lok.material as MeshBasicMaterial).color.set(this.cilj >= 0 ? 0x4fd0b8 : 0xe9a08c);
  }
}
