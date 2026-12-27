import { Vector3, type InstancedMesh, type Mesh, type Object3D } from 'three';
import { SOBA } from '../data/postavitev';

/** Velikost celice v metrih in višinski pas, v katerem igralec kaj odlaga. */
const C = 0.02, OD = 0.3, DO = 1.3, W = Math.ceil((SOBA.x1 - SOBA.x0) / C), D = Math.ceil((SOBA.z1 - SOBA.z0) / C);
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3();

/**
 * Višinski zemljevid pekarne iz dejanske geometrije: v vsaki celici najvišja točka pod višino oči. Kjer so celice pod predmetom
 * enako visoke, je ravna in prazna površina: pult, mizica, okenska polica, klop. Naprave in posode same izpadejo.
 */
export class Povrsine {
  private h = new Float32Array(W * D);
  /** Trajanje zadnje gradnje v ms. */ ms = 0;

  zgradi(koreni: readonly Object3D[], izpusti: (o: Object3D) => boolean): void {
    const t0 = performance.now(); this.h.fill(-1);
    const pojdi = (o: Object3D): void => { if ((!o.visible && !o.userData['izrezano']) || izpusti(o)) return; const m = o as Mesh; if (m.isMesh && !(m as unknown as InstancedMesh).isInstancedMesh && m.geometry.index && m.layers.isEnabled(0)) this.mreza(m); for (const c of o.children) pojdi(c); };
    for (const k of koreni) { k.updateWorldMatrix(true, true); for (const c of k.children) pojdi(c); } this.ms = performance.now() - t0;
  }
  private mreza(m: Mesh): void {
    const p = m.geometry.getAttribute('position'), ix = m.geometry.index!, M = m.matrixWorld, n = p.count, V = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { _a.fromBufferAttribute(p, i).applyMatrix4(M); V[i * 3] = (_a.x - SOBA.x0) / C; V[i * 3 + 1] = _a.y; V[i * 3 + 2] = (_a.z - SOBA.z0) / C; }
    for (let i = 0; i < ix.count; i += 3) this.trikotnik(V, ix.getX(i) * 3, ix.getX(i + 1) * 3, ix.getX(i + 2) * 3);
  }
  private trikotnik(V: Float32Array, i: number, j: number, k: number): void {
    _a.fromArray(V, i); _b.fromArray(V, j); _c.fromArray(V, k); const y0 = Math.min(_a.y, _b.y, _c.y), y1 = Math.max(_a.y, _b.y, _c.y); if (y0 > DO || y1 < OD) return;
    const x0 = Math.max(0, Math.floor(Math.min(_a.x, _b.x, _c.x))), x1 = Math.min(W - 1, Math.floor(Math.max(_a.x, _b.x, _c.x))), z0 = Math.max(0, Math.floor(Math.min(_a.z, _b.z, _c.z))), z1 = Math.min(D - 1, Math.floor(Math.max(_a.z, _b.z, _c.z))); if (x1 < x0 || z1 < z0) return;
    const d = (_b.z - _c.z) * (_a.x - _c.x) + (_c.x - _b.x) * (_a.z - _c.z), pokoncen = Math.abs(d) < 0.02 || (x1 - x0 < 1 && z1 - z0 < 1);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      let y: number;
      if (pokoncen) y = Math.min(y1, DO); // navpična ali drobna ploskev je ovira do svojega vrha
      else { const px = x + 0.5, pz = z + 0.5, u = ((_b.z - _c.z) * (px - _c.x) + (_c.x - _b.x) * (pz - _c.z)) / d, v = ((_c.z - _a.z) * (px - _c.x) + (_a.x - _c.x) * (pz - _c.z)) / d; if (u < -0.001 || v < -0.001 || u + v > 1.001) continue; y = u * _a.y + v * _b.y + (1 - u - v) * _c.y; }
      const q = z * W + x; if (y <= DO + 1e-3 && y > this.h[q]!) this.h[q] = y;
    }
  }
  /** Višina ravne površine pod krogom s polmerom r ali −1. */
  visina(x: number, z: number, r: number): number {
    const cx = (x - SOBA.x0) / C, cz = (z - SOBA.z0) / C, R = r / C; let n = 0, naj = -1, min = 9;
    for (let j = Math.floor(cz - R); j <= cz + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++) {
      if (Math.hypot(i + 0.5 - cx, j + 0.5 - cz) > R) continue; if (i < 0 || j < 0 || i >= W || j >= D) return -1; const y = this.h[j * W + i]!; if (y < OD) return -1; if (y > naj) naj = y; if (y < min) min = y; if (naj - min > 0.006) return -1; n++;
    }
    return n ? naj : -1;
  }
  /** Najbližje prosto mesto za krog r ob (x, z), do 9 cm stran in največ `pod` pod predmetom. Druge odložene stvari preverja `zasedeno`. */
  najdi(x: number, y: number, z: number, r: number, zasedeno: (x: number, z: number, y: number) => boolean, ven: Vector3): boolean {
    for (const d of [0, 0.03, 0.06, 0.09]) for (let k = 0; k < (d ? 8 : 1); k++) {
      const a = (k / 8) * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = this.visina(px, pz, r); if (h < 0 || y < h - 0.09 || y > h + 0.3 || zasedeno(px, pz, h)) continue;
      ven.set(px, h, pz); return true;
    }
    return false;
  }
}
