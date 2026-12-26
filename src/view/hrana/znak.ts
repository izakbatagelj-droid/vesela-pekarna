import type { Matrix4 } from 'three';
import { mat, me, type Zmes } from './zmes';

const RJ = 0x8c4f1c, RU = 0xf9c04c, OK = 0x33241c, LI = 0xf58a5f;
const ZAREZE = [[-0.4, 0.38, -0.12, 0.72], [-0.06, 0.42, 0.24, 0.76], [0.29, 0.38, 0.54, 0.6]] as const;

/** 2D-znak igre: nasmejana žemljica. (x, y) je središče, r polmer z obrobo. */
export function znakZemljica(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const h = (v: number): string => `#${v.toString(16).padStart(6, '0')}`;
  c.save(); c.translate(x, y); c.scale(r, r); c.lineCap = 'round'; c.lineJoin = 'round';
  const oval = (rx: number, ry: number): void => { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); };
  oval(1, 0.94); c.fillStyle = h(RJ); c.fill();
  oval(0.875, 0.815);
  const g = c.createRadialGradient(-0.2, -0.3, 0.1, 0, 0, 0.95); g.addColorStop(0, '#ffd77a'); g.addColorStop(0.65, h(RU)); g.addColorStop(1, '#ee9f33'); c.fillStyle = g; c.fill();
  c.strokeStyle = h(RJ); c.lineWidth = 0.1;
  for (const [a, b, d, e] of ZAREZE) { c.beginPath(); c.moveTo(a, -b); c.quadraticCurveTo((a + d) / 2 - 0.08, -(b + e) / 2 - 0.05, d, -e); c.stroke(); }
  for (const s of [-1, 1]) {
    c.fillStyle = h(OK); c.beginPath(); c.ellipse(s * 0.33, 0.1, 0.085, 0.115, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.33 - 0.025, 0.055, 0.032, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(245,138,95,.85)'; c.beginPath(); c.ellipse(s * 0.56, 0.29, 0.125, 0.095, 0, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = h(OK); c.lineWidth = 0.075; c.beginPath(); c.arc(0, 0.2, 0.17, 0.12 * Math.PI, 0.88 * Math.PI); c.stroke();
  c.restore();
}

/** Isti znak kot relief v ravnini xy, obrnjen proti +z. */
export function dodajZnak(h: Zmes, m: Matrix4, r: number, o: { podlaga?: number; lod?: 0 | 1 } = {}): void {
  const nu = o.lod === 0 ? 20 : 32, e = r * 0.022, L = 0.3;
  const disk = (x: number, y: number, rx: number, ry: number, z: number, b: number, n: number, rob = 0): void => {
    h.ploskev(n, rob ? 3 : 1, (u, v, p) => { const a = u * Math.PI * 2, j = Math.round(v * (rob ? 3 : 1)), q = rob ? [1, 1, 0.97, 0][j]! : 1 - j, zz = rob ? [z - rob, z - rob * 0.25, z, z][j]! : z; p.set((x + Math.sin(a) * rx * q) * r, (y + Math.cos(a) * ry * q) * r, zz); }, (c) => c.je(b, L), { m, zu: true, obrni: true });
  };
  if (o.podlaga !== undefined) disk(0, 0, 1.16, 1.1, e * 1.0, o.podlaga, nu, e);
  const z = o.podlaga !== undefined ? e * 2 : e * 1.6;
  disk(0, 0, 1, 0.94, z, RJ, nu, e); disk(0, 0, 0.875, 0.815, z + e * 0.8, RU, nu, e * 0.7);
  const crta = (T: [number, number][], w: number, b: number, zz: number): void => { // trak s koničastima koncema
    const n = T.length - 1; h.ploskev(n, 1, (u, v, p) => { const i = Math.round(u * n), A = T[Math.max(0, i - 1)]!, B = T[Math.min(n, i + 1)]!, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, k = (v - 0.5) * w * Math.pow(Math.sin(me(0.14, 0.86, u) * Math.PI), 0.5); p.set((T[i]![0] - (dy / l) * k) * r, (T[i]![1] + (dx / l) * k) * r, zz); }, (c) => c.je(b, L), { m });
  };
  const z1 = z + e * 1.6;
  for (const [a, b, d, f] of ZAREZE) crta([0, 0.25, 0.5, 0.75, 1].map((t) => { const cx = (a + d) / 2 - 0.08, cy = (b + f) / 2 + 0.05, q = 1 - t; return [q * q * a + 2 * q * t * cx + t * t * d, q * q * b + 2 * q * t * cy + t * t * f]; }), 0.125, RJ, z1);
  for (const s of [-1, 1]) { disk(s * 0.33, -0.1, 0.085, 0.115, z1 + e * 0.2, OK, 10); disk(s * 0.33 - 0.025, -0.055, 0.032, 0.032, z1 + e * 0.5, 0xffffff, 6); disk(s * 0.56, -0.29, 0.125, 0.095, z1, LI, 12); }
  crta(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * me(1.12, 1.88, i / 8); return [Math.cos(a) * 0.17, -0.2 + Math.sin(a) * 0.17] as [number, number]; }), 0.095, OK, z1 + e * 0.2);
}
export function plosticaZnaka(h: Zmes, r: number): void { dodajZnak(h, mat([0, 0, 0]), r); }
