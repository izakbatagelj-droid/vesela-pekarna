import { Group, Vector3 } from 'three';
import { OKVIRJI, type T3 } from '../data/postavitev';

export type ImePostaje = keyof typeof OKVIRJI;

/** Okvirji postaj na skupni višini pulta: s premikom `pulti` se hkrati dvignejo modeli, tarče in prijemna mesta. */
export class Okvirji {
  readonly pulti = new Group();
  private o = new Map<ImePostaje, Group>();
  constructor() {
    this.pulti.name = 'pulti';
    for (const [k, v] of Object.entries(OKVIRJI)) {
      const g = new Group(); g.name = `postaja:${k}`; g.position.set(v.x, 0, v.z); g.rotation.y = v.yaw; this.pulti.add(g); this.o.set(k as ImePostaje, g);
    }
  }
  visina(h: number): void { this.pulti.position.y = h; this.o.get('prag')!.position.y = 0.92 - h; /* zunaj ni pulta */ this.pulti.updateMatrixWorld(true); }
  na(p: ImePostaje): Group { return this.o.get(p)!; }
  svet(p: ImePostaje, na: T3, ven = new Vector3()): Vector3 { return ven.set(na[0], na[1], na[2]).applyMatrix4(this.na(p).matrixWorld); }
}
