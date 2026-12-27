import { InstancedMesh, Mesh, type BufferGeometry } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { Lovljenje } from '../src/minigre/pravila/lovljenje';
import { Okrasevanje, STOJALO, TORTA } from '../src/minigre/pravila/okrasevanje';
import { MESTA_PECIC, Pecice } from '../src/minigre/pravila/pecice';
import { DESKA, OBLIKE, Presta } from '../src/minigre/pravila/presta';
import { MESTA, NABOR, Spomin } from '../src/minigre/pravila/spomin';
import { sklon, zvezdiceZa, type MiniDogodek, type MiniId, type MiniZacetek, type RokaIme, type Tezavnost } from '../src/minigre/pravila/skupno';
import { UCINKI } from '../src/view/zvok/ucinki';
import { RobotRoka, ustvariRobota, type Nacin, type Vsa } from './pomoc/minigreRoboti';

const TEZ: Tezavnost[] = ['lahka', 'srednja', 'tezka'];
const IGRE: Record<MiniId, () => Vsa> = { lovljenje: () => new Lovljenje(), okrasevanje: () => new Okrasevanje(), presta: () => new Presta(), spomin: () => new Spomin(), pecice: () => new Pecice() };
const IDS = Object.keys(IGRE) as MiniId[];
const DT = 1 / 72;
const Z = (o: Partial<MiniZacetek> = {}): MiniZacetek => ({ mirna: false, tezavnost: 'srednja', seme: 5, ...o });

function igraj(g: Vsa, nacin: Nacin, glavna: RokaIme = 'desna', najvec = 90, dt = DT): { t: number; d: MiniDogodek[] } {
  const b = ustvariRobota(g, nacin, glavna), d: MiniDogodek[] = []; let t = 0;
  while (g.faza === 'igra' && t < najvec) { b.korak(dt); g.posodobi(dt, b.leva, b.desna); d.push(...g.dogodki.splice(0)); t += dt; }
  return { t, d };
}

