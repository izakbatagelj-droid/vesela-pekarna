import { describe, expect, it } from 'vitest';
import { Igra } from '../src/core/igra';
import { DNEVI } from '../src/data/dnevi';
import { DOSEZKI } from '../src/data/dosezki';
import { NADGRADNJE, type NadgradnjaId } from '../src/data/nadgradnje';
import { Igralec } from '../src/sim/igralec';
import { simuliraj } from '../src/sim/simulacija';
import { Vadnica, KORAKI_VADNICE } from '../src/vr/vadnica';

describe('dosežki iz dejanskega igranja', () => {
  it('vseh 30 dosežkov je dosegljivih z ukazi igre, brez neposrednega spreminjanja števcev', () => {
    const r = simuliraj({ tezavnost: 'lahka', zvezdice90: true }), g: Igra = r.igra; expect(r.napaka).toBeNull();
    // vsi goščni in napredovalni dosežki nastanejo iz dogodkov zgodbe
    for (const id of ['prva-peka', 'peka-50', 'prva-prodaja', 'gostov-50', 'marica', 'oskar', 'pika', 'maja', 'brin', 'vsi-gostje', 'poglavje-2', 'poglavje-5', 'zvezdic-30', 'zvezdic-90', 'konec']) expect(g.profil.dosezki, id).toContain(id);
    expect(g.kupi((Object.keys(NADGRADNJE) as NadgradnjaId[])[0]!).ok).toBe(true);
    // zahtevnejši števci: ponovitve rojstnega dne in neskončni dan
    for (let i = 0; i < 14 && !['okraski-50', 'paketov-25', 'pijac-20', 'popolnih-40', 'peka-200'].every((x) => g.profil.dosezki.includes(x)); i++) { expect(g.zacniDan({ nacin: 'zgodba', dan: 28, seme: 900 + i }).ok).toBe(true); new Igralec(g).odigraj(); g.zapustiDan(); }
    for (const id of Object.keys(NADGRADNJE) as NadgradnjaId[]) while (g.kupi(id).ok);
    for (let seme = 1; seme <= 12 && !g.profil.dosezki.includes('valov-5'); seme++) { expect(g.zacniDan({ nacin: 'neskoncni', seme }).ok).toBe(true); const ig = new Igralec(g); for (let k = 0; k < 200000 && !g.tek!.koncan && g.tek!.val < 6; k++) { ig.poteza(); g.preberiDogodke(); } if (!g.tek!.koncan) g.zakljuciDan(); g.zapustiDan(); }
    for (const id of ['presta', 'spomin', 'okrasevanje', 'lovljenje', 'pecice']) g.zapisiMini(id, { tocke: 100, uspeh: true, zvezdice: 3, mirna: false }); // to pokliče mini igra ob rezultatu
    expect(DOSEZKI.map((d) => d.id).filter((id) => !g.profil.dosezki.includes(id))).toEqual([]);
  }, 60000);
});

describe('popravki po reviziji specifikacije', () => {
  it('povzetek pozna dejansko nagrado: prvič izplačana, ob ponovitvi nič', () => {
    const g = new Igra(); const odigraj = (): number => { expect(g.zacniDan({ nacin: 'zgodba', dan: 1, seme: 3 }).ok).toBe(true); new Igralec(g).odigraj(); return g.tek!.stat.nagrada ?? 0; };
    const prva = odigraj(); expect(prva).toBeGreaterThanOrEqual(DNEVI[0]!.nagrada); const z = g.profil.zvezdice[0]!; expect(prva).toBe(DNEVI[0]!.nagrada + (z - 1) * 8);
    const k = g.profil.kovanci; const druga = odigraj(); expect(druga).toBe((g.profil.zvezdice[0]! - z) * 8); expect(g.profil.kovanci).toBe(k + g.tek!.stat.zasluzek + druga);
  });
  it('B odstrani limono in odlije sok, končan dober sok ostane', () => {
    const g = new Igra(); g.zacniDan({ nacin: 'prosto', dan: 1 }); expect(g.razveljaviPijaco().ok).toBe(false);
    const daj = (ref: 'caj' | 'sok', x: object): number => { const id = g.tek!.naslednjiId; (g as unknown as { ustvari(p: object): { id: number } }).ustvari({ v: 'kos', ref, mesto: ref === 'caj' ? 'pijace.0' : 'pijace.1', varno: 'pijace.0', korak: 9, napredek: 0, toplota: 0, prepeka: 0, stanje: 'peceno', kakovost: 1, ...x }); return id; };
    const caj = daj('caj', { limona: true }); expect(g.razveljaviPijaco().ok).toBe(true); expect(g.predmet(caj)!.limona).toBeUndefined();
    daj('sok', {}); expect(g.razveljaviPijaco().ok).toBe(false);
  });
  it('30. dan zahteva znane goste in Marico', () => {
    const c = DNEVI[29]!.glavni.cilj; const g = new Igra(); g.profil.dan = 30; g.zacniDan({ nacin: 'zgodba', dan: 30 }); g.tek!.stat.gostje.push({ kdo: 'marica', izdelki: ['krof', 'krof'] }); g.tek!.stat.postrezenih = 1; expect(g.napredekCilja(c).ok).toBe(false); g.tek!.stat.postrezenih = 5; expect(g.napredekCilja(c).ok).toBe(true);
  });
  it('prekinjena vadnica se nadaljuje, dvojni koraki od začetka para', () => {
    const v = new Vadnica(() => new Igra()), i = (id: string): number => KORAKI_VADNICE.findIndex((k) => k.id === id);
    v.zacni(i('spust')); expect(v.trenutni!.id).toBe('prijem'); v.zacni(i('knjigaZapri')); expect(v.trenutni!.id).toBe('knjigaOdpri'); v.zacni(i('teleport')); expect(v.trenutni!.id).toBe('teleport'); v.zacni(99); expect(v.korak).toBe(0);
  });
});
