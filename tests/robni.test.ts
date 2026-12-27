import { describe, expect, it, vi } from 'vitest';
import { Igra } from '../src/core/igra';
import type { GostSpec } from '../src/data/dnevi';
import { NAJVEC_KEPIC, Okrasevanje, TORTA } from '../src/minigre/pravila/okrasevanje';
import type { Roka } from '../src/minigre/pravila/skupno';
import { cakaj, mora, naPladenj, nova, pripravi, zmesaj } from './pomoc';

const gost = (kdo: GostSpec['kdo'], ...kaj: GostSpec['kaj']): GostSpec => ({ kdo, kaj, embalaza: 'brez' });

describe('namig vedno pokaže izvedljivo potezo', () => {
  it('palačinke po prvi strani ne pošlje iz ponve, ampak jo da obrniti, namazati in prepogniti', () => {
    const g = nova({ nacin: 'prosto' }); zmesaj(g, 'palacinka'); mora(g.vzemiIzSklede('leva')); mora(g.poloti('leva', 'ponev.0')); cakaj(g, 5.5); const p = g.na('ponev.0')!;
    expect(g.naslednjaPoteza()).toMatchObject({ besedilo: 'Obrni palačinko z lopatko.', postaja: 'stedilnik' }); mora(g.delaj(p.id, 'obrni', { orodje: 'lopatka' })); cakaj(g, 4.5);
    expect(g.naslednjaPoteza().besedilo).toBe('Namaži marmelado.'); mora(g.delaj(p.id, 'namazi', { sestavina: 'marmelada' })); expect(g.naslednjaPoteza().besedilo).toBe('Palačinko prepogni.'); mora(g.delaj(p.id, 'prepogni')); expect(g.naslednjaPoteza().besedilo).toContain('Vzemi iz naprave');
  });
  it('v skledi s sestavinami za drug recept ne svetuje mešalnika, ki bi ga pravila zavrnila', () => {
    const g = nova({ gostje: [gost('vid', { izdelek: 'kruh', n: 1 })] }); cakaj(g, 3); mora(g.vzemiSestavino('leva', 'moka')); mora(g.dodajVSkledo('leva')); mora(g.vzemiSestavino('leva', 'jajce')); mora(g.dodajVSkledo('leva'));
    const n = g.naslednjaPoteza(); expect(g.zazeniMesalnik().ok).toBe(false); expect(n.besedilo).not.toContain('Zaženi'); expect(n).toMatchObject({ postaja: 'mesanje' }); expect(n.besedilo).toContain('drug recept');
    mora(g.odvzemiZadnjo()); expect(g.naslednjaPoteza().besedilo).toBe('Za dva kruha dodaj v skledo: 1× moka, 1× voda, 1× kvas, 1× sol.');
  });
  it('za sendvič brez žemlje najprej vodi skozi peko žemlje', () => {
    const g = nova({ gostje: [gost('vid', { izdelek: 'sendvic', n: 1 })] }); cakaj(g, 3); expect(g.naslednjaPoteza()).toMatchObject({ postaja: 'mesanje', recept: 'zemlja' });
    pripravi(g, 'zemlja'); expect(g.naslednjaPoteza().besedilo).toContain('prereži');
  });
  it('gost pri pultu ima prednost: pripravljen izdelek gre na pladenj, čeprav drugi v vrsti še čaka na peko', () => {
    const g = nova({ gostje: [gost('vid', { izdelek: 'zemlja', n: 1 }), gost('nika', { izdelek: 'kruh', n: 1 })] }); g.tek!.prihodi.forEach((p) => { p.ob = 1e6; }); pripravi(g, 'zemlja'); g.tek!.prihodi.forEach((p) => { p.ob = 0; }); cakaj(g, 4);
    expect(g.potrebe().map((x) => x.izdelek)).toEqual(['kruh']); expect(g.naslednjaPoteza()).toMatchObject({ besedilo: 'Izdelek je pripravljen. Položi ga na pladenj.', postaja: 'prodaja' });
  });
  it('odvečen kos na pladnju pove, ne pošlje pa nazaj k peki', () => {
    const g = nova({ gostje: [gost('vid', { izdelek: 'zemlja', n: 1 })] }); g.tek!.prihodi[0]!.ob = 1e6; const z = pripravi(g, 'zemlja'); g.tek!.prihodi[0]!.ob = 0; cakaj(g, 3); naPladenj(g, z[0]!); naPladenj(g, z[1]!);
    expect(g.naslednjaPoteza()).toMatchObject({ besedilo: 'Gost pravi: »Ena žemlja je odveč.« Odvečno vzemi s pladnja.', postaja: 'prodaja' });
  });
});

