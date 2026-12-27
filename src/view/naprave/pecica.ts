import { BufferGeometry, Color, Group, MathUtils, Object3D, PlaneGeometry, Shape } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gradnik, skatla, valj } from '../kit/geo';
import { P } from '../kit/paleta';
import { Para } from './delci';
import { Nalepke, type StanjeNapisa } from './nalepke';
import { EMAJL, blizje, enkratno, izrez, nogice, podlagaZnaka, pravokotnik, prijem, rocajX, sestavi, Zar, type Naprava } from './skupno';

const D = 0.44, SPREDAJ = 0.2, ZS = SPREDAJ - D / 2;
/** Odprtina: x ±OW/2, y OY0..OY1. Pekač stoji na mreži na y = 0,09, njegovo središče je na z = 0,04. */
const OW = 0.5, OY0 = 0.076, OY1 = 0.345;
const L = 'lesk' as const;

function ohisje(): Group {
  const g = new Gradnik(), s = new Shape();
  s.moveTo(-0.27, 0.03); s.lineTo(0.27, 0.03); s.bezierCurveTo(0.31, 0.03, 0.332, 0.05, 0.332, 0.09); s.lineTo(0.328, 0.24);
  s.bezierCurveTo(0.324, 0.41, 0.25, 0.503, 0.1, 0.503); s.lineTo(-0.1, 0.503); s.bezierCurveTo(-0.25, 0.503, -0.324, 0.41, -0.328, 0.24);
  s.lineTo(-0.332, 0.09); s.bezierCurveTo(-0.332, 0.05, -0.31, 0.03, -0.27, 0.03);
  s.holes.push(pravokotnik(OW, OY1 - OY0, 0.04, 0, (OY0 + OY1) / 2));
  const T = new Color(0x4b362b), V = new Color(P.vanilija);
  // faseta sme mehčati le zunanji rob; rob odprtine ostane tik ob vratih, zato odmik fasete skrčimo
  const cy = (OY0 + OY1) / 2, hx = OW / 2 - 0.04, hy = (OY1 - OY0) / 2 - 0.04, R = 0.007;
  const odmik = (x: number, y: number): number => Math.hypot(Math.max(0, Math.abs(x) - hx), Math.max(0, Math.abs(y - cy) - hy)) - 0.04;
  const priOdprtini = (v: { x: number; y: number }): void => {
    const d = odmik(v.x, v.y); if (d < 1e-5 || d > 0.0225 || v.y < 0.0531) return;
    const nx = Math.max(-hx, Math.min(hx, v.x)), ny = Math.max(cy - hy, Math.min(cy + hy, v.y)), k = (0.04 + (d * R) / 0.022) / (0.04 + d);
    v.x = nx + (v.x - nx) * k; v.y = ny + (v.y - ny) * k;
  };
  g.dodaj(izrez(s, D, 0.022, { seg: 4, krivulja: 12, oblikuj: priOdprtini }), {
    snov: L, na: [0, 0, ZS],
    barva: (x, y, z, _a, _b, _c, c) => {
      const vOdprtini = odmik(x, y) < R - 0.0008;
      c.copy(vOdprtini ? T : V); if (vOdprtini && z < 0) c.multiplyScalar(0.62);
      if (!vOdprtini) c.multiplyScalar(1 - 0.16 * Math.max(0, 1 - y / 0.09));
    },
  });
  g.dodaj(new PlaneGeometry(OW + 0.02, 0.3, 4, 3), { snov: L, na: [0, 0.21, -0.18], barva: (x, y, _z, _a, _b, _c, c) => { c.set(0x5a4031).multiplyScalar(1 - 0.5 * Math.min(1, Math.hypot(x / 0.27, y / 0.16) ** 2)); } });
  g.dodaj(skatla(0.56, 0.36, 0.02), { snov: L, na: [0, 0.23, -0.205], barva: P.vanilija });
  nogice(g, [[-0.25, -0.17], [0.25, -0.17], [-0.25, 0.13], [0.25, 0.13]], 0.034, 0.034);
  // mreža pod pekačem in letvice ob straneh
  for (let i = 0; i < 9; i++) g.dodaj(valj(0.0028, 0.0028, OW - 0.01, 6), { barva: 0x9c938a, snov: L, na: [0, 0.0865, -0.15 + i * 0.041], kot: [0, 0, Math.PI / 2] });
  for (const x of [-1, 1]) {
    g.dodaj(valj(0.0035, 0.0035, 0.345, 6), { barva: 0x9c938a, snov: L, na: [x * 0.236, 0.0865, 0.01], kot: [Math.PI / 2, 0, 0] });
    for (const y of [0.17, 0.235]) g.dodaj(skatla(0.012, 0.007, 0.3), { barva: 0x6b5140, snov: L, na: [x * 0.247, y, 0] });
  }
  // okvir zaslončka in znak
  g.dodaj(izrez(pravokotnik(0.292, 0.09, 0.043, 0, 0.427), 0.024, 0.0075, { krivulja: 10 }), { barva: EMAJL, snov: L, na: [0, 0, SPREDAJ + 0.002] });
  podlagaZnaka(g, 0.0225, [0, 0.0445, SPREDAJ + 0.004]);
  return sestavi(g, 'pecica');
}

