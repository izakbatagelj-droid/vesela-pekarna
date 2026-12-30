import { describe, expect, it, vi } from 'vitest';
import { Igra } from '../src/core/igra';
import { ROKI, rokaIgralca } from '../src/core/roke';
import { Shramba, posodobiRazlicico } from '../src/core/shramba';
import type { Izid } from '../src/core/stanje';
import { SkupnaIgra } from '../src/skupaj/igra';
import type { Soba, Vloga } from '../src/skupaj/soba';
import { izlociSpremembe, podpis, uporabiSpremembe } from '../src/skupaj/protokol';
import { izvediUkaz, posljiKotUkaz } from '../src/skupaj/ukazi';
import { cakaj, mora, nova, Pomnilnik, pripravi } from './pomoc';

const gostUkaz = (g: Igra, ime: string, ...argumenti: unknown[]): Izid => {
  const u = posljiKotUkaz(g, 1, ime, argumenti);
  if (!u) throw new Error(ime);
  return izvediUkaz(g, u) as Izid;
};

describe('pravila skupne pekarne', () => {
  it('sočasen prijem s pulta uspe natanko enemu, svež prijem iz druge roke je predaja', () => {
    const g = nova({ dan: 4 });
    const [k] = pripravi(g, 'krof');
    const m = k!.mesto;
    const u = posljiKotUkaz(g, 1, 'vzemi', ['leva', k!.id])!;
    mora(g.vzemi('desna', k!.id, m));
    expect(izvediUkaz(g, u)).toMatchObject({ ok: false });
    expect(g.vRoki('desna')?.id).toBe(k!.id);
    expect(g.vRoki('roka2.leva')).toBeUndefined();
    mora(gostUkaz(g, 'vzemi', 'leva', k!.id));
    expect(g.vRoki('desna')).toBeUndefined();
    expect(g.vRoki('roka2.leva')?.id).toBe(k!.id);
    mora(g.vzemi('leva', k!.id, 'roka2.leva'));
    expect(g.vRoki('roka2.leva')).toBeUndefined();
    expect(g.tek!.predmeti.filter((x) => x.id === k!.id)).toHaveLength(1);
  });

  it('gost vidi napoved prijema v isti potezi in jo po zavrnitvi popravi', () => {
    type Sporocilo = Record<string, unknown>;
    const caka: (() => void)[] = [], obdelaj = (): void => { while (caka.length) caka.shift()!(); };
    const tok = (vloga: Vloga) => ({
      vloga, stanje: 'skupaj', obPodatkih: (_: Sporocilo): void => {},
      poslji: (_: Sporocilo): boolean => true,
    });
    const h = tok('gostitelj'), r = tok('gost');
    h.poslji = (x) => { caka.push(() => r.obPodatkih(structuredClone(x))); return true; };
    r.poslji = (x) => { caka.push(() => h.obPodatkih(structuredClone(x))); return true; };
    const avtor = nova({ dan: 4 }), id = avtor.na('orodje.0')!.id;
    const opozorila: string[] = [];
    const odziv = {
      tek: () => avtor, kot: () => 0, nastavKot: () => {}, sprememba: () => {},
      dogodki: () => {}, opozorilo: (x: string) => { opozorila.push(x); },
    };
    const gostitelj = new SkupnaIgra(h as unknown as Soba, odziv);
    const gost = new SkupnaIgra(r as unknown as Soba, odziv);
    gost.obPovezavi(); gost.prisoten(true); obdelaj();

    mora(gost.pogled.vzemi('leva', id));
    expect(gost.pogled.vRoki('leva')?.id).toBe(id);
    expect(avtor.predmet(id)?.mesto).toBe('orodje.0');
    mora(avtor.vzemi('desna', id));
    obdelaj(); gostitelj.posodobi(true); obdelaj();
    expect(gost.pogled.vRoki('leva')).toBeUndefined();
    expect(gost.pogled.na('roka.desna')?.id).toBe(id);
    expect(opozorila).toHaveLength(1);

    mora(gost.pogled.vzemi('leva', id));
    obdelaj(); gostitelj.posodobi(true); obdelaj();
    expect(gost.pogled.vRoki('leva')?.id).toBe(id);
    expect(avtor.vRoki('desna')).toBeUndefined();
    mora(gost.pogled.vzemiSestavino('desna', 'moka'));
    const napoved = gost.pogled.vRoki('desna')?.id;
    expect(gost.pogled.vRoki('desna')?.ref).toBe('moka');
    mora(gost.pogled.dodajVSkledo('desna'));
    mora(avtor.vzemiSestavino('desna', 'voda'));
    expect(avtor.vRoki('desna')?.id).toBe(napoved);
    obdelaj(); gostitelj.posodobi(true); obdelaj();
    expect(avtor.skleda.vsebina).toEqual(['moka']);
    expect(avtor.vRoki('desna')?.ref).toBe('voda');
    expect(gost.pogled.vRoki('desna')).toBeUndefined();

    gostitelj.obPrekinitvi();
    expect(avtor.na('orodje.0')?.id).toBe(id);
  });

  it('dvojno plačilo med igralcema obdrži en račun in en zaslužek', () => {
    const g = nova({ dan: 4, gostje: [{ kdo: 'marica', kaj: [{ izdelek: 'krof', n: 2 }], embalaza: 'vrecka' }] });
    const krofi = pripravi(g, 'krof');
    mora(g.vzemiEmbalazo('desna', 'vrecka'));
    const v = g.vRoki('desna')!;
    mora(g.poloti('desna', 'paket.1'));
    for (const [i, k] of krofi.slice(0, 2).entries()) {
      mora(gostUkaz(g, 'vzemi', 'desna', k.id));
      mora(gostUkaz(g, 'poloti', 'desna', `paket:${v.id}/${i}`));
    }
    mora(g.preklopiPaket(v.id)); cakaj(g, 5);
    const u = posljiKotUkaz(g, 2, 'placaj', [])!;
    const prej = g.profil.kovanci;
    mora(g.placaj());
    const po = g.profil.kovanci;
    expect(izvediUkaz(g, u)).toMatchObject({ ok: false });
    expect(g.tek!.placana).toHaveLength(1);
    expect(g.tek!.stat.postrezenih).toBe(1);
    expect(po).toBeGreaterThan(prej);
    expect(g.profil.kovanci).toBe(po);
  });

  it('skupni nakup spremeni gostiteljev denar in zavrne ponovitev iste stopnje', () => {
    const g = nova({ dan: 4, profil: { kovanci: 100 } });
    const dva = posljiKotUkaz(g, 1, 'kupi', ['mesalnik', 0])!;
    mora(g.kupi('mesalnik', 0));
    expect(izvediUkaz(g, dva)).toMatchObject({ ok: false });
    expect(g.profil.kovanci).toBe(40);
    expect(g.profil.nadgradnje.mesalnik).toBe(1);
    mora(gostUkaz(g, 'izberiVidez', 'predpasnik', 1));
    expect(g.profil.videz.predpasnik).toBe(1);
    expect(g.profil.kovanci).toBe(25);
  });

  it('odklop ali obnovitev odloži obe gostovi roki in ne izgubi predmetov', () => {
    const g = nova({ dan: 4 });
    const krofi = pripravi(g, 'krof');
    for (const [i, r] of ROKI.entries()) mora(g.vzemi(rokaIgralca(2, r), krofi[i]!.id));
    const s = g.izvozi();
    for (const r of ROKI) g.varnoOdlozi(rokaIgralca(2, r));
    const o = new Igra();
    o.uvozi(s);
    for (const i of [o, g]) {
      for (const r of ROKI) expect(i.vRoki(rokaIgralca(2, r))).toBeUndefined();
      for (const k of krofi) expect(i.predmet(k.id)).toBeDefined();
    }
  });

  it('stari zapis še naprej obnovi gostiteljevo roko, zrcalo pa ohrani oddaljeni prijem', () => {
    const g = nova({ dan: 1 });
    const id = g.na('orodje.0')!.id;
    mora(g.vzemi('leva', id));
    const star = { ...g.izvozi(), razlicica: 2 };
    const h = new Igra(); h.uvozi(posodobiRazlicico(star));
    expect(h.vRoki('leva')).toBeUndefined();
    expect(h.predmet(id)?.mesto).toBe('orodje.0');
    mora(h.vzemi('roka2.desna', id));
    g.prejmiStanje(h.izvozi(), h.svet);
    expect(g.vRoki('roka2.desna')?.id).toBe(id);
  });

  it('zrcaljenje ne piše v gostovo shrambo in delta ohrani tudi odstranitev jutranjega stanja', () => {
    const lokalen = nova({ dan: 11 });
    const pomnilnik = new Pomnilnik(), shramba = new Shramba(pomnilnik);
    expect(shramba.pisi(1, lokalen.izvozi()).ok).toBe(true);
    const prvotno = [...pomnilnik.m];
    const g = new Igra();
    mora(g.zacniDan({ nacin: 'zgodba', dan: 1 }));
    const prej = g.izvozi();
    mora(gostUkaz(g, 'naroci', g.predlogNarocila()));
    cakaj(g, 12);
    const p = g.dostavljene()[0]!;
    mora(gostUkaz(g, 'vzemi', 'desna', p.id));
    mora(gostUkaz(g, 'poloti', 'desna', 'razklad.0'));
    while (g.predmet(p.id)) mora(gostUkaz(g, 'odpakiraj', p.id));
    cakaj(g, 1);
    const zdaj = g.izvozi();
    const zrcalo = uporabiSpremembe(prej, izlociSpremembe(prej, zdaj));
    expect(zrcalo).toEqual(zdaj);
    expect(podpis(zrcalo)).toBe(podpis(zdaj));
    lokalen.prejmiStanje(zrcalo, g.svet);
    expect(lokalen.tek?.jutro).toBeUndefined();
    expect([...pomnilnik.m]).toEqual(prvotno);
  });
});

