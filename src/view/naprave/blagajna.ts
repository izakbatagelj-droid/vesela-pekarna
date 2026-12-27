import { Group, InstancedMesh, MathUtils, Object3D } from 'three';
import { Gradnik, vrtenina, zaobljena } from '../kit/geo';
import { P } from '../kit/paleta';
import { snov } from '../kit/snovi';
import { Drobci, geoKovanca } from './delci';
import { Nalepke } from './nalepke';
import { EMAJL, blizje, izrez, nogice, obris, podlagaZnaka, pravokotnik, prijem, sestavi, TEMNA, type Naprava } from './skupno';

const L = 'lesk' as const;
/** Poševna ploskev: od A (spredaj spodaj) do B (zadaj zgoraj), koordinati (z, y). */
const A = [0.136, 0.084] as const, B = [-0.022, 0.19] as const;
const DOL = Math.hypot(B[0] - A[0], B[1] - A[1]), NAGIB = -Math.atan2(A[0] - B[0], B[1] - A[1]);
const naPosevnici = (s: number, dvig: number): [number, number, number] => {
  const uz = (B[0] - A[0]) / DOL, uy = (B[1] - A[1]) / DOL; return [0, A[1] + uy * s - uz * dvig, A[0] + uz * s + uy * dvig];
};

export class Blagajna implements Naprava {
  readonly koren = new Group();
  /** Velik rumen gumb; izhodišče v njegovem središču. */
  readonly gumb: Object3D;
  pritisk = 0; predal = 0;
  private nal: Nalepke; private pr: Group; private os: Group; private p = 0; private o = 0; private skok = 0; private kovanci = new Drobci(12, geoKovanca());
  constructor() {
    this.koren.name = 'blagajna';
    const g = new Gradnik();
    nogice(g, [[-0.125, -0.105], [0.125, -0.105], [-0.125, 0.115], [0.125, 0.115]], 0.024, 0.026);
    // ohišje se navzgor oži in ima spodaj izrazit rob
    const zozi = (v: { x: number; y: number }): void => { v.x *= 1 - 0.2 * MathUtils.smoothstep(v.y, 0.05, 0.2); };
    g.dodaj(izrez(obris([[0.145, 0.024, 0.018], [-0.152, 0.024, 0.018], [-0.156, 0.06, 0.02], [-A[0], A[1], 0.03], [-B[0], B[1], 0.03], [0.128, B[1], 0.02], [0.145, 0.06, 0.03]]), 0.32, 0.026, { os: 'x', seg: 4, krivulja: 6, oblikuj: zozi }), { barva: EMAJL, snov: L });
    // hrbtna plošča z zvonastim vrhom
    g.dodaj(izrez(obris([[-0.118, 0.15, 0.01], [0.118, 0.15, 0.01], [0.121, 0.268, 0.028], [0.074, 0.279, 0.03], [0.045, 0.302, 0.04], [-0.045, 0.302, 0.04], [-0.074, 0.279, 0.03], [-0.121, 0.268, 0.028]]), 0.058, 0.019, { seg: 4, krivulja: 6 }), { barva: EMAJL, snov: L, na: [0, 0, -0.075] });
    podlagaZnaka(g, 0.0435, [0, 0.241, -0.0448]);
    // vdolbina za gumb in okvir zaslončka
    g.dodaj(izrez(pravokotnik(0.15, 0.084, 0.02), 0.008, 0.0035), { barva: P.turkiznaTemna, snov: L, na: naPosevnici(0.058, 0.001), kot: [NAGIB, 0, 0] });
    g.dodaj(izrez(pravokotnik(0.138, 0.072, 0.015), 0.008, 0.002), { barva: TEMNA, snov: L, na: naPosevnici(0.058, 0.0025), kot: [NAGIB, 0, 0] });
    g.dodaj(izrez(pravokotnik(0.186, 0.052, 0.022), 0.009, 0.0035), { barva: P.vanilija, snov: L, na: naPosevnici(0.139, 0.001), kot: [NAGIB, 0, 0] });
    this.koren.add(sestavi(g, 'blagajna', 0.5));
    this.nal = new Nalepke().znak(0.0435, [0, 0.241, -0.0448]).zaslon(0.166, naPosevnici(0.139, 0.0062), [NAGIB, 0, 0]).koncaj(); this.koren.add(this.nal.mreza);
    this.nal.besedilo('0');

    const b = new Gradnik(); b.dodaj(zaobljena(0.128, 0.064, 0.034, 0.014, 4), { snov: L, barva: P.rumena });
    this.os = new Group(); this.os.position.set(...naPosevnici(0.058, 0.0205)); this.os.rotation.x = NAGIB; this.koren.add(this.os);
    this.gumb = prijem(this.os, sestavi(b, 'gumb'), [0, 0, 0], 'gumb');

    const d = new Gradnik();
    d.dodaj(izrez(pravokotnik(0.262, 0.044, 0.014, 0, 0.05), 0.014, 0.005), { barva: P.turkiznaTemna, snov: L, na: [0, 0, 0.158] });
    d.dodaj(zaobljena(0.07, 0.011, 0.016, 0.005, 2), { barva: P.rumena, snov: L, na: [0, 0.052, 0.17] });
    const skat = pravokotnik(0.236, 0.19, 0.01); skat.holes.push(pravokotnik(0.222, 0.176, 0.008));
    d.dodaj(izrez(skat, 0.032, 0.002, { os: 'y', seg: 1 }), { barva: P.vanilija, snov: L, na: [0, 0.05, 0.058] });
    d.dodaj(zaobljena(0.23, 0.004, 0.184, 0.001, 1), { barva: P.smetana, snov: L, na: [0, 0.037, 0.058] });
    for (const x of [-0.037, 0.037]) d.dodaj(zaobljena(0.004, 0.024, 0.176, 0.0015, 1), { barva: P.vanilija, snov: L, na: [x, 0.05, 0.058] });
    const kup = new Gradnik(); kup.dodaj(vrtenina([[0.016, 0], [0.016, 0.004], [0.0145, 0.005], [0, 0.0045]], 10), { barva: 0xffc62e, snov: L });
    for (let i = 0; i < 9; i++) d.vkljuci(kup, [-0.074 + (i % 3) * 0.074 + Math.sin(i * 4) * 0.008, 0.0395 + (i % 2) * 0.004, 0.12 - Math.floor(i / 3) * 0.026], [0.1 * Math.sin(i * 7), 0, 0.12 * Math.cos(i * 5)]);
    this.pr = sestavi(d, 'predal'); this.koren.add(this.pr, this.kovanci.mreza);
  }
  zneseki(besedilo: string): void { this.nal.besedilo(besedilo); }
  /** Praznovanje plačila: kovanci poskočijo iz blagajne, ohišje veselo poskoči. */
  praznuj(): void {
    this.skok = 1;
    for (let i = 0; i < 10; i++) { const a = -0.3 + Math.random() * (Math.PI + 0.6), h = 0.1 + Math.random() * 0.22; this.kovanci.dodaj((Math.random() - 0.5) * 0.14, 0.1, 0.17, Math.cos(a) * h, 1.2 + Math.random() * 0.7, Math.sin(a) * h * 0.5, 0.62 + Math.random() * 0.2, 0xffffff, 1.1, 1.1, 1.1, 5.5); }
  }
  posodobi(dt: number): void {
    this.p = blizje(this.p, MathUtils.clamp(this.pritisk, 0, 1), dt, 26); this.gumb.position.z = -0.0135 * this.p;
    this.o = blizje(this.o, MathUtils.clamp(this.predal, 0, 1), dt, 9); this.pr.position.z = this.o * 0.1;
    this.kovanci.posodobi(dt);
    if (this.skok > 0) { this.skok = Math.max(0, this.skok - dt * 1.8); const s = Math.sin(this.skok * 19) * this.skok * 0.028; this.koren.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6); }
  }
}

