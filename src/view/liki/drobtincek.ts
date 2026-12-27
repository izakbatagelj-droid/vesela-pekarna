import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Object3D, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { zaobljena, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { snov, snovSence } from '../kit/snovi';
import { disk, glad, kupola, mreza, plosca, pramen, Sestava, zmes, type BarvaTocke } from './gradnja';
import { kapa, KROGLA, znak } from './oblacila';

export type IzrazRobota = 'vesel' | 'caka' | 'dela' | 'zmeden';

/* Zaslon je ena mreža potez; oči in usta so oblike (morph): 0 vesel (osnova), 1 čaka (piki), 2 dela (stisnjeni črti), 3 zmeden, 4 mežik, 5 odprta usta. */
const TEMNA = 0x1f2b2c, KREMNA = 0xf8ead2, T = 0x2f9488;

interface Geo { telo: BufferGeometry; glava: BufferGeometry; roki: BufferGeometry; kolesi: BufferGeometry; zaslon: BufferGeometry }
let geo: Geo | undefined;

function poteza(t: (q: number) => [number, number], r: (q: number) => number, N = 12): number[] {
  // ploski trak z zaobljenima koncema: 2 točki na vrstico
  const o: number[] = [];
  for (let i = 0; i <= N; i++) {
    const q = i / N, e = 1e-3, a = t(Math.max(0, q - e)), b = t(Math.min(1, q + e)), c = t(q); let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const w = r(q) * Math.sqrt(Math.max(0.0, 1 - Math.pow(Math.abs(q * 2 - 1), 10)));
    o.push(c[0] + nx * w, c[1] + ny * w, 0, c[0] - nx * w, c[1] - ny * w, 0);
  }
  return o;
}
function zaslon(): BufferGeometry {
  const lok = (cx: number, cy: number, w: number, h: number) => (q: number): [number, number] => [cx + (q * 2 - 1) * w, cy + h * (1 - (q * 2 - 1) ** 2)];
  const X = 0.068, Y = 0.014, R = 0.0088;
  type St = [ReturnType<typeof lok>, (q: number) => number, ReturnType<typeof lok>, (q: number) => number, ReturnType<typeof lok>, (q: number) => number];
  const r = (v: number) => () => v, pika = (q: number): number => 0.021 * Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2));
  const smeh = lok(0, -0.03, 0.025, -0.017);
  const S: St[] = [
    [lok(-X, Y, 0.027, 0.029), r(R), lok(X, Y, 0.027, 0.029), r(R), smeh, r(0.0072)],
    [(q) => [-X, Y - 0.012 + q * 0.044], pika, (q) => [X, Y - 0.012 + q * 0.044], pika, lok(0, -0.03, 0.015, -0.007), r(0.0055)],
    [(q) => [-X - 0.021 + q * 0.042, Y + 0.006], (q) => 0.013 * Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2)), (q) => [X - 0.021 + q * 0.042, Y + 0.006], (q) => 0.013 * Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2)), lok(0, -0.033, 0.017, -0.009), r(0.0062)],
    [(q) => [-X, Y - 0.008 + q * 0.04], pika, (q) => [X - 0.019 + q * 0.038, Y + 0.008], r(R), (q) => [-0.022 + q * 0.044, -0.033 + 0.0055 * Math.sin(q * 11)], r(0.0052)],
    [(q) => [-X - 0.019 + q * 0.038, Y + 0.008], r(0.0045), (q) => [X - 0.019 + q * 0.038, Y + 0.008], r(0.0045), smeh, r(0.0072)],
    [lok(-X, Y, 0.027, 0.029), r(R), lok(X, Y, 0.027, 0.029), r(R), (q) => [-0.017 + q * 0.034, -0.036], (q) => 0.0135 * Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2)) + 0.002],
  ];
  // zaslon je ukrivljen: z po naličju
  const z = (x: number, y: number): number => 0.1795 - 0.95 * x * x - 0.5 * y * y;
  const poz = S.map((s) => { const p = [...poteza(s[0], s[1]), ...poteza(s[2], s[3]), ...poteza(s[4], s[5])]; for (let i = 0; i < p.length; i += 3) p[i + 2] = z(p[i]!, p[i + 1]!); return p; });
  const g = new BufferGeometry(), n = poz[0]!.length / 3, ix: number[] = [], c = new Color(0xffd93b), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { const a = k * 26 + i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2, a, a + 3, a + 1, a, a + 2, a + 3); }
  g.setAttribute('position', new BufferAttribute(new Float32Array(poz[0]!), 3)); g.setAttribute('color', new BufferAttribute(col, 3)); g.setIndex(ix);
  g.morphTargetsRelative = true; g.morphAttributes.position = poz.slice(1).map((p) => new BufferAttribute(new Float32Array(p.map((v, i) => v - poz[0]![i]!)), 3));
  g.computeBoundingSphere(); return g;
}