describe.each(IDS)('mini igra %s', (id) => {
  it.each(TEZ)('uspešen potek na stopnji %s, z vsako roko posebej in pri različnih semenih', (tezavnost) => {
    for (const seme of [1, 2, 3, 77]) for (const roka of ['leva', 'desna'] as const) {
      const g = IGRE[id](); g.zacni(Z({ tezavnost, seme })); const { t, d } = igraj(g, 'dober', roka);
      expect(g.faza).toBe('konec'); expect(g.rezultat, `${seme} ${roka}`).toMatchObject({ uspeh: true, zvezdice: 3 }); expect(t).toBeLessThan(75);
      expect(g.rezultat!.tocke).toBeLessThanOrEqual(g.rezultat!.najvec); expect(g.rezultat!.povzetek.length).toBeGreaterThan(8);
      expect(d.some((q) => q.vrsta === 'zvok' && q.id === 'uspeh')).toBe(true); expect(d.some((q) => q.vrsta === 'tresljaj' && q.roka === roka)).toBe(true);
      for (const q of d) if (q.vrsta === 'zvok') expect(UCINKI, q.id).toHaveProperty(q.id);
    }
  });
  it.each(TEZ)('neuspešen potek na stopnji %s', (tezavnost) => {
    for (const nacin of ['slab', 'miren'] as const) {
      const g = IGRE[id](); g.zacni(Z({ tezavnost })); expect(g.cas).toBeGreaterThanOrEqual(45); expect(g.cas).toBeLessThanOrEqual(75);
      igraj(g, nacin); expect(g.faza).toBe('konec'); expect(g.rezultat).toMatchObject({ uspeh: false, zvezdice: 0 });
    }
  });
  it('mirna vaja nima ure in ne odšteva', () => {
    const g = IGRE[id](); g.zacni(Z({ mirna: true })); expect(g.cas).toBe(Infinity);
    igraj(g, 'miren', 'desna', 200); expect(g.faza).toBe('igra'); expect(g.cas).toBe(Infinity);
    let prej = g.tocke; const b = ustvariRobota(g, 'slab');
    for (let i = 0; i < 40 / DT && g.faza === 'igra'; i++) { b.korak(DT); g.posodobi(DT, b.leva, b.desna); expect(g.tocke).toBeGreaterThanOrEqual(prej); prej = g.tocke; }
    const h = IGRE[id](); h.zacni(Z({ mirna: true })); igraj(h, 'dober', 'leva', 200); expect(h.rezultat).toMatchObject({ zvezdice: 3 });
  });
  it('je deterministična', () => {
    const posnetek = (seme: number): string => { const g = IGRE[id](); g.zacni(Z({ seme, tezavnost: 'tezka' })); const { d, t } = igraj(g, 'dober'); return JSON.stringify([g.rezultat, t, d]); };
    expect(posnetek(9)).toBe(posnetek(9)); expect(new Set([1, 2, 3, 4, 5, 6].map(posnetek)).size).toBeGreaterThan(1);
  });
  it('predčasni zaključek da en sam rezultat in ponovitev začne na novo', () => {
    const g = IGRE[id](); expect(g.faza).toBe('pripravljena'); g.koncaj(); expect(g.rezultat).toBeNull();
    g.zacni(Z()); igraj(g, 'dober', 'desna', 12); expect(g.faza).toBe('igra'); const tocke = g.tocke; g.koncaj();
    expect(g.faza).toBe('konec'); expect(g.drzi).toEqual({ leva: false, desna: false }); expect(g.rezultat!.tocke).toBe(tocke);
    const r = g.rezultat, n = g.dogodki.length; g.koncaj(); g.posodobi(DT, new RobotRoka(0), new RobotRoka(0)); expect(g.rezultat).toBe(r); expect(g.dogodki.length).toBe(n);
    g.zacni(Z()); expect(g).toMatchObject({ faza: 'igra', tocke: 0, rezultat: null }); igraj(g, 'dober'); expect(g.rezultat!.zvezdice).toBe(3);
  });
  it('izguba sledenja roke varno odloži predmet, neveljaven čas ne pokvari ure', () => {
    const g = IGRE[id](); g.zacni(Z()); const b = ustvariRobota(g, 'dober');
    for (let i = 0; i < 20 / DT && !g.drzi.desna; i++) { b.korak(DT); g.posodobi(DT, b.leva, b.desna); }
    expect(g.drzi.desna).toBe(true); b.desna.veljavna = false; g.posodobi(DT, b.leva, b.desna); expect(g.drzi.desna).toBe(false);
    const c = g.cas; g.posodobi(NaN, b.leva, b.desna); g.posodobi(-5, b.leva, b.desna); expect(g.cas).toBe(c);
    g.posodobi(30, b.leva, b.desna); expect(g.cas).toBeGreaterThan(c - 0.11); // po premoru ni preskoka
  });
  it('potek ni odvisen od hitrosti sličic', () => { for (const dt of [1 / 30, 1 / 120]) { const g = IGRE[id](); g.zacni(Z()); igraj(g, 'dober', 'desna', 90, dt); expect(g.rezultat!.zvezdice).toBe(3); } });
});

/** Roka na mestu, ki v tej sličici pritisne prijem. */
const primi = (g: Vsa, r: RobotRoka, x: number, y: number, z: number, druga = new RobotRoka(9)): void => { r.p.set(x, y, z); r.zeliPrijem = true; r.osvezi(); g.posodobi(DT, druga, r); };

