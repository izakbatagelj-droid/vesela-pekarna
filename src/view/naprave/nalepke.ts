/** Ena skupna tekstura za znak žemljice in vse zaslončke; naprava ima za vse skupaj eno mrežo. */
import { BufferAttribute, BufferGeometry, CircleGeometry, Color, Euler, Matrix4, Mesh, MeshStandardMaterial, Quaternion, ShapeGeometry, Vector3, type CanvasTexture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V3 } from '../kit/geo';
import { BESEDILNA } from '../kit/pisave';
import { platno, vTeksturo } from '../kit/snovi';
import { pravokotnik } from './skupno';
import { besedila } from '../../data/besedila';

export type StanjeNapisa = 'prazno' | 'surovo' | 'pece' | 'peceno' | 'zazgano';
const W = 1024, H = 512, SW = 384, SH = 96;

/** Nasmejana žemljica: krog s polmerom r okoli (0, 0). */
export function narisiZemljico(g: CanvasRenderingContext2D, r: number): void {
  g.save(); g.scale(r, r); g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = '#7d431c'; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
  const p = g.createRadialGradient(-0.2, -0.3, 0.1, 0, 0, 0.9);
  p.addColorStop(0, '#ffdf8e'); p.addColorStop(0.65, '#f9c45c'); p.addColorStop(1, '#eda63c');
  g.fillStyle = p; g.beginPath(); g.ellipse(0, 0, 0.87, 0.86, 0, 0, 7); g.fill();
  g.strokeStyle = '#a65f22'; g.lineWidth = 0.1;
  for (const [x, y, l] of [[-0.36, -0.36, 0.17], [0.02, -0.46, 0.22], [0.4, -0.4, 0.17]] as const) { g.beginPath(); g.moveTo(x - l, y + l * 0.75); g.quadraticCurveTo(x - l * 0.1, y + l * 0.1, x + l, y - l * 0.55); g.stroke(); }
  for (const s of [-1, 1]) {
    g.fillStyle = 'rgba(240,96,70,.6)'; g.beginPath(); g.ellipse(s * 0.53, 0.29, 0.15, 0.11, 0, 0, 7); g.fill();
    g.fillStyle = '#3a1e10'; g.beginPath(); g.ellipse(s * 0.33, 0.07, 0.085, 0.12, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.33 + 0.03, 0.03, 0.034, 0, 7); g.fill();
  }
  g.strokeStyle = '#3a1e10'; g.lineWidth = 0.075; g.beginPath(); g.arc(0, 0.2, 0.17, 0.25, Math.PI - 0.25); g.stroke();
  g.restore();
}

let atlas: { g: CanvasRenderingContext2D; t: CanvasTexture; m: MeshStandardMaterial; mest: number } | undefined;
function vzemi(): NonNullable<typeof atlas> {
  if (atlas) return atlas;
  const [c, g] = platno(W, H);
  g.fillStyle = '#7d431c'; g.fillRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128); narisiZemljico(g, 127); g.restore();
  g.fillStyle = '#ffffff'; g.fillRect(0, 256, 64, 64);
  const t = vTeksturo(c);
  // deloma lasten sij, da so zaslončki berljivi tudi v senci
  const m = new MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new Color(0xffffff), emissiveIntensity: 0.42, color: new Color(0.62, 0.62, 0.62), roughness: 0.85, envMapIntensity: 0.6 });
  m.name = 'nalepke'; atlas = { g, t, m, mest: 0 };
  return atlas;
}

type Slog = { ozadje: string; pisava: string; privzeto: string };
const SLOG: Record<StanjeNapisa, Slog> = {
  prazno: { ozadje: '#174844', pisava: '#cfe6da', privzeto: besedila.nalepke.prazno },
  surovo: { ozadje: '#2f5f86', pisava: '#ffffff', privzeto: besedila.nalepke.surovo },
  pece: { ozadje: '#9a4a12', pisava: '#fff3cf', privzeto: besedila.nalepke.peceSe },
  peceno: { ozadje: '#17642a', pisava: '#ffffff', privzeto: besedila.nalepke.peceno },
  zazgano: { ozadje: '#3a1512', pisava: '#ffc4b4', privzeto: besedila.nalepke.zazgano },
};

