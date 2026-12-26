/** Slikano daljno ozadje v kodi: nebo, hribi, mesto. Zgornja polovica platna je pogled skozi izložbo, spodnja pogled skozi kuhinjsko in levo okno. */
import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial } from 'three';
import { mulberry, platno, vTeksturo } from '../kit/snovi';

const W = 2048, H = 1024, V = 512, E0 = -6, E1 = 31; // stopinje višine
type G = CanvasRenderingContext2D;
interface Pas { a0: number; a1: number; y: number }
const PASOVA: Pas[] = [{ a0: -75, a1: 75, y: 0 }, { a0: 75, a1: 285, y: V }];

const rgb = (h: number): [number, number, number] => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const barva = (h: number, a = 1): string => `rgba(${rgb(h).join()},${a})`;
/** Gladka gora: vsota celih valov, da se panorama sklene. */
const greben = (seme: number, valov: number, ostro = 0) => (az: number): number => {
  const q = mulberry(seme); let s = 0, m = 0; const r = (az * Math.PI) / 180;
  for (let k = 1; k <= 6; k++) { const n = Math.round(valov * k * (0.8 + q() * 0.5)), a = 1 / Math.pow(k, ostro ? 0.9 : 1.35), f = q() * 6.28, v = Math.sin(r * n + f); s += (ostro ? 1 - 2 * Math.abs(v) : v) * a; m += a; }
  return s / m;
};

export interface Risba { nebo: readonly [number, number, number]; risi: (g: G, x: (az: number) => number, y: (el: number) => number, m: number, pas: number) => void }

