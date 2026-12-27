import { BufferAttribute, BufferGeometry, ExtrudeGeometry, FrontSide, Group, Mesh, MeshBasicMaterial, Ray, Shape, ShapeGeometry, type CanvasTexture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gradnik, zaobljena, valj, uvSkatla } from '../kit/geo';
import { P } from '../kit/paleta';
import { platno, vTeksturo } from '../kit/snovi';
import { narisiIkono } from './ikone';
import { najdiGumb, Plosca, Poudarek, pravokotnik, zadetekRavnine } from './plosca';
import { BARVE, gumb, kovanci, listici, odstavek, okrogla, slika, vrstica, zaobljen, type Gumb, type Ikone, type Platno } from './risba';
import { besedila } from '../../data/besedila';

export interface KorakKnjige { opis: string; ikona: string; stanje: 'opravljen' | 'trenutni' | 'caka' }
export interface SestavinaVKnjigi { id: string; ime: string; kolicina: number }
export interface ModelKnjige {
  id: string; ime: string; /** pogoj odklepa: »Odpre se 9. dan.« */ zaklep?: string;
  sestavine: readonly SestavinaVKnjigi[];
  /** »4 krofi« */ porcije: string; cena: number; koraki: readonly KorakKnjige[]; pripet: boolean;
  /** do 6; prvi trije levo, ostali desno */ zaznamki: readonly { id: string; ikona: string; izbran?: boolean }[];
  prejsnji: boolean; naslednji: boolean;
}

const W = 0.84, H = 0.54, SL = 0.35, SV = 0.455, R = 0.026; // površina, stran, polmer kota
const wx = W * 500, BZ = [P.rumena, P.koralna, 0x9bcf4e, 0x7cc0ef, 0xc9a2e0, 0xffa95c] as const, CZ = ['#FFD348', '#F36D54', '#9BCF4E', '#7CC0EF', '#C9A2E0', '#FFA95C'] as const;
const vzpon = (t: number): number => 1.6 * Math.pow(t, 0.45) * (1 - 0.75 * t);
const profil = (s: number): number => 0.018 + 0.026 * vzpon(Math.min(1, s / SL));
/** Zaobljena ploščica z velikim polmerom v ravnini in mehkim robom. */
const zaobljen3 = (w: number, h: number, r: number, d: number): BufferGeometry => {
  const b = 0.0035, g = new ExtrudeGeometry(new Shape(pravokotnik(0, 0, w - 2 * b, h - 2 * b, r - b)), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 1 }); return g.translate(0, 0, -d / 2 + b);
};
/** Stolpci lista: gosteje ob hrbtu in v kotih. */
const STOLPCI: number[] = [0, 0.004, 0.01, 0.018, 0.03, 0.05, 0.08, 0.115, 0.15, 0.19, 0.23, 0.27, 0.3, SL - R, ...[0.2, 0.4, 0.58, 0.74, 0.86, 0.94, 0.985, 1].map((q) => SL - R + R * q)];
const polVisine = (s: number): number => { const q = Math.max(0, s - (SL - R)); return SV / 2 - (R - Math.sqrt(Math.max(0, R * R - q * q))); };

