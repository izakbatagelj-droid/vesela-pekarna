import { Group, InstancedMesh, Matrix4, type Mesh, Object3D, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { jeVelik, velikostNaPekacu, type Igra } from '../core/igra';
import type { Predmet } from '../core/stanje';
import type { IzdelekId, OrodjeId, Roka, SestavinaId } from '../core/tipi';
import { MESTA, ORODJA, PEKAC } from '../data/postavitev';
import { RECEPTI } from '../data/recepti';
import * as H from '../view/hrana';
import { pekac as modelPekaca } from '../view/naprave';
import { snovSence } from '../view/kit/snovi';
import type { Okvirji } from './okvir';

const MESTO = new Map(MESTA.map((m) => [m.id, m]));
interface Vid { id: number; koren: Group; model: Object3D; kljuc: string; mesto: string; od: Vector3; odQ: Quaternion; v: Vector3; vQ: Quaternion; vS: number; t: number; trajanje: number; lok: number; padec: number; sx: number; sz: number; vis: number }
const _p = new Vector3(), _q = new Quaternion(), _s = new Vector3(), _m = new Matrix4(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
const gladko = (t: number): number => t * t * (3 - 2 * t);

export interface Sidra {
  roka: Record<Roka, Object3D>; stojalo: Object3D; robot: Object3D; svet: Object3D;
}

/** Prikaz vseh predmetov iz stanja igre: en model na ID, pripet na eno mesto, z mehkim prehodom. */
export class Predmeti {
  readonly vidi = new Map<number, Vid>();
  private sence = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), snovSence(), 64);
  /** Kam v roki sede predmet (lokalno v prostoru prijema). */
  constructor(private o: Okvirji, private s: Sidra, private g: () => Igra) {
    this.sence.frustumCulled = false; this.sence.renderOrder = 1; this.sence.count = 0; this.sence.name = 'sence predmetov'; s.svet.add(this.sence);
  }

  /** Po menjavi dneva ali nalaganju: počisti in ustvari na novo. */
  ponastavi(): void { for (const v of this.vidi.values()) v.koren.removeFromParent(); this.vidi.clear(); }

  private kljuc(p: Predmet): string {
    const g = this.g();
    switch (p.v) {
      case 'kos': { if (this.jeZajemalka(p)) return `zajemalka:${p.ref}`; return `kos:${H.kljucKosa(this.opis(p))}`; }
      case 'skleda': { const m = g.tek!.mesalnik, d = m.deluje ? 1 - m.preostalo / m.skupaj : 0; return `skleda:${p.vsebina!.join()}:${p.zmes ? p.zmes.izdelek + p.zmes.porcij : ''}:${Math.round(d * 8)}`; }
      case 'paket': return `paket:${p.ref}:${p.odprt ? 1 : 0}`;
      case 'orodje': return `orodje:${p.ref}:${p.barva ?? ''}`;
      default: return `${p.v}:${p.ref}`;
    }
  }
  jeZajemalka(p: Predmet): boolean { return p.v === 'kos' && RECEPTI[p.ref as IzdelekId].mesanica?.vrsta === 'masa' && p.korak === 0; }
  opis(p: Predmet): H.OpisKosa {
    return { izdelek: p.ref as IzdelekId, korak: p.korak ?? 0, napredek: p.napredek ?? 0, pecenost: Math.round(this.g().pecenost(p) * 10) / 10, ...(p.limona ? { limona: true } : {}), ...(p.okrasi ? { okrasi: p.okrasi } : {}) };
  }
  private model(p: Predmet): Object3D {
    const g = this.g();
    switch (p.v) {
      case 'kos': return this.jeZajemalka(p) ? H.porcijaMase(p.ref as IzdelekId) : H.kos(this.opis(p));
      case 'skleda': {
        const st: Partial<Record<SestavinaId, number>> = {}; for (const x of p.vsebina!) st[x] = (st[x] ?? 0) + 1;
        const m = g.tek!.mesalnik, i = p.zmes?.izdelek ?? (m.deluje ? g.receptSklede() : null);
        return H.skleda(st, i && p.zmes ? { izdelek: i, delez: p.zmes.porcij / RECEPTI[i].mesanica!.porcij } : m.deluje && i ? { izdelek: i, delez: 1 } : null, p.zmes ? 1 : m.deluje ? Math.round((1 - m.preostalo / m.skupaj) * 8) / 8 : 0);
      }
      case 'pekac': return modelPekaca();
      case 'paket': return H.embalaza(p.ref as 'vrecka', !!p.odprt);
      case 'orodje': return H.orodje(p.ref as OrodjeId, p.barva);
      case 'okras': return H.okrasVRoki(p.ref as 'jagoda', p.id % 4);
      default: return H.sestavinaVRoki(p.ref as SestavinaId);
    }
  }

  /** Ciljna lega predmeta: starš in lokalna lega. */
  private cilj(p: Predmet, pos: Vector3, q: Quaternion): { stars: Object3D; merilo: number } {
    pos.set(0, 0, 0); q.identity(); let merilo = 1;
    const m = p.mesto, vp = /^(pekac|paket):(\d+)\/(\d+)$/.exec(m);
    if (vp) {
      const st = this.vidi.get(Number(vp[2])), i = Number(vp[3]);
      if (vp[1] === 'pekac') {
        const v = velikostNaPekacu(p);
        if (v === 1) pos.set(...PEKAC.mesta[i]!); else if (v === 3) { pos.set(i === 0 ? -0.086 : 0.086, 0.012, 0); if (p.ref === 'kruh') q.setFromAxisAngle(Y, Math.PI / 2); } else pos.set(0, 0.012, 0);
      } else { const t = p.ref === 'torta'; pos.set(t ? 0 : ((i % 3) - 1) * 0.045, t ? 0.012 : 0.05 + Math.floor(i / 3) * 0.05, t ? 0 : ((i * 7) % 3 - 1) * 0.012); q.setFromAxisAngle(X, t ? 0 : -0.9); merilo = t ? 1 : 0.8; }
      return { stars: st?.koren ?? this.s.svet, merilo };
    }
    if (m.startsWith('roka.')) { this.vDlani(p, pos, q); return { stars: this.s.roka[m.slice(5) as Roka], merilo }; }
    if (m === 'robot') return { stars: this.s.robot, merilo };
    if (m === 'stojalo.0') return { stars: this.s.stojalo, merilo };
    if (m === 'tla') { pos.set(p.tla![0], 0.01, p.tla![2]); return { stars: this.s.svet, merilo }; }
    if (m.startsWith('orodje.')) {
      const o = ORODJA[Number(m.slice(7))]!, st = this.o.na(o.postaja); pos.set(o.na[0], o.na[1] + 0.006, o.na[2]); if (o.yaw) q.setFromAxisAngle(Y, o.yaw); return { stars: st, merilo };
    }
    const x = MESTO.get(m); if (!x) { pos.set(0, 1, 0); return { stars: this.s.svet, merilo }; }
    pos.set(...x.na); if (x.yaw) q.setFromAxisAngle(Y, x.yaw);
    if (m.startsWith('vitrina.') || m.startsWith('prodaja.')) merilo = p.ref === 'torta' ? 0.72 : p.ref === 'pica' || p.ref === 'pita' ? 0.86 : 1;
    if (m.startsWith('prodaja.') && p.ref === 'kruh') q.setFromAxisAngle(Y, Math.PI / 2);
    return { stars: this.o.na(x.postaja), merilo };
  }
  private vDlani(p: Predmet, pos: Vector3, q: Quaternion): void {
    switch (p.v) {
      case 'pekac': pos.set(0, -0.02, -0.15); break;
      case 'skleda': pos.set(0, -0.06, -0.12); break;
      case 'paket': pos.set(0, -0.12, -0.05); break;
      case 'orodje': pos.set(0, 0, -0.01); if (p.ref === 'valjar') q.setFromAxisAngle(Y, Math.PI / 2); break;
      case 'kos': if (this.jeZajemalka(p)) break; pos.set(0, -0.025, jeVelik(p) ? -0.12 : p.ref === 'torta' ? -0.13 : -0.06); break;
      case 'okras': pos.set(0, 0, -0.06); break;
      default: pos.set(0, 0, -0.03);
    }
  }

  posodobi(dt: number): void {
    const g = this.g(), t = g.tek; if (!t) { if (this.vidi.size) this.ponastavi(); this.sence.count = 0; return; }
    // vsebniki prej, da imajo njihovi kosi že starša
    for (const p of t.predmeti) if (p.v === 'pekac' || p.v === 'paket') this.uskladi(p, dt);
    for (const p of t.predmeti) if (p.v !== 'pekac' && p.v !== 'paket') this.uskladi(p, dt);
    if (this.vidi.size > t.predmeti.length) for (const [id, v] of this.vidi) if (!g.predmet(id)) { v.koren.removeFromParent(); this.vidi.delete(id); }
    this.osveziSence();
  }

  private uskladi(p: Predmet, dt: number): void {
    let v = this.vidi.get(p.id); const k = this.kljuc(p);
    if (!v) {
      const koren = new Group(); koren.name = `predmet:${p.v}:${p.ref}:${p.id}`; const model = this.model(p); koren.add(model);
      v = { id: p.id, koren, model, kljuc: k, mesto: '', od: new Vector3(), odQ: new Quaternion(), v: new Vector3(), vQ: new Quaternion(), vS: 1, t: 1, trajanje: 0.001, lok: 0, padec: 0, sx: 0.1, sz: 0.1, vis: 0.03 }; tloris(v);
      this.vidi.set(p.id, v);
    } else if (v.kljuc !== k) { v.model.removeFromParent(); v.model = this.model(p); v.koren.add(v.model); v.kljuc = k; tloris(v); }
    if (v.mesto !== p.mesto) {
      const nov = v.mesto === '', { stars, merilo } = this.cilj(p, v.v, v.vQ);
      if (nov) { stars.add(v.koren); v.koren.position.copy(v.v); v.koren.quaternion.copy(v.vQ); v.koren.scale.setScalar(merilo * 0.4); v.t = 0; v.trajanje = 0.18; v.lok = 0; v.od.copy(v.v); v.odQ.copy(v.vQ); }
      else {
        v.koren.updateWorldMatrix(true, false); _m.copy(v.koren.matrixWorld); stars.updateWorldMatrix(true, false); stars.add(v.koren);
        _m.premultiply(new Matrix4().copy(stars.matrixWorld).invert()).decompose(v.od, v.odQ, _s);
        const pot = v.od.distanceTo(v.v), izRoke = v.mesto.startsWith('roka.'), vRoko = p.mesto.startsWith('roka.');
        v.t = 0; v.trajanje = vRoko ? 0.1 : p.mesto === 'tla' ? Math.max(0.12, Math.sqrt(Math.max(0, v.od.y) / 4.9)) : izRoke ? 0.13 : Math.min(0.55, 0.22 + pot * 0.3); v.lok = izRoke || vRoko || p.mesto === 'tla' ? 0 : 0.12;
        v.padec = p.mesto === 'tla' ? 1 : 0;
        if (p.mesto === 'tla') v.v.y = 0.02;
      }
      v.vS = merilo; v.mesto = p.mesto;
    }
    if (v.t < 1) {
      v.t = Math.min(1, v.t + dt / v.trajanje); const e = gladko(v.t);
      v.koren.position.lerpVectors(v.od, v.v, e); if (v.padec) v.koren.position.y = v.od.y + (v.v.y - v.od.y) * v.t * v.t; else v.koren.position.y += Math.sin(v.t * Math.PI) * v.lok;
      v.koren.quaternion.slerpQuaternions(v.odQ, v.vQ, e); const s = v.koren.scale.x + (v.vS - v.koren.scale.x) * Math.min(1, dt * 14); v.koren.scale.setScalar(v.t >= 1 ? v.vS : s);
    }
    // pekač v roki ostane vodoraven, sledi le zasuku okoli navpičnice
    if (p.mesto.startsWith('roka.') && (p.v === 'pekac' || p.v === 'skleda' || p.ref === 'torta' || this.jePosoda(p))) {
      const st = this.s.roka[p.mesto.slice(5) as Roka]; st.getWorldQuaternion(_q); _p.set(0, 0, -1).applyQuaternion(_q); const yaw = Math.atan2(-_p.x, -_p.z);
      v.koren.quaternion.copy(_q.invert()).multiply(new Quaternion().setFromAxisAngle(Y, yaw));
    }
    const vPaketu = p.mesto.startsWith('paket:') && !g_odprt(this.g(), p.mesto); v.koren.visible = !vPaketu;
  }
  private jePosoda(p: Predmet): boolean { return p.v === 'kos' && !!RECEPTI[p.ref as IzdelekId].posoda; }

  /** Mehak poskok ob zaključenem koraku. */
  poskoci(id: number): void { const v = this.vidi.get(id); if (v && v.t >= 1) { v.koren.scale.setScalar(v.vS * 1.13); v.od.copy(v.v); v.odQ.copy(v.vQ); v.t = 0; v.trajanje = 0.22; v.lok = 0.012; } }

  polozaj(id: number, ven: Vector3): Vector3 | null { const v = this.vidi.get(id); return v ? v.koren.getWorldPosition(ven) : null; }

  private osveziSence(): void {
    let n = 0;
    for (const v of this.vidi.values()) {
      if (n >= 64 || /^(roka|vitrina|pekac:|paket:|orodje|robot|cvrtnik|ponev|vafelj|stojalo)/.test(v.mesto) || v.mesto.startsWith('pekac.pecica')) continue;
      
      v.koren.getWorldPosition(_p); v.koren.getWorldQuaternion(_q);
      _m.compose(_p.setY(_p.y + 0.0018), _q, _s.set(v.sx * 1.45, 1, v.sz * 1.45)); this.sence.setMatrixAt(n++, _m);
    }
    this.sence.count = n; this.sence.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.ponastavi(); this.sence.geometry.dispose(); this.sence.removeFromParent(); }
}
/** Tlorisna velikost modela za stično senco. */
function tloris(v: Vid): void { let x = 0.06, z = 0.06, y = 0.02; v.model.traverse((o) => { const g = (o as Mesh).geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; x = Math.max(x, b.max.x - b.min.x); z = Math.max(z, b.max.z - b.min.z); y = Math.max(y, b.max.y); }); v.sx = x; v.sz = z; v.vis = y; }
function g_odprt(g: Igra, mesto: string): boolean { const m = /^paket:(\d+)/.exec(mesto); return !!m && !!g.predmet(Number(m[1]))?.odprt; }
