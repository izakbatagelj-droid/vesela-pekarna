import { describe, expect, it } from 'vitest';
import { Igra, novProfil } from '../src/core/igra';
import { cenaKosarice, potrebeDneva, predlog, razdeliVSkatle, zacetnaZaloga, zaSerijo, znaneSestavine } from '../src/core/dobava';
import { posodobiRazlicico, Shramba } from '../src/core/shramba';
import { snov, uciSe, vodi, zna } from '../src/core/vodnik';
import { CENE_ZAVOJEV, NAROCLJIVE, SKATEL, V_SKATLI, VOZNJA, ZAVOJ } from '../src/data/dobava';
import { DNEVI, odklenjeniDo } from '../src/data/dnevi';
import { RECEPTI } from '../src/data/recepti';
import type { SestavinaId } from '../src/core/tipi';
import { cakaj, mora, Pomnilnik } from './pomoc';

const nov = (dan = 1, kovanci = 0): Igra => { const g = new Igra({ ...novProfil(), dan, kovanci }); mora(g.zacniDan({ nacin: 'zgodba', dan })); return g; };
const raztovori = (g: Igra): void => { for (let i = 0; i < 80 && g.dostavljene().length; i++) { const m = g.na('razklad.0'); if (m) mora(g.odpakiraj(m.id)); else { const p = [2, 1, 0].map((j) => g.na(`prag.${j}`)).find(Boolean)!; mora(g.vzemi('desna', p.id)); mora(g.poloti('desna', 'razklad.0')); } } };

