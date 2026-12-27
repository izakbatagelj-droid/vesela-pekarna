import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Sphere, type Material, type Object3D } from 'three';

/** Plast, ki je kamera ne izrisuje: združeni modeli ostanejo v prizoru za obrobo in prijem. */
export const PLAST_SKRITA = 31;
/** Po toliko sekundah brez sprememb območje združimo. */
const MIROVANJE = 0.4;
/** Veliki kosi (okrašena torta) ostanejo samostojni: združevanje bi stalo več, kot prihrani. */
const NAJVEC_OGLISC = 6000;

/** Kar mora vedeti združevanje o predmetu. */
export interface Mirujoc { koren: Object3D; model: Object3D; zlit: Obmocje | null }
interface Kos { kdo: Mirujoc; od: number; n: number }
interface Skupina { mreza: Mesh; ogl: number; ind: number; kosi: Kos[] }
interface Vnos { kdo: Mirujoc; m: Mesh; M: Matrix4 }

const _k = new Sphere();
const sestave = new WeakMap<BufferGeometry, string>();
function sestava(g: BufferGeometry): string { let s = sestave.get(g); if (s === undefined) { s = Object.entries(g.attributes).map(([a, b]) => `${a}${b.itemSize}${b.normalized ? 'n' : ''}${b.array.BYTES_PER_ELEMENT}`).sort().join(); sestave.set(g, s); } return s; }

/** Mirujoči predmeti ene postaje, izrisani kot ena mreža na material. */
export class Obmocje {
  /** Koliko predmetov miruje tu v tej sličici in koliko jih še ni združenih. */
  stevilo = 0; cakajo = 0; odlog = MIROVANJE;
  private skupine = new Map<string, Skupina>();
  constructor(readonly stars: Object3D) {}

  sprememba(): void { this.odlog = MIROVANJE; }

  /** Takoj izloči en predmet: njegovi trikotniki se sesedejo v točko, preostanek ostane združen. */
  izloci(p: Mirujoc): void {
    if (p.zlit !== this) return; p.zlit = null; pokazi(p.model, 0); this.sprememba();
    for (const s of this.skupine.values()) for (let i = s.kosi.length - 1; i >= 0; i--) {
      const k = s.kosi[i]!; if (k.kdo !== p) continue; const ix = s.mreza.geometry.index!;
      (ix.array as Uint16Array).fill(0, k.od, k.od + k.n); ix.addUpdateRange(k.od, k.n); ix.needsUpdate = true; s.kosi.splice(i, 1); if (!s.kosi.length) s.mreza.visible = false;
    }
  }

  zlij(vsi: Mirujoc[]): void {
    const po = new Map<string, Vnos[]>();
    for (const p of vsi) { p.zlit = this; p.model.traverse((o) => {
      const m = o as Mesh; if (!m.isMesh || m.geometry.getAttribute('position').count > NAJVEC_OGLISC || !m.geometry.index || m.geometry.morphAttributes.position) return;
      let vidna = true; const M = new Matrix4(); for (let x: Object3D | null = m; x && x !== this.stars; x = x.parent) { x.updateMatrix(); M.premultiply(x.matrix); vidna &&= x.visible; }
      if (!vidna) return;
      const k = `${(m.material as Material).uuid}|${m.renderOrder}|${m.castShadow}|${m.receiveShadow}|${sestava(m.geometry)}`;
      const l = po.get(k); if (l) l.push({ kdo: p, m, M }); else po.set(k, [{ kdo: p, m, M }]); m.layers.set(PLAST_SKRITA);
    }); }
    for (const [k, s] of this.skupine) if (!po.has(k)) { s.mreza.visible = false; s.kosi.length = 0; }
    for (const [k, l] of po) this.napolni(k, l);
  }

  private napolni(k: string, l: Vnos[]): void {
    let ogl = 0, ind = 0; for (const v of l) { ogl += v.m.geometry.getAttribute('position').count; ind += v.m.geometry.index!.count; }
    let s = this.skupine.get(k); const vzor = l[0]!.m;
    if (!s || s.ogl < ogl || s.ind < ind) {
      const g = new BufferGeometry(), O = Math.ceil(ogl * 1.3), I = Math.ceil(ind * 1.3);
      for (const [a, b] of Object.entries(vzor.geometry.attributes)) g.setAttribute(a, new BufferAttribute(new (b.array.constructor as Float32ArrayConstructor)(O * b.itemSize), b.itemSize, b.normalized));
      g.setIndex(new BufferAttribute(O > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = new Sphere();
      if (s) { s.mreza.geometry.dispose(); s.mreza.geometry = g; s.ogl = O; s.ind = I; }
      else { const m = new Mesh(g, vzor.material); m.name = 'mirujoci'; m.renderOrder = vzor.renderOrder; m.castShadow = vzor.castShadow; m.receiveShadow = vzor.receiveShadow; m.matrixAutoUpdate = false; this.stars.add(m); s = { mreza: m, ogl: O, ind: I, kosi: [] }; this.skupine.set(k, s); }
    }
    const g = s.mreza.geometry, IX = g.index!.array as Uint16Array, kr = g.boundingSphere!.makeEmpty(); s.kosi.length = 0; s.mreza.visible = true; let o = 0, q = 0;
    for (const { kdo, m, M } of l) {
      const z = m.geometry, n = z.getAttribute('position').count, e = M.elements;
      for (const a of Object.keys(z.attributes)) {
        const iz = z.getAttribute(a) as BufferAttribute, v = iz.array as Float32Array, w = (g.getAttribute(a) as BufferAttribute).array as Float32Array;
        if (a === 'position') for (let i = 0, j = o * 3; i < n * 3; i += 3, j += 3) { const x = v[i]!, y = v[i + 1]!, c = v[i + 2]!; w[j] = e[0]! * x + e[4]! * y + e[8]! * c + e[12]!; w[j + 1] = e[1]! * x + e[5]! * y + e[9]! * c + e[13]!; w[j + 2] = e[2]! * x + e[6]! * y + e[10]! * c + e[14]!; }
        else if (a === 'normal') { const f = 1 / (Math.hypot(e[0]!, e[1]!, e[2]!) || 1); for (let i = 0, j = o * 3; i < n * 3; i += 3, j += 3) { const x = v[i]! * f, y = v[i + 1]! * f, c = v[i + 2]! * f; w[j] = e[0]! * x + e[4]! * y + e[8]! * c; w[j + 1] = e[1]! * x + e[5]! * y + e[9]! * c; w[j + 2] = e[2]! * x + e[6]! * y + e[10]! * c; } }
        else w.set(v, o * iz.itemSize);
      }
      const ix = z.index!.array, c = ix.length; for (let i = 0; i < c; i++) IX[q + i] = ix[i]! + o;
      s.kosi.push({ kdo, od: q, n: c }); if (!z.boundingSphere) z.computeBoundingSphere(); kr.union(_k.copy(z.boundingSphere!).applyMatrix4(M)); o += n; q += c;
    }
    for (const a of Object.values(g.attributes) as BufferAttribute[]) { a.clearUpdateRanges(); a.addUpdateRange(0, o * a.itemSize); a.needsUpdate = true; }
    g.index!.clearUpdateRanges(); g.index!.addUpdateRange(0, q); g.index!.needsUpdate = true; g.setDrawRange(0, q);
  }

  dispose(): void { for (const s of this.skupine.values()) { s.mreza.geometry.dispose(); s.mreza.removeFromParent(); } this.skupine.clear(); }
}
function pokazi(o: Object3D, plast: number): void { o.traverse((x) => { if ((x as Mesh).isMesh) x.layers.set(plast); }); }