export function ozadje(r: Risba, polmer = 62): Mesh {
  const [c, g] = platno(W, H);
  for (const [i, p] of PASOVA.entries()) {
    const m = W / (p.a1 - p.a0), x = (a: number): number => (a - p.a0) * m, y = (e: number): number => p.y + V - ((e - E0) / (E1 - E0)) * V;
    g.save(); g.beginPath(); g.rect(0, p.y, W, V); g.clip();
    const n = g.createLinearGradient(0, y(E1), 0, y(0)); n.addColorStop(0, barva(r.nebo[0])); n.addColorStop(0.55, barva(r.nebo[1])); n.addColorStop(1, barva(r.nebo[2])); g.fillStyle = n; g.fillRect(0, p.y, W, V);
    r.risi(g, x, y, m, i); g.restore();
  }
  const P: number[] = [], U: number[] = [], I: number[] = [], na = 40, eli = [-40, E0, 6, 18, E1, 60, 89];
  for (const s of PASOVA) {
    const z0 = P.length / 3;
    for (const e of eli) for (let i = 0; i <= na; i++) {
      const a = ((s.a0 + ((s.a1 - s.a0) * i) / na) * Math.PI) / 180, q = (e * Math.PI) / 180, v = Math.max(0.006, Math.min(0.994, (e - E0) / (E1 - E0)));
      P.push(Math.sin(a) * Math.cos(q) * polmer, 1.6 + Math.sin(q) * polmer, -Math.cos(a) * Math.cos(q) * polmer); U.push(0.0005 + (0.999 * i) / na, 1 - (s.y + V * (1 - v)) / H);
    }
    for (let j = 0; j < eli.length - 1; j++) for (let i = 0; i < na; i++) { const a = z0 + j * (na + 1) + i, b = a + na + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); geo.setIndex(I);
  const t = vTeksturo(c), m = new Mesh(geo, new MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); m.name = 'ozadje'; m.frustumCulled = false; m.renderOrder = 2; // za vso neprosojno geometrijo
  return m;
}

/* ---------- risarski deli ---------- */
export function oblak(g: G, x: number, y: number, s: number, zg: number, sp: number, seme: number, a = 1): void {
  const q = mulberry(seme); const kr: [number, number, number][] = []; for (let i = 0; i < 11; i++) { const t = (i / 10) * 2 - 1; kr.push([x + t * s * 1.5, y - (1 - t * t) * s * 0.4 * q(), s * (0.22 + 0.4 * (1 - t * t) * (0.6 + q() * 0.5))]); }
  g.save(); g.globalAlpha = a; const l = g.createLinearGradient(0, y - s, 0, y + s * 0.4); l.addColorStop(0, barva(zg)); l.addColorStop(1, barva(sp)); g.fillStyle = l; g.beginPath(); for (const [cx, cy, r] of kr) { g.moveTo(cx + r, cy); g.ellipse(cx, cy, r, r * 0.8, 0, 0, 7); } g.fill(); g.restore();
}
export function hribi(g: G, x: (a: number) => number, y: (e: number) => number, o: { seme: number; valov: number; vis: number; am: number; zg: number; sp: number; ostro?: boolean; krosnje?: number; sneg?: number; dno?: number }): void {
  const f = greben(o.seme, o.valov, o.ostro ? 1 : 0), a0 = -80, a1 = 290, l = g.createLinearGradient(0, y(o.vis + o.am), 0, y(o.dno ?? 0)); l.addColorStop(0, barva(o.zg)); l.addColorStop(1, barva(o.sp));
  const crta = (dy = 0): void => { g.beginPath(); g.moveTo(x(a0), y(-6)); for (let a = a0; a <= a1; a += 0.35) g.lineTo(x(a), y(o.vis + f(a) * o.am + dy)); g.lineTo(x(a1), y(-6)); g.closePath(); };
  g.fillStyle = l; crta(); g.fill();
  if (o.krosnje) { const q = mulberry(o.seme + 5); for (let a = a0; a < a1; a += 0.42) { const e = o.vis + f(a) * o.am, m = q(); for (let k = 0; k < 3; k++) { const ee = e - k * (0.5 + q() * 1.4) + 0.12; g.fillStyle = barva(m > 0.5 ? o.zg : o.krosnje, 0.55); g.beginPath(); g.ellipse(x(a + q() * 0.6), y(ee), 4 + q() * 5, 4 + q() * 4, 0, 0, 7); g.fill(); } } }
  if (o.sneg) { g.save(); crta(); g.clip(); const q = mulberry(o.seme); g.fillStyle = barva(o.sneg); g.beginPath(); g.moveTo(x(a0), y(30)); for (let a = a0; a <= a1; a += 0.5) { const e = o.vis + f(a) * o.am; g.lineTo(x(a), y(Math.min(e, o.vis + o.am * 0.12) - (q() * 0.5 + 0.2) * o.am * 0.55)); } g.lineTo(x(a1), y(30)); g.fill(); g.restore(); }
}
/** Vrsta hišic v daljavi. */
export function mestece(g: G, x: (a: number) => number, y: (e: number) => number, m: number, a0: number, a1: number, e0: number, v: number, o: { stene: number[]; strehe: number[]; okna: number; seme: number; vrst?: number; sij?: boolean }): void {
  const q = mulberry(o.seme);
  for (let r = (o.vrst ?? 2) - 1; r >= 0; r--) for (let a = a0; a < a1;) {
    const w = v * (0.9 + q() * 1.1), h = v * (0.7 + q() * 0.6), b = e0 + r * v * 0.75, X = x(a), Y = y(b), pw = w * m, ph = Math.abs(y(b + h) - Y);
    g.fillStyle = barva(o.stene[Math.floor(q() * o.stene.length)]!); g.fillRect(X, Y - ph, pw, ph + 14);
    g.fillStyle = barva(o.strehe[Math.floor(q() * o.strehe.length)]!); g.beginPath(); g.moveTo(X - 2, Y - ph); g.lineTo(X + pw * 0.2, Y - ph - ph * 0.42); g.lineTo(X + pw * 0.8, Y - ph - ph * 0.42); g.lineTo(X + pw + 2, Y - ph); g.fill();
    const n = Math.max(2, Math.round(pw / 11)); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { g.fillStyle = barva(o.sij && q() > 0.45 ? 0xffcf6e : o.okna, 0.85); g.fillRect(X + (pw * (i + 0.32)) / n, Y - ph + 3 + k * ph * 0.46, (pw / n) * 0.36, ph * 0.24); }
    a += w * (0.95 + q() * 0.25);
  }
}
export function stolp(g: G, X: number, Y: number, h: number, stena: number, kapa: number, sij = false): void {
  const w = h * 0.2; g.fillStyle = barva(stena); g.fillRect(X - w / 2, Y - h * 0.62, w, h * 0.62); g.fillStyle = barva(kapa); g.beginPath(); g.moveTo(X - w * 0.66, Y - h * 0.6); g.quadraticCurveTo(X - w * 0.3, Y - h * 0.72, X, Y - h); g.quadraticCurveTo(X + w * 0.3, Y - h * 0.72, X + w * 0.66, Y - h * 0.6); g.fill(); g.fillStyle = barva(sij ? 0xffd070 : 0x56707a); g.fillRect(X - w * 0.16, Y - h * 0.52, w * 0.32, h * 0.13);
}
export function drevesca(g: G, x: (a: number) => number, y: (e: number) => number, a0: number, a1: number, e: number, v: number, b: number[], seme: number): void {
  const q = mulberry(seme); for (let a = a0; a < a1; a += v * (0.35 + q() * 0.4)) for (let k = 0; k < 6; k++) { g.fillStyle = barva(b[Math.floor(q() * b.length)]!, 0.9); const r = v * (0.25 + q() * 0.25) * 12; g.beginPath(); g.ellipse(x(a + (q() - 0.5) * v * 0.7), y(e + q() * v * 0.8), r, r * 0.9, 0, 0, 7); g.fill(); }
}
export { barva as cssBarva };
