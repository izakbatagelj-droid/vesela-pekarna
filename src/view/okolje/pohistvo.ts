/** Pulti, police, shramba, talni krogi, luči in izvesek. */
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Material } from 'three';
import { CILJI, PLOSCE, SOBA, VISINA_PULTA } from '../../data/postavitev';
import { Gradnik, krogla, obroc, uvSkatla, valj, vrtenina, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { BESEDILNA, NASLOVNA } from '../kit/pisave';
import { mulberry, platno, snov, snovDodatna, vTeksturo } from '../kit/snovi';
import { narisiZnak, type Celica } from './atlas';
import { celo, deska, Kup, kvader, letev, mesaj, odtenek, type T2 } from './pomoc';
import { lonec, nalepka, ovijalka, rastlina, Zbir, type VrstaOvijalke, type VrstaRastline } from './rastline';
import { PULTI } from './videz';

export const DEBELINA = 0.05;

/* ---------- pulti ---------- */

/** Omarica v lokalnem okviru: lice proti +z, dolžina po x, zgornji rob na VISINA_PULTA - DEBELINA. */
function omarica(L: number, D: number, polj: number, v: number, letvice = false): Gradnik {
  const g = new Gradnik(), b = PULTI[v]!, H = VISINA_PULTA - DEBELINA, z = D / 2, w = L / polj;
  g.dodaj(kvader(L - 0.04, 0.09, D - 0.08, 0.004), { barva: 0x7a4a2a, na: [0, 0.045, -0.02] });
  g.dodaj(kvader(L - 0.01, H - 0.08, D - 0.02, 0.006), { barva: odtenek(b.fronta, 0.8), na: [0, 0.08 + (H - 0.08) / 2, -0.01] });
  if (letvice) {
    const n = Math.round(L / 0.103), lw = (L - 0.12) / n;
    for (let i = 0; i < n; i++) g.dodaj(celo(lw - 0.003, H - 0.2, 0.024, 0.008), { barva: odtenek(b.letev, 0.965 + ((i * 7) % 5) * 0.009), na: [-L / 2 + 0.06 + (i + 0.5) * lw, 0.12 + (H - 0.2) / 2, z - 0.004] });
    g.dodaj(deska(L, 0.075, 0.045, 'x', 0.012), { barva: b.steber, snov: 'les', na: [0, H - 0.0375, z + 0.004] });
    g.dodaj(deska(L, 0.12, 0.045, 'x', 0.012), { barva: b.steber, snov: 'les', na: [0, 0.06, z + 0.004] });
    for (const x of [-L / 2 + 0.03, L / 2 - 0.03]) g.dodaj(deska(0.085, H, 0.085, 'y', 0.018), { barva: b.steber, snov: 'les', na: [x, H / 2, z - 0.02] });
    return g;
  }
  const vd = new Kup();
  for (let i = 0; i < polj; i++) {
    const x = -L / 2 + (i + 0.5) * w, vr = i % 3 !== 1; // dve vrsti omaric: predal z vrati ali trije predali
    const plosca = (y0: number, y1: number, x0 = x, w2 = w): void => {
      g.dodaj(celo(w2 - 0.018, y1 - y0 - 0.014, 0.022, 0.009), { barva: b.fronta, na: [x0, (y0 + y1) / 2, z] });
      const a = w2 / 2 - 0.045, c = (y1 - y0) / 2 - 0.042, y = (y0 + y1) / 2, zz = z + 0.0115, e = 0.008, o = [[0, 0], [0, 0], [0, 0], [0, 0]] as const, q = (A: V3, B: V3, C: V3, E: V3, sv: number): void => vd.stiri(A, B, C, E, [0, 0, 1], o, odtenek(b.fronta, sv)); // poglobljeno polje: temen zgornji in svetel spodnji rob
      q([x0 - a, y - c, zz], [x0 + a, y - c, zz], [x0 + a, y + c, zz], [x0 - a, y + c, zz], 1.02); q([x0 - a, y + c, zz], [x0 + a, y + c, zz], [x0 + a + e, y + c + e, zz], [x0 - a - e, y + c + e, zz], 0.8); q([x0 - a - e, y - c - e, zz], [x0 + a + e, y - c - e, zz], [x0 + a, y - c, zz], [x0 - a, y - c, zz], 1.1); for (const s of [-1, 1]) { const l = x0 + s * a, r = x0 + s * (a + e); if (s > 0) q([l, y - c, zz], [r, y - c - e, zz], [r, y + c + e, zz], [l, y + c, zz], 0.92); else q([r, y - c - e, zz], [l, y - c, zz], [l, y + c, zz], [r, y + c + e, zz], 0.86); }
    };
    const gumb = (x0: number, y: number): void => { g.dodaj(krogla(0.02, 7, 4), { barva: b.gumb, snov: 'lesk', na: [x0, y, z + 0.03], kot: [Math.PI / 2, 0, 0] }); };
    plosca(H - 0.2, H - 0.012); gumb(x, H - 0.105);
    if (vr) { plosca(0.1, H - 0.2, x - w / 4, w / 2); plosca(0.1, H - 0.2, x + w / 4, w / 2); gumb(x - 0.05, 0.56); gumb(x + 0.05, 0.56); }
    else { const m = (0.1 + H - 0.2) / 2; plosca(0.1, m); plosca(m, H - 0.2); gumb(x, (0.1 + m) / 2); gumb(x, (m + H - 0.2) / 2); }
  }
  g.surovo('glina', vd.geometrija());
  for (const x of [-L / 2 + 0.004, L / 2 - 0.004]) g.dodaj(kvader(0.024, H - 0.01, D - 0.004, 0.008), { barva: b.rob, na: [x, H / 2, 0] });
  return g;
}

export function omarice(v: number): Gradnik {
  const g = new Gradnik(), P4 = PLOSCE;
  const pr = P4[0], L = pr.x1 - pr.x0 - 0.06, D = pr.z1 - pr.z0 - 0.06, cx = (pr.x0 + pr.x1) / 2, cz = (pr.z0 + pr.z1) / 2;
  g.vkljuci(omarica(L, D, 7, v), [cx, 0, cz]);
  g.vkljuci(omarica(L, 0.1, 1, v, true), [cx, 0, pr.z0 + 0.08], [0, Math.PI, 0]);
  // končna panela prodajnega pulta
  for (const s of [-1, 1]) for (const dz of [-0.14, 0, 0.14]) g.dodaj(kvader(0.02, VISINA_PULTA - DEBELINA - 0.12, 0.12, 0.008), { barva: odtenek(PULTI[v]!.letev, 0.985), na: [cx + s * (L / 2 + 0.006), 0.07 + (VISINA_PULTA - DEBELINA) / 2, cz + dz + 0.03] });
  const ku = P4[1]; g.vkljuci(omarica(ku.x1 - ku.x0 - 0.02, ku.z1 - ku.z0 - 0.05, 10, v), [(ku.x0 + ku.x1) / 2, 0, (ku.z0 + ku.z1) / 2 + 0.02], [0, Math.PI, 0]);
  const ok = P4[2]; g.vkljuci(omarica(ok.z1 - ok.z0 - 0.02, ok.x1 - ok.x0 - 0.05, 3, v), [(ok.x0 + ok.x1) / 2 - 0.02, 0, (ok.z0 + ok.z1) / 2], [0, Math.PI / 2, 0]);
  const pi = P4[3]; g.vkljuci(omarica(pi.z1 - pi.z0 - 0.02, pi.x1 - pi.x0 - 0.05, 3, v), [(pi.x0 + pi.x1) / 2 + 0.02, 0, (pi.z0 + pi.z1) / 2], [0, -Math.PI / 2, 0]);
  return g;
}

/** Lesene plošče; vrh na VISINA_PULTA. Zgornje lice je razdeljeno, da nosi mehko zastrtost ob steni. */
export function vrhovi(v: number): Gradnik {
  const g = new Gradnik(), b = PULTI[v]!;
  for (const [i, p] of PLOSCE.entries()) {
    const w = p.x1 - p.x0 + (i === 0 ? 0.06 : 0), d = p.z1 - p.z0 + (i === 0 ? 0.06 : 0), cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, vz = w > d ? 'x' : 'z';
    g.dodaj(deska(w, DEBELINA, d, vz, 0.018), { barva: odtenek(b.plosca, 0.94), snov: 'les', na: [cx, VISINA_PULTA - DEBELINA / 2 - 0.0006, cz] });
    const f = uvSkatla(new PlaneGeometry(w - 0.036, d - 0.036, Math.round(w / 0.12), Math.round(d / 0.09)).rotateX(-Math.PI / 2), 0.7, vz);
    g.dodaj(f, { barva: b.plosca, snov: 'les', na: [cx, VISINA_PULTA, cz] });
  }
  return g;
}

/* ---------- police in drobnarije ---------- */

function polica(g: Gradnik, w: number, d: number, na: V3, yaw: number, konzole = true): void {
  const q = new Gradnik();
  q.dodaj(deska(w, 0.036, d, 'x', 0.012), { barva: 0xdba26a, snov: 'les', na: [0, -0.018, d / 2] });
  if (konzole) for (const s of [-1, 1]) {
    q.dodaj(deska(0.035, 0.13, 0.03, 'y', 0.008), { barva: 0xbd804c, snov: 'les', na: [s * (w / 2 - 0.07), -0.1, 0.015] });
    q.dodaj(deska(0.032, 0.03, d * 0.78, 'z', 0.008), { barva: 0xbd804c, snov: 'les', na: [s * (w / 2 - 0.07), -0.085, d * 0.38], kot: [-0.55, 0, 0] });
  }
  g.vkljuci(q, na, [0, yaw, 0]);
}
/** Keramičen lonček z barvnim pokrovom in ikono; yaw = smer lica. */
export function posoda(z: Zbir, na: V3, r: number, h: number, pokrov: number, ikona: Celica | null, yaw: number): void {
  const [x, y, zz] = na;
  z.g.dodaj(vrtenina([[r * 0.86, 0], [r, h * 0.12], [r, h * 0.74], [r * 0.93, h * 0.86], [r * 0.8, h * 0.9]], 14), { barva: 0xfff1da, snov: 'lesk', na, dno: 0.15 });
  z.g.dodaj(vrtenina([[r * 0.8, h * 0.86], [r * 1.06, h * 0.89], [r * 1.04, h * 0.97], [0, h * 1.07]], 14), { barva: pokrov, snov: 'lesk', na });
  z.g.dodaj(krogla(r * 0.27, 8, 5), { barva: pokrov, snov: 'lesk', na: [x, y + h * 1.17, zz], merilo: [1, 0.85, 1] });
  if (ikona) { const R = r + 0.0015; nalepka(z.a, ikona, [x + Math.sin(yaw) * R, y + h * 0.47, zz + Math.cos(yaw) * R], yaw, h * 0.25, R, false, 0xfff1da); }
}
function skledice(g: Gradnik, na: V3, r: number, barva: number, n = 2): void {
  for (let i = 0; i < n; i++) g.dodaj(vrtenina(i < n - 1 ? [[r * 0.5, 0], [r * 0.95, r * 0.5], [r, r * 0.62]] : [[r * 0.5, 0], [r * 0.95, r * 0.5], [r, r * 0.62], [r * 0.94, r * 0.62], [r * 0.8, r * 0.4], [0, r * 0.16]], 14), { barva, snov: 'lesk', na: [na[0], na[1] + i * r * 0.27, na[2]] });
}
function skodelica(g: Gradnik, na: V3, r: number, barva: number, yaw = 0): void {
  g.dodaj(vrtenina([[0, 0], [r * 0.7, 0], [r * 0.95, r * 0.4], [r, r * 1.5], [r * 0.9, r * 1.5], [r * 0.86, r * 0.4], [0, r * 0.25]], 11), { barva, snov: 'lesk', na });
  g.dodaj(obroc(r * 0.5, r * 0.13, 10, 6), { barva, snov: 'lesk', na: [na[0] + Math.sin(yaw) * r * 1.05, na[1] + r * 0.8, na[2] + Math.cos(yaw) * r * 1.05], kot: [0, yaw - Math.PI / 2, 0] });
}
function slika(z: Zbir, na: V3, yaw: number, w: number, h: number, c: Celica, okvir: number, podlaga: number): void {
  const q = new Gradnik(), pot: T2[] = [[-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2]];
  q.dodaj(letev(pot, 0.035, 0.03, true, 0.008), { barva: okvir, snov: 'les' }); q.dodaj(kvader(w, h, 0.012, 0.002), { barva: podlaga });
  z.g.vkljuci(q, na, [0, yaw, 0]);
  nalepka(z.a, c, [na[0] + Math.sin(yaw) * 0.0075, na[1], na[2] + Math.cos(yaw) * 0.0075], yaw, Math.min(w, h) * 0.36, 0, c === 'znak', c === 'znak' ? 0xffffff : podlaga);
}
function zaboj(g: Gradnik, na: V3, yaw: number, sadje: number, list2: number, seme: number): void {
  const q = new Gradnik(), r = mulberry(seme), w = 0.34, d = 0.26, h = 0.15;
  for (const y of [0.035, 0.11]) { for (const s of [-1, 1]) q.dodaj(deska(w, 0.06, 0.016, 'x', 0.005), { barva: 0xdba26a, snov: 'les', na: [0, y, s * d / 2] }).dodaj(deska(0.016, 0.06, d, 'z', 0.005), { barva: 0xcb8f58, snov: 'les', na: [s * w / 2, y, 0] }); }
  q.dodaj(kvader(w, 0.015, d, 0.004), { barva: 0x8f5a34, na: [0, 0.008, 0] });
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 1) * 0.095 + (r() - 0.5) * 0.02, zz = (Math.floor(i / 3) - 1) * 0.075, y = h - 0.02 + r() * 0.018;
    q.dodaj(krogla(0.046, 9, 6), { barva: odtenek(sadje, 0.92 + r() * 0.14), snov: 'lesk', na: [x, y, zz], merilo: [1, 0.93, 1] });
    q.dodaj(valj(0.004, 0.003, 0.02, 5), { barva: list2, na: [x, y + 0.048, zz], kot: [0.3, 0, 0.3] });
  }
  for (const [x, zz] of [[-0.05, 0.03], [0.05, -0.04]] as const) q.dodaj(krogla(0.046, 9, 6), { barva: sadje, snov: 'lesk', na: [x, h + 0.045, zz] });
  g.vkljuci(q, na, [0.0, yaw, 0]);
}
function vreca(z: Zbir, na: V3, r: number, h: number, yaw: number): void {
  const pr: T2[] = [[0, 0], [r * 0.85, 0], [r * 1.02, h * 0.1], [r * 1.06, h * 0.35], [r * 0.95, h * 0.62], [r * 0.6, h * 0.77], [r * 0.42, h * 0.8], [r * 0.5, h * 0.86], [r * 0.7, h * 0.98], [r * 0.6, h * 0.99], [r * 0.35, h * 0.9], [0, h * 0.88]];
  z.g.dodaj(vrtenina(pr, 18), { barva: (x, y, zz, _a, _b, _c, c) => { const f = Math.sin(Math.atan2(zz, x) * 9) * (y > h * 0.62 ? 0.09 : 0.02); c.set(0xf8e6cb).multiplyScalar(1 - Math.max(0, f)); }, na, dno: 0.2 });
  z.g.dodaj(obroc(r * 0.45, 0.012, 16, 6), { barva: 0xb9793f, na: [na[0], na[1] + h * 0.8, na[2]], kot: [Math.PI / 2, 0, 0] });
  const R = r * 1.05; nalepka(z.a, 'moka', [na[0] + Math.sin(yaw) * R, na[1] + h * 0.36, na[2] + Math.cos(yaw) * R], yaw, h * 0.19, R, false, 0xf8e6cb, -0.05);
}

