import { BufferGeometry, Vector3 } from 'three';
import { Lobanja } from './obraz';
import { disk, enakomerno, glad, krivulja, kupola, mreza, plasc, plosca, poKrivulji, polni, pramen, Sestava, zmes, type BarvaTocke, type OPramen } from './gradnja';
import type { V3 } from '../kit/geo';

/* Skupni kosi: glava, lasišče, kodri, pokrivala, trup, ovratniki, gumbi, nahrbtnik ... */

export const KROGLA = (st = 12, vr = 8): BufferGeometry => mreza(vr, st, (i, j, v) => { const e = -Math.PI / 2 + (Math.PI * i) / vr, a = (j / st) * 6.283185; v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }, { zapri: true });

/** Preliv osnovne barve: malo svetlejša na vrhu, temnejša spodaj. */
export const odtenek = (hex: number, temno: number, y0: number, y1: number): BarvaTocke => (p, _n, c) => { c.set(hex); zmes(c, temno, 1 - glad(y0, y1, p.y)); };

export class Glava {
  readonly s = new Sestava();
  private pokrito?: (p: Vector3) => boolean;
  constructor(readonly L: Lobanja, readonly koza: { osnova: number; nos: number; lica: number; uho: number }) {}

  /** Lasišče od lasnega roba do zatilja. rob: [kot φ okoli obraza v stopinjah (0 = +x, 90 = teme), kot θ od pogleda naprej]. */
  lasisce(barva: BarvaTocke, rob: readonly (readonly [number, number])[], o: { debelina?: number | ((d: Vector3) => number); st?: number; vr?: number } = {}): this {
    const r = [...rob].sort((a, b) => a[0] - b[0]), n = r.length, f = krivulja([[r[n - 2]![0] - 360, r[n - 2]![1]], [r[n - 1]![0] - 360, r[n - 1]![1]], ...r, [r[0]![0] + 360, r[0]![1]], [r[1]![0] + 360, r[1]![1]]]);
    const st = o.st ?? 30, vr = o.vr ?? 8, d = new Vector3(), T = o.debelina ?? 0.022;
    // stolpci naj zadenejo točke roba, da ostane preča ostra
    const phi = enakomerno(st, -180, 180); for (const [a] of r) { let k = 0; phi.forEach((x, i) => { if (i && i < st && Math.abs(x - a) < Math.abs(phi[k]! - a)) k = i; }); if (k) phi[k] = a; }
    const g = mreza(vr + 1, st, (i, j, v) => {
      const a = (phi[j]! * Math.PI) / 180, th0 = f(phi[j]!), t = i <= 1 ? th0 : th0 + 5 + (180 - th0 - 5) * ((i - 2) / (vr - 1)), h = (t * Math.PI) / 180;
      d.set(Math.sin(h) * Math.cos(a), Math.sin(h) * Math.sin(a), Math.cos(h));
      const uho = Math.hypot(Math.abs(d.x) - 0.96, d.y + 0.24, d.z - 0.1), deb = (typeof T === 'number' ? T : T(d)) * (1 - 0.95 * Math.exp(-((uho / 0.36) ** 2)));
      this.L.tocka(d, v, i === 0 ? -0.012 : i === 1 ? deb * 0.62 : i === 2 ? deb * 0.95 : deb);
    }, { zapri: true, obrni: true });
    this.s.dodaj(g, { barva, vlakno: 0.7, skrij: this.podKapo });
    this.pokrito = (p) => { const x = p.x / this.L.o.rx, y = p.y / (p.y > 0 ? this.L.o.gor : this.L.o.dol), z = p.z / this.L.o.rz, th = (Math.atan2(Math.hypot(x, y), z) * 180) / Math.PI; return th > f((Math.atan2(y, x) * 180) / Math.PI) + 9; };
    return this;
  }

  /** Nastavi pred lasiščem: kaj je popolnoma pod pokrivalom. */
  podKapo?: (p: Vector3) => boolean;

