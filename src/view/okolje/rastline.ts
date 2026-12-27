/** Rastline z listi iz pravih ploskvic: srčasti ovijalec, zelišča, cvetje. Listje gre v Kup (glina), lonci v Gradnik. */
import { Color, CylinderGeometry, Vector3 } from 'three';
import { Gradnik, krogla, valj, vrtenina, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { mulberry } from '../kit/snovi';
import { uvCelice, type Celica } from './atlas';
import { Kup, mesaj, odtenek } from './pomoc';

/** Zbiralnik ene skupine: oblike, listje (glina) in nalepke (atlas). */
export class Zbir {
  g = new Gradnik(); l = new Kup(); a = new Kup();
  /** Gradnik z vključenim listjem. */
  koncaj(): Gradnik { if (!this.l.prazen) this.g.surovo('glina', this.l.geometrija()); this.l = new Kup(); return this.g; }
}

const T = new Vector3(), N = new Vector3(), B = new Vector3(), _c = new Color(), _d = new Color();
const OBLIKE = {
  srce: [[0, 0], [0.26, -0.13], [0.5, 0.1], [0.36, 0.58], [0, 1]],
  oval: [[0, 0], [0.33, 0.18], [0.34, 0.6], [0, 1]],
  sirok: [[0, 0], [0.32, 0.14], [0.42, 0.45], [0.3, 0.8], [0, 1]],
  ozek: [[0, 0], [0.1, 0.35], [0, 1]],
  cvet: [[0, 0], [0.22, 0.45], [0.2, 0.9], [0, 1]],
} as const;
export type OblikaLista = keyof typeof OBLIKE;

/** Dvostranski list: raste iz `na` v smeri `t`, lice gleda proti `n`. */
export function list(k: Kup, o: OblikaLista, na: V3, t: V3, n: V3, v: number, barva: number, sredina = barva, guba = 0.16, u = 0, w = 0, dvo = true): void {
  T.set(...t).normalize(); N.set(...n); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
  _c.set(barva); _d.set(sredina);
  const ob = OBLIKE[o], m = ob.length;
  for (const lice of dvo ? [1, -1] : [1]) for (const s of [1, -1]) {
    const z = k.p.length / 3;
    const t2 = (a: number, b: number, c: Color, sred: boolean): void => {
      const x = a * s * v, y = b * v, g = (a * guba * 2 - b * b * 0.18) * v;
      const nx = N.x * lice - B.x * s * guba * 1.4 * lice * (sred ? 0.2 : 1), ny = N.y * lice - B.y * s * guba * 1.4 * lice * (sred ? 0.2 : 1), nz = N.z * lice - B.z * s * guba * 1.4 * lice * (sred ? 0.2 : 1);
      k.oglisce(na[0] + B.x * x + T.x * y + N.x * g, na[1] + B.y * x + T.y * y + N.y * g, na[2] + B.z * x + T.z * y + N.z * g, nx, ny, nz, u, w, c);
    };
    t2(0, 0.38, _d, true);
    for (const [a, b] of ob) t2(a, b, a === 0 ? _d : _c, a === 0);
    for (let i = 0; i < m - 1; i++) { if (s * lice > 0) k.i.push(z, z + 1 + i, z + 2 + i); else k.i.push(z, z + 2 + i, z + 1 + i); }
  }
}

/** Zaobljena nalepka na valju polmera R (os y) ali ravna (R = 0). Gleda v smer yaw. */
export function nalepka(k: Kup, c: Celica, na: V3, yaw: number, r: number, R = 0, krog = true, barva = 0xffffff, nagib = 0): void {
  const [u0, v0, u1, v1] = uvCelice(c), m = R || krog ? 10 : 1, cy = Math.cos(yaw), sy = Math.sin(yaw), z0 = k.p.length / 3;
  _c.set(barva);
  for (let i = 0; i <= m; i++) {
    const x = -r + (2 * r * i) / m, h = krog ? Math.sqrt(Math.max(0, r * r - x * x)) : r;
    const a = R ? x / R : 0, lx = R ? Math.sin(a) * R : x, lz = R ? Math.cos(a) * R - R : 0, nx = Math.sin(a), nz = Math.cos(a);
    for (const s of [-1, 1]) {
      const zz = lz + s * h * nagib;
      k.oglisce(na[0] + lx * cy + zz * sy, na[1] + s * h, na[2] - lx * sy + zz * cy, nx * cy + nz * sy, 0, -nx * sy + nz * cy, u0 + ((x / r + 1) / 2) * (u1 - u0), v0 + (((s * h) / r + 1) / 2) * (v1 - v0), _c);
    }
    if (i) { const q = z0 + i * 2; k.i.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); }
  }
}