/** Nespremenljiva oprema sobe. */
export function oprema(z: Zbir): void {
  const g = z.g, { x0, x1, z0, z1 } = SOBA, Kz = z1, ZA = Math.PI;
  // — ob oknih: levo dve polici z lončki, desno polički s skledicami (ref. 01)
  polica(g, 0.56, 0.22, [-3.68, 1.34, z0], 0); polica(g, 0.56, 0.22, [-3.68, 1.92, z0], 0);
  posoda(z, [-3.78, 1.34, z0 + 0.12], 0.085, 0.2, P.koralna, null, 0.5); posoda(z, [-3.55, 1.34, z0 + 0.12], 0.062, 0.14, P.koralna, null, 0.5);
  polica(g, 0.36, 0.2, [1.9, 1.24, z0], 0); polica(g, 0.36, 0.2, [1.9, 1.68, z0], 0);
  skledice(g, [1.88, 1.24, z0 + 0.11], 0.085, P.koralna, 3); skledice(g, [2.01, 1.68, z0 + 0.11], 0.05, P.rumena, 1);
  // — gosti: klop ob levi steni, slike, mizica ob desni
  g.dodaj(deska(0.42, 0.05, 1.7, 'z', 0.016), { barva: 0xdba26a, snov: 'les', na: [x0 + 0.23, 0.45, -2.3] });
  g.dodaj(deska(0.04, 0.4, 1.7, 'z', 0.014), { barva: 0xcb8f58, snov: 'les', na: [x0 + 0.05, 0.68, -2.3] });
  for (const dz of [-0.75, 0, 0.75]) g.dodaj(deska(0.36, 0.42, 0.06, 'y', 0.014), { barva: 0xbd804c, snov: 'les', na: [x0 + 0.22, 0.21, -2.3 + dz] });
  for (const [dz, b] of [[-0.42, P.turkiznaSvetla], [0.42, P.koralna]] as const) g.dodaj(kvader(0.38, 0.075, 0.76, 0.034), { barva: b, na: [x0 + 0.24, 0.51, -2.3 + dz] });
  for (const [dz, b] of [[-0.6, P.koralna], [0.62, P.rumena]] as const) g.dodaj(kvader(0.11, 0.3, 0.32, 0.05), { barva: b, na: [x0 + 0.13, 0.69, -2.3 + dz], kot: [0, 0, 0.22] });
  slika(z, [x0 + 0.02, 1.66, -2.72], Math.PI / 2, 0.42, 0.42, 'znak', 0xcb8f58, 0xfff6e6); slika(z, [x0 + 0.02, 1.66, -2.0], Math.PI / 2, 0.34, 0.46, 'moka', 0xcb8f58, 0xffe3c4);
  const mx = 3.52, mz = -1.75;
  g.dodaj(vrtenina([[0, 0.7], [0.27, 0.7], [0.285, 0.715], [0.285, 0.73], [0.27, 0.745], [0, 0.745]], 20), { barva: 0xd29a62, snov: 'lesk', na: [mx, 0, mz] });
  g.dodaj(vrtenina([[0.17, 0], [0.17, 0.02], [0.05, 0.05], [0.028, 0.12], [0.028, 0.62], [0.09, 0.7]], 16), { barva: P.turkizna, snov: 'lesk', na: [mx, 0, mz] });
  for (const [dx, dz] of [[0.05, -0.52], [0.05, 0.52]] as const) {
    g.dodaj(vrtenina([[0, 0.44], [0.16, 0.44], [0.175, 0.46], [0.17, 0.49], [0, 0.505]], 12), { barva: P.koralna, na: [mx + dx, 0, mz + dz] });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.dodaj(valj(0.014, 0.018, 0.46, 8), { barva: 0xcb8f58, na: [mx + dx + Math.cos(a) * 0.12, 0.225, mz + dz + Math.sin(a) * 0.12], kot: [Math.sin(a) * -0.16, 0, Math.cos(a) * 0.16] }); }
  }
  g.dodaj(vrtenina([[0, 0], [0.03, 0], [0.042, 0.05], [0.026, 0.1], [0.032, 0.13], [0.024, 0.13]], 12), { barva: P.turkiznaSvetla, snov: 'lesk', na: [mx, 0.745, mz] });
  slika(z, [x1 - 0.02, 1.62, -1.75], -Math.PI / 2, 0.44, 0.44, 'cvet', 0xcb8f58, 0xffffff);
  // predpražnik
  g.dodaj(kvader(1.0, 0.014, 0.6, 0.006), { barva: 0xf4dcb8, na: [2.7, 0.008, z0 + 0.42] }); g.dodaj(kvader(0.88, 0.016, 0.48, 0.006), { barva: P.koralna, na: [2.7, 0.009, z0 + 0.42] });
  // — kuhinja: polica z lončki nad pečicami, obešala, napa, hladilnik
  polica(g, 2.0, 0.2, [-0.78, 1.93, Kz], ZA);
  ([['moka', P.koralna, 0.09, 0.2, 0.02], ['sladkor', P.turkizna, 0.08, 0.17, -0.27], ['maslo', P.rumena, 0.08, 0.17, -0.53], ['sol', P.koralna, 0.066, 0.13, -0.77], ['kakav', P.turkizna, 0.075, 0.16, -1.02]] as const).forEach(([c, b, r, h, x]) => posoda(z, [x, 1.93, Kz - 0.11], r, h, b, c, ZA));
  { // obešala z metlico, kuhalnico in lopatko; izhodišče na letvi
    const o = new Gradnik(), kljuka = (x: number): void => { o.dodaj(krogla(0.017, 9, 6), { barva: 0xe3b27a, na: [x, 0, 0.04] }); };
    o.dodaj(deska(0.62, 0.075, 0.03, 'x', 0.014), { barva: 0xc98d57, snov: 'les', na: [0, 0, 0.015] });
    o.dodaj(vrtenina([[0, 0], [0.015, 0.002], [0.02, 0.035], [0.015, 0.085], [0.019, 0.14], [0, 0.146]], 12), { barva: P.turkizna, snov: 'lesk', na: [-0.2, -0.17, 0.055] });
    for (let i = 0; i < 4; i++) o.dodaj(obroc(0.044, 0.0028, 14, 4), { barva: 0xd8d4cc, snov: 'kovina', na: [-0.2, -0.255, 0.055], kot: [0, (i * Math.PI) / 4, 0], merilo: [1, 1.95, 1] });
    o.dodaj(deska(0.024, 0.25, 0.016, 'y', 0.007), { barva: 0xd49a5c, snov: 'les', na: [0, -0.13, 0.05] }).dodaj(krogla(0.043, 10, 7), { barva: 0xd0935a, na: [0, -0.295, 0.052], merilo: [1, 1.35, 0.38] }).dodaj(krogla(0.033, 9, 6), { barva: 0xb87a45, na: [0, -0.293, 0.06], merilo: [1, 1.35, 0.36] });
    o.dodaj(deska(0.024, 0.25, 0.016, 'y', 0.007), { barva: 0xc68a50, snov: 'les', na: [0.2, -0.13, 0.05] }).dodaj(kvader(0.082, 0.12, 0.012, 0.006), { barva: 0xc68a50, na: [0.2, -0.3, 0.05] });
    for (const x of [-0.2, 0, 0.2]) kljuka(x);
    g.vkljuci(o, [0.86, 1.53, Kz], [0, ZA, 0]);
  }
  // napa nad štedilnikom
  const nx = -2.7;
  g.dodaj(kvader(1.0, 0.13, 0.5, 0.03), { barva: P.turkizna, snov: 'lesk', na: [nx, 1.9, Kz - 0.25] }); g.dodaj(kvader(1.02, 0.03, 0.52, 0.01), { barva: P.medenina, snov: 'lesk', na: [nx, 1.845, Kz - 0.25] });
  g.dodaj(valj(0.2, 0.52, 0.34, 4).rotateY(Math.PI / 4).toNonIndexed(), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(0xfbe9cf).multiplyScalar(0.9 + y * 0.4); }, na: [nx, 2.13, Kz - 0.21], merilo: [1.28, 1, 0.62] });
  g.dodaj(kvader(0.36, 0.62, 0.22, 0.02), { barva: 0xfbe9cf, na: [nx, 2.6, Kz - 0.12] }); g.dodaj(kvader(0.8, 0.02, 0.36, 0.004), { barva: 0xffe9b8, na: [nx, 1.828, Kz - 0.25] });
  nalepka(z.a, 'znak', [nx, 1.91, Kz - 0.503], ZA, 0.05);
  // hladilnik
  const hx = -3.69, hz = Kz - 0.32;
  g.dodaj(kvader(0.56, 1.62, 0.58, 0.07), { barva: P.turkiznaSvetla, snov: 'lesk', na: [hx, 0.87, hz], dno: 0.2 }); g.dodaj(kvader(0.5, 0.06, 0.5, 0.01), { barva: 0x3a2a22, na: [hx, 0.03, hz] });
  g.dodaj(kvader(0.52, 1.06, 0.04, 0.02), { barva: odtenek(P.turkiznaSvetla, 1.06), snov: 'lesk', na: [hx, 0.63, hz - 0.3] }); g.dodaj(kvader(0.52, 0.42, 0.04, 0.02), { barva: odtenek(P.turkiznaSvetla, 1.06), snov: 'lesk', na: [hx, 1.4, hz - 0.3] });
  g.dodaj(kvader(0.028, 0.3, 0.035, 0.013), { barva: P.rumena, snov: 'lesk', na: [hx - 0.19, 0.95, hz - 0.335] }); g.dodaj(kvader(0.028, 0.18, 0.035, 0.013), { barva: P.rumena, snov: 'lesk', na: [hx - 0.19, 1.36, hz - 0.335] });
  nalepka(z.a, 'znak', [hx + 0.07, 1.43, hz - 0.322], ZA, 0.075);
  g.dodaj(vrtenina([[0, 0], [0.15, 0], [0.19, 0.12], [0.18, 0.13], [0.14, 0.03], [0, 0.03]], 12), { barva: (_x, y, _z, _a, _b, _c, c) => { c.set(0xc98c4e).multiplyScalar(0.8 + ((y * 60) % 1) * 0.3); }, na: [hx, 1.68, hz] });
  for (let i = 0; i < 4; i++) g.dodaj(krogla(0.075, 9, 6), { barva: 0xd98a3a, na: [hx + Math.cos(i * 1.6) * 0.08, 1.79 + (i === 3 ? 0.05 : 0), hz + Math.sin(i * 1.6) * 0.08], merilo: [1.35, 0.75, 0.85], kot: [0, i, 0] });
  // — okraševanje
  polica(g, 0.5, 0.2, [x0, 1.62, -0.42], Math.PI / 2); polica(g, 0.5, 0.2, [x0, 2.02, -0.42], Math.PI / 2);
  const trak = (x: number, y: number, zz: number, w: number, h: number, b: number): void => {
    g.dodaj(kvader(w, h, w, 0.008), { barva: mesaj(b, 0xffffff, 0.62), na: [x, y + h / 2, zz] });
    for (const o of [-0.3, 0, 0.3]) g.dodaj(kvader(w * 0.13, h - 0.008, w + 0.004, 0.003), { barva: b, na: [x, y + h / 2, zz + o * w], merilo: 1, kot: [0, Math.PI / 2, 0] });
    g.dodaj(kvader(w + 0.012, 0.022, w + 0.012, 0.007), { barva: b, na: [x, y + h, zz] });
  };
  trak(x0 + 0.1, 1.62, -0.54, 0.15, 0.13, P.roza); trak(x0 + 0.1, 1.62, -0.32, 0.13, 0.1, P.turkiznaSvetla); trak(x0 + 0.1, 2.02, -0.5, 0.14, 0.12, P.koralna);
  polica(g, 0.46, 0.2, [x0, 1.62, 1.5], Math.PI / 2);
  skledice(g, [x0 + 0.1, 1.62, 1.6], 0.075, P.rumena, 3); skledice(g, [x0 + 0.1, 1.62, 1.4], 0.06, 0x6f9fd8, 2);
  // — pijače: polici s skodelicami in čajnikom desno od table
  polica(g, 0.86, 0.19, [x1, 1.5, 0.72], -Math.PI / 2); polica(g, 0.86, 0.19, [x1, 1.92, 0.72], -Math.PI / 2);
  [P.koralna, 0xfff1da, P.turkizna, P.rumena, 0xfff1da].forEach((b, i) => skodelica(g, [x1 - 0.1, 1.5, 0.38 + i * 0.165], 0.044, b, -Math.PI / 2 - 0.7));
  posoda(z, [x1 - 0.1, 1.92, 0.42], 0.07, 0.15, P.turkizna, 'kakav', -Math.PI / 2); posoda(z, [x1 - 0.1, 1.92, 0.62], 0.07, 0.15, P.koralna, 'sladkor', -Math.PI / 2);
  { // čajnik
    const t = new Gradnik(); t.dodaj(vrtenina([[0, 0], [0.05, 0], [0.08, 0.03], [0.085, 0.07], [0.06, 0.115], [0.035, 0.125]], 12), { barva: P.rumena, snov: 'lesk' }); t.dodaj(vrtenina([[0.04, 0.12], [0.036, 0.13], [0, 0.142]], 12), { barva: P.rumenaTemna, snov: 'lesk' }).dodaj(krogla(0.013, 8, 6), { barva: P.koralna, snov: 'lesk', na: [0, 0.152, 0] });
    t.dodaj(valj(0.01, 0.02, 0.09, 10), { barva: P.rumena, snov: 'lesk', na: [0.1, 0.08, 0], kot: [0, 0, -0.75] }).dodaj(obroc(0.036, 0.009, 14, 7), { barva: P.rumena, snov: 'lesk', na: [-0.088, 0.07, 0] });
    g.vkljuci(t, [x1 - 0.1, 1.92, 0.92], [0, Math.PI / 2 + 0.3, 0]);
  }
  // — shramba (ref. 08): pregrada, police, vreče, zaboji
  g.dodaj(kvader(0.055, 2.1, 0.66, 0.024), { barva: 0xfff0da, na: [3.035, 1.05, Kz - 0.33] }); g.dodaj(deska(0.085, 0.05, 0.7, 'z', 0.018), { barva: 0xd2975f, snov: 'les', na: [3.035, 2.12, Kz - 0.33] });
  g.dodaj(deska(0.07, 2.12, 0.05, 'y', 0.016), { barva: P.turkizna, na: [3.035, 1.06, Kz - 0.67] });
  const sx = 3.52, sw = 0.88, sd = 0.33;
  g.dodaj(kvader(sw, 2.12, 0.02, 0.004), { barva: 0xa7683a, na: [sx, 1.1, Kz - 0.012] });
  for (const y of [1.0, 1.42, 1.84, 2.16]) g.dodaj(deska(sw, 0.036, sd, 'x', 0.01), { barva: 0xdba26a, snov: 'les', na: [sx, y - 0.018, Kz - sd / 2] });
  g.dodaj(deska(0.04, 2.16, sd, 'y', 0.012), { barva: 0xcb8f58, snov: 'les', na: [3.95, 1.08, Kz - sd / 2] });
  for (const [i, x] of [3.2, 3.42, 3.64, 3.84].entries()) posoda(z, [x, 1.42, Kz - 0.17], 0.078, 0.18, [P.koralna, P.koralna, P.turkizna, P.koralna][i]!, (['moka', 'sladkor', null, 'sol'] as const)[i]!, ZA);
  posoda(z, [3.84, 1.0, Kz - 0.17], 0.085, 0.2, P.koralna, 'moka', ZA); posoda(z, [3.62, 1.0, Kz - 0.17], 0.085, 0.2, P.turkizna, null, ZA); skledice(g, [3.27, 1.0, Kz - 0.18], 0.11, 0xfff1da, 4);
  trak(3.75, 1.84, Kz - 0.17, 0.2, 0.15, P.koralna); trak(3.5, 1.84, Kz - 0.17, 0.17, 0.12, P.turkiznaSvetla);
  vreca(z, [3.22, 0, Kz - 0.2], 0.135, 0.56, ZA + 0.15); vreca(z, [3.47, 0, Kz - 0.19], 0.135, 0.52, ZA - 0.1); vreca(z, [3.33, 0, Kz - 0.44], 0.13, 0.46, ZA + 0.2);
  zaboj(g, [3.77, 0.02, Kz - 0.2], 0, 0xf59a2c, P.zelenaTemna, 1); zaboj(g, [3.77, 0.29, Kz - 0.19], 0.06, 0xffd12f, P.zelenaTemna, 2); zaboj(g, [3.77, 0.56, Kz - 0.18], -0.04, 0xe03a2c, 0x6b4a22, 3);
}

