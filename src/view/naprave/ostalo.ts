import { BufferAttribute, BufferGeometry, Group, InstancedMesh, MathUtils, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry } from 'three';
import { cev, Gradnik, kapsula, krogla, obroc, skatla, uvSkatla, valj, vrtenina, zaobljena, type Barva, type V3 } from '../kit/geo';
import { P } from '../kit/paleta';
import { mulberry, platno, snovDodatna, vTeksturo } from '../kit/snovi';
import { KOSI, NADEVNA_MESTA, PEKAC } from '../../data/postavitev';
import { Nalepke } from './nalepke';
import { EMAJL, blizje, enkratno, izrez, obris, podlagaZnaka, pravokotnik, sestavi, type Naprava } from './skupno';

const L = 'lesk' as const;
const les = (g: BufferGeometry, vzdolz: 'x' | 'y' | 'z' = 'x', merilo = 1.6): BufferGeometry => uvSkatla(g, merilo, vzdolz);

/** Vrtljivo stojalo za torto; izhodišče plošče je na zgornji ploskvi (y = 0,11). */
export class Stojalo implements Naprava {
  readonly koren = new Group(); kot = 0; readonly plosca: Object3D = new Group(); private k = 0;
  constructor() {
    this.koren.name = 'stojalo';
    const g = new Gradnik();
    g.dodaj(vrtenina([[0, 0], [0.084, 0], [0.09, 0.005], [0.09, 0.013], [0.083, 0.021], [0.06, 0.027], [0.048, 0.04], [0.046, 0.058], [0.056, 0.074], [0.078, 0.083], [0.08, 0.087], [0, 0.087]], 44), { barva: EMAJL, snov: L, dno: 0.15 });
    this.koren.add(sestavi(g, 'stojalo', 0.5));
    const p = new Gradnik();
    p.dodaj(vrtenina([[0, -0.022], [0.1, -0.022], [0.155, -0.0195], [0.165, -0.013], [0.1665, -0.006], [0.163, -0.0005], [0.158, 0.0008], [0.153, 0], [0, 0]], 48), { barva: EMAJL, snov: L });
    p.dodaj(vrtenina([[0.1405, 0.0002], [0.1425, 0.0009], [0.1445, 0.0002]], 48), { barva: P.turkiznaSvetla, snov: L });
    // rumene pike ob robu pokažejo vrtenje in povabijo dlan
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.dodaj(krogla(1, 10, 6), { barva: i ? P.vanilija : P.rumena, snov: L, merilo: [0.0052, 0.0022, 0.0052], na: [Math.cos(a) * 0.151, 0.0002, Math.sin(a) * 0.151] }); }
    this.plosca.name = 'plosca'; this.plosca.position.y = 0.11; this.plosca.add(sestavi(p, 'plosca', 0)); this.koren.add(this.plosca);
  }
  posodobi(dt: number): void { this.k = blizje(this.k, this.kot, dt, 18); this.plosca.rotation.y = this.k; }
}

/** Zaobljena posoda z dvignjenim robom iz plošče in obroča. */
function skodela(g: Gradnik, w: number, d: number, r: number, h: number, rob: number, dno: number, barva: Barva, snov: 'lesk' | 'kovina', na: V3 = [0, 0, 0]): void {
  const s = pravokotnik(w, d, r); s.holes.push(pravokotnik(w - 2 * rob, d - 2 * rob, Math.max(0.004, r - rob * 0.7)));
  const nagni = (v: { x: number; y: number; z: number }): void => { const k = 1 - 0.035 * (1 - (v.y + h / 2) / h); v.x *= k; v.z *= k; };
  g.dodaj(izrez(s, h, rob * 0.45, { os: 'y', seg: 3, oblikuj: nagni }), { barva, snov, na: [na[0], na[1] + h / 2, na[2]] });
  g.dodaj(izrez(pravokotnik(w - rob * 1.2, d - rob * 1.2, r), dno, Math.min(0.003, dno / 3), { os: 'y', seg: 1 }), { barva, snov, na: [na[0], na[1] + dno / 2 + 0.0005, na[2]] });
}