  /** Koža, ušesa, nos. Kliči po lasišču. */
  koziNaObraz(o: { nos?: V3; nosY?: number; usesa?: boolean; uhoY?: number; vrat?: number; vratDol?: number } = {}): this {
    const { L, s, koza } = this, pk = this.pokrito;
    s.dodaj(L.mreza(), { vlakno: 0, skrij: (p) => (pk?.(p) ?? false) || (this.podKapo?.(p) ?? false), barva: (p, _n, c) => {
      c.set(koza.osnova);
      const b = Math.exp(-(((Math.abs(p.x) - 0.112) / 0.042) ** 2 + ((p.y + 0.062) / 0.035) ** 2)) * (p.z > 0 ? 1 : 0);
      zmes(c, koza.lica, 0.62 * b); zmes(c, koza.nos, 0.16 * glad(-0.1, -0.2, p.y));
    } });
    const n = o.nos ?? [0.031, 0.026, 0.028], ny = o.nosY ?? -0.046;
    s.dodaj(KROGLA(12, 8), { vlakno: 0, na: [0, ny, L.z(0, ny) + n[2] * 0.42], merilo: n, barva: (p, _n, c) => { c.set(koza.nos); zmes(c, koza.osnova, 0.35 * glad(ny - n[1], ny + n[1], p.y)); } });
    if (o.usesa !== false) {
      const uy = o.uhoY ?? -0.052, ux = L.o.rx + 0.028;
      s.par(KROGLA(12, 7), { vlakno: 0, na: [ux, uy, 0.02], merilo: [0.042, 0.051, 0.025], kot: [0, 0.3, -0.12], barva: (p, _n, c) => {
        c.set(koza.osnova); const d = Math.hypot((Math.abs(p.x) - ux - 0.002) / 0.024, (p.y - uy) / 0.032); zmes(c, koza.uho, p.z > 0.026 ? 0.75 * (1 - glad(0.45, 1.05, d)) : 0);
      } });
    }
    const vr = o.vrat ?? 0.058;
    s.dodaj(plasc([-L.o.dol - (o.vratDol ?? 0.06), -L.o.dol + 0.05], polni(12), (a, y, v) => v.set(Math.sin(a) * vr, y, Math.cos(a) * vr - 0.02)), { vlakno: 0, barva: koza.nos });
    return this;
  }

