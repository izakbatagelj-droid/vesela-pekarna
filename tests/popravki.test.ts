import { describe, expect, it } from 'vitest';
import { Igra, novProfil } from '../src/core/igra';
import { STRANKA_IDS, STRANKE } from '../src/data/stranke';
import { Igralec } from '../src/sim/igralec';
import { cakaj, mora, naPladenj, nova, pripravi, zmesaj } from './pomoc';

const vid = { kdo: 'vid' as const, kaj: [{ izdelek: 'zemlja' as const, n: 1 }], embalaza: 'brez' as const };

describe('napake, ki jih je našel naključni preizkus ali pregled', () => {
  it('odhod nepostreženega gosta prekine niz in dobro ime', () => {
    const g = nova({ dan: 25, gostje: [vid] }); cakaj(g, 3); g.tek!.stat.zapored = 3; g.tek!.dobroIme = 3; g.tek!.gostje[0]!.potrpljenje = 0.2; cakaj(g, 1);
    expect(g.tek!.stat.odslo).toBe(1); expect(g.tek!.stat.zapored).toBe(0); expect(g.tek!.dobroIme).toBe(0);
  });
  it('drugo testo v roki ne izgine, če je v skledi že enako testo', () => {
    const g = nova({ nacin: 'prosto' }); zmesaj(g, 'zemlja'); mora(g.vzemiIzSklede('leva')); const id = g.vRoki('leva')!.id; zmesaj(g, 'zemlja');
    g.varnoOdlozi('leva'); expect(g.predmet(id)?.mesto).toBe('deska.velika'); expect(g.skleda.zmes?.izdelek).toBe('zemlja');
  });
  it('neveljavna mesta in naprave zavrne brez izjeme', () => {
    const g = nova({ nacin: 'prosto' }); mora(g.vzemi('leva', g.tek!.predmeti.find((p) => p.v === 'pekac')!.id));
    for (const m of ['roka.tretja', 'tla', 'robot', 'pekac.pecica9', '']) expect(g.poloti('leva', m).ok, m).toBe(false);
    mora(g.poloti('leva', 'roka.leva')); for (const i of [0, 4, NaN]) expect(g.preklopiPecico(i as 1).ok).toBe(false);
    expect(g.zacniDan({ nacin: 'brezCasa', dan: 0 }).ok).toBe(false); expect(g.zacniDan({ nacin: 'brezCasa', dan: 31 }).ok).toBe(false);
  });
  it('popravljena torta se med pečene šteje enkrat, zunaj stojala je ni mogoče popravljati', () => {
    const g = nova({ nacin: 'prosto' }), [t] = pripravi(g, 'torta'); expect(g.tek!.stat.speceno.torta).toBe(1);
    mora(g.razveljaviOkras(t!.id)); mora(g.okrasi(t!.id, { v: 'krema', kot: 1, r: 0.5, b: 'roza' })); expect(g.tek!.stat.speceno.torta).toBe(1);
    mora(g.vzemi('desna', t!.id)); mora(g.poloti('desna', 'vitrina.0')); expect(g.razveljaviOkras(t!.id).ok).toBe(false);
  });
  it('po koncu dneva blagajna ne sprejme plačila', () => {
    const g = nova({ gostje: [vid] }); const z = pripravi(g, 'zemlja'); cakaj(g, 3); naPladenj(g, z[0]!); mora(g.zakljuciDan()); const k = g.profil.kovanci; expect(g.placaj().ok).toBe(false); expect(g.profil.kovanci).toBe(k);
  });
  it('prestani valovi štejejo za dosežek, nakup med odloženim dnevom doda pekač', () => {
    const g = nova({ nacin: 'neskoncni', dan: 5, tez: 'lahka' }); const ig = new Igralec(g); while (g.tek!.val < 3 && !g.tek!.koncan) ig.poteza(); expect(g.profil.stevci.valov).toBe(2);
    const o = nova({ dan: 30 }), s = o.izvozi(); s.profil.nadgradnje.pecica = 1; const h = new Igra(novProfil()); h.uvozi(s); expect(h.tek!.predmeti.filter((p) => p.v === 'pekac')).toHaveLength(3);
  });
  it('prazna skleda ne šteje kot zavrženo, zažganega ni mogoče spregledati', () => {
    const g = nova(); mora(g.vzemi('leva', g.skleda.id)); expect(g.vKos('leva').ok).toBe(false); g.varnoOdlozi('leva');
    const [k] = pripravi(g, 'kruh'); k!.stanje = 'zazgano'; expect(g.naslednjaPoteza().besedilo).toContain('koš');
  });
});

describe('govor gostov', () => {
  it('vsak gost ima vsaj tri svoje pozdrave in zahvale', () => {
    const vsi: string[] = [];
    for (const i of STRANKA_IDS) { const s = STRANKE[i]; for (const v of [s.prvic, s.znova, s.hvala]) expect(v.length, i).toBeGreaterThanOrEqual(3); vsi.push(...s.prvic, ...s.znova, ...s.hvala, ...s.nestrpno, ...s.odhod); }
    expect(new Set(vsi).size).toBe(vsi.length); for (const b of vsi) { expect(b.length, b).toBeLessThanOrEqual(56); expect(b, b).toMatch(/^[A-ZČŠŽ].*[.!?]$/); }
  });
  it('zaporedni obiski istega gosta ne ponovijo stavka', () => {
    const p = novProfil(), pozdravi: string[] = [], zahvale: string[] = [];
    for (let o = 0; o < 3; o++) {
      const g = nova({ gostje: [vid], profil: { spomin: { ...p.spomin, vid: { obiskov: o + 1, zadnji: 'zemlja', zadovoljen: true } } } }); const z = pripravi(g, 'zemlja'); g.tek!.prihodi = [{ ob: g.tek!.cas, indeks: 0 }]; g.preberiDogodke(); cakaj(g, 3);
      if (!g.gostPriPultu()) throw new Error('Vida ni.'); pozdravi.push(g.preberiDogodke().flatMap((d) => (d.t === 'priPultu' ? [d.besedilo] : [])).at(-1) ?? `? ${o}`); naPladenj(g, z[0]!); mora(g.placaj()); zahvale.push(g.preberiDogodke().flatMap((d) => (d.t === 'govor' ? [d.besedilo] : [])).at(-1)!);
    }
    expect(new Set(pozdravi).size).toBe(3); expect(new Set(zahvale).size).toBe(3);
  });
});