const DY0 = 0.072, DY1 = 0.368, DW = 0.55;
/** Vrata z izhodiščem v spodnjem tečaju. */
function vrata(): Group {
  const g = new Gradnik(), h = DY1 - DY0, s = pravokotnik(DW, h, 0.065, 0, h / 2);
  s.holes.push(pravokotnik(0.462, 0.22, 0.042, 0, h / 2 - 0.004));
  g.dodaj(izrez(s, 0.032, 0.012, { seg: 4, krivulja: 8 }), { barva: EMAJL, snov: L, na: [0, 0, 0.016] });
  // tanek temen tesnilni rob ob steklu
  const n = pravokotnik(0.468, 0.226, 0.044, 0, h / 2 - 0.004); n.holes.push(pravokotnik(0.446, 0.204, 0.034, 0, h / 2 - 0.004));
  g.dodaj(izrez(n, 0.012, 0.003, { seg: 1, krivulja: 6 }), { barva: TESNILO, snov: L, na: [0, 0, 0.013] });
  g.dodaj(skatla(0.452, 0.21, 0.003), { barva: 0x8f7f6c, snov: 'steklo', na: [0, h / 2 - 0.004, 0.012] });
  // poševna odseva
  for (const [x, w] of [[-0.135, 0.022], [-0.092, 0.008]] as const) g.dodaj(izrez(posevnica(x, w, h / 2 - 0.004), 0.0004, 0), { barva: 0xffffff, snov: 'steklo', na: [0, 0, 0.0145] });
  rocajX(g, 0.32, 0.0165, [0, 0.262, 0.066], 0.04);
  return sestavi(g, 'vrata');
}
const TESNILO = 0x3f3632;
function posevnica(x: number, w: number, y: number): Shape {
  const s = new Shape(), h = 0.09; s.moveTo(x - w - 0.04, y - h); s.lineTo(x + w - 0.04, y - h); s.lineTo(x + w + 0.04, y + h); s.lineTo(x - w + 0.04, y + h); s.closePath(); return s;
}

function sijNotranjosti(): BufferGeometry {
  const y0 = OY0 + 0.004, h = OY1 - OY0 - 0.008, w = OW - 0.008, g: BufferGeometry[] = [], ym = y0 + h / 2;
  g.push(new PlaneGeometry(w, h, 6, 4).translate(0, ym, -0.176));
  g.push(new PlaneGeometry(w, 0.33, 6, 4).rotateX(-Math.PI / 2).translate(0, y0, -0.012));
  g.push(new PlaneGeometry(w, 0.33, 6, 4).rotateX(Math.PI / 2).translate(0, y0 + h, -0.012));
  for (const s of [-1, 1]) g.push(new PlaneGeometry(0.33, h - 0.03, 4, 4).rotateY(-s * Math.PI / 2).translate(s * w / 2, ym, -0.012));
  g.push(new PlaneGeometry(0.036, 0.05, 1, 1).translate(0.205, 0.292, -0.172)); // lučka
  return mergeGeometries(g)!;
}

export class Pecica implements Naprava {
  readonly koren = new Group();
  /** Cilj odprtosti vrat 0..1. */
  odprta = 0;
  greje = false;
  /** Središče rumenega ročaja. */
  readonly rocaj: Object3D;
  private tecaj = new Group(); private nal: Nalepke; private zar: Zar; private para = new Para(0.16, 0.5, -0.06, 0.05); private k = 0; private s = 0;
  constructor() {
    this.koren.name = 'pecica';
    this.koren.add(enkratno('pecica', ohisje));
    this.nal = new Nalepke().zaslon(0.262, [0, 0.427, SPREDAJ + 0.0146]).znak(0.0225, [0, 0.0445, SPREDAJ + 0.004]).koncaj();
    this.zar = new Zar(sijNotranjosti(), (x, y, z, c) => {
      const d = Math.hypot(x - 0.2, y - 0.3, (z + 0.17) * 1.2), lucka = z > -0.173 && z < -0.171;
      if (lucka) c.setRGB(0.5, 0.26, 0.05); else c.setRGB(0.72, 0.25, 0.035).multiplyScalar(0.22 + 0.85 * Math.exp(-d * 4.2));
    });
    this.koren.add(this.nal.mreza, this.zar.mreza, this.para.mreza);
    this.tecaj.position.set(0, DY0, SPREDAJ + 0.001); this.koren.add(this.tecaj);
    this.rocaj = prijem(this.tecaj, enkratno('pecica.vrata', vrata), [0, 0.262, 0.066], 'rocaj');
  }
  napis(stanje: StanjeNapisa, besedilo: string, delez: number): void { this.nal.napis(stanje, besedilo, delez); }
  posodobi(dt: number, t: number): void {
    this.k = blizje(this.k, MathUtils.clamp(this.odprta, 0, 1), dt, 9);
    this.tecaj.rotation.x = this.k * 1.52;
    this.s = blizje(this.s, this.greje ? 1 : 0, dt, 3);
    this.para.posodobi(dt, this.s > 0.3 ? 0.55 : 0);
    this.zar.moc(this.s * (0.94 + 0.06 * Math.sin(t * 3.1)));
  }
}