/* ---------- rastline po različicah ---------- */

/** Mirujoče rastline; ena od različic 0..3. */
export function rastline(z: Zbir, v: number): void {
  const { x0, z0, z1 } = SOBA;
  const ov = (['srce', 'marjetica', 'sivka', 'cvet'] as VrstaOvijalke[])[v]!;
  const [a, b] = ([['bazilika', 'rozmarin'], ['marjetica', 'bazilika'], ['sivka', 'rozmarin'], ['hortenzija', 'pelargonija']] as [VrstaRastline, VrstaRastline][])[v]!;
  const L = [P.smetana, 0xf7c948, 0xefe3f4, 0xfde3e6][v]!, rob = [P.smetana, 0xe9b02c, 0xc9b3dd, 0xf39bb0][v]!;
  const lo = (na: V3, r: number, h: number, yaw: number, vr: VrstaRastline, seme: number, k = 1.15, cvet?: number): void => { lonec(z, na, r, h, L, yaw, rob); rastlina(z, vr, [na[0], na[1] + h * 0.88, na[2]], r * k, seme, cvet); };
  // ob oknih
  lonec(z, [-3.72, 1.92, z0 + 0.12], 0.085, 0.13, 0xdba26a); ovijalka(z, [-3.72, 2.04, z0 + 0.12], 0.45, 0.62, ov, { trt: 6, razpon: 2.2, seme: 4, r: 0.15 });
  lo([1.84, 1.68, z0 + 0.11], 0.075, 0.13, 0.05, a, 2, 1.35);
  // kuhinjsko okno
  const Kz = z1 - 0.09, y = 1.2625;
  lo([2.2, y, Kz], 0.07, 0.115, Math.PI, a, 5, 1.3); lo([1.86, y, Kz], 0.056, 0.09, Math.PI, b, 6, 1.35, v === 3 ? 0xf36d54 : undefined);
  // polica nad pečicami in vrh shrambe
  lonec(z, [-1.6, 1.93, z1 - 0.11], 0.075, 0.12, L, null, rob); ovijalka(z, [-1.6, 2.04, z1 - 0.12], Math.PI, 0.5, ov, { trt: 5, razpon: 2, seme: 7, r: 0.13 });
  lonec(z, [3.22, 2.16, z1 - 0.18], 0.08, 0.12, L, null, rob); ovijalka(z, [3.22, 2.27, z1 - 0.19], Math.PI + 0.3, 0.6, ov, { trt: 5, razpon: 1.8, seme: 9, r: 0.14 });
  // okraševanje, pijače, polica ob levi steni
  lo([x0 + 0.1, 2.02, -0.29], 0.055, 0.09, Math.PI / 2, b, 11, 1.3);
  // talni lonec ob vratih in ob klopi
  lonec(z, [3.62, 0, z0 + 0.36], 0.17, 0.3, L, 0.1, rob); rastlina(z, v === 3 ? 'hortenzija' : v === 1 ? 'marjetica' : v === 2 ? 'sivka' : 'grm', [3.62, 0.27, z0 + 0.36], 0.27, 12);
  lonec(z, [x0 + 0.24, 0, -1.2], 0.14, 0.25, L, Math.PI / 2, rob); rastlina(z, a === 'bazilika' ? 'grm' : a, [x0 + 0.24, 0.225, -1.2], 0.22, 14);
}
/** Viseči košari (lahno nihata); izhodišče je obesišče. */
export function visecaRastlina(v: number, seme: number): Gradnik {
  const z = new Zbir(), ov = (['srce', 'marjetica', 'sivka', 'cvet'] as VrstaOvijalke[])[v]!, y = -0.62;
  for (let i = 0; i < 3; i++) { const a = i * 2.094; z.g.dodaj(valj(0.004, 0.004, 0.6, 5), { barva: 0xc79a62, na: [Math.cos(a) * 0.055, y + 0.34, Math.sin(a) * 0.055], kot: [Math.sin(a) * -0.18, 0, Math.cos(a) * 0.18] }); }
  z.g.dodaj(vrtenina([[0, 0], [0.07, 0.005], [0.115, 0.06], [0.125, 0.11], [0.112, 0.115], [0, 0.1]], 18), { barva: [0xfff0da, 0xf7c948, 0xd9c8ea, 0xf7b7c4][v]!, na: [0, y - 0.06, 0] });
  ovijalka(z, [0, y + 0.05, 0], 0, 0.55, ov, { trt: 7, razpon: 5.4, seme, r: 0.15 });
  return z.koncaj();
}