  /** Koder na površju lobanje: smer (azimut od +z proti +x, višina) v stopinjah, polosi [vodoravno, navpično, navzven]. */
  koder(az: number, el: number, r: V3, barva: BarvaTocke, o: { zunaj?: number; zasuk?: number; st?: number; vr?: number; do?: number } = {}): this {
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, n = new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), p = new Vector3();
    this.L.tocka(n, p, o.zunaj ?? 0);
    return this.kepa([p.x, p.y, p.z], [n.x, n.y, n.z], r, barva, o);
  }
  /** Kupolica v poljubni točki z dano normalo. */
  kepa(p: V3, n: V3, r: V3, barva: BarvaTocke, o: { zasuk?: number; st?: number; vr?: number; do?: number } = {}): this {
    const zad = n[2] < -0.3 && !o.st, N = new Vector3(...n).normalize(), t = Math.abs(N.y) > 0.98 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0).cross(N).normalize(), b = N.clone().cross(t), z = o.zasuk ?? 0;
    const T = t.clone().multiplyScalar(Math.cos(z)).addScaledVector(b, Math.sin(z)), B = N.clone().cross(T), g = kupola(o.st ?? (zad ? 9 : 10), o.vr ?? (zad ? 3 : 4), o.do), P = g.getAttribute('position');
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * r[0], y = P.getY(i) * r[1], w = P.getZ(i) * r[2]; P.setXYZ(i, p[0] + T.x * x + B.x * y + N.x * w, p[1] + T.y * x + B.y * y + N.y * w, p[2] + T.z * x + B.z * y + N.z * w); }
    const M = g.getAttribute('normal'), v = new Vector3();
    for (let i = 0; i < M.count; i++) { v.set(0, 0, 0).addScaledVector(T, M.getX(i) / r[0]).addScaledVector(B, M.getY(i) / r[1]).addScaledVector(N, M.getZ(i) / r[2]).normalize(); M.setXYZ(i, v.x, v.y, v.z); }
    this.s.dodaj(g, { barva, vlakno: 0.6 });
    return this;
  }
  pramen(t: readonly V3[], r: number | ((t: number) => number), barva: BarvaTocke, o?: OPramen): this { this.s.dodaj(pramen(t, r, o), { barva, vlakno: 0.6 }); return this; }
  parPramenov(t: readonly V3[], r: number | ((t: number) => number), barva: BarvaTocke, o?: OPramen): this { this.s.par(pramen(t, r, o), { barva, vlakno: 0.6 }); return this; }

  /** Očala: dva obročka pred očmi, mostiček in ročki do ušes. */
  ocala(barva: number, o: { r?: number; rx?: number; x?: number; deb?: number; macje?: number } = {}): this {
    const r = o.r ?? 0.05, rx = o.rx ?? r, x = o.x ?? 0.068, d = o.deb ?? 0.0062, m = o.macje ?? 0, L = this.L, z = L.z(x, 0) + 0.02, pr = 0.24;
    const rob = (f: number): V3 => { const c = Math.cos(f), s = Math.sin(f), k = 1 + m * Math.max(0, c) * Math.max(0, s) * 0.7; return [x + rx * c * k, r * s * (1 + m * 0.12 * c) + m * 0.006 * c, z - rx * c * k * pr]; };
    this.s.par(pramen(Array.from({ length: 14 }, (_, i) => rob((i / 14) * 6.283185)), d, { zapri: true, seg: 18, rad: 5, ven: [0.2, 0, 1] }), { barva, vlakno: 0 });
    const k = rob(Math.PI), zu = rob(0.12);
    this.s.dodaj(pramen([[-k[0], 0.008, k[2]], [0, 0.017, k[2] + 0.012], [k[0], 0.008, k[2]]], d * 0.95, { seg: 6, rad: 6 }), { barva, vlakno: 0 });
    this.s.par(pramen([[zu[0] - 0.003, zu[1], zu[2] - 0.002], [L.o.rx - 0.002, zu[1] * 0.7, 0.075], [L.o.rx + 0.012, -0.004, -0.02]], d * 0.9, { seg: 5, rad: 5 }), { barva, vlakno: 0 });
    return this;
  }
}

/** Vrtenina za pokrivala: profil [r, y] od spodaj navzgor; `val` zareže rebra. */
export function kapa(profil: readonly (readonly [number, number])[], o: { st?: number; globina?: number; rebra?: number; rebro?: number; celica?: (i: number, a: number) => number; premik?: (v: Vector3, a: number, i: number) => void } = {}): BufferGeometry {
  const st = o.st ?? 24; profil = [[0, profil[0]![1] + 0.012], ...profil]; const P0 = o.premik, C0 = o.celica;
  if (P0) o = { ...o, premik: (v, a, i) => { if (i) P0(v, a, i - 1); } }; if (C0) o = { ...o, celica: (i, a) => C0(Math.max(0, i - 1), a) };
  return mreza(profil.length - 1, st, (i, j, v) => {
    const a = (j / st) * 2 * Math.PI, [r0, y] = profil[i]!, r = r0 + (o.rebra && r0 > 0.02 ? (j % o.rebra === 0 ? -(o.rebro ?? 0.006) : 0) : 0);
    v.set(Math.sin(a) * r, y, Math.cos(a) * r * (o.globina ?? 1)); o.premik?.(v, a, i);
  }, { zapri: true, celica: o.celica && ((i, j) => o.celica!(i, ((j + 0.5) / st) * 2 * Math.PI)) });
}

