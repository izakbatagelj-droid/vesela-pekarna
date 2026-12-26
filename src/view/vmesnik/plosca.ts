import {
  BufferAttribute, BufferGeometry, CanvasTexture, Group, Matrix4, Mesh, MeshBasicMaterial, Ray, Shape, ShapeGeometry, Vector2, Vector3,
} from 'three';
import { Gradnik } from '../kit/geo';
import { P } from '../kit/paleta';
import { platno, vTeksturo } from '../kit/snovi';
import type { DodajGumb, Gumb, Platno } from './risba';
export type { Gumb } from './risba';

export interface OkvirPlosce {
  /** 'plosca' navadna; 'vadnica' z valom na vrhu; 'oblacek' z repkom spodaj. */
  oblika?: 'plosca' | 'vadnica' | 'oblacek';
  /** Polna debelina okvirja v metrih (privzeto 0,026). */
  debelina?: number;
  /** Zunanji polmer kotov (privzeto 0,06). */
  polmer?: number;
  barva?: number;
  /** Višina vala oziroma repka (vključena v višino plošče). */
  dodatek?: number;
  /** Repek: položaj korenine in konice po x od središča (m). */
  repek?: { x: number; konica: number };
  ozadje?: string;
}

/** Zaprt mnogokotnik z zaobljenimi (tudi vbočenimi) koti, v nasprotni smeri urnega kazalca. */
export function zaobliObris(t: readonly (readonly [x: number, y: number, r: number])[]): Vector2[] {
  const ven: Vector2[] = [], n = t.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = t[(i + n - 1) % n]!, [x, y, r] = t[i]!, [bx, by] = t[(i + 1) % n]!;
    const da = Math.hypot(ax - x, ay - y), db = Math.hypot(bx - x, by - y);
    const ux = (ax - x) / da, uy = (ay - y) / da, vx = (bx - x) / db, vy = (by - y) / db;
    const kot = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy)));
    if (r <= 0 || Math.PI - kot < 0.02) { ven.push(new Vector2(x, y)); continue; }
    const T = Math.min(r / Math.tan(kot / 2), da * 0.5, db * 0.5), R = T * Math.tan(kot / 2), L = R / Math.sin(kot / 2);
    const mx = ux + vx, my = uy + vy, ml = Math.hypot(mx, my), cx = x + (mx / ml) * L, cy = y + (my / ml) * L;
    const a0 = Math.atan2(y + uy * T - cy, x + ux * T - cx); let d = Math.atan2(y + vy * T - cy, x + vx * T - cx) - a0;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const k = Math.max(2, Math.ceil(Math.abs(d) / 0.2));
    for (let j = 0; j <= k; j++) ven.push(new Vector2(cx + R * Math.cos(a0 + (d * j) / k), cy + R * Math.sin(a0 + (d * j) / k)));
  }
  return ven.filter((q, i) => q.distanceToSquared(ven[(i + ven.length - 1) % ven.length]!) > 1e-10);
}