/* ---------- luči ---------- */
export const MESTA_LUCI: V3[] = [[-2.1, 2.9, -0.62], [-0.62, 2.9, -0.62], [0.72, 2.9, -0.62], [-1.2, 2.9, 1.35], [1.25, 2.9, 1.35], [-3.25, 2.9, 0.55], [3.2, 2.9, 0.3], [2.6, 2.9, -2.3]];
export function luci(v: number): Gradnik {
  const g = new Gradnik(), T = P.turkizna;
  for (const [i, m] of MESTA_LUCI.entries()) {
    const l = i > 4 ? 0.5 : 0.42, y = m[1] - l;
    g.dodaj(valj(0.045, 0.05, 0.03, 14), { barva: v === 3 ? P.medenina : 0xcb8f58, na: [m[0], m[1] - 0.015, m[2]] });
    g.dodaj(valj(0.005, 0.005, l - 0.02, 5), { barva: v === 3 ? P.medenina : 0x5b3a26, na: [m[0], m[1] - l / 2, m[2]] });
    const na: V3 = [m[0], y, m[2]];
    if (v === 0) {
      g.dodaj(vrtenina([[0.17, -0.13], [0.172, -0.122], [0.15, -0.07], [0.1, -0.025], [0.045, 0], [0.03, 0.03], [0, 0.035]], 18), { barva: T, snov: 'lesk', na });
      g.dodaj(vrtenina([[0, -0.012], [0.05, -0.014], [0.1, -0.035], [0.145, -0.075], [0.168, -0.128]] as T2[], 14), { barva: 0xffe9bd, snov: 'glina', na });
      g.dodaj(obroc(0.171, 0.006, 18, 4), { barva: P.rumena, snov: 'lesk', na: [m[0], y - 0.128, m[2]], kot: [Math.PI / 2, 0, 0] });
      g.dodaj(krogla(0.05, 9, 6), { barva: 0xffe9a8, snov: 'sij', na: [m[0], y - 0.085, m[2]] });
    } else if (v === 1) {
      g.dodaj(krogla(0.125, 14, 10), { barva: (_x, yy, _z, _a, _b, _c, c) => { c.set(0xfff0cf).multiplyScalar(0.93 + yy * -0.6); }, snov: 'sij', na: [m[0], y - 0.1, m[2]] });
      g.dodaj(vrtenina([[0.075, -0.005], [0.07, 0.02], [0.03, 0.035], [0, 0.04]], 16), { barva: P.medenina, snov: 'lesk', na });
    } else if (v === 2) {
      for (let k = 0; k < 7; k++) { const yy = -0.02 - k * 0.026, r = 0.05 + Math.sin((k / 6) * 1.75) * 0.125; g.dodaj(obroc(r, 0.0085, 14, 4), { barva: k % 2 ? 0xc98c4e : 0xe0b173, na: [m[0], y + yy, m[2]], kot: [Math.PI / 2, 0, 0] }); }
      for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; g.dodaj(valj(0.005, 0.005, 0.2, 4), { barva: 0xb57a40, na: [m[0] + Math.cos(a) * 0.12, y - 0.095, m[2] + Math.sin(a) * 0.12], kot: [Math.sin(a) * -0.6, 0, Math.cos(a) * 0.6] }); }
      g.dodaj(krogla(0.055, 9, 6), { barva: 0xffe2a0, snov: 'sij', na: [m[0], y - 0.1, m[2]] });
    } else {
      g.dodaj(obroc(0.15, 0.011, 18, 5), { barva: P.medenina, snov: 'lesk', na: [m[0], y - 0.09, m[2]], kot: [Math.PI / 2, 0, 0] }).dodaj(vrtenina([[0, -0.13], [0.02, -0.12], [0.03, -0.08], [0.015, -0.04], [0.025, 0], [0, 0.01]], 12), { barva: P.medenina, snov: 'lesk', na });
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566, x = m[0] + Math.cos(a) * 0.15, zz = m[2] + Math.sin(a) * 0.15;
        g.dodaj(valj(0.006, 0.006, 0.15, 5), { barva: P.medenina, snov: 'lesk', na: [m[0] + Math.cos(a) * 0.075, y - 0.085, m[2] + Math.sin(a) * 0.075], kot: [0, -a, Math.PI / 2] });
        g.dodaj(vrtenina([[0.012, 0], [0.024, 0.008], [0.026, 0.018]], 7), { barva: P.medenina, snov: 'lesk', na: [x, y - 0.088, zz] }).dodaj(krogla(0.026, 7, 5), { barva: 0xffedb8, snov: 'sij', na: [x, y - 0.045, zz], merilo: [1, 1.35, 1] });
      }
    }
  }
  return g;
}

