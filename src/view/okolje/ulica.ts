/** Pet pogledov skozi okna: vaški trg, tržnica, zimski večer, morska promenada in mestno nabrežje. */
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, PlaneGeometry, Points, ShaderMaterial, type Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OKNA, SOBA, VRATA } from '../../data/postavitev';
import { Gradnik, cev, krogla, skatla, sum3, valj, vrtenina, type V3 } from '../kit/geo';
import { mulberry } from '../kit/snovi';
import { CAS, cerkev, drevo, hisa, klop, korito, mimoidoci, mrezaZunaj, smreka, svetilka, teren, UV_DESKE, vrba, zapeciZunaj, snovZunaj, type LucZunaj } from './kulisa';
import { cssBarva, drevesca, hribi, mestece, oblak, ozadje, stolp, type Risba } from './ozadje';
import { brezHrbtov, Kup, mesaj, odtenek, skoziOdprtine } from './pomoc';
import { Kombi, vozicek } from './kombi';
import { OKNO, OKNO_KUHINJA, OKNO_OKRAS } from './soba';

export type Poglavje = 1 | 2 | 3 | 4 | 5;
export interface Ulica { koren: Group; kombi: Kombi; vozicek: Mesh; posodobi(dt: number, t: number): void; sprosti(): void }

const DAN: LucZunaj = { smer: [-0.6, 0.85, 0.95], sonce: 0xfff0d2, moc: 0.86, zgoraj: 0xe8f2ff, spodaj: 0xf5dfc0, mocNeba: 0.56, megla: 0xcfe6f2, doseg: 95 };
const LUCI: Record<Poglavje, LucZunaj> = {
  1: DAN,
  2: { ...DAN, sonce: 0xfff6dc, moc: 0.9, smer: [0.4, 0.9, 0.95] },
  3: { smer: [0.4, 0.9, 0.7], sonce: 0xc8d6ff, moc: 0.55, zgoraj: 0x9db6f5, spodaj: 0x7a70b0, mocNeba: 0.62, megla: 0x3d5796, doseg: 60, sence: 0.5 },
  4: { ...DAN, sonce: 0xfffaf0, moc: 0.9, megla: 0xbfe3f5, doseg: 120, smer: [-0.4, 1, 0.8] },
  5: { smer: [-0.6, 0.6, 0.95], sonce: 0xffdcaa, moc: 0.78, zgoraj: 0xf3dcec, spodaj: 0xf0c4a8, mocNeba: 0.58, megla: 0xf9cdb8, doseg: 150, sence: 0.7 },
};

/* ---------- tenda ---------- */
function tenda(g: Gradnik, x0: number, x1: number, barva: number, bela = 0xfff3de, proga = 0.235): void {
  const n = Math.round((x1 - x0) / proga), w = (x1 - x0) / n, k = new Kup(), l = new Kup(), nic = [[0, 0], [0, 0], [0, 0], [0, 0]] as const, zA = -3.82, yA = 2.72, zB = -4.42, yB = 2.36, v = 0.13, sg = 5;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w, c = i & 1 ? bela : barva, sp = odtenek(c, 0.93);
    k.stiri([a, yB, zB], [a, yA, zA], [b, yA, zA], [b, yB, zB], [0, 0.6, 0.8], nic, sp); k.stiri([b, yB, zB], [b, yA, zA], [a, yA, zA], [a, yB, zB], [0, 0.6, -0.8], nic, c); // spodaj (vidno iz sobe) in zgoraj
    const t0 = (x: number, y: number): number => Math.max(0, (yB - y) / v) * 0.008;
    for (const s of [1, -1]) { // obrobek s polkrogi, spodnji rob rahlo valovi
      const z0 = l.p.length / 3, co = new Color(s > 0 ? odtenek(c, 0.98) : c), og = (x: number, y: number): void => { l.oglisce(x, y, zB, 0, 0.25, s > 0 ? 1 : 1, t0(x, y), x * 0.8, co); };
      og(a, yB); og(b, yB); og(b, yB - v * 0.55); og(a, yB - v * 0.55);
      for (let q = 1; q < sg; q++) { const f = (q / sg) * Math.PI; og((a + b) / 2 - Math.cos(f) * (w / 2) , yB - v * 0.55 - Math.sin(f) * v * 0.62); }
      const f = (p: number, q: number, r: number): void => { if (s > 0) l.i.push(z0 + p, z0 + q, z0 + r); else l.i.push(z0 + p, z0 + r, z0 + q); };
      f(3, 2, 1); f(3, 1, 0); for (let q = 0; q < sg - 1; q++) f(3, 4 + q, q === sg - 2 ? 2 : 5 + q); if (sg > 2) { /* pahljača je zaprta */ }
    }
  }
  g.surovo('sij', k.geometrija()); g.surovo('lesk', l.geometrija());
  for (const x of [x0 + 0.02, x1 - 0.02]) g.dodaj(skatla(0.035, 0.035, 0.72), { barva: 0x8f5a34, na: [x, 2.53, -4.12], kot: [-0.54, 0, 0] });
}