const ZEMLJA = 0x5b3a26;
export function lonec(z: Zbir, na: V3, r: number, h: number, barva: number = P.smetana, znak: number | null = null, rob = barva): void {
  z.g.dodaj(vrtenina([[0, 0], [r * 0.72, 0], [r * 0.76, h * 0.05], [r * 0.94, h * 0.76], [r * 0.94, h * 0.77]], na[1] > 0.5 ? 13 : 16), { barva, na, snov: 'lesk', dno: 0.2 });
  z.g.dodaj(vrtenina([[r * 0.9, h * 0.76], [r * 1.05, h * 0.78], [r * 1.07, h * 0.96], [r, h], [r * 0.88, h * 0.97], [r * 0.86, h * 0.88]], na[1] > 0.5 ? 13 : 16), { barva: rob, na, snov: 'lesk' });
  z.g.dodaj(valj(r * 0.88, r * 0.88, 0.004, 14), { barva: ZEMLJA, na: [na[0], na[1] + h * 0.9, na[2]] });
  if (znak !== null) { const R = r * 0.87; nalepka(z.a, 'znak', [na[0] + Math.sin(znak) * (R + 0.003), na[1] + h * 0.44, na[2] + Math.cos(znak) * (R + 0.003)], znak, h * 0.27, R, true, 0xffffff, 0.24); }
}

export type VrstaRastline = 'bazilika' | 'rozmarin' | 'marjetica' | 'sivka' | 'hortenzija' | 'pelargonija' | 'grm';

/** Cvet marjetice. */
export function marjetica(k: Kup, g: Gradnik, na: V3, n: V3, r: number, barva: number = 0xfffdf6, sred: number = P.rumena, u = 0, w = 0): void {
  const nn = new Vector3(...n).normalize(), a = new Vector3(0, 1, 0).cross(nn); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); const b = new Vector3().crossVectors(nn, a);
  for (let i = 0; i < 8; i++) {
    const f = i * 0.7854, c = Math.cos(f), s = Math.sin(f);
    const t: V3 = [a.x * c + b.x * s + nn.x * 0.25, a.y * c + b.y * s + nn.y * 0.25, a.z * c + b.z * s + nn.z * 0.25];
    list(k, 'cvet', na, t, [nn.x, nn.y, nn.z], r, barva, odtenek(barva, 0.93), 0.05, u, w, false);
  }
  g.dodaj(krogla(r * 0.3, 7, 4), { barva: sred, na: [na[0] + nn.x * r * 0.1, na[1] + nn.y * r * 0.1, na[2] + nn.z * r * 0.1], merilo: [1, 1, 1] });
}