/* ---------- izvesek ---------- */
/** Obris table okoli (0,0); širina ~0.86, višina ~0.42. */
function obris(v: number): T2[] {
  const t: T2[] = [], n = 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sg = (x: number, p: number): number => Math.sign(x) * Math.pow(Math.abs(x), p);
    if (v === 0) { const k = 1 + 0.022 * Math.cos(a * 8) + 0.012 * Math.cos(a * 5 + 1); t.push([sg(c, 0.55) * 0.43 * k, sg(s, 0.55) * 0.2 * k]); }
    else if (v === 1) t.push([sg(c, 0.28) * 0.43, sg(s, 0.28) * 0.19 + (s > 0 ? Math.max(0, 1 - Math.abs(c) * 2.4) * 0.06 : 0)]);
    else if (v === 2) t.push([c * 0.4, s * 0.27]);
    else { const u = sg(c, 0.45) * 0.42; t.push([u, s > 0 ? sg(s, 0.45) * 0.18 : -Math.pow(-s, 0.7) * 0.2 * (1 + 0.35 * Math.max(0, 1 - Math.abs(u) / 0.42))]); }
  }
  return t;
}
/** Izvesek z živim napisom; vrtišče v zgornjem robu (obešen na vrveh). */
export function izvesek(v: number): Group {
  const s = new Group(), g = new Gradnik(), o = obris(v), n = o.length, D = 0.028;
  const [rob, teloB] = ([[0xcb8f58, '#e9bd84'], [P.turkizna, '#fff0d4'], [0xa9581f, '#f6bd58'], [P.medenina, '#1f5a54']] as [number, string][])[v]!;
  g.dodaj(letev(o, 0.03, D * 2, true, 0.012), { barva: rob, snov: v === 0 ? 'les' : 'lesk', na: [0, -0.36, 0] });
  for (const x of [-0.28, 0.28]) { // pletena vrv
    for (let i = 0; i < 7; i++) g.dodaj(krogla(0.0135, 6, 4), { barva: i % 2 ? 0xd9b27a : 0xc49a5e, snov: 'lesk', na: [x + (i % 2 ? 0.004 : -0.004), -0.02 - i * 0.024, 0], merilo: [1, 1.25, 1], kot: [0, 0, i % 2 ? 0.5 : -0.5] });
    g.dodaj(obroc(0.022, 0.007, 12, 6), { barva: v === 0 ? 0x8f5a34 : P.medenina, snov: 'lesk', na: [x, -0.18, 0] });
  }
  s.add(g.zgradi('izvesek'));
  // lice: platno s celotno tablo (les + znak + napis), obojestransko
  const W = 1024, H = 600, [c, k] = platno(W, H), r = mulberry(5 + v), px = W / 0.94;
  k.fillStyle = teloB; k.fillRect(0, 0, W, H);
  if (v === 0 || v === 2) for (let i = 0; i < 70; i++) { const y = r() * H; k.strokeStyle = `rgba(140,80,30,${0.05 + r() * 0.12})`; k.lineWidth = 1 + r() * 4; k.beginPath(); for (let x = 0; x <= W; x += 40) k.lineTo(x, y + Math.sin(x / 130 + i) * (3 + r() * 3)); k.stroke(); }
  if (v === 2) { const q = k.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H / 2, 520); q.addColorStop(0, '#ffd98a'); q.addColorStop(0.65, '#f4b850'); q.addColorStop(1, '#d98a34'); k.fillStyle = q; k.fillRect(0, 0, W, H); k.strokeStyle = '#a45c22'; k.lineWidth = 16; k.lineCap = 'round'; for (const x of [-120, 0, 120]) { k.beginPath(); k.moveTo(W / 2 + x - 38, 128); k.quadraticCurveTo(W / 2 + x, 84, W / 2 + x + 44, 74); k.stroke(); } k.fillStyle = '#3a1d10'; for (const x of [-1, 1]) { k.beginPath(); k.ellipse(W / 2 + x * 62, 416, 15, 20, 0, 0, 7); k.fill(); k.fillStyle = 'rgba(240,100,70,.75)'; k.beginPath(); k.ellipse(W / 2 + x * 118, 446, 28, 18, 0, 0, 7); k.fill(); k.fillStyle = '#3a1d10'; } k.strokeStyle = '#3a1d10'; k.lineWidth = 12; k.beginPath(); k.arc(W / 2, 436, 30, 0.2, Math.PI - 0.2); k.stroke(); }
  if (v === 3) { k.strokeStyle = '#e0ac48'; k.lineWidth = 6; for (let i = 0; i < 9; i++) for (const q of [0, W]) { k.beginPath(); k.moveTo(q, 80); const a = 0.2 + i * 0.14; k.lineTo(q + (q ? -1 : 1) * Math.cos(a) * 90, 80 + Math.sin(a) * 90); k.stroke(); } }
  const barva = v === 3 ? '#ffe3a0' : '#07383a', pis = (t: string, x: number, y: number, m: number): void => { k.font = `400 ${m}px "${NASLOVNA}", "${BESEDILNA}"`; k.textAlign = 'center'; k.textBaseline = 'middle'; if (v === 0) { k.fillStyle = 'rgba(255,240,205,.7)'; k.fillText(t, x + 2, y + 5); } k.fillStyle = barva; k.fillText(t, x, y); };
  if (v === 2) { pis('Vesela', W / 2, 214, 134); pis('pekarna', W / 2, 324, 134); }
  else { narisiZnak(k, 262, H / 2 + (v === 3 ? 14 : 4), 112); pis('Vesela', 640, H / 2 - 58 + (v === 3 ? 12 : 4), 136); pis('pekarna', 640, H / 2 + 60 + (v === 3 ? 8 : 0), 136); }
  const p: number[] = [], uv: number[] = [], nn: number[] = [], ix: number[] = [];
  for (const lice of [1, -1]) {
    const z0 = p.length / 3; p.push(0, -0.36, lice * D * 0.7); nn.push(0, 0, lice); uv.push(0.5, 0.5);
    for (const [x, y] of o) { p.push(x, -0.36 + y, lice * D * 0.7); nn.push(0, 0, lice); uv.push(0.5 + (lice * x * px) / W, 0.5 + (y * px) / H); }
    for (let i = 0; i < n; i++) { const a = z0 + 1 + i, b = z0 + 1 + ((i + 1) % n); if (lice > 0) ix.push(z0, a, b); else ix.push(z0, b, a); }
  }
  const geo = new BufferGeometry(); geo.setIndex(ix);
  geo.setAttribute('position', plosk(p, 3)); geo.setAttribute('normal', plosk(nn, 3)); geo.setAttribute('uv', plosk(uv, 2));
  const m = new Mesh(geo, new MeshStandardMaterial({ map: vTeksturo(c), roughness: 0.55, envMapIntensity: 0.9 })); m.castShadow = false; m.receiveShadow = true; m.name = 'izvesek:napis'; s.add(m);
  return s;
}
const plosk = (a: number[], n: number): Float32BufferAttribute => new Float32BufferAttribute(a, n);

