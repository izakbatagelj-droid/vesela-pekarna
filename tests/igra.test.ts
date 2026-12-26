import { describe, expect, it } from 'vitest';
import { Igra, jeVelik, NAJVEC_OKRASOV, novProfil } from '../src/core/igra';
import { Shramba } from '../src/core/shramba';
import { NAJVEC_OSEB, PRAVILA } from '../src/core/tezavnost';
import { DOSEZKI } from '../src/data/dosezki';
import { IZDELEK_IDS } from '../src/data/izdelki';
import type { GostSpec } from '../src/data/dnevi';
import { Igralec } from '../src/sim/igralec';
import { cakaj, dogodki, mora, naPladenj, nova, Pomnilnik, pripravi, zmesaj } from './pomoc';

const marica: GostSpec = { kdo: 'marica', kaj: [{ izdelek: 'krof', n: 2 }], embalaza: 'vrecka' };
const govor = (g: Igra): string[] => g.preberiDogodke().flatMap((d) => (d.t === 'govor' ? [d.besedilo] : []));

describe('prva prodaja', () => {
  for (const r of ['desna', 'leva'] as const) it(`Marici proda dva krofa (${r} roka)`, () => {
    const g = nova({ gostje: [marica] }); cakaj(g, 3);
    const k = pripravi(g, 'krof', r); expect(k).toHaveLength(4);
    naPladenj(g, k[0]!, r); g.preberiDogodke(); cakaj(g, 3);
    expect(govor(g)).toContain('Še en krof, prosim.');
    expect(g.placaj()).toEqual({ ok: false, razlog: 'Še en krof, prosim.' }); expect(g.na('prodaja.0')).toBeDefined(); expect(g.profil.kovanci).toBe(0);
    naPladenj(g, k[1]!, r); expect(g.placaj().razlog).toBe('Lahko dobim to v vrečki, prosim?');
    mora(g.vzemiEmbalazo(r, 'vrecka')); mora(g.poloti(r, 'paket.0')); const p = g.na('paket.0')!; mora(g.zapakiraj(p.id)); expect(g.vsebina(p)).toHaveLength(2);
    // paket lahko pred plačilom odpremo in popravimo
    mora(g.preklopiPaket(p.id)); expect(g.placaj().razlog).toContain('odprt'); mora(g.preklopiPaket(p.id));
    const id = g.gostPriPultu()!.narocilo!.id;
    mora(g.placaj()); const kov = g.profil.kovanci; expect(kov).toBeGreaterThanOrEqual(8);
    expect(g.placaj().ok).toBe(false); expect(g.placaj().ok).toBe(false); expect(g.profil.kovanci).toBe(kov); expect(g.tek!.placana.filter((x) => x === id)).toHaveLength(1);
    // ponovno nalaganje tik po plačilu
    const s = new Shramba(new Pomnilnik()); expect(s.pisi(1, g.izvozi()).ok).toBe(true); const b = s.beri(1); if (b.stanje !== 'ok') throw new Error();
    const h = new Igra(); h.uvozi(b.podatki); expect(h.placaj().ok).toBe(false); expect(h.profil.kovanci).toBe(kov); expect(h.na('paket.0')).toBeUndefined();
  });
  it('kruh: peka, zažgan hlebec, koš in nova peka', () => {
    const g = nova({ nacin: 'neskoncni' }); g.tek!.prihodi = [{ ob: 9999, indeks: 0 }];
    const k = pripravi(g, 'kruh'); expect(k).toHaveLength(2); const t = g.na('pekac.testo')!;
    mora(g.preklopiPecico(1, true)); mora(g.vzemi('leva', t.id)); mora(g.poloti('leva', 'pekac.pecica1')); mora(g.preklopiPecico(1, false)); g.preberiDogodke();
    cakaj(g, PRAVILA.srednja.oknoPeke + 1); const d = dogodki(g); expect(d).toContain('opozorilo'); expect(d).toContain('zazgano'); expect(g.stanjeNaprave('pecica1').stanje).toBe('zazgano');
    expect(k[0]!.stanje).toBe('zazgano'); expect(g.vzemi('leva', t.id).ok).toBe(false); mora(g.preklopiPecico(1, true)); mora(g.vzemi('leva', k[0]!.id));
    expect(g.poloti('leva', 'prodaja.0').razlog).toContain('Zažgano'); mora(g.vKos('leva')); expect(g.predmet(k[0]!.id)).toBeUndefined();
    mora(g.vzemi('leva', t.id)); mora(g.vKos('leva')); expect(g.vsebina(t)).toHaveLength(0); mora(g.poloti('leva', 'pekac.testo'));
    expect(pripravi(g, 'kruh').every((x) => x.stanje === 'peceno')).toBe(true);
  });
  it('surovega ne proda in peko lahko nadaljuje po odprtju vrat', () => {
    const g = nova({ nacin: 'neskoncni' }); g.tek!.prihodi = [{ ob: 9999, indeks: 0 }]; zmesaj(g, 'zemlja'); mora(g.vzemiIzSklede('desna')); const p = g.vRoki('desna')!; expect(jeVelik(p)).toBe(true);
    expect(g.poloti('desna', 'prodaja.0').ok).toBe(false); expect(g.poloti('desna', 'vitrina.0').ok).toBe(false); expect(g.poloti('desna', 'deska.0').ok).toBe(false); mora(g.poloti('desna', 'deska.velika'));
    for (let i = 0; i < 3; i++) mora(g.delaj(p.id, 'razdeli', { orodje: 'strgalo' })); const k = g.na('deska.0')!; expect(g.delaj(k.id, 'zarezi', { orodje: 'valjar' }).ok).toBe(false); mora(g.delaj(k.id, 'zarezi', { orodje: 'noz' }));
    const t = g.na('pekac.testo')!; mora(g.vzemi('desna', k.id)); mora(g.poloti('desna', `pekac:${t.id}/0`)); mora(g.preklopiPecico(1, true)); mora(g.vzemi('desna', t.id)); mora(g.poloti('desna', 'pekac.pecica1'));
    cakaj(g, 5); expect(k.toplota).toBe(0); mora(g.preklopiPecico(1, false)); cakaj(g, 5); mora(g.preklopiPecico(1, true)); expect(k.stanje).toBe('surovo'); expect(g.pecenost(k)).toBeCloseTo(0.5, 1); mora(g.preklopiPecico(1, false)); cakaj(g, 5.2); expect(k.stanje).toBe('peceno');
  });
});