const sp = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p;
const blok = (st: number, vr: number, a: V3, e1: number, e2: number): BufferGeometry =>
  mreza(vr, st, (i, j, v) => { const e = -Math.PI / 2 + (Math.PI * i) / vr, f = (j / st) * 6.283185; v.set(sp(Math.sin(f), e1) * sp(Math.cos(e), e2) * a[0], sp(Math.sin(e), e2) * a[1], sp(Math.cos(f), e1) * sp(Math.cos(e), e2) * a[2]); }, { zapri: true });

function zgradi(): Geo {
  const te = new Sestava();
  const tr = blok(20, 11, [0.172, 0.135, 0.138], 0.72, 0.62);
  te.dodaj(tr, { na: [0, 0.265, 0], barva: (p, _n, c) => { c.set(T); zmes(c, 0x1c665f, 0.5 * (1 - glad(0.17, 0.32, p.y))); }, vlakno: 0 });
  te.dodaj(kapa([[0.125, 0.0], [0.152, 0.012], [0.158, 0.04], [0.15, 0.06]], { st: 22, globina: 0.8 }), { na: [0, 0.1, 0], barva: KREMNA, vlakno: 0 }); // kremno podvozje
  te.dodaj(kapa([[0.085, 0], [0.09, 0.02], [0.085, 0.035]], { st: 18 }), { na: [0, 0.388, 0], barva: TEMNA, vlakno: 0 });
  te.dodaj(plosca(20), { na: [0, 0.275, 0.129], merilo: [0.056, 0.056, 0.012], barva: KREMNA, vlakno: 0 });
  znak(te, [0, 0.275, 0.137], [0, 0, 0], 0.044);
  te.par(KROGLA(9, 6), { na: [0.166, 0.33, 0], merilo: [0.036, 0.04, 0.04], barva: KREMNA, vlakno: 0 });
  // sprednje majhno kolesce
  te.dodaj(KROGLA(10, 7), { na: [0, 0.035, 0.085], merilo: [0.022, 0.035, 0.035], barva: TEMNA, vlakno: 0 }); te.dodaj(zaobljena(0.05, 0.1, 0.03, 0.01, 1), { na: [0, 0.08, 0.07], barva: TEMNA, vlakno: 0 });
  te.dodaj(zaobljena(0.24, 0.035, 0.035, 0.012, 1), { na: [0, 0.09, -0.015], barva: TEMNA, vlakno: 0 });

  const gl = new Sestava(), GY = 0.155; // vrtišče na vratu
  const h = blok(24, 13, [0.205, 0.158, 0.165], 0.74, 0.72);
  gl.dodaj(h, { na: [0, GY, 0], vlakno: 0, barva: (p, _n, c) => { c.set(T); zmes(c, 0x1c665f, 0.45 * (1 - glad(0.0, 0.14, p.y))); } });
  // zaslon z odebeljenim robom
  const okv = (r: number, i: number): ((f: number) => [number, number]) => (f) => [sp(Math.cos(f), 0.55) * (0.148 * r), sp(Math.sin(f), 0.6) * (0.094 * r) + i];
  const zs = (x: number, y: number): number => 0.1765 - 0.95 * x * x - 0.5 * y * y;
  gl.dodaj(mreza(2, 24, (i, j, v) => { const [x, y] = okv([0, 0.8, 1.0][i]!, 0)((j / 24) * 6.283185); v.set(x, GY + y, zs(x, y) - (i === 2 ? 0.012 : 0)); }, { zapri: true, obrni: true }), { barva: 0x14181a, vlakno: 0 });
  gl.dodaj(mreza(4, 24, (i, j, v) => { const r = [0.99, 1.0, 1.05, 1.1, 1.12][i]!, d = [-0.012, 0.002, 0.006, -0.002, -0.045][i]!, [x, y] = okv(r, 0)((j / 24) * 6.283185); v.set(x, GY + y, zs(x, y) + d); }, { zapri: true, obrni: true }), { barva: 0x3aa598, vlakno: 0 });
  gl.par(kupola(14, 4, 1.62), { na: [0.19, GY - 0.005, -0.005], kot: [0, Math.PI / 2, 0], merilo: [0.08, 0.088, 0.045], barva: KREMNA, vlakno: 0 }); // slušalki
  gl.dodaj(kapa([[0.102, 0], [0.107, 0.005], [0.105, 0.036], [0.098, 0.04]], { st: 20 }), { na: [0, GY + 0.142, -0.01], kot: [0, 0, 0.05], barva: P.rumenaTemna, vlakno: 0 });
  const B: BarvaTocke = (p, n, c) => { c.set(0xfffaf2); zmes(c, 0xdccab6, 0.35 * Math.max(0, -n.y) + 0.2 * (1 - glad(GY + 0.18, GY + 0.3, p.y))); };
  gl.dodaj(kapa([[0.098, 0.0], [0.096, 0.03], [0.096, 0.055], [0.1, 0.085]], { st: 18 }), { obdrzi: true, na: [0, GY + 0.178, -0.01], kot: [0, 0, 0.05], barva: B, vlakno: 0.5 });
  for (const [x, y, z, r] of [[-0.075, 0.262, 0.02, 0.062], [0.07, 0.268, 0.02, 0.062], [0, 0.278, 0.045, 0.062], [0, 0.274, -0.065, 0.066], [-0.062, 0.268, -0.045, 0.058], [0.062, 0.272, -0.045, 0.058], [-0.004, 0.3, -0.008, 0.066]] as const) gl.dodaj(KROGLA(10, 6), { na: [x * 1.25 - 0.014, GY + y + 0.004, z * 1.15], merilo: r * 1.18, barva: B, vlakno: 0.5 });

  // roka: vrtišče v rami, −y navzdol; kremna nadlaket, temen zgib, kremna krogla dlani
  const ro = new Sestava();
  ro.dodaj(pramen([[0, 0, 0], [0.012, -0.05, 0.012], [0.012, -0.085, 0.04]], 0.0265, { seg: 4, rad: 9 }), { barva: KREMNA, vlakno: 0 });
  ro.dodaj(pramen([[0.012, -0.072, 0.022], [0.008, -0.095, 0.075], [0.0, -0.095, 0.115]], 0.0225, { seg: 4, rad: 8 }), { barva: TEMNA, vlakno: 0 });
  ro.dodaj(KROGLA(10, 7), { na: [-0.004, -0.092, 0.142], merilo: 0.041, barva: KREMNA, vlakno: 0 });
  ro.dodaj(KROGLA(8, 6), { na: [-0.036, -0.075, 0.156], merilo: [0.014, 0.018, 0.022], barva: KREMNA, vlakno: 0 });

  const ko = new Sestava();
  for (const s of [-1, 1]) {
    ko.dodaj(mreza(5, 16, (i, j, v) => { const f = (j / 16) * 6.283185, [x, r] = ([[-0.03, 0.05], [-0.029, 0.066], [-0.016, 0.075], [0.016, 0.075], [0.029, 0.066], [0.03, 0.05]] as const)[i]!; v.set(x, Math.cos(f) * r, Math.sin(f) * r); }, { zapri: true }), { na: [s * 0.142, 0, 0], barva: 0x24282a, vlakno: 0 });
    ko.dodaj(plosca(14), { na: [s * 0.17, 0, 0], kot: [0, (s * Math.PI) / 2, 0], merilo: [0.046, 0.046, 0.012], barva: KREMNA, vlakno: 0 });
    for (let i = 0; i < 4; i++) { const f = i * 1.5708; ko.dodaj(disk(6), { na: [s * 0.1835, Math.cos(f) * 0.026, Math.sin(f) * 0.026], kot: [0, (s * Math.PI) / 2, 0], merilo: [0.006, 0.006, 0.005], barva: T, vlakno: 0 }); }
    ko.dodaj(plosca(10), { na: [s * 0.18, 0, 0], kot: [0, (s * Math.PI) / 2, 0], merilo: [0.014, 0.014, 0.006], barva: T, vlakno: 0 });
  }
  const ao = { zarkov: 12, doseg: 0.08, moc: 0.5 };
  return { telo: te.koncaj({ ao }), glava: gl.koncaj({ ao }), roki: ro.koncaj({ ao: false }), kolesi: ko.koncaj({ ao: false }), zaslon: zaslon() };
}

