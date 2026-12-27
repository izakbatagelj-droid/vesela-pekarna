import { BufferAttribute, BufferGeometry, Color, Group, Mesh, Vector3 } from 'three';
import type { V3 } from '../kit/geo';
import { krivulja, mreza, Sestava, snovLika, zmes, glad } from './gradnja';
import { KROGLA } from './oblacila';

/*
 * Pekovska rokavica. Prostor prijema: −z vzdolž prstov, +y proti palcu (roka je iztegnjena kot za rokovanje).
 * Gradimo levo rokavico: dlan gleda proti +x, hrbet proti −x. Desna je zrcaljena.
 * Prsti so ena mreža z oblikami (morph) za skrčitev: prijem 0,5 in 1 ter kazalec 0,5 in 1.
 */
const B = 0xfbf6ee, SENCA = 0xd9c6b4;

interface Prst { osn: V3; dol: [number, number, number]; r: number; nagib: number }
// y navzdol od kazalca do mezinca
const PRSTI: Prst[] = [
  { osn: [-0.006, 0.026, -0.036], dol: [0.033, 0.023, 0.017], r: 0.0172, nagib: 0.05 },
  { osn: [-0.008, 0.001, -0.04], dol: [0.035, 0.025, 0.018], r: 0.0176, nagib: 0.0 },
  { osn: [-0.007, -0.024, -0.036], dol: [0.032, 0.022, 0.017], r: 0.017, nagib: -0.04 },
  { osn: [-0.004, -0.046, -0.027], dol: [0.026, 0.017, 0.014], r: 0.0152, nagib: -0.09 },
];
const KOTI: [number, number, number] = [1.42, 1.62, 0.95];

/** Točke srednjice prsta pri skrčenosti s (0..1): členki se vrtijo okoli y, konica proti +x (dlan). */
function srednjica(p: Prst, s: number): Vector3[] {
  const t = [new Vector3(...p.osn)], q = new Vector3(...p.osn); let a = -0.06 * (1 - s) + 0.1;
  for (let i = 0; i < 3; i++) { a += KOTI[i]! * s + 0.05; q.x += Math.sin(a) * p.dol[i]!; q.z -= Math.cos(a) * p.dol[i]!; q.y += Math.sin(p.nagib) * p.dol[i]! * (1 - 0.6 * s); t.push(q.clone()); }
  return t;
}
function palec(s: number): Vector3[] {
  // iz korena ob zapestju naprej in navzgor; pri prijemu se zapre čez prste
  const L = (a: V3, b: V3): Vector3 => new Vector3(a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s);
  return [L([0.004, 0.022, 0.018], [0.006, 0.02, 0.014]), L([0.012, 0.05, -0.002], [0.026, 0.042, -0.012]), L([0.014, 0.07, -0.022], [0.045, 0.034, -0.038]), L([0.014, 0.08, -0.042], [0.05, 0.016, -0.055])];
}
/** Mreža po kateri koli srednjici z enako topologijo. */
function cev(t: Vector3[], r: (q: number) => number, N = 8, R = 9): BufferGeometry {
  const n = t.length - 1, tocka = (q: number, v: Vector3): Vector3 => { const x = Math.min(n - 1e-6, Math.max(0, q * n)), i = Math.floor(x), f = x - i, a = t[Math.max(0, i - 1)]!, b = t[i]!, c = t[i + 1]!, d = t[Math.min(n, i + 2)]!; const h = (k: 'x' | 'y' | 'z'): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f); return v.set(h('x'), h('y'), h('z')); };
  const c = new Vector3(), a = new Vector3(), b = new Vector3(), n1 = new Vector3(), n2 = new Vector3(), Y = new Vector3(0, 1, 0);
  return mreza(N + 3, R, (i, j, v) => {
    const kap = i > N ? (i - N) / 3 : 0, q = Math.min(1, i / N); tocka(q, c); tocka(Math.max(0, q - 0.02), a); tocka(Math.min(1, q + 0.02), b); b.sub(a).normalize();
    n1.copy(Y).addScaledVector(b, -b.y).normalize(); n2.crossVectors(b, n1);
    const rr = r(q) * Math.cos((kap * Math.PI) / 2), f = (j / R) * 6.283185; v.copy(c).addScaledVector(b, r(1) * Math.sin((kap * Math.PI) / 2)).addScaledVector(n1, Math.sin(f) * rr).addScaledVector(n2, Math.cos(f) * rr);
  }, { zapri: true, obrni: true });
}

