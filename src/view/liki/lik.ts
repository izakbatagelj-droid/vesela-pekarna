import { Bone, Group, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { mulberry, snovSence } from '../kit/snovi';
import { snovLika } from './gradnja';
import { OBLIKE, type Oblika } from './obraz';
import { DLAN_D, DLAN_L, KOSTI, OBMOCJE_LIKA, zlijTelo, type Telo } from './telo';
import { geometrijeLika, LIKI, OPISI, type LikId, type MereLika } from './videz';

export type Izraz = 'nasmeh' | 'vesel' | 'zaskrbljen' | 'presenecen' | 'razmislja' | 'jé';

const I = Object.fromEntries(OBLIKE.map((k, i) => [k, i])) as Record<Oblika, number>;
const N = OBLIKE.length;
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _d = new Vector3(), _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _m = new Matrix4(), _q = new Quaternion();
const senca = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const mehko = (x: number): number => x * x * (3 - 2 * x);

/** Stranka: izhodišče na tleh med stopali, gleda proti +z. */
export class Lik {
  readonly koren = new Group();
  readonly visina: number;
  readonly dlan = new Object3D();
  hodi = 0;
  private telo = new Group();
  /** Stična senca; Gostje jih izriše skupaj, zato je pri njih skrita. */
  readonly senca: Mesh;
  private trup: Bone; private glava: Bone; private noge: Bone; private obraz: Mesh; private koza: SkinnedMesh; private zlito: Telo;
  private nad: [Bone, Bone]; private pod: [Bone, Bone]; // 0 leva (+x), 1 desna (−x)
  private mere: MereLika;
  private cilj = new Float32Array(N); private zdaj = new Float32Array(N);
  private stanje: Izraz = 'nasmeh';
  private govor = 0; private tempo = 0; private mah = 0; private vesel = 0; private drzi = 0; private drziCilj = 0;
  private mezik = 0; private doMezika: number; private korak = 0; private hoja = 0; private faza: number;
  private gleda = false; private ciljP = new Vector3(); private yaw = 0; private pitch = 0; private ox = 0; private oy = 0; private pogledDo = 0; private pogledX = 0; private pogledY = 0;
  private roka: [Vector3, Vector3] = [new Vector3(), new Vector3()]; private mir: [Vector3, Vector3] = [new Vector3(), new Vector3()];
  private r: () => number;

  constructor(readonly id: LikId) {
    const g = geometrijeLika(id), o = OPISI[id], s = snovLika(); this.mere = g.mere; this.visina = g.mere.visina;
    this.r = mulberry(LIKI.indexOf(id) * 97 + 13 + Math.floor(Math.random() * 1e6)); this.faza = this.r() * 6; this.doMezika = 0.8 + this.r() * 3;
    const m = (q: typeof g.trup, ime: string): Mesh => { const x = new Mesh(q, s); x.name = `${id}:${ime}`; x.castShadow = false; x.receiveShadow = true; return x; };
    const kosti = KOSTI.map((k) => { const b = new Bone(); b.name = `${id}:${k}`; return b; }) as [Bone, Bone, Bone, Bone, Bone, Bone, Bone];
    [this.trup, this.glava, this.noge] = kosti; this.nad = [kosti[3], kosti[4]]; this.pod = [kosti[5], kosti[6]]; this.obraz = m(g.obraz, 'obraz');
    this.zlito = zlijTelo(g); this.zlito.geometrija.setDrawRange(0, this.zlito.polna);
    const ko = this.koza = new SkinnedMesh(this.zlito.geometrija, s); ko.name = `${id}:telo`; ko.receiveShadow = true; ko.boundingSphere = OBMOCJE_LIKA.clone();
    ko.bind(new Skeleton(kosti, kosti.map(() => new Matrix4())), new Matrix4());
    this.glava.add(this.obraz); this.glava.position.y = g.mere.vrat; this.glava.rotation.order = 'YXZ';
    const sen = this.senca = new Mesh(senca, snovSence()); sen.name = `${id}:senca`; sen.scale.set(0.62 * o.trup.w, 1, 0.5 * o.trup.w); sen.position.y = 0.004; sen.renderOrder = 1;
    this.telo.add(this.trup, this.glava, ...this.nad, ...this.pod, this.dlan); this.koren.add(this.telo, this.noge, this.koza, sen); this.koren.name = id;
    const H = g.mere.vrat - o.trup.hem;
    for (const k of [0, 1] as const) {
      const st = k ? -1 : 1, p = k ? o.desno : o.levo;
      if (p) this.mir[k].set(p[0] * g.mere.rama[0] * 1.45, o.trup.hem + H * p[1], p[2]);
      else this.mir[k].set(st * (g.mere.rama[0] + 0.125), g.mere.rama[1] - (g.mere.lu + g.mere.lf) * 0.9, 0.07);
      this.roka[k].copy(this.mir[k]);
    }
    this.dlan.position.set(0, g.mere.rama[1] - 0.2 * H - 0.05, 0.36);
    this.nastaviIzraz(); this.zdaj.set(this.cilj); this.posodobi(0, 0);
  }

  izraz(i: Izraz): void { if (i === this.stanje) return; this.stanje = i; this.nastaviIzraz(); }
  private nastaviIzraz(): void {
    const c = this.cilj, od = OPISI[this.id].odprta ?? 0; c.fill(0);
    switch (this.stanje) {
      case 'nasmeh': c[I.ustaOdprta] = od; break;
      case 'vesel': c[I.ustaOdprta] = Math.max(0.95, od); c[I.obrviGor] = 0.55; c[I.smejOci] = 1; break;
      case 'zaskrbljen': c[I.ustaSkrb] = 1; c[I.obrviSkrb] = 1; c[I.obrviGor] = 0.2; break;
      case 'presenecen': c[I.ustaO] = 0.9; c[I.obrviGor] = 1.15; c[I.mezik] = -0.14; break;
      case 'razmislja': c[I.ustaMisel] = 1; c[I.obrviMisel] = 1; break;
      case 'jé': c[I.obrviGor] = 0.35; c[I.smejOci] = 0; break;
    }
  }
  /** Odprtost in zaokroženost ust iz posnetka; ima prednost pred izmišljenim mrmranjem. */
  usta: { odprto: number; okroglo: number } | null = null;
  govori(sek: number): void { this.govor = Math.max(this.govor, sek); }
  poglej(c: Vector3 | null): void { this.gleda = !!c; if (c) this.ciljP.copy(c); }
  pozdravi(): void { this.mah = 2.1; }
  primi(): void { this.drziCilj = 1; }
  spusti(): void { this.drziCilj = 0; }
  praznuj(): void { this.vesel = 2.2; }

  posodobi(dt: number, t: number): void {
    dt = Math.min(dt, 0.1);
    const o = OPISI[this.id], M = this.mere, T = t + this.faza, k = (h: number): number => 1 - Math.exp(-dt * h);
    this.hoja += (this.hodi - this.hoja) * k(9); this.korak += dt * (3.5 + 6.5 * this.hoja) * Math.min(1, this.hoja * 4);
    this.govor = Math.max(0, this.govor - dt); this.mah = Math.max(0, this.mah - dt); this.vesel = Math.max(0, this.vesel - dt);
    this.drzi += Math.sign(this.drziCilj - this.drzi) * Math.min(Math.abs(this.drziCilj - this.drzi), dt * 3.2);
    const h = this.hoja, F = this.korak, sk = this.vesel > 0 ? Math.abs(Math.sin((2.2 - this.vesel) * 7)) * Math.min(1, this.vesel * 2) : 0, dih = Math.sin(T * 1.7);

    /* telo */
    this.telo.position.y = h * (0.016 * Math.abs(Math.cos(F)) - 0.008) + sk * 0.07;
    this.telo.rotation.set(h * 0.045, h * 0.07 * Math.sin(F), h * 0.045 * Math.sin(F) + (1 - h) * 0.012 * Math.sin(T * 0.6));
    this.trup.scale.set(1 + 0.006 * dih, 1 + 0.004 * dih, 1 + 0.012 * dih);
    this.noge.position.y = sk * 0.07;
    const n = this.koza.morphTargetInfluences!; n[0] = h * Math.sin(F); n[1] = h * Math.max(0, Math.cos(F)) + sk * 0.25; n[2] = h * Math.max(0, -Math.cos(F)) + sk * 0.25;

    /* pogled */
    let zy = 0, zp = 0;
    if (this.gleda) {
      this.koren.updateWorldMatrix(true, false); _a.copy(this.ciljP).applyMatrix4(_m.copy(this.koren.matrixWorld).invert());
      _a.y -= M.vrat + M.glavaY; zy = Math.atan2(_a.x, _a.z); zp = -Math.atan2(_a.y, Math.hypot(_a.x, _a.z)); zy = Math.max(-1.25, Math.min(1.25, zy)); zp = Math.max(-0.65, Math.min(0.65, zp));
    } else {
      this.pogledDo -= dt; if (this.pogledDo <= 0) { this.pogledDo = 1.6 + this.r() * 3; const mir = this.r() < 0.45; this.pogledX = mir ? 0 : (this.r() - 0.5) * 0.5; this.pogledY = mir ? 0 : (this.r() - 0.5) * 0.18; }
      zy = this.pogledX * (1 - h); zp = this.pogledY * (1 - h);
    }
    if (this.stanje === 'razmislja') { zy += 0.22; zp -= 0.2; }
    const gy = Math.max(-0.85, Math.min(0.85, zy * 0.72)), gp = Math.max(-0.32, Math.min(0.38, zp * 0.65));
    this.yaw += (gy - this.yaw) * k(6); this.pitch += (gp - this.pitch) * k(6);
    this.ox += (Math.max(-1, Math.min(1, (zy - this.yaw) * 2.6)) - this.ox) * k(16); this.oy += (Math.max(-1, Math.min(1, -(zp - this.pitch) * 3)) - this.oy) * k(16);
    const kima = this.govor > 0 || this.usta ? 0.035 * Math.sin(T * 5.2) : 0;
    this.glava.rotation.set(this.pitch + kima + 0.012 * Math.sin(T * 1.7 + 0.6) - h * 0.03, this.yaw - h * 0.05 * Math.sin(F), (o.nagib ?? 0) * -1 * (1 - 0.4 * h) + 0.02 * Math.sin(T * 0.9) + (this.stanje === 'razmislja' ? 0.1 : 0) - h * 0.03 * Math.sin(F));
    this.glava.position.y = M.vrat + 0.003 * dih;

    /* obraz */
    const c = this.cilj, z = this.zdaj, f = this.obraz.morphTargetInfluences!; let uOd = c[I.ustaOdprta]!, uO = c[I.ustaO]!, uS = c[I.ustaSkrb]!, uM = c[I.ustaMisel]!, smej = c[I.smejOci]!, gor = c[I.obrviGor]!;
    if (this.vesel > 0) { uOd = 1; uO = uS = uM = 0; smej = 1; gor = 0.6; }
    if (this.usta) {
      const { odprto: a, okroglo: b } = this.usta; uOd = a * (1 - 0.6 * b); uO = b; uS *= 0.4 * (1 - Math.max(a, b)); uM = 0; if (this.vesel <= 0) smej *= 0.6;
    } else if (this.govor > 0) {
      this.tempo += dt * 15; const a = 0.5 + 0.5 * Math.sin(this.tempo) * (0.6 + 0.4 * Math.sin(this.tempo * 0.37)), b = 0.5 + 0.5 * Math.sin(this.tempo * 0.43 + 1);
      uOd = a * (0.35 + 0.45 * b) * (this.stanje === 'zaskrbljen' ? 0.4 : 1); uO = (1 - b) * a * 0.55; uS *= 0.5 * (1 - a); uM *= 1 - a;
    } else if (this.stanje === 'jé') { const a = 0.5 + 0.5 * Math.sin(T * 9); uO = 0.32 * a; uM = 0.6 * (0.5 + 0.5 * Math.sin(T * 4.5)); uOd = 0; }
    const hu = this.usta ? 38 : this.govor > 0 || this.stanje === 'jé' ? 26 : 11;
    const g = (i: number, v: number, q: number): void => { z[i] = z[i]! + (v - z[i]!) * k(q); };
    g(I.ustaOdprta, uOd, hu); g(I.ustaO, uO, hu); g(I.ustaSkrb, uS, hu); g(I.ustaMisel, uM, hu); g(I.smejOci, smej, 14); g(I.obrviGor, gor + (this.govor > 0 ? 0.2 * Math.max(0, Math.sin(T * 2.3)) : 0), 10); g(I.obrviSkrb, c[I.obrviSkrb]!, 10); g(I.obrviMisel, c[I.obrviMisel]!, 10); g(I.mezik, c[I.mezik]!, 12);
    this.doMezika -= dt; if (this.doMezika <= 0) { this.mezik = 0.17; this.doMezika = this.r() < 0.18 ? 0.3 : 1.8 + this.r() * 3.6; }
    let mz = 0; if (this.mezik > 0) { this.mezik -= dt; mz = mehko(Math.min(1, Math.max(0, 1 - Math.abs(this.mezik - 0.085) / 0.085) * 1.5)); }
    for (let i = 0; i < N; i++) f[i] = z[i]!;
    const od = 1 - z[I.smejOci]!; f[I.mezik] = Math.max(z[I.mezik]!, mz * od) ; if (mz > 0) f[I.mezik] = z[I.mezik]! * (1 - mz) + mz * od;
    f[I.poglejX] = this.ox; f[I.poglejY] = this.oy;

    /* roke */
    const pov = o.mahaj ?? -1, d = mehko(this.drzi);
    for (const s of [0, 1] as const) {
      const st = s ? -1 : 1, p = _a.copy(this.mir[s]); let od2 = d * 0.55, mah = 0;
      p.y += 0.004 * dih; const prost = (s ? o.desno : o.levo) ? 0.12 : 1;
      p.z += -st * h * prost * 0.13 * Math.sin(F); p.y += h * prost * 0.03 * Math.abs(Math.sin(F)); p.x += h * prost * -st * 0.02;
      if (d > 0 && !(s === 1 && o.vDesni && false)) { _b.set(st * 0.105, this.dlan.position.y + 0.035 + 0.003 * dih, 0.33); p.lerp(_b, d); }
      if (this.mah > 0 && st === pov) { const w = mehko(Math.min(1, this.mah * 3.5, (2.1 - this.mah) * 4)); od2 = Math.max(od2, w); mah = w; _b.set(st * (M.rama[0] + 0.15 + 0.055 * Math.sin((2.1 - this.mah) * 11)), M.rama[1] + 0.19, 0.13); p.lerp(_b, w); }
      if (this.vesel > 0 && d < 0.5) { const w = mehko(Math.min(1, this.vesel * 3, (2.2 - this.vesel) * 5)), pl = 0.5 + 0.5 * Math.sin((2.2 - this.vesel) * 14); od2 = Math.max(od2, w); _b.set(st * (0.035 + 0.11 * pl), M.rama[1] + 0.0, 0.32); p.lerp(_b, w); }
      this.roka[s].lerp(p, dt === 0 ? 1 : k(14)); this.resiRoko(s, st, d, mah); this.koza.morphTargetInfluences![s ? DLAN_D : DLAN_L] = s === 1 && o.vDesni ? 0 : od2;
    }
  }

  /** Dvočlenska roka: komolec navzdol in navzven, dlan v cilj. */
  private resiRoko(s: 0 | 1, st: number, d: number, mah: number): void {
    const M = this.mere, A = _b.set(st * M.rama[0], M.rama[1], M.rama[2]), C = _c.copy(this.roka[s]);
    const v = _d.copy(C).sub(A); let L = v.length(); const maks = (M.lu + M.lf) * 0.985; if (L > maks) { C.copy(A).addScaledVector(v, maks / L); L = maks; }
    v.normalize(); const x = Math.max(-1, Math.min(1, (M.lu * M.lu + L * L - M.lf * M.lf) / (2 * M.lu * L))), a = Math.acos(x);
    const dv = Math.max(0, C.y - A.y) * 2.5; // dvignjena roka: komolec bolj vstran
    _x.set(st * (0.6 + dv), -1 + Math.min(0.6, dv), -0.35); _x.addScaledVector(v, -_x.dot(v)).normalize();
    const E = _z.copy(A).addScaledVector(v, Math.cos(a) * M.lu).addScaledVector(_x, Math.sin(a) * M.lu);
    const nad = this.nad[s], pod = this.pod[s];
    this.usmeri(nad, A, E, st, 0, 0); this.usmeri(pod, E, C, st, d, mah);
  }
  /** −y mreže usmeri od a proti b; +z naj gleda naprej oziroma navzgor, ko je roka vodoravna. */
  private usmeri(m: Bone, a: Vector3, b: Vector3, st: number, d: number, mah: number): void {
    m.position.copy(a); _y.copy(a).sub(b).normalize();
    const nx = _x.set(st * (1 - 0.8 * mah), 0.35 * (1 - d) * (1 - mah), -mah); // zunanja stran; pri mahanju dlan gleda naprej
    nx.addScaledVector(_y, -nx.dot(_y)); if (nx.lengthSq() < 1e-4) nx.set(0, 0, 1); nx.normalize();
    _a.copy(nx).cross(_y); // z = x × y
    if (st < 0) { _m.makeBasis(nx.negate(), _y, _a.negate()); } else _m.makeBasis(nx, _y, _a);
    m.quaternion.copy(_q.setFromRotationMatrix(_m));
  }

  /** Poenostavljena mreža za oddaljene goste. */
  set dalec(d: boolean) { const z = this.zlito; if (d && z.dalec) z.geometrija.setDrawRange(z.polna, z.dalec); else z.geometrija.setDrawRange(0, z.polna); }

  dispose(): void { this.koza.skeleton.dispose(); this.koren.removeFromParent(); this.koren.clear(); }
}
