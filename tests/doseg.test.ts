import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type * as Naprave from '../src/view/naprave';
import { CILJI, DRUGI_VIRI, KOSI, MESTA, NADEVNA_MESTA, NAPRAVE, OKVIRJI, ORODJA, VIRI, type T3 } from '../src/data/postavitev';
import { Okvirji, type ImePostaje } from '../src/vr/okvir';
import { laznoPlatno } from './pomoc/platno';

/* Model igralca: rame 22 cm pod očmi in 18 cm od sredine, iztegnjena roka do prijema 62 cm. Brez koraka in brez nagiba trupa. */
const RAME = 0.22, BOK = 0.18, ROKA = 0.62;
/* Iz src/vr/interakcija.ts: prijemna točka je 4,5 cm pred dlanjo, prijem dovoli še 7,5 cm od roba tarče. */
const PRED_DLANJO = 0.045, DODATEK = 0.075;
/** Koliko dlje od prijema krmilnika sega predmet v roki (predmeti.ts vDlani) in koliko še potegne mesto; polovica dosega iz najMesto. */
const ODLAGANJE = { kos: 0.06 + 0.075, velik: 0.12 + 0.15, pekac: 0.15 + 0.15, skleda: 0.12 + 0.12, paket: 0.05 + 0.12, dostava: 0.16 + 0.21 };
/** Za koliko je dlan nad dnom predmeta, ki ga odlaga. */
const DRZI = { kos: 0.025, velik: 0.025, pekac: 0.02, skleda: 0.06, paket: 0.12, dostava: 0.15 };
const LEGE = [['stoje', 1.6], ['sede', 1.15]] as const;
const visinaPulta = (oci: number): number => Math.max(0.55, Math.min(1.1, oci - 0.68)); // Aplikacija.umeri

interface T { id: string; postaja: string; p: Vector3; doseg: number }
let tarce: (h: number) => T[];