/* ---------- morje in reka ---------- */
function voda(x0: number, x1: number, z0: number, z1: number, y: number, o: { blizu: number; dalec: number; pena: number; lesk: number; moc: number; odsevi?: number }): Mesh {
  const g = new PlaneGeometry(x1 - x0, z1 - z0, 1, 1).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const m = new ShaderMaterial({
    uniforms: { cas: CAS, a: { value: new Color(o.blizu) }, b: { value: new Color(o.dalec) }, p: { value: new Color(o.pena) }, l: { value: new Color(o.lesk) }, k: { value: o.moc }, od: { value: o.odsevi ?? 0 }, z: { value: [z1, z0] } },
    vertexShader: 'varying vec3 v; void main(){ v = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(v,1.); }',
    fragmentShader: `precision highp float; varying vec3 v; uniform float cas,k,od; uniform vec3 a,b,p,l; uniform vec2 z;
      float val(vec2 q){ return sin(q.x*1.3+sin(q.y*2.1+cas*.7)*1.2+cas*.5)*.5+sin(q.y*3.2+q.x*.6-cas*.9+sin(q.x*.9)*1.5)*.5; }
      void main(){ float t = clamp((z.x-v.z)/(z.x-z.y),0.,1.); vec3 c = mix(a,b,pow(t,.55)); float d = 1./(1.+t*7.);
        float w = val(v.xz*vec2(.8,1.7)); float w2 = val(v.zx*vec2(3.1,1.4)+7.); c += (w*.5+w2*.5)*k*mix(.35,1.,d);
        float s = smoothstep(.62,.95,w*.55+w2*.55); c = mix(c,p,s*mix(.15,.55,d));
        float st = smoothstep(.86,1.,sin(v.x*6.+w*4.+cas)*sin(v.z*9.-cas*1.3+w2*3.)); c += l*st*.5;
        if(od>0.){ float q = pow(max(0.,sin(v.x*1.15+1.1)),18.)+pow(max(0.,sin(v.x*.83+3.4)),24.); c += l*q*od*(.55+.45*sin(v.z*7.+w*5.+cas*2.)); }
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const r = new Mesh(g, m); r.name = 'voda'; return r;
}

/* ---------- sneg ---------- */
function sneg(): Points {
  const n = 620, p = new Float32Array(n * 3), q = mulberry(4); for (let i = 0; i < n; i++) { p[i * 3] = -13 + q() * 24; p[i * 3 + 1] = q() * 7; p[i * 3 + 2] = -4.6 - q() * 13; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3));
  const m = new ShaderMaterial({ uniforms: { cas: CAS }, transparent: true, depthWrite: false, vertexShader: 'uniform float cas; varying float a; void main(){ vec3 p = position; float h = fract(p.x*7.13+p.z*3.7); p.y = mod(p.y - cas*(.42+h*.35), 7.); p.x += sin(cas*.6+h*20.)*.35; p.z += cos(cas*.45+h*31.)*.25; vec4 q = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*q; gl_PointSize = clamp((26.+h*26.)*projectionMatrix[1][1]/-q.z*1.1, 2., 18.); a = .75+.25*h; }', fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,1.,1.,a*smoothstep(.5,.18,d)); }' });
  const s = new Points(g, m); s.frustumCulled = false; s.name = 'sneg'; return s;
}

/* ---------- stojnica, vodnjak, zastavice ---------- */
function vodnjak(g: Gradnik, x: number, z: number): void {
  const k = 0xe9dfd0;
  g.dodaj(vrtenina([[1.35, 0], [1.35, 0.14], [1.15, 0.15], [1.12, 0.2], [1.12, 0.62], [1.22, 0.64], [1.22, 0.78], [1.0, 0.8], [0.98, 0.55], [0, 0.55]], 10), { barva: k, na: [x, 0, z], dno: 0.2 });
  g.dodaj(valj(0.99, 0.99, 0.02, 14), { barva: 0x7cc6d8, na: [x, 0.68, z] });
  g.dodaj(vrtenina([[0.3, 0.6], [0.3, 0.95], [0.2, 1.05], [0.18, 1.35], [0.52, 1.52], [0.56, 1.62], [0.16, 1.62], [0.12, 1.95], [0.2, 2.05], [0.13, 2.2], [0, 2.28]], 10), { barva: odtenek(k, 0.97), na: [x, 0, z] });
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5, t: V3[] = []; for (let j = 0; j <= 4; j++) { const f = j / 4; t.push([x + Math.cos(a) * (0.5 + f * 0.32), 1.6 + 0.1 * f - 0.98 * f * f, z + Math.sin(a) * (0.5 + f * 0.32)]); } g.dodaj(cev(t, 0.022, 7, 4), { barva: 0xd8f2fa, snov: 'sij' }); }
}
function stojnica(ven: Gradnik, x: number, z: number, kot: number, b: number, sadje: number[], seme: number, m = 1): void {
  const g = new Gradnik(), k = new Kup(), l = new Kup(), q = mulberry(seme), W = 2.6, D = 1.5, n = 10, [u0, v0, u1, v1] = UV_DESKE, nic = [[0, 0], [0, 0], [0, 0], [0, 0]] as const;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.dodaj(skatla(0.09, sz > 0 ? 1.95 : 2.3, 0.09), { barva: 0xa9683a, na: [sx * (W / 2 - 0.1), sz > 0 ? 0.97 : 1.15, sz * (D / 2 - 0.1)] });
  const pl = new Kup(); pl.stiri([-W / 2, 0.08, D / 2 - 0.12], [W / 2, 0.08, D / 2 - 0.12], [W / 2, 0.78, D / 2 - 0.12], [-W / 2, 0.78, D / 2 - 0.12], [0, 0, 1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0xd0905a); g.surovo('les', pl.geometrija());
  g.dodaj(skatla(W, 0.7, D - 0.3), { barva: 0xb97b48, na: [0, 0.42, 0] }); g.dodaj(skatla(W + 0.1, 0.05, D - 0.1), { barva: 0xd6a06c, na: [0, 0.8, 0] });
  for (let i = 0; i < 4; i++) {
    const cx = -W / 2 + 0.36 + i * 0.63, c = sadje[i % sadje.length]!;
    g.dodaj(skatla(0.58, 0.2, 0.62), { barva: 0xc98c55, na: [cx, 0.95, 0.24], kot: [0.32, 0, 0] });
    for (let r = 0; r < 4; r++) for (let s = 0; s < 4; s++) g.dodaj(krogla(0.09, 5, 3), { barva: odtenek(c, 0.88 + q() * 0.2), na: [cx - 0.2 + s * 0.135, 1.17 - r * 0.053 + q() * 0.02, 0.04 + r * 0.145] });
    for (let s = 0; s < 3; s++) g.dodaj(krogla(0.1, 5, 3), { barva: odtenek(sadje[(i + 1) % sadje.length]!, 0.9), na: [cx - 0.15 + s * 0.15, 1.28, -0.2] });
  }
  const w = (W + 0.5) / n; for (let i = 0; i < n; i++) {
    const a = -(W + 0.5) / 2 + i * w, e = a + w, c = i & 1 ? 0xfff6e8 : b, A: [number, number] = [2.42, -D / 2 - 0.15], B: [number, number] = [1.98, D / 2 + 0.35];
    k.stiri([a, B[0], B[1]], [e, B[0], B[1]], [e, A[0], A[1]], [a, A[0], A[1]], [0, 0.97, 0.25], nic, c); k.stiri([e, B[0], B[1]], [a, B[0], B[1]], [a, A[0], A[1]], [e, A[0], A[1]], [0, -0.97, -0.25], nic, odtenek(c, 0.8));
    const z0 = l.p.length / 3, co = new Color(odtenek(c, 0.97)); for (const [X, Y, ww] of [[a, 0, 0], [e, 0, 0], [e, -0.13, 0.01], [(a + e) / 2 + w * 0.3, -0.2, 0.014], [(a + e) / 2 - w * 0.3, -0.2, 0.014], [a, -0.13, 0.01]] as const) l.oglisce(X, B[0] + Y, B[1], 0, 0.3, 0.95, ww, X, co); for (let r = 1; r < 5; r++) l.i.push(z0, z0 + r + 1, z0 + r);
  }
  g.surovo('glina', k.geometrija()); g.surovo('lesk', l.geometrija());
  ven.vkljuci(g, [x, 0, z], [0, kot, 0], m);
}
function zastavice(g: Gradnik, a: V3, b: V3, poves: number, n: number, v: number): void {
  const k = new Kup(), t: V3[] = [], B = [0xf0654c, 0xffd348, 0x4aa99a, 0xf7913d, 0x5b8fd6, 0xa978cf], P = (f: number): V3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - poves * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f];
  for (let i = 0; i <= 14; i++) t.push(P(i / 14)); g.dodaj(cev(t, 0.012, 22, 3), { barva: 0xfff3de });
  for (let i = 0; i < n; i++) { const p = P((i + 0.15) / n), q = P((i + 0.85) / n), c = new Color(B[i % B.length]!), m: V3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - v, (p[2] + q[2]) / 2]; for (const s of [1, -1]) { const z0 = k.p.length / 3; k.oglisce(...p, 0, 0.4, 0.9, 0, 0, c); k.oglisce(...q, 0, 0.4, 0.9, 0, 0, c); k.oglisce(...m, 0, 0.4, 0.9, 0.07, i * 0.9, c); if (s > 0) k.i.push(z0, z0 + 2, z0 + 1); else k.i.push(z0, z0 + 1, z0 + 2); } }
  g.surovo('lesk', k.geometrija());
}
function jadrnica(m: number, b: number): Gradnik {
  const g = new Gradnik(), q = new Gradnik(), k = new Kup(), nic = [[0, 0], [0, 0], [0, 0]] as const; void nic;
  g.dodaj(krogla(1, 14, 8), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(y > -0.35 ? 0xffffff : b); }, na: [0, 0.1, 0], merilo: [1.5, 0.42, 0.42] }); g.dodaj(skatla(2.2, 0.05, 0.6), { barva: 0xd9a066, na: [0, 0.2, 0] }); g.dodaj(skatla(0.7, 0.25, 0.4), { barva: 0xffffff, na: [-0.2, 0.33, 0] });
  g.dodaj(valj(0.025, 0.035, 4.2, 6), { barva: 0xc99a62, na: [0.15, 2.3, 0] });
  const j = (t: V3[], c: number): void => { for (const s of [1, -1]) { const z0 = k.p.length / 3; _k.set(c); t.forEach((p, i) => { k.oglisce(p[0], p[1], p[2], -0.3, 0.3, 0.9 * s, 0, 0, i === 2 ? _k.clone().multiplyScalar(1.02) : _k); }); if (s > 0) k.i.push(z0, z0 + 1, z0 + 2); else k.i.push(z0, z0 + 2, z0 + 1); } };
  j([[-1.5, 0.75, 0.1], [0.1, 0.7, 0], [0.12, 4.2, 0]], 0xffffff); j([[0.25, 0.6, 0], [1.4, 0.45, 0.08], [0.2, 3.7, 0]], 0xf3f6fa);
  g.surovo('glina', k.geometrija()); q.vkljuci(g, [0, 0, 0], [0, 0, 0], m); return q;
}
const _k = new Color();

/* ---------- poglavja ---------- */
const HISE = [0xfff0d0, 0xffdfa0, 0xfbd3b4, 0xf8ecd8, 0xffe6bf];
function trg(g: Gradnik, zima = false): void {
  const s: [number, number, number, number, number][] = [[-22.5, -19, 6.4, 3.4, 0.35], [-15.8, -21.5, 5.6, 3.1, 0.12], [-9.8, -22.5, 5.6, 3.5, 0], [-3.9, -23, 5.4, 3.0, 0], [2.2, -23, 5.8, 3.4, 0], [8.6, -22, 5.6, 3.1, -0.15], [15, -20, 6, 3.4, -0.35]];
  s.forEach(([x, z, w, h, k], i) => hisa(g, { x, z, w, h, kot: k, d: 3.4, barva: HISE[i % 5]!, streha: [0xe76a40, 0xdb5c38, 0xf07a4a][i % 3]!, oken: i % 3 === 1 ? 5 : 4, polkna: [0x4a8f7a, 0x7f9f6a, null, 0x3c7f8c][i % 4]!, sneg: zima }));
}
const odtenki = (b: number, j = 0.08) => (x: number, z: number): number => odtenek(b, 1 - j + j * sum3(x * 0.8 + 40, 0, z * 0.8 + 40));
/** Pogled skozi kuhinjsko in levo okno: vrt, ki ga vidimo z druge strani, zato ima svojo smer sonca. */
function vrt(p: Poglavje, g: Gradnik): void {
  const tl = odtenki;
  const trava = p === 3 ? 0xe6eeff : p === 5 ? 0xb4c05e : 0x9ac65a;
  teren(g, -20, 14, 2.8, 20.8, 2, tl(trava, 0.16), false, (x, z) => -0.5 + Math.sin(x * 0.4) * 0.15 + Math.max(0, z - 8) * 0.05);
  teren(g, 4.4, 14, -3.8, 2.8, 1, tl(trava, 0.16), false, (x) => -0.4 + (x - 4) * 0.02);
  teren(g, -20, -4.4, -3.8, 2.8, 1, tl(trava, 0.16), false, (x) => -0.4 - (x + 4) * 0.02);
  if (p === 3) { smreka(g, 3.9, 7.2, 4.2, 1.5, 1, 5, 8); smreka(g, -10, 0.2, 4.6, 1.6, 1, 5, 9); smreka(g, 0.2, 10.5, 4, 1.4, 1, 0, 10); }
  else {
    const d = p === 5 ? { temna: 0x5f8f38, srednja: 0xa8bf48, svetla: 0xf3dc78 } : {};
    drevo(g, { x: 4.25, z: 7, y: -0.5, deblo: 1.5, r: 1.35, seme: 31, listov: 680, list: 0.095, ...d }); drevo(g, { x: -9.5, z: -2.5, y: -0.4, deblo: 1.6, r: 1.6, seme: 33, listov: 680, list: 0.105, ...d }); drevo(g, { x: -11, z: 3.4, y: -0.4, deblo: 1.2, r: 1.2, seme: 34, listov: 150, ...d });
  }
  hisa(g, { x: -1.1, z: 13.5, y: -0.4, w: 4.2, h: 2.1, d: 3, kot: Math.PI, barva: 0xfff0da, streha: 0xe76a40, oken: 3, nad: 1, polkna: 0x4a8f7a, sneg: p === 3, noc: p === 3 ? 0.9 : p === 5 ? 0.4 : 0, vrata: null });
}
function gradnja(p: Poglavje, g: Gradnik): void {
  const q = mulberry(p * 77);
  // pločnik pred pekarno, korita in klop (skupno vsem poglavjem)
  const cvet = [0, 0xe8412f, 0xfffaf0, 0, 0xf08fc0, 0xf6a0c4][p]!;
  g.dodaj(skatla(9.4, 0.12, 1.1), { barva: p === 3 ? 0xe9eefc : 0xe6d8c8, na: [0, -0.035, -4.4] });
  if (p !== 3) { for (const x of [-2.55, 0.85]) korito(g, x, -4.55, 1, cvet, 3 + x, true); korito(g, 3.62, -4.35, 1.1, cvet, 9, true); klop(g, -0.85, -4.42, 0); }
  else { for (const x of [-3.0, 1.75, 3.6]) smreka(g, x, -4.75, 1.15, 0.42, 1, 6, 3 + x); klop(g, -0.6, -4.42, 0, 0x5a3a26, true); }
  if (p !== 3 && p !== 5) { tenda(g, -3.4, 1.7, [0, 0xf05a45, 0x5fae38, 0, 0x2f6fd0][p]!); tenda(g, VRATA.x - 0.72, VRATA.x + 0.72, [0, 0xf05a45, 0x5fae38, 0, 0x2f6fd0][p]!); }
  const tl = odtenki;
  if (p === 1 || p === 2) {
    const kamni = tl(p === 1 ? 0xf3e2cc : 0xf6e6d0); teren(g, -14, 10, -13.9, -3.9, 0.5, kamni); teren(g, -24, 18, -25.9, -13.9, 1, kamni); teren(g, -24, -14, -13.9, -7.9, 1, kamni); teren(g, 10, 18, -13.9, -7.9, 1, kamni); trg(g);
    cerkev(g, 7.2, -31, 0.62, { kot: -0.1 });
    if (p === 1) {
      vodnjak(g, -3.0, -11.2);
      drevo(g, { x: -5.6, z: -9.6, deblo: 1.75, r: 1.75, seme: 1, listov: 900, list: 0.17, deb: 0.2 }); drevo(g, { x: 5.2, z: -12.5, deblo: 1.5, r: 1.45, seme: 2, listov: 380 });
      for (const [x, z, r, s] of [[-13, -15, 1.2, 3], [-8.2, -18.5, 1.1, 4], [0.1, -19.6, 1.05, 5], [5.0, -19.5, 0.95, 6], [10.6, -15, 1.3, 7]] as const) drevo(g, { x, z, deblo: 1.05, r, seme: s, listov: 170 });
      for (const [x, z, m] of [[-4.9, -8.2, 1.15], [-0.9, -9.0, 1.15], [1.9, -9.4, 1.15], [-8.5, -10.6, 1.2], [6.6, -8.8, 1.2]] as const) korito(g, x, z, m, 0xe8412f, x * 7 + 50, x > -5);
      klop(g, 2.9, -11.5, -0.3); klop(g, -7.6, -12.5, 0.35); svetilka(g, 3.6, -9.7, 2.5, false); svetilka(g, -9.6, -13.5, 2.5, false);
    } else {
      drevo(g, { x: -7.0, z: -9.2, deblo: 1.7, r: 2.0, seme: 1, listov: 900, list: 0.19, deb: 0.27 });
      for (const [x, z, r, s] of [[-12.5, -16, 1.3, 3], [0.6, -17.5, 1.35, 4], [6.6, -16.5, 1.3, 5], [-7.2, -18.6, 1.1, 6]] as const) drevo(g, { x, z, deblo: 1.1, r, seme: s, listov: 200 });
      stojnica(g, -5.0, -10.4, 0.18, 0xe9483a, [0xf59a2c, 0x8fc23c, 0xffcf30, 0xf0702c], 1); stojnica(g, -0.6, -12.2, 0, 0xe9483a, [0xffcf30, 0x9ac63c, 0xf59a2c, 0xe03a2c], 2);
      stojnica(g, 3.0, -9.9, -0.25, 0x5fae38, [0xe03a2c, 0xe8412f, 0x7fbf3a, 0xffd040], 3); stojnica(g, -9.6, -13.6, 0.45, 0x3f8fc8, [0x8f5fb8, 0xf59a2c], 4); stojnica(g, 7.6, -12.4, -0.5, 0xf5b52e, [0x7fbf3a, 0xe03a2c], 5);
      for (const [x, z] of [[-2.9, -9.3], [0.95, -9.0], [-6.6, -8.6], [5.0, -8.6]] as const) korito(g, x, z, 1.05, 0xfffaf0, x * 5 + 40);
      zastavice(g, [-4.2, 3.0, -6.2], [2.3, 3.05, -6.6], 0.55, 17, 0.24); zastavice(g, [-11, 3.4, -14], [6, 3.3, -15], 0.7, 24, 0.34);
      for (const [x, z] of [[-1.9, -10.2], [1.3, -11.4]] as const) { g.dodaj(vrtenina([[0, 0], [0.22, 0], [0.3, 0.34], [0.27, 0.34], [0.2, 0.05], [0, 0.05]], 10), { barva: 0xc98c55, na: [x, 0, z] }); for (let i = 0; i < 7; i++) g.dodaj(krogla(0.1, 7, 5), { barva: 0xf0a030, na: [x + Math.cos(i) * 0.15, 0.34 + (i % 2) * 0.05, z + Math.sin(i) * 0.15] }); }
    }
  } else if (p === 3) {
    teren(g, -26, 20, -26.9, -3.9, 1, tl(0xf4f7ff, 0.06), false, (x, z) => (sum3(x * 0.35 + 9, 3, z * 0.35 + 9) - 0.5) * 0.7 * Math.min(1, Math.max(0, (-5 - z) / 3)) - 0.02);
    const h: [number, number, number, number, number][] = [[-14.5, -15.5, 5.2, 2.5, 0.35], [-7.8, -14.8, 4.6, 2.5, 0.16], [-2.3, -18.5, 4.4, 2.0, 0.05], [2.7, -19.5, 4.2, 2.1, -0.05], [8.2, -14.5, 4.8, 2.5, -0.3], [-10.5, -22, 5, 2.4, 0.1], [13.6, -20, 5, 2.6, -0.3]];
    h.forEach(([x, z, w, vv, k], i) => hisa(g, { x, z, w, h: vv, kot: k, d: 3.2, barva: [0xe8b98a, 0xf0cfa4, 0xe3ad80][i % 3]!, streha: 0x8a5238, strop: w * 0.42, oken: 3, polkna: 0x6b3f26, sneg: true, noc: 0.92, les: true }));
    cerkev(g, 5.6, -26, 0.6, { sneg: true, noc: 0.9, barva: 0xf3e6d8 });
    smreka(g, -5.3, -9.5, 4.0, 1.45, 1, 7, 1); smreka(g, 2.9, -10.2, 3.9, 1.4, 1, 7, 2); smreka(g, -10.8, -11.5, 4.4, 1.6, 1, 4, 3); smreka(g, 6.2, -11.4, 4.2, 1.5, 1, 5, 4); smreka(g, 0.3, -16, 2.6, 1.0, 1, 4, 5); smreka(g, -4.7, -17, 2.8, 1.05, 1, 0, 6);
    for (const [x, z] of [[-2.6, -9.2], [0.9, -8.7], [5.0, -8.6]] as const) svetilka(g, x, z, 1.9, true, 0x2a2430);
    // snežak
    g.dodaj(krogla(0.5, 14, 10), { barva: 0xf8faff, na: [-0.9, 0.42, -10.4] }).dodaj(krogla(0.36, 14, 10), { barva: 0xf8faff, na: [-0.9, 1.06, -10.4] }).dodaj(krogla(0.26, 14, 10), { barva: 0xf8faff, na: [-0.9, 1.54, -10.4] }).dodaj(valj(0.02, 0.05, 0.3, 6), { barva: 0xf58a2c, na: [-0.9, 1.53, -10.05], kot: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) g.dodaj(krogla(0.03, 6, 5), { barva: 0x1c1a22, na: [-0.9 + s * 0.09, 1.61, -10.16] }); g.dodaj(valj(0.17, 0.18, 0.26, 10), { barva: 0xe5463a, na: [-0.9, 1.86, -10.4] }).dodaj(valj(0.29, 0.29, 0.04, 12), { barva: 0xe5463a, na: [-0.9, 1.75, -10.4] }).dodaj(valj(0.29, 0.32, 0.12, 12), { barva: 0x3f9c8f, na: [-0.9, 1.33, -10.4] });
    for (let i = 0; i < 9; i++) { const f = i / 8; g.dodaj(krogla(0.055, 6, 5), { barva: 0xffdf8c, snov: 'sij', na: [-2.6 + 3.5 * f, 2.0 - 0.5 * 4 * f * (1 - f) * 0.6, -9.2 + 0.5 * f] }); }
  } else if (p === 4) {
    teren(g, -16, 12, -10.9, -3.9, 0.5, tl(0xfaeedd)); g.dodaj(skatla(46, 1.6, 0.4), { barva: 0xe9dcc8, na: [-3, -0.82, -11.0] });
    for (let i = 0; i < 13; i++) { const x = -14 + i * 2.1; g.dodaj(vrtenina([[0.15, 0], [0.15, 0.62], [0.2, 0.64], [0.2, 0.74], [0.12, 0.82], [0, 0.84]], 9), { barva: 0xf2ece2, na: [x, 0, -10.6] }); if (i < 12) for (let j = 0; j < 9; j++) { const f = (j + 0.5) / 9; g.dodaj(skatla(0.17, 0.05, 0.035), { barva: 0x5a6670, na: [x + 0.18 + f * 1.74, 0.6 - 1.15 * f * (1 - f), -10.6], kot: [j & 1 ? 1.57 : 0, 0, (f - 0.5) * 1.1] }); } }
    drevo(g, { x: -5.3, z: -7.9, deblo: 1.35, r: 1.45, seme: 5, listov: 800, list: 0.15, temna: 0x2f7a34, srednja: 0x5fa83a, svetla: 0xb4d850, deb: 0.17, plodovi: { barva: 0xffd22e, n: 26, r: 0.11 } });
    drevo(g, { x: 7.8, z: -8.6, deblo: 1.5, r: 1.35, seme: 6, listov: 300, temna: 0x2f7a34, srednja: 0x5fa83a, svetla: 0xb4d850, plodovi: { barva: 0xffd22e, n: 12, r: 0.1 } });
    for (const [x, z, m, b] of [[-3.7, -8.4, 1.3, 0xf08fc0], [1.65, -8.6, 1.3, 0xf08fc0], [-0.9, -9.6, 1.1, 0xa98be0], [5.6, -8.3, 1.3, 0xf08fc0], [-8.4, -9.4, 1.3, 0xa98be0]] as const) korito(g, x, z, m, b, x * 9 + 60);
    // palma ob desnem robu
    const px = 3.3, pz = -7.4, pv = 3.35; g.dodaj(valj(0.09, 0.15, pv, 8), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(0xb08a5c).multiplyScalar(0.82 + ((y * 5 + 50) % 1) * 0.3); }, na: [px, pv / 2, pz], kot: [0, 0, 0.05] });
    const k = new Kup(), c = new Color(); for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2, L = 1.7 + q() * 0.4; for (let j = 1; j < 15; j++) { const f = j / 15, r = f * L, y = pv + 0.45 * Math.sin(f * 1.9) - f * f * 1.35, X = px - 0.08 + Math.cos(a) * r, Z = pz + Math.sin(a) * r; for (const s of [-1, 1]) { const l = 0.42 * Math.sin(0.35 + f * 2.5), dx = Math.cos(a + s * 1.05) * l, dz = Math.sin(a + s * 1.05) * l, z0 = k.p.length / 3; c.set(mesaj(0x3f8f3a, 0xa5d24a, 0.25 + q() * 0.6)); const w = f * 0.05; k.oglisce(X - Math.cos(a) * 0.05, y, Z - Math.sin(a) * 0.05, 0, 1, 0.3, w, a, c); k.oglisce(X + Math.cos(a) * 0.05, y, Z + Math.sin(a) * 0.05, 0, 1, 0.3, w, a, c); k.oglisce(X + dx, y - 0.16, Z + dz, 0, 1, 0.3, w * 1.4, a, c); k.i.push(z0, z0 + 1, z0 + 2, z0, z0 + 2, z0 + 1); } } } g.surovo('lesk', k.geometrija());
    // rt z mestecem
    g.dodaj(krogla(1, 22, 8), { barva: 0xd8c39a, na: [16.5, -1.0, -46], merilo: [15, 2.0, 5] }); g.dodaj(krogla(1, 18, 8), { barva: 0x6fae4a, na: [22, -0.4, -49], merilo: [13, 4.6, 5] }); g.dodaj(krogla(1, 16, 8), { barva: 0x5a9c48, na: [-30, -1, -52], merilo: [12, 3, 5] });
    for (let i = 0; i < 11; i++) hisa(g, { x: 5 + i * 1.95 + q() * 0.5, z: -43 - (i % 3) * 1.3, y: 0.35 + (i % 3) * 0.65 - (i === 0 ? 0.35 : 0), w: 3.2, h: 3.0 + q() * 1.2, d: 2.6, merilo: 0.62, barva: HISE[i % 5]!, streha: 0xe8764a, oken: 2, polkna: i % 3 ? null : 0x4a8fb0, dimnik: false, vrata: null });
    for (let i = 0; i < 9; i++) hisa(g, { x: 8.5 + i * 1.9, z: -47.5, y: 2.1 + Math.sin(i) * 0.4, w: 3, h: 2.8, d: 2.4, merilo: 0.6, barva: HISE[(i + 2) % 5]!, streha: 0xe06a42, oken: 2, polkna: null, dimnik: false, vrata: null });
    cerkev(g, 14.6, -46, 0.62, { ladja: false, y: 1.7, zvonik: 0xd96a44 });
    for (let i = 0; i < 16; i++) { const a = q() * 14; g.dodaj(krogla(0.5 + q() * 0.5, 7, 5), { barva: odtenek(0xd9cdb8, 0.85 + q() * 0.2), na: [-6 + a * 0.4 - 9, -1.1, -12.6 - q() * 3], merilo: [1.3, 0.8, 1] }); }
  } else {
    teren(g, -16, 12, -7.4, -3.9, 0.5, tl(0xf0dccb)); g.dodaj(skatla(50, 2, 0.4), { barva: 0xd8c4b6, na: [-3, -1.0, -7.4] });
    const kamen = 0xfbeee0;
    // nabrežna ograja
    for (let i = 0; i < 40; i++) { const x = -15.6 + i * 0.62; if (i % 6 === 0) g.dodaj(skatla(0.3, 0.62, 0.3), { barva: kamen, na: [x, 0.31, -7.4] }).dodaj(krogla(0.15, 8, 6), { barva: kamen, na: [x, 0.72, -7.4] }); else g.dodaj(vrtenina([[0.05, 0.05], [0.085, 0.16], [0.04, 0.34], [0.07, 0.44]], 6), { barva: kamen, na: [x, 0, -7.4] }); }
    g.dodaj(skatla(25, 0.12, 0.3), { barva: kamen, na: [-3.4, 0.48, -7.4] }); g.dodaj(skatla(25, 0.1, 0.32), { barva: odtenek(kamen, 0.93), na: [-3.4, 0.05, -7.4] });
    // most: ločno pročelje in ograja, x −9 … 9
    const bz = -21, lok = (x: number): number => 1.25 - 0.013 * x * x, kk = new Kup(), nb = 44, nic = [[0, 0], [0, 0], [0, 0], [0, 0]] as const, sp = (x: number): number => { const r = 4.4, c0 = 0; const a = Math.abs(x - c0); if (a < r) return -0.5 + 1.25 * Math.sqrt(1 - (a / r) ** 2); const b = Math.abs(a - 7.1); return b < 2.1 ? -0.5 + 0.75 * Math.sqrt(1 - (b / 2.1) ** 2) : -0.5; };
    for (let i = 0; i < nb; i++) { const a = -10 + (20 * i) / nb, b = -10 + (20 * (i + 1)) / nb; kk.stiri([a - 1, sp(a), bz], [b - 1, sp(b), bz], [b - 1, lok(b), bz], [a - 1, lok(a), bz], [0, 0, 1], nic, [0xe9d2c2, 0xe9d2c2, kamen, kamen]); kk.stiri([a - 1, sp(a), bz - 3], [b - 1, sp(b), bz - 3], [b - 1, sp(b), bz], [a - 1, sp(a), bz], [0, -1, 0], nic, 0x9a8288); kk.stiri([a - 1, lok(a), bz], [b - 1, lok(b), bz], [b - 1, lok(b), bz - 3], [a - 1, lok(a), bz - 3], [0, 1, 0], nic, 0xe8d6c6); }
    g.surovo('glina', kk.geometrija());
    for (let i = 0; i <= 40; i++) { const x = -10 + i * 0.5; if (i % 5 === 0) g.dodaj(skatla(0.26, 0.72, 0.26), { barva: kamen, na: [x - 1, lok(x) + 0.36, bz] }); else g.dodaj(skatla(0.09, 0.5, 0.09), { barva: odtenek(kamen, 0.95), na: [x - 1, lok(x) + 0.28, bz] }); if (i < 40) g.dodaj(skatla(0.53, 0.1, 0.22), { barva: kamen, na: [x - 0.75, lok(x + 0.25) + 0.56, bz], kot: [0, 0, -0.026 * (x + 0.25)] }); }
    for (const x of [-7.5, -2.5, 2.5, 7.5]) svetilka(g, x - 1, bz, 1.5, true, 0x3a4a4c, true, lok(x) + 0.7);
    for (const [x, z, h] of [[-5.6, -6.9, 2.3], [2.3, -6.9, 2.3], [6.3, -6.9, 2.3], [-10.5, -7, 2.3]] as const) svetilka(g, x, z, h, true, 0x2f4a48, x > 2 && x < 3);
    // nabrežji in palače
    g.dodaj(skatla(13, 2.4, 22), { barva: 0xe2cdbd, na: [-16.6, -0.9, -23] }); g.dodaj(skatla(13, 2.4, 22), { barva: 0xe2cdbd, na: [14.6, -0.9, -23] }); g.dodaj(skatla(40, 2.2, 4), { barva: 0xe2cdbd, na: [0, -0.9, -35] });
    const pal: [number, number, number, number, number, number][] = [[-12.6, -16.5, 5.4, 4.6, 1.15, 0], [-13.0, -23, 5.6, 5.2, 1.0, 1], [-10.6, -31, 5.6, 4.8, 0.35, 2], [11.4, -16.5, 5.4, 5.0, -1.1, 3], [11.8, -23, 5.8, 5.4, -1.0, 0], [9.6, -31, 5.4, 4.6, -0.35, 1], [-4.6, -34.5, 5.2, 4.2, 0, 3], [3.0, -36.5, 5, 4.4, 0, 2], [-17, -12, 5.4, 5, 1.3, 2]];
    for (const [x, z, w, h, k, i] of pal) hisa(g, { x, z, y: 0.3, w, h, kot: k, d: 4, barva: [0xffe2ac, 0xffd0a4, 0xfff0d4, 0xf6e6da][i]!, streha: [0xc96a4a, 0x7f7a8c, 0xc25f44, 0x74788c][i]!, strop: 1.3, oken: 4, nad: 3, polkna: null, noc: 0.35 });
    { // kupolasta cerkev
      const x = 1.4, z = -33, y = 0.3, b = 0xffdcb4; g.dodaj(skatla(5.6, 3.8, 4), { barva: b, na: [x, y + 1.9, z] }); g.dodaj(valj(1.75, 1.85, 1.5, 16), { barva: 0xfbe3c4, na: [x, y + 4.5, z] }); for (let i = 0; i < 9; i++) { const a = -1.4 + i * 0.35; g.dodaj(skatla(0.3, 0.85, 0.06), { barva: 0xffcf7c, snov: 'sij', na: [x + Math.sin(a) * 1.8, y + 4.55, z + Math.cos(a) * 1.8], kot: [0, a, 0] }); }
      g.dodaj(vrtenina([[1.98, 5.25], [1.95, 5.42], [1.85, 6.1], [1.45, 6.85], [0.8, 7.35], [0.38, 7.5], [0.36, 8.0], [0.42, 8.05], [0.2, 8.4], [0, 8.9]], 18), { barva: 0x5fb59a, na: [x, y, z] }); for (const s of [-1, 1]) { g.dodaj(skatla(0.95, 5.2, 0.95), { barva: b, na: [x + s * 3.1, y + 2.6, z + 1.7] }); g.dodaj(vrtenina([[0.68, 5.2], [0.6, 5.6], [0.35, 5.9], [0.14, 6.5], [0, 7]], 10), { barva: 0x5fb59a, na: [x + s * 3.1, y, z + 1.7] }); g.dodaj(skatla(0.34, 0.8, 0.04), { barva: 0xffcf7c, snov: 'sij', na: [x + s * 3.1, y + 4.2, z + 2.2] }); }
    }
    vrba(g, -7.4, -13.6, -0.2, 3.0, 1.75, 1); vrba(g, 5.4, -13.4, -0.2, 3.0, 1.75, 2); vrba(g, -9.0, -21.5, 0, 2.6, 1.5, 3); vrba(g, 7.9, -22, 0, 2.6, 1.5, 4);
    drevo(g, { x: -5.2, z: -30.5, deblo: 1.2, r: 1.5, seme: 7, listov: 130, y: 0.2, temna: 0x5f7a2c, srednja: 0x9aa83a, svetla: 0xe8d06a }); drevo(g, { x: 6.8, z: -30.5, deblo: 1.2, r: 1.5, seme: 8, listov: 130, y: 0.2, temna: 0x5f7a2c, srednja: 0x9aa83a, svetla: 0xe8d06a });
    for (const [x, z] of [[-3.6, -6.9], [0.75, -6.9], [4.4, -6.9]] as const) korito(g, x, z, 1.2, 0xf6a0c4, x * 3 + 30);
  }
}

const zeleno = (z: number, s: number) => ({ zg: z, sp: s });
const RISBE: Record<Poglavje, Risba> = {
  1: { nebo: [0x4fa9ec, 0x8fd0f7, 0xe4f5fb], risi: (g, x, y, m) => {
    oblak(g, x(-38), y(9), 34, 0xffffff, 0xe3f1fa, 1, 0.95); oblak(g, x(12), y(13), 30, 0xffffff, 0xe3f1fa, 2, 0.95); oblak(g, x(40), y(8), 26, 0xffffff, 0xe3f1fa, 3, 0.9); oblak(g, x(168), y(12), 26, 0xffffff, 0xe3f1fa, 4); oblak(g, x(196), y(17), 22, 0xffffff, 0xe3f1fa, 5); oblak(g, x(262), y(11), 26, 0xffffff, 0xe3f1fa, 6);
    hribi(g, x, y, { seme: 3, valov: 5, vis: 7.2, am: 3, zg: 0x86b4d8, sp: 0xb5d8e6, ostro: true, sneg: 0xeef6fb }); hribi(g, x, y, { seme: 8, valov: 3, vis: 5.4, am: 2, ...zeleno(0x5f9f86, 0x9fcfa4), krosnje: 0x4b8d72 }); hribi(g, x, y, { seme: 15, valov: 4, vis: 3.1, am: 1.4, ...zeleno(0x6fae52, 0xb4d67a), krosnje: 0x4f9440 });
    mestece(g, x, y, m, 138, 236, -0.6, 2.6, { stene: [0xfff2dc, 0xffe4bc, 0xf9dcc4], strehe: [0xe5683f, 0xd9583a, 0xf07c4c], okna: 0x6f8f96, seme: 4 }); stolp(g, x(173), y(0.5), 118, 0xfffaf0, 0x3f7f74); drevesca(g, x, y, 100, 285, -2.6, 2.6, [0x5fa83a, 0x8fc84a, 0x4a8f34], 6);
  } },
  2: { nebo: [0x3fa4ee, 0x86cdf8, 0xe9f7fb], risi: (g, x, y, m) => { oblak(g, x(-26), y(12), 40, 0xffffff, 0xddeefa, 7); oblak(g, x(4), y(8), 26, 0xffffff, 0xddeefa, 8); oblak(g, x(34), y(14), 36, 0xffffff, 0xddeefa, 9); RISBE[1].risi(g, x, y, m, 0); } },
  3: { nebo: [0x14245c, 0x263f8a, 0x5a76ba], risi: (g, x, y, m) => {
    const q = mulberry(9); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + q() * 0.7})`; g.beginPath(); g.arc(q() * W2, y(4 + q() * 27), 0.7 + q() * 1.6, 0, 7); g.fill(); }
    const X = x(-34), Y = y(17); const l = g.createRadialGradient(X, Y, 12, X, Y, 90); l.addColorStop(0, 'rgba(255,244,205,.5)'); l.addColorStop(1, 'rgba(255,244,205,0)'); g.fillStyle = l; g.fillRect(X - 90, Y - 90, 180, 180); g.fillStyle = '#fff4cf'; g.beginPath(); g.arc(X, Y, 19, 0, 7); g.fill();
    hribi(g, x, y, { seme: 5, valov: 4, vis: 9, am: 5, zg: 0x4d68b4, sp: 0x3b549a, ostro: true, sneg: 0xc9d8fb }); hribi(g, x, y, { seme: 8, valov: 3, vis: 4.8, am: 1.8, zg: 0x263f7c, sp: 0x3a5496, krosnje: 0x2f4a88 }); hribi(g, x, y, { seme: 15, valov: 4, vis: 2.4, am: 1.1, zg: 0x9db4ea, sp: 0x7f98d8 });
    mestece(g, x, y, m, 138, 236, -0.6, 2.6, { stene: [0xb48a78, 0xa58290], strehe: [0xe3ebff, 0xd3dffb], okna: 0x31406f, seme: 4, sij: true }); mestece(g, x, y, m, -60, 60, 0.4, 1.7, { stene: [0x8a7292, 0x9a7c88], strehe: [0xe3ebff, 0xd3dffb], okna: 0x31406f, seme: 5, vrst: 1, sij: true }); stolp(g, x(173), y(0.5), 118, 0xc9b6bc, 0xdfe8ff, true);
  } },
  4: { nebo: [0x3a9cf0, 0x7cc8f8, 0xe2f5fc], risi: (g, x, y, m, p) => {
    oblak(g, x(-22), y(9.5), 34, 0xffffff, 0xdff0fb, 11); oblak(g, x(14), y(14), 40, 0xffffff, 0xdff0fb, 12); oblak(g, x(-50), y(14), 34, 0xffffff, 0xdff0fb, 13); oblak(g, x(188), y(13), 24, 0xffffff, 0xdff0fb, 14); oblak(g, x(255), y(12), 26, 0xffffff, 0xdff0fb, 15);
    if (p === 0) { hribi(g, x, y, { seme: 21, valov: 6, vis: 0.6, am: 1.5, zg: 0x86b8dc, sp: 0xb5d9ea }); const l = g.createLinearGradient(0, y(0), 0, y(-6)); l.addColorStop(0, cssBarva(0x3f9fe0)); l.addColorStop(1, cssBarva(0x1f7fcc)); g.fillStyle = l; g.fillRect(0, y(0), W2, 200); }
    else { hribi(g, x, y, { seme: 8, valov: 3, vis: 5.4, am: 2, ...zeleno(0x6fae7a, 0xa9d3a0), krosnje: 0x4f9460 }); hribi(g, x, y, { seme: 15, valov: 4, vis: 3.1, am: 1.4, ...zeleno(0x7fb84a, 0xc4dc82), krosnje: 0x4f8f3a }); mestece(g, x, y, m, 138, 236, -0.6, 2.6, { stene: [0xfff2dc, 0xffe4bc, 0xf9dcc4], strehe: [0xe5683f, 0xf07c4c], okna: 0x6f8f96, seme: 14 }); stolp(g, x(173), y(0.5), 118, 0xfffaf0, 0xd96a44); drevesca(g, x, y, 100, 285, -2.6, 2.6, [0x4f9a3a, 0x7fbf4a, 0x3f8a3a], 6); }
  } },
  5: { nebo: [0x9d8fd8, 0xf0a9c8, 0xffd9a0], risi: (g, x, y, m) => {
    for (const [a, e, s, i] of [[-40, 14, 46, 1], [-12, 11, 40, 2], [18, 16, 54, 3], [42, 10, 38, 4], [160, 14, 28, 5], [205, 11, 32, 6], [255, 15, 32, 7]] as const) { oblak(g, x(a), y(e), s, 0xffc2b4, 0xd58fc4, 30 + i, 0.75); oblak(g, x(a + 5), y(e - 1.4), s * 0.7, 0xffe0b4, 0xf5a4b0, 40 + i, 0.6); }
    hribi(g, x, y, { seme: 8, valov: 3, vis: 4.6, am: 2, zg: 0xb98fc0, sp: 0xf0b8b4 }); mestece(g, x, y, m, -72, 72, 0.4, 3.0, { stene: [0xf3bfa4, 0xe8a89c, 0xf9d0ac], strehe: [0xb0645c, 0x9a6a84, 0xc2705a], okna: 0x9a6a7c, seme: 22, sij: true, vrst: 2 }); mestece(g, x, y, m, 130, 240, -0.4, 2.8, { stene: [0xf3bfa4, 0xe8a89c, 0xf9d0ac], strehe: [0xb0645c, 0xc2705a], okna: 0x9a6a7c, seme: 24, sij: true }); stolp(g, x(173), y(0.5), 126, 0xffd9b0, 0x5f9f8c, true); stolp(g, x(-24), y(2), 96, 0xffd9b0, 0x6fae9a, true); drevesca(g, x, y, 100, 285, -2.6, 2.6, [0x8f9a3a, 0xb0a84a, 0x6f7f34], 6);
  } },
};
const W2 = 2048;

