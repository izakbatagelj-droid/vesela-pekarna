import { BackSide, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import type { V3 } from '../kit/geo';
import { snov, snovDodatna } from '../kit/snovi';
import { glad, krivulja, mreza, pramen, Sestava, zmes } from './gradnja';
import { kapa } from './oblacila';

export type GumbKrmilnika = 'prijem' | 'sprozilec' | 'palica' | 'A' | 'B' | 'X' | 'Y' | null;
type Del = 'prijem' | 'sprozilec' | 'palica' | 'spodnji' | 'zgornji';

/*
 * Povečan krmilnik Touch Plus (brez obroča). Lokalno: +y navzgor po ročaju, −z stran od igralca, zgornja ploskev je nagnjena k igralcu.
 * Gradimo levega (palica levo, X spodaj, Y zgoraj desno; razpored iz profila meta-quest-touch-plus), desni je zrcaljen, le črki nista.
 */
const NAGIB = 0.62, VRH: V3 = [0, 0.085, 0.0];
const RX = 0.066, RZ = 0.056;
const sp = (x: number, p: number): number => Math.sign(x) * Math.abs(x) ** p;

/** Točka na zgornji plošči: u desno, v naprej (stran od igralca), h nad ploščo. */
function naPlosci(u: number, v: number, h: number): Vector3 { const c = Math.cos(NAGIB), s = Math.sin(NAGIB); return new Vector3(VRH[0] + u, VRH[1] + v * s + h * c, VRH[2] - v * c + h * s); }

function zlij(p: Vector3): V3 { return [p.x, p.y, p.z]; }
interface Geo { ohisje: BufferGeometry; deli: Record<Del, BufferGeometry>; mesta: Record<Del, V3> }
let geo: Geo | undefined;
function zgradi(): Geo {
  const s = new Sestava(), BELA = 0xf4efe8;
  const senca = (p: Vector3, _n: Vector3, c: Color): void => { c.set(BELA); zmes(c, 0xcfc1b2, 0.35 * (1 - glad(-0.14, 0.02, p.y))); };
  // ročaj in glava v enem mehkem plašču: prerezi od dna ročaja do roba plošče
  const rx = krivulja([[0, 0.019], [0.1, 0.0265], [0.35, 0.0295], [0.6, 0.032], [0.8, 0.045], [0.93, 0.062], [1, RX]]), rz = krivulja([[0, 0.021], [0.1, 0.029], [0.35, 0.034], [0.6, 0.036], [0.8, 0.044], [0.93, 0.053], [1, RZ]]);
  const qs = [0, 0, 0.03, 0.09, 0.2, 0.35, 0.5, 0.64, 0.76, 0.86, 0.94, 1, 1.0];
  s.dodaj(mreza(qs.length - 1, 28, (i, j, v) => {
    const q = qs[i]!, a = (j / 28) * 6.283185, k = i === 0 ? 0 : i === 1 ? 0.72 : i === 2 ? 0.93 : i === qs.length - 1 ? 0.96 : 1, n = NAGIB * glad(0.35, 1, q), y0 = -0.145 + 0.222 * q, z0 = 0.034 * (1 - q) ** 1.3 - 0.004;
    const x = sp(Math.sin(a), 0.92) * rx(q) * k, z = sp(Math.cos(a), 0.92) * rz(q) * k, d = i === qs.length - 1 ? 0.0055 : 0;
    v.set(x, y0 - z * Math.sin(n) + d * Math.cos(n), z0 + z * Math.cos(n) + d * Math.sin(n)); if (i === 0) v.y -= 0.004;
  }, { zapri: true }), { barva: senca, vlakno: 0 });
  // temna ploskev
  s.dodaj(kapa([[RX * 0.965, -0.002], [RX * 0.955, 0.0045], [RX * 0.9, 0.0075], [RX * 0.5, 0.009], [0, 0.0095]], { st: 32, globina: RZ / RX }), { na: [0, VRH[1] - 0.004, VRH[2] - 0.001], kot: [NAGIB, 0, 0], barva: 0x2f3033, vlakno: 0 });
  const kr = (u: number, v: number, r: number, h: number, hex: number, d = 0.004): void => { s.dodaj(kapa([[r, 0], [r, d * 0.6], [r * 0.86, d], [0, d]], { st: 18 }), { na: zlij(naPlosci(u, v, h)), kot: [NAGIB, 0, 0], barva: hex, vlakno: 0 }); };
  kr(-0.024, 0.008, 0.0235, 0.002, 0x3d3e42); // ležišče palice
  kr(0.0165, -0.017, 0.0145, 0.002, 0x232427, 0.0035); kr(0.036, 0.013, 0.0145, 0.0008, 0x232427, 0.0035);
  // sistemski gumb (levo meni ≡, desno Meta) s znakom
  kr(-0.0145, -0.0305, 0.0068, 0.0025, 0x494b50, 0.0035);

  const deli = {} as Record<Del, BufferGeometry>, mesta = {} as Record<Del, V3>;
  const en = (f: (q: Sestava) => void): BufferGeometry => { const q = new Sestava(); f(q); return q.koncaj({ ao: false }); };
  // palica: steblo in vbočena kapica; vrtišče v ležišču
  deli.palica = en((q) => { q.dodaj(kapa([[0.0095, 0], [0.0085, 0.013]], { st: 14 }), { barva: 0x9a9a9a, vlakno: 0 }); q.dodaj(kapa([[0.013, 0.0125], [0.0185, 0.0145], [0.0195, 0.0185], [0.0175, 0.0215], [0.012, 0.0208], [0, 0.0195]], { st: 22 }), { barva: 0xffffff, vlakno: 0 }); });
  mesta.palica = zlij(naPlosci(-0.024, 0.008, 0.005));
  const gumb = en((q) => q.dodaj(kapa([[0.0115, 0], [0.0118, 0.0055], [0.0105, 0.0078], [0.006, 0.0086], [0, 0.0088]], { st: 20 }), { barva: 0xffffff, vlakno: 0 }));
  deli.spodnji = gumb; deli.zgornji = gumb; mesta.spodnji = zlij(naPlosci(0.0165, -0.017, 0.003)); mesta.zgornji = zlij(naPlosci(0.036, 0.013, 0.002));
  // stranski gumb za prijem na boku ročaja (+x pri levem)
  deli.prijem = en((q) => q.dodaj(mreza(5, 22, (i, j, v) => { const f = (j / 22) * 6.283185, r = [0, 0.6, 0.9, 1, 1.0, 0.94][i]!, z = [0.0075, 0.0072, 0.0055, 0.002, -0.006, -0.012][i]!, u = sp(Math.cos(f), 0.8) * 0.0155 * r, w = sp(Math.sin(f), 0.62) * 0.037 * r; v.set(z - (u / 0.03) ** 2 * 0.012, w, -u); }, { zapri: true, obrni: true }), { barva: 0xffffff, vlakno: 0 }));
  mesta.prijem = [0.0285, -0.028, 0.012];
  // sprožilec spredaj pod ploščo
  deli.sprozilec = en((q) => q.dodaj(mreza(9, 14, (i, j, v) => { const t = i / 9, a = (j / 14) * 6.283185, r = Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.5; const k = i === 0 || i === 9 ? 0 : r; v.set(Math.cos(a) * 0.0175 * k, -0.05 * t + Math.sin(a) * 0.002, -0.006 - 0.021 * Math.sin(t * 2.5) * 0.9 + Math.sin(a) * 0.0125 * k - 0.004 * t); }, { zapri: true, obrni: false }), { barva: 0xffffff, vlakno: 0 }));
  mesta.sprozilec = [0, 0.074, -0.045];
  return { ohisje: s.koncaj({ ao: { zarkov: 10, doseg: 0.03, moc: 0.4 } }), deli, mesta };
}

/** Znak sistemskega gumba: levo meni (tri črte), desno Meta (položena osmica). */
function znakSistema(meta: boolean): BufferGeometry {
  const s = new Sestava(), o = { barva: 0xe4dfd6, vlakno: 0 }, t = (u: number, v: number): V3 => zlij(naPlosci(-0.0145 + u, -0.0305 + v, 0.0066));
  if (meta) s.dodaj(pramen(Array.from({ length: 12 }, (_, i): V3 => { const f = (i / 12) * 6.283185; return t(Math.sin(f) * 0.0044, Math.sin(2 * f) * 0.0021); }), 0.0006, { zapri: true, seg: 24, rad: 4 }), o);
  else for (const d of [-0.0022, 0, 0.0022]) s.dodaj(pramen([t(-0.003, d), t(0.003, d)], 0.0006, { seg: 1, rad: 4, konec: false }), o);
  return s.koncaj({ ao: false });
}

const CRKE: Record<'A' | 'B' | 'X' | 'Y', V3[][]> = {
  A: [[[-0.8, -1, 0], [0, 1, 0]], [[0, 1, 0], [0.8, -1, 0]], [[-0.45, -0.3, 0], [0.45, -0.3, 0]]],
  X: [[[-0.75, -1, 0], [0.75, 1, 0]], [[-0.75, 1, 0], [0.75, -1, 0]]],
  Y: [[[-0.8, 1, 0], [0, 0, 0]], [[0.8, 1, 0], [0, 0, 0]], [[0, 0, 0], [0, -1, 0]]],
  B: [[[-0.6, -1, 0], [-0.6, 1, 0]], [[-0.6, 1, 0], [0.25, 0.98, 0], [0.55, 0.52, 0], [0.25, 0.06, 0], [-0.6, 0.04, 0]], [[-0.6, 0.04, 0], [0.35, 0.02, 0], [0.72, -0.48, 0], [0.35, -0.98, 0], [-0.6, -1, 0]]],
};
const crka = (c: keyof typeof CRKE): BufferGeometry => { const s = new Sestava(); for (const t of CRKE[c]) s.dodaj(pramen(t.map(([x, y]): V3 => [x * 0.0052, y * 0.0056, 0]), 0.00125, { seg: t.length === 2 ? 1 : 8, rad: 6, ven: [0, 0, 1], splosc: 0.6 }), { barva: 0xffffff, vlakno: 0 }); return s.koncaj({ ao: false }); };

const RUMENA = new Color(0xffc21a), TEMNA = new Color(0x2a2b2e), BELA = new Color(0xe9e2d8), KREMNA = new Color(0xfff4e0), CRNA = new Color(0x07383a), SIJ = new Color(0xffb400);
interface Gumb { m: Mesh<BufferGeometry, MeshStandardMaterial>; obroba: Mesh; crka?: Mesh<BufferGeometry, MeshStandardMaterial>; osnova: Color; mesto: Vector3; pritisk: Vector3; s: number }

export class KrmilnikVadnice {
  readonly koren = new Group();
  private g: Record<Del, Gumb>; private aktiven: Del | null = null; private px = 0; private py = 0; private cx = 0; private cy = 0; private zrc: 1 | -1;

  constructor(readonly stran: 'leva' | 'desna') {
    geo ??= zgradi(); const G = geo, v = new Group(); this.zrc = stran === 'leva' ? 1 : -1; v.scale.set(this.zrc * 1.16, 1.16, 1.16);
    v.add(new Mesh(G.ohisje, snov('lesk')), new Mesh(znakSistema(stran === 'desna'), snov('lesk')));
    const rob = snovDodatna('obroba-gumba', () => new MeshBasicMaterial({ color: 0xffd21f, side: BackSide, toneMapped: false }));
    const naredi = (k: Del, osnova: Color, pritisk: V3, kot = 0, c?: 'A' | 'B' | 'X' | 'Y'): Gumb => {
      const mat = (snov('lesk') as MeshStandardMaterial).clone(); mat.color.copy(osnova);
      const m = new Mesh(G.deli[k], mat); m.position.set(...G.mesta[k]); m.rotation.x = kot;
      const obroba = new Mesh(lupina(G.deli[k], k === 'prijem' ? 0.0028 : 0.0022), rob); obroba.visible = false; m.add(obroba);
      const o: Gumb = { m, obroba, osnova, mesto: m.position.clone(), pritisk: new Vector3(...pritisk), s: 0 };
      if (c) { const cm = (snov('lesk') as MeshStandardMaterial).clone(); cm.color.copy(KREMNA); const q = new Mesh(crka(c), cm); q.position.y = 0.0092; q.rotation.x = -Math.PI / 2; q.scale.x = this.zrc; m.add(q); o.crka = q; }
      v.add(m); return o;
    };
    const dol: V3 = [0, -0.0035 * Math.cos(NAGIB), -0.0035 * Math.sin(NAGIB)], L = stran === 'leva';
    this.g = {
      prijem: naredi('prijem', BELA, [-0.004, 0, 0]), sprozilec: naredi('sprozilec', BELA, [0, 0, 0.006]), palica: naredi('palica', TEMNA, [0, 0, 0], NAGIB),
      spodnji: naredi('spodnji', TEMNA, dol, NAGIB, L ? 'X' : 'A'), zgornji: naredi('zgornji', TEMNA, dol, NAGIB, L ? 'Y' : 'B'),
    };
    // tričetrtinski pogled: vidni so ploskev, stranski gumb in sprožilec
    const drza = new Group(); drza.rotation.set(0.38, -0.72 * this.zrc, -0.2 * this.zrc, 'ZXY'); drza.add(v); drza.position.y = 0.012; this.koren.add(drza); this.koren.name = `krmilnik-${stran}`;
    this.koren.traverse((o) => { if (o instanceof Mesh) { o.castShadow = false; o.receiveShadow = false; } });
  }

  /** Osvetli samo ta gumb. Črka z druge strani (npr. A na levem) ne osvetli ničesar. */
  osvetli(g: GumbKrmilnika): void {
    const L = this.stran === 'leva', t: Record<string, Del | null> = { prijem: 'prijem', sprozilec: 'sprozilec', palica: 'palica', X: L ? 'spodnji' : null, Y: L ? 'zgornji' : null, A: L ? null : 'spodnji', B: L ? null : 'zgornji' };
    this.aktiven = g ? t[g] ?? null : null;
  }
  /** Nagib palice: x desno, y naprej (−1..1). */
  palica(x: number, y: number): void { this.px = x; this.py = y; }

  posodobi(dt: number, t: number): void {
    const k = dt === 0 ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 12), u = 0.5 + 0.5 * Math.sin(t * 4.2);
    for (const d of DELI) {
      const g = this.g[d], c = this.aktiven === d ? 1 : 0; g.s += (c - g.s) * k; const mat = g.m.material;
      mat.color.copy(g.osnova).lerp(RUMENA, g.s); mat.emissive.copy(SIJ); mat.emissiveIntensity = g.s * (0.18 + 0.4 * u);
      g.obroba.visible = g.s > 0.05; g.obroba.scale.setScalar(1 + 0.05 * u * g.s);
      g.m.position.copy(g.mesto); if (d !== 'palica') g.m.position.addScaledVector(g.pritisk, g.s * Math.max(0, Math.sin(t * 4.2 + 0.6)) ** 3);
      if (g.crka) g.crka.material.color.copy(KREMNA).lerp(CRNA, g.s);
    }
    this.cx += (this.px - this.cx) * k; this.cy += (this.py - this.cy) * k;
    const p = this.g.palica.m; p.rotation.set(NAGIB - this.cy * 0.42, 0, -this.cx * this.zrc * 0.42);
  }
  dispose(): void { this.koren.removeFromParent(); for (const d of DELI) { this.g[d].m.material.dispose(); this.g[d].crka?.material.dispose(); } }
}
const DELI: readonly Del[] = ['prijem', 'sprozilec', 'palica', 'spodnji', 'zgornji'];
const lupine = new Map<BufferGeometry, BufferGeometry>();
function lupina(g: BufferGeometry, d: number): BufferGeometry {
  let l = lupine.get(g); if (l) return l;
  l = g.clone(); const p = l.getAttribute('position'), n = l.getAttribute('normal'); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d);
  lupine.set(g, l); return l;
}