/** Turkizna skodelica z do dvanajstimi kovanci. */
export class Kovancnik implements Naprava {
  readonly koren = new Group(); stevilo = 0; private m: InstancedMesh; private vid = 0;
  constructor() {
    this.koren.name = 'kovancnik';
    const g = new Gradnik();
    g.dodaj(vrtenina([[0, 0], [0.038, 0], [0.043, 0.004], [0.058, 0.018], [0.0625, 0.027], [0.061, 0.0305], [0.057, 0.029], [0.046, 0.014], [0.036, 0.009], [0, 0.0085]], 40), { snov: L, barva: (x, y, z, _a, ny, _b, c) => { c.set(EMAJL).lerp(c.clone().set(P.turkiznaSvetla), ny > 0.2 && Math.hypot(x, z) < 0.058 ? 0.55 : 0.2); void y; } });
    this.koren.add(sestavi(g, 'kovancnik', 0.4));
    const m = this.m = new InstancedMesh(geoKovanca(), snov(L), 12), o = new Object3D(); m.name = 'kovanci'; m.castShadow = m.receiveShadow = true;
    for (let i = 0; i < 12; i++) {
      const pl = i < 5 ? 0 : i < 9 ? 1 : i < 11 ? 2 : 3, k = i - [0, 5, 9, 11][pl]!, n = [5, 4, 2, 1][pl]!, r = [0.0245, 0.019, 0.011, 0][pl]!, a = (k / n) * 6.283 + pl * 0.7;
      o.position.set(Math.cos(a) * r, 0.0092 + pl * 0.0062 + (k % 2) * 0.0012, Math.sin(a) * r); o.rotation.set(Math.sin(a) * -0.16, a * 3, Math.cos(a) * 0.16 * (pl ? 1 : 0.6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.computeBoundingSphere(); m.count = 0; m.visible = false; this.koren.add(m);
  }
  posodobi(): void { const n = MathUtils.clamp(Math.floor(this.stevilo), 0, 12); if (n !== this.vid) { this.vid = this.m.count = n; this.m.visible = n > 0; } }
}
