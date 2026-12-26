import { Group, InstancedMesh, Mesh, Vector3, type Object3D } from 'three';
import { Gradnik, krogla, vrtenina } from '../src/view/kit/geo';
import { P } from '../src/view/kit/paleta';
import { NAPRAVE, PEKAC, MESTA } from '../src/data/postavitev';
import * as N from '../src/view/naprave';

const ziv = <T extends N.Naprava>(n: T, f?: (n: T, t: number) => void): Object3D => { let c = 0; n.koren.userData.posodobi = (dt: number, t: number) => { f?.(n, t); n.posodobi(dt, t); c++; }; n.posodobi(0.001, 0); void c; return n.koren; };
/** Nadomestna hrana samo za presojo velikosti in vidnosti. */
const hlebcek = (r = 0.045): Group => { const g = new Gradnik(); g.dodaj(krogla(r, 22, 14), { barva: P.skorja, na: [0, r * 0.62, 0], merilo: [1, 0.68, 0.8] }); return g.zgradi(); };
const skleda = (): Group => { const g = new Gradnik(); g.dodaj(vrtenina([[0, 0], [0.05, 0], [0.085, 0.035], [0.1, 0.09], [0.104, 0.125], [0.1, 0.125], [0.094, 0.09], [0.078, 0.038], [0, 0.012]], 36), { barva: P.kovina, snov: 'kovina' }); return g.zgradi(); };
const naMesta = (o: Group, vrsta: string, na: readonly number[], s: () => Object3D, raz = 0): void => { for (const m of MESTA) if (m.id.startsWith(vrsta) && !(vrsta === 'vitrina.' && +m.id.slice(8) >= [12, 18, 24][raz]!)) { const k = s(); k.position.set(m.na[0] - na[0]!, m.na[1] - na[1]!, m.na[2] - na[2]!); o.add(k); } };
const mesalnik = (d: boolean, p: number, dvig = 0) => (): Object3D => { const m = new N.Mesalnik(); m.deluje = d; m.pritisk = p; m.dvig = dvig; naMesta(m.koren, 'skleda.mesalnik', NAPRAVE.mesalnik.na, skleda); return ziv(m); };
const pecica = (o: number, s: N.StanjeNapisa, b: string, d: number, hrana = true) => (): Object3D => {
  const p = new N.Pecica(); p.odprta = o; p.greje = s !== 'prazno'; p.napis(s, b, d);
  if (hrana) { const k = N.pekac(); k.position.set(0, 0.09, 0.04); for (const m of PEKAC.mesta) { const h = hlebcek(); h.position.set(...m); k.add(h); } p.koren.add(k); }
  return ziv(p);
};
const cvrtnik = (z: number, c: boolean) => (): Object3D => { const n = new N.Cvrtnik(); n.zaprt = z; n.cvre = c; n.napis(c ? 'pece' : 'prazno', c ? 'Cvre se' : '', c ? 0.6 : 0); naMesta(n.koren, 'cvrtnik.', NAPRAVE.cvrtnik.na, () => hlebcek(0.047)); return ziv(n); };
const vafelj = (z: number) => (): Object3D => { const n = new N.PekacZaVaflje(); n.zaprt = z; n.greje = z > 0; n.napis(z ? 'peceno' : 'surovo', '', z ? 0.8 : 0); return ziv(n); };
const blagajna = (p: number, o: number, slavi = false) => (): Object3D => { const b = new N.Blagajna(); b.pritisk = p; b.predal = o; b.zneseki('12 kovancev'); if (slavi) b.praznuj(); return ziv(b); };
const vitrina = (r: 0 | 1 | 2, hrana = true) => (): Object3D => { const v = new N.Vitrina(); v.razsiritev = r; if (hrana) naMesta(v.koren, 'vitrina.', [0, 0, 0], () => hlebcek(0.055), r); return ziv(v); };
const na = (o: Object3D, x: number, y = 0, z = 0): Object3D => { const g = new Group(); o.position.set(x, y, z); g.add(o); return g; };