describe('posebnosti pravil', () => {
  it('lovljenje: napačna sestavina prekine niz in odšteje, v vaji ne', () => {
    for (const mirna of [false, true]) {
      const g = new Lovljenje(); g.zacni(Z({ mirna })); g.tocke = 40; g.niz = 3; const r = new RobotRoka(0), l = new RobotRoka(9);
      primi(g, r, 0, 0.06, 0.06);
      g.padajoci.push({ id: 99, s: 'paradiznik', x: 0, y: 0.12, z: 0.06, kot: 0, stanje: 'pada', t: 0 });
      for (let i = 0; i < 40; i++) { r.osvezi(); g.posodobi(DT, l, r); }
      expect(g.napacnih).toBe(1); expect(g.tocke).toBe(mirna ? 40 : 35); expect(g.niz).toBe(mirna ? 3 : 0);
    }
  });
  it('lovljenje: skledo držiš z obema rokama, prijem odpusti 12 cm', () => {
    const g = new Lovljenje(); g.zacni(Z()); const l = new RobotRoka(-0.2), d = new RobotRoka(0.2);
    l.p.set(-0.24, 0.06, 0.06); d.p.set(0.24, 0.06, 0.06); l.zeliPrijem = d.zeliPrijem = true;
    for (let i = 0; i < 72; i++) { l.osvezi(); d.osvezi(); if (i > 1) { l.p.x += 0.002; d.p.x += 0.002; } g.posodobi(DT, l, d); }
    expect(g.drzi).toEqual({ leva: true, desna: true }); expect(g.skleda.x).toBeGreaterThan(0.1);
  });
  it('okraševanje: druga roka vrti stojalo, krema ostane na torti in zunaj dosega ne teče', () => {
    const g = new Okrasevanje(); g.zacni(Z()); const l = new RobotRoka(0), d = new RobotRoka(0);
    l.p.set(-STOJALO.r, STOJALO.y, 0); l.zeliPrijem = true; d.p.set(0.36, 0.13, -0.02); d.zeliPrijem = true;
    l.osvezi(); d.osvezi(); g.posodobi(DT, l, d); expect(g.vrti).toBe('leva'); expect(g.vrecka.desna).toBe('desna');
    d.zeliSprozilec = true; d.p.set(0.08, 0.6, 0.075); for (let i = 0; i < 10; i++) { l.osvezi(); d.osvezi(); g.posodobi(DT, l, d); } expect(g.kepice).toHaveLength(0);
    d.p.set(0.08, TORTA.vrh + 0.1, 0.075);
    for (let i = 0; i < 72; i++) { const a = Math.PI + i * 0.02; l.p.set(STOJALO.r * Math.cos(a), STOJALO.y, -STOJALO.r * Math.sin(a)); l.osvezi(); d.osvezi(); g.posodobi(DT, l, d); }
    expect(g.kot).toBeCloseTo(1.42, 1); expect(g.kepice.length).toBeGreaterThan(8); // mirna konica nariše lok na vrteči se torti
    for (const k of g.kepice) expect(Math.hypot(k.x, k.z)).toBeCloseTo(0.08, 1);
  });
  it('presta: bližnjice in skoki ne položijo testa', () => {
    const g = new Presta(); g.zacni(Z()); const p = g.pot[0]!, r = new RobotRoka(0);
    primi(g, r, DESKA.x + p.x, 0.05, DESKA.z + p.z); expect(g.kdo).toBe('desna');
    const e = g.pot[g.pot.length - 1]!; r.p.set(DESKA.x + e.x + 0.3, 0.05, DESKA.z + e.z + 0.3); r.osvezi(); g.posodobi(DT, new RobotRoka(9), r);
    expect(g.napredek).toBeLessThan(0.3); for (const o of Object.values(OBLIKE)) { expect(o.length).toBeGreaterThan(60); expect(o.length).toBeLessThan(255); for (const q of o) { expect(Math.abs(q.x)).toBeLessThan(0.24); expect(Math.abs(q.z)).toBeLessThan(0.17); } }
  });
  it('spomin: naročila so vse daljša, prazen pladenj ne šteje, izdelek lahko vzameš nazaj', () => {
    for (const tezavnost of TEZ) { const g = new Spomin(); g.zacni(Z({ tezavnost })); const n = g.narocila.map((v) => v.reduce((a, b) => a + b.kolicina, 0)); expect(n).toEqual([...n].sort((a, b) => a - b)); expect(new Set(n).size).toBe(n.length); expect(Math.max(...n)).toBeLessThanOrEqual(8); for (const v of g.narocila.flat()) { expect(g.ponudba).toContain(v.izdelek); expect(NABOR).toContain(v.izdelek); } }
    const g = new Spomin(); g.zacni(Z()); const r = new RobotRoka(0), l = new RobotRoka(9); const cas = g.cas;
    while (g.del === 'pokazi') g.posodobi(DT, l, r); expect(g.cas).toBeGreaterThan(cas - 0.05); // med ogledom ura stoji
    r.p.set(0.35, 0.1, 0.15); r.zeliSprozilec = true; r.osvezi(); g.posodobi(DT, l, r); expect(g.del).toBe('sestavi'); r.zeliSprozilec = false;
    primi(g, r, g.polica[0]!.x, g.polica[0]!.y, g.polica[0]!.z); expect(g.vRoki.desna).toBe(g.ponudba[0]);
    r.p.set(MESTA[2]!.x, 0.1, MESTA[2]!.z); r.zeliPrijem = false; r.osvezi(); g.posodobi(DT, l, r); expect(g.pladenj[2]).toBe(g.ponudba[0]);
    primi(g, r, MESTA[2]!.x, 0.05, MESTA[2]!.z); expect(g.pladenj[2]).toBeNull(); r.p.set(0.5, 0.3, 0.3); r.zeliPrijem = false; r.osvezi(); g.posodobi(DT, l, r); expect(g.pladenj.every((p) => p === null)).toBe(true);
  });
  it('pečice: lastne ure, zavrnjeno surovo pecivo in brez dvojnega lastništva', () => {
    const g = new Pecice(); g.zacni(Z()); const l = new RobotRoka(0), d = new RobotRoka(0), m = MESTA_PECIC[4]!;
    for (const r of [l, d]) { r.p.set(m.x, m.y + 0.03, m.z); r.zeliPrijem = true; r.osvezi(); } g.posodobi(DT, l, d);
    expect(g.pladnji.filter((p) => p.id === 0 && p.roka)).toHaveLength(1);
    d.zeliPrijem = false; d.osvezi(); l.osvezi(); g.posodobi(DT, l, d);
    l.p.set(-0.34, 0.075, 0.18); l.zeliPrijem = false; l.osvezi(); d.osvezi(); g.posodobi(DT, l, d); // na rešetko surovo
    expect(g.pladnji.find((p) => p.id === 0)).toMatchObject({ mesto: 4, roka: null }); expect(g.sporocilo).toContain('Še ni pečeno'); expect(g.oddani).toHaveLength(0);
    const mesta = g.pladnji.map((p) => p.mesto); expect(new Set(mesta).size).toBe(mesta.length);
  });
  it('sklanjanje in zvezdice', () => {
    const o = ['točka', 'točki', 'točke', 'točk'] as const; expect([1, 2, 3, 4, 5, 11, 101, 102, 0].map((n) => sklon(n, o))).toEqual(['točka', 'točki', 'točke', 'točke', 'točk', 'točk', 'točka', 'točki', 'točk']);
    expect([0, 49, 50, 70, 90, 100].map((n) => zvezdiceZa(n, 100))).toEqual([0, 0, 1, 2, 3, 3]);
  });
});

