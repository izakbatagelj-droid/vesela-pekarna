import { BufferAttribute, BufferGeometry, Group, Mesh, Shape, ShapeGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cev, Gradnik, kapsula, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { motno } from '../kit/snovi';
import { VITRINA } from '../../data/postavitev';
import { EMAJL, izrez, pravokotnik, sestavi, type Naprava } from './skupno';

const L = 'lesk' as const;
/** Prerez stekla od spodaj spredaj (stranka, −z) čez vrh do zadnjega roba (igralec, +z): [z, y]. */
const PREREZ: [number, number][] = [[-0.292, 0.034], [-0.292, 0.13], [-0.283, 0.25], [-0.254, 0.36], [-0.2, 0.455], [-0.125, 0.52], [-0.04, 0.545], [0.04, 0.548], [0.108, 0.548]];
const ZAD = 0.108, ZSP = -0.292;
/** Globina steklene lupine na višini y. */
const zPri = (y: number): number => { for (let i = 1; i < PREREZ.length; i++) { const a = PREREZ[i - 1]!, b = PREREZ[i]!; if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / Math.max(1e-6, b[1] - a[1]); } return ZAD; };

function lupina(w: number): BufferGeometry {
  // zgoščen prerez za gladek lok
  const c = cev(PREREZ.map(([z, y]) => [0, y, z] as V3), 0.0001, 26, 3), n = 27, p = new Float32Array(n * 6), ix: number[] = [], q = c.getAttribute('position');
  for (let i = 0; i < n; i++) { const y = q.getY(i * 4), z = q.getZ(i * 4); p.set([-w / 2, y, z, w / 2, y, z], i * 6); if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

function modul(g: Gradnik, x0: number, w: number): void {
  const t = EMAJL, r = 0.021, d = new Gradnik();
  // podstavek: širok zaobljen emajl, spodnja polica je na VITRINA.police[2]
  d.dodaj(izrez(pravokotnik(w, ZAD - ZSP + 0.036, 0.03, 0, -(ZAD + ZSP) / 2), 0.034, 0.013, { os: 'y', seg: 4 }), { barva: t, snov: L, na: [0, 0.016, 0] });
  d.dodaj(izrez(pravokotnik(w - 0.042, ZAD - ZSP - 0.012, 0.012, 0, -(ZAD + ZSP) / 2), 0.012, 0.003, { os: 'y', seg: 2 }), { barva: 0xfaecd2, snov: L, na: [0, VITRINA.police[2] - 0.006, 0] });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - r);
    d.dodaj(cev(PREREZ.map(([z, y]) => [x, y, z] as V3), r, 22, 9), { barva: t, snov: L });
  }
  // zadnji okvir v enem kosu, z zaobljenima vogaloma (ref. 01)
  const X = w / 2 - r, Y = 0.548, R = 0.034, lok: V3[] = [];
  for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) { const a = ((s < 0 ? i : 5 - i) / 5) * (Math.PI / 2); lok.push([s * (X - R + R * Math.cos(a)), Y - R + R * Math.sin(a), ZAD]); }
  d.dodaj(cev([[-X, 0.03, ZAD], [-X, 0.27, ZAD], ...lok, [X, 0.27, ZAD], [X, 0.03, ZAD]], r, 44, 9), { barva: t, snov: L });
  d.dodaj(kapsula(r * 0.85, w - 2 * r, 8), { barva: t, snov: L, na: [0, 0.036, ZSP], kot: [0, 0, Math.PI / 2] });
  for (const y of [VITRINA.police[0], VITRINA.police[1]]) {
    const z0 = zPri(y) + 0.012, z1 = y > 0.3 ? 0.045 : 0.085, gl = z1 - z0;
    d.dodaj(izrez(pravokotnik(w - 0.03, gl, 0.01, 0, -(z0 + z1) / 2), 0.015, 0.005, { os: 'y', seg: 3 }), { snov: 'steklo', na: [0, y - 0.0055, 0], barva: motno(0xeef7ee, 0.2) });
    // steklena polica z medeno letvico spredaj in zadaj
    for (const [z, h] of [[z1 - 0.004, 0.02], [z0 + 0.005, 0.014]] as const) d.dodaj(izrez(pravokotnik(w - 0.034, h, h * 0.4, 0, 0), 0.012, 0.004, { seg: 2, krivulja: 2 }), { barva: 0xdca767, snov: L, na: [0, y - 0.008, z] });
    for (const s of [-1, 1]) d.dodaj(kapsula(0.005, 0.03, 6), { barva: P.medenina, snov: L, na: [s * (w / 2 - 0.02), y - 0.016, z1 - 0.04], kot: [Math.PI / 2, 0, 0] });
  }
  d.dodaj(lupina(w - 2 * r), { barva: 0xf2fbf8, snov: 'steklo' });
  // poševen odsev na loku stekla in rahlo svetel zgornji rob
  for (const [f, sir] of [[-0.3, 0.05], [-0.18, 0.018], [0.27, 0.03]] as const) {
    const o = lupina(1), p = o.getAttribute('position'); for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setXYZ(i, (f + (y - 0.3) * 0.16) * w * 0.9 + (i % 2 ? sir / 2 : -sir / 2), y + 0.002, z - 0.0015); }
    o.computeVertexNormals(); d.dodaj(o, { barva: motno(0xffffff, 0.2), snov: 'steklo' });
  }
  const bok = new Shape(); bok.moveTo(ZAD, 0.034); PREREZ.forEach(([z, y]) => bok.lineTo(z, y)); bok.closePath();
  for (const s of [-1, 1]) d.dodaj(new ShapeGeometry(bok).rotateY(-Math.PI / 2), { barva: 0xf2fbf8, snov: 'steklo', na: [s * (w / 2 - r), 0, 0] });
  g.vkljuci(d, [x0, 0, 0]);
}

/** Izhodišče je okvir postaje 'vitrina'; police so natanko na VITRINA.police. Modula sta v isti mreži, prikaže ju obseg izrisa. */
export class Vitrina implements Naprava {
  readonly koren = new Group();
  razsiritev: 0 | 1 | 2 = 0;
  private obseg: { m: Mesh; meje: number[] }[] = []; private prej = -1;
  constructor() {
    this.koren.name = 'vitrina';
    const del = [0, 1, 2].map((i) => { const g = new Gradnik(); modul(g, i ? VITRINA.razX[i - 1]! : VITRINA.x, i ? VITRINA.razSirina : VITRINA.sirina); return sestavi(g, 'vitrina', 0.55); });
    del[0]!.children.forEach((c, k) => {
      const deli = del.map((d) => (d.children[k] as Mesh).geometry), meje: number[] = [];
      let n = 0; for (const q of deli) meje.push((n += q.index!.count));
      const m = c as Mesh; m.geometry = mergeGeometries(deli)!; this.obseg.push({ m, meje });
    });
    this.koren.add(del[0]!); this.posodobi();
  }
  posodobi(): void {
    if (this.razsiritev === this.prej) return;
    this.prej = this.razsiritev; for (const o of this.obseg) o.m.geometry.setDrawRange(0, o.meje[this.razsiritev]!);
  }
}