/** Prodajni pladenj 0,56 × 0,30 m; papir je na y = 0,018. */
export function pladenjProdaja(): Group {
  return enkratno('pladenjProdaja', () => {
    const g = new Gradnik(); skodela(g, 0.56, 0.3, 0.042, 0.034, 0.019, 0.016, EMAJL, L);
    g.dodaj(izrez(pravokotnik(0.44, 0.226, 0.003), 0.0012, 0), { barva: 0xf6e6cb, snov: L, na: [0, 0.0174, 0], kot: [-Math.PI / 2, 0, 0.022] });
    return sestavi(g, 'pladenj', 0.55);
  });
}
/** Pekač po PEKAC; notranje dno je na y = 0,012. Privzeto temna kovina, z barvo emajl. */
export function pekac(barva?: number): Group {
  return enkratno(`pekac.${barva ?? 'k'}`, () => {
    const g = new Gradnik(), b = barva ?? 0xa3a4a6, sn = barva === undefined ? 'kovina' as const : L;
    skodela(g, PEKAC.sirina, PEKAC.globina, 0.03, 0.03, 0.01, 0.0115, b, sn);
    for (const s of [-1, 1]) g.dodaj(cev([[s * 0.174, 0.025, -0.056], [s * 0.2, 0.027, -0.05], [s * 0.211, 0.028, -0.025], [s * 0.211, 0.028, 0.025], [s * 0.2, 0.027, 0.05], [s * 0.174, 0.025, 0.056]], 0.0062, 20, 8), { barva: b, snov: sn });
    return sestavi(g, 'pekac', 0.45);
  });
}

function snovMoke(): MeshStandardMaterial {
  return snovDodatna('moka', () => {
    const [c, g] = platno(512, 352), r = mulberry(11);
    for (let i = 0; i < 26; i++) { const x = 256 + (r() + r() + r() - 1.5) * 260, y = 176 + (r() + r() + r() - 1.5) * 170, q = 26 + r() * 62, l = g.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, `rgba(255,250,238,${0.12 + r() * 0.2})`); l.addColorStop(1, 'rgba(255,250,238,0)'); g.fillStyle = l; g.fillRect(0, 0, 512, 352); }
    for (let i = 0; i < 2600; i++) { const a = r() * 6.283, q = Math.pow(r(), 0.7), x = 256 + Math.cos(a) * q * 235, y = 176 + Math.sin(a) * q * 158; g.fillStyle = `rgba(255,251,242,${(1 - q * 0.75) * (0.35 + r() * 0.6)})`; g.beginPath(); g.arc(x, y, 0.5 + r() * r() * 2.6, 0, 7); g.fill(); }
    return new MeshStandardMaterial({ map: vTeksturo(c), transparent: true, depthWrite: false, roughness: 0.95 });
  }) as MeshStandardMaterial;
}
/** Pomokana lesena deska 0,64 × 0,44 m; vrh na y = 0,03. */
export function deska(): Group {
  return enkratno('deska', () => {
    const g = new Gradnik(); g.dodaj(les(izrez(pravokotnik(0.64, 0.44, 0.045), 0.03, 0.009, { os: 'y', seg: 3 })), { barva: 0xd9a066, snov: 'les', na: [0, 0.015, 0] });
    const s = sestavi(g, 'deska'), m = new Mesh(new PlaneGeometry(0.6, 0.41).rotateX(-Math.PI / 2).translate(0, 0.0304, 0), snovMoke()); m.name = 'moka'; m.receiveShadow = true; m.renderOrder = 1; s.add(m);
    return s;
  });
}
/** Dvignjena polička za posodice; izhodišče je okvir postaje 'testo', vrh na y = 0,1. */
export function policaNadevov(): Group {
  return enkratno('policaNadevov', () => {
    const g = new Gradnik(), z = NADEVNA_MESTA[0]![2];
    g.dodaj(les(izrez(pravokotnik(0.68, 0.128, 0.03), 0.02, 0.007, { os: 'y' })), { barva: P.lesSvetel, snov: 'les', na: [0, 0.09, z] });
    for (const x of [-0.29, 0, 0.29]) g.dodaj(izrez(obris([[-0.05, 0, 0.008], [0.05, 0, 0.008], [0.036, 0.084, 0.004], [-0.036, 0.084, 0.004]]), 0.026, 0.007, { os: 'x' }), { barva: P.les, snov: 'les', na: [x, 0, z] });
    // nizka letvica zadaj
    g.dodaj(les(zaobljena(0.6, 0.018, 0.01, 0.004, 2)), { barva: P.lesSvetel, snov: 'les', na: [0, 0.106, z - 0.056] });
    return sestavi(g, 'polica', 0.45);
  });
}