/** Kje so lahko oči: vsa soba, sede do zelo visoko. */
const OCI: V3[] = []; for (const x of [-3.8, -2.6, -1.3, 0, 1.3, 2.6, 3.8]) for (const y of [0.7, 1.35, 2.1]) for (const z of [-3.2, -2, -0.9, 0.2, 1.2, 2.2]) OCI.push([x, y, z]);
for (const x of [2.45, 2.7, 2.95]) for (const y of [0.9, 1.6, 2.1]) OCI.push([x, y, -3.55]); // na pragu
const ODPRTINE = [
  { os: 'z', d: SOBA.z0, a0: OKNA[0].x - OKNO.sirina / 2, a1: OKNA[2].x + OKNO.sirina / 2, y0: OKNO.y0, y1: OKNO.vrh },
  { os: 'z', d: SOBA.z0, a0: VRATA.x - VRATA.sirina / 2, a1: VRATA.x + VRATA.sirina / 2, y0: 0, y1: VRATA.visina },
  { os: 'z', d: SOBA.z1, a0: OKNO_KUHINJA.x - OKNO_KUHINJA.sirina / 2, a1: OKNO_KUHINJA.x + OKNO_KUHINJA.sirina / 2, y0: OKNO_KUHINJA.y0, y1: OKNO_KUHINJA.vrh },
  { os: 'x', d: SOBA.x0, a0: OKNO_OKRAS.z - OKNO_OKRAS.sirina / 2, a1: OKNO_OKRAS.z + OKNO_OKRAS.sirina / 2, y0: OKNO_OKRAS.y0, y1: OKNO_OKRAS.vrh },
] as const;

