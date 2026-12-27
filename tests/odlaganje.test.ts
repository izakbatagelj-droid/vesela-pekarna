import { BoxGeometry, Group, Mesh, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { beriProsto, jeProsto, NAJVEC_PROSTIH, zapisiProsto } from '../src/core/prosto';
import { Igra } from '../src/core/igra';
import { IZDELEK_IDS } from '../src/data/izdelki';
import { IMENA_SESTAVIN } from '../src/core/igra';
import { ORODJA } from '../src/data/postavitev';
import { IMAJO_PRIJEM, legaVRoki, mejeModela, prijemZa } from '../src/vr/prijemi';
import { Povrsine } from '../src/vr/povrsine';
import type { Predmet } from '../src/core/stanje';
import { cakaj, mora, nova, pripravi } from './pomoc';

const M = zapisiProsto({ pult: true, x: 1.234, y: 0, z: 1.9, yaw: 0.5 });
describe('odlaganje kamor koli', () => {
  it('zapis mesta je povraten, neveljavna mesta zavrne', () => {
    expect(M).toBe('prosto:p/1234,0,1900,29'); expect(beriProsto(M)).toMatchObject({ pult: true, x: 1.234, z: 1.9 }); expect(jeProsto('deska.0')).toBe(false);
    for (const m of ['prosto:p/9999,0,0,0', 'prosto:x/1,1,1,1', 'prosto:p/1,1', 'prosto:s/NaN,0,0,0']) expect(beriProsto(m)).toBeNull();
  });
  it('skodelico, sestavino in orodje odloži, spet vzame in shrani', () => {
    const g = nova({ nacin: 'brezCasa' }); mora(g.vzemiPosodo('desna', 'salcka')); const c = g.vRoki('desna')!.id; mora(g.poloti('desna', M)); expect(g.predmet(c)!.mesto).toBe(M); cakaj(g, 5); expect(g.predmet(c)!.mesto).toBe(M);
    mora(g.vzemiSestavino('leva', 'jajce')); expect(g.poloti('leva', M).ok).toBe(false); mora(g.poloti('leva', 'prosto:s/3300,750,-1800,0')); const j = g.na('prosto:s/3300,750,-1800,0')!.id;
    const n = g.tek!.predmeti.find((p) => p.ref === 'noz')!, dom = n.varno; mora(g.vzemi('desna', n.id)); mora(g.poloti('desna', 'prosto:p/0,0,1900,0')); expect(n.varno).toBe(dom); mora(g.vzemi('desna', n.id)); mora(g.spusti('desna')); cakaj(g, 3); expect(n.mesto).toBe(dom);
    const h = new Igra(); h.uvozi(JSON.parse(JSON.stringify(g.izvozi()))); expect(h.predmet(c)!.mesto).toBe(M); mora(h.vzemi('leva', j)); mora(h.dodajVSkledo('leva')); expect(h.skleda.vsebina).toEqual(['jajce']);
  });
  it('odložen izdelek še vedno velja: z mize gre na pladenj', () => { const g = nova({ nacin: 'brezCasa' }), [p] = pripravi(g, 'zemlja'); mora(g.vzemi('desna', p!.id)); mora(g.poloti('desna', M)); expect(g.delaj(p!.id, 'gneti').ok).toBe(false); mora(g.vzemi('desna', p!.id)); mora(g.poloti('desna', 'prodaja.0')); });
  it('število odloženih stvari je omejeno', () => { const g = nova({ nacin: 'prosto' }); for (let i = 0; i < NAJVEC_PROSTIH; i++) { mora(g.vzemiSestavino('desna', 'sol')); mora(g.poloti('desna', `prosto:p/${i * 60 - 2000},0,1900,0`)); } mora(g.vzemiSestavino('desna', 'sol')); expect(g.poloti('desna', 'prosto:p/0,0,1800,0').ok).toBe(false); });
  it('ravnino najde na pultu, ovire in rob pa izpusti', () => {
    const koren = new Group(), k = new Group(); koren.add(k); const daj = (w: number, h: number, d: number, x: number, y: number, z: number): void => { const m = new Mesh(new BoxGeometry(w, h, d)); m.position.set(x, y, z); k.add(m); }; daj(2, 0.04, 0.6, 0, 0.9, 1); daj(0.3, 0.3, 0.3, 0.4, 1.07, 1);
    const p = new Povrsine(); p.zgradi([koren], () => false); const v = new Vector3(), prosto = (): boolean => false;
    expect(p.visina(-0.5, 1, 0.05)).toBeCloseTo(0.92); expect(p.visina(0.4, 1, 0.05)).not.toBeCloseTo(0.92); expect(p.visina(0.24, 1, 0.05)).toBe(-1); expect(p.visina(-1, 1, 0.05)).toBe(-1); expect(p.visina(3, 0, 0.05)).toBe(-1);
    expect(p.najdi(-0.5, 1, 1, 0.05, prosto, v)).toBe(true); expect(p.najdi(0.22, 1, 1, 0.04, prosto, v)).toBe(true); expect(v.x).toBeLessThan(0.21); expect(p.najdi(-0.5, 1.5, 1, 0.05, prosto, v)).toBe(false); expect(p.najdi(-0.5, 1, 1, 0.05, () => true, v)).toBe(false);
  });
});

describe('prijem', () => {
  it('vsaka sestavina, izdelek, orodje in okras ima svoj prijem', () => {
    const k = [...Object.keys(IMENA_SESTAVIN).map((s) => `sestavina:${s}`), ...IZDELEK_IDS.map((i) => `kos:${i}`), ...ORODJA.map((o) => `orodje:${o.orodje}`), 'okras:jagoda', 'okras:borovnica', 'okras:svecka', 'paket:vrecka', 'paket:skatla', 'skleda:skleda', 'pekac:pekac', 'dostava:zaboj']; expect(k.filter((x) => !IMAJO_PRIJEM(x))).toEqual([]);
  });
  it('stvar je pred prsti ali ob dlani, nikoli v njej', () => {
    const pos = new Vector3(), q = new Quaternion();
    for (const [w, h, d] of [[0.04, 0.03, 0.04], [0.09, 0.05, 0.09], [0.3, 0.05, 0.3], [0.07, 0.12, 0.07]] as const) for (const ref of ['jajce', 'cokolada', 'limona']) for (const r of ['leva', 'desna'] as const) {
      const g = new Group(), m = new Mesh(new BoxGeometry(w, h, d)); m.position.y = h / 2; g.add(m); const x = { v: 'sestavina', ref } as Predmet, s = legaVRoki(prijemZa(x, false, false), mejeModela(g), r, pos, q);
      expect(pos.z + (d / 2) * s, `${ref} ${w}`).toBeLessThan(-0.045); expect(Math.abs(pos.x)).toBeLessThan(0.05);
    }
  });
});