/** Koš: izhodišče na višini pulta, sega do tal (−0,92). Odprtina gleda navzgor, tablica zadaj nosi simbol. */
export function kos(): Group {
  return enkratno('kos', () => {
    const g = new Gradnik();
    g.dodaj(vrtenina([[0, -0.92], [0.098, -0.92], [0.106, -0.912], [0.13, -0.03], [0.128, -0.006]], 18), { barva: P.vanilija, snov: L, dno: 0.2 });
    for (const y of [-0.86, -0.12]) g.dodaj(obroc(0.1 + (y + 0.92) * 0.0285 + 0.006, 0.006, 16, 4), { barva: EMAJL, snov: L, na: [0, y, 0], kot: [Math.PI / 2, 0, 0] });
    g.dodaj(vrtenina([[0.13, -0.022], [0.143, -0.014], [0.147, 0.004], [0.143, 0.022], [0.13, 0.03], [0.113, 0.026], [0.103, 0.014], [0.1, 0.0045]], 22), { barva: (x, y, z, _a, _b, _c, c) => { c.set(P.koralna); if (y < 0.02 && Math.hypot(x, z) < 0.108) c.multiplyScalar(0.45); }, snov: L });
    // temna globina: proti sredini črna, da je odprtina videti globoka tudi nad ploščo pulta
    const luknja = vrtenina([[0.102, 0.0055], [0.09, 0.0045], [0.05, 0.004], [0, 0.004]], 24), nl = luknja.getAttribute('normal');
    for (let i = 0; i < nl.count; i++) nl.setXYZ(i, 0, 0.6, 0.8); // normale proti igralcu: skoraj brez odseva neba
    g.dodaj(luknja, { barva: (x, _y, z, _a, _b, _c, c) => { c.set(0x5a2d25).multiplyScalar(0.18 + 0.75 * (Math.hypot(x, z) / 0.102) ** 3); }, snov: L });
    const t = new Gradnik(), B = P.vanilija;
    t.dodaj(izrez(pravokotnik(0.108, 0.108, 0.026, 0, 0.056), 0.016, 0.006), { barva: P.koralna, snov: L });
    const z = 0.0088;
    t.dodaj(izrez(obris([[-0.021, 0.024, 0.006], [0.021, 0.024, 0.006], [0.027, 0.066, 0.003], [-0.027, 0.066, 0.003]]), 0.005, 0.0015, { seg: 1 }), { barva: B, snov: L, na: [0, 0, z] });
    t.dodaj(izrez(pravokotnik(0.066, 0.0095, 0.0045, 0, 0.0755), 0.006, 0.002, { seg: 1 }), { barva: B, snov: L, na: [0, 0, z] });
    t.dodaj(izrez(pravokotnik(0.022, 0.011, 0.004, 0, 0.083), 0.005, 0.0015, { seg: 1 }), { barva: B, snov: L, na: [0, 0, z] });
    for (const x of [-0.0105, 0, 0.0105]) t.dodaj(skatla(0.0042, 0.028, 0.004), { barva: P.koralnaTemna, snov: L, na: [x, 0.044, z + 0.0017] });
    g.vkljuci(t, [0, 0.018, -0.124], [-0.3, 0, 0]);
    return sestavi(g, 'kos', 0);
  });
}

/** Vsi koši v eni mreži. Svetovna x in z iz KOSI, y = 0 je vrh pulta; tablice gledajo proti delovnemu mestu. */
export function kosi(): InstancedMesh {
  const m = kos().children[0] as Mesh, k = new InstancedMesh(m.geometry, m.material, KOSI.length), o = new Object3D(); k.name = 'kosi'; k.castShadow = k.receiveShadow = true;
  KOSI.forEach((q, i) => { o.position.set(q.x, 0, q.z); o.rotation.y = q.z > 1.5 ? Math.PI : q.x > 3 ? -Math.PI / 2 : 0; o.updateMatrix(); k.setMatrixAt(i, o.matrix); });
  k.computeBoundingSphere(); return k;
}