/* ---------- talni krogi teleporta ---------- */
/** Turkizni krogi s stopinjami po CILJI. `userData.osvetli(b)` prižge krog, `userData.cilj` je indeks. */
export function talniCilji(): Group[] {
  const stopalo = (g: Gradnik, s: number, b: number): void => { // podplat in peta, konica proti -z
    g.dodaj(valj(1, 1, 0.002, 16), { barva: b, na: [s * 0.045, 0.0135, -0.028], merilo: [0.029, 1, 0.045], kot: [0, s * -0.12, 0] });
    g.dodaj(valj(1, 1, 0.002, 12), { barva: b, na: [s * 0.041, 0.0135, 0.042], merilo: [0.023, 1, 0.028] });
  };
  const naredi = (svetel: boolean): BufferGeometry => {
    const g = new Gradnik(), v = 0xffe9c4;
    g.dodaj(valj(0.172, 0.178, 0.008, 32), { barva: svetel ? 0xffd348 : 0xf3d2a0, na: [0, 0.004, 0] });
    g.dodaj(valj(0.155, 0.157, 0.004, 32), { barva: svetel ? 0x45c4b0 : 0x2b8076, na: [0, 0.0095, 0] });
    stopalo(g, 1, svetel ? 0xffffff : v); stopalo(g, -1, svetel ? 0xffffff : v);
    return g.geometrije().get('glina')!;
  };
  const a = naredi(false), b = naredi(true), sij: Material = snovDodatna('cilj-osvetljen', () => { const m = (snov('glina') as MeshStandardMaterial).clone(); m.emissive.set(0x3a6a50); m.emissiveIntensity = 0.7; return m; });
  return CILJI.map((c, i) => {
    const s = new Group(), m = new Mesh(a, snov('glina')); m.receiveShadow = true; m.name = 'talni-cilj'; s.add(m);
    s.position.set(c.x, 0.001, c.z); s.rotation.y = c.yaw; s.name = `cilj:${c.ime}`;
    s.userData.cilj = i; s.userData.osvetli = (p: boolean): void => { m.geometry = p ? b : a; m.material = p ? sij : snov('glina'); s.scale.setScalar(p ? 1.15 : 1); };
    return s;
  });
}