/** Metulj pred izložbo (pozimi taščica na okenski polici): ena drobna mreža. */
function obiskovalec(p: Poglavje): Gibljiv {
  if (p === 3) {
    const g = new Gradnik(), R = 0x8a6a4c;
    g.dodaj(krogla(0.05, 10, 8), { barva: (_x, y, z, _a, _b, _c, c) => { c.set(z > 0.012 && y > -0.03 ? 0xf0703a : y < -0.025 ? 0xfff2e0 : R); }, na: [0, 0.055, 0], merilo: [0.9, 0.95, 1.15] });
    g.dodaj(krogla(0.034, 10, 8), { barva: (_x, _y, z, _a, _b, _c, c) => { c.set(z > 0.012 ? 0xf0703a : R); }, na: [0, 0.112, 0.022] });
    g.dodaj(skatla(0.03, 0.008, 0.07), { barva: 0x6d5038, na: [0, 0.06, -0.075], kot: [0.35, 0, 0] }).dodaj(krogla(0.008, 6, 4), { barva: 0xf2b23c, na: [0, 0.11, 0.056], merilo: [0.7, 0.6, 1.4] });
    for (const s of [-1, 1]) g.dodaj(krogla(0.0055, 6, 4), { barva: 0x1c1512, na: [s * 0.02, 0.12, 0.046] }).dodaj(skatla(0.004, 0.02, 0.004), { barva: 0xb8792c, na: [s * 0.015, 0.006, 0.005] });
    const m = mrezaZunaj(g, { ...LUCI[3], zgoraj: 0xf2ecff, mocNeba: 0.95 }, 'tascica');
    return { m, f: (t) => { const k = Math.floor(t / 3.1), h = (t / 3.1 - k) * 3.1, a = Math.sin(k * 12.9) * 0.5, q = Math.min(1, h / 0.35); m.position.set(-0.45 + Math.sin(k * 2.3) * 0.2 * q + Math.sin((k - 1) * 2.3) * 0.2 * (1 - q), 0.976 + (q < 1 ? Math.sin(q * Math.PI) * 0.05 : 0), SOBA.z0 - 0.085); m.rotation.set(h > 1.6 && h < 2.1 ? 0.35 * Math.sin((h - 1.6) * 6.28) : 0, a, 0); } };
  }
  const k = new Kup(), c = new Color(p === 5 ? 0xffb3c8 : p === 4 ? 0xfff0a0 : p === 2 ? 0x8fc6f5 : 0xffa63c), t = c.clone().multiplyScalar(0.62), T = new Color(0x3a2a22);
  for (const s of [-1, 1]) for (const [[ax, az], [bx, bz], [cx, cz], [dx, dz]] of [[[0, 0.012], [0.03, 0.05], [0.062, 0.038], [0.04, 0]], [[0, 0], [0.04, 0], [0.044, -0.03], [0.018, -0.04]]] as const) for (const l of [1, -1]) {
    const z0 = k.p.length / 3; [[ax, az, t], [bx, bz, c], [cx, cz, T], [dx, dz, c]].forEach(([x, z, b]) => k.oglisce(s * (x as number), 0, z as number, 0, l, 0, 0, 0, b as Color)); if (s * l > 0) k.i.push(z0, z0 + 2, z0 + 1, z0, z0 + 3, z0 + 2); else k.i.push(z0, z0 + 1, z0 + 2, z0, z0 + 2, z0 + 3);
  }
  const g = new Gradnik(); g.surovo('glina', k.geometrija()); g.dodaj(skatla(0.007, 0.008, 0.06), { barva: 0x3a2a22 });
  const m = mrezaZunaj(g, { ...DAN, mocNeba: 0.95 }, 'metulj'), q = m.geometry.getAttribute('position') as BufferAttribute, x0 = Float32Array.from({ length: q.count }, (_, i) => q.getX(i));
  return { m, f: (t) => { // krila: oglišča se vrtijo okoli telesa
    const kr = 0.25 + Math.abs(Math.sin(t * 9)) * 1.05, co = Math.cos(kr), si = Math.sin(kr); for (let i = 0; i < q.count; i++) { const x = x0[i]!, a = Math.abs(x); if (a > 0.004) q.setXYZ(i, x * co, a * si, q.getZ(i)); } q.needsUpdate = true;
    const a = t * 0.35; m.position.set(-0.8 + Math.sin(a) * 1.9 + Math.sin(a * 3.1) * 0.25, 1.42 + Math.sin(a * 2.3) * 0.28 + Math.sin(t * 4) * 0.03, SOBA.z0 - 0.55 + Math.sin(a * 1.7) * 0.18); m.scale.setScalar(1.5); m.rotation.y = Math.cos(a) > 0 ? 1.3 : -1.3;
  } };
}