/** Rastlina v loncu; `na` je vrh zemlje, r velikost krošnje. */
export function rastlina(z: Zbir, vrsta: VrstaRastline, na: V3, r: number, seme = 1, cvet?: number): void {
  const q = mulberry(seme * 97 + 5), k = z.l;
  const zelen = (y: number): number => mesaj(mesaj(0x3f8a30, 0x6fb53e, y), 0x9fd152, Math.max(0, y - 0.55) * (0.6 + q() * 0.9));
  const kupola = (n: number, vis: number, f: (p: V3, s: V3, h: number, i: number) => void): void => {
    for (let i = 0; i < n; i++) {
      const h = 1 - (i + 0.5) / n, f2 = i * 2.39996 + q() * 0.5, s = Math.sqrt(1 - h * h), rr = r * (0.55 + 0.45 * q());
      f([na[0] + Math.cos(f2) * s * rr * 0.8, na[1] + 0.12 * r + h * rr * vis, na[2] + Math.sin(f2) * s * rr * 0.8], [Math.cos(f2) * s, h, Math.sin(f2) * s], h, i);
    }
  };
  if (vrsta === 'bazilika' || vrsta === 'grm') {
    // listi se prekrivajo kot strešniki: rastejo z oble krošnje navzven in proti robu rahlo povesijo
    const n = vrsta === 'grm' ? 84 : 42, v0 = vrsta === 'grm' ? 0.36 : 0.44;
    z.g.dodaj(krogla(r * 0.52, 9, 6), { barva: 0x4c8f34, na: [na[0], na[1] + r * 0.4, na[2]], merilo: [1, 0.95, 1] });
    for (let i = 0; i < n; i++) {
      const h = 1 - ((i + 0.5) / n) * 1.25, f = i * 2.39996 + q() * 0.4, s = Math.sqrt(Math.max(0, 1 - h * h)), c = Math.cos(f), d = Math.sin(f), R = r * (0.5 + 0.16 * q()), b = zelen(Math.max(0, h));
      list(k, 'sirok', [na[0] + c * s * R, na[1] + r * 0.42 + h * R, na[2] + d * s * R], [c * (0.55 + 0.45 * h) + (q() - 0.5) * 0.5, 0.42 - s * 0.75, d * (0.55 + 0.45 * h) + (q() - 0.5) * 0.5], [c * s * 0.9, h + 0.55, d * s * 0.9], r * (v0 + q() * 0.16), b, odtenek(b, 1.16), 0.12);
    }
  } else if (vrsta === 'rozmarin') {
    for (let i = 0; i < 9; i++) {
      const f = i * 2.4, nag = 0.1 + 0.4 * (i / 9), vis = r * (2.1 - i * 0.07), sx = Math.cos(f) * nag, sz = Math.sin(f) * nag;
      for (let j = 0; j < 9; j++) for (const e of [0, 1, 2]) {
        const h = (j + 0.5) / 9, a = e * 2.09 + j * 0.9, p: V3 = [na[0] + sx * h * vis, na[1] + h * vis * 0.95, na[2] + sz * h * vis];
        list(k, 'ozek', p, [Math.cos(a) * 0.8 + sx, 0.75, Math.sin(a) * 0.8 + sz], [0, 1, 0], r * (0.5 - 0.22 * h), mesaj(0x357a3f, 0x6fae5a, h), mesaj(0x4c9350, 0x9cca7e, h), 0.3);
      }
    }
  } else if (vrsta === 'marjetica') {
    kupola(24, 0.75, (p, s, h) => list(k, 'oval', p, [s[0], s[1] * 0.4 + 0.2, s[2]], [s[0] * 0.3, 1, s[2] * 0.3], r * 0.5, zelen(h * 0.7), undefined));
    z.g.dodaj(krogla(r * 0.55, 10, 7), { barva: 0x3c7a2c, na: [na[0], na[1] + r * 0.3, na[2]] });
    kupola(9, 1.45, (p, s) => { marjetica(k, z.g, [p[0] + s[0] * r * 0.28, p[1] + r * 0.12, p[2] + s[2] * r * 0.28], [s[0] * 0.9, s[1] + 0.35, s[2] * 0.9], r * 0.36, cvet ?? 0xfffdf6); });
  } else if (vrsta === 'sivka') {
    kupola(20, 0.5, (p, s) => list(k, 'ozek', p, [s[0] * 0.8, 0.9, s[2] * 0.8], [s[0], 0.3, s[2]], r * 0.9, 0x7fa66a, 0x9cc084));
    for (let i = 0; i < 16; i++) {
      const f = i * 2.4, nag = 0.08 + 0.42 * Math.sqrt(i / 16), vis = r * (2.1 - nag), x = na[0] + Math.cos(f) * nag * vis, zz = na[2] + Math.sin(f) * nag * vis;
      z.g.dodaj(valj(r * 0.018, r * 0.025, vis * 0.7, 4), { barva: 0x7fa66a, na: [na[0] + Math.cos(f) * nag * vis * 0.4, na[1] + vis * 0.35, na[2] + Math.sin(f) * nag * vis * 0.4], kot: [Math.sin(f) * nag * 0.9, 0, -Math.cos(f) * nag * 0.9] });
      for (let j = 0; j < 4; j++) z.g.dodaj(krogla(r * (0.115 - j * 0.016), 5, 3), { barva: j % 2 ? 0x9a7fd0 : 0x8063bf, na: [x + Math.cos(f) * nag * j * r * 0.1, na[1] + vis * 0.74 + j * r * 0.14, zz + Math.sin(f) * nag * j * r * 0.1] });
    }
  } else { // hortenzija, pelargonija
    const h2 = vrsta === 'hortenzija', b = cvet ?? (h2 ? 0xf59ac0 : 0xe8412f);
    kupola(30, 0.8, (p, s, h) => list(k, h2 ? 'oval' : 'srce', p, [s[0], s[1] * 0.3 + 0.1, s[2]], [s[0] * 0.4, 1, s[2] * 0.4], r * 0.58, zelen(h * 0.7), odtenek(zelen(h * 0.7), 1.15)));
    z.g.dodaj(krogla(r * 0.6, 10, 7), { barva: 0x3c7a2c, na: [na[0], na[1] + r * 0.32, na[2]] });
    kupola(h2 ? 5 : 7, 1.25, (p, s, _h, i) => {
      const c: V3 = [p[0] + s[0] * r * 0.25, p[1] + r * 0.22, p[2] + s[2] * r * 0.25], R = r * (h2 ? 0.36 : 0.24);
      z.g.dodaj(krogla(R * 0.85, 8, 6), { barva: odtenek(b, 0.82), na: c });
      const m = h2 ? 17 : 11;
      for (let j = 0; j < m; j++) { const y = 1 - ((j + 0.5) / m) * 1.7, f = j * 2.4 + i, u = Math.sqrt(Math.max(0, 1 - y * y)); z.g.dodaj(krogla(R * (h2 ? 0.31 : 0.4), 5, 3), { barva: odtenek(b, 0.92 + q() * 0.22), na: [c[0] + Math.cos(f) * u * R * 0.86, c[1] + y * R * 0.86, c[2] + Math.sin(f) * u * R * 0.86] }); }
    });
  }
}