export const galerija: Record<string, () => Object3D> = {
  mesalnik: mesalnik(false, 0), mesalnikDela: mesalnik(true, 1), mesalnikDvig: mesalnik(false, 0, 1),
  pecica: pecica(0, 'peceno', '', 0.7), pecicaOdprta: pecica(1, 'pece', '', 0.45), pecicaPrazna: pecica(0, 'prazno', '', 0, false), pecicaZazgano: pecica(0, 'zazgano', '', 0), pecicaSurovo: pecica(0.5, 'surovo', '', 0),
  cvrtnik: cvrtnik(0, false), cvrtnikDela: cvrtnik(1, true),
  ponev: () => { const n = new N.Ponev(); return ziv(n); },
  ponevGreje: () => { const n = new N.Ponev(); n.greje = true; n.napis('pece', 'Obrni!', 0.5); return ziv(n); },
  vafelj: vafelj(0), vafeljDela: vafelj(1),
  blagajna: blagajna(0, 0), blagajnaPlacilo: blagajna(1, 1, true),
  kovancnik: () => { const k = new N.Kovancnik(); k.stevilo = 3; return ziv(k); }, kovancnikPoln: () => { const k = new N.Kovancnik(); k.stevilo = 12; return ziv(k); },
  vitrina: () => na(vitrina(0)(), 0.3), vitrina2: () => na(vitrina(2)(), 0.8), vitrinaPrazna: () => na(vitrina(0, false)(), 0.3),
  stojalo: () => { const s = new N.Stojalo(); s.kot = 0.4; return ziv(s); },
  ozemalnik: () => { const o = new N.Ozemalnik(); o.delez = 0.65; o.stiska = true; return ziv(o); },
  pladenj: () => { const p = N.pladenjProdaja(); naMesta(p, 'prodaja.', [0, 0, 0], () => hlebcek(0.05)); return p; },
  pekac: () => N.pekac(), pekacT: () => N.pekac(P.turkizna), deska: N.deska, polica: () => na(N.policaNadevov(), 0, 0, 0.29),
  kos: N.kos, kosCel: () => na(N.kos(), 0, 0.92),
  lutka0: () => N.lutkaPredpasnika(0), lutka1: () => N.lutkaPredpasnika(1), lutka2: () => N.lutkaPredpasnika(2), lutka3: () => N.lutkaPredpasnika(3),
  knjiga: N.stojaloKnjige, orodja: () => N.odlagalnik('orodja'), okras: () => N.odlagalnik('okras'), lopatka: () => N.odlagalnik('lopatka'),
  ura: () => { const u = N.ura(); u.cas(0.22); u.koren.position.y = 0.2; const g = new Group(); g.add(ziv(u)); g.userData.posodobi = u.koren.userData.posodobi; return g; },
  delci: () => {
    const d = new N.Delci(), g = new Group(); g.add(d.koren); let bilo = false;
    g.userData.posodobi = (dt: number) => { if (!bilo) { bilo = true; (['moka', 'para', 'iskre', 'kovanci', 'srcki', 'konfeti', 'drobtine'] as const).forEach((v, i) => d.sprozi(v, new Vector3((i - 3) * 0.28, 0.12, 0))); } d.posodobi(dt); };
    return g;
  },
};
/** Cela oprema v mirovanju, za štetje mrež in trikotnikov (izpis v konzoli). */
galerija.vse = () => {
  const g = new Group(), n: N.Naprava[] = [new N.Mesalnik(), new N.Pecica(), new N.Cvrtnik(), new N.Ponev(), new N.PekacZaVaflje(), new N.Blagajna(), new N.Kovancnik(), new N.Vitrina(), new N.Stojalo(), new N.Ozemalnik(), N.ura()];
  g.add(...n.map((x) => x.koren), N.pladenjProdaja(), N.pekac(), N.deska(), N.policaNadevov(), N.kosi(), N.lutkaPredpasnika(0), N.stojaloKnjige(), N.odlagalnik('orodja'), N.odlagalnik('okras'), N.odlagalnik('lopatka'));
  n.forEach((x) => x.posodobi(0.01, 0));
  const vrstice = g.children.map((c) => { let m = 0, t = 0; c.traverseVisible((o) => { if (o instanceof Mesh) { m++; t += (o instanceof InstancedMesh ? o.count : 1) * Math.min(o.geometry.drawRange.count, (o.geometry.index ?? o.geometry.getAttribute('position')).count) / 3; } }); return [c.name, m, t] as const; });
  console.warn('SKUPAJ', vrstice.reduce((a, v) => a + v[1], 0), Math.round(vrstice.reduce((a, v) => a + v[2], 0)), vrstice.map((v) => v.join(' ')).join('; '));
  return g;
};
// opiši ovojni skupini, da galerija najde posodobi
for (const k of ['vitrina', 'vitrina2', 'vitrinaPrazna']) { const f = galerija[k]!; galerija[k] = () => { const g = f(); g.userData.posodobi = g.children[0]!.userData.posodobi; return g; }; }