describe('dobava sestavin', () => {
  it('prvo jutro: naroči, počakaj kombi, znosi, odpakiraj, šele nato pride prvi gost', () => {
    const g = nov(); expect(g.tek!.jutro).toBe('naroci'); cakaj(g, 60); expect(g.tek!.cas).toBe(0); expect(g.tek!.gostje).toHaveLength(0);
    expect(g.vzemiSestavino('desna', 'moka').ok).toBe(false); mora(g.vzemiSestavino('desna', 'voda')); g.varnoOdlozi('desna');
    expect(Object.keys(g.predlogNarocila()).sort()).toEqual(['kvas', 'moka', 'sol']); mora(g.naroci(g.predlogNarocila())); expect(g.profil.kovanci).toBe(0); expect(g.naroci({ moka: 1 }).ok).toBe(false);
    cakaj(g, VOZNJA - 1); expect(g.kombiPredVrati).toBe(false); cakaj(g, 1.5); expect(g.kombiPredVrati).toBe(true); expect(g.tek!.cas).toBe(0);
    const s = g.dostavljene()[0]!; expect(g.odpakiraj(s.id).ok).toBe(false); mora(g.vzemi('leva', s.id)); expect(g.vKos('leva').ok).toBe(false); expect(g.lahkoNa(s, 'deska.0').ok).toBe(false); mora(g.poloti('leva', 'razklad.0'));
    mora(g.odpakiraj(s.id)); expect(g.profil.zaloga.moka ?? 0).toBe(0); mora(g.odpakiraj(s.id)); expect(Object.values(g.profil.zaloga)).toContain(ZAVOJ); raztovori(g); expect(g.profil.zaloga).toEqual({ moka: 10, kvas: 10, sol: 10 });
    cakaj(g, 0.5); expect(g.tek!.jutro).toBeUndefined(); cakaj(g, 40); expect(g.tek!.gostje.length).toBeGreaterThan(0);
  });
  it('sestavina se porabi ob prijemu in vrne, če je ne uporabiš', () => {
    const g = nov(5); g.profil.zaloga = { moka: 2, mleko: 1 }; mora(g.vzemiSestavino('desna', 'moka')); expect(g.profil.zaloga.moka).toBe(1); g.varnoOdlozi('desna'); expect(g.profil.zaloga.moka).toBe(2);
    mora(g.vzemiSestavino('desna', 'moka')); mora(g.spusti('desna')); cakaj(g, 3); expect(g.profil.zaloga.moka).toBe(2);
    mora(g.vzemiSestavino('desna', 'moka')); mora(g.dodajVSkledo('desna')); expect(g.profil.zaloga.moka).toBe(1); mora(g.odvzemiZadnjo()); expect(g.profil.zaloga.moka).toBe(2);
    mora(g.vzemiSestavino('desna', 'toplomleko')); expect(g.zmanjkalo('mleko')).toBe(true); expect(g.zmanjkalo('toplomleko')).toBe(true); expect(g.zmanjkalo('vrocavoda')).toBe(false);
  });
  it('brez kovancev dobi vse nujno, česar koli drugega pa ne', () => {
    const g = nov(16, 0); mora(g.naroci(g.predlogNarocila())); expect(g.profil.kovanci).toBe(0);
    const h = nov(16, 5); expect(h.naroci({ orehi: 9 }).ok).toBe(false); expect(h.profil.kovanci).toBe(5); const i = nov(16, 200); mora(i.naroci({ orehi: 9 })); expect(i.profil.kovanci).toBe(200 - 9 * CENE_ZAVOJEV.orehi!);
    expect(nov(16, 999).naroci({ moka: 13 }).ok).toBe(false); expect(nov(16, 999).naroci({}).ok).toBe(false);
  });
  it('predlog vsak dan pokrije vsa naročila in gre v en kombi', () => {
    for (const d of DNEVI) {
      const p = potrebeDneva(d.gostje), k = predlog(d.gostje, {}); expect(Object.values(k).reduce((a, n) => a + n, 0), `dan ${d.n}`).toBeLessThanOrEqual(V_SKATLI * SKATEL);
      if (Object.keys(p).length <= V_SKATLI * SKATEL) for (const s of Object.keys(p)) expect(k[s as SestavinaId], `dan ${d.n} ${s}`).toBeGreaterThan(0);
      expect(predlog(d.gostje, Object.fromEntries(NAROCLJIVE.map((s) => [s, 99])))).toEqual({});
    }
    expect(razdeliVSkatle({ moka: 3, sol: 2 })).toEqual([['moka', 'moka', 'moka', 'sol'], ['sol']]); expect(cenaKosarice({ moka: 2, sol: 1 })).toBe(7);
  });
  it('vsako sestavino iz receptov je mogoče naročiti, ko se recept odklene', () => {
    for (const i of Object.keys(RECEPTI) as (keyof typeof RECEPTI)[]) for (const s of Object.keys(zaSerijo(i, 1))) { expect(CENE_ZAVOJEV[s as SestavinaId], s).toBeGreaterThan(0); expect(znaneSestavine([i, ...(RECEPTI[i].izIzdelka ? [RECEPTI[i].izIzdelka!] : [])])).toContain(s); }
  });
  it('starejša shranjena igra dobi polne posode, nova prazne', () => {
    const p = novProfil(); p.dan = 12; const star = structuredClone(p) as Partial<typeof p>; delete star.zaloga; delete (star.nastavitve as Partial<typeof p.nastavitve>).dobava;
    const n = posodobiRazlicico({ razlicica: 2, profil: star as typeof p, tek: null }).profil; expect(n.nastavitve.dobava).toBe(true); expect(n.zaloga).toEqual(zacetnaZaloga(12)); for (const s of znaneSestavine(odklenjeniDo(12))) expect(n.zaloga[s]).toBe(ZAVOJ);
    expect(posodobiRazlicico({ razlicica: 2, profil: { ...p, zaloga: { moka: -3, sol: 4.6, zlato: 9 } as never }, tek: null }).profil.zaloga).toEqual({ sol: 4 });
  });
  it('sredi dostave shrani in nadaljuje', () => {
    const h = new Shramba(new Pomnilnik()); let g = nov(16, 90); mora(g.naroci(g.predlogNarocila())); cakaj(g, 4); mora({ ok: h.pisi(1, g.izvozi()).ok }); const b = h.beri(1); if (b.stanje !== 'ok') throw new Error(b.stanje); g = new Igra(); g.uvozi(b.podatki);
    cakaj(g, 6); expect(g.dostavljene().length).toBeGreaterThan(1); mora(g.vzemi('desna', g.na('prag.1')!.id)); const c = new Igra(); c.uvozi(g.izvozi()); expect(c.dostavljene()).toHaveLength(g.dostavljene().length); raztovori(c); cakaj(c, 1); expect(c.tek!.jutro).toBeUndefined();
  });
  it('v drugih načinih in brez nastavitve so posode polne', () => {
    for (const nacin of ['prosto', 'neskoncni', 'brezCasa'] as const) { const g = new Igra({ ...novProfil(), dan: 9 }); mora(g.zacniDan({ nacin })); expect(g.tek!.jutro).toBeUndefined(); mora(g.vzemiSestavino('desna', 'moka')); expect(g.profil.zaloga).toEqual({}); }
    const p = novProfil(); p.nastavitve.dobava = false; const g = new Igra(p); mora(g.zacniDan({ nacin: 'zgodba' })); expect(g.tek!.jutro).toBeUndefined(); mora(g.vzemiSestavino('desna', 'moka'));
  });
  it('kdor začne peči pred koncem razkladanja, s tem odpre pekarno', () => { const g = nov(); g.profil.zaloga = { moka: 9, kvas: 9, sol: 9 }; for (const s of ['moka', 'voda', 'kvas', 'sol'] as const) { mora(g.vzemiSestavino('desna', s)); mora(g.dodajVSkledo('desna')); } expect(g.tek!.jutro).toBe('naroci'); mora(g.zazeniMesalnik()); expect(g.tek!.jutro).toBeUndefined(); });
  it('puščica vodi od naročila do prazne škatle in tega ne ponavlja v nedogled', () => {
    const g = nov(), n: string[] = [];
    for (let i = 0; i < 300 && g.tek!.jutro; i++) {
      const x = vodi(g)!; expect(snov(g, x)).toBe('dobava'); if (n.at(-1) !== x.napis) n.push(x.napis);
      if (x.tarca === 'naprava:dobava') mora(g.naroci(g.predlogNarocila())); else if (x.tarca.startsWith('predmet:')) { const p = g.predmet(Number(x.tarca.slice(8)))!; mora(p.mesto === 'razklad.0' ? g.odpakiraj(p.id) : g.vzemi('desna', p.id)); } else if (x.tarca === 'mesto:razklad.0') mora(g.poloti('desna', 'razklad.0'));
      cakaj(g, 0.5); for (const d of g.preberiDogodke()) uciSe(g, d);
    }
    expect(n).toEqual(['Naroči sestavine', 'Počakaj na kombi', 'Primi škatlo', 'Škatlo odnesi na mizo', 'Odpri škatlo', 'Vzemi iz škatle']); expect(zna(g, 'dobava')).toBe(false); expect(vodi(g)!.tarca).toBe('vir:moka');
    g.profil.zaloga.moka = 0; expect(vodi(g)!.tarca).toBe('naprava:dobava');
  });
});