export type VrstaOvijalke = 'srce' | 'marjetica' | 'sivka' | 'cvet';
/** Povešava rastlina: šop na vrhu in trte, ki padajo proti `smer` (yaw), razpon v radianih. */
export function ovijalka(z: Zbir, na: V3, smer: number, dolzina: number, vrsta: VrstaOvijalke, o: { trt?: number; razpon?: number; seme?: number; r?: number } = {}): void {
  const { trt = 6, razpon = 2.4, seme = 3, r = 0.13 } = o, q = mulberry(seme * 31), k = z.l;
  const [b0, b1] = vrsta === 'marjetica' ? [0x4f9a3c, 0x9ccb58] : vrsta === 'sivka' ? [0x6f9d78, 0xa9cba0] : vrsta === 'cvet' ? [0x3f8d46, 0x86c065] : [0x4d9a35, 0xa9d84f];
  const L = r * (vrsta === 'sivka' ? 0.5 : 0.72);
  z.g.dodaj(krogla(r * 0.6, 10, 7), { barva: 0x3f7f2e, na: [na[0], na[1] + r * 0.25, na[2]], merilo: [1, 0.7, 1] });
  for (let i = 0; i < 20; i++) {
    const h = 1 - (i + 0.5) / 20, f = i * 2.4, s = Math.sqrt(1 - h * h * 0.9), R = r * (0.6 + 0.5 * q());
    list(k, 'srce', [na[0] + Math.cos(f) * s * R * 0.7, na[1] + r * 0.15 + h * R * 1.1, na[2] + Math.sin(f) * s * R * 0.7], [Math.cos(f) * s, -0.25 + h * 0.5, Math.sin(f) * s], [Math.cos(f) * 0.5, 1, Math.sin(f) * 0.5], L * (0.85 + q() * 0.4), mesaj(b0, b1, 0.25 + h * 0.75 * q() + 0.1), mesaj(b0, b1, 0.95), 0.14);
  }
  for (let t = 0; t < trt; t++) {
    const a = smer + (trt > 1 ? (t / (trt - 1) - 0.5) * razpon : 0), d = dolzina * (0.55 + 0.45 * q()), dx = Math.sin(a), dz = Math.cos(a), kor = Math.max(4, Math.round(d / (L * 0.62)));
    let px = na[0] + dx * r * 0.5, py = na[1] + r * 0.2, pz = na[2] + dz * r * 0.5; const zav = (q() - 0.5) * 0.5;
    for (let j = 1; j <= kor; j++) {
      const h = j / kor, od = r * (0.5 + 0.75 * Math.min(1, h * 2.2)), x = na[0] + dx * od + Math.cos(a) * Math.sin(h * 4) * zav * 0.12, y = na[1] + r * 0.2 - Math.pow(h, 1.35) * d, zz = na[2] + dz * od - Math.sin(a) * Math.sin(h * 4) * zav * 0.12;
      const l = Math.hypot(x - px, y - py, zz - pz);
      z.g.dodaj(new CylinderGeometry(0.0035, 0.0035, l * 1.1, 3, 1, true), { barva: 0x6ea043, na: [(x + px) / 2, (y + py) / 2, (zz + pz) / 2], kot: [(zz - pz) / l, 0, -(x - px) / l] });
      const st = j % 2 ? 1 : -1, v = L * (1.05 - h * 0.45) * (0.85 + q() * 0.3), t0: V3 = [Math.cos(a) * st * 0.75 + dx * 0.35, -0.75, -Math.sin(a) * st * 0.75 + dz * 0.35];
      list(k, 'srce', [x, y, zz], t0, [dx, 0.45, dz], v, mesaj(b0, b1, 0.15 + q() * 0.75), mesaj(b0, b1, 0.9), 0.14);
      if (vrsta === 'marjetica' && j % 3 === 1) marjetica(k, z.g, [x + dx * 0.02, y, zz + dz * 0.02], [dx, 0.3, dz], L * 0.6);
      if (vrsta === 'cvet' && j % 2 === 0) for (let e = 0; e < 5; e++) z.g.dodaj(krogla(L * 0.17, 5, 3), { barva: e % 2 ? 0xf7a6c4 : 0xee7fab, na: [x + dx * 0.02 + Math.cos(e * 1.26) * L * 0.2, y + Math.sin(e * 1.26) * L * 0.2, zz + dz * 0.025] });
      if (vrsta === 'sivka' && j % 2 === 0) for (let e = 0; e < 3; e++) z.g.dodaj(krogla(L * 0.2, 5, 3), { barva: e % 2 ? 0x9a7fd0 : 0x8063bf, na: [x + dx * 0.025, y - e * L * 0.28, zz + dz * 0.025] });
      px = x; py = y; pz = zz;
    }
  }
}