/** Marjetica v ravnini xy, teme v +z. */
export function cvet(s: Sestava, na: V3, kot: V3, r: number, listi: number, bela: number, sredina: number, obraz = false): void {
  const g = new Sestava();
  for (let i = 0; i < listi; i++) { const f = (i / listi) * 6.283185 + 1.5708; g.dodaj(kupola(8, 2, 1.6), { na: [Math.cos(f) * r * 0.6, Math.sin(f) * r * 0.6, 0], kot: [0, 0, f], merilo: [r * 0.46, r * 0.38, r * 0.2], barva: bela, vlakno: 0 }); }
  g.dodaj(kupola(10, 3, 1.6), { na: [0, 0, r * 0.05], merilo: [r * 0.36, r * 0.36, r * 0.26], barva: sredina, vlakno: 0 });
  if (obraz) obrazek(g, [0, 0, r * 0.3], r * 0.3, 0x5a3416);
  s.vkljuci(g.koncaj({ ao: false }), na, kot);
}
/** Drobne oči in nasmeh na ravni podlagi. */
export function obrazek(s: Sestava, na: V3, r: number, barva: number): void {
  s.par(disk(6), { na: [r * 0.42, na[1] + r * 0.12, na[2]], merilo: [r * 0.13, r * 0.18, 1], barva, vlakno: 0 });
  s.dodaj(pramen([[-r * 0.32, na[1] - r * 0.12, na[2]], [0, na[1] - r * 0.4, na[2]], [r * 0.32, na[1] - r * 0.12, na[2]]], r * 0.075, { seg: 6, rad: 4, ven: [0, 0, 1], splosc: 0.5 }), { barva, vlakno: 0 });
}
/** Znak pekarne: nasmejana žemljica na medaljonu. Teme v +z, polmer r. */
export function znak(s: Sestava, na: V3, kot: V3, r: number, ozadje?: number): void {
  const g = new Sestava();
  if (ozadje !== undefined) g.dodaj(plosca(18), { merilo: [r * 1.2, r * 1.2, r * 0.12], barva: ozadje, vlakno: 0 });
  g.dodaj(plosca(16), { merilo: [r, r * 0.94, r * 0.2], barva: 0xa5611c, vlakno: 0 });
  g.dodaj(kupola(14, 2, 1.5), { na: [0, 0, r * 0.12], merilo: [r * 0.84, r * 0.78, r * 0.16], barva: 0xf7bd4c, vlakno: 0 });
  for (const x of [-0.3, 0, 0.3]) g.dodaj(pramen([[x * r - 0.1 * r, r * 0.3, r * 0.25], [x * r + 0.12 * r, r * 0.6, r * 0.22]], r * 0.05, { seg: 2, rad: 4, ven: [0, 0, 1], splosc: 0.6 }), { barva: 0xa5611c, vlakno: 0 });
  obrazek(g, [0, -r * 0.12, r * 0.285], r * 0.7, 0x4a2a14);
  g.par(disk(7), { na: [r * 0.5, -r * 0.3, r * 0.245], merilo: [r * 0.12, r * 0.09, 1], barva: 0xf08a5a, vlakno: 0 });
  s.vkljuci(g.koncaj({ ao: false }), na, kot);
}

/* ---------- trup ---------- */

export interface MereTrupa { hem: number; vrat: number; w: number; /** trebuh naprej */ trebuh?: number; profil?: readonly (readonly [number, number])[]; rz?: number }

