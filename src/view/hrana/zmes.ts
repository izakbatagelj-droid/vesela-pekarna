import {
  BufferAttribute, BufferGeometry, Color, DataTexture, Euler, Group, LinearFilter, LinearMipmapLinearFilter, Matrix3, Matrix4, Mesh,
  MeshStandardMaterial, Quaternion, RGBAFormat, RepeatWrapping, Vector3,
} from 'three';
import { mulberry, snov, snovDodatna } from '../kit/snovi';

/**
 * Gradnja hrane: ena sama mreža z eno skupno snovjo. Kanal uv nosi lastnosti površine namesto koordinat:
 *   uv.x = prah (0..1 delež površine pod sladkorjem ali moko; -1 = svetilno, npr. plamen; vmes delno presevno, npr. sok)
 *   uv.y = lesk (0 zrnat mat .. 1 glazura; 2 = kovina; -0.1 = gladek mat: papir, smetana)
 * Drobno zrnatost, posip in rahel relief skorje doda senčilnik iz majhne teksture šuma v prostoru predmeta.
 */

export type V3 = readonly [number, number, number];

export const kl = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const me = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Gladek prehod 0..1 med a in b (dela tudi, če je a > b). */
export const gl = (a: number, b: number, x: number): number => { const t = kl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const nakljucje = mulberry;

const linearne = new Map<number, readonly [number, number, number]>();
const _col = new Color();
export function lin(hex: number): readonly [number, number, number] {
  let l = linearne.get(hex);
  if (!l) { _col.set(hex); l = [_col.r, _col.g, _col.b]; linearne.set(hex, l); }
  return l;
}

export class Barvilo {
  r = 0; g = 0; b = 0; prah = 0; lesk = 0;
  je(hex: number, lesk = this.lesk): this { const l = lin(hex); this.r = l[0]; this.g = l[1]; this.b = l[2]; this.lesk = lesk; return this; }
  v(hex: number, t: number): this {
    if (t <= 0) return this;
    const l = lin(hex), k = t > 1 ? 1 : t; this.r += (l[0] - this.r) * k; this.g += (l[1] - this.g) * k; this.b += (l[2] - this.b) * k; return this;
  }
  /** Topla potemnitev (0 = nič, 1 = črno). */
  senca(t: number): this { const k = 1 - kl(t); this.r *= Math.pow(k, 0.75); this.g *= k; this.b *= Math.pow(k, 1.15); return this; }
  svetleje(t: number): this { const k = 1 + t; this.r *= k; this.g *= k; this.b *= k; return this; }
}

export type FTocka = (u: number, v: number, p: Vector3) => void;
export type FBarva = (o: Barvilo, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) => void;
export type BarvaH = number | FBarva;

export interface MoznostiPloskve {
  /** Ploskev je sklenjena v smeri u oziroma v (zgladi normale na šivu). */
  zu?: boolean; zv?: boolean;
  obrni?: boolean; dvojna?: boolean;
  us?: readonly number[]; vs?: readonly number[];
  m?: Matrix4;
  lesk?: number; prah?: number;
}

const _p = new Vector3(), _n = new Vector3(), _a = new Vector3(), _b = new Vector3(), _n3 = new Matrix3(), _o = new Barvilo();
const _q = new Quaternion(), _e = new Euler();

export function mat(na: V3 = [0, 0, 0], kot: V3 = [0, 0, 0], merilo: number | V3 = 1): Matrix4 {
  const s = typeof merilo === 'number' ? [merilo, merilo, merilo] as const : merilo;
  return new Matrix4().compose(new Vector3(...na), _q.setFromEuler(_e.set(kot[0], kot[1], kot[2])), new Vector3(...s));
}

const enakomerno = (n: number): number[] => { const a = new Array<number>(n + 1); for (let i = 0; i <= n; i++) a[i] = i / n; return a; };

export interface DelZmesi { P: Float32Array; N: Float32Array; C: Float32Array; U: Float32Array; I: Uint32Array }
export class Zmes {
  private P: number[] = []; private N: number[] = []; private C: number[] = []; private U: number[] = []; private I: number[] = [];
  /** Dodatni premik vsega, kar sledi (npr. dvignjen pokrov). */
  m: Matrix4 | null = null;

  /** Posnetek zgrajenega dela in lepljenje vanj; za dele, ki se ob vsaki spremembi ponovijo (torta z okrasi). */
  odtis(): DelZmesi { return { P: Float32Array.from(this.P), N: Float32Array.from(this.N), C: Float32Array.from(this.C), U: Float32Array.from(this.U), I: Uint32Array.from(this.I) }; }
  prilepi(d: DelZmesi): this {
    const o = this.P.length / 3, { P, N, C, U, I } = this; for (let i = 0; i < d.P.length; i++) P.push(d.P[i]!); for (let i = 0; i < d.N.length; i++) N.push(d.N[i]!); for (let i = 0; i < d.C.length; i++) C.push(d.C[i]!); for (let i = 0; i < d.U.length; i++) U.push(d.U[i]!); for (let i = 0; i < d.I.length; i++) I.push(d.I[i]! + o); return this;
  }
  get trikotnikov(): number { return this.I.length / 3; }
  get prazna(): boolean { return this.I.length === 0; }

  /** Parametrična ploskev; normala kaže v smer dP/du × dP/dv. */
  ploskev(nu: number, nv: number, f: FTocka, barva: BarvaH, o: MoznostiPloskve = {}): this {
    const us = o.us ?? enakomerno(nu), vs = o.vs ?? enakomerno(nv);
    nu = us.length - 1; nv = vs.length - 1;
    const W = nu + 1, st = W * (nv + 1);
    const pos = new Float64Array(st * 3), nor = new Float64Array(st * 3);
    for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) {
      f(us[i]!, vs[j]!, _p); pos[k] = _p.x; pos[k + 1] = _p.y; pos[k + 2] = _p.z;
    }
    const ix: number[] = [];
    const tri = (a: number, b: number, c: number): void => {
      const A = a * 3, B = b * 3, C = c * 3;
      const ux = pos[B]! - pos[A]!, uy = pos[B + 1]! - pos[A + 1]!, uz = pos[B + 2]! - pos[A + 2]!;
      const wx = pos[C]! - pos[A]!, wy = pos[C + 1]! - pos[A + 1]!, wz = pos[C + 2]! - pos[A + 2]!;
      const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
      if (x * x + y * y + z * z < 1e-22) return;
      for (const q of [A, B, C]) { nor[q]! += x; nor[q + 1]! += y; nor[q + 2]! += z; }
      ix.push(a, b, c);
    };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * W + i, b = a + 1, d = a + W, c = d + 1;
      if (o.obrni) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); }
    }
    const zlij = (a: number, b: number): void => {
      a *= 3; b *= 3;
      for (let k = 0; k < 3; k++) { const s = nor[a + k]! + nor[b + k]!; nor[a + k] = s; nor[b + k] = s; }
    };
    if (o.zu) for (let j = 0; j <= nv; j++) zlij(j * W, j * W + nu);
    if (o.zv) for (let i = 0; i <= nu; i++) zlij(i, nv * W + i);
    for (const j of [0, nv]) { // pola
      const a = j * W * 3, b = (j * W + (nu >> 1)) * 3, c = (j * W + (nu >> 2)) * 3;
      const d = (q: number): number => Math.abs(pos[a]! - pos[q]!) + Math.abs(pos[a + 1]! - pos[q + 1]!) + Math.abs(pos[a + 2]! - pos[q + 2]!);
      if (d(b) + d(c) > 1e-7) continue;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i <= nu; i++) { const q = a + i * 3; x += nor[q]!; y += nor[q + 1]!; z += nor[q + 2]!; }
      for (let i = 0; i <= nu; i++) { const q = a + i * 3; nor[q] = x; nor[q + 1] = y; nor[q + 2] = z; }
    }
    const strani = o.dvojna ? 2 : 1;
    const M = o.m && this.m ? _m4.multiplyMatrices(this.m, o.m) : (o.m ?? this.m);
    if (M) _n3.getNormalMatrix(M);
    const zrcali = M ? M.determinant() < 0 : false;
    for (let s = 0; s < strani; s++) {
      const z0 = this.P.length / 3, pr = s ? -1 : 1;
      for (let j = 0, k = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3, q++) {
        _p.set(pos[k]!, pos[k + 1]!, pos[k + 2]!); _n.set(nor[k]! * pr, nor[k + 1]! * pr, nor[k + 2]! * pr);
        const l = _n.length(); if (l > 0) _n.multiplyScalar(1 / l); else _n.set(0, 1, 0);
        _o.prah = o.prah ?? 0; _o.lesk = o.lesk ?? 0;
        if (typeof barva === 'number') _o.je(barva); else barva(_o, _p.x, _p.y, _p.z, _n.x, _n.y, _n.z, us[i]!, vs[j]!);
        if (M) { _p.applyMatrix4(M); _n.applyMatrix3(_n3).normalize(); }
        this.P.push(_p.x, _p.y, _p.z); this.N.push(_n.x, _n.y, _n.z);
        this.C.push(kl(_o.r), kl(_o.g), kl(_o.b)); this.U.push(_o.prah, _o.lesk);
      }
      const obr = (s === 1) !== zrcali;
      for (let i = 0; i < ix.length; i += 3) {
        if (obr) this.I.push(z0 + ix[i]!, z0 + ix[i + 2]!, z0 + ix[i + 1]!); else this.I.push(z0 + ix[i]!, z0 + ix[i + 1]!, z0 + ix[i + 2]!);
      }
    }
    return this;
  }

  /** Vrtenina okoli y iz profila [polmer, višina]; za zunanjo stran od spodaj navzgor. */
  vrt(profil: readonly (readonly [number, number])[], nu: number, barva: BarvaH, o: MoznostiPloskve & { gladko?: number; rob?: (a: number, r: number, y: number) => number } = {}): this {
    let pr = profil;
    if (o.gladko && profil.length > 2) {
      const ven: [number, number][] = [], g = o.gladko, n = profil.length;
      for (let i = 0; i < n - 1; i++) {
        const a = profil[Math.max(0, i - 1)]!, b = profil[i]!, c = profil[i + 1]!, d = profil[Math.min(n - 1, i + 2)]!;
        for (let k = 0; k < g; k++) {
          const t = k / g, w = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
          ven.push([Math.max(0, w(0)), w(1)]);
        }
      }
      ven.push([profil[n - 1]![0], profil[n - 1]![1]]); pr = ven;
    }
    const n = pr.length - 1;
    return this.ploskev(nu, n, (u, v, p) => {
      const q = pr[Math.round(v * n)]!, a = u * Math.PI * 2, r = o.rob ? q[0] * o.rob(a, q[0], q[1]) : q[0];
      p.set(Math.sin(a) * r, q[1], Math.cos(a) * r);
    }, barva, { zu: true, ...o });
  }

  /** Elipsoid ali (e > 2) zaobljena kocka s središčem v izhodišču. */
  krogla(rx: number, ry: number, rz: number, nu: number, nv: number, barva: BarvaH, o: MoznostiPloskve & { e?: number; def?: (p: Vector3) => void } = {}): this {
    const e = 2 / (o.e ?? 2), s = (x: number): number => (e === 1 ? x : Math.abs(x) < 1e-9 ? 0 : Math.sign(x) * Math.pow(Math.abs(x), e));
    return this.ploskev(nu, nv, (u, v, p) => {
      const a = u * Math.PI * 2 + (e === 1 ? 0 : Math.PI / 4), f = (v - 0.5) * Math.PI, c = v === 0 || v === 1 ? 0 : s(Math.cos(f));
      p.set(rx * s(Math.sin(a)) * c, ry * s(Math.sin(f)), rz * s(Math.cos(a)) * c); o.def?.(p);
    }, barva, { zu: true, ...o });
  }

  /**
   * Hlebčasto telo na podlagi: tloris je superelipsa (ex), profil superelipsa (ep).
   * ep 2 = krogla, 4 in več = plošča z zaobljenim robom.
   */
  hleb(o: { rx: number; rz: number; H: number; ex?: number; ep?: number; nu: number; nv: number; y?: number; def?: (p: Vector3, rho: number, a: number, vrh: number) => void } & MoznostiPloskve, barva: BarvaH): this {
    const ex = 2 / (o.ex ?? 2), ep = 2 / (o.ep ?? 2), y0 = o.y ?? 0;
    const s = (x: number, e: number): number => (e === 1 ? x : Math.abs(x) < 1e-9 ? 0 : Math.sign(x) * Math.pow(Math.abs(x), e));
    return this.ploskev(o.nu, o.nv, (u, v, p) => {
      const a = u * Math.PI * 2, f = (v - 0.5) * Math.PI, rho = v === 0 || v === 1 ? 0 : s(Math.cos(f), ep), h = s(Math.sin(f), ep);
      p.set(o.rx * rho * s(Math.sin(a), ex), y0 + o.H * (0.5 + h * 0.5), o.rz * rho * s(Math.cos(a), ex));
      o.def?.(p, rho, a, h);
    }, barva, { zu: true, ...o });
  }

  /** Cev po ravninski ali prostorski poti s stalno navpičnico. Konca se zaoblita, če je kapa > 0 (delež dolžine). */
  cev(pot: (s: number, p: Vector3) => void, ns: number, r: number | ((s: number, th: number) => number), nu: number, barva: BarvaH,
    o: MoznostiPloskve & { kapa?: number; kapa2?: number; tla?: number; sirina?: number; /** zamik kolobarja vzdolž poti v delih polmera */ nagib?: (s: number, th: number) => number; navzgor?: V3 } = {}): this {
    const k1 = o.kapa ?? 0, k2 = o.kapa2 ?? k1, ss: number[] = [], NK = 4;
    if (o.vs) ss.push(...o.vs);
    else {
      if (k1 > 0) for (let i = 0; i < NK; i++) ss.push(k1 * (1 - Math.cos((i / NK) * Math.PI / 2)));
      for (let i = 0; i <= ns; i++) ss.push(me(k1, 1 - k2, i / ns));
      if (k2 > 0) for (let i = NK - 1; i >= 0; i--) ss.push(1 - k2 * (1 - Math.cos((i / NK) * Math.PI / 2)));
    }
    const S = new Vector3(), U = new Vector3(), C = new Vector3(), T = new Vector3(), up = new Vector3(...(o.navzgor ?? [0, 1, 0]));
    let zadnji = NaN, kap = 1;
    return this.ploskev(nu, ss.length - 1, (u, s, p) => {
      if (s !== zadnji) {
        zadnji = s; pot(s, C); pot(Math.min(1, s + 0.004), _a); pot(Math.max(0, s - 0.004), _b); T.subVectors(_a, _b).normalize();
        S.crossVectors(T, up); if (S.lengthSq() < 1e-8) S.set(1, 0, 0); S.normalize(); U.crossVectors(S, T);
        const q = s < k1 ? (k1 - s) / k1 : s > 1 - k2 ? (s - 1 + k2) / k2 : 0; kap = Math.sqrt(Math.max(0, 1 - q * q));
      }
      const th = u * Math.PI * 2, R = (typeof r === 'number' ? r : r(s, th)) * kap;
      p.copy(C).addScaledVector(S, Math.cos(th) * R * (o.sirina ?? 1)).addScaledVector(U, Math.sin(th) * R);
      if (o.nagib) p.addScaledVector(T, o.nagib(s, th) * R);
      if (o.tla !== undefined && p.y < o.tla) p.y = o.tla + (p.y - o.tla) * 0.08;
    }, barva, { zu: true, ...o, vs: ss, obrni: !o.obrni });
  }

  geo(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.P), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.N), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.C), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.U), 2));
    g.setIndex(new BufferAttribute(this.P.length / 3 > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
const _m4 = new Matrix4();

/* ---------- snov ---------- */

let tex: DataTexture | undefined;
function teksturaSuma(): DataTexture {
  if (tex) return tex;
  const n = 128, r = mulberry(41);
  const plast = (k: number): Float32Array => { // ponovljiv vrednostni šum s k celicami
    const m = new Float32Array(k * k); for (let i = 0; i < m.length; i++) m[i] = r();
    const ven = new Float32Array(n * n), f = (t: number): number => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x / n) * k, Y = (y / n) * k, i = Math.floor(X), j = Math.floor(Y), a = f(X - i), b = f(Y - j), i1 = (i + 1) % k, j1 = (j + 1) % k;
      ven[y * n + x] = me(me(m[j * k + i]!, m[j * k + i1]!, a), me(m[j1 * k + i]!, m[j1 * k + i1]!, a), b);
    }
    return ven;
  };
  const enakomeren = (a: Float32Array): Float32Array => { // porazdelitev raztegni na 0..1
    const vrstni = Array.from(a.keys()).sort((x, y) => a[x]! - a[y]!), v = new Float32Array(a.length);
    vrstni.forEach((q, i) => { v[q] = i / (a.length - 1); }); return v;
  };
  const p8 = plast(8), p16 = plast(16), p32 = plast(32), p64 = plast(64), p100 = plast(96);
  const prah = enakomeren(p100.map((v, i) => v * 1.0 + p64[i]! * 0.6 + p16[i]! * 0.55)), lisa = enakomeren(p8.map((v, i) => v + p16[i]! * 0.6 + p32[i]! * 0.3));
  const relief = enakomeren(p32.map((v, i) => v * 0.8 + p64[i]! * 0.5 + p16[i]! * 0.5));
  const d = new Uint8Array(n * n * 4);
  // B in A nosita naklon reliefa, da ga senčilnik uporabi brez odvodov (gladko tudi od blizu)
  const na = (x: number, y: number): number => relief[((y + n) % n) * n + ((x + n) % n)]!;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x; d[i * 4] = prah[i]! * 255; d[i * 4 + 1] = lisa[i]! * 255;
    d[i * 4 + 2] = 128 + kl((na(x + 1, y) - na(x - 1, y)) * 0.9 + 0.5) * 254 - 127; d[i * 4 + 3] = 128 + kl((na(x, y + 1) - na(x, y - 1)) * 0.9 + 0.5) * 254 - 127;
  }
  tex = new DataTexture(d, n, n, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping; tex.magFilter = LinearFilter; tex.minFilter = LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 2; tex.needsUpdate = true;
  return tex;
}

