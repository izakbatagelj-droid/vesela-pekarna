import { Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3, type Object3D } from 'three';
import { znaneSestavine } from '../core/dobava';
import type { Igra } from '../core/igra';
import { vZalogi } from '../data/dobava';
import type { SestavinaId } from '../core/tipi';
import { sestavinaVRoki } from '../view/hrana';
import { platno, snovDodatna, vTeksturo } from '../view/kit/snovi';
import type { Vir } from './prizor';

const _p = new Vector3(), _k = new Vector3(), _m = new Matrix4(), _q = new Quaternion(), _s = new Vector3(), Y = new Vector3(0, 1, 0);
/** Pod to mejo posoda opozori, da se prazni. */
export const MALO = 3;
const znak = (prazno: boolean): MeshBasicMaterial => snovDodatna(`zaloga-${prazno}`, () => {
  const [c, g] = platno(128, 128); g.fillStyle = '#fff6e2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = prazno ? '#d8452f' : '#f5b51e'; g.beginPath(); g.arc(64, 64, 53, 0, 7); g.fill();
  g.strokeStyle = g.fillStyle = prazno ? '#fff' : '#5a3410'; g.lineWidth = 13; g.lineCap = 'round';
  if (prazno) { g.beginPath(); g.moveTo(43, 43); g.lineTo(85, 85); g.moveTo(85, 43); g.lineTo(43, 85); g.stroke(); } else { g.beginPath(); g.moveTo(64, 34); g.lineTo(64, 70); g.stroke(); g.beginPath(); g.arc(64, 92, 8.5, 0, 7); g.fill(); }
  return new MeshBasicMaterial({ map: vTeksturo(c), alphaTest: 0.5, toneMapped: false });
}) as MeshBasicMaterial;

/** Znački nad posodami (prazna, skoraj prazna) in zavoji, ki med odpakiranjem poletijo na svoje mesto. */
export class PrikazZaloge {
  readonly koren = new Group(); private znacke: [InstancedMesh, InstancedMesh]; private leti: { o: Object3D; od: Vector3; do: Vector3; t: number; ob: () => void }[] = []; private cez = 0; private znane = new Set<SestavinaId>(); private receptov = -1;
  constructor() {
    this.koren.name = 'zaloga'; const geo = new PlaneGeometry(0.052, 0.052); this.znacke = [new InstancedMesh(geo, znak(true), 32), new InstancedMesh(geo, znak(false), 32)];
    for (const z of this.znacke) { z.frustumCulled = false; z.count = 0; z.visible = false; this.koren.add(z); }
  }
  poleti(s: SestavinaId, od: Vector3, kam: Vector3, ob: () => void): void { const o = sestavinaVRoki(s); o.position.copy(od); o.scale.setScalar(1.25); this.koren.add(o); this.leti.push({ o, od: od.clone(), do: kam.clone(), t: 0, ob }); }
  posodobi(g: Igra, viri: readonly Vir[][], glava: Vector3, dt: number): void {
    for (let i = this.leti.length - 1; i >= 0; i--) { const x = this.leti[i]!; x.t += dt / 0.65; const t = Math.min(1, x.t); x.o.position.lerpVectors(x.od, x.do, t * t * (3 - 2 * t)); x.o.position.y += Math.sin(t * Math.PI) * 0.35; x.o.rotation.y = t * 5; if (x.t >= 1) { x.o.removeFromParent(); this.leti.splice(i, 1); x.ob(); } }
    this.cez -= dt; if (this.cez > 0) return; this.cez = 0.12; const n = [0, 0];
    // samo sestavine že odklenjenih receptov: drugih še ni treba naročiti
    if (g.omejeno) { const p = g.odklenjeni(); if (p.length !== this.receptov) { this.receptov = p.length; this.znane = new Set(znaneSestavine(p)); } }
    if (g.omejeno) for (const v of viri) for (const x of v) {
      if (x.vrsta !== 'sestavina' || !this.znane.has(vZalogi(x.id as SestavinaId))) continue; const z = g.zalogaSestavine(x.id as SestavinaId); if (z > MALO) continue; const j = z <= 0 ? 0 : 1; if (n[j]! >= 32) continue;
      x.koren.getWorldPosition(_p); _p.y += 0.135; _k.copy(glava).sub(_p); _q.setFromAxisAngle(Y, Math.atan2(_k.x, _k.z)); this.znacke[j]!.setMatrixAt(n[j]!++, _m.compose(_p, _q, _s.setScalar(j ? 0.85 : 1)));
    }
    this.znacke.forEach((m, i) => { m.count = n[i]!; m.visible = n[i]! > 0; m.instanceMatrix.needsUpdate = true; });
  }
}