beforeAll(async () => {
  laznoPlatno(); const N: typeof Naprave = await import('../src/view/naprave');
  tarce = (h) => {
    const o = new Okvirji(); o.visina(h); const t: T[] = [], post = (p: ImePostaje): string => (/^pecica\d/.test(p) ? 'pecica' : p);
    const prijem = (id: string, p: ImePostaje, na: T3, r: number): void => { t.push({ id: `prijem ${id}`, postaja: post(p), p: o.svet(p, na), doseg: ROKA + PRED_DLANJO + r + DODATEK }); };
    for (const v of VIRI) prijem(v.sestavina, v.postaja, [v.na[0], v.na[1] + 0.05, v.na[2]], 0.06);
    NADEVNA_MESTA.forEach((n, i) => prijem(`nadev ${i}`, 'testo', [n[0], n[1] + 0.05, n[2]], 0.06));
    for (const v of DRUGI_VIRI) prijem(v.id, v.postaja, [v.na[0], v.na[1] + 0.05, v.na[2]], 0.06);
    for (const v of ORODJA) prijem(`${v.orodje} ${v.barva ?? ''}`, v.postaja, [v.na[0], 0.03, v.na[2]], v.orodje === 'valjar' ? 0.08 : 0.055);
    for (const m of MESTA) {
      const vrsta = m.id.split('.')[0]!, [x, y, z] = m.na, p = m.postaja as ImePostaje;
      const d = m.id === 'deska.velika' ? 'velik' : vrsta === 'prag' || vrsta === 'razklad' ? 'dostava' : vrsta === 'pekac' || vrsta === 'skleda' || vrsta === 'paket' ? vrsta : 'kos';
      t.push({ id: `odloži ${m.id}`, postaja: post(p), p: o.svet(p, [x, y + DRZI[d], z]), doseg: ROKA + ODLAGANJE[d] });
      if (d === 'dostava') prijem(m.id, p, [x, y + 0.145, z], 0.17); else if (d === 'pekac') prijem(m.id, p, [x, y + 0.02, z + 0.12], 0.05); else if (d === 'skleda') prijem(m.id, p, [x, y + 0.07, z], 0.075); else if (d === 'paket') prijem(m.id, p, [x, y + 0.12, z], 0.09); else prijem(m.id, p, [x, y + 0.025, z], d === 'velik' ? 0.12 : 0.055);
    }
    // naprave: prava prijemala iz modelov, odprta in zaprta
    const naprava = (id: keyof typeof NAPRAVE, n: { koren: { position: Vector3; getWorldPosition(v: Vector3): Vector3; updateWorldMatrix(a: boolean, b: boolean): void }; posodobi(dt: number, t: number): void }, d: { getWorldPosition(v: Vector3): Vector3 }, ime: string, r = 0.06): void => {
      const x = NAPRAVE[id]; n.koren.position.set(...(x.na as unknown as [number, number, number])); o.na(x.postaja).add(n.koren as never); for (let i = 0; i < 40; i++) n.posodobi(0.1, i * 0.1); n.koren.updateWorldMatrix(true, true);
      t.push({ id: `${id} ${ime}`, postaja: post(x.postaja), p: d.getWorldPosition(new Vector3()), doseg: ROKA + PRED_DLANJO + r + DODATEK });
    };
    const m = new N.Mesalnik(); naprava('mesalnik', m, m.rocica, 'ročica'); const b = new N.Blagajna(); naprava('blagajna', b, b.gumb, 'gumb', 0.07);
    for (const k of ['pecica1', 'pecica2', 'pecica3'] as const) for (const odp of [0, 1]) { const x = new N.Pecica(); x.odprta = odp; naprava(k, x, x.rocaj, odp ? 'odprta' : 'zaprta', 0.09); }
    for (const z of [0, 1]) { const c = new N.Cvrtnik(); c.zaprt = z; naprava('cvrtnik', c, c.rocaj, z ? 'zaprt' : 'odprt'); const v = new N.PekacZaVaflje(); v.zaprt = z; naprava('vafelj', v, v.rocaj, z ? 'zaprt' : 'odprt'); }
    { const x = NAPRAVE.ozemalnik; t.push({ id: 'ožemalnik', postaja: 'pijace', p: o.svet(x.postaja, [x.na[0], 0.1, x.na[2]]), doseg: ROKA + PRED_DLANJO + 0.11 + DODATEK }); }
    // koš: predmet spustiš, ko je v krogu 19 cm nad odprtino (varno do 12 cm)
    for (const k of KOSI) t.push({ id: `koš ${k.x}`, postaja: '*', p: new Vector3(k.x, h + 0.05, k.z), doseg: ROKA + 0.06 + 0.12 });
    return t;
  };
});
const razdalja = (c: (typeof CILJI)[number], oci: number, p: Vector3): number => Math.min(...[-BOK, BOK].map((b) => Math.hypot(c.x + Math.cos(c.yaw) * b - p.x, oci - RAME - p.y, c.z - Math.sin(c.yaw) * b - p.z)));

describe('doseg brez koraka in sklanjanja', () => {
  for (const [ime, oci] of LEGE) it(`${ime}: vsako mesto, vir, orodje, naprava in koš`, () => {
    const izven: string[] = [];
    for (const t of tarce(visinaPulta(oci))) {
      const kand = CILJI.filter((c) => t.postaja === '*' || c.postaja === t.postaja), d = Math.min(...kand.map((c) => razdalja(c, oci, t.p)));
      if (!(d <= t.doseg)) izven.push(`${t.postaja}: ${t.id} ${d.toFixed(2)} m, doseg ${t.doseg.toFixed(2)} m`);
    }
    expect(izven).toEqual([]);
  });
  it('talni cilj ima prostor za telo in stoji zunaj pulta', () => {
    for (const c of CILJI) { const pred = new Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)), o = OKVIRJI[c.postaja]; expect(Math.hypot(o.x - c.x, o.z - c.z), c.ime).toBeLessThan(1.4); expect(pred.length()).toBeCloseTo(1); }
  });
  it('z enim lokom teleporta je dosegljiv vsak cilj, tudi sede', () => {
    const v = Number(/readonly hitrost = ([\d.]+)/.exec(readFileSync('src/vr/teleport.ts', 'utf8'))![1]), dlan = 0.75, domet = ((v * v) / 9.8) * Math.sqrt(1 + (2 * 9.8 * dlan) / (v * v)) + 0.85 - 0.1; // pristajalni krog 0,85 m
    for (const a of CILJI) for (const b of CILJI) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.ime} → ${b.ime}`).toBeLessThan(domet);
  });
});
