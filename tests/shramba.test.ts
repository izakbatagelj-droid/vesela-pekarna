import { describe, expect, it } from 'vitest';
import { Igra, novProfil } from '../src/core/igra';
import { PREDPONA, Shramba } from '../src/core/shramba';
import { RAZLICICA } from '../src/core/stanje';
import { cakaj, mora, nova, Pomnilnik } from './pomoc';

const zapis = (k: number): ReturnType<Igra['izvozi']> => new Igra({ ...novProfil(), kovanci: k }).izvozi();
describe('shramba', () => {
  it('ima tri ločena mesta in ključe s predpono projekta', () => { const m = new Pomnilnik(), s = new Shramba(m); s.pisi(1, zapis(1)); s.pisi(2, zapis(2)); expect(s.beri(3).stanje).toBe('prazno'); s.izbrisi(1); expect(s.beri(1).stanje).toBe('prazno'); const b = s.beri(2); expect(b.stanje === 'ok' && b.podatki.profil.kovanci).toBe(2); for (const k of m.m.keys()) expect(k.startsWith(PREDPONA)).toBe(true); });
  it('poškodovan zapis obnovi iz kopije, dvojno poškodovanega ne prepiše', () => {
    const m = new Pomnilnik(), s = new Shramba(m); s.pisi(1, zapis(1)); s.pisi(1, zapis(2)); m.m.set(s.kljuc(1), '{pokvarjeno'); const b = s.beri(1); expect(b.stanje === 'obnovljeno' && b.podatki.profil.kovanci).toBe(1);
    m.m.set(s.kljuc(1, true), 'x'); expect(s.beri(1).stanje).toBe('poskodovano'); expect(s.pisi(1, zapis(9)).ok).toBe(false); expect(m.m.get(s.kljuc(1))).toBe('{pokvarjeno'); s.izbrisi(1); expect(s.pisi(1, zapis(9)).ok).toBe(true);
  });
  it('novejše različice ne prepiše, staro posodobi', () => {
    const m = new Pomnilnik(), s = new Shramba(m); s.pisi(1, { ...zapis(5), razlicica: RAZLICICA + 1 }); expect(s.beri(1).stanje).toBe('novejse'); expect(s.pisi(1, zapis(0)).ok).toBe(false);
    const star = { razlicica: 1, profil: { ...novProfil(), kovanci: 7, dan: 9, nadgradnje: { pecica: 1 }, rekordi: undefined }, tek: { karkoli: 1 } }; s.pisi(2, star as never); const b = s.beri(2); if (b.stanje !== 'ok') throw new Error(b.stanje); expect(b.podatki.tek).toBeNull(); expect(b.podatki.profil).toMatchObject({ kovanci: 7, dan: 9, nadgradnje: { pecica: 1, robot: 0 }, rekordi: { neskoncni: null } });
  });
  it('polna in zavrnjena shramba javita težavo in pustita stari zapis', () => { const m = new Pomnilnik(), s = new Shramba(m); s.pisi(1, zapis(3)); m.polno = true; expect(s.pisi(1, zapis(4))).toMatchObject({ ok: false, razlog: 'polno' }); const b = s.beri(1); expect(b.stanje === 'ok' && b.podatki.profil.kovanci).toBe(3); expect(new Shramba(null).beri(1).stanje).toBe('zavrnjeno'); expect(new Shramba(null).pisi(1, zapis(1)).ok).toBe(false); });
  it('sredi dneva obnovi stanje; predmeti iz rok gredo na varno', () => {
    const g = nova({ dan: 4 }); cakaj(g, 50); const v = g.tek!.predmeti.find((p) => p.ref === 'valjar')!, dom = v.mesto; mora(g.vzemi('leva', v.id)); mora(g.vzemiSestavino('desna', 'moka')); const h = new Igra(); h.uvozi(g.izvozi()); expect(h.predmet(v.id)!.mesto).toBe(dom); expect(h.vRoki('desna')).toBeUndefined(); expect(h.tek!.cas).toBe(g.tek!.cas); expect(h.tek!.gostje).toEqual(g.tek!.gostje); expect(new Set(h.tek!.predmeti.map((p) => p.mesto)).size).toBe(h.tek!.predmeti.length);
  });
});