describe('zastoj povezave', () => {
  const g = nova({ dan: 4 });
  const odziv = {
    tek: () => g, kot: () => 0, nastavKot() {}, sprememba() {}, dogodki() {}, opozorilo() {},
  };

  it('poln kanal ne gradi posnetkov pri 72 Hz, ob sprostitvi pošlje zadnje stanje in dogodke', () => {
    const poslji = vi.fn(() => true);
    const soba = { vloga: 'gostitelj', stanje: 'skupaj', zasedenKanal: false, poslji };
    const host = new SkupnaIgra(soba as unknown as Soba, odziv);
    const ura = vi.spyOn(performance, 'now');
    const izvozi = vi.spyOn(g, 'izvozi');
    try {
      ura.mockReturnValue(0);
      host.obPovezavi();
      soba.zasedenKanal = true;
      poslji.mockReturnValue(false);
      host.dodajDogodke([{ t: 'nov', id: 7 }]);
      for (let i = 0; i < 720; i++) {
        ura.mockReturnValue(100 + i * 1000 / 72);
        host.posodobi();
      }
      expect(izvozi).toHaveBeenCalledTimes(1);
      soba.zasedenKanal = false;
      poslji.mockReturnValue(true);
      g.pripniRecept('krof');
      ura.mockReturnValue(10300);
      host.posodobi();
      expect(poslji).toHaveBeenLastCalledWith(expect.objectContaining({
        n: 2, delta: { tek: { pripet: 'krof' } }, dogodki: [{ t: 'nov', id: 7 }],
      }));
    } finally { ura.mockRestore(); izvozi.mockRestore(); }
  });

  it('ob vrzeli v toku zahteva en posnetek in po obnovi spet zazna vrzel', () => {
    const poslji = vi.fn(() => true);
    const soba = { vloga: 'gost', stanje: 'skupaj', poslji, obPodatkih(_: object) {} };
    new SkupnaIgra(soba as unknown as Soba, odziv);
    for (let n = 2; n < 102; n++) soba.obPodatkih({ t: 'stanje', n, delta: {} });
    expect(poslji).toHaveBeenCalledTimes(1);
    soba.obPodatkih({ t: 'stanje', n: 102, vse: g.izvozi(), odgovori: [], dogodki: [], svet: 0 });
    soba.obPodatkih({ t: 'stanje', n: 104, delta: {} });
    expect(poslji).toHaveBeenCalledTimes(2);
  });
});

