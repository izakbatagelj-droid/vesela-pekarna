import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as U from '../view/vmesnik';

const _d = new Vector3(), _c = new Vector3(), _r = new Vector3(), DOL = new Vector3(0, -1, 0), GOR = new Vector3(0, 1, 0), _q = new Quaternion();
/** Puščica s konico v izhodišču, ki kaže v -y; `rob` jo razširi za temno obrobo. */
function oblika(rob: number): BufferGeometry {
  const k = new ConeGeometry(0.046 + rob * 1.5, 0.058 + rob * 2.6, 28), s = new CylinderGeometry(0.0165 + rob, 0.0165 + rob, 0.06 + rob, 20); k.rotateX(Math.PI); k.translate(0, 0.029 + rob * 0.3, 0); s.translate(0, 0.084, 0);
  const g = mergeGeometries([k.toNonIndexed(), s.toNonIndexed()])!; k.dispose(); s.dispose(); return g;
}
/**
 * Puščica nad stvarjo za naslednji korak in kratek napis. Vidna je tudi skozi pohištvo.
 * Če je cilj zunaj pogleda ali daleč, pred igralcem lebdi druga puščica, ki kaže proti njemu.
 */
export class Puscica {
  readonly koren = new Group(); readonly plosca = new U.Plosca(0.34, 0.066, 1500, { polmer: 0.028, debelina: 0.006 });
  private nad = new Group(); private smer = new Group(); private besedilo = ''; private vidna = 0; private bila = new Vector3(); private zunaj = false; private lega = new Vector3(0, -9, 0);
  constructor() {
    const g = oblika(0), o = oblika(0.0045), m = (c: number): Material => new MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }), rumena = m(0xffc91f), temna = m(0x07383a);
    for (const x of [this.nad, this.smer]) { const a = new Mesh(o, temna), b = new Mesh(g, rumena); a.renderOrder = 20; b.renderOrder = 21; a.frustumCulled = b.frustumCulled = false; x.add(a, b); x.visible = false; this.koren.add(x); }
    this.plosca.koren.visible = false; this.koren.add(this.plosca.koren);
  }
  get prikazana(): boolean { return this.vidna > 0.5; } get zunajPogleda(): boolean { return this.zunaj; }
  skrij(): void { this.vidna = 0; this.nad.visible = this.smer.visible = this.plosca.koren.visible = false; }

  /** @param cilj točka v svetu ali null; `smerGlave` je smer pogleda */
  posodobi(dt: number, t: number, cilj: Vector3 | null, napis: string, glava: Vector3, smerGlave: Vector3): void {
    this.vidna = Math.max(0, Math.min(1, this.vidna + (cilj ? dt * 6 : -dt * 8))); if (!cilj) { if (!this.vidna) this.skrij(); return; }
    if (napis !== this.besedilo) { this.besedilo = napis; this.plosca.narisi((c, w, h) => U.risba.vrstica(c, napis, w / 2, h / 2, w - 30, { vel: 32, min: 17, poravnava: 'sredina' })); }
    // ob menjavi cilja puščica priteče do njega, da ji oko lahko sledi
    if (this.bila.distanceToSquared(cilj) > 9) this.bila.copy(cilj); else this.bila.lerp(cilj, 1 - Math.exp(-dt * 9));
    _d.copy(cilj).sub(glava); const r = _d.length(), kot = _d.angleTo(smerGlave), P = this.plosca.koren, u = this.vidna * (0.94 + 0.06 * Math.sin(t * 5)); this.zunaj = kot > (this.zunaj ? 0.55 : 0.68) || r > (this.zunaj ? 2.1 : 2.4);
    const m = Math.max(1, Math.min(2.6, r / 0.72)); this.nad.visible = true; this.nad.position.copy(this.bila); this.nad.position.y += 0.012 + (0.018 + 0.016 * Math.sin(t * 5)) * m; this.nad.scale.setScalar(u * m);
    P.visible = this.smer.visible = false;
    if (this.zunaj) {
      const s = Math.hypot(smerGlave.x, smerGlave.z) || 1, fx = smerGlave.x / s, fz = smerGlave.z / s; _c.set(glava.x + fx * 0.78, glava.y - 0.2, glava.z + fz * 0.78);
      if (this.lega.distanceToSquared(_c) > 1) this.lega.copy(_c); else this.lega.lerp(_c, 1 - Math.exp(-dt * 8)); this.smer.visible = P.visible = true;
      // cilj za hrbtom: pokaži na tisto stran, kjer je obrat krajši
      _r.set(-fz, 0, fx); const bok = _d.x * _r.x + _d.z * _r.z, spredaj = _d.x * fx + _d.z * fz; if (spredaj < 0.25 * r) _d.copy(_r).multiplyScalar(bok >= 0 ? 1 : -1); else _d.normalize(); _d.y = Math.max(-0.35, Math.min(0.35, _d.y)); _d.normalize();
      this.smer.position.copy(this.lega).addScaledVector(_d, 0.05 + 0.014 * Math.sin(t * 5)); this.smer.quaternion.slerp(_q.setFromUnitVectors(DOL, _d), 1 - Math.exp(-dt * 12)); this.smer.scale.setScalar(this.vidna * 1.05);
      P.position.copy(this.lega).addScaledVector(GOR, -0.085); P.scale.setScalar(this.vidna);
    } else { this.lega.y = -9; P.visible = true; P.position.copy(this.nad.position); P.position.y += 0.155 * m; _c.copy(glava).sub(P.position); P.position.addScaledVector(_c.normalize(), Math.min(0.2, r * 0.22)); P.scale.setScalar(this.vidna * m * 0.9); }
    const dx = glava.x - P.position.x, dz = glava.z - P.position.z; P.rotation.set(-Math.atan2(glava.y - P.position.y, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
  }
}