describe('vsi recepti', () => {
  for (const i of IZDELEK_IDS) it(`${i}: od sestavin do prodaje`, () => {
    const g = nova({ nacin: 'neskoncni' }); g.tek!.seznam = [{ kdo: 'vid', kaj: [{ izdelek: i, n: 1 }], embalaza: 'brez' }]; g.tek!.prihodi = [{ ob: 0.1, indeks: 0 }]; g.tek!.gostje = [];
    const v = pripravi(g, i); expect(v.length).toBeGreaterThan(0); cakaj(g, 3); g.tek!.gostje.forEach((x) => { x.potrpljenje = x.najvec; }); naPladenj(g, v[0]!); const prej = g.profil.kovanci; mora(g.placaj()); expect(g.profil.kovanci).toBeGreaterThan(prej);
    expect(g.profil.videno.recepti).toContain(i);
  });
});

describe('naročila', () => {
  const sPladnjem = (kaj: GostSpec['kaj'], x: Partial<GostSpec> = {}): Igra => { const g = nova({ gostje: [{ kdo: 'ana', kaj, embalaza: 'brez', ...x }] }); cakaj(g, 3); return g; };
  it('odvečne in napačne izdelke zavrne, pravilne obdrži', () => {
    const g = sPladnjem([{ izdelek: 'krof', n: 1 }]); const k = pripravi(g, 'krof'); naPladenj(g, k[0]!); naPladenj(g, k[1]!);
    expect(g.placaj().razlog).toBe('En krof je odveč.'); mora(g.vzemi('desna', k[1]!.id)); mora(g.poloti('desna', 'vitrina.0'));
    const c = pripravi(g, 'caj'); naPladenj(g, c[0]!); expect(g.placaj().razlog).toBe('En čaj? Tega nisem naročila.'); expect(g.na('prodaja.0')!.id).toBe(k[0]!.id); mora(g.vzemi('desna', c[0]!.id)); mora(g.vKos('desna')); mora(g.placaj());
  });
  it('upošteva limono', () => {
    const g = sPladnjem([{ izdelek: 'caj', n: 1 }], { limona: false }); const c = pripravi(g, 'caj')[0]!; mora(g.vzemiSestavino('leva', 'limona')); mora(g.uporabiSestavino('leva', c.id)); naPladenj(g, c); expect(g.placaj().razlog).toBe('Čaj sem naročila brez limone.');
  });
  it('preveri torto po željah in embalaži', () => {
    const g = sPladnjem([{ izdelek: 'torta', n: 1 }], { kdo: 'pika', embalaza: 'skatla', torta: { krema: 'roza', jagode: 3, svecke: 4 }, dogodek: 'rojstniDan' });
    const t = pripravi(g, 'torta')[0]!; g.tek!.gostje[0]!.potrpljenje = g.tek!.gostje[0]!.najvec; naPladenj(g, t); expect(g.placaj().razlog).toBe('Na torti bi rada rožnato kremo.');
    mora(g.vzemi('desna', t.id)); mora(g.poloti('desna', 'stojalo.0')); mora(g.okrasi(t.id, { v: 'krema', kot: 0, r: 0.5, b: 'roza' })); for (let i = 0; i < 3; i++) mora(g.okrasi(t.id, { v: 'jagoda', kot: i, r: 0.4 })); for (let i = 0; i < 2; i++) { mora(g.vzemiOkras('leva', 'svecka')); mora(g.okrasi(t.id, { v: 'svecka', kot: i, r: 0.2 }, 'leva')); }
    naPladenj(g, t); expect(g.placaj().razlog).toBe('Na torti manjkata dve svečki.'); mora(g.vzemi('desna', t.id)); mora(g.poloti('desna', 'stojalo.0')); for (let i = 0; i < 2; i++) mora(g.okrasi(t.id, { v: 'svecka', kot: i, r: 0.1 }));
    naPladenj(g, t); mora(g.vzemiEmbalazo('desna', 'vrecka')); mora(g.poloti('desna', 'paket.0')); expect(g.zapakiraj(g.na('paket.0')!.id).ok).toBe(false); mora(g.vzemi('desna', g.na('paket.0')!.id)); mora(g.vKos('desna'));
    mora(g.vzemiEmbalazo('desna', 'skatla')); mora(g.poloti('desna', 'paket.0')); mora(g.zapakiraj(g.na('paket.0')!.id)); g.preberiDogodke(); mora(g.placaj()); expect(dogodki(g)).toContain('posebno'); expect(g.profil.dosezki).toContain('pika');
  });
  it('Brin naroči v treh krogih, vsak se plača enkrat', () => {
    const g = sPladnjem([{ izdelek: 'burek', n: 1 }], { kdo: 'brin', dogodek: 'brin', krogov: 3 }); const poln = (): void => { g.tek!.gostje[0]!.potrpljenje = g.tek!.gostje[0]!.najvec; };
    const b = pripravi(g, 'burek'); mora(g.vzemi('leva', b[1]!.id)); mora(g.poloti('leva', 'vitrina.0')); poln(); naPladenj(g, b[0]!); mora(g.placaj()); expect(g.placaj().ok).toBe(false); cakaj(g, 3); expect(g.gostPriPultu()!.narocilo!.vrstice).toEqual([{ izdelek: 'zemlja', n: 3 }]);
    const z = pripravi(g, 'zemlja'); poln(); z.slice(0, 3).forEach((x) => naPladenj(g, x)); mora(g.placaj()); cakaj(g, 3); const k = pripravi(g, 'krof'); poln(); naPladenj(g, b[1]!); naPladenj(g, k[0]!); naPladenj(g, k[1]!); mora(g.placaj()); expect(g.tek!.stat.dogodki).toContain('brin'); expect(g.tek!.placana).toHaveLength(3); expect(new Set(g.tek!.placana).size).toBe(3);
  });
  it('šolska skupina zahteva več paketov in ostane v meji vrste', () => {
    const g = nova({ gostje: [{ kdo: 'maja', kaj: [{ izdelek: 'zemlja', n: 3 }], embalaza: 'vrecka', paketov: 3, dogodek: 'sola', spremstvo: ['nika', 'tim', 'ela'] }, marica, { kdo: 'vid', kaj: [{ izdelek: 'krof', n: 1 }], embalaza: 'brez' }, { kdo: 'ana', kaj: [{ izdelek: 'krof', n: 1 }], embalaza: 'brez' }] });
    cakaj(g, 4); expect(g.tek!.gostje.length).toBe(NAJVEC_OSEB); const z = pripravi(g, 'zemlja');
    for (let i = 0; i < 2; i++) { mora(g.vzemiEmbalazo('desna', 'vrecka')); mora(g.poloti('desna', `paket.${i}`)); mora(g.vzemi('desna', z[i]!.id)); mora(g.poloti('desna', `paket:${g.na(`paket.${i}`)!.id}/0`)); }
    mora(g.vzemi('desna', z[2]!.id)); mora(g.poloti('desna', `paket:${g.na('paket.1')!.id}/1`)); mora(g.preklopiPaket(g.na('paket.0')!.id)); mora(g.preklopiPaket(g.na('paket.1')!.id)); expect(g.placaj().razlog).toBe('Manjka še en paket, prosim.');
    mora(g.preklopiPaket(g.na('paket.1')!.id)); mora(g.vzemiEmbalazo('desna', 'vrecka')); mora(g.poloti('desna', 'paket.2')); mora(g.vzemi('desna', z[2]!.id)); mora(g.poloti('desna', `paket:${g.na('paket.2')!.id}/0`)); mora(g.preklopiPaket(g.na('paket.1')!.id)); mora(g.preklopiPaket(g.na('paket.2')!.id)); mora(g.placaj());
    expect(g.profil.dosezki).toContain('maja'); cakaj(g, 4); expect(g.tek!.gostje.some((x) => ['nika', 'tim', 'ela', 'maja'].includes(x.kdo))).toBe(false);
  });
  it('ob odhodu gosta počisti naročilo in sprosti izdelke', () => {
    const g = sPladnjem([{ izdelek: 'krof', n: 2 }], { embalaza: 'vrecka' }); const k = pripravi(g, 'krof'); naPladenj(g, k[0]!); mora(g.vzemiEmbalazo('leva', 'vrecka')); mora(g.poloti('leva', 'paket.0')); mora(g.zapakiraj(g.na('paket.0')!.id)); naPladenj(g, k[1]!);
    g.tek!.gostje[0]!.potrpljenje = 0.05; g.posodobi(0.2); expect(g.gostPriPultu()).toBeNull(); expect(g.na('paket.0')!.odprt).toBe(true); mora(g.vzemi('desna', k[0]!.id)); expect(g.na('prodaja.0')!.id).toBe(k[1]!.id); expect(g.placaj().ok).toBe(false); cakaj(g, 3); expect(g.tek!.gostje).toHaveLength(0);
  });
  it('kritik oceni po pokušini', () => {
    const g = sPladnjem([{ izdelek: 'rogljicek', n: 1 }], { kdo: 'oskar', dogodek: 'kritik' }); const k = pripravi(g, 'rogljicek'); g.tek!.gostje[0]!.potrpljenje = 100; naPladenj(g, k[0]!); mora(g.placaj()); g.preberiDogodke(); cakaj(g, 5); expect(govor(g).some((x) => /Ocena: [45] od 5/.test(x))).toBe(true); expect(g.profil.dosezki).toContain('oskar');
  });
  it('Marica se spomni prejšnjega obiska', () => {
    const g = nova({ gostje: [{ ...marica, dogodek: 'spomin' }], profil: { spomin: { marica: { obiskov: 1, zadnji: 'zemlja', zadovoljen: true } } } }); cakaj(g, 3); const d = g.preberiDogodke().find((x) => x.t === 'priPultu'); expect(d).toMatchObject({ besedilo: 'Zadnjič je bila žemlja odlična! Prosim za dva krofa.' });
  });
});