/** Skupna snov vse hrane, posod in orodij v tej mapi. */
export const snovHrane = (): MeshStandardMaterial => snovDodatna('hrana', () => {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.hSum = { value: teksturaSuma() };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHp; varying vec3 vHn; varying vec2 vHm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHp = position * 21.0; vHn = normal; vHm = uv;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D hSum; uniform mat3 normalMatrix; varying vec3 vHp; varying vec3 vHn; varying vec2 vHm;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 hw = abs(vHn); hw = hw * hw * hw; hw /= hw.x + hw.y + hw.z + 1e-5;
vec4 hX = texture2D(hSum, vHp.zy), hY = texture2D(hSum, vHp.xz), hZ = texture2D(hSum, vHp.xy);
vec4 hT = hX * hw.x + hY * hw.y + hZ * hw.z;
float hLesk = clamp(vHm.y, 0.0, 1.0), hKov = step(1.5, vHm.y), hSij = clamp(-vHm.x, 0.0, 1.0), hPrah = 0.0;
float hZr = vHm.y < -0.02 ? 0.0 : 1.0 - smoothstep(0.0, 0.5, vHm.y);
diffuseColor.rgb *= 1.0 + (hT.g - 0.5) * 0.17 * hZr + (hT.r - 0.5) * 0.05 * hZr;
if (vHm.x > 0.01) { hPrah = smoothstep(1.0 - vHm.x - 0.2, 1.0 - vHm.x + 0.2, hT.r) * smoothstep(0.0, 0.12, vHm.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.93, 0.88), hPrah * 0.9); }
diffuseColor.rgb *= (1.0 - hSij * 0.85) * (1.0 + hKov * 0.2);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(mix(0.84, 0.2, hLesk), 0.95, hPrah), 0.27, hKov);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.6 * hKov;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 hg = vec3(0.0, hX.a, hX.b) * hw.x + vec3(hY.b, 0.0, hY.a) * hw.y + vec3(hZ.b, hZ.a, 0.0) * hw.z - 0.502 * vec3(hw.y + hw.z, hw.x + hw.z, hw.x + hw.y);
normal = normalize(normal - normalMatrix * hg * (0.62 * hZr + hPrah * 0.25));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * hSij + vec3(0.1, 0.11, 0.115) * hKov * (0.5 + 0.8 * abs(normalize(vHn).y));');
  };
  return m;
}) as MeshStandardMaterial;

