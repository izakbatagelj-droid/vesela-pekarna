import { Group, Mesh, Quaternion, SphereGeometry, Vector3 } from 'three';
import { ROKI } from '../core/roke';
import type { Roka } from '../core/tipi';
import type { DelPoze, Poza } from '../skupaj/protokol';
import { Rokavica } from '../view/liki';
import { Sestava, snovLika } from '../view/liki/gradnja';
import { geometrijeLika } from '../view/liki/videz';

const _p = new Vector3(), _q = new Quaternion(), _s = new Vector3(), _y = new Vector3(0, 1, 0);
const _naprej = new Vector3();
const BARVA = 0x9470c6;

function nastavi(o: Group, del: DelPoze, k: number): void {
  o.position.lerp(_p.fromArray(del.p), k);
  o.quaternion.slerp(_q.fromArray(del.q).normalize(), k);
}

/** Dve združeni mreži za glavo in predpasnik ter običajni animirani rokavici. */
export class Soigralec {
  readonly koren = new Group();
  readonly glava = new Group();
  readonly roki: Record<Roka, Group> = { leva: new Group(), desna: new Group() };
  private trup = new Group();
  private rokavice = { leva: new Rokavica('leva', BARVA), desna: new Rokavica('desna', BARVA) };
  private poza: Poza | null = null;
  private prejeta = 0;
  private glavaModel: Mesh;
  private trupModel: Mesh;

  constructor() {
    const oblika = new SphereGeometry(1, 16, 10);
    const lik = geometrijeLika('vid');
    const glava = new Sestava()
      .vkljuci(lik.glava, [0, -lik.mere.glavaY, 0], [0, Math.PI, 0], 1.05)
      .vkljuci(lik.obraz, [0, -lik.mere.glavaY, 0], [0, Math.PI, 0], 1.05)
      .dodaj(oblika, { na: [0, 0.145, 0], merilo: [0.115, 0.026, 0.115], barva: 0xfff0d4 })
      .dodaj(oblika, { na: [0, 0.196, 0], merilo: [0.12, 0.066, 0.108], barva: 0xfff8e9 });
    const trup = new Sestava()
      .dodaj(oblika, { merilo: [0.235, 0.296, 0.12], barva: 0xf3cb8b })
      .dodaj(oblika, { na: [0, -0.035, -0.072], merilo: [0.177, 0.256, 0.068], barva: BARVA })
      .par(oblika, { na: [0.09, 0.149, -0.092], merilo: [0.028, 0.11, 0.024], barva: BARVA })
      .dodaj(oblika, { na: [0, -0.06, -0.132], merilo: [0.074, 0.052, 0.018], barva: 0xffd348 });
    oblika.dispose();
    this.glavaModel = new Mesh(glava.koncaj({ ao: false }), snovLika());
    this.trupModel = new Mesh(trup.koncaj({ ao: false }), snovLika());
    this.glava.add(this.glavaModel);
    this.trup.add(this.trupModel);
    for (const r of ROKI) this.roki[r].add(this.rokavice[r].koren);
    this.koren.add(this.glava, this.trup, this.roki.leva, this.roki.desna);
    this.koren.name = 'soigralec';
    this.koren.visible = false;
  }

  prejmi(p: Poza | null): void {
    this.poza = p;
    this.prejeta = performance.now();
    if (!p) this.koren.visible = false;
  }

  posodobi(dt: number): void {
    const p = this.poza;
    if (!p || performance.now() - this.prejeta > 1600) { this.koren.visible = false; return; }
    const k = !this.koren.visible || this.glava.position.distanceTo(_s.fromArray(p.glava.p)) > 1.25 ? 1 : 1 - Math.exp(-dt * 22);
    nastavi(this.glava, p.glava, k);
    _naprej.set(0, 0, -1).applyQuaternion(this.glava.quaternion);
    this.trup.position.copy(this.glava.position).addScaledVector(_y, -0.415);
    if (Math.hypot(_naprej.x, _naprej.z) > 0.23) this.trup.quaternion.slerp(_q.setFromAxisAngle(_y, Math.atan2(-_naprej.x, -_naprej.z)), k * 0.8);
    for (const r of ROKI) {
      const del = p[r], o = this.roki[r], rokavica = this.rokavice[r];
      if (del) {
        nastavi(o, del, o.visible ? k : 1);
        rokavica.prijem = Math.max(0, Math.min(1, del.stisk));
        rokavica.kazalec = Math.max(0, Math.min(1, del.kazalec));
        rokavica.posodobi(dt);
      }
      o.visible = !!del;
    }
    this.koren.visible = true;
  }

  dispose(): void {
    this.koren.removeFromParent();
    this.glavaModel.geometry.dispose();
    this.trupModel.geometry.dispose();
    for (const r of ROKI) this.rokavice[r].dispose();
  }
}