describe('predmeti in čas', () => {
  it('predmet ima eno mesto; predaja med rokama ne podvoji lastništva', () => {
    const g = nova(); const v = g.tek!.predmeti.find((p) => p.ref === 'valjar')!; mora(g.vzemi('leva', v.id)); mora(g.vzemi('desna', v.id)); expect(g.vRoki('leva')).toBeUndefined(); expect(g.vRoki('desna')!.id).toBe(v.id); expect(g.vzemiSestavino('desna', 'moka').ok).toBe(false);
    const m = g.tek!.predmeti.map((p) => p.mesto); expect(new Set(m).size).toBe(m.length);
  });
  it('s tal se vrne po dveh sekundah, prijem prekliče vrnitev', () => {
    const g = nova(); const v = g.tek!.predmeti.find((p) => p.ref === 'valjar')!, dom = v.mesto; mora(g.vzemi('leva', v.id)); mora(g.spusti('leva', [1, 0, 1])); g.posodobi(1.9); expect(v.mesto).toBe('tla'); mora(g.vzemi('desna', v.id)); cakaj(g, 3); expect(v.mesto).toBe('roka.desna');
    mora(g.spusti('desna')); g.premor = true; g.posodobi(5); expect(v.mesto).toBe('tla'); g.premor = false; g.posodobi(2.1); expect(v.mesto).toBe(dom);
  });
  it('če je prejšnje mesto zasedeno, najde rezervno; koš ne vrača', () => {
    const g = nova(); const k = pripravi(g, 'krof'); mora(g.vzemi('desna', k[0]!.id)); mora(g.poloti('desna', 'vitrina.0')); mora(g.vzemi('desna', k[0]!.id)); mora(g.vzemi('leva', k[1]!.id)); mora(g.poloti('leva', 'vitrina.0')); mora(g.spusti('desna')); cakaj(g, 2.5); expect(k[0]!.mesto).not.toBe('tla'); expect(k[0]!.mesto).not.toBe('vitrina.0');
    mora(g.vzemi('desna', k[2]!.id)); mora(g.vKos('desna')); cakaj(g, 5); expect(g.predmet(k[2]!.id)).toBeUndefined(); expect(g.vKos('desna').ok).toBe(false);
  });
  it('sestavina s tal gre nazaj v posodo', () => { const g = nova(); mora(g.vzemiSestavino('desna', 'moka')); const id = g.vRoki('desna')!.id; mora(g.spusti('desna')); cakaj(g, 2.5); expect(g.predmet(id)).toBeUndefined(); });
  it('premor ustavi uro, peko in potrpljenje brez preskoka', () => {
    const g = nova({ gostje: [marica] }); cakaj(g, 3); const p = g.tek!.gostje[0]!.potrpljenje, c = g.tek!.cas; g.premor = true; cakaj(g, 100); expect(g.tek!.cas).toBe(c); expect(g.tek!.gostje[0]!.potrpljenje).toBe(p); g.premor = false; g.posodobi(0.1); expect(g.tek!.cas).toBeCloseTo(c + 0.1, 5);
  });
  it('popravi zadnjo sestavino in ne sprejme nemogoče mešanice', () => {
    const g = nova(); mora(g.vzemiSestavino('desna', 'moka')); mora(g.dodajVSkledo('desna')); mora(g.vzemiSestavino('desna', 'voda')); mora(g.dodajVSkledo('desna')); expect(g.zazeniMesalnik().ok).toBe(false); mora(g.odvzemiZadnjo()); expect(g.skleda.vsebina).toEqual(['moka']); for (let i = 0; i < 1; i++) { mora(g.vzemiSestavino('desna', 'moka')); mora(g.dodajVSkledo('desna')); } mora(g.vzemiSestavino('desna', 'moka')); expect(g.dodajVSkledo('desna').ok).toBe(false); expect(g.vRoki('desna')).toBeDefined();
  });
  it('okrasi: omejitev, razveljavitev, ohranitev', () => {
    const g = nova(); const t = pripravi(g, 'torta')[0]!; while (t.okrasi!.length < NAJVEC_OKRASOV) mora(g.okrasi(t.id, { v: 'posip', kot: 1, r: 0.3 })); expect(g.okrasi(t.id, { v: 'posip', kot: 1, r: 0.3 }).ok).toBe(false); mora(g.razveljaviOkras(t.id)); expect(t.okrasi).toHaveLength(NAJVEC_OKRASOV - 1); const h = new Igra(); h.uvozi(g.izvozi()); expect(h.predmet(t.id)!.okrasi).toEqual(t.okrasi); while (t.okrasi!.length > 1) mora(g.razveljaviOkras(t.id)); expect(g.lahkoNa(t, 'prodaja.0').ok).toBe(false);
  });
});