function list(smer: 1 | -1): BufferGeometry {
  const n = STOLPCI.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), ix: number[] = [];
  STOLPCI.forEach((s, i) => {
    const y = polVisine(s), l = 0.007 * vzpon(s / SL);
    pos.set([smer * s, -y + l * 0.4, profil(s), smer * s, y + l, profil(s)], i * 6); uv.set([0.5 + (smer * s) / W, 0.5 - y / H, 0.5 + (smer * s) / W, 0.5 + y / H], i * 4);
    if (i < n - 1) { const a = i * 2; if (smer > 0) ix.push(a, a + 2, a + 3, a, a + 3, a + 1); else ix.push(a, a + 3, a + 2, a, a + 1, a + 3); }
  });
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
/** Snop listov pod zgornjo stranjo: ukrivljena ploskev s stenami. */
function snop(smer: 1 | -1, vecje: number, nizje: number): BufferGeometry {
  const pos: number[] = [], ix: number[] = [], k = 1 + vecje / SL, rob: [number, number, number][] = [];
  const t = STOLPCI.map((s) => { const y = polVisine(s) + vecje, l = 0.007 * vzpon(s / SL); return [smer * s * k, -y + l * 0.4, y + l, profil(s) - nizje] as const; });
  t.forEach(([x, a, b, z], i) => { pos.push(x, a, z, x, b, z); if (i < t.length - 1) { const q = i * 2; if (smer > 0) ix.push(q, q + 2, q + 3, q, q + 3, q + 1); else ix.push(q, q + 3, q + 2, q, q + 1, q + 3); } });
  for (const [x, a, , z] of t) rob.push([x, a, z]); for (const [x, , b, z] of [...t].reverse()) rob.push([x, b, z]);
  const z0 = pos.length / 3; for (const [x, y, z] of rob) pos.push(x, y, z, x, y, 0.004);
  for (let i = 0; i < rob.length - 1; i++) { const q = z0 + i * 2; if (smer > 0) ix.push(q, q + 1, q + 3, q, q + 3, q + 2); else ix.push(q, q + 3, q + 1, q, q + 2, q + 3); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/**
 * Odprta knjiga receptov. Izhodišče je v središču knjige, sprednja stran gleda proti +z, spodaj je leseno stojalo.
 * Gumbi: zapri, prejsnji, naslednji, pripni, zaznamek.<id>.
 */
export class Knjiga {
  readonly koren = new Group(); readonly sirina = W; readonly visina = H; readonly gumbi: Gumb[] = [];
  private c: Platno[] = []; private t: CanvasTexture[] = []; private mat: MeshBasicMaterial[] = []; private k = 0; private s: number;
  private leva: Mesh<BufferGeometry, MeshBasicMaterial>; private desna: Mesh<BufferGeometry, MeshBasicMaterial>;
  private spredaj: Mesh<BufferGeometry, MeshBasicMaterial>; private zadaj: Mesh<BufferGeometry, MeshBasicMaterial>;
  private zaznamki: Mesh<BufferGeometry, MeshBasicMaterial>; private poudarek = new Poudarek(W * 1000, H * 1000);
  private obrat = -1; private smer: 1 | -1 = 1; private id = ''; private telo: Group;

  constructor(pikNaMeter = 1400, o: { stojalo?: boolean } = {}) {
    this.s = pikNaMeter / 1000;
    for (let i = 0; i < 2; i++) {
      const [e, c] = platno(Math.round(W * pikNaMeter), Math.round(H * pikNaMeter)); this.c.push(c);
      const t = vTeksturo(e); this.t.push(t); this.mat.push(new MeshBasicMaterial({ map: t, toneMapped: false, side: FrontSide }));
    }
    const m = (g: BufferGeometry): Mesh<BufferGeometry, MeshBasicMaterial> => new Mesh(g, this.mat[0]!);
    this.leva = m(list(-1)); this.desna = m(list(1)); this.spredaj = m(list(1)); this.zadaj = m(list(1));
    // hrbtna stran obračajočega se lista: ista mreža, obrnjena, s sliko nove leve (ali desne) strani
    this.zadaj.geometry.setAttribute('uv', list(-1).getAttribute('uv')); this.zadaj.geometry.setIndex(list(-1).index);
    this.spredaj.visible = this.zadaj.visible = false; this.spredaj.frustumCulled = this.zadaj.frustumCulled = false;
    // zaznamki: ploskve z izrezi iz teksture
    const zg = mergeGeometries(Array.from({ length: 6 }, (_, i) => {
      const [x, y, w, h] = okvirZaznamka(i), q = new ShapeGeometry(new Shape(pravokotnik((x + w / 2) / 1000 - W / 2, H / 2 - (y + h / 2) / 1000, (w - 5) / 1000, (h - 5) / 1000, 0.013)));
      const p = q.getAttribute('position'), uv = q.getAttribute('uv'); for (let j = 0; j < p.count; j++) { uv.setXY(j, p.getX(j) / W + 0.5, p.getY(j) / H + 0.5); p.setZ(j, 0.0266); } return q;
    }))!;
    this.zaznamki = m(zg);

    const g = new Gradnik();
    for (const z of [-1, 1] as const) {
      g.dodaj(zaobljena(0.378, 0.51, 0.02, 0.0099, 4), { barva: P.turkizna, snov: 'lesk', na: [z * 0.186, 0, -0.006] });
      ([[0.0095, 0.012, 0xe3c793], [0.0065, 0.008, 0xfbeccb], [0.0035, 0.004, 0xe9d2a2]] as const).forEach(([v, n, b]) => g.dodaj(snop(z, v, n), { barva: b }));
    }
    g.dodaj(valj(0.016, 0.016, 0.505, 18), { barva: P.turkiznaTemna, snov: 'lesk', na: [0, 0, -0.012], merilo: [1.2, 1, 0.6] });
    for (let i = 0; i < 6; i++) { const [x, y, w, h] = okvirZaznamka(i); g.dodaj(zaobljen3(w / 1000, h / 1000, 0.014, 0.018), { barva: BZ[i]!, snov: 'lesk', na: [(x + w / 2) / 1000 - W / 2, H / 2 - (y + h / 2) / 1000, 0.017] }); }
    if (o.stojalo !== false) {
      const L = P.les;
      g.dodaj(uvSkatla(zaobljena(0.6, 0.045, 0.1, 0.018, 4), 1), { barva: L, snov: 'les', na: [0, -0.275, 0.012] });
      for (const x of [-0.19, 0.19]) g.dodaj(uvSkatla(valj(0.036, 0.036, 0.02, 24).rotateX(Math.PI / 2), 1), { barva: L, snov: 'les', na: [x, -0.246, 0.05] });
      g.dodaj(zaobljena(0.036, 0.075, 0.005, 0.002), { barva: P.koralna, na: [0, -0.278, 0.066] });
      for (const z of [-1, 1]) g.dodaj(zaobljena(0.018, 0.03, 0.005, 0.002), { barva: P.koralna, na: [z * 0.0095, -0.315, 0.066], kot: [0, 0, z * 0.32] });
    }
    this.telo = g.zgradi('knjiga'); this.telo.traverse((x) => { x.castShadow = x.receiveShadow = false; });
    this.koren.add(this.telo, this.zaznamki, this.leva, this.desna, this.spredaj, this.zadaj, this.poudarek.koren); this.koren.name = 'knjiga';
  }

  /** Ob drugem receptu se list obrne; smer 1 naprej, -1 nazaj, 0 brez animacije. */
  nastavi(m: ModelKnjige, ikone: Ikone, smer: 1 | -1 | 0 = 1): void {
    const obrni = this.id !== '' && this.id !== m.id && smer !== 0, prej = this.poudarek.id;
    if (obrni) this.k = 1 - this.k;
    const c = this.c[this.k]!; this.gumbi.length = 0; this.id = m.id;
    c.setTransform(this.s, 0, 0, this.s, 0, 0); narisiKnjigo(c, m, ikone, (g) => this.gumbi.push(g)); this.t[this.k]!.needsUpdate = true;
    const nova = this.mat[this.k]!, stara = this.mat[1 - this.k]!; this.zaznamki.material = nova;
    if (obrni) {
      this.obrat = 0; this.smer = smer as 1 | -1; this.leva.material = smer === 1 ? stara : nova; this.desna.material = smer === 1 ? nova : stara;
      this.spredaj.material = smer === 1 ? stara : nova; this.zadaj.material = smer === 1 ? nova : stara; this.spredaj.visible = this.zadaj.visible = true; this.zvij();
    } else if (this.obrat < 0) this.leva.material = this.desna.material = nova;
    const g = prej ? this.gumbi.find((q) => q.id === prej) : undefined; this.poudarek.pokazi(g ?? null, nova, g ? visinaGumba(g) : 0);
  }
  private zvij(): void {
    const q = this.obrat, e = q * q * (3 - 2 * q), kot = Math.PI * (this.smer === 1 ? e : 1 - e), n = STOLPCI.length;
    const a = this.spredaj.geometry.getAttribute('position') as BufferAttribute, b = this.zadaj.geometry.getAttribute('position') as BufferAttribute;
    const u = Math.sin(kot) * 0.75 * this.smer;
    for (let i = 0; i < n; i++) {
      const s = STOLPCI[i]!, f = kot - u * (s / SL) * 0.9 + u * 0.25, y = polVisine(s), l = 0.007 * vzpon(s / SL), z0 = profil(s), x = s * Math.cos(f), z = s * Math.sin(f) + z0 * Math.abs(Math.cos(f)) + 0.0015;
      const zz = Math.max(z, profil(Math.abs(x)) + 0.0012); a.setXYZ(i * 2, x, -y + l * 0.4, zz); a.setXYZ(i * 2 + 1, x, y + l, zz); b.setXYZ(i * 2, x, -y + l * 0.4, zz); b.setXYZ(i * 2 + 1, x, y + l, zz);
    }
    a.needsUpdate = b.needsUpdate = true;
  }
  gumbPri(u: number, v: number): Gumb | null { return najdiGumb(this.gumbi, u * W * 1000, v * H * 1000, 12); }
  oznaci(id: string | null): void {
    if (id === this.poudarek.id) return; const g = id ? this.gumbi.find((q) => q.id === id) : undefined;
    this.poudarek.pokazi(g ?? null, this.mat[this.k]!, g ? visinaGumba(g) : 0);
  }
  pritisni(id: string): void { const g = this.gumbi.find((q) => q.id === id); if (g) this.poudarek.pritisni(g, this.mat[this.k]!, visinaGumba(g)); }
  zadetek(z: Ray): { u: number; v: number; razdalja: number } | null { return zadetekRavnine(this.koren, z, W, H, 0.032); }
  posodobi(dt: number): void {
    this.poudarek.posodobi(dt); if (this.obrat < 0) return;
    this.obrat += dt / 0.55;
    if (this.obrat >= 1) { this.obrat = -1; this.spredaj.visible = this.zadaj.visible = false; this.leva.material = this.desna.material = this.mat[this.k]!; } else this.zvij();
  }
  dispose(): void {
    this.koren.removeFromParent(); this.t.forEach((t) => t.dispose()); this.mat.forEach((m) => m.dispose()); this.poudarek.dispose();
    for (const m of [this.leva, this.desna, this.spredaj, this.zadaj, this.zaznamki]) m.geometry.dispose(); this.telo.traverse((m) => { if (m instanceof Mesh) m.geometry.dispose(); });
  }
}

/** x, y, w, h v pikah */
function okvirZaznamka(i: number): [number, number, number, number] { const l = i < 3; return [l ? 6 : W * 1000 - 66, 76 + (i % 3) * 92 + (l ? 0 : 50), 60, 80]; }
const visinaGumba = (g: Gumb): number => (g.id.startsWith('zaznamek') ? 0.027 : Math.max(profil(Math.abs(g.x - wx) / 1000), profil(Math.abs(g.x + g.w - wx) / 1000)) + 0.002);

/** Količina »2×« v beli ploščici ob sliki sestavine. */
function kolicina(c: Platno, n: number, x: number, y: number, vel: number): void {
  const w = vel * (n > 9 ? 2.2 : 1.7), h = vel * 1.25; zaobljen(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = '#FFFFFF'; c.fill(); c.strokeStyle = BARVE.turkizna; c.lineWidth = 2; c.stroke();
  vrstica(c, `${n}×`, x, y, w, { vel, min: 10, poravnava: 'sredina' });
}

function narisiKnjigo(c: Platno, m: ModelKnjige, ikone: Ikone, d: (g: Gumb) => void): void {
  const w = W * 1000, h = H * 1000; c.fillStyle = BARVE.vanilija; c.fillRect(0, 0, w, h);
  // mehke sence lista ob hrbtu in zunanjem robu
  const s = c.createLinearGradient(wx - 350, 0, wx + 350, 0);
  for (const [t, a] of [[0, 0.1], [0.04, 0], [0.4, 0], [0.47, 0.1], [0.497, 0.34], [0.503, 0.34], [0.53, 0.1], [0.6, 0], [0.96, 0], [1, 0.1]] as const) s.addColorStop(t, `rgba(170,110,45,${a})`);
  c.fillStyle = s; c.fillRect(wx - 352, 0, 704, h);
  m.zaznamki.slice(0, 6).forEach((z, i) => {
    const [x, y, zw, zh] = okvirZaznamka(i); c.fillStyle = CZ[i]!; c.fillRect(x, y, zw, zh); const cx = x + zw / 2 + (i < 3 ? -2 : 2);
    if (z.izbran) { zaobljen(c, x + 5, y + 5, zw - 10, zh - 10, 12); c.fillStyle = BARVE.vanilija; c.fill(); }
    slika(c, ikone, z.ikona, cx, y + zh / 2, 44); d({ id: `zaznamek.${z.id}`, x, y, w: zw, h: zh, r: 14 });
  });
  for (let i = m.zaznamki.length; i < 6; i++) { const [x, y, zw, zh] = okvirZaznamka(i); c.fillStyle = CZ[i]!; c.fillRect(x, y, zw, zh); }

  // leva stran: 70..420
  const L = 90, SW = 312, cx = L + SW / 2;
  vrstica(c, m.ime, cx, 84, SW - 116, { vel: 46, min: 26, poravnava: 'sredina' }); listici(c, L + 48, 84, 26); listici(c, L + SW - 48, 84, 26, true);
  c.save(); const se = c.createRadialGradient(cx, 0, 4, cx, 0, 90); se.addColorStop(0, 'rgba(120,70,20,.28)'); se.addColorStop(1, 'rgba(120,70,20,0)'); c.translate(0, 246); c.scale(1, 0.18); c.fillStyle = se; c.beginPath(); c.arc(cx, 0, 90, 0, 7); c.fill(); c.restore();
  if (m.zaklep) { c.save(); c.globalAlpha = 0.45; slika(c, ikone, m.id, cx, 184, 150, m.ime); c.restore(); narisiIkono(c, 'kljucavnica', cx + 52, 220, 66); } else slika(c, ikone, m.id, cx, 184, 150, m.ime);
  vrstica(c, m.porcije, cx - 14, 278, 140, { vel: 24, poravnava: 'desno' }); c.fillStyle = BARVE.rumenaTemna; c.beginPath(); c.arc(cx + 2, 278, 4, 0, 7); c.fill(); kovanci(c, m.cena, cx + 18, 278, 24);
  const n = m.sestavine.length, st = n <= 4 ? n : n <= 8 ? 4 : 5, vr = Math.ceil(n / Math.max(1, st)), cw = SW / Math.max(st, 3), ch = vr > 1 ? 68 : 92, iv = vr > 1 ? 44 : 60, y0 = 300 + (vr > 1 ? 0 : 20);
  m.sestavine.forEach((q, i) => {
    const r = Math.floor(i / st), vv = Math.min(st, n - r * st), x = cx + ((i % st) - (vv - 1) / 2) * cw, y = y0 + r * ch;
    slika(c, ikone, q.id, x, y + iv / 2, iv, q.ime); kolicina(c, q.kolicina, x + iv * 0.5, y + 8, vr > 1 ? 16 : 19); vrstica(c, q.ime, x, y + iv + 11, cw - 3, { vel: 19, min: 13, poravnava: 'sredina' });
  });
  okrogla(c, d, 'prejsnji', L + 26, 460, 54, 'levo', 'pomozni', !m.prejsnji);
  if (!m.zaklep) gumb(c, d, { id: 'pripni', napis: m.pripet ? besedila.knjiga.odpni : besedila.knjiga.pripni, ikona: 'pin', x: cx - 76, y: 434, w: 152, h: 52, vrsta: m.pripet ? 'miren' : 'glavni', vel: 22, r: 24 });

  // desna stran: 420..770
  const D = 438, DW = 312, dx = D + DW / 2;
  vrstica(c, besedila.knjiga.priprava, dx - 14, 84, DW - 100, { vel: 42, poravnava: 'sredina' }); okrogla(c, d, 'zapri', D + DW - 24, 78, 52, 'kriz', 'nevaren');
  okrogla(c, d, 'naslednji', D + DW - 26, 460, 54, 'desno', 'pomozni', !m.naslednji);
  if (m.zaklep) { narisiIkono(c, 'kljucavnica', dx, 210, 110); odstavek(c, m.zaklep, D + 16, 282, DW - 32, 110, { vel: 30, poravnava: 'sredina' }); return; }
  const k = m.koraki.length, t = m.koraki.findIndex((q) => q.stanje === 'trenutni'), NA = 8, od = k <= NA ? 0 : Math.max(0, Math.min(k - NA, (t < 0 ? 0 : t) - 3)), vid = m.koraki.slice(od, od + NA);
  const rh = Math.min(72, 306 / vid.length), yk = 122;
  vid.forEach((q, i) => {
    const y = yk + i * rh, tr = q.stanje === 'trenutni', cy = y + rh / 2, ik = Math.min(56, rh - 4);
    if (tr) { zaobljen(c, D - 2, y + 1, DW + 6, rh - 2, 16); c.fillStyle = '#FFDD74'; c.fill(); c.strokeStyle = BARVE.rumenaTemna; c.lineWidth = 2.5; c.stroke(); }
    c.save(); if (q.stanje === 'caka') c.globalAlpha = 0.9; slika(c, ikone, q.ikona, D + 32, cy, ik); c.restore();
    if (q.stanje === 'opravljen') narisiIkono(c, 'opravljeno', D + 32 + ik * 0.4, cy + ik * 0.25, ik * 0.46);
    odstavek(c, q.opis, D + 72, y + 2, DW - 74, rh - 4, { vel: rh < 50 ? 20 : 22, min: 15, navpicno: 'sredina', razmik: 1.04, barva: q.stanje === 'opravljen' ? BARVE.drugotno : BARVE.besedilo });
  });
  const op = m.koraki.filter((q) => q.stanje === 'opravljen').length;
  vrstica(c, t >= 0 ? besedila.knjiga.korakOd(t + 1, k) : op === k && k ? besedila.knjiga.vseJePripravljeno : k === 1 ? '1 korak' : besedila.knjiga.korakov(k), D + 12, 460, DW - 90, { vel: 22, barva: BARVE.drugotno });
}

/* ---------- pripeta kartica ---------- */
export interface ModelKartice { id: string; ime: string; korak: number; korakov: number; trenutni: { opis: string; ikona: string }; naslednji?: string; /** količine za skledo z oznako že dodanih */ sestavine?: readonly (SestavinaVKnjigi & { dodano?: boolean })[] }
/** Majhna kartica recepta ob delovni površini (0,34 × 0,26 m). Gumb: odpni. */
export class KarticaRecepta extends Plosca {
  constructor(pikNaMeter = 1500) { super(0.34, 0.26, pikNaMeter, { debelina: 0.016, polmer: 0.034, barva: P.koralna }); }
  nastavi(m: ModelKartice, ikone: Ikone): void {
    this.narisi((c, w, h, d) => {
      const x = 24, W2 = w - 48;
      slika(c, ikone, m.id, x + 20, 44, 44, m.ime); vrstica(c, m.ime, x + 50, 38, W2 - 96, { vel: 26, min: 18 }); vrstica(c, besedila.knjiga.korakOd(m.korak, m.korakov), x + 50, 60, W2 - 96, { vel: 15, barva: BARVE.drugotno });
      okrogla(c, d, 'odpni', w - x - 18, 44, 38, 'kriz', 'nevaren');
      const ses = m.sestavine?.length ? m.sestavine : null, H1 = ses ? 62 : 96;
      zaobljen(c, x - 6, 76, W2 + 12, H1, 14); c.fillStyle = '#FFDD74'; c.fill(); slika(c, ikone, m.trenutni.ikona, x + 28, 76 + H1 / 2, Math.min(58, H1 - 6)); odstavek(c, m.trenutni.opis, x + 64, 79, W2 - 68, H1 - 6, { vel: 23, min: 16, navpicno: 'sredina', razmik: 1.06 });
      if (ses) {
        const n = ses.length, cw = W2 / Math.max(4, n);
        ses.forEach((q, i) => { const cx = w / 2 + (i - (n - 1) / 2) * cw; slika(c, ikone, q.id, cx, 166, 42, q.ime); vrstica(c, q.ime, cx, 197, cw - 3, { vel: 16, min: 12, poravnava: 'sredina' }); if (q.dodano) narisiIkono(c, 'opravljeno', cx + 22, 152, 24); else kolicina(c, q.kolicina, cx + 22, 152, 16); });
      }
      if (m.naslednji) odstavek(c, besedila.knjiga.nato(m.naslednji), x, ses ? 211 : 180, W2, h - (ses ? 211 : 180) - 18, { vel: ses ? 15 : 19, min: 13, navpicno: 'sredina', barva: BARVE.drugotno });
    });
  }
}