/** Zaobljena letev po zaprtem obrisu: polširina a (v ravnini), polglobina b (po z). */
export function letev(o: readonly Vector2[], a: number, b: number, M = 10): BufferGeometry {
  const n = o.length, pos = new Float32Array(n * M * 3), nor = new Float32Array(n * M * 3), ix: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = o[(i + n - 1) % n]!, q = o[i]!, s = o[(i + 1) % n]!;
    let ax = q.y - p.y, ay = p.x - q.x, bx = s.y - q.y, by = q.x - s.x; const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    ax /= la; ay /= la; bx /= lb; by /= lb; let nx = ax + bx, ny = ay + by; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    for (let j = 0; j < M; j++) {
      const f = (j / M) * 2 * Math.PI, c = Math.cos(f), z = Math.sin(f), k = (i * M + j) * 3;
      pos.set([q.x + nx * a * c, q.y + ny * a * c, b * z], k);
      const lx = c / a, lz = z / b, ll = Math.hypot(lx, lz); nor.set([(nx * lx) / ll, (ny * lx) / ll, lz / ll], k);
      const i2 = (i + 1) % n, j2 = (j + 1) % M; ix.push(i * M + j, i2 * M + j, i2 * M + j2, i * M + j, i2 * M + j2, i * M + j2);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setIndex(ix);
  return g;
}

export const pravokotnik = (x: number, y: number, w: number, h: number, r: number): Vector2[] =>
  zaobliObris([[x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r], [x - w / 2, y - h / 2, r]]);

/** Gumb pod točko; zunaj risbe velja še rob `rob` pik, šteje najbližji. */
export function najdiGumb(l: readonly Gumb[], x: number, y: number, rob: number): Gumb | null {
  let naj: Gumb | null = null, d0 = rob + 1e-6;
  for (let i = l.length - 1; i >= 0; i--) {
    const g = l[i]!, d = Math.hypot(Math.max(g.x - x, 0, x - g.x - g.w), Math.max(g.y - y, 0, y - g.y - g.h));
    if (d < d0) { naj = g; d0 = d; if (d === 0) return g; }
  }
  return naj;
}

/** Dvignjen izrez gumba iz iste teksture in barvna obroba. Tekstura se ob prehodu z žarkom ne riše znova. */
export class Poudarek {
  readonly koren = new Group();
  private izrez = new Mesh(new ShapeGeometry()); private obroba = new Mesh(new ShapeGeometry(), new MeshBasicMaterial({ toneMapped: false }));
  private g: Gumb | null = null; private hover = false; private pritisk = 0; private dvig = 0; private z = 0;
  /** W, H: velikost površine v pikah (mm). Izhodišče korena je središče površine. */
  constructor(private W: number, private H: number) {
    this.izrez.renderOrder = 2; this.obroba.renderOrder = 1; this.koren.add(this.obroba, this.izrez); this.koren.visible = false;
  }
  get id(): string | null { return this.hover && this.g ? this.g.id : null; }
  pokazi(g: Gumb | null, m: MeshBasicMaterial, z = 0): void {
    if (!g) { this.hover = false; if (this.pritisk <= 0) this.skrij(); return; }
    this.hover = true; this.postavi(g, m, z);
  }
  pritisni(g: Gumb, m: MeshBasicMaterial, z = 0): void { if (this.g?.id !== g.id) this.postavi(g, m, z); this.pritisk = 0.2; }
  private skrij(): void { this.g = null; this.koren.visible = false; this.dvig = 0; }
  private postavi(g: Gumb, m: MeshBasicMaterial, z: number): void {
    const isti = this.g && this.g.x === g.x && this.g.y === g.y && this.g.w === g.w && this.g.h === g.h;
    this.g = g; this.z = z; this.koren.visible = true; this.izrez.material = m;
    if (isti) return;
    this.dvig = 0; this.izrez.geometry.dispose(); this.obroba.geometry.dispose();
    const w = g.w / 1000, h = g.h / 1000, r = Math.min(g.r ?? 18, g.w / 2, g.h / 2) / 1000;
    const s = new ShapeGeometry(new Shape(pravokotnik(0, 0, w, h, r))), p = s.getAttribute('position'), uv = s.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, (g.x + g.w / 2 + p.getX(i) * 1000) / this.W, 1 - (g.y + g.h / 2 - p.getY(i) * 1000) / this.H);
    this.izrez.geometry = s; this.obroba.geometry = new ShapeGeometry(new Shape(pravokotnik(0, 0, w + 0.011, h + 0.011, r + 0.0055)));
    this.obroba.material.color.set(g.onemogocen ? 0xb5ae9f : g.poudarek ?? 0x1f6a63);
    this.posodobi(0);
  }
  posodobi(dt: number): void {
    if (!this.g) return;
    if (this.pritisk > 0) { this.pritisk -= dt; if (this.pritisk <= 0 && !this.hover) { this.skrij(); return; } }
    this.dvig += ((this.hover ? 1 : 0) - this.dvig) * Math.min(1, dt * 18);
    const p = this.pritisk > 0 ? Math.sin((Math.max(0, this.pritisk) / 0.2) * Math.PI) : 0, d = this.g.onemogocen ? 0 : Math.max(0, this.dvig - p);
    this.koren.position.set((this.g.x + this.g.w / 2 - this.W / 2) / 1000, (this.H / 2 - this.g.y - this.g.h / 2) / 1000, this.z + 0.002 + d * 0.008);
    this.koren.scale.setScalar(1 + 0.035 * d - 0.05 * p); this.obroba.position.z = -0.0012; this.obroba.visible = this.hover;
  }
  dispose(): void { this.izrez.geometry.dispose(); this.obroba.geometry.dispose(); this.obroba.material.dispose(); }
}