/** Simbol stanja v kvadratu s stranico 2 okoli (0, 0): obroč, kapljica, plamen, kljukica, križec. */
function simbol(g: CanvasRenderingContext2D, s: StanjeNapisa, barva: string): void {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = barva; g.beginPath();
  if (s === 'prazno') { g.lineWidth = 0.24; g.setLineDash([0.42, 0.42]); g.arc(0, 0, 0.7, 0, 7); g.stroke(); g.setLineDash([]); }
  else if (s === 'surovo') { g.moveTo(0, -0.95); g.bezierCurveTo(0.3, -0.45, 0.72, -0.05, 0.72, 0.3); g.arc(0, 0.25, 0.72, 0, Math.PI); g.bezierCurveTo(-0.72, -0.05, -0.3, -0.45, 0, -0.95); g.fill(); }
  else if (s === 'pece') {
    g.fillStyle = '#ffd348'; g.moveTo(0.05, -1); g.bezierCurveTo(0.25, -0.5, 0.8, -0.25, 0.72, 0.35); g.bezierCurveTo(0.66, 0.8, 0.3, 0.98, 0, 0.98); g.bezierCurveTo(-0.4, 0.98, -0.74, 0.7, -0.72, 0.25); g.bezierCurveTo(-0.7, -0.1, -0.45, -0.25, -0.4, -0.5); g.bezierCurveTo(-0.2, -0.4, -0.12, -0.25, -0.1, -0.1); g.bezierCurveTo(0.1, -0.3, 0.12, -0.65, 0.05, -1); g.fill();
    g.fillStyle = '#ff7a2e'; g.beginPath(); g.ellipse(0.02, 0.58, 0.3, 0.38, 0, 0, 7); g.fill();
  } else if (s === 'peceno') { g.lineWidth = 0.38; g.moveTo(-0.72, 0.08); g.lineTo(-0.2, 0.6); g.lineTo(0.75, -0.6); g.stroke(); }
  else { g.lineWidth = 0.38; g.moveTo(-0.6, -0.6); g.lineTo(0.6, 0.6); g.moveTo(0.6, -0.6); g.lineTo(-0.6, 0.6); g.stroke(); }
}

export class Nalepke {
  readonly mreza: Mesh;
  private deli: BufferGeometry[] = [];
  private mesto = -1; private kljuc = '';
  /** Trak časa: prvo oglišče v geometriji in smer polne dolžine. */
  private trakI = 0; private trakGeo = -1; private trakOs?: Vector3;
  private delez = 0;
  constructor() { this.mreza = new Mesh(new BufferGeometry(), vzemi().m); this.mreza.name = 'nalepke'; }