describe('trgovina in robot', () => {
  it('premalo kovancev, dvojni nakup, najvišja stopnja, zaklep', () => {
    const g = new Igra({ ...novProfil(), dan: 30, kovanci: 100 }); expect(g.kupi('robot').razlog).toBe('Manjka še 80 kovancev.'); mora(g.kupi('pecica', 0)); expect(g.kupi('pecica', 0).ok).toBe(false); expect(g.profil.kovanci).toBe(10); g.profil.kovanci = 999; mora(g.kupi('pecica', 1)); expect(g.kupi('pecica').razlog).toContain('Najvišja'); expect(g.profil.dosezki).toContain('nadgradnja');
    expect(new Igra({ ...novProfil(), kovanci: 999 }).kupi('robot').razlog).toBe('Odklene se 7. dan.');
  });
  it('nadgradnje učinkujejo tudi po ponovnem zagonu', () => {
    const g = nova({ profil: { kovanci: 2000 } }); mora(g.kupi('pecica')); mora(g.kupi('mesalnik')); mora(g.kupi('vitrina')); mora(g.kupi('robot')); const h = new Igra(); h.uvozi(g.izvozi());
    for (const x of [g, h]) { expect(x.stPecic()).toBe(2); expect(x.mestVitrine()).toBe(18); expect(x.tek!.predmeti.filter((p) => p.v === 'pekac')).toHaveLength(3); expect(x.mestoObstaja('pekac.pecica2')).toBe(true); expect(x.mestoObstaja('vitrina.17')).toBe(true); expect(x.mestoObstaja('vitrina.18')).toBe(false); mora(x.preklopiPecico(2, true)); expect(x.preklopiPecico(3).ok).toBe(false); }
    zmesajHitro(h); expect(h.tek!.mesalnik.skupaj).toBeCloseTo(4 * 0.6);
  });
  it('Drobtinček odnese pekač, pri polni vitrini počaka', () => {
    const g = nova({ profil: { nadgradnje: { pecica: 0, mesalnik: 0, vitrina: 0, robot: 1 } } }); const z = pripravi(g, 'zemlja'), t = g.na('pekac.testo')!; for (let i = 0; i < 10; i++) g.tek!.predmeti.length; mora(g.robotOdnesi()); expect(g.robotOdnesi().ok).toBe(false); expect(g.vzemi('desna', t.id).ok).toBe(false); cakaj(g, 9); expect(z.every((x) => x.mesto.startsWith('vitrina.'))).toBe(true); expect(g.tek!.robot.stanje).toBe('miruje'); expect(t.mesto).toBe('pekac.testo');
    pripravi(g, 'zemlja'); mora(g.robotOdnesi()); cakaj(g, 9); pripravi(g, 'zemlja'); mora(g.robotOdnesi()); cakaj(g, 9); pripravi(g, 'zemlja'); g.preberiDogodke(); mora(g.robotOdnesi()); cakaj(g, 9); expect(g.tek!.robot.stanje).toBe('caka'); expect(g.preberiDogodke().some((d) => d.t === 'robot' && d.besedilo.includes('polna'))).toBe(true);
    for (let i = 0; i < 4; i++) { mora(g.vzemi('desna', z[i]!.id)); mora(g.vKos('desna')); } cakaj(g, 6); expect(g.tek!.robot.stanje).toBe('miruje');
  });
  it('videz: nakup enkrat, menjava brez stroška', () => { const g = new Igra({ ...novProfil(), kovanci: 40 }); mora(g.izberiVidez('stene', 1)); expect(g.profil.kovanci).toBe(10); mora(g.izberiVidez('stene', 0)); mora(g.izberiVidez('stene', 1)); expect(g.profil.kovanci).toBe(10); expect(g.izberiVidez('tla', 3).ok).toBe(false); });
});
const zmesajHitro = (g: Igra): void => { for (const s of ['moka', 'voda', 'kvas', 'sol'] as const) { mora(g.vzemiSestavino('desna', s)); mora(g.dodajVSkledo('desna')); } mora(g.zazeniMesalnik()); };