it('po ponovnih povezavah in zastojih ohrani enako stanje obeh igralcev', () => {
  const g = nova({ dan: 4 });
  const odziv = {
    tek: () => g, kot: () => 0, nastavKot() {}, sprememba() {}, dogodki() {}, opozorilo() {},
  };
  const tok = (vloga: Vloga) => ({
    vloga, stanje: 'skupaj', zasedenKanal: false,
    obPodatkih(_: object) {}, poslji(_: object) { return true; },
  });
  const h = tok('gostitelj'), r = tok('gost');
  const host = new SkupnaIgra(h as unknown as Soba, odziv);
  const guest = new SkupnaIgra(r as unknown as Soba, odziv);
  const vrsta: (() => void)[] = [];
  h.poslji = (x) => { vrsta.push(() => r.obPodatkih(structuredClone(x))); return true; };
  r.poslji = (x) => { vrsta.push(() => h.obPodatkih(structuredClone(x))); return true; };
  const obdelaj = () => {
    for (let i = 0; i < 10 && vrsta.length; i++) vrsta.shift()!();
    expect(vrsta).toHaveLength(0);
  };
  for (let seja = 0; seja < 10; seja++) {
    host.obPovezavi(); guest.obPovezavi(); guest.prisoten(true); obdelaj();
    for (let i = 0; i < 120; i++) {
      h.zasedenKanal = i % 20 < 5;
      g.posodobi(0.1);
      g.pripniRecept(i % 2 ? 'krof' : null);
      host.dodajDogodke(g.preberiDogodke());
      host.posodobi(true); obdelaj();
    }
    expect(guest.zrcalo.izvozi()).toEqual(g.izvozi());
    host.obPrekinitvi(); guest.obPrekinitvi();
  }
}, 30000);
