/**
 * Zunanjost: prava geometrija z zapečeno svetlobo (sonce s sencami, nebo, zastrtost, meglica) in enim materialom brez luči.
 * V Gradniku so oznake snovi tu dogovorjene: glina = navadno, les = teksturirano, lesk = listje, ki niha (uv = moč, zamik), sij = sveti samo.
 */
import { BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type Texture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gradnik, krogla, preoblikuj, skatla, valj, vrtenina, type V3 } from '../kit/geo';
import { mulberry, platno, snovDodatna, vTeksturo } from '../kit/snovi';
import { Kup, mesaj, odtenek, Zastrtost, type Uv4 } from './pomoc';

export interface LucZunaj { smer: V3; sonce: number; moc: number; zgoraj: number; spodaj: number; mocNeba: number; megla: number; doseg: number; sence?: number }

let tz: Texture | undefined;
const A = 1024;
/** Tlak in kritina; bel kot za vse neteksturirane dele. */
function teksturaZunaj(): Texture {
  if (tz) return tz;
  const [c, g] = platno(A, A), r = mulberry(21); g.fillStyle = '#fff'; g.fillRect(0, 0, A, A);
  // tlak 512 × 512, brez šiva
  g.save(); g.translate(512, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); g.fillStyle = '#b3a79c'; g.fillRect(0, 0, 512, 512);
  for (let v = 0; v < 8; v++) {
    const m = 5, zam = [0]; for (let i = 1; i < m; i++) zam.push(zam[i - 1]! + 512 / m + (r() - 0.5) * 34); const pr = r() * 100;
    for (let i = 0; i < m; i++) {
      const x0 = zam[i]! + pr, x1 = (i + 1 < m ? zam[i + 1]! : 512) + pr, s = 222 + Math.floor(r() * 33), b = `rgb(${s},${s - 6 - r() * 6},${s - 12 - r() * 12})`;
      for (const o of [0, -512]) { g.fillStyle = 'rgba(80,60,50,.35)'; g.beginPath(); g.roundRect(x0 + o + 5, v * 64 + 7, x1 - x0 - 8, 54, 22); g.fill(); g.fillStyle = b; g.beginPath(); g.roundRect(x0 + o + 4, v * 64 + 4, x1 - x0 - 8, 54, 22); g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 + o + 22, v * 64 + 8); g.lineTo(x1 + o - 24, v * 64 + 8); g.stroke(); }
    }
  }
  g.restore();
  // korci 256 × 256: 4 vrste po 5
  g.save(); g.translate(512, 512); g.beginPath(); g.rect(0, 0, 320, 256); g.clip(); g.fillStyle = '#9b8278'; g.fillRect(0, 0, 320, 256);
  for (let v = 4; v >= -1; v--) for (let i = -1; i < 6; i++) { const s = 226 + r() * 29, x = i * 64 + (v & 1 ? 32 : 0), y = v * 64; g.fillStyle = 'rgba(70,30,20,.4)'; g.beginPath(); g.roundRect(x + 2, y - 20, 60, 92, 28); g.fill(); g.fillStyle = `rgb(${s},${s - 10},${s - 16})`; g.beginPath(); g.roundRect(x + 3, y - 24, 58, 88, 28); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 18, y - 10); g.lineTo(x + 18, y + 44); g.stroke(); }
  g.restore();
  // deske za stojnice
  g.save(); g.translate(512, 800); for (let i = 0; i < 3; i++) { g.fillStyle = `rgb(${236 - i * 8},${228 - i * 8},${218 - i * 8})`; g.fillRect(0, i * 64, 384, 64); g.fillStyle = 'rgba(80,40,20,.5)'; g.fillRect(0, i * 64, 384, 4); for (let k = 0; k < 8; k++) { g.strokeStyle = 'rgba(120,70,35,.16)'; g.lineWidth = 2; const y = i * 64 + 8 + r() * 50; g.beginPath(); g.moveTo(0, y); g.lineTo(384, y + r() * 6); g.stroke(); } } g.restore();
  tz = vTeksturo(c); return tz;
}
const kos = (x: number, y: number, w: number, h: number): Uv4 => [(x + 3) / A, 1 - (y + h - 3) / A, (x + w - 3) / A, 1 - (y + 3) / A];
export const UV_TLAK = kos(512, 0, 512, 512), UV_KORCI = kos(512, 512, 320, 256), UV_DESKE = kos(512, 800, 384, 192);
const BELO = 100 / A;