export type Risar = (c: Platno, w: number, h: number, dodajGumb: DodajGumb) => void;

/**
 * Plošča v prostoru: živo besedilo na platnu v zaobljenem okvirju. Risarske pike so milimetri
 * (w = širina × 1000), gostota teksture je ločena in ne vpliva na postavitev.
 */
export class Plosca {
  readonly koren = new Group();
  /** Ploskev za sekanje z žarkom (uv.y teče navzgor; glej `zadetek`). */
  readonly ploskev: Mesh<BufferGeometry, MeshBasicMaterial>;
  /** Notranje polje znotraj okvirja, brez vala oziroma repka, v pikah. */
  readonly polje: { x: number; y: number; w: number; h: number };
  readonly gumbi: Gumb[] = [];
  private c: Platno; private tekstura: CanvasTexture; private poudarek: Poudarek; private s: number; private ozadje: string;
  private okvirMreze: Group;

  constructor(readonly sirina: number, readonly visina: number, pikNaMeter = 1100, o: OkvirPlosce = {}) {
    const oblika = o.oblika ?? 'plosca', deb = o.debelina ?? 0.026, a = deb / 2, b = a * 0.8, r = Math.max(a, (o.polmer ?? 0.06) - a);
    const dod = oblika === 'plosca' ? 0 : o.dodatek ?? (oblika === 'vadnica' ? 0.075 : 0.07);
    const X = sirina / 2 - a, Y1 = visina / 2 - a - (oblika === 'vadnica' ? dod : 0), Y0 = -visina / 2 + a + (oblika === 'oblacek' ? dod : 0);
    const t: [number, number, number][] = [[-X, Y0, r]];
    if (oblika === 'oblacek') {
      const q = o.repek ?? { x: X * 0.4, konica: X * 0.62 }, s = Math.min(0.045, dod * 0.6);
      t.push([q.x - s, Y0, 0.012], [q.konica, Y0 - dod, 0.006], [q.x + s, Y0, 0.012]);
    }
    t.push([X, Y0, r], [X, Y1, r]);
    if (oblika === 'vadnica') t.push([dod * 1.75, Y1, dod * 0.7], [dod * 0.95, Y1 + dod, dod * 0.9], [-dod * 0.95, Y1 + dod, dod * 0.9], [-dod * 1.75, Y1, dod * 0.7]);
    t.push([-X, Y1, r]);
    const obris = zaobliObris(t), lik = new Shape(obris);
    this.polje = { x: deb * 1000, y: (deb + (oblika === 'vadnica' ? dod : 0)) * 1000, w: (sirina - 2 * deb) * 1000, h: (visina - 2 * deb - dod) * 1000 };

    this.s = pikNaMeter / 1000; this.ozadje = o.ozadje ?? '#FFF0D4';
    const [el, c] = platno(Math.round(sirina * pikNaMeter), Math.round(visina * pikNaMeter));
    this.c = c; this.tekstura = vTeksturo(el);
    const g = new ShapeGeometry(lik), p = g.getAttribute('position'), uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sirina + 0.5, p.getY(i) / visina + 0.5);
    this.ploskev = new Mesh(g, new MeshBasicMaterial({ map: this.tekstura, toneMapped: false })); this.ploskev.name = 'plosca:list';

