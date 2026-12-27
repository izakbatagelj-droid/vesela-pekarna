import { Group, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Kazalci, type Ploskev } from '../src/vr/plosce';
import type { StanjeRoke, Vnos } from '../src/vr/vnos';

const roka = (stran: 'leva' | 'desna'): StanjeRoke => ({ stran, veljavna: stran === 'desna', p: new Vector3(9, 9, 9), q: new Quaternion(), konica: new Vector3(9, 9, 9), zarekP: new Vector3(), zarekS: new Vector3(0, 0, -1), hitrost: new Vector3(), prijem: false, prijemPritisk: false, prijemSpust: false, sprozilec: false, sprozilecPritisk: false, sprozilecSpust: false, sprozilecPorabljen: false, palicaX: 0, palicaY: 0 });
const tabla = (razdalja: number): Ploskev => { const g = { id: 'x', x: 0, y: 0, w: 100, h: 100 }; return { koren: new Group(), sirina: 0.1, visina: 0.1, gumbi: [g], gumbPri: () => g, oznaci: () => undefined, pritisni: () => undefined, zadetek: () => ({ u: 0.5, v: 0.5, razdalja }) }; };
function oder(o: { drzi?: boolean; ob?: boolean; modalna?: boolean; razdalja?: number }) {
  const leva = roka('leva'), desna = roka('desna'), klikov: string[] = [], v = { leva, desna, roke: [leva, desna], tresljaj: () => undefined } as unknown as Vnos;
  const k = new Kazalci(v, () => !!o.drzi, () => !!o.drzi || !!o.ob, () => undefined); k.prijavi(tabla(o.razdalja ?? 1), () => klikov.push('klik'), o.modalna ?? false); k.posodobi(1);
  desna.sprozilec = desna.sprozilecPritisk = true; k.posodobi(0.02); return { klikov, desna };
}
describe('žarek in plošče', () => {
  it('prazna roka pritisne gumb, pritisk pa se ne prenese v svet', () => { const { klikov, desna } = oder({}); expect(klikov).toHaveLength(1); expect([desna.sprozilec, desna.sprozilecPritisk, desna.sprozilecPorabljen]).toEqual([false, false, true]); });
  it('roka s predmetom ali tik ob napravi ne pritiska tabel v ozadju', () => { for (const o of [{ drzi: true }, { ob: true }]) { const { klikov, desna } = oder(o); expect(klikov).toHaveLength(0); expect(desna.sprozilecPritisk).toBe(true); } });
  it('odprt meni deluje tudi s predmetom v roki', () => expect(oder({ drzi: true, ob: true, modalna: true }).klikov).toHaveLength(1));
  it('oddaljena tabla ne ujame žarka', () => expect(oder({ razdalja: 2.5 }).klikov).toHaveLength(0));
});
