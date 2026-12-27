import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Obmocje, PLAST_SKRITA, type Mirujoc } from '../src/vr/mirujoci';

const snov = new MeshBasicMaterial(), skatla = new BoxGeometry(0.1, 0.1, 0.1);
function predmet(stars: Group, x: number): Mirujoc & { model: Mesh } { const koren = new Group(), model = new Mesh(skatla, snov); koren.position.x = x; koren.add(model); stars.add(koren); return { koren, model, zlit: null }; }
const zlita = (s: Group): Mesh => s.children.find((c) => c.name === 'mirujoci') as Mesh;

describe('združen izris mirujočih predmetov', () => {
  it('združi lege, skrije izvirnike in obseže vse kose', () => {
    const s = new Group(), a = predmet(s, -1), b = predmet(s, 2), o = new Obmocje(s); o.zlij([a, b]); const m = zlita(s), n = skatla.getAttribute('position').count, p = m.geometry.getAttribute('position');
    expect(m.geometry.drawRange.count).toBe(skatla.index!.count * 2); expect(p.getX(n) - p.getX(0)).toBeCloseTo(3); expect(a.model.layers.isEnabled(PLAST_SKRITA)).toBe(true); expect(a.model.layers.isEnabled(0)).toBe(false);
    for (let i = 0; i < n * 2; i++) expect(m.geometry.boundingSphere!.containsPoint(new Vector3().fromBufferAttribute(p, i)) || m.geometry.boundingSphere!.distanceToPoint(new Vector3().fromBufferAttribute(p, i)) < 1e-5).toBe(true);
  });
  it('izločen predmet je takoj spet samostojen in v združeni mreži nima trikotnikov', () => {
    const s = new Group(), a = predmet(s, 0), b = predmet(s, 1), o = new Obmocje(s); o.zlij([a, b]); o.izloci(a); const ix = zlita(s).geometry.index!.array, n = skatla.index!.count;
    expect([...ix.slice(0, n)].every((x) => x === 0)).toBe(true); expect([...ix.slice(n, 2 * n)].some((x) => x > 0)).toBe(true); expect(a.model.layers.isEnabled(0)).toBe(true); expect(a.zlit).toBeNull();
    o.izloci(b); expect(zlita(s).visible).toBe(false);
  });
  it('ponovno združevanje z več predmeti poveča vmesnike, z manj jih ohrani', () => {
    const s = new Group(), v = Array.from({ length: 6 }, (_, i) => predmet(s, i)), o = new Obmocje(s); o.zlij(v.slice(0, 2)); const g = zlita(s).geometry; o.zlij(v); expect(zlita(s).geometry).not.toBe(g); const h = zlita(s).geometry; o.zlij(v.slice(0, 3)); expect(zlita(s).geometry).toBe(h); expect(h.drawRange.count).toBe(skatla.index!.count * 3); expect(s.children.filter((c) => c.name === 'mirujoci')).toHaveLength(1);
  });
});