  private postavi(g: BufferGeometry, na: V3, kot: V3, sx: number, sy: number, sw: number, sh: number, w: number, h: number): Matrix4 {
    const p = g.getAttribute('position'), uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (sx + (p.getX(i) / w + 0.5) * sw) / W; uv[i * 2 + 1] = 1 - (sy + (0.5 - p.getY(i) / h) * sh) / H; }
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    const m = new Matrix4().compose(new Vector3(...na), new Quaternion().setFromEuler(new Euler(...kot)), new Vector3(1, 1, 1));
    g.applyMatrix4(m); this.deli.push(g.index ? g.toNonIndexed() : g); return m;
  }
  /** `na` je lega podlage iz podlagaZnaka; nalepka leži tik pred njo. */
  znak(r: number, na: V3, kot: V3 = [0, 0, 0]): this {
    const o = new Vector3(0, 0, 0.0042).applyEuler(new Euler(...kot));
    this.postavi(new CircleGeometry(r, 32), [na[0] + o.x, na[1] + o.y, na[2] + o.z], kot, 1, 1, 254, 254, 2 * r, 2 * r); return this;
  }
  zaslon(w: number, na: V3, kot: V3 = [0, 0, 0]): this {
    const a = vzemi(), h = w * (SH / SW); this.mesto = a.mest++ % 10;
    const x = 256 + (this.mesto % 2) * SW, y = Math.floor(this.mesto / 2) * SH;
    const m = this.postavi(new ShapeGeometry(pravokotnik(w, h, h * 0.42), 6), na, kot, x + 1, y + 1, SW - 2, SH - 2, w, h);
    // trak časa: ploskev z belo barvo teksture, ki ji premikamo desni rob
    const t = new BufferGeometry(), x0 = -w * 0.4, y0 = -h * 0.37, y1 = -h * 0.25, z = 0.0009;
    t.setAttribute('position', new BufferAttribute(new Float32Array([x0, y0, z, x0, y0, z, x0, y1, z, x0, y0, z, x0, y1, z, x0, y1, z]), 3));
    t.setAttribute('normal', new BufferAttribute(new Float32Array(18).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    t.setAttribute('uv', new BufferAttribute(new Float32Array(12).map((_, i) => (i % 2 ? 1 - 288 / H : 32 / W)), 2));
    t.applyMatrix4(m); this.trakGeo = this.deli.push(t) - 1;
    this.trakOs = new Vector3(1, 0, 0).transformDirection(m).multiplyScalar(w * 0.8);
    return this;
  }
  koncaj(): this {
    let i = 0; for (let k = 0; k < this.trakGeo; k++) i += this.deli[k]!.getAttribute('position').count;
    this.trakI = i;
    this.mreza.geometry = mergeGeometries(this.deli)!; this.deli = [];
    if (this.mesto >= 0) this.napis('prazno', '', 0);
    return this;
  }
  napis(stanje: StanjeNapisa, besedilo: string, delez: number): void {
    const imaTrak = delez > 0, k = `${stanje}|${besedilo}|${imaTrak}`;
    if (k !== this.kljuc) { this.kljuc = k; const s = SLOG[stanje]; this.narisi(s.ozadje, s.pisava, besedilo || s.privzeto, stanje, imaTrak); }
    const d = Math.min(1, Math.max(0, delez));
    if (Math.abs(d - this.delez) > 0.004 || (d === 0 && this.delez !== 0)) this.raztegni(d);
  }
  besedilo(b: string): void { if (this.kljuc !== `=${b}`) { this.kljuc = `=${b}`; this.narisi('#123f3d', '#ffe27a', b, null, false); } }

  private raztegni(d: number): void {
    const i = this.trakI, os = this.trakOs!, a = this.mreza.geometry.getAttribute('position') as BufferAttribute, e = d - this.delez;
    for (const k of [1, 2, 4]) a.setXYZ(i + k, a.getX(i + k) + os.x * e, a.getY(i + k) + os.y * e, a.getZ(i + k) + os.z * e);
    a.needsUpdate = true; this.delez = d;
  }
  private narisi(ozadje: string, pisava: string, b: string, s: StanjeNapisa | null, trak: boolean): void {
    const { g, t } = vzemi(), x = 256 + (this.mesto % 2) * SW, y = Math.floor(this.mesto / 2) * SH;
    g.save(); g.beginPath(); g.rect(x, y, SW, SH); g.clip(); g.translate(x, y);
    g.fillStyle = ozadje; g.fillRect(0, 0, SW, SH);
    const l = g.createLinearGradient(0, 0, 0, SH); l.addColorStop(0, 'rgba(0,0,0,.28)'); l.addColorStop(0.3, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(255,255,255,.07)');
    g.fillStyle = l; g.fillRect(0, 0, SW, SH);
    if (trak) { g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.roundRect(SW * 0.1 - 5, SH * 0.75 - 4, SW * 0.8 + 10, SH * 0.12 + 8, 10); g.fill(); }
    let v = trak ? 56 : 66; const sir = s ? v * 0.62 : 0, vrzel = s ? 16 : 0;
    g.textBaseline = 'alphabetic'; g.fillStyle = pisava;
    const pis = (): void => { g.font = `800 ${v}px "${BESEDILNA}", sans-serif`; };
    pis(); while (v > 20 && g.measureText(b).width + sir + vrzel > SW - 44) { v -= 2; pis(); }
    const wb = g.measureText(b).width, x0 = (SW - wb - sir - vrzel) / 2, yc = trak ? SH * 0.4 : SH * 0.5;
    g.fillText(b, x0, yc + v * 0.33);
    if (s) { g.translate(x0 + wb + vrzel + sir / 2, yc); g.scale(sir * 0.52, sir * 0.52); simbol(g, s, pisava); }
    g.restore(); t.needsUpdate = true;
  }
}