export class Trup {
  readonly s = new Sestava();
  private f: (t: number) => number;
  constructor(readonly m: MereTrupa) {
    this.f = krivulja(m.profil ?? [[0, 0.208], [0.18, 0.228], [0.42, 0.222], [0.64, 0.208], [0.8, 0.178], [0.9, 0.143], [1, 0.085]]);
  }
  y(t: number): number { return this.m.hem + (this.m.vrat - this.m.hem) * t; }
  rx(y: number): number { return this.f((y - this.m.hem) / (this.m.vrat - this.m.hem)) * this.m.w; }
  /** Točka na plašču: kot a (0 spredaj), višina y, odmik navzven. */
  tocka(a: number, y: number, v: Vector3, odmik = 0): Vector3 {
    const rx = this.rx(y) + odmik, rz = this.rx(y) * (this.m.rz ?? 0.86) + odmik, c = Math.cos(a), s = Math.sin(a), t = (y - this.m.hem) / (this.m.vrat - this.m.hem);
    const b = (this.m.trebuh ?? 0.02) * Math.max(0, c) * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
    return v.set(s * rx, y, c * rz + b);
  }
  /** Kot, pri katerem je x na plašču enak danemu. */
  kot(x: number, y: number): number { return Math.asin(Math.max(-1, Math.min(1, x / this.rx(y)))); }
  na(x: number, t: number, odmik = 0): V3 { const y = this.y(t), v = this.tocka(this.kot(x, y), y, new Vector3(), odmik); return [v.x, v.y, v.z]; }
  /** Naklon površja za polaganje gumbov: [nagib okoli x, zasuk okoli y, 0]. */
  naklon(x: number, t: number): V3 {
    const y = this.y(t), a = this.kot(x, y), p = this.tocka(a, y - 0.01, new Vector3()), q = this.tocka(a, y + 0.01, new Vector3());
    return [-Math.atan2(p.z - q.z, 0.02) , a, 0];
  }

