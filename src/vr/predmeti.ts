import { Box3, Group, InstancedMesh, Matrix4, type Mesh, Object3D, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { korakKosa, velikostNaPekacu, type Igra } from '../core/igra';
import type { Predmet } from '../core/stanje';
import { jeRoka, stranRoke, type MestoRoke } from '../core/roke';
import type { IzdelekId, OrodjeId, Roka, SestavinaId } from '../core/tipi';
import { MESTA, ORODJA, PEKAC } from '../data/postavitev';
import { RECEPTI } from '../data/recepti';
import * as H from '../view/hrana';
import { pekac as modelPekaca, zaboj } from '../view/naprave';
import { snovSence } from '../view/kit/snovi';
import { beriProsto } from '../core/prosto';
import { Obmocje } from './mirujoci';
import { legaVRoki, mejeModela, prijemZa, type Prijem } from './prijemi';
import type { Okvirji } from './okvir';

const MESTO = new Map(MESTA.map((m) => [m.id, m]));
interface Vid { id: number; koren: Group; model: Object3D; kljuc: string; mesto: string; od: Vector3; odQ: Quaternion; v: Vector3; vQ: Quaternion; vS: number; t: number; trajanje: number; lok: number; padec: number; sx: number; sz: number; vis: number;
  /** Osnovni podatki ključa modela: niz ključa sestavimo šele, ko se kateri spremeni. */
  a: unknown; b: unknown; c: unknown; d: unknown; e: unknown;
  /** Postaja, na kateri stoji (neposredno ali prek pekača); null v roki, na tleh in pri robotu. */
  okvir: Object3D | null; obmocje: string; vsebnik: number; vPaketu: boolean; premik: number; premikV: number;
  /** Kje miruje v tej sličici in kje je združen. */
  miruje: Obmocje | null; zlit: Obmocje | null; imaSenco: boolean; sencaV: number }
const _p = new Vector3(), _q = new Quaternion(), _s = new Vector3(), _m = new Matrix4(), Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
const _q2 = new Quaternion(), _inv = new Matrix4(), _okrog = new Vector3();
const BREZ_SENCE = /^(roka|vitrina|pekac:|paket:|orodje|robot|cvrtnik|ponev|vafelj|stojalo|prag|pekac\.pecica)/;
/** Najprej samostojni predmeti, nato vsebina pekačev in paketov. */
const PRVI_IN_VSEBINA = [true, false] as const;
const gladko = (t: number): number => t * t * (3 - 2 * t);

export interface Sidra {
  roka: Record<MestoRoke, Object3D>; stojalo: Object3D; robot: Object3D; svet: Object3D;
}

/** Prikaz vseh predmetov iz stanja igre: en model na ID, pripet na eno mesto, z mehkim prehodom. */
export class Predmeti {
  readonly vidi = new Map<number, Vid>();
  private sence = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), snovSence(), 64);
  /** Kam v roki sede predmet (lokalno v prostoru prijema). */
  constructor(private o: Okvirji, private s: Sidra, private g: () => Igra) {
    this.sence.frustumCulled = false; this.sence.renderOrder = 1; this.sence.count = 0; this.sence.name = 'sence predmetov'; s.svet.add(this.sence);
  }

  nastaviRoke(roke: Sidra['roka']): void { this.s.roka = roke; this.ponastavi(); }

  /** Po menjavi dneva ali nalaganju: počisti in ustvari na novo. */
  ponastavi(): void { for (const v of this.vidi.values()) v.koren.removeFromParent(); this.vidi.clear(); for (const o of this.obmocja.values()) o.dispose(); this.obmocja.clear(); this.sencePodpis = -1; }
  private obmocja = new Map<string, Obmocje>(); private seznam: Vid[] = [];
  /** Čas zadnjega združevanja v ms (za meritve). */
  casZlitja = 0; najdaljseZlitje = 0; casModela = 0;

  /** Ali se je spremenilo kaj, od česar je odvisen ključ modela? Brez sestavljanja nizov na sličico. */
  private spremenjen(v: Vid, p: Predmet): boolean {
    let a: unknown = 0, b: unknown = 0, c: unknown = 0, d: unknown = 0, e: unknown = 0;
    if (p.v === 'kos') { a = p.korak ?? 0; b = p.napredek ?? 0; c = Math.round(this.g().pecenost(p) * 10); const o = p.okrasi; d = (o ? o.length * 2 : 0) + (p.limona ? 1 : 0); e = o?.[o.length - 1]; }
    else if (p.v === 'skleda') { const m = this.g().tek!.mesalnik; a = p.vsebina!.length; b = p.zmes ? p.zmes.porcij : -1; c = p.zmes?.izdelek; d = m.deluje ? Math.round((1 - m.preostalo / m.skupaj) * 8) : 0; e = a ? p.vsebina![p.vsebina!.length - 1] : 0; }
    else { a = p.odprt; b = p.v === 'dostava' ? p.zavoji!.length : p.barva; }
    if (v.a === a && v.b === b && v.c === c && v.d === d && v.e === e) return false;
    v.a = a; v.b = b; v.c = c; v.d = d; v.e = e; return true;
  }

  private kljuc(p: Predmet): string {
    const g = this.g();
    switch (p.v) {
      case 'kos': { if (this.jeZajemalka(p)) return `zajemalka:${p.ref}`; return `kos:${H.kljucKosa(this.opis(p))}`; }
      case 'skleda': { const m = g.tek!.mesalnik, d = m.deluje ? 1 - m.preostalo / m.skupaj : 0; return `skleda:${p.vsebina!.join()}:${p.zmes ? p.zmes.izdelek + p.zmes.porcij : ''}:${Math.round(d * 8)}`; }
      case 'paket': return `paket:${p.ref}:${p.odprt ? 1 : 0}`;
      case 'dostava': return `dostava:${p.odprt ? 1 : 0}:${p.zavoji!.join()}`;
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
      case 'dostava': return zaboj(!!p.odprt, p.zavoji!);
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
    if (jeRoka(m)) { merilo = this.vDlani(p, pos, q, stranRoke(m)); return { stars: this.s.roka[m], merilo }; }
    const pr = beriProsto(m); if (pr) { pos.set(pr.x, pr.y, pr.z); q.setFromAxisAngle(Y, pr.yaw); return { stars: pr.pult ? this.o.pulti : this.s.svet, merilo }; }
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
  private meje = new Map<string, Box3>();
  /** Kako roka drži ta predmet. */
  private prijem(p: Predmet): Prijem { return prijemZa(p, this.jeZajemalka(p), p.v === 'kos' && !!korakKosa(p) && !RECEPTI[p.ref as IzdelekId].posoda && p.stanje !== 'peceno'); }
  /** Skrčenost prstov, kadar ga drži. */
  stisk(p: Predmet): number { return this.prijem(p).stisk; }
  private vDlani(p: Predmet, pos: Vector3, q: Quaternion, r: Roka): number {
    const v = this.vidi.get(p.id), k = v?.kljuc ?? ''; let b = this.meje.get(k); if (!b) { if (!v) return 1; if (this.meje.size > 400) this.meje.clear(); b = mejeModela(v.model); this.meje.set(k, b); }
    return legaVRoki(this.prijem(p), b, r, pos, q);
  }

  posodobi(dt: number): void {
    const g = this.g(), t = g.tek; if (!t) { if (this.vidi.size) this.ponastavi(); this.sence.count = 0; this.sence.visible = false; return; }
    // vsebniki prej, da imajo njihovi kosi že starša
    for (const p of t.predmeti) if (p.v === 'pekac' || p.v === 'paket') this.uskladi(p, dt);
    for (const p of t.predmeti) if (p.v !== 'pekac' && p.v !== 'paket') this.uskladi(p, dt);
    if (this.vidi.size > t.predmeti.length) for (const [id, v] of this.vidi) if (!g.predmet(id)) { v.zlit?.izloci(v); v.koren.removeFromParent(); this.vidi.delete(id); }
    this.zdruzi(dt);
    this.osveziSence();
  }

  /** Mirujoče predmete vsake postaje izriše združene; naenkrat prezida največ eno postajo. */
  private zdruzi(dt: number): void {
    for (const o of this.obmocja.values()) o.stevilo = o.cakajo = 0;
    for (const pr of PRVI_IN_VSEBINA) for (const v of this.vidi.values()) {
      if ((v.vsebnik === 0) !== pr) continue; const st = pr ? undefined : this.vidi.get(v.vsebnik); let m: Obmocje | null = null;
      if (v.t >= 1 && v.koren.visible) { if (st) m = st.miruje; else if (v.okvir) { m = this.obmocja.get(v.obmocje) ?? null; if (!m) { m = new Obmocje(v.okvir); this.obmocja.set(v.obmocje, m); } } }
      const pv = st ? st.premik : 0;
      if (v.zlit && (v.zlit !== m || v.premikV !== pv)) v.zlit.izloci(v);
      if (m !== v.miruje) { m?.sprememba(); v.miruje = m; } v.premikV = pv;
      if (m) { m.stevilo++; if (v.zlit !== m) m.cakajo++; }
    }
    let prost = true;
    for (const o of this.obmocja.values()) if (o.cakajo && o.stevilo > 1) {
      o.odlog -= dt; if (o.odlog > 0 || !prost) continue; prost = false;
      const z = performance.now(); this.seznam.length = 0; for (const v of this.vidi.values()) if (v.miruje === o) this.seznam.push(v);
      o.zlij(this.seznam); this.seznam.length = 0; this.casZlitja = performance.now() - z; this.najdaljseZlitje = Math.max(this.najdaljseZlitje, this.casZlitja);
    }
  }

  private uskladi(p: Predmet, dt: number): void {
    let v = this.vidi.get(p.id);
    if (!v) {
      const k = this.kljuc(p);
      const koren = new Group(); koren.name = `predmet:${p.v}:${p.ref}:${p.id}`; const model = this.model(p); koren.add(model);
      v = { id: p.id, koren, model, kljuc: k, mesto: '', od: new Vector3(), odQ: new Quaternion(), v: new Vector3(), vQ: new Quaternion(), vS: 1, t: 1, trajanje: 0.001, lok: 0, padec: 0, sx: 0.1, sz: 0.1, vis: 0.03, a: undefined, b: undefined, c: undefined, d: undefined, e: undefined, okvir: null, obmocje: '', vsebnik: 0, vPaketu: false, premik: 0, premikV: 0, miruje: null, zlit: null, imaSenco: false, sencaV: 0 }; tloris(v); this.spremenjen(v, p);
      this.vidi.set(p.id, v);
    } else if (this.spremenjen(v, p)) { const k = this.kljuc(p); if (v.kljuc !== k) { const z = performance.now(); v.zlit?.izloci(v); v.model.removeFromParent(); v.model = this.model(p); v.koren.add(v.model); v.kljuc = k; tloris(v); v.sencaV++; this.casModela = Math.max(this.casModela, performance.now() - z); } }
    if (v.mesto !== p.mesto) {
      v.zlit?.izloci(v); v.premik++; const nov = v.mesto === '', { stars, merilo } = this.cilj(p, v.v, v.vQ), vs = /^(pekac|paket):(\d+)\//.exec(p.mesto);
      v.vsebnik = vs ? Number(vs[2]) : 0; v.vPaketu = vs?.[1] === 'paket'; v.imaSenco = !BREZ_SENCE.test(p.mesto); v.okvir = !vs && stars.parent === this.o.pulti ? stars : null; v.obmocje = v.okvir ? v.okvir.name + del(p.mesto) : '';
      if (nov) { stars.add(v.koren); v.koren.position.copy(v.v); v.koren.quaternion.copy(v.vQ); v.koren.scale.setScalar(merilo * 0.4); v.t = 0; v.trajanje = 0.18; v.lok = 0; v.od.copy(v.v); v.odQ.copy(v.vQ);
        if (p.mesto.startsWith('prag.')) { v.od.set(-0.3, 0.55, -1.55); v.trajanje = 0.7 + Number(p.mesto[5]) * 0.35; v.lok = 0.45; } } // škatle priletijo iz kombija
      else {
        v.koren.updateWorldMatrix(true, false); _m.copy(v.koren.matrixWorld); stars.updateWorldMatrix(true, false); stars.add(v.koren);
        _m.premultiply(_inv.copy(stars.matrixWorld).invert()).decompose(v.od, v.odQ, _s);
        const pot = v.od.distanceTo(v.v), izRoke = jeRoka(v.mesto), vRoko = jeRoka(p.mesto);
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
    // vse razen orodja ostane v roki vodoravno in sledi le zasuku okoli navpičnice
    if (jeRoka(p.mesto) && p.v !== 'orodje') {
      const st = this.s.roka[p.mesto]; st.getWorldQuaternion(_q); _p.set(0, 0, -1).applyQuaternion(_q); const yaw = Math.atan2(-_p.x, -_p.z);
      v.koren.quaternion.copy(_q.invert()).multiply(_q2.setFromAxisAngle(Y, yaw)).multiply(v.vQ);
    }
    v.koren.visible = !v.vPaketu || !!this.g().predmet(v.vsebnik)?.odprt;
  }

  /** Mehak poskok ob zaključenem koraku. */
  poskoci(id: number): void { const v = this.vidi.get(id); if (v && v.t >= 1) { v.koren.scale.setScalar(v.vS * 1.13); v.od.copy(v.v); v.odQ.copy(v.vQ); v.t = 0; v.trajanje = 0.22; v.lok = 0.012; } }

  polozaj(id: number, ven: Vector3): Vector3 | null { const v = this.vidi.get(id); return v ? v.koren.getWorldPosition(ven) : null; }

  private sencePodpis = -1;
  private osveziSence(): void {
    // podpis mirujočih senc; dokler se nič ne premika, matrik ne računamo in ne pošiljamo znova
    let n = 0, podpis = this.o.pulti.position.y, giblje = false;
    for (const v of this.vidi.values()) if (v.imaSenco) { n++; if (v.t < 1) giblje = true; podpis += v.id * 1.618 + v.premik * 0.377 + v.sencaV * 0.0131; }
    if (!giblje && podpis === this.sencePodpis) return; this.sencePodpis = giblje ? -1 : podpis; n = 0;
    for (const v of this.vidi.values()) {
      if (n >= 64 || !v.imaSenco) continue;
      v.koren.updateWorldMatrix(true, false); v.koren.matrixWorld.decompose(_p, _q, _okrog);
      _m.compose(_p.setY(_p.y + 0.0018), _q, _s.set(v.sx * 1.45, 1, v.sz * 1.45)); this.sence.setMatrixAt(n++, _m);
    }
    this.sence.count = n; this.sence.visible = n > 0; this.sence.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.ponastavi(); this.sence.geometry.dispose(); this.sence.removeFromParent(); }
}
/** Vitrina ima tri omarice; vsaka je svoje območje, da izrez pogleda lahko izpusti nevidne. */
function del(mesto: string): string { if (!mesto.startsWith('vitrina.')) return ''; const n = Number(mesto.slice(8)); return n < 12 ? ':0' : n < 18 ? ':1' : ':2'; }
/** Tlorisna velikost modela za stično senco. */
function tloris(v: Vid): void { let x = 0.06, z = 0.06, y = 0.02; v.model.traverse((o) => { const g = (o as Mesh).geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; x = Math.max(x, b.max.x - b.min.x); z = Math.max(z, b.max.z - b.min.z); y = Math.max(y, b.max.y); }); v.sx = x; v.sz = z; v.vis = y; }