describe('prikaz', () => {
  beforeAll(() => {
    // Node nima platna; za preizkus zgradbe prizora zadošča prazno risanje.
    const c: unknown = new Proxy({}, { get: (_t, k) => (k === 'measureText' ? (s: string) => ({ width: s.length * 10 }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
    if (typeof document === 'undefined') Object.assign(globalThis, { document: { createElement: () => ({ width: 1, height: 1, getContext: () => c }) } });
    if (typeof Path2D === 'undefined') Object.assign(globalThis, { Path2D: class { addPath(): void {} } });
  });
  it.each(IDS)('%s se skozi skupni vmesnik odigra, ostane v proračunu in se počisti', async (id) => {
    const { ustvariMini, oder, MINI } = await import('../src/minigre');
    expect(MINI[id].navodila.length).toBeGreaterThanOrEqual(2); expect(MINI[id].navodila.length).toBeLessThanOrEqual(3);
    const m = ustvariMini(id), o = oder(); let najM = 0, najT = 0; expect(m.stanje.faza).toBe('pripravljena');
    const pravila = (m as unknown as { pravila: Vsa }).pravila;
    const izmeri = (): void => {
      let n = 0, t = 0;
      for (const k of [o, m.koren]) k.traverseVisible((q) => { if (!(q instanceof Mesh)) return; const g = q.geometry as BufferGeometry, s = Math.min(g.index?.count ?? g.getAttribute('position').count, g.drawRange.count) / 3; if (s > 0) { n++; t += s * (q instanceof InstancedMesh ? q.count : 1); } });
      najM = Math.max(najM, n); najT = Math.max(najT, t);
    };
    for (const nacin of ['dober', 'slab'] as const) {
      m.zacni(Z({ tezavnost: 'tezka' })); const b = ustvariRobota(pravila, nacin); let drzal = false, dogodkov = 0;
      for (let i = 0; i < 80 * 45 && m.stanje.faza === 'igra'; i++) { b.korak(1 / 45); m.posodobi(1 / 45, b.leva, b.desna); drzal ||= m.drziDesna; dogodkov += m.dogodki.splice(0).length; if (i % 15 === 0) izmeri(); }
      expect(m.rezultat!.uspeh).toBe(nacin === 'dober'); expect(drzal).toBe(true); expect(dogodkov).toBeGreaterThan(3);
      m.posodobi(1 / 45, b.leva, b.desna); expect(m.drziDesna).toBe(false);
    }
    console.info(`${id}: največ ${najM} mrež, ${Math.round(najT)} trikotnikov z odrom`);
    expect(najM).toBeLessThanOrEqual(60); expect(najT).toBeLessThanOrEqual(80_000);
    m.dispose(); expect(m.koren.parent).toBeNull();
  });
});