/* ---------- lutka s predpasnikom ---------- */
const TRUP: [number, number][] = [[0.1, 0.73], [0.15, 0.745], [0.176, 0.8], [0.176, 0.86], [0.158, 0.96], [0.166, 1.06], [0.158, 1.14], [0.115, 1.2], [0.055, 1.225], [0.042, 1.25], [0.042, 1.3]];
const PLASK = 0.74;
const polmer = (y: number): number => { if (y < 0.8) return 0.176 + (0.8 - y) * 0.2; for (let i = 1; i < TRUP.length; i++) { const a = TRUP[i - 1]!, b = TRUP[i]!; if (y <= b[1]) return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); } return 0.04; };
/** Točka blaga: kot od sprednje smeri, višina, odmik od telesa. Krilo se nabira v gube. */
function blago(a: number, y: number, o: number): V3 {
  const pada = Math.max(0, 0.92 - y), r = polmer(y) + o + pada * 0.05 + Math.cos(a * 9) * pada * 0.028; return [Math.sin(a) * r, y, Math.cos(a) * r * PLASK];
}
function krpa(a0: (v: number) => number, a1: (v: number) => number, y0: number, y1: (u: number) => number, nu: number, nv: number, o: number): BufferGeometry {
  const p: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu, y = y0 + (y1(u) - y0) * v; p.push(...blago(a0(v) + (a1(v) - a0(v)) * u, y, o)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i, r = q + nu + 1; ix.push(q, r, q + 1, q + 1, r, r + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const VZOREC = [
  { a: P.koralna, b: P.koralna, rob: P.vanilija }, { a: EMAJL, b: P.vanilija, rob: P.turkiznaTemna },
  { a: P.rumena, b: P.rumena, rob: P.koralna }, { a: 0x3d5f9e, b: 0x3d5f9e, rob: P.roza },
] as const;
/** Pekovska lutka, visoka 1,5 m, izhodišče na tleh. 0 koralen, 1 črtast, 2 pikčast, 3 moder z rožnatimi cofki. */
export function lutkaPredpasnika(barva: 0 | 1 | 2 | 3): Group {
  return enkratno(`lutka.${barva}`, () => {
    const g = new Gradnik(), W = VZOREC[barva], G = 'glina' as const, C = 0xf1dfc4;
    g.dodaj(vrtenina([[0, 0], [0.16, 0], [0.172, 0.012], [0.168, 0.028], [0.06, 0.05], [0.03, 0.075], [0.022, 0.12], [0.022, 0.76]], 32), { barva: P.les, snov: G, dno: 0.1 });
    g.dodaj(vrtenina([[0, 0.725], ...TRUP], 36), { barva: C, snov: G, merilo: [1, 1, PLASK], dno: 0.18 });
    for (const s of [-1, 1]) g.dodaj(krogla(0.058, 18, 12), { barva: C, snov: G, na: [s * 0.145, 1.135, 0], merilo: [0.85, 1, 0.9] });
    // glava s prijaznim obrazom in kuharska kapa
    const h = 1.325;
    g.dodaj(krogla(0.088, 24, 14), { barva: P.lesSvetel, snov: G, na: [0, h, 0], merilo: [1, 1.02, 0.95] });
    for (const s of [-1, 1]) { g.dodaj(krogla(0.0095, 10, 8), { barva: 0x3a1e10, snov: G, na: [s * 0.03, h + 0.006, 0.0795], merilo: [0.85, 1.2, 0.5] }); g.dodaj(krogla(0.013, 10, 8), { barva: P.koralna, snov: G, na: [s * 0.049, h - 0.02, 0.0685], merilo: [1, 0.7, 0.35], kot: [0, s * 0.6, 0] }); }
    g.dodaj(cev([[-0.017, h - 0.021, 0.0818], [0, h - 0.029, 0.082], [0.017, h - 0.021, 0.0818]], 0.0028, 8, 6), { barva: 0x3a1e10, snov: G });
    g.dodaj(valj(0.077, 0.08, 0.05, 28), { barva: P.bela, snov: G, na: [0, h + 0.075, 0] });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.dodaj(krogla(0.042, 12, 8), { barva: 0xfff8ec, snov: G, na: [Math.cos(a) * 0.052, h + 0.118, Math.sin(a) * 0.052] }); }
    g.dodaj(krogla(0.056, 16, 10), { barva: 0xfff8ec, snov: G, na: [0, h + 0.126, 0] });
    // krilo in oprsnik iz pasov, da so barvni robovi ostri
    const K0 = -1.75, K1 = 1.75, n = 14, OP = 0.62;
    const hem = (): number => 0.42;
    for (const [o, obrni] of [[0.007, false], [0.0035, true]] as const) for (let i = 0; i < n; i++) {
      const c = i % 2 ? W.a : W.b, a = (k: number) => (): number => K0 + ((K1 - K0) * k) / n;
      const b = (k: number) => (): number => -OP + (2 * OP * k) / n;
      const kr = krpa(a(i), a(i + 1), 0.94, hem, 4, obrni ? 4 : 7, o), op = krpa(b(i), b(i + 1), 1.145, () => 0.92, 1, 5, o);
      for (const q of [kr, op]) { if (obrni) { const ix = q.index!; for (let k = 0; k < ix.count; k += 3) { const t = ix.getX(k); ix.setX(k, ix.getX(k + 1)); ix.setX(k + 1, t); } q.computeVertexNormals(); } g.dodaj(q, { barva: c, snov: G }); }
    }
    const crta = (t: V3[], r: number, c: number, seg = 40): void => { g.dodaj(cev(t, r, seg, 5), { barva: c, snov: G }); };
    const lok = (a0: number, a1: number, y: number, o: number, m: number): V3[] => Array.from({ length: m + 1 }, (_, i) => blago(a0 + ((a1 - a0) * i) / m, y, o));
    crta(lok(-Math.PI, Math.PI * 0.995, 0.935, 0.008, 28), 0.0095, W.rob, 40);
    crta(lok(-OP, OP, 1.146, 0.006, 10), 0.0055, W.rob, 20);
    crta(lok(K0, K1, 0.422, 0.006, 60), 0.0055, W.rob, 84);
    for (const s of [-1, 1]) { crta([blago(s * OP, 1.145, 0.006), blago(s * 0.62, 1.18, 0.016), [s * 0.066, 1.228, 0.02], [s * 0.045, 1.25, -0.03], [0, 1.255, -0.05]], 0.0065, W.rob, 24); crta([[0, 0.94, -0.135], [s * 0.05, 0.965, -0.16], [s * 0.08, 0.94, -0.16], [s * 0.03, 0.925, -0.145], [s * 0.05, 0.82, -0.165]], 0.0065, W.rob, 24); }
    // rožnati cofki ob robu modrega predpasnika
    if (barva === 3) for (let i = 0; i < 25; i++) g.dodaj(krogla(0.013, 7, 5), { barva: P.roza, snov: G, na: blago(K0 + ((K1 - K0) * i) / 24, 0.413, 0.006) });
    // žep
    const zep = krpa(() => -0.42, () => 0.42, 0.83, () => 0.7, 8, 4, 0.013); 
    g.dodaj(zep, { barva: barva === 1 ? EMAJL : W.rob, snov: G }); crta(lok(-0.42, 0.42, 0.83, 0.013, 8), 0.005, barva === 0 ? P.koralnaTemna : W.a, 16);
    if (barva === 2) for (let j = 0; j < 8; j++) for (let i = 0; i < (j < 6 ? 11 : 4); i++) {
      const y = j < 6 ? 0.47 + j * 0.077 : 0.985 + (j - 6) * 0.11, a = j < 6 ? -1.62 + (i + (j % 2) * 0.5) * 0.3 : -0.48 + i * 0.32; if ((j < 6 && Math.abs(a) < 0.5 && y > 0.68 && y < 0.85) || a > 1.68) continue;
      const q = blago(a, y, 0.0075); g.dodaj(krogla(1, 7, 3), { barva: P.bela, snov: G, na: q, kot: [0, a, 0], merilo: [0.0125, 0.0125, 0.0022] });
    }
    const zr = polmer(1.045) * PLASK + 0.014, N: V3 = [0, 1.045, zr]; podlagaZnaka(g, 0.036, N, [0, 0, 0], G);
    const s = sestavi(g, 'lutka'); s.add(new Nalepke().znak(0.036, N).koncaj().mreza);
    return s;
  });
}

/** Leseno stojalo za knjigo: polička z zatičema spredaj, naslon nagnjen za `NAGIB_KNJIGE` nazaj. Knjiga stoji na y = 0,034, z = 0,02. */
export const NAGIB_KNJIGE = 0.38;
export function stojaloKnjige(): Group {
  return enkratno('stojaloKnjige', () => {
    const g = new Gradnik(), n = new Gradnik();
    g.dodaj(les(izrez(pravokotnik(0.44, 0.13, 0.03), 0.03, 0.01, { os: 'y' })), { barva: P.les, snov: 'les', na: [0, 0.015, 0.01] });
    // sprednja letvica z dvema zaobljenima zatičema, kot na sliki
    g.dodaj(les(zaobljena(0.44, 0.036, 0.022, 0.011, 2)), { barva: P.lesSvetel, snov: 'les', na: [0, 0.038, 0.066] });
    for (const x of [-0.135, 0.135]) g.dodaj(les(izrez(obris([[-0.05, 0, 0.004], [0.05, 0, 0.004], [0.034, 0.026, 0.018], [0.027, 0.062, 0.027], [-0.027, 0.062, 0.027], [-0.034, 0.026, 0.018]]), 0.022, 0.009)), { barva: P.lesSvetel, snov: 'les', na: [x, 0.03, 0.066] });
    n.dodaj(les(zaobljena(0.045, 0.27, 0.016, 0.007, 2), 'y'), { barva: P.les, snov: 'les', na: [-0.12, 0.135, 0] }).dodaj(les(zaobljena(0.045, 0.27, 0.016, 0.007, 2), 'y'), { barva: P.les, snov: 'les', na: [0.12, 0.135, 0] });
    n.dodaj(les(zaobljena(0.36, 0.05, 0.018, 0.008, 2)), { barva: P.lesSvetel, snov: 'les', na: [0, 0.235, 0] });
    g.vkljuci(n, [0, 0.02, -0.012], [-NAGIB_KNJIGE, 0, 0]);
    g.dodaj(les(zaobljena(0.04, 0.2, 0.014, 0.006, 2), 'y'), { barva: P.lesTemen, snov: 'les', na: [0, 0.1, -0.128], kot: [0.3, 0, 0] });
    g.dodaj(les(zaobljena(0.09, 0.02, 0.15, 0.008, 2), 'z'), { barva: P.les, snov: 'les', na: [0, 0.011, -0.1] });
    return sestavi(g, 'stojaloKnjige', 0.4);
  });
}

export type IdOdlagalnika = 'orodja' | 'okras' | 'lopatka';
/**
 * Podlage za orodja (izhodišče v sredini podlage):
 * orodja – plitev predal .25 × .38 (sredina za postajo 'testo': x .485, z −.01), dno na .006
 * okras – izhodišče je okvir postaje 'okras': blok za svečke pri (.3, −.2) z luknjami na x ±.021, ±.063 od sredine, vrh na .034,
 *         in predal za tri vrečke kreme vzdolž njihovih mest (.36, .14)–(.52, −.1), dno na .006
 * lopatka – podstavek za lopatko, dno na .006
 */
export function odlagalnik(id: IdOdlagalnika): Group {
  return enkratno(`odlagalnik.${id}`, () => {
    const g = new Gradnik();
    if (id === 'orodja') {
      skodela(g, 0.25, 0.4, 0.03, 0.02, 0.011, 0.006, EMAJL, L);
      g.dodaj(izrez(pravokotnik(0.216, 0.366, 0.02), 0.0012, 0, { os: 'y' }), { barva: P.vanilija, snov: L, na: [0, 0.0064, 0] });
    } else if (id === 'okras') {
      const sv = new Gradnik(), v = new Gradnik(), s = pravokotnik(0.186, 0.052, 0.014); for (const x of [-0.063, -0.021, 0.021, 0.063]) { const l = pravokotnik(0.017, 0.017, 0.0085, x); s.holes.push(l); }
      sv.dodaj(izrez(s, 0.034, 0.005, { os: 'y', krivulja: 4 }), { snov: L, na: [0, 0.017, 0], barva: (x, y, z, _a, _b, _c, c) => { const d = Math.min(...[-0.063, -0.021, 0.021, 0.063].map((q) => Math.hypot(x - q, z))); c.set(P.vanilija); if (d < 0.0095 && y < 0.013) c.multiplyScalar(0.45); } });
      sv.dodaj(skatla(0.15, 0.008, 0.03), { barva: 0x6b5a48, snov: L, na: [0, 0.004, 0] });
      skodela(v, 0.42, 0.15, 0.04, 0.02, 0.012, 0.006, EMAJL, L);
      v.dodaj(izrez(pravokotnik(0.382, 0.112, 0.028), 0.0012, 0, { os: 'y' }), { barva: P.vanilija, snov: L, na: [0, 0.0064, 0] });
      g.vkljuci(sv, [0.3, 0, -0.2]).vkljuci(v, [0.44, 0, 0.02], [0, 0.983, 0]);
    } else {
      g.dodaj(vrtenina([[0, 0], [0.04, 0], [0.052, 0.006], [0.056, 0.014], [0.053, 0.017], [0.048, 0.013], [0.036, 0.006], [0, 0.006]], 32), { barva: P.vanilija, snov: L, merilo: [0.8, 1, 1.25] });
      g.dodaj(obroc(0.053, 0.003, 32, 6), { barva: EMAJL, snov: L, na: [0, 0.0155, 0], kot: [Math.PI / 2, 0, 0], merilo: [0.8, 1.25, 1] });
    }
    return sestavi(g, `odlagalnik.${id}`, 0.5);
  });
}

/** Stenska ura, izhodišče v sredini hrbta, Ø 0,36 m. `cas(0..1)` premakne kazalca od 8. do 18. ure. */
export class Ura implements Naprava {
  readonly koren = new Group(); private mali: Group; private veliki: Group; private cilj = 8; private ure = 8;
  constructor() {
    this.koren.name = 'ura';
    const g = new Gradnik(), pok: V3 = [Math.PI / 2, 0, 0];
    g.dodaj(vrtenina([[0.13, 0], [0.172, 0], [0.18, 0.01], [0.18, 0.026], [0.172, 0.04], [0.158, 0.043], [0.15, 0.036], [0.148, 0.022]], 44), { barva: EMAJL, snov: L, kot: pok });
    g.dodaj(vrtenina([[0.152, 0.022], [0, 0.022]], 48), { barva: P.vanilija, snov: L, kot: pok, merilo: [1, 1, 1] });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, v = i % 3 === 0; g.dodaj(krogla(1, 8, 6), { merilo: v ? [0.007, 0.0175, 0.005] : [0.0045, 0.008, 0.004], barva: v ? P.koralna : EMAJL, snov: L, na: [Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.023], kot: [0, 0, -a] }); }
    this.koren.add(sestavi(g, 'ura', 0.35));
    const kaz = (l: number, r: number, z: number, b: number): Group => { const k = new Gradnik(); k.dodaj(kapsula(r, l, 10), { barva: b, snov: L, na: [0, l / 2 - 0.008, 0], merilo: [1, 1, 0.55] }).dodaj(valj(0.012, 0.012, 0.008, 18), { barva: b, snov: L, kot: pok }); const o = sestavi(k, 'kazalec'); o.position.z = z; this.koren.add(o); return o; };
    this.mali = kaz(0.07, 0.0075, 0.031, P.besedilo); this.veliki = kaz(0.108, 0.0055, 0.038, P.koralna);
  }
  cas(delez: number): void { this.cilj = 8 + 10 * MathUtils.clamp(delez, 0, 1); }
  posodobi(dt: number): void {
    this.ure = blizje(this.ure, this.cilj, dt, 6); this.mali.rotation.z = -(this.ure / 12) * Math.PI * 2; this.veliki.rotation.z = -(this.ure % 1) * Math.PI * 2;
  }
}
export const ura = (): Ura => new Ura();