  /** Osnovni kos oblačila. */
  plasc(barva: BarvaTocke | undefined, o: { ys?: number[]; koti?: number[]; vr?: number; st?: number; odmik?: number | ((a: number, y: number) => number); celica?: (a: number, y: number) => number; od?: number; do?: number; spodaj?: boolean; vlakno?: number } = {}): this {
    const ys = o.ys ?? enakomerno(o.vr ?? 10, this.y(o.od ?? 0), this.y(o.do ?? 1)), od = o.odmik ?? 0, e = (a: number, y: number): number => (typeof od === 'number' ? od : od(a, y));
    const Y = o.spodaj === false ? ys : [ys[0]!, ys[0]!, ...ys];
    const koti = o.koti ?? polni(o.st ?? 24), nj = koti.length - 1, cel = Math.abs(koti[nj]! - koti[0]! - 2 * Math.PI) < 1e-6;
    this.s.dodaj(mreza(Y.length - 1, nj, (r, j, v) => {
      const y = Y[r]!, a = koti[j]!; let q = e(a, y);
      if (o.spodaj !== false && r === 0) q -= 0.06; else if (o.spodaj !== false && r === 1) q -= 0.008;
      this.tocka(a, y, v, q); if (o.spodaj !== false) { if (r === 0) v.y += 0.012; if (r === 2) v.y += 0.008; }
    }, { zapri: cel, celica: o.celica && ((r, j) => o.celica!((koti[j]! + koti[j + 1]!) / 2, (Y[r]! + Y[r + 1]!) / 2)) }), { barva: o.celica ? undefined : barva, vlakno: o.vlakno });
    return this;
  }
  gumbi(barva: number, ts: number[], r = 0.017, x = 0, odmik = 0): this {
    for (const t of ts) this.s.dodaj(plosca(10), { na: this.na(x, t, odmik - 0.001), kot: this.naklon(x, t), merilo: [r, r, r * 0.55], barva, vlakno: 0 });
    return this;
  }
  /** Zaobljen »bubi« ovratnik: dva režnja okoli vratu. */
  bubi(barva: number, o: { t?: number; r?: number; sirina?: number; odprto?: number } = {}): this {
    const t0 = o.t ?? 0.985, S = o.sirina ?? 0.062, od = o.odprto ?? 0.05;
    this.s.par(mreza(5, 12, (i, j, v) => {
      const q = j / 12, a = od + (Math.PI - od) * q, zao = Math.pow(Math.sin(Math.min(1, q * 4.5) * Math.PI / 2), 0.7), l = [0, 0.3, 0.75, 1, 1.0, 0.8][i]! * S * zao, d = [0.012, 0.016, 0.016, 0.011, 0.004, -0.002][i]!;
      const y0 = this.y(t0), y = y0 - l * 0.62; this.tocka(a, y, v, d);
    }, { obrni: true }), { barva });
    return this;
  }
  /** Rebrast ali gladek obroč okoli vratu (puli, ovratnik, šal). */
  obroc(barva: BarvaTocke, o: { t: number; r?: number; deb: number; visok?: number; rebra?: boolean; st?: number; val?: number; z?: number; nagib?: number }): this {
    const y = this.y(o.t), R = o.r ?? this.rx(y), st = o.st ?? 20, vrs = 8, h = o.visok ?? 1;
    this.s.dodaj(mreza(vrs, st, (i, j, v) => {
      const f = (i / vrs) * 6.283185, a = (j / st) * 6.283185, d = o.deb * (1 + (o.rebra && j % 2 ? -0.16 : 0) + (o.val ? o.val * Math.sin(a * 3 + 1) : 0)), r = R + Math.cos(f) * d;
      v.set(Math.sin(a) * r, y + Math.sin(f) * o.deb * h + (o.nagib ?? 0) * Math.cos(a), Math.cos(a) * r * 0.94 + (o.z ?? 0));
    }, { zapri: true, obrni: false }), { barva });
    return this;
  }
  /** Trak po površju trupa skozi točke [x, t]; plosko, debelina d. */
  trak(tocke: readonly (readonly [number, number])[], sir: number | ((t: number) => number), barva: BarvaTocke, o: { odmik?: number; deb?: number; seg?: number; zadaj?: boolean; konec?: boolean } = {}): this {
    const v = new Vector3(), w = new Vector3(), ns = o.seg ?? 8, P = Array.from({ length: ns + 1 }, (_, i): V3 => { poKrivulji(tocke.map(([x, t]): V3 => [x, t, 0]), i / ns, v); const y = this.y(v.y), a = this.kot(v.x, y); this.tocka(o.zadaj ? Math.PI - a : a, y, v, o.odmik ?? 0.004); return [v.x, v.y, v.z]; });
    this.s.dodaj(pramen(P, sir, { seg: ns, rad: 7, splosc: (o.deb ?? 0.008) / (typeof sir === 'number' ? sir : sir(0.5)), konec: o.konec, ven: (_t, p, n) => {
      const a = Math.atan2(p.x / 1, p.z / 0.86), e = 0.01; this.tocka(a, p.y - e, v); this.tocka(a, p.y + e, w); w.sub(v);
      n.set(Math.sin(a), 0, Math.cos(a)); n.addScaledVector(w, -n.dot(w) / w.lengthSq()).normalize();
    } }), { barva });
    return this;
  }
  /** Metuljček. */
  metuljcek(barva: BarvaTocke, t: number, r = 0.05): this {
    const p = this.na(0, t, 0.018);
    this.s.par(mreza(6, 10, (i, j, v) => { const q = i / 6, f = (j / 10) * 6.283185, h = r * (0.26 + 0.5 * glad(0, 0.75, q)) * (q > 0.9 ? 0.82 : 1), d = r * (0.2 + 0.2 * Math.sin(q * 3)) * (q > 0.9 ? 0.5 : 1); v.set(r * (0.08 + 1.05 * q), Math.sin(f) * h * (q === 1 ? 0.7 : 1), Math.cos(f) * d - q * r * 0.25); if (i === 6) { v.y *= 0.0; v.z = -r * 0.25; v.x = r * 1.1; } }, { zapri: true, obrni: true }), { na: p, barva });
    this.s.dodaj(KROGLA(10, 6), { na: [p[0], p[1], p[2] + 0.004], merilo: [r * 0.24, r * 0.3, r * 0.26], barva });
    return this;
  }
  /** Nahrbtnik z naramnicama. */
  nahrbtnik(barva: number, temna: number, xTrak = 0.115): this {
    const m = this.m, h = (m.vrat - m.hem) * 0.72, y = m.hem + (m.vrat - m.hem) * 0.5, zz = -this.rx(y) * 0.8 - 0.055, W = 0.165 * Math.max(1, m.w);
    this.s.dodaj(mreza(6, 14, (i, j, v) => { const e = -Math.PI / 2 + (Math.PI * i) / 6, a = (j / 14) * 6.283185, sp = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p; v.set(sp(Math.sin(a), 0.6) * sp(Math.cos(e), 0.45) * W, sp(Math.sin(e), 0.7) * h / 2 , sp(Math.cos(a), 0.7) * sp(Math.cos(e), 0.45) * 0.085); }, { zapri: true }), { na: [0, y, zz], barva });
    this.s.dodaj(mreza(5, 12, (i, j, v) => { const e = -Math.PI / 2 + (Math.PI * i) / 5, a = (j / 12) * 6.283185, sp = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p; v.set(sp(Math.sin(a), 0.6) * sp(Math.cos(e), 0.5) * W * 0.8, sp(Math.sin(e), 0.6) * h * 0.22, sp(Math.cos(a), 0.7) * sp(Math.cos(e), 0.5) * 0.045); }, { zapri: true }), { na: [0, y - h * 0.2, zz - 0.07], barva: temna });
    for (const s of [-1, 1]) this.trak([[s * xTrak * 0.72, 0.93], [s * xTrak * 0.95, 0.8], [s * xTrak * 1.08, 0.6], [s * xTrak * 1.12, 0.4], [s * xTrak * 1.35, 0.2]], 0.026, barva, { odmik: 0.007, deb: 0.01, seg: 9 });
    for (const s of [-1, 1]) this.s.dodaj(pramen([[s * xTrak * 0.72, this.y(0.92), this.na(xTrak * 0.72, 0.92)[2]], [s * xTrak * 0.8, this.y(0.96), 0], [s * xTrak * 0.8, this.y(0.82), zz + 0.05]], 0.026, { seg: 5, rad: 5, splosc: 0.4, ven: [0, 1, 0.01] }), { barva });
    return this;
  }
  /** Krilo ali rob plašča pod trupom. */
  krilo(barva: BarvaTocke | undefined, do_: number, sir: number, o: { od?: number; val?: number; st?: number; zgoraj?: number; koti?: number[]; celica?: (a: number, y: number) => number } = {}): this {
    const y1 = this.y(o.od ?? 0.12), r1 = this.rx(y1) - 0.006 + (o.zgoraj ?? 0), koti = o.koti ?? polni(o.st ?? 24), nj = koti.length - 1, rz = this.m.rz ?? 0.86;
    this.s.dodaj(mreza(5, nj, (i, j, v) => {
      const q = [0, 0, 0, 0.35, 0.7, 1][i]!, a = koti[j]!, y = do_ + (y1 - do_) * q + (i === 0 ? 0.015 : i === 2 ? 0.008 : 0), w = sir + (r1 - sir) * Math.pow(q, 0.8), r = (i === 0 ? w - 0.05 : i === 1 ? w - 0.006 : w) * (1 + (o.val ?? 0) * Math.cos(a * 8) * (1 - q));
      v.set(Math.sin(a) * r, y, Math.cos(a) * r * (rz + 0.04));
    }, { zapri: true, celica: o.celica && ((i, j) => o.celica!((koti[j]! + koti[j + 1]!) / 2, i)) }), { barva });
    return this;
  }
  polozi(g: BufferGeometry, x: number, t: number, odmik: number, merilo: number | V3, barva: BarvaTocke, zasuk = 0): this {
    const k = this.naklon(x, t); this.s.dodaj(g, { na: this.na(x, t, odmik), kot: [k[0], k[1], zasuk], merilo, barva }); return this;
  }
}
export { disk };