interface Gibljiv { m: Mesh; f: (t: number) => void }

export function ulica(p: Poglavje): Ulica {
  const koren = new Group(), L = LUCI[p]; koren.name = `ulica-${p}`;
  const g = new Gradnik(), v = new Gradnik(); gradnja(p, g); vrt(p, v);
  const zunaj = mergeGeometries([zapeciZunaj(g, L), zapeciZunaj(v, { ...L, smer: [-L.smer[0], L.smer[1], -L.smer[2]] })])!;
  const st = new Mesh(skoziOdprtine(brezHrbtov(zunaj, [-4, 4, 0.3, 2.3, -3.6, 2.4]), ODPRTINE, OCI), snovZunaj()); st.name = 'ulica'; koren.add(st, ozadje(RISBE[p]));
  const giblji: Gibljiv[] = [obiskovalec(p)]; koren.add(giblji[0]!.m); giblji[0]!.m.frustumCulled = false;
  if (p === 4) koren.add(voda(-60, 60, -60, -11.1, -0.75, { blizu: 0x3fc0d8, dalec: 0x2f8fdc, pena: 0xe6fbff, lesk: 0xffffff, moc: 0.05 }));
  if (p === 5) koren.add(voda(-24, 22, -34, -7.5, -0.35, { blizu: 0x3f8f9c, dalec: 0x8fa6c4, pena: 0xf9d2bc, lesk: 0xffc86a, moc: 0.05, odsevi: 0.6 }));
  if (p === 3) koren.add(sneg());
  if (p === 4) ([[-6.5, -27, 0.95, 0xe8523f, 0.35], [-1.0, -34, 1.05, 0x2f6fd0, 0.28], [-14, -40, 1.2, 0x3f9c8f, 0.4]] as const).forEach(([x, z, m, b, v], i) => { const s = mrezaZunaj(jadrnica(m, b), L, 'jadrnica'); koren.add(s); giblji.push({ m: s, f: (t) => { const a = t * v * 0.12 + i * 2; s.position.set(x + Math.sin(a) * 6, -0.78 + Math.sin(t * 0.9 + i) * 0.05, z + Math.cos(a) * 1.2); s.rotation.set(Math.sin(t * 0.8 + i) * 0.045, Math.cos(a) > 0 ? 0.15 : Math.PI - 0.15, Math.sin(t * 0.6 + i * 2) * 0.03); } }); });
  // mimoidoči v daljavi
  const poti = p === 5 ? [[-6.6, 1], [-21.9, -1], [-22.6, 1]] : p === 4 ? [[-9.9, 1], [-9.1, -1], [-10.1, -1]] : p === 2 ? [[-13.4, 1], [-15.6, -1], [-8.4, -1], [-14.4, 1]] : [[-13.4, 1], [-16.2, -1], [-14.6, 1]];
  poti.forEach(([z, sm], i) => {
    const s = mrezaZunaj(mimoidoci(i + p, p === 3), L, 'mimoidoci'), v = 0.55 + i * 0.09, R = 15, most = p === 5 && i > 0; koren.add(s); s.rotation.y = sm! > 0 ? 0 : Math.PI;
    giblji.push({ m: s, f: (t) => { const d = (t * v + i * 9.7 + 8) % (2 * R), x = (sm! > 0 ? -R + d : R - d) - 2, k = t * 7.5 + i * 2; s.position.set(x, Math.abs(Math.sin(k)) * 0.045 + (most ? Math.max(0, 1.25 - 0.013 * (x + 1) ** 2) : 0), z!); s.rotation.z = Math.sin(k) * 0.055; s.visible = !most || Math.abs(x + 1) < 9.6; } });
  });
  // ptice in oblaki
  if (p !== 3) {
    const b = new Kup(), q = mulberry(5), c = new Color(p === 5 ? 0x6a4a70 : p === 4 ? 0xffffff : 0x5a6a78);
    for (let i = 0; i < 7; i++) { const x = (q() - 0.5) * 5, y = (q() - 0.5) * 1.2, z = (q() - 0.5) * 3; for (const s of [-1, 1]) for (const l of [1, -1]) { const z0 = b.p.length / 3; b.oglisce(x, y, z - 0.1, 0, 1, 0, 0, 0, c); b.oglisce(x, y, z + 0.14, 0, 1, 0, 0, 0, c); b.oglisce(x + s * 0.5, y + 0.16, z + 0.12, 0, 1, 0, 0.13 * s, i * 1.3, c); if (s * l > 0) b.i.push(z0, z0 + 2, z0 + 1); else b.i.push(z0, z0 + 1, z0 + 2); } }
    const gg = new Gradnik(); gg.surovo('lesk', b.geometrija()); const m = mrezaZunaj(gg, { ...L, doseg: 400 }, 'ptice'); m.frustumCulled = false; koren.add(m);
    giblji.push({ m, f: (t) => { const a = t * 0.09; m.position.set(-3 + Math.sin(a) * 15, 5.2 + Math.sin(t * 0.5) * 0.4, -27 + Math.cos(a) * 5); m.rotation.y = a + Math.PI; } });
    const o = new Gradnik(), ob = p === 5 ? [0xffd2c0, 0xe09cc0] : [0xffffff, 0xdcecf8]; for (const [x, y, z, s, n] of [[-20, 9, -50, 1.6, 6], [6, 7.6, -53, 1.3, 5], [26, 10, -48, 1.7, 6]] as const) for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1; o.dodaj(krogla(s * (0.6 + 0.5 * (1 - t * t)), 9, 5), { barva: (_x, yy, _z, _a, _b, _c, cc) => { cc.set(mesaj(ob[1]!, ob[0]!, Math.max(0, Math.min(1, yy / s + 0.6)))); }, snov: 'sij', na: [x + t * s * 2.3, y + (1 - t * t) * s * 0.35, z + (i % 2) * 0.6], merilo: [1.15, 0.72, 0.8] }); }
    const om = mrezaZunaj(o, { ...L, doseg: 900 }, 'oblaki'); koren.add(om); giblji.push({ m: om, f: (t) => { om.position.x = ((t * 0.12 + 14) % 40) - 20; } });
  }
  const kombi = new Kombi(L), vz = vozicek(L); vz.visible = false; koren.add(kombi.koren, vz);
  const u: Ulica = {
    koren, kombi, vozicek: vz,
    posodobi: (_dt, t) => { for (const x of giblji) x.f(t); },
    sprosti: () => { koren.removeFromParent(); koren.traverse((x) => { if (x instanceof Mesh || x instanceof Points) { x.geometry.dispose(); const m = x.material as Material & { map?: { dispose(): void } | null }; if (m !== snovZunaj()) { m.map?.dispose(); m.dispose(); } } }); },
  };
  u.posodobi(0, 0);
  return u;
}
