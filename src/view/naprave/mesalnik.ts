import { Group, MathUtils, Object3D } from 'three';
import { cev, Gradnik, kapsula, valj, vrtenina, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { Nalepke } from './nalepke';
import { EMAJL, blizje, izrez, nogice, obris, podlagaZnaka, pravokotnik, prijem, sestavi, type Naprava } from './skupno';

/** Os sklede v okviru mešalnika (mesto skleda.mesalnik − NAPRAVE.mesalnik). */
const Z = 0.09;
const TECAJ: V3 = [-0.185, 0.262, Z];

/** Stoječi mešalnik s strani, steber je levo od sklede, da je skleda spredaj prosta za roke. */
export class Mesalnik implements Naprava {
  readonly koren = new Group();
  deluje = false;
  /** Ročica 0..1. */
  pritisk = 0;
  /** 0..1: glava se odkloni navzgor za laže jemanje sklede. */
  dvig = 0;
  /** Središče prijema rumene ročice. */
  readonly rocica: Object3D;
  private glava = new Group(); private metlica: Group; private vzvod = new Group();
  private hitrost = 0; private p = 0; private d = 0;

  constructor() {
    this.koren.name = 'mesalnik';
    const g = new Gradnik(), L = 'lesk' as const;
    nogice(g, [[-0.225, Z - 0.065], [-0.225, Z + 0.065], [0.065, Z - 0.065], [0.065, Z + 0.065]], 0.021, 0.02);
    g.dodaj(izrez(pravokotnik(0.37, 0.196, 0.085, -0.0825, -Z), 0.012, 0.004, { os: 'y' }), { barva: P.vanilija, snov: L, na: [0, 0.017, 0] });
    g.dodaj(izrez(pravokotnik(0.385, 0.21, 0.095, -0.0825, -Z), 0.03, 0.0125, { os: 'y', seg: 4 }), { barva: EMAJL, snov: L, na: [0, 0.034, 0] });
    // obroč, v katerega sede skleda
    g.dodaj(vrtenina([[0.062, 0.046], [0.062, 0.0525], [0.058, 0.0545], [0.052, 0.05], [0, 0.0495]], 28), { barva: P.turkiznaTemna, snov: L, na: [0, 0, Z] });
    // steber: spodaj se razlije v podstavek, zgoraj v glavo
    g.dodaj(izrez(obris([[-0.272, 0.0, 0.03], [-0.108, 0.0, 0.03], [-0.128, 0.09, 0.06], [-0.13, 0.19, 0.05], [-0.085, 0.29, 0.03], [-0.262, 0.29, 0.03], [-0.246, 0.18, 0.1], [-0.252, 0.08, 0.06]]), 0.128, 0.026, { seg: 4 }),
      { barva: EMAJL, snov: L, na: [0, 0, Z] });
    g.dodaj(izrez(pravokotnik(0.036, 0.122, 0.018), 0.008, 0.003), { barva: P.turkiznaTemna, snov: L, na: [-0.19, 0.147, Z + 0.063] });
    this.koren.add(sestavi(g, 'mesalnik', 0.7));

    // glava, izhodišče v tečaju
    const h = new Gradnik(), sx = -0.09;
    h.dodaj(izrez(obris([[sx - 0.18, 0.235, 0.04], [sx + 0.18, 0.235, 0.04], [sx + 0.172, 0.41, 0.085], [sx - 0.172, 0.41, 0.085]]), 0.156, 0.04, { seg: 5, krivulja: 9 }), { barva: EMAJL, snov: L, na: [0, 0, Z] });
    h.dodaj(izrez(pravokotnik(0.368, 0.164, 0.042, sx, -Z), 0.022, 0.007, { os: 'y' }), { barva: P.vanilija, snov: L, na: [0, 0.274, 0] });
    h.dodaj(izrez(pravokotnik(0.35, 0.146, 0.04, sx, -Z), 0.014, 0.005, { os: 'y' }), { barva: EMAJL, snov: L, na: [0, 0.26, 0] });
    podlagaZnaka(h, 0.041, [sx, 0.341, Z + 0.079]);
    const premik = new Group(); premik.position.set(-TECAJ[0], -TECAJ[1], -TECAJ[2]);
    premik.add(sestavi(h, 'glava', 0.45), new Nalepke().znak(0.041, [sx, 0.341, Z + 0.079]).koncaj().mreza);

    // jeklena metlica z žičnimi zankami
    const m = new Gradnik(), K = 'kovina' as const;
    m.dodaj(vrtenina([[0, -0.036], [0.026, -0.036], [0.031, -0.031], [0.033, -0.008], [0.036, -0.004], [0.036, 0]], 24), { barva: 0xe6e2da, snov: K });
    m.dodaj(valj(0.0075, 0.0075, 0.05, 10), { barva: 0xe4dfd6, snov: K, na: [0, -0.055, 0] });
    m.dodaj(valj(0.013, 0.01, 0.02, 12), { barva: P.kovina, snov: K, na: [0, -0.072, 0] });
    for (let i = 0; i < 3; i++) m.dodaj(cev([[0.006, -0.076, 0], [0.026, -0.105, 0], [0.043, -0.138, 0], [0.03, -0.166, 0], [0, -0.174, 0], [-0.03, -0.166, 0], [-0.043, -0.138, 0], [-0.026, -0.105, 0], [-0.006, -0.076, 0]], 0.0031, 20, 5), { barva: 0xeae6dd, snov: K, kot: [0, (i * Math.PI) / 3, 0] });
    this.metlica = sestavi(m, 'metlica'); this.metlica.position.set(0, 0.254, Z); premik.add(this.metlica);
    this.glava.position.set(...TECAJ); this.glava.add(premik); this.koren.add(this.glava);

    const r = new Gradnik();
    r.dodaj(kapsula(0.0135, 0.075, 14), { barva: P.rumena, snov: L, na: [0, 0.045, 0.004] });
    r.dodaj(izrez(obris([[-0.021, -0.021, 0.021], [0.021, -0.021, 0.021], [0.021, 0.021, 0.021], [-0.021, 0.021, 0.021]]), 0.026, 0.009), { barva: P.rumena, snov: L });
    this.vzvod.position.set(-0.19, 0.114, Z + 0.079); this.koren.add(this.vzvod);
    this.rocica = prijem(this.vzvod, sestavi(r, 'rocica', 0.3), [0, 0.06, 0.004], 'rocica');
  }

  posodobi(dt: number, t: number): void {
    this.hitrost = blizje(this.hitrost, this.deluje ? 1 : 0, dt, 4);
    this.metlica.rotation.y = (this.metlica.rotation.y + dt * 13 * this.hitrost) % (Math.PI * 2);
    this.d = blizje(this.d, this.dvig, dt, 7);
    this.glava.rotation.z = this.d * 0.5 + Math.sin(t * 15) * 0.006 * this.hitrost;
    this.p = blizje(this.p, MathUtils.clamp(this.pritisk, 0, 1), dt, 16);
    this.vzvod.rotation.x = this.p * 1.05;
  }
}