    const gr = new Gradnik(), barva = o.barva ?? P.turkizna;
    gr.dodaj(letev(obris, a, b), { barva, snov: 'lesk' });
    const hrbet = new ShapeGeometry(lik); const ix = hrbet.index!; for (let i = 0; i < ix.count; i += 3) { const q = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, q); }
    const hn = hrbet.getAttribute('normal'); for (let i = 0; i < hn.count; i++) hn.setXYZ(i, 0, 0, -1);
    gr.dodaj(hrbet, { barva, snov: 'lesk', na: [0, 0, -b * 0.55] });
    this.okvirMreze = gr.zgradi('plosca:okvir'); this.okvirMreze.traverse((m) => { m.castShadow = m.receiveShadow = false; });
    this.poudarek = new Poudarek(sirina * 1000, visina * 1000);
    this.koren.add(this.ploskev, this.okvirMreze, this.poudarek.koren); this.koren.name = 'plosca';
  }

  narisi(f: Risar): void {
    const c = this.c, w = this.sirina * 1000, h = this.visina * 1000, prej = this.poudarek.id;
    c.setTransform(this.s, 0, 0, this.s, 0, 0); c.globalAlpha = 1; c.shadowColor = 'transparent'; c.fillStyle = this.ozadje; c.fillRect(0, 0, w, h);
    this.gumbi.length = 0; f(c, w, h, (g) => this.gumbi.push(g));
    this.tekstura.needsUpdate = true;
    this.poudarek.pokazi((prej && this.gumbi.find((g) => g.id === prej)) || null, this.ploskev.material);
  }
  /** u, v 0..1 od levega zgornjega kota. */
  gumbPri(u: number, v: number): Gumb | null { return najdiGumb(this.gumbi, u * this.sirina * 1000, v * this.visina * 1000, 14); }
  oznaci(id: string | null): void {
    if (id === this.poudarek.id) return;
    this.poudarek.pokazi((id && this.gumbi.find((g) => g.id === id)) || null, this.ploskev.material);
  }
  pritisni(id: string): void { const g = this.gumbi.find((q) => q.id === id); if (g) this.poudarek.pritisni(g, this.ploskev.material); }
  /** Presečišče svetovnega žarka s ploščo (samo s sprednje strani). u, v kot pri gumbPri. */
  zadetek(zarek: Ray): { u: number; v: number; razdalja: number } | null { return zadetekRavnine(this.koren, zarek, this.sirina, this.visina); }
  posodobi(dt: number): void { this.poudarek.posodobi(dt); }
  dispose(): void {
    this.koren.removeFromParent(); this.ploskev.geometry.dispose(); this.ploskev.material.dispose(); this.tekstura.dispose(); this.poudarek.dispose();
    this.okvirMreze.traverse((m) => { if (m instanceof Mesh) m.geometry.dispose(); });
  }
}

const _r = new Ray(), _m = new Vector3(), _inv = new Matrix4();
export function zadetekRavnine(o: Group, zarek: Ray, W: number, H: number, z = 0): { u: number; v: number; razdalja: number } | null {
  o.updateWorldMatrix(true, false); _r.copy(zarek).applyMatrix4(_inv.copy(o.matrixWorld).invert());
  if (_r.direction.z >= -1e-6) return null;
  const t = (z - _r.origin.z) / _r.direction.z; if (t < 0) return null;
  _r.at(t, _m); const u = _m.x / W + 0.5, v = 0.5 - _m.y / H;
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  return { u, v, razdalja: _m.applyMatrix4(o.matrixWorld).distanceTo(zarek.origin) };
}
