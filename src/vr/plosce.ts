import { AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Ray, SphereGeometry, Vector3, type Object3D } from 'three';
import type { Gumb } from '../view/vmesnik';
import { snovDodatna } from '../view/kit/snovi';
import type { Roka } from '../core/tipi';
import type { StanjeRoke, Vnos } from './vnos';

/** Kar potrebuje žarek: navadna plošča ali knjiga. */
export interface Ploskev { koren: Object3D; sirina: number; visina: number; gumbi: Gumb[]; gumbPri(u: number, v: number): Gumb | null; oznaci(id: string | null): void; pritisni(id: string): void; zadetek(z: Ray): { u: number; v: number; razdalja: number } | null }
interface Prijavljena { p: Ploskev; klik: (id: string, r: Roka) => void; modalna: boolean }

const _l = new Vector3(), _k = new Vector3();
/** Žarek in dotik za plošče. Ko je odprt meni (modalna plošča), ostale plošče in svet ne sprejemajo klikov. */
export class Kazalci {
  readonly koren = new Group();
  private seznam: Prijavljena[] = []; private ray = new Ray();
  private zarki: Record<Roka, Mesh>; private pike: Record<Roka, Mesh>; private dotik: Record<Roka, boolean> = { leva: false, desna: false };
  private oznacene = new Map<Ploskev, string | null>(); private nove = new Map<Ploskev, string | null>(); private zapora = 0;
  /** Roka kaže na ploščo (rokavica iztegne kazalec, svet ne dobi sprožilca). */
  naPlosci: Record<Roka, boolean> = { leva: false, desna: false };
  /** @param drzi roka nekaj drži; @param zasedena roka drži predmet ali je tik ob tarči v svetu */
  constructor(private vnos: Vnos, private drzi: (r: Roka) => boolean, private zasedena: (r: Roka) => boolean, private zvok: (u: 'gumb' | 'hover', p: Vector3) => void) {
    const g = new CylinderGeometry(0.0022, 0.0035, 1, 6, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), m = snovDodatna('zarek', () => new MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending, toneMapped: false }));
    const s = new SphereGeometry(0.009, 12, 8), sm = snovDodatna('pika', () => new MeshBasicMaterial({ color: 0xffd348, toneMapped: false, depthTest: false }));
    this.zarki = { leva: new Mesh(g, m), desna: new Mesh(g, m) }; this.pike = { leva: new Mesh(s, sm), desna: new Mesh(s, sm) };
    for (const r of ['leva', 'desna'] as const) { this.zarki[r].renderOrder = 8; this.pike[r].renderOrder = 21; this.koren.add(this.zarki[r], this.pike[r]); }
  }
  prijavi(p: Ploskev, klik: (id: string, r: Roka) => void, modalna = false): void { this.odjavi(p); this.seznam.push({ p, klik, modalna }); this.zapora = Math.max(this.zapora, 0.18); }
  odjavi(p: Ploskev): void { const i = this.seznam.findIndex((x) => x.p === p); if (i >= 0) { this.seznam.splice(i, 1); p.oznaci(null); this.oznacene.delete(p); } }
  get modalno(): boolean { return this.seznam.some((x) => x.modalna); }

  posodobi(dt: number): void {
    if (this.zapora > 0) this.zapora -= dt; const mod = this.modalno, nove = this.nove; nove.clear();
    for (const r of this.vnos.roke) this.roka(r, mod, nove);
    for (const x of this.seznam) { const id = nove.get(x.p) ?? null; if ((this.oznacene.get(x.p) ?? null) !== id) { x.p.oznaci(id); if (id) this.zvok('hover', _k); this.oznacene.set(x.p, id); } }
  }
  private roka(r: StanjeRoke, mod: boolean, nove: Map<Ploskev, string | null>): void {
    const s = r.stran, z = this.zarki[s], pk = this.pike[s]; z.visible = pk.visible = false; this.naPlosci[s] = false; if (!r.veljavna) return;
    let naj: { x: Prijavljena; u: number; v: number; d: number } | null = null; this.ray.origin.copy(r.zarekP); this.ray.direction.copy(r.zarekS);
    const drzi = !mod && this.drzi(s), ob = !mod && this.zasedena(s); // predmet v dlani ali tik ob njej ima prednost pred tablo v ozadju
    if (!ob) for (const x of this.seznam) { if ((mod && !x.modalna) || !x.p.koren.visible) continue; const h = x.p.zadetek(this.ray); if (h && h.razdalja < (x.modalna ? 5 : 2.2) && (!naj || h.razdalja < naj.d)) naj = { x, u: h.u, v: h.v, d: h.razdalja }; }
    // dotik s kazalcem: neposreden pritisk na ploščo
    if (!drzi) for (const x of this.seznam) {
      if ((mod && !x.modalna) || !x.p.koren.visible) continue; _l.copy(r.konica); x.p.koren.worldToLocal(_l); const u = _l.x / x.p.sirina + 0.5, v = 0.5 - _l.y / x.p.visina;
      if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02 || _l.z > 0.09 || _l.z < -0.06) continue;
      const g = x.p.gumbPri(u, v), noter = _l.z < 0.012; this.naPlosci[s] = true; if (g) nove.set(x.p, g.id);
      if (r.sprozilecPritisk && g && !g.onemogocen) { r.sprozilecPritisk = r.sprozilec = false; r.sprozilecPorabljen = true; this.klikni(x, g.id, s); return; } // tik ob plošči velja tudi sprožilec
      if (noter && !this.dotik[s]) { this.dotik[s] = true; if (g && !g.onemogocen) this.klikni(x, g.id, s); } else if (!noter && _l.z > 0.025) this.dotik[s] = false; return;
    }
    this.dotik[s] = false; if (!naj) { if (mod) { z.visible = true; this.usmeri(z, r, 1.2); } return; }
    const g = naj.x.p.gumbPri(naj.u, naj.v); if (!naj.x.modalna && !g) return; this.naPlosci[s] = true; z.visible = pk.visible = true; this.usmeri(z, r, naj.d); pk.position.copy(r.zarekP).addScaledVector(r.zarekS, naj.d); if (g) nove.set(naj.x.p, g.id);
    if (r.sprozilecPritisk && g && !g.onemogocen) { r.sprozilecPritisk = r.sprozilec = false; r.sprozilecPorabljen = true; this.klikni(naj.x, g.id, s); }
  }
  private usmeri(z: Mesh, r: StanjeRoke, d: number): void { z.position.copy(r.zarekP); z.lookAt(_k.copy(r.zarekP).sub(r.zarekS)); z.scale.set(1, 1, d); }
  private klikni(x: Prijavljena, id: string, r: Roka): void { if (this.zapora > 0) return; this.zapora = 0.22; x.p.pritisni(id); this.zvok('gumb', _k.copy(this.vnos[r].p)); this.vnos.tresljaj(r, 0.4, 30); x.klik(id, r); }
}