/* ---------- predpomnilnik ---------- */

/** Zmesi enega modela: polna in steklena. */
export class Model { h = new Zmes(); s = new Zmes(); }
interface Zapis { h: BufferGeometry | null; s: BufferGeometry | null }
const stalni = new Map<string, Zapis>(), lru = new Map<string, Zapis>();
const NAJVEC = 220;

function vSkupino(ime: string, z: Zapis): Group {
  const g = new Group(); g.name = ime;
  if (z.h) { const m = new Mesh(z.h, snovHrane()); m.name = ime; m.castShadow = m.receiveShadow = true; g.add(m); }
  if (z.s) { const m = new Mesh(z.s, snov('steklo')); m.name = `${ime}:steklo`; m.renderOrder = 5; g.add(m); }
  return g;
}
function izdelaj(f: (m: Model) => void): Zapis { const m = new Model(); f(m); return { h: m.h.prazna ? null : m.h.geo(), s: m.s.prazna ? null : m.s.geo() }; }

/** Nov Group s skupno geometrijo. `trajno` za stalne predmete, sicer LRU. Geometrij klicatelj ne sme sprostiti. */
export function izPredpomnilnika(kljuc: string, trajno: boolean, f: (m: Model) => void): Group {
  const sh = trajno ? stalni : lru;
  let z = sh.get(kljuc);
  if (!z) z = izdelaj(f); else if (!trajno) lru.delete(kljuc);
  sh.set(kljuc, z);
  if (!trajno) while (lru.size > NAJVEC) {
    const [k, s] = lru.entries().next().value!; lru.delete(k);
    s.h?.dispose(); s.s?.dispose(); // če je še v prizoru, jo three ob izrisu samodejno znova naloži
  }
  return vSkupino(kljuc, z);
}