export const CAS = { value: 0 };
export const snovZunaj = (): MeshBasicMaterial => snovDodatna('zunaj', () => {
  const m = new MeshBasicMaterial({ vertexColors: true, map: teksturaZunaj(), toneMapped: false, fog: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.cas = CAS;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 veter;\nuniform float cas;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float vs = sin(cas * 1.15 + veter.y) + 0.5 * sin(cas * 2.3 + veter.y * 2.7);
      transformed += vec3(vs, 0.35 * cos(cas * 1.6 + veter.y * 1.9), 0.6 * cos(cas * 0.9 + veter.y)) * veter.x;`);
  };
  return m;
}) as MeshBasicMaterial;

/** Zapeče svetlobo in vrne eno geometrijo. Teren in stavbe mečejo senco, listje jo meče tudi. */
export function zapeciZunaj(g: Gradnik, L: LucZunaj, senci = true): BufferGeometry {
  const deli = [...g.geometrije()], smer = new Vector3(...L.smer).normalize(), z = senci ? new Zastrtost(deli.filter(([id]) => id !== 'sij').map(([, x]) => x)) : null;
  const S = new Color(L.sonce).multiplyScalar(L.moc), Z = new Color(L.zgoraj).multiplyScalar(L.mocNeba), T = new Color(L.spodaj).multiplyScalar(L.mocNeba), M = new Color(L.megla), o = new Color(), N = new Vector3();
  const ven: BufferGeometry[] = [];
  for (const [id, x] of deli) {
    const p = x.getAttribute('position'), n = x.getAttribute('normal'), c = x.getAttribute('color'), uv = x.getAttribute('uv'), v = new Float32Array(p.count * 2);
    const so = z && id !== 'sij' && id !== 'lesk' ? z.sonce(x, smer) : null, ao = z && (id === 'glina' || id === 'les') ? z.faktorji(x, 6, 1.1, 0.75, (_a, b, q) => b < 1.6 && q > -13.5 && q < -3.9) : null;
    for (let i = 0; i < p.count; i++) {
      if (id === 'lesk') { v[i * 2] = uv.getX(i); v[i * 2 + 1] = uv.getY(i); }
      if (id !== 'les') uv.setXY(i, BELO, BELO);
      o.fromBufferAttribute(c, i);
      const d = Math.max(0, Math.hypot(p.getX(i), p.getZ(i)) - 9), me = 1 - Math.exp(-d / L.doseg);
      if (id !== 'sij') {
        N.fromBufferAttribute(n, i).normalize(); const h = N.y * 0.5 + 0.5, a = ao ? ao[i]! : 1, l = Math.max(0, id === 'lesk' ? N.dot(smer) * 0.5 + 0.5 : N.dot(smer) * 0.8 + 0.2) * (so ? (1 - (L.sence ?? 0.85)) + (L.sence ?? 0.85) * so[i]! : 1);
        o.setRGB(o.r * ((T.r + (Z.r - T.r) * h) * a + S.r * l), o.g * ((T.g + (Z.g - T.g) * h) * a + S.g * l), o.b * ((T.b + (Z.b - T.b) * h) * a + S.b * l));
        o.lerp(M, me);
      } else o.lerp(M, me * 0.35);
      c.setXYZ(i, o.r, o.g, o.b);
    }
    x.deleteAttribute('normal'); x.setAttribute('veter', new BufferAttribute(v, 2)); ven.push(x);
  }
  const r = ven.length === 1 ? ven[0]! : mergeGeometries(ven, false)!;
  // 16-bitne barve: dovolj natančno in pol manj pomnilnika
  const c = r.getAttribute('color'), b = new Uint16Array(c.count * 3); for (let i = 0; i < b.length; i++) b[i] = Math.min(65535, Math.max(0, Math.round((c.array as Float32Array)[i]! * 65535)));
  r.setAttribute('color', new BufferAttribute(b, 3, true)); r.computeBoundingSphere();
  return r;
}
export function mrezaZunaj(g: Gradnik, L: LucZunaj, ime: string, senci = false): Mesh {
  const m = new Mesh(zapeciZunaj(g, L, senci), snovZunaj()); m.name = ime; return m;
}

/* ---------- gradniki pokrajine ---------- */

/** Vodoravna ploskev iz celic; tekstura se ponavlja na 2 m. */
export function teren(g: Gradnik, x0: number, x1: number, z0: number, z1: number, korak: number, barva: (x: number, z: number) => number, tlak = true, y: (x: number, z: number) => number = () => 0): void {
  const k = new Kup(), nx = Math.round((x1 - x0) / korak), nz = Math.round((z1 - z0) / korak), mn = Math.max(1, Math.round(2 / korak)), [u0, v0, u1, v1] = UV_TLAK;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * korak, z = z0 + j * korak, X = x + korak, Z = z + korak, a = (i % mn) / mn, b = (j % mn) / mn, e = 1 / mn;
    const U = (q: number): number => u0 + (u1 - u0) * q, V = (q: number): number => v1 - (v1 - v0) * q, h = 0.01;
    const no = tlak ? 0 : 1, nn = (p: number, q: number): V3 => (no ? [(y(p - h, q) - y(p + h, q)) / (2 * h), 1, (y(p, q - h) - y(p, q + h)) / (2 * h)] : [0, 1, 0]);
    const z0i = k.p.length / 3;
    k.stiri([x, y(x, Z), Z], [X, y(X, Z), Z], [X, y(X, z), z], [x, y(x, z), z], [0, 1, 0], [[U(a), V(b + e)], [U(a + e), V(b + e)], [U(a + e), V(b)], [U(a), V(b)]], [barva(x, Z), barva(X, Z), barva(X, z), barva(x, z)]);
    if (no) [[x, Z], [X, Z], [X, z], [x, z]].forEach(([p, q], c) => { const t = nn(p!, q!), l = Math.hypot(...t); k.n.splice((z0i + c) * 3, 3, t[0] / l, t[1] / l, t[2] / l); });
  }
  g.surovo(tlak ? 'les' : 'glina', k.geometrija());
}

/** Ploskvica listja: romb z dano normalo. */
function krpa(k: Kup, x: number, y: number, z: number, n: V3, s: number, kot: number, barva: Color, v: number, w: number): void {
  const l = Math.hypot(n[0], n[2]) || 1, ax = -n[2] / l, az = n[0] / l, bx = n[1] * az, by = n[2] * ax - n[0] * az, bz = -n[1] * ax;
  const c = Math.cos(kot), si = Math.sin(kot), z0 = k.p.length / 3;
  const t = (p: number, q: number): void => { const u = p * c - q * si, r = p * si + q * c; k.oglisce(x + ax * u + bx * r, y + by * r, z + az * u + bz * r, n[0], n[1], n[2], v, w, barva); };
  t(0, -s); t(s * 0.56, 0.05 * s); t(0, s); t(-s * 0.56, 0.05 * s); k.i.push(z0, z0 + 1, z0 + 2, z0, z0 + 2, z0 + 3);
}
const _c = new Color(), _d = new Color();

export interface Drevo { x: number; z: number; y?: number; deblo: number; r: number; seme: number; temna?: number; srednja?: number; svetla?: number; listov?: number; list?: number; splosc?: number; deb?: number; lub?: number; plodovi?: { barva: number; n: number; r: number } }
export function drevo(g: Gradnik, d: Drevo): void {
  const q = mulberry(d.seme * 131 + 7), { x, z, y = 0, deblo: h, r, temna = 0x3f8a2c, srednja = 0x7fbf3a, svetla = 0xcfe45a, listov = 420, splosc = 0.82, lub = 0x9a6a44 } = d, D = d.deb ?? r * 0.11;
  const nag = (q() - 0.5) * 0.12;
  g.dodaj(preoblikuj(valj(D * 0.8, D * 1.35, h + r * 0.5, 9), (v) => { const t = (v.y + (h + r * 0.5) / 2) / (h + r * 0.5); v.x += Math.sin(t * 2.4) * nag; const rz = 1 + 0.35 * Math.max(0, 0.12 - t) / 0.12; v.x *= rz; v.z *= rz; }), { barva: lub, na: [x, y + (h + r * 0.5) / 2, z] });
  const cy = y + h + r * splosc * 0.85, k = new Kup(), n = Math.max(4, Math.round(listov / 42)), bl: [number, number, number, number][] = [[x, cy, z, r * 0.66]];
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + q(), l = r * 0.8; g.dodaj(valj(D * 0.3, D * 0.55, l, 6), { barva: lub, na: [x + Math.cos(a) * l * 0.3, y + h + l * 0.25, z + Math.sin(a) * l * 0.3], kot: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75] }); }
  for (let i = 0; i < n; i++) { const f = i * 2.4 + q() * 0.6, yy = 1 - ((i + 0.5) / n) * 1.75, s = Math.sqrt(Math.max(0, 1 - yy * yy)); bl.push([x + Math.cos(f) * s * r * 0.66, cy + yy * r * 0.62 * splosc, z + Math.sin(f) * s * r * 0.66, r * (0.36 + q() * 0.14)]); }
  const barv = (yy: number, ven: Color): Color => { const t = Math.max(0, Math.min(1, (yy - (cy - r * splosc)) / (2 * r * splosc))) + (q() - 0.5) * 0.32; ven.set(temna); return t < 0.5 ? ven.lerp(_d.set(srednja), Math.max(0, t * 2)) : ven.set(srednja).lerp(_d.set(svetla), Math.min(1, t * 2 - 1)); };
  for (const [a, b, c, R] of bl) g.dodaj(krogla(R * 0.93, 8, 5), { barva: (_x, yy, _z, _a, _b, _c2, ven) => { barv(b + yy, ven).multiplyScalar(0.86); }, na: [a, b, c] });
  const na = Math.round(listov / bl.length), ls = d.list ?? Math.min(0.13, r * 0.085);
  for (const [a, b, c, R] of bl) for (let i = 0; i < na; i++) {
    const yy = 1 - ((i + q()) / na) * 1.85, f = i * 2.4 + q(), s = Math.sqrt(Math.max(0, 1 - yy * yy)), nn: V3 = [Math.cos(f) * s, yy, Math.sin(f) * s], o = R * (0.98 + q() * 0.14);
    krpa(k, a + nn[0] * o, b + nn[1] * o, c + nn[2] * o, [nn[0] + (q() - 0.5) * 0.5, nn[1] + 0.25, nn[2] + (q() - 0.5) * 0.5], ls * (0.8 + q() * 0.6), q() * 6, barv(b + yy * R, _c), r * 0.018, a * 0.7 + c * 0.4 + q());
  }
  if (d.plodovi) for (let i = 0; i < d.plodovi.n; i++) { const e = bl[1 + (i % (bl.length - 1))]!, f = i * 1.9, yy = -0.35 + 0.5 * q(), s = Math.sqrt(1 - yy * yy); g.dodaj(krogla(d.plodovi.r, 10, 7), { barva: odtenek(d.plodovi.barva, 0.92 + q() * 0.1), na: [e[0] + Math.cos(f) * s * e[3], e[1] + yy * e[3], e[2] + Math.abs(Math.sin(f)) * s * e[3] + 0.04], merilo: [1, 1.25, 1] }); }
  g.surovo('lesk', k.geometrija());
}
/** Vrba žalujka: viseči prameni listja. */
export function vrba(g: Gradnik, x: number, z: number, y: number, h: number, r: number, seme: number): void {
  const q = mulberry(seme * 17), k = new Kup();
  g.dodaj(valj(r * 0.08, r * 0.14, h, 8), { barva: 0x7a5a3c, na: [x, y + h / 2, z] });
  g.dodaj(krogla(r * 0.72, 10, 7), { barva: 0x7a9c3a, na: [x, y + h, z], merilo: [1, 0.6, 1] });
  for (let i = 0; i < 46; i++) {
    const f = i * 2.4, s = Math.sqrt((i + 0.5) / 46), px = x + Math.cos(f) * s * r, pz = z + Math.sin(f) * s * r, py = y + h + r * 0.45 * Math.sqrt(1 - s * s * 0.95), dl = (0.5 + 0.5 * q()) * (py - y) * (0.35 + 0.55 * s), m = 9;
    for (let j = 0; j < m; j++) { const t = j / m; _c.set(mesaj(0xa9c24a, 0x5f8a33, t * 0.8 + q() * 0.2)); krpa(k, px + (q() - 0.5) * 0.06 + Math.cos(f) * t * 0.1, py - t * dl, pz + (q() - 0.5) * 0.06, [Math.cos(f) * 0.8, 0.35, Math.sin(f) * 0.8 + 0.4], r * 0.115, (q() - 0.5) * 0.4, _c, 0.05 * t * r, px + pz); }
  }
  g.surovo('lesk', k.geometrija());
}
/** Smreka; sneg = 0..1, lučke. */
export function smreka(g: Gradnik, x: number, z: number, h: number, r: number, sneg: number, lucke: number, seme = 1): void {
  const q = mulberry(seme * 13), n = 6;
  g.dodaj(valj(r * 0.1, r * 0.14, h * 0.2, 7), { barva: 0x6b4327, na: [x, h * 0.08, z] });
  for (let i = 0; i < n; i++) {
    const t = i / n, R = r * (1 - t * 0.86), y0 = h * (0.12 + t * 0.8), H = h * 0.3 * (1 - t * 0.35);
    const g2 = new CylinderGeometry(R * 0.1, R, H, 14, 2, true), bela = 0xffffff;
    preoblikuj(g2, (v) => { const a = Math.atan2(v.z, v.x), zb = Math.round((a / 6.2832) * 14) & 1; if (v.y < -H * 0.3) { const m = zb ? 1.08 : 0.78; v.x *= m; v.z *= m; v.y += zb ? -H * 0.1 : H * 0.12; } else if (v.y < H * 0.2) { v.x *= 1.12; v.z *= 1.12; } });
    g.dodaj(g2, { barva: (px, y, pz, _a, _b, _c2, c) => { const zb = Math.round((Math.atan2(pz, px) / 6.2832) * 14) & 1, rob = y < -H * 0.3; void zb; c.set(sneg && !rob ? bela : sneg ? 0x2f8a62 : mesaj(0x1f5c40, 0x3f8f58, (y + H / 2) / H)); }, na: [x, y0 + H / 2, z], kot: [0, i * 0.5, 0] });
    if (lucke) for (let j = 0; j < lucke; j++) { const a = j * (6.283 / lucke) + i * 0.7 + q() * 0.3; g.dodaj(krogla(Math.min(0.045, r * 0.05), 5, 4), { barva: [0xffe08a, 0xffb347, 0xff7a5c, 0xffe9b0][(i + j) % 4]!, snov: 'sij', na: [x + Math.cos(a) * R * 0.93, y0 + H * 0.12, z + Math.sin(a) * R * 0.93] }); }
  }
  g.dodaj(krogla(Math.min(0.09, h * 0.035), 8, 6), { barva: lucke ? 0xffd860 : 0xf4f8ff, snov: lucke ? 'sij' : 'glina', na: [x, h * 1.13, z] });
}

const ravn = (w: number, h: number): BufferGeometry => new PlaneGeometry(w, h);
export interface Hisa { x: number; z: number; w: number; h: number; d?: number; kot?: number; barva: number; streha?: number; strop?: number; nad?: number; oken: number; polkna?: number | null; sneg?: boolean; noc?: number; merilo?: number; vrata?: number | null; dimnik?: boolean; mansarda?: boolean; les?: boolean; y?: number }
export function hisa(ven: Gradnik, o: Hisa): void {
  const g = new Gradnik(), { w, h, d = 3, barva, streha = 0xe2683f, strop: vs = w * 0.24, nad = 2, oken, polkna = 0x3c7f6c, sneg = false, noc = 0 } = o, r = mulberry(Math.round(o.x * 13 + o.z * 7 + 99));
  g.dodaj(skatla(w, h, d), { snov: noc > 0.8 ? 'sij' : 'glina', barva: (_x, y, _z, _a, _b, _c2, c) => { c.set(odtenek(noc > 0.8 ? mesaj(barva, 0x54406a, 0.55) : barva, 0.93 + 0.07 * (y / h + 0.5))); }, na: [0, h / 2, -d / 2] });
  g.dodaj(skatla(w + 0.06, h * 0.09, d + 0.06), { barva: odtenek(barva, 0.78), na: [0, h * 0.045, -d / 2] }); g.dodaj(skatla(w + 0.14, 0.09, d + 0.14), { barva: 0xfff4e2, na: [0, h - 0.02, -d / 2] });
  // dvokapna streha, sleme po x
  const k = new Kup(), pr = 0.22, a = vs, gl = d / 2 + pr, [u0, v0, u1, v1] = UV_KORCI, nx = Math.max(2, Math.round(w / 1.1)), W = w / 2 + pr;
  const ploskev = (sm: number, dy: number, bb: number, tex: boolean, W2: number, raz: number): void => {
    const L = Math.hypot(gl, a), n: V3 = [0, gl / L, (sm * a) / L], K = tex ? k : ks;
    for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) {
      const xa = -W2 + (2 * W2 * i) / nx, xb = -W2 + (2 * W2 * (i + 1)) / nx, ta = j / 2, tb = (j + 1) / 2, P2 = (x: number, t: number): V3 => [x, h + a * t - 0.06 + dy, -d / 2 + sm * gl * raz * (1 - t)];
      const uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const, b = odtenek(bb, 0.94 + r() * 0.12);
      if (sm > 0) K.stiri(P2(xa, ta), P2(xb, ta), P2(xb, tb), P2(xa, tb), n, uv, b); else K.stiri(P2(xb, ta), P2(xa, ta), P2(xa, tb), P2(xb, tb), n, uv, b);
    }
  };
  const ks = new Kup();
  ploskev(1, 0, streha, true, W, 1); ploskev(-1, 0, streha, true, W, 1);
  if (sneg) { ploskev(1, 0.13, 0xf6f9ff, false, W + 0.03, 1.02); ploskev(-1, 0.13, 0xf6f9ff, false, W + 0.03, 1.02); for (let i = 0; i < Math.round(w * 2.4); i++) g.dodaj(krogla(0.12 + r() * 0.07, 7, 5), { barva: 0xf6f9ff, na: [-W + 0.1 + (i / Math.round(w * 2.4)) * 2 * W, h + 0.02, -d / 2 + gl], merilo: [1.6, 0.85, 1] }); }
  for (const s of [-1, 1]) { // zatrep
    const e: V3[] = [[s * w / 2, h, -d], [s * w / 2, h, 0], [s * w / 2, h + a * 0.94, -d / 2]]; const z0 = ks.p.length / 3; _c.set(barva); e.forEach((t) => ks.oglisce(...t, s, 0, 0, 0, 0, _c)); if (s > 0) ks.i.push(z0 + 1, z0, z0 + 2); else ks.i.push(z0, z0 + 1, z0 + 2);
  }
  g.dodaj(skatla(2 * W, 0.08, 0.1), { barva: o.les ? 0x7a4a2a : 0xfff0dc, na: [0, h - 0.05, -d / 2 + gl] });
  if (o.dimnik !== false) { g.dodaj(skatla(0.34, 0.9, 0.34), { barva: 0xd9a58a, na: [w * 0.27, h + a * 0.85, -d / 2 + 0.2] }); g.dodaj(skatla(0.44, 0.1, 0.44), { barva: sneg ? 0xf6f9ff : 0xb5694a, na: [w * 0.27, h + a * 0.85 + 0.48, -d / 2 + 0.2], merilo: [1, sneg ? 2 : 1, 1] }); }
  g.surovo('les', k.geometrija()); g.surovo('glina', ks.geometrija());
  // okna
  const et = h / nad, ow = Math.min(0.62, (w / oken) * 0.42), oh = Math.min(et * 0.52, ow * 1.55), sv = (y: number, c: Color, b: number, t: number): void => { c.set(mesaj(b, t, y / oh + 0.5)); };
  const okno = (x: number, y: number, z: number, rot: number): void => {
    const q = new Gradnik(), sije = noc > 0 && r() < noc;
    q.dodaj(ravn(ow + 0.14, oh + 0.14), { barva: o.les ? 0x8a5632 : 0xfffaf0 });
    q.dodaj(ravn(ow, oh), { barva: (_x, yy, _z, _a, _b, _c2, c) => { if (sije) sv(yy, c, 0xffb347, 0xffe29a); else sv(yy, c, noc ? 0x31507a : 0x4a7f92, noc ? 0x44639a : 0x9fd0dc); }, snov: sije ? 'sij' : 'glina', na: [0, 0, 0.02] });
    q.dodaj(ravn(0.04, oh), { barva: 0xfffaf0, na: [0, 0, 0.04] }); q.dodaj(ravn(ow, 0.04), { barva: 0xfffaf0, na: [0, oh * 0.12, 0.04] });
    q.dodaj(skatla(ow + 0.2, 0.06, 0.12), { barva: sneg ? 0xf6f9ff : 0xf0dcc0, na: [0, -oh / 2 - 0.09, 0.04] });
    if (polkna !== null) for (const s of [-1, 1]) q.dodaj(ravn(ow * 0.42, oh + 0.08), { barva: polkna, na: [s * (ow * 0.73 + 0.06), 0, 0.045] });
    if (!sneg && r() > 0.7) for (let i = 0; i < 4; i++) q.dodaj(krogla(0.075, 6, 4), { barva: i % 2 ? 0xe8452f : 0x5a9a3a, na: [-ow / 2 + (i * ow) / 3, -oh / 2 + 0.0, 0.1] });
    g.vkljuci(q, [x, y, z], [0, rot, 0]);
  };
  const vr = o.vrata === undefined ? Math.floor(oken / 2) : o.vrata;
  for (let e = 0; e < nad; e++) for (let i = 0; i < oken; i++) { const x = -w / 2 + (w * (i + 0.5)) / oken; if (e === 0 && i === vr) { g.dodaj(skatla(ow * 1.35 + 0.16, et * 0.78 + 0.08, 0.08), { barva: 0xf3e2c8, na: [x, et * 0.39, 0.02] }); g.dodaj(skatla(ow * 1.35, et * 0.78, 0.08), { barva: polkna ?? 0x8a5632, na: [x, et * 0.38, 0.045] }); } else okno(x, et * (e + 0.55), 0.025, 0); }
  if (Math.abs(o.kot ?? 0) > 0.05) for (const s of [(o.kot ?? 0) > 0 ? 1 : -1]) for (let e = 0; e < nad; e++) okno(s * (w / 2 + 0.025), et * (e + 0.55), -d / 2, (s * Math.PI) / 2);
  ven.vkljuci(g, [o.x, o.y ?? 0, o.z], [0, o.kot ?? 0, 0], o.merilo ?? 1);
}
export function cerkev(ven: Gradnik, x: number, z: number, m: number, o: { barva?: number; streha?: number; zvonik?: number; sneg?: boolean; noc?: number; kot?: number; ladja?: boolean; y?: number } = {}): void {
  const g = new Gradnik(), b = o.barva ?? 0xfff6e6, zv = o.zvonik ?? 0x3f8f7d;
  if (o.ladja !== false) hisa(g, { x: 2.6, z: 0, w: 4.4, h: 2.6, d: 2.6, barva: b, streha: o.streha ?? 0xd9603c, strop: 1.5, nad: 1, oken: 3, polkna: null, vrata: null, dimnik: false, sneg: o.sneg ?? false, noc: o.noc ?? 0 });
  g.dodaj(skatla(1.5, 6, 1.5), { barva: b, na: [-0.2, 3, -1.2] }); for (const y of [3.3, 5.0]) g.dodaj(skatla(1.62, 0.12, 1.62), { barva: 0xf0d9b8, na: [-0.2, y, -1.2] });
  g.dodaj(skatla(1.7, 0.16, 1.7), { barva: 0xf0d9b8, na: [-0.2, 6, -1.2] });
  for (const [dx, dz, k] of [[0, 0.76, 0], [0.76, 0, Math.PI / 2], [-0.76, 0, -Math.PI / 2]] as const) { const q = new Gradnik(); q.dodaj(valj(0.26, 0.26, 0.04, 12), { barva: o.noc ? 0xffd27a : 0x44606a, snov: o.noc ? 'sij' : 'glina', na: [0, 5.55, 0], kot: [Math.PI / 2, 0, 0] }); q.dodaj(skatla(0.36, 0.75, 0.04), { barva: o.noc ? 0xffc766 : 0x44606a, snov: o.noc ? 'sij' : 'glina', na: [0, 4.2, 0] }); q.dodaj(valj(0.3, 0.3, 0.03, 14), { barva: 0xfffdf4, na: [0, 5.55, -0.004], kot: [Math.PI / 2, 0, 0] }); g.vkljuci(q, [-0.2 + dx, 0, -1.2 + dz], [0, k, 0]); }
  g.dodaj(vrtenina([[1.15, 6.08], [0.95, 6.35], [0.6, 6.6], [0.5, 6.95], [0.56, 7.2], [0.3, 7.6], [0.1, 8.3], [0, 9.2]], 8), { barva: o.sneg ? 0xeef4ff : zv, na: [-0.2, 0, -1.2], kot: [0, Math.PI / 8, 0] });
  g.dodaj(skatla(0.05, 0.6, 0.05), { barva: 0xe2b24a, na: [-0.2, 9.4, -1.2] }); g.dodaj(skatla(0.34, 0.05, 0.05), { barva: 0xe2b24a, na: [-0.2, 9.5, -1.2] });
  ven.vkljuci(g, [x, o.y ?? 0, z], [0, o.kot ?? 0, 0], m);
}

/** Cvetoče korito ali lonec. */
export function korito(g: Gradnik, x: number, z: number, m: number, cvet: number, seme: number, okroglo = true, y = 0): void {
  const q = mulberry(seme), k = new Kup(), t = 0xd9c2a4;
  if (okroglo) g.dodaj(vrtenina([[0, 0], [0.2, 0], [0.24, 0.04], [0.33, 0.33], [0.37, 0.34], [0.38, 0.42], [0.33, 0.43], [0.31, 0.36], [0, 0.35]], 14), { barva: t, na: [x, y, z], merilo: m, dno: 0.25 });
  else g.dodaj(skatla(0.9, 0.36, 0.36), { barva: 0xb97b48, na: [x, y + 0.18 * m, z], merilo: m, dno: 0.25 });
  const w = okroglo ? 1 : 1.55;
  g.dodaj(krogla(0.34, 9, 6), { barva: 0x3f7f2e, na: [x, y + 0.52 * m, z], merilo: [m * w, m * 0.75, m] });
  for (let i = 0; i < 60; i++) { const f = i * 2.4, yy = 1 - ((i + 0.5) / 60) * 1.3, s = Math.sqrt(Math.max(0, 1 - yy * yy)), n: V3 = [Math.cos(f) * s, yy + 0.3, Math.sin(f) * s]; _c.set(mesaj(0x4a932f, 0xa3d14f, yy * 0.6 + q() * 0.4)); krpa(k, x + n[0] * 0.38 * m * w, y + (0.52 + yy * 0.3) * m, z + n[2] * 0.38 * m, n, 0.1 * m, q() * 6, _c, 0.006 * m, x + q()); }
  for (let i = 0; i < 11; i++) { const f = i * 2.4 + 0.5, yy = 1 - ((i + 0.4) / 11) * 0.95, s = Math.sqrt(1 - yy * yy), cx = x + Math.cos(f) * s * 0.36 * m * w, cy = y + (0.6 + yy * 0.32) * m, cz = z + Math.sin(f) * s * 0.36 * m; if (cvet === 0xfffaf0) { const e: V3 = [Math.cos(f) * s, yy + 0.35, Math.sin(f) * s + 0.35], l = Math.hypot(...e); for (let u = 0; u < 2; u++) { const a = 0.09 * m, px = cx + (q() - 0.5) * 0.16 * m, py = cy + q() * 0.05 * m, pz = cz + 0.03 * m; g.dodaj(preoblikuj(new CircleGeometry(a, 14).rotateX(-Math.PI / 2), (v) => { const k = Math.round((Math.atan2(v.z, v.x) / 6.2832) * 14) & 1 ? 0.62 : 1.12; v.x *= k; v.z *= k; }), { barva: cvet, na: [px, py, pz], kot: [Math.acos(e[1] / l) * (e[2] < 0 ? -1 : 1), 0, 0] }).dodaj(krogla(a * 0.3, 6, 3), { barva: 0xffc62e, na: [px, py + (e[1] / l) * 0.018 * m, pz + (e[2] / l) * 0.02 * m] }); } }
    else for (let e = 0; e < (z > -5 ? 4 : 3); e++) g.dodaj(z > -5 ? krogla(0.064 * m, 6, 4) : krogla(0.07 * m, 5, 3), { barva: odtenek(cvet, 0.88 + q() * 0.2), na: [cx + (q() - 0.5) * 0.11 * m, cy + q() * 0.08 * m, cz + (q() - 0.5) * 0.11 * m] }); }
  g.surovo('lesk', k.geometrija());
}
export function klop(ven: Gradnik, x: number, z: number, kot: number, okvir = 0x2f867a, sneg = false): void {
  const g = new Gradnik();
  for (let i = 0; i < 4; i++) g.dodaj(skatla(1.5, 0.035, 0.09), { barva: 0xeab15a, na: [0, 0.45, -0.17 + i * 0.11] });
  for (let i = 0; i < 3; i++) g.dodaj(skatla(1.5, 0.09, 0.035), { barva: 0xeab15a, na: [0, 0.6 + i * 0.12, -0.25 - i * 0.03], kot: [-0.2, 0, 0] });
  for (const s of [-1, 1]) { g.dodaj(skatla(0.06, 0.46, 0.06), { barva: okvir, na: [s * 0.68, 0.23, 0.17] }); g.dodaj(skatla(0.06, 0.95, 0.06), { barva: okvir, na: [s * 0.68, 0.47, -0.25], kot: [-0.14, 0, 0] }); g.dodaj(skatla(0.06, 0.05, 0.5), { barva: okvir, na: [s * 0.68, 0.64, -0.03] }); }
  if (sneg) g.dodaj(krogla(0.5, 12, 6), { barva: 0xf6f9ff, na: [0, 0.48, -0.02], merilo: [1.45, 0.16, 0.42] });
  ven.vkljuci(g, [x, 0, z], [0, kot, 0]);
}
/** Ulična svetilka; `noc` prižge steklo. */
export function svetilka(g: Gradnik, x: number, z: number, h: number, noc: boolean, barva = 0x2b4a48, trojna = false, y = 0): void {
  g.dodaj(vrtenina([[0.13, 0], [0.14, 0.1], [0.07, 0.2], [0.05, 0.35], [0.035, h * 0.6], [0.03, h]], 8), { barva, na: [x, y, z] });
  const gl = (dx: number, dy: number, m: number): void => {
    g.dodaj(krogla(0.17 * m, 10, 8), { barva: noc ? 0xffe2a0 : 0xfff6dc, snov: noc ? 'sij' : 'glina', na: [x + dx, y + h + dy + 0.12 * m, z] }); g.dodaj(valj(0.03, 0.15 * m, 0.1 * m, 8), { barva, na: [x + dx, y + h + dy + 0.3 * m, z] }); g.dodaj(valj(0.1 * m, 0.05, 0.06, 8), { barva, na: [x + dx, y + h + dy, z] });
  };
  if (trojna) { g.dodaj(skatla(0.85, 0.05, 0.05), { barva, na: [x, y + h - 0.12, z] }); gl(-0.4, -0.08, 0.85); gl(0.4, -0.08, 0.85); gl(0, 0.12, 1); } else gl(0, 0, 1);
}
/** Mimoidoči: preprosta glinena postava, visoka ~1.2 m, gleda proti +x. */
export function mimoidoci(i: number, zima: boolean): Gradnik {
  const g = new Gradnik(), k = [0xf6c39b, 0x9a5a38, 0xe9ab80, 0x7a4528][i % 4]!, o = [0xf0654c, 0x3f7fc0, 0xf4bf3a, 0x8f6cc0][i % 4]!, l = [0x6b3f26, 0x2a2523, 0xd9a24a, 0xb9b2aa][(i * 3 + 1) % 4]!, m = [1, 0.86, 1.06, 0.78][i % 4]!;
  for (const s of [-1, 1]) g.dodaj(valj(0.06, 0.065, 0.4, 5), { barva: [0x3a4f73, 0x5a4636, 0x2f6a63, 0x3a4f73][i % 4]!, na: [s * 0.055, 0.2, s * 0.075], kot: [0, 0, s * 0.2] }).dodaj(krogla(0.075, 6, 4), { barva: 0x5b3a26, na: [s * 0.055 + s * 0.05 + 0.03, 0.04, s * 0.075], merilo: [1.4, 0.7, 1] });
  g.dodaj(vrtenina([[0.17, 0.34], [0.21, 0.42], [0.2, 0.6], [0.13, 0.78], [0.06, 0.82]], 9), { barva: o, na: [0, 0, 0] });
  for (const s of [-1, 1]) g.dodaj(valj(0.045, 0.05, 0.36, 5), { barva: odtenek(o, 0.92), na: [s * -0.06, 0.6, s * 0.19], kot: [s * -0.2, 0, s * 0.4] });
  g.dodaj(krogla(0.175, 10, 5), { barva: k, na: [0, 0.97, 0] }); g.dodaj(krogla(0.035, 6, 5), { barva: odtenek(k, 0.9), na: [0.175, 0.95, 0] });
  g.dodaj(krogla(0.19, 9, 5), { barva: l, na: [-0.03, 1.02, 0], merilo: [1, 0.95, 1.03] }); if (i % 2) g.dodaj(krogla(0.09, 6, 5), { barva: l, na: [-0.19, 1.05, 0] });
  if (zima) { g.dodaj(vrtenina([[0.2, 1.0], [0.205, 1.08], [0.16, 1.2], [0, 1.25]], 12), { barva: [0xf4bf3a, 0xf0654c, 0x3f9c8f, 0xfff0d4][i % 4]! }); g.dodaj(krogla(0.06, 7, 5), { barva: 0xffffff, na: [0, 1.27, 0] }); g.dodaj(valj(0.13, 0.14, 0.09, 10), { barva: 0xfff0d4, na: [0, 0.82, 0] }); }
  const v = new Gradnik(); v.vkljuci(g, [0, 0, 0], [0, 0, 0], m); return v;
}