let shramba: { dlan: BufferGeometry; prsti: BufferGeometry; rokav: BufferGeometry } | undefined;
function zgradi(): NonNullable<typeof shramba> {
  const d = new Sestava();
  // blazinasta dlan
  const bela = (p: Vector3, n: Vector3, c: Color): void => { c.set(B); zmes(c, SENCA, 0.4 * glad(-0.2, 1, n.x) * glad(0.02, -0.03, p.z) * 0.5 + 0.12 * Math.max(0, -n.y)); };
  const sir = krivulja([[-0.052, 0.012], [-0.045, 0.034], [-0.03, 0.043], [-0.005, 0.0445], [0.025, 0.036], [0.045, 0.03], [0.06, 0.031]]), deb = krivulja([[-0.052, 0.01], [-0.045, 0.021], [-0.03, 0.0255], [0, 0.03], [0.03, 0.028], [0.06, 0.029]]);
  const zs = [-0.054, -0.05, -0.044, -0.034, -0.018, 0.0, 0.02, 0.038, 0.06];
  d.dodaj(mreza(zs.length, 16, (i, j, v) => { const z = zs[Math.max(0, i - 1)]!, k = i === 0 ? 0 : 1, f = (j / 16) * 6.283185; v.set(-0.004 + Math.cos(f) * deb(z) * k, -0.005 + Math.sin(f) * sir(z) * k + (z > 0.02 ? (z - 0.02) * 0.1 : 0), z); }, { zapri: true }), { barva: bela, vlakno: 2.2 });
  d.dodaj(KROGLA(12, 8), { na: [0.006, 0.02, 0.0], merilo: [0.022, 0.024, 0.034], kot: [-0.35, 0, 0], barva: bela, vlakno: 2.2 });
  // debel zavihek
  d.dodaj(mreza(6, 18, (i, j, v) => { const a = (i / 6) * 6.283185, f = (j / 18) * 6.283185, r = 0.0125; v.set(-0.004 + Math.cos(f) * (0.031 + Math.cos(a) * r), -0.002 + Math.sin(f) * (0.034 + Math.cos(a) * r), 0.066 + Math.sin(a) * r * 1.15); }, { zapri: true, obrni: false }), { barva: 0xf6ede2, vlakno: 2.2 });
  const r = new Sestava();
  r.dodaj(mreza(8, 18, (i, j, v) => { const q = [[0.0, 0.07], [0.028, 0.07], [0.039, 0.077], [0.0425, 0.09], [0.043, 0.115], [0.0445, 0.14], [0.042, 0.152], [0.034, 0.158], [0, 0.158]][i]!, f = (j / 18) * 6.283185; v.set(-0.004 + Math.cos(f) * q[0]!, -0.002 + Math.sin(f) * q[0]! * 1.07, q[1]!); }, { zapri: true }), { barva: 0xffffff, vlakno: 3 });

  const kosi = (pr: number, ka: number): BufferGeometry[] => [
    ...PRSTI.map((p, i) => cev(srednjica(p, i === 0 ? pr * (1 - ka) : Math.max(pr, ka * 0.92)), (q) => p.r * (1 - 0.16 * q) * (1 + 0.05 * Math.cos(q * 3 * 6.28)))),
    cev(palec(Math.max(pr, ka * 0.75)), (q) => 0.0196 * (1 - 0.12 * q)),
  ];
  // stanja: osnova, prijem ½, prijem 1, kazalec ½, kazalec 1, prijem+kazalec
  const st = ([[0, 0], [0.5, 0], [1, 0], [0, 0.5], [0, 1]] as const).map(([a, b]) => {
    const s = new Sestava(); for (const g of kosi(a, b)) s.dodaj(g, { barva: bela, vlakno: 2.2 }); return s.koncaj({ ao: false });
  });
  const g = st[0]!, P0 = g.getAttribute('position'), N0 = g.getAttribute('normal');
  g.morphTargetsRelative = true;
  const razl = (a: BufferGeometry, k: 'position' | 'normal', o: typeof P0): BufferAttribute => { const q = a.getAttribute(k), v = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { v[i * 3] = q.getX(i) - o.getX(i); v[i * 3 + 1] = q.getY(i) - o.getY(i); v[i * 3 + 2] = q.getZ(i) - o.getZ(i); } return new BufferAttribute(v, 3); };
  g.morphAttributes.position = st.slice(1).map((x) => razl(x, 'position', P0)); g.morphAttributes.normal = st.slice(1).map((x) => razl(x, 'normal', N0));
  return { dlan: d.koncaj({ ao: { zarkov: 12, doseg: 0.03, moc: 0.4 } }), prsti: g, rokav: r.koncaj({ ao: false }) };
}

export class Rokavica {
  readonly koren = new Group();
  /** 0 odprta dlan … 1 pest */
  prijem = 0;
  /** 0..1 iztegnjen kazalec (ostali prsti skrčeni) */
  kazalec = 0;
  private p = 0; private k = 0; private prsti: Mesh; private rokav: Mesh;
  constructor(readonly stran: 'leva' | 'desna', barvaRokava = 0xf0604f) {
    shramba ??= zgradi(); const g = shramba, s = snovLika(), v = new Group();
    const d = new Mesh(g.dlan, s); this.prsti = new Mesh(g.prsti, s); const rs = s.clone(); this.rokav = new Mesh(g.rokav, rs);
    this.prsti.frustumCulled = false; v.add(d, this.prsti, this.rokav); if (stran === 'desna') v.scale.x = -1;
    for (const m of [d, this.prsti, this.rokav]) { m.castShadow = false; m.receiveShadow = true; m.name = `rokavica-${stran}`; }
    this.koren.add(v); this.koren.name = `rokavica-${stran}`; this.nastaviRokav(barvaRokava);
  }
  nastaviRokav(barva: number): void { (this.rokav.material as ReturnType<typeof snovLika>).color.set(barva); }
  posodobi(dt: number): void {
    const h = dt === 0 ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 24); this.p += (this.prijem - this.p) * h; this.k += (this.kazalec - this.k) * h;
    const f = this.prsti.morphTargetInfluences!, K = this.k, P = this.p * (1 - K);
    // odsekoma linearna pot skozi vmesno obliko ohrani dolžino prstov
    f[0] = 1 - Math.abs(P * 2 - 1); f[1] = Math.max(0, P * 2 - 1); f[2] = 1 - Math.abs(K * 2 - 1); f[3] = Math.max(0, K * 2 - 1);
    if (P < 0.5) f[0] = P * 2; if (K < 0.5) f[2] = K * 2;
  }
  dispose(): void { this.koren.removeFromParent(); (this.rokav.material as ReturnType<typeof snovLika>).dispose(); }
}