describe('načini in napredek', () => {
  it('brez časa: gostje čakajo, peka se ustavi pri idealnem', () => {
    const g = nova({ nacin: 'brezCasa', dan: 2 }); cakaj(g, 40); const p = g.tek!.gostje[0]!; const pr = p.potrpljenje; const k = pripravi(g, 'kruh'), t = g.na('pekac.testo')!; mora(g.preklopiPecico(1, true)); mora(g.vzemi('leva', t.id)); mora(g.poloti('leva', 'pekac.pecica1')); mora(g.preklopiPecico(1, false)); cakaj(g, 600); expect(k[0]!.stanje).toBe('peceno'); expect(k[0]!.kakovost).toBe(1); expect(p.potrpljenje).toBe(pr); expect(g.tek!.stat.odslo).toBe(0); expect(g.tek!.koncan).toBe(false);
  });
  it('prosto pečenje ne spreminja napredka zgodbe in ima vse recepte', () => {
    const g = nova({ nacin: 'prosto', dan: 1 }); expect(g.odklenjeni()).toHaveLength(19); expect(g.stPecic()).toBe(3); const z = structuredClone(g.profil.zvezdice), k = g.profil.kovanci; pripravi(g, 'torta'); cakaj(g, 300); expect(g.tek!.gostje).toHaveLength(0); g.pocisti(); expect(g.tek!.predmeti.some((p) => p.v === 'kos')).toBe(false); mora(g.zakljuciDan()); expect(g.profil.zvezdice).toEqual(z); expect(g.profil.kovanci).toBe(k); expect(g.profil.dan).toBe(1); expect(g.izvozi().tek).toBeNull();
  });
  it('neskončni dan: težji valovi, zaključek in rekord', () => {
    const g = nova({ nacin: 'neskoncni', dan: 8 }); expect(g.tek!.seznam.length).toBe(3); const ig = new Igralec(g); while (g.tek!.val < 4 && !g.tek!.koncan) ig.poteza(); expect(g.tek!.val).toBe(4); expect(g.tek!.seznam.length).toBeGreaterThan(12); mora(g.zakljuciDan()); expect(g.zakljuciDan().ok).toBe(false); expect(g.profil.rekordi.neskoncni!.val).toBe(3); expect(g.profil.zvezdice.every((x) => x === 0)).toBe(true);
  });
  it('težavnost spremeni pravila', () => { const a = PRAVILA.lahka, b = PRAVILA.srednja, c = PRAVILA.tezka; for (const k of ['potrpljenje', 'razmik', 'oknoPeke'] as const) { expect(a[k]).toBeGreaterThan(b[k]); expect(b[k]).toBeGreaterThan(c[k]); } expect(c.dodatnih).toBeGreaterThan(a.dodatnih); expect(a.namigPo).toBeLessThan(c.namigPo); });
  it('neuspeh ne odklene dneva, ponovitev ohrani najboljši rezultat', () => {
    const g = nova({ dan: 1 }); cakaj(g, 3000); expect(g.tek!.koncan).toBe(true); expect(g.profil.dan).toBe(1); expect(g.zacniDan({ nacin: 'zgodba', dan: 2 }).ok).toBe(false); mora(g.zacniDan({ nacin: 'zgodba', dan: 1 })); new Igralec(g).odigraj(); expect(g.profil.zvezdice[0]).toBe(3); expect(g.profil.dan).toBe(2); const k = g.profil.kovanci; mora(g.zacniDan({ nacin: 'zgodba', dan: 1 })); cakaj(g, 3000); expect(g.profil.zvezdice[0]).toBe(3); expect(g.profil.kovanci).toBe(k);
  });
  it('vsak dosežek se sproži natanko enkrat', () => {
    for (const d of DOSEZKI) { const g = nova({ nacin: 'neskoncni' }); g.preberiDogodke(); if (d.cilj > 1) { g.stej(d.stevec, d.cilj - 1); expect(g.profil.dosezki, d.id).not.toContain(d.id); } g.stej(d.stevec, 1); g.stej(d.stevec, 1); expect(g.preberiDogodke().filter((e) => e.t === 'dosezek' && e.id === d.id), d.id).toHaveLength(1); }
  });
  it('mini igra zapiše rekord in dosežke, ne pa dneva', () => { const g = nova({ dan: 3 }); const t = structuredClone(g.tek); g.zapisiMini('spomin', { tocke: 50, uspeh: true, zvezdice: 3, mirna: false }); g.zapisiMini('spomin', { tocke: 20, uspeh: false, zvezdice: 0, mirna: false }); expect(g.profil.rekordi.mini.spomin).toBe(50); expect(g.profil.dosezki).toEqual(expect.arrayContaining(['mini-1', 'mini-3', 'mini-spomin'])); expect(g.tek).toEqual(t); });
});

describe('testo se ne izgubi', () => {
  it('testo in porcija mase gresta nazaj v skledo, načet kos na prosto mesto', () => {
    const g = nova({ nacin: 'neskoncni' }); g.tek!.prihodi = [{ ob: 9999, indeks: 0 }]; zmesaj(g, 'zemlja'); mora(g.vzemiIzSklede('desna')); g.varnoOdlozi('desna'); expect(g.skleda.zmes).toEqual({ izdelek: 'zemlja', porcij: 4 });
    mora(g.vzemiIzSklede('desna')); mora(g.vzemiSestavino('leva', 'moka')); mora(g.dodajVSkledo('leva')); const id = g.vRoki('desna')!.id; mora(g.spusti('desna')); cakaj(g, 2.5); expect(g.predmet(id)!.mesto).toBe('deska.velika');
    const h = nova({ nacin: 'neskoncni' }); h.tek!.prihodi = [{ ob: 9999, indeks: 0 }]; zmesaj(h, 'mafin'); mora(h.vzemiIzSklede('desna')); expect(h.skleda.zmes!.porcij).toBe(3); h.varnoOdlozi('desna'); expect(h.skleda.zmes!.porcij).toBe(4);
  });
});