describe('predmeti se ne izgubijo', () => {
  it('poln paket iz roke po padcu ali izgubi sledenja obdrži vsebino', () => {
    for (const kako of ['spusti', 'varnoOdlozi'] as const) {
      const g = nova({ nacin: 'prosto' }), z = pripravi(g, 'zemlja'); mora(g.vzemiEmbalazo('leva', 'vrecka')); const p = g.vRoki('leva')!; mora(g.vzemi('desna', z[0]!.id)); mora(g.poloti('desna', `paket:${p.id}/0`));
      g[kako]('leva'); cakaj(g, 3); expect(g.predmet(p.id)?.mesto, kako).toBe('paket.0'); expect(g.vsebina(p).map((x) => x.id)).toEqual([z[0]!.id]);
    }
    const g = nova({ nacin: 'prosto' }); mora(g.vzemiEmbalazo('leva', 'vrecka')); const id = g.vRoki('leva')!.id; g.varnoOdlozi('leva'); expect(g.predmet(id)).toBeUndefined();
  });
});

describe('mini igra okraševanje', () => {
  it('ko zmanjka kreme, gumb Končaj vedno zaključi torto', () => {
    const o = new Okrasevanje(); o.zacni({ mirna: true, tezavnost: 'srednja', seme: 3 }); const roka = (): Roka => ({ p: { x: 0, y: 1, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, sprozilec: false, sprozilecPritisk: false, prijem: false, prijemPritisk: false, prijemSpust: false, veljavna: true });
    const l = roka(), d = roka(); o.kepice = Array.from({ length: NAJVEC_KEPIC }, () => ({ x: TORTA.r, z: 0, barva: 'desna' as const })); o.posodobi(0.02, l, d); expect(o.sporocilo).toContain('Pritisni Končaj');
    d.p = { ...o.gumba[1]!.na }; d.sprozilecPritisk = true; o.posodobi(0.02, l, d); expect(o.ocene).toHaveLength(1);
  });
});

describe('vstopna stran', () => {
  it('spodletel ogled pokaže napako in dovoli nov poskus', async () => {
    const stanja: { vrsta: string; koda?: string }[] = [], skrito: boolean[] = []; let dejanja!: { predogled(): void }, poskus = 0;
    vi.doMock('../src/stran', () => ({ ustvariStran: (_k: unknown, d: typeof dejanja) => { dejanja = d; return { stanje: (s: never) => stanja.push(s), skrij: (b: boolean) => skrito.push(b), opozorilo: () => undefined }; } }));
    vi.doMock('../src/view/kit/pisave', () => ({ naloziPisave: () => (++poskus === 1 ? Promise.reject(new Error('ni omrežja')) : Promise.resolve()) }));
    vi.doMock('../src/vr/aplikacija', () => ({ Aplikacija: { ustvari: () => Promise.resolve({ world: {} }) } }));
    vi.stubGlobal('location', { search: '' }); vi.stubGlobal('window', { isSecureContext: true }); vi.stubGlobal('navigator', {}); vi.stubGlobal('document', { getElementById: () => ({}), body: { classList: { add: () => undefined } } }); const tiho = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const zavrnitve: unknown[] = [], ujemi = (e: unknown): void => { zavrnitve.push(e); }; process.on('unhandledRejection', ujemi);
    try {
      await import('../src/main'); await new Promise((r) => setTimeout(r, 5)); expect(stanja.at(-1)).toEqual({ vrsta: 'napaka', koda: 'nepodprto' });
      dejanja.predogled(); await new Promise((r) => setTimeout(r, 20)); expect(zavrnitve).toEqual([]); expect(stanja.at(-1)).toEqual({ vrsta: 'napaka', koda: 'splosno' }); expect(skrito).toEqual([]);
      dejanja.predogled(); await vi.waitFor(() => expect(skrito).toEqual([true]));
    } finally { process.off('unhandledRejection', ujemi); tiho.mockRestore(); vi.unstubAllGlobals(); vi.doUnmock('../src/stran'); vi.doUnmock('../src/view/kit/pisave'); vi.doUnmock('../src/vr/aplikacija'); }
  });
});

describe('ura brez dodeljevanja', () => {
  it('stanje naprave vsake naprave ostane svoje, vsebina pa svež seznam', () => {
    const g: Igra = nova({ nacin: 'prosto' }); const a = g.stanjeNaprave('pecica1'), b = g.stanjeNaprave('ponev'); zmesaj(g, 'palacinka'); mora(g.vzemiIzSklede('leva')); mora(g.poloti('leva', 'ponev.0')); cakaj(g, 1);
    const c = g.stanjeNaprave('ponev'); expect(c.stanje).toBe('pece'); expect(g.stanjeNaprave('pecica1').stanje).toBe('prazno'); expect(c.stanje).toBe('pece'); expect(a).not.toBe(b);
    const t = g.tek!.predmeti.find((p) => p.v === 'pekac')!; g.vsebina(t).push(t); expect(g.vsebina(t)).toHaveLength(0);
  });
});