/** Drobtinček, robotski pomočnik. Izhodišče na tleh, gleda proti +z, visok pribl. 0,95 m s kapo. */
export class Drobtincek {
  readonly koren = new Group();
  readonly pladenj = new Object3D();
  readonly visina = 0.95;
  /** Hitrost vožnje −1..1 (naprej je +). */
  vozi = 0;
  /** 0 roki ob telesu, 1 roki naprej s pladnjem. */
  dvignjen = 0;
  private telo = new Group(); private glava: Mesh; private zaslon: Mesh; private rL: Mesh; private rD: Mesh; private kolesi: Mesh;
  private stanje: IzrazRobota = 'vesel'; private govor = 0; private v = 0; private d = 0; private mezik = 0; private doMezika = 2; private tempo = 0;

  constructor() {
    geo ??= zgradi(); const g = geo, L = snov('lesk');
    const m = (q: BufferGeometry, ime: string): Mesh => { const x = new Mesh(q, L); x.name = `drobtincek:${ime}`; x.castShadow = false; x.receiveShadow = true; return x; };
    const te = m(g.telo, 'telo'); this.glava = m(g.glava, 'glava'); this.glava.position.y = 0.41; this.kolesi = m(g.kolesi, 'kolesi'); this.kolesi.position.set(0, 0.075, -0.015);
    this.rL = m(g.roki, 'rokaL'); this.rD = m(g.roki, 'rokaD'); this.rL.position.set(0.184, 0.333, 0); this.rD.position.set(-0.184, 0.333, 0); this.rD.scale.x = -1;
    this.zaslon = new Mesh(g.zaslon, snov('sij')); this.zaslon.name = 'drobtincek:zaslon'; this.zaslon.position.y = 0.155; this.glava.add(this.zaslon);
    this.pladenj.position.set(0, 0.36, 0.24); this.telo.add(te, this.glava, this.rL, this.rD, this.pladenj); this.koren.add(this.telo, this.kolesi); this.koren.name = 'drobtincek';
    const sen = new Mesh(mergeGeometries(([[0.74, 0.68, 0, 0], [0.56, 0.44, 0, -0.01], [0.17, 0.26, 0.15, -0.015], [0.17, 0.26, -0.15, -0.015], [0.15, 0.17, 0, 0.1]] as const).map(([w, d, x, z], i) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, i * 0.0006, z)))!, snovSence()); sen.name = 'drobtincek:senca'; sen.position.y = 0.005; sen.renderOrder = 1; this.koren.add(sen);
    const merilo = 0.95 / 0.945; this.koren.scale.setScalar(merilo);
    this.posodobi(0, 0);
  }
  izraz(i: IzrazRobota): void { this.stanje = i; }
  govori(sek: number): void { this.govor = Math.max(this.govor, sek); }

  posodobi(dt: number, t: number): void {
    dt = Math.min(dt, 0.1); const k = (h: number): number => 1 - Math.exp(-dt * h);
    this.v += (this.vozi - this.v) * k(6); this.d += (this.dvignjen - this.d) * k(8); this.govor = Math.max(0, this.govor - dt);
    this.kolesi.rotation.x += dt * this.v * 9;
    const dela = this.stanje === 'dela' ? 1 : 0, zm = this.stanje === 'zmeden' ? 1 : 0;
    this.telo.rotation.x = 0.07 * this.v; this.telo.position.y = 0.004 * Math.sin(t * 2.2) + Math.abs(this.v) * 0.003 * Math.sin(t * 24);
    this.glava.rotation.set(-0.04 * this.v + 0.02 * Math.sin(t * 1.4) + dela * 0.12 + (this.govor > 0 ? 0.04 * Math.sin(t * 6) : 0), 0.08 * Math.sin(t * 0.7) * (1 - dela), 0.03 * Math.sin(t * 0.9) + zm * 0.16);
    this.glava.position.y = 0.41 + 0.003 * Math.sin(t * 2.2 + 0.8);
    const f = this.zaslon.morphTargetInfluences!, q = k(14), c = this.stanje;
    f[0]! += ((c === 'caka' ? 1 : 0) - f[0]!) * q; f[1]! += (dela - f[1]!) * q; f[2]! += (zm - f[2]!) * q;
    this.doMezika -= dt; if (this.doMezika <= 0) { this.mezik = 0.16; this.doMezika = 2 + ((t * 7.13) % 3); }
    this.mezik = Math.max(0, this.mezik - dt); const mz = c === 'caka' && this.mezik > 0 ? 1 - Math.abs(this.mezik - 0.08) / 0.08 : 0;
    f[3] = mz; if (mz > 0) f[0]! *= 1 - mz * 0.9;
    this.tempo += dt * 14; const u = this.govor > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(this.tempo * 0.5)) * (0.6 + 0.4 * Math.sin(this.tempo * 0.21)) : 0; f[4]! += (u - f[4]!) * k(26);
    // roki
    const n = dela * Math.sin(t * 9) * 0.22, d = this.d;
    this.rL.rotation.set(-0.42 * d + n * (1 - d) + 0.03 * Math.sin(t * 1.8) + 0.16 * (1 - d), -0.12 - 0.2 * d, 0.14 * (1 - d)); this.rD.rotation.set(-0.42 * d - n * (1 - d) + 0.03 * Math.sin(t * 1.8 + 1) + 0.16 * (1 - d), 0.12 + 0.2 * d, -0.14 * (1 - d));
    if (zm) this.rD.rotation.x -= 1.5 * (1 - d) * Math.min(1, f[2]!);
    this.pladenj.position.y = 0.285 + 0.06 * d;
  }
  dispose(): void { this.koren.removeFromParent(); this.koren.clear(); }
}
