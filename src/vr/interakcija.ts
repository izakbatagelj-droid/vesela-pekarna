import { BackSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Object3D } from 'three';
import { jeVelik, korakKosa, type Igra } from '../core/igra';
import { jeKoncan, jePijaca } from '../core/narocila';
import { zacetnica } from '../core/slovnica';
import type { Izid, Predmet } from '../core/stanje';
import type { BarvaKreme, IzdelekId, OrodjeId, Roka, SestavinaId, VrstaOkrasa } from '../core/tipi';
import { KOSI, MESTA, PLOSCE } from '../data/postavitev';
import { konicaOrodja, TORTA_R } from '../view/hrana';
import type { Ucinek } from '../view/zvok';
import { snovDodatna } from '../view/kit/snovi';
import { Kretnja } from './kretnje';
import type { Predmeti } from './predmeti';
import type { Prizor, Vir } from './prizor';
import type { StanjeRoke, Vnos } from './vnos';

export interface Odziv { zvok(u: Ucinek, na?: Vector3, moc?: number): void; sporocilo(b: string, na: Vector3): void; tresljaj(r: Roka, moc: number, ms: number): void; delci(v: 'moka' | 'para' | 'iskre' | 'srcki' | 'drobtine' | 'kovanci' | 'konfeti', na: Vector3, moc?: number): void }
interface Tarca { kljuc: string; p: Vector3; r: number; koren: Object3D | null; ime: string; primi?: (r: Roka) => Izid; sprozi?: (r: Roka) => Izid; prednost: number }

const _v = new Vector3(), _w = new Vector3(), _k = new Vector3(), _l = new Vector3();
const mesta = MESTA.filter((m) => !m.id.startsWith('orodje'));

/** Rumena obroba: razširjena lupina iste geometrije, ena na roko. */
class Obroba {
  readonly koren = new Group(); private mreze: Mesh[] = []; private zadnji: Object3D | null = null;
  constructor() { this.koren.matrixAutoUpdate = false; for (let i = 0; i < 4; i++) { const m = new Mesh(undefined, snov()); m.visible = false; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 4; this.mreze.push(m); this.koren.add(m); } }
  nastavi(o: Object3D | null): void {
    this.zadnji = o; let i = 0;
    if (o) { o.updateWorldMatrix(true, true); o.traverseVisible((c) => { const m = c as Mesh; if (i < 4 && m.isMesh && !(m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh && m.geometry.getAttribute('normal') && !m.name.endsWith(':sij') && !(m.material as MeshBasicMaterial).transparent) { const x = this.mreze[i++]!; x.geometry = m.geometry; x.matrix.copy(m.matrixWorld); x.matrixWorldNeedsUpdate = true; x.visible = true; } }); }
    for (; i < 4; i++) this.mreze[i]!.visible = false;
  }
  get cilj(): Object3D | null { return this.zadnji; }
}
const snov = (): MeshBasicMaterial => snovDodatna('obroba', () => {
  const m = new MeshBasicMaterial({ color: 0xffd23a, side: BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.0042;'); };
  return m;
}) as MeshBasicMaterial;
const snovObroca = (): MeshBasicMaterial => snovDodatna('obroc-mesta', () => new MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })) as MeshBasicMaterial;

/** Prijem, odlaganje, naprave in kretnje. Za obe roki enako; pravila odločajo, prikaz le sprašuje. */
export class Interakcija {
  readonly koren = new Group();
  readonly obrobe: Record<Roka, Obroba> = { leva: new Obroba(), desna: new Obroba() };
  private obroci: Record<Roka, Mesh>;
  private kretnje: Record<Roka, Map<number, Kretnja>> = { leva: new Map(), desna: new Map() };
  private tarce: Tarca[] = [];
  /** Najbližja tarča posamezne roke (za obrobo, rokavico, vadnico). */
  cilj: Record<Roka, Tarca | null> = { leva: null, desna: null };
  private vrtim: Roka | null = null; private vrtimKot = 0;
  private krema: Record<Roka, { p: Vector3; t: number }> = { leva: { p: new Vector3(9, 9, 9), t: 0 }, desna: { p: new Vector3(9, 9, 9), t: 0 } };
  private zadnjiZvok = new Map<string, number>(); private zadnjeSporocilo = -9; private t = 0;
  private izgubljena: Record<Roka, number> = { leva: 0, desna: 0 };
  private gumbZapora = 0; private poke: Record<Roka, boolean> = { leva: false, desna: false };
  private natakam: Record<Roka, number | null> = { leva: null, desna: null };
  /** Naprava, ki jo je igralec pravkar prvič uporabil; prikaže se enkraten namig. */
  obNapravi?: (naprava: string) => void;

  constructor(private g: () => Igra, private v: Vnos, private z: Prizor, private pr: Predmeti, private od: Odziv) {
    this.koren.name = 'interakcija';
    const geo = new RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2);
    this.obroci = { leva: new Mesh(geo, snovObroca()), desna: new Mesh(geo, snovObroca()) };
    for (const r of ['leva', 'desna'] as const) { this.obroci[r].visible = false; this.obroci[r].renderOrder = 6; this.koren.add(this.obrobe[r].koren, this.obroci[r]); }
  }

  skrij(): void { for (const r of ['leva', 'desna'] as const) { this.obrobe[r].nastavi(null); this.obroci[r].visible = false; this.cilj[r] = null; } this.vrtim = null; }

  /* ---------- tarče ---------- */

  private zberi(): void {
    const g = this.g(), t = this.tarce; t.length = 0; const tk = g.tek; if (!tk) return;
    const dodaj = (kljuc: string, p: Vector3, r: number, koren: Object3D | null, ime: string, x: Partial<Tarca> = {}): void => { t.push({ kljuc, p: p.clone(), r, koren, ime, prednost: 0, ...x }); };
    for (const p of tk.predmeti) {
      const v = this.pr.vidi.get(p.id); if (!v || !v.koren.visible || p.mesto === 'robot') continue;
      if (p.v === 'kos' && g.postajaKosa(p) === 'pecica') { const i = Number(/pecica(\d)/.exec(g.predmet(Number(/:(\d+)/.exec(p.mesto)?.[1] ?? 0))?.mesto ?? '')?.[1] ?? 0); if (!i || !tk.pecice[i - 1]!.odprta) continue; }
      if (p.mesto.startsWith('pekac.pecica') && !tk.pecice[Number(p.mesto.slice(12)) - 1]!.odprta) continue;
      v.koren.getWorldPosition(_v); _v.y += p.v === 'paket' ? 0.12 : p.v === 'skleda' ? 0.07 : 0.025;
      const vr = p.v === 'pekac' || p.v === 'skleda';
      if (p.v === 'pekac') { // pekač primeš za rob; kosi na njem imajo prednost v sredini
        for (const sx of [-0.17, 0.17]) { _w.set(sx, 0.02, 0.0).applyMatrix4(v.koren.matrixWorld); dodaj(`p${p.id}${sx}`, _w, 0.055, v.koren, 'pekač', { primi: (r) => g.vzemi(r, p.id), sprozi: (r) => this.sproziPekac(r, p), prednost: 0.01 }); }
        _w.set(0, 0.02, 0.12).applyMatrix4(v.koren.matrixWorld); dodaj(`p${p.id}s`, _w, 0.05, v.koren, 'pekač', { primi: (r) => g.vzemi(r, p.id), sprozi: (r) => this.sproziPekac(r, p), prednost: 0.01 });
        if (!g.vsebina(p).length) dodaj(`p${p.id}c`, _v, 0.09, v.koren, 'pekač', { primi: (r) => g.vzemi(r, p.id) });
        continue;
      }
      if (p.v === 'skleda' && p.zmes) { dodaj(`zmes`, _v, 0.075, v.koren, 'testo', { primi: (r) => this.povej(r, g.vzemiIzSklede(r)) }); _w.set(0.1, 0.09, 0).applyMatrix4(v.koren.matrixWorld); dodaj(`p${p.id}`, _w, 0.035, v.koren, 'skleda', { primi: (r) => g.vzemi(r, p.id) }); continue; }
      const x: Partial<Tarca> = { primi: (r) => g.vzemi(r, p.id), prednost: p.mesto.startsWith('roka.') ? -0.06 : vr ? 0.02 : 0 }; // predaja iz druge roke ima prednost pred tem, kar leži spodaj
      if (p.v === 'paket') x.sprozi = () => this.sproziPaket(p);
      if (p.ref === 'caj' && korakKosa(p)?.op === 'odstrani') { x.primi = x.sprozi = () => g.delaj(p.id, 'odstrani'); }
      dodaj(`p${p.id}`, _v, p.v === 'kos' && jeVelik(p) ? 0.12 : p.v === 'paket' ? 0.09 : p.ref === 'valjar' ? 0.08 : 0.055, v.koren, p.v, x);
    }
    const vir = (x: Vir): void => { x.koren.getWorldPosition(_v); _v.y += 0.05; const id = x.id; dodaj(`v:${id}`, _v, 0.06, x.koren, id, { primi: (r) => x.vrsta === 'sestavina' ? g.vzemiSestavino(r, id as SestavinaId) : x.vrsta === 'okras' ? g.vzemiOkras(r, id as 'jagoda') : x.vrsta === 'posoda' ? g.vzemiPosodo(r, id as 'skodelica') : g.vzemiEmbalazo(r, id as 'vrecka'), prednost: 0.005 }); };
    this.z.viri.forEach(vir); this.z.nadevi.forEach(vir);
    const nap = (kljuc: string, o: Object3D, ime: string, f: (r: Roka) => Izid, r = 0.06): void => { o.getWorldPosition(_v); dodaj(kljuc, _v, r, o, ime, { primi: f, sprozi: f, prednost: -0.02 }); };
    const n = (ime: string, f: () => Izid) => (r: Roka): Izid => { this.obNapravi?.(ime); return this.povej(r, f()); };
    nap('mesalnik', this.z.mesalnik.rocica, 'ročica', n('mesalnik', () => g.zazeniMesalnik()));
    this.z.pecice.forEach((p, i) => { if (i < g.stPecic()) nap(`pecica${i + 1}`, p.rocaj, 'ročaj', n('pecica', () => g.preklopiPecico((i + 1) as 1)), 0.09); });
    nap('cvrtnik', this.z.cvrtnik.rocaj, 'ročaj', n('cvrtnik', () => g.preklopiCvrtnik())); nap('vafelj', this.z.vafelj.rocaj, 'ročaj', n('vafelj', () => g.preklopiVafelj()));
    nap('blagajna', this.z.blagajna.gumb, 'blagajna', () => { this.obNapravi?.('blagajna'); return this.blagajna(); }, 0.07);
    this.z.stojalo.plosca.getWorldPosition(_v); _v.y -= 0.02; for (const a of [-1, 1]) { _w.copy(_v); _w.z += a * 0.15; dodaj(`stojalo${a}`, _w, 0.05, null, 'stojalo', { prednost: 0.01, primi: (r) => { this.obNapravi?.('stojalo'); this.vrtim = r; this.vrtimKot = this.kotOkoliStojala(this.v[r].p); return { ok: true }; } }); }
    const oz = g.tek!.predmeti.find((p) => p.ref === 'sok' && p.mesto.startsWith('pijace.') && korakKosa(p)?.op === 'nalij');
    if (oz) { this.z.ozemalnik.koren.getWorldPosition(_v); _v.y += 0.1; dodaj('ozemalnik', _v, 0.11, this.z.ozemalnik.koren, 'ožemalnik', { sprozi: (r) => { this.obNapravi?.('ozemalnik'); this.natakam[r] = oz.id; return { ok: true }; } }); }
    if (g.imaRobota()) { this.z.robot.koren.getWorldPosition(_v); _v.y += 0.6; dodaj('robot', _v, 0.2, this.z.robot.koren, 'Drobtinček', { sprozi: (r) => { this.obNapravi?.('robot'); return this.povej(r, g.robotOdnesi()); }, prednost: 0.03 }); }
  }

  /** Najbližja tarča v dosegu; dovoli tudi rahlo zgrešen gib. */
  private najblizja(r: StanjeRoke, kaj: 'primi' | 'sprozi', dodatek = 0.075): Tarca | null {
    let n: Tarca | null = null, naj = Infinity;
    // skozi pult ni mogoče prijeti: dlan globoko pod ploščo nima dosega
    if (r.p.y < this.z.okvirji.pulti.position.y - 0.22 && PLOSCE.some((x) => r.p.x > x.x0 && r.p.x < x.x1 && r.p.z > x.z0 && r.p.z < x.z1)) return null;
    for (const t of this.tarce) { if (!t[kaj]) continue; _w.set(0, -0.01, -0.045).applyQuaternion(r.q).add(r.p); const d = Math.min(t.p.distanceTo(_w), t.p.distanceTo(r.konica) + 0.015) - t.r + t.prednost; if (d < dodatek && d < naj) { naj = d; n = t; } }
    return n;
  }

  /** Drobtinčka pokličeš tudi od daleč: pokaži nanj z žarkom. */
  private zZarkom(r: StanjeRoke): Tarca | null {
    const t = this.tarce.find((x) => x.kljuc === 'robot'); if (!t) return null; _w.copy(t.p).sub(r.zarekP); const d = _w.dot(r.zarekS); if (d < 0.2 || d > 5) return null;
    return _w.addScaledVector(r.zarekS, -d).length() < 0.32 ? t : null;
  }

  /* ---------- glavni korak ---------- */

  /** @param aktivno false, kadar je odprt meni: takrat roke ne upravljajo sveta */
  posodobi(dt: number, t: number, aktivno: boolean): void {
    this.t = t; const g = this.g(); if (this.gumbZapora > 0) this.gumbZapora -= dt;
    if (!g.tek || g.tek.koncan || !aktivno || g.premor) { this.skrij(); return; }
    this.zberi();
    for (const r of this.v.roke) {
      const s = r.stran, drzi = g.vRoki(s);
      if (!r.veljavna) { this.obrobe[s].nastavi(null); this.obroci[s].visible = false; this.cilj[s] = null; this.izgubljena[s] += dt; if (drzi && this.izgubljena[s] > 0.5) g.varnoOdlozi(s); if (this.vrtim === s) this.vrtim = null; continue; }
      this.izgubljena[s] = 0;
      // stranski gumb je bil spuščen, ko je bil odprt meni ali je bil signal izgubljen
      if (drzi && !r.prijem && !r.prijemSpust) { g.varnoOdlozi(s); continue; }
      this.pritiskBlagajne(r);
      if (this.vrtim === s) { if (r.prijem) { const k = this.kotOkoliStojala(r.p); let d = k - this.vrtimKot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.z.stojalo.kot += d; this.vrtimKot = k; } else this.vrtim = null; continue; }
      if (drzi) this.polna(r, drzi, dt); else this.prazna(r, dt);
      this.natocaj(r, dt);
    }
  }

  private prazna(r: StanjeRoke, dt: number): void {
    const s = r.stran, c = this.najblizja(r, 'primi') ?? this.najblizja(r, 'sprozi') ?? this.zZarkom(r); this.cilj[s] = c; this.obrobe[s].nastavi(c?.koren ?? null); this.obroci[s].visible = false;
    if (r.prijemPritisk) {
      const x = this.najblizja(r, 'primi', 0.095);
      if (x) { const i = x.primi!(s); if (i.ok) { this.od.tresljaj(s, 0.35, 30); if (this.g().vRoki(s)) this.od.zvok('prijem', r.p); } else this.zavrni(r, i); this.zberi(); }
    } else if (r.sprozilecPritisk) {
      const x = this.najblizja(r, 'sprozi', 0.1) ?? this.zZarkom(r); if (x) { const i = x.sprozi!(s); if (i.ok) this.od.tresljaj(s, 0.3, 25); else if (x.kljuc !== 'blagajna') this.zavrni(r, i); this.zberi(); }
    }
    this.gola(r, dt);
  }

  private polna(r: StanjeRoke, p: Predmet, dt: number): void {
    const s = r.stran, g = this.g(); this.cilj[s] = null; this.obrobe[s].nastavi(null);
    const vk = this.pr.vidi.get(p.id); if (vk) vk.koren.getWorldPosition(_k); else _k.copy(r.p);
    const mesto = p.v === 'sestavina' || p.v === 'okras' ? this.ciljSestavine(p, r, _k) : this.najMesto(p, _k);
    this.pokaziObroc(s, mesto?.p ?? null, mesto?.r ?? 0.06);
    if (r.prijemSpust) { this.odlozi(r, p, mesto, _k.clone()); return; }
    if (r.sprozilecPritisk) this.sprozilecZPredmetom(r, p, mesto);
    if (!g.vRoki(s)) return;
    if (p.v === 'orodje') this.orodje(r, p, dt); else if (p.v === 'sestavina') this.sestavina(r, p, dt);
  }

  /* ---------- odlaganje ---------- */

  private svetMesta(id: string, ven: Vector3): Vector3 {
    const vp = /^(pekac|paket):(\d+)\/(\d+)$/.exec(id);
    if (vp) { const v = this.pr.vidi.get(Number(vp[2])); if (!v) return ven.set(0, -9, 0); const i = Number(vp[3]); if (vp[1] === 'paket') return ven.set(0, 0.16, 0).applyMatrix4(v.koren.matrixWorld); return ven.set(((i % 3) - 1) * 0.11, 0.02, i < 3 ? -0.06 : 0.06).applyMatrix4(v.koren.matrixWorld); }
    const m = mesta.find((x) => x.id === id)!; return this.z.okvirji.svet(m.postaja, m.na, ven);
  }
  /** Najbližje veljavno mesto za predmet v dosegu. */
  private najMesto(p: Predmet, poz: Vector3): { id: string; p: Vector3; r: number } | null {
    const g = this.g(), doseg = p.v === 'pekac' ? 0.3 : p.v === 'skleda' ? 0.24 : p.v === 'paket' ? 0.24 : jeVelik(p) ? 0.3 : 0.15;
    if (p.v === 'orodje') return null;
    let naj = doseg, id: string | null = null; const cp = new Vector3();
    const poskusi = (m: string, dod = 0): void => { this.svetMesta(m, _v); const d = Math.hypot(_v.x - poz.x, _v.z - poz.z, (_v.y - poz.y) * (poz.y > _v.y ? 0.45 : 1)) + dod; if (d < naj && g.lahkoNa(p, m).ok && !g.na(m)) { naj = d; id = m; cp.copy(_v); } };
    for (const m of mesta) { if (p.v === 'pekac' ? !m.id.startsWith('pekac.') : p.v === 'skleda' ? !m.id.startsWith('skleda.') : p.v === 'paket' ? !m.id.startsWith('paket.') : /^(pekac|skleda|paket)\./.test(m.id)) continue; poskusi(m.id); }
    if (p.v === 'kos') for (const x of g.tek!.predmeti) if ((x.v === 'pekac' || (x.v === 'paket' && x.odprt)) && !x.mesto.startsWith('roka') && x.mesto !== 'robot') for (let i = 0; i < 6; i++) poskusi(`${x.v}:${x.id}/${i}`, x.v === 'paket' ? -0.03 : 0);
    return id ? { id, p: cp, r: p.v === 'pekac' ? 0.15 : p.v === 'skleda' || p.v === 'paket' ? 0.1 : jeVelik(p) ? 0.13 : 0.055 } : null;
  }
  private ciljSestavine(p: Predmet, r: StanjeRoke, poz: Vector3): { id: string; p: Vector3; r: number } | null {
    const g = this.g(), blizu = (o: Object3D, d: number, dy = 0): boolean => { o.getWorldPosition(_v); _v.y += dy; return Math.hypot(_v.x - poz.x, _v.z - poz.z) < d && poz.y > _v.y - 0.08 && poz.y < _v.y + 0.4; };
    if (p.v === 'sestavina') {
      const sv = this.pr.vidi.get(g.skleda.id); if (sv && !g.skleda.mesto.startsWith(`roka.${r.stran}`) && blizu(sv.koren, 0.17, 0.08)) return { id: 'skleda', p: _v.clone(), r: 0.1 };
      if (p.ref === 'pomaranca') { const s = g.tek!.predmeti.find((x) => x.ref === 'sok' && x.mesto.startsWith('pijace.') && korakKosa(x)?.op === 'stisni'); if (s && blizu(this.z.ozemalnik.koren, 0.16, 0.1)) return { id: `kos:${s.id}`, p: _v.clone(), r: 0.07 }; }
    }
    let naj = 0.17, n: { id: string; p: Vector3; r: number } | null = null;
    for (const x of g.tek!.predmeti) {
      if (x.v !== 'kos' || x.mesto.startsWith('roka')) continue; const k = korakKosa(x);
      const ok = p.v === 'okras' ? x.ref === 'torta' && x.mesto === 'stojalo.0' : (k?.sestavina === p.ref && g.postajaKosa(x) === k.postaja) || (p.ref === 'limona' && x.ref === 'caj' && jeKoncan(x));
      if (!ok) continue; const v = this.pr.vidi.get(x.id); if (!v) continue; v.koren.getWorldPosition(_v); _v.y += 0.03;
      const d = Math.hypot(_v.x - poz.x, _v.z - poz.z) - (jeVelik(x) || x.ref === 'torta' ? 0.09 : 0); if (d < naj && poz.y < _v.y + 0.4) { naj = d; n = { id: `kos:${x.id}`, p: _v.clone(), r: jeVelik(x) ? 0.14 : x.ref === 'torta' ? 0.1 : 0.06 }; }
    }
    return n;
  }

  private odlozi(r: StanjeRoke, p: Predmet, m: { id: string; p: Vector3 } | null, poz: Vector3): void {
    const s = r.stran, g = this.g(); this.obroci[s].visible = false;
    if (p.v === 'orodje') { g.varnoOdlozi(s); this.od.zvok('odlozi', poz, 0.7); return; }
    // koš
    for (const k of KOSI) { const dk = Math.hypot(k.x - poz.x, k.z - poz.z); if (dk < 0.19 && !(m && Math.hypot(m.p.x - poz.x, m.p.z - poz.z) < dk) && poz.y > this.z.okvirji.pulti.position.y - 0.25) { const i = g.vKos(s); if (i.ok) { this.od.zvok('kos', poz); this.od.tresljaj(s, 0.3, 40); } if (g.vRoki(s)) g.varnoOdlozi(s); return; } }
    if (p.v === 'sestavina' || p.v === 'okras') {
      if (m) {
        const i = m.id === 'skleda' ? g.dodajVSkledo(s) : p.v === 'okras' ? this.okrasPolozi(s, Number(m.id.slice(4)), p.ref as VrstaOkrasa, poz) : g.uporabiSestavino(s, Number(m.id.slice(4)));
        if (i.ok) { this.od.tresljaj(s, 0.25, 25); if (m.id !== 'skleda') this.od.zvok('sestavina', poz); if (g.vRoki(s)) g.varnoOdlozi(s); return; } this.zavrni(r, i);
      }
      // nazaj v posodo ali na tla
      if (this.nadPultom(poz)) g.varnoOdlozi(s); else g.spusti(s, [poz.x, 0, poz.z]); return;
    }
    if (m) { const i = g.poloti(s, m.id); if (i.ok) { if (m.id.startsWith('ponev.')) this.obNapravi?.('ponev'); this.od.zvok('odlozi', poz); this.od.tresljaj(s, 0.2, 20); return; } this.zavrni(r, i); }
    // nad pultom ga nežno odloži na najbližje primerno mesto iste postaje
    if (this.nadPultom(poz)) { const b = this.vPblizini(p, poz); if (b) { const i = g.poloti(s, b); if (i.ok) { this.od.zvok('odlozi', poz); return; } } this.razlogMesta(r, p, poz); }
    g.spusti(s, [Math.max(-3.8, Math.min(3.8, poz.x)), 0, Math.max(-3.4, Math.min(2.2, poz.z))]);
  }
  private nadPultom(p: Vector3): boolean { const h = this.z.okvirji.pulti.position.y; return p.y > h - 0.06 && p.y < h + 0.8 && PLOSCE.some((x) => p.x > x.x0 - 0.06 && p.x < x.x1 + 0.06 && p.z > x.z0 - 0.1 && p.z < x.z1 + 0.1); }
  private vPblizini(p: Predmet, poz: Vector3): string | null { let naj = 0.5, id: string | null = null; const g = this.g(); const kand = mesta.map((m) => m.id); if (p.v === 'kos') for (const x of g.tek!.predmeti) if (x.v === 'pekac' && x.mesto.startsWith('pekac.')) for (let i = 0; i < 6; i++) kand.push(`pekac:${x.id}/${i}`); for (const m of kand) { this.svetMesta(m, _v); const d = _v.distanceTo(poz); if (d < naj && !g.na(m) && g.lahkoNa(p, m).ok) { naj = d; id = m; } } return id; }
  /** Pove, zakaj predmet ne gre na najbližje mesto. */
  private razlogMesta(r: StanjeRoke, p: Predmet, poz: Vector3): void { let naj = 0.25, b = ''; const g = this.g(); for (const m of mesta) { this.svetMesta(m.id, _v); const d = _v.distanceTo(poz); if (d < naj) { const i = g.lahkoNa(p, m.id); if (!i.ok) { naj = d; b = i.razlog!; } } } if (b) this.povejBesedilo(r, b); }

  private pokaziObroc(s: Roka, p: Vector3 | null, r: number): void { const o = this.obroci[s]; o.visible = !!p; if (p) { o.position.set(p.x, p.y + 0.006, p.z); const k = r * (1 + Math.sin(this.t * 7) * 0.06); o.scale.set(k, 1, k); } }

  /* ---------- sprožilec s predmetom ---------- */

  private sprozilecZPredmetom(r: StanjeRoke, p: Predmet, m: { id: string } | null): void {
    const g = this.g();
    if (p.v === 'pekac') { this.sproziPekac(r.stran, p); return; }
    if (p.v === 'paket') { if (m && g.poloti(r.stran, m.id).ok) this.sproziPaket(p); return; }
    // z zasedeno roko še vedno zaženeš napravo pred sabo
    const x = this.najblizja(r, 'sprozi', 0.03); if (x && /^(mesalnik|pecica|cvrtnik|vafelj|blagajna)/.test(x.kljuc)) { const i = x.sprozi!(r.stran); if (i.ok) this.od.tresljaj(r.stran, 0.3, 25); }
  }
  /** Sprožilec na pekaču ob vitrini: končane izdelke zloži na police. */
  private sproziPekac(s: Roka, p: Predmet): Izid {
    const g = this.g(), v = this.pr.vidi.get(p.id); if (!v) return { ok: false }; v.koren.getWorldPosition(_v); this.z.okvirji.svet('vitrina', [0, 0, 0], _w);
    if (_v.distanceTo(_w) > 1.1 || (p.mesto.startsWith('pekac.') && p.mesto !== 'pekac.vitrina')) return { ok: false, razlog: 'Pekač odnesi k vitrini.' };
    const i = g.zloziVVitrino(p.id); if (i.zlozenih) { this.od.zvok('odlozi', _v); this.od.tresljaj(s, 0.3, 40); }
    const e: Izid = i.zlozenih ? { ok: true } : { ok: false, razlog: i.ostalo ? 'Vitrina je polna.' : 'Na pekaču ni končanih izdelkov.' }; if (i.ostalo) this.povejBesedilo(this.v[s], 'Vitrina je polna.'); return e;
  }
  private sproziPaket(p: Predmet): Izid {
    const g = this.g(); if (!p.odprt) return g.preklopiPaket(p.id);
    // v odprt paket spravi, kar je na pladnju in še sodi noter; več paketov: vsakemu enak delež
    const n = g.gostPriPultu()?.narocilo, naPladnju = g.ponudba().odprto.filter((x) => !jePijaca(x.ref as IzdelekId)).length;
    if (naPladnju && !(n && n.paketov > 1)) return g.zapakiraj(p.id);
    if (naPladnju && n) { const praznih = Math.max(1, n.paketov - g.ponudba().paketi.filter((x) => x.vsebina.length && x.paket.id !== p.id).length); return g.zapakiraj(p.id, Math.max(1, Math.ceil(naPladnju / praznih))); }
    return g.preklopiPaket(p.id);
  }

  /* ---------- blagajna ---------- */

  private blagajna(): Izid {
    if (this.gumbZapora > 0) return { ok: false }; this.gumbZapora = 0.45; this.z.blagajna.pritisk = 1; setTimeout(() => { this.z.blagajna.pritisk = 0; }, 160);
    this.z.blagajna.gumb.getWorldPosition(_v); this.od.zvok('gumb', _v); return this.g().placaj();
  }
  /** Gumb lahko pritisneš tudi samo z dlanjo ali kazalcem. */
  private pritiskBlagajne(r: StanjeRoke): void {
    this.z.blagajna.gumb.getWorldPosition(_v); const noter = r.konica.distanceTo(_v) < 0.06 || r.p.distanceTo(_v) < 0.055;
    if (noter && !this.poke[r.stran] && r.hitrost.y < -0.05 && !this.g().vRoki(r.stran)) { if (this.blagajna().ok) this.od.tresljaj(r.stran, 0.6, 60); else this.od.tresljaj(r.stran, 0.3, 30); }
    this.poke[r.stran] = noter;
  }

  /* ---------- kretnje ---------- */

  private kretnja(s: Roka, id: number): Kretnja { const m = this.kretnje[s]; let k = m.get(id); if (!k) { if (m.size > 40) m.clear(); k = new Kretnja(); m.set(id, k); } return k; }
  private polmer(p: Predmet): number { return p.v === 'kos' && jeVelik(p) ? 0.2 : p.ref === 'torta' ? 0.11 : /^(kruh|pica|pita|burek)$/.test(p.ref) ? 0.085 : 0.065; }

  /** Kretnja z golo dlanjo nad kosom, ki čaka na tako opravilo. */
  private gola(r: StanjeRoke, dt: number): void { for (const p of this.g().tek!.predmeti) { const k = korakKosa(p); if (!k || k.orodje || k.sestavina || k.op === 'peci' || k.op === 'okrasi' || k.op === 'odstrani' || (k.op === 'nalij')) continue; if (this.g().postajaKosa(p) !== k.postaja) continue; _l.set(0, -0.03, -0.06).applyQuaternion(r.q).add(r.p); if (this.delaj(r, p, _l, dt, 0)) break; } }
  private orodje(r: StanjeRoke, o: Predmet, dt: number): void {
    const g = this.g(), id = o.ref as OrodjeId, kon = konicaOrodja(id), v = this.pr.vidi.get(o.id)!; v.koren.updateWorldMatrix(true, false); _l.set(...kon).applyMatrix4(v.koren.matrixWorld);
    if (id === 'valjar') v.koren.getWorldPosition(_l);
    if (id === 'kremavrecka' || id === 'posipalnik') { this.okrasuj(r, o, _l.clone(), dt); return; }
    let najP: Predmet | null = null, naj = Infinity;
    for (const p of g.tek!.predmeti) {
      const k = korakKosa(p), sendvic = id === 'noz' && p.ref === 'zemlja' && jeKoncan(p) && p.mesto.startsWith('deska.') && g.odklenjeni().includes('sendvic');
      if (!sendvic && (!k || k.orodje !== id || g.postajaKosa(p) !== k.postaja)) continue;
      const w = this.pr.vidi.get(p.id); if (!w) continue; w.koren.getWorldPosition(_w); const d = _w.distanceTo(_l); if (d < naj) { naj = d; najP = p; }
    }
    if (najP) this.delaj(r, najP, _l, dt, 0, korakKosa(najP) ? undefined : 'zarezi');
    // napačno orodje: nežna razlaga, ko igralec z njim vztraja nad kosom
    else if (r.sprozilecPritisk) for (const p of g.tek!.predmeti) { const k = korakKosa(p), w = this.pr.vidi.get(p.id); if (k && w && w.koren.getWorldPosition(_w).distanceTo(_l) < 0.16) { this.povejBesedilo(r, k.opis); break; } }
  }
  private sestavina(r: StanjeRoke, s: Predmet, dt: number): void {
    const g = this.g(), v = this.pr.vidi.get(s.id)!; v.koren.getWorldPosition(_l); const nagib = Math.acos(Math.max(-1, Math.min(1, _v.set(0, 1, 0).applyQuaternion(r.q).y)));
    for (const p of g.tek!.predmeti) {
      const k = korakKosa(p); if (!k || k.sestavina !== s.ref || (k.op !== 'namazi' && k.op !== 'nalij') || g.postajaKosa(p) !== k.postaja) continue;
      if (this.delaj(r, p, _l, dt, nagib, undefined, s)) return;
    }
  }
  private delaj(r: StanjeRoke, p: Predmet, tocka: Vector3, dt: number, nagib: number, op = korakKosa(p)?.op, sest?: Predmet): boolean {
    const g = this.g(), k = korakKosa(p), v = this.pr.vidi.get(p.id); if (!op || !v) return false; v.koren.getWorldPosition(_w); _w.y += Math.max(0.015, Math.min(0.09, v.vis * 0.75)); // delovna točka je tik pod vrhom kosa
    const e = this.kretnja(r.stran, p.id).posodobi(op, { x: tocka.x, y: tocka.y, z: tocka.z, kx: _w.x, ky: _w.y, kz: _w.z, r: this.polmer(p), sprozilec: r.sprozilec, dt, nagib }); if (e <= 0) return false;
    const prej = `${p.korak}`, na = _w.clone();
    const i = sest ? g.uporabiSestavino(r.stran, p.id, e) : g.delaj(p.id, op, k?.orodje ? { orodje: k.orodje } : op === 'zarezi' ? { orodje: 'noz' } : {}, e);
    if (i.ok) { this.zvokDela(op, na, r.stran); if (`${g.predmet(p.id)?.korak}` !== prej) this.od.tresljaj(r.stran, 0.5, 45); }
    return i.ok;
  }
  private zvokDela(op: string, na: Vector3, s: Roka): void {
    const z = ({ gneti: 'gneti', oblikuj: 'oblikuj', zarezi: 'rez', razdeli: 'rez', narezi: 'rez', izrezi: 'rez', razvaljaj: 'valjar', namazi: 'namazi', zvij: 'zvij', polz: 'zvij', vrv: 'oblikuj', prekrizaj: 'zvij', raztegni: 'gneti', napolni: 'napolni', posuj: 'posip', obrni: 'obrni', prepogni: 'zvij', nalij: 'tekocina', mesaj: 'tekocina', odstrani: 'sestavina', stisni: 'stisni', pokrij: 'odlozi', zavij: 'pakiranje' } as Record<string, Ucinek>)[op]; if (!z) return;
    const zad = this.zadnjiZvok.get(z) ?? -9; if (this.t - zad < 0.17) return; this.zadnjiZvok.set(z, this.t); this.od.zvok(z, na, 0.8); this.od.tresljaj(s, 0.12, 15);
    if (/gneti|oblikuj|razvaljaj|razdeli|vrv/.test(op)) this.od.delci('moka', na, 0.35);
  }

  /* ---------- okraševanje ---------- */

  private naTorti(p: Vector3): { id: number; kot: number; r: number; visina: number } | null {
    const t = this.g().na('stojalo.0'); if (t?.ref !== 'torta') return null; this.z.stojalo.plosca.updateWorldMatrix(true, false); _w.copy(p); this.z.stojalo.plosca.worldToLocal(_w);
    return { id: t.id, kot: Math.atan2(_w.x, _w.z), r: Math.hypot(_w.x, _w.z) / TORTA_R, visina: _w.y };
  }
  private okrasPolozi(s: Roka, id: number, v: VrstaOkrasa, poz: Vector3): Izid { const n = this.naTorti(poz); return n ? this.g().okrasi(id, { v, kot: n.kot, r: Math.min(0.92, n.r) }, s) : { ok: false, razlog: 'Torto postavi na vrtljivo stojalo.' }; }
  private okrasuj(r: StanjeRoke, o: Predmet, konica: Vector3, dt: number): void {
    const n = this.naTorti(konica), k = this.krema[r.stran]; k.t += dt; if (!n) { if (r.sprozilecPritisk) this.povejBesedilo(r, 'Biskvit postavi na vrtljivo stojalo.'); return; }
    const krema = o.ref === 'kremavrecka', blizu = krema ? n.r < 1.08 && n.visina < 0.15 && n.visina > 0.02 : n.r < 1.2 && n.visina < 0.35; if (!blizu) return;
    const strese = !krema && r.hitrost.length() > 0.35; if (!r.sprozilec && !strese) { k.p.set(9, 9, 9); return; }
    // krema sledi poti konice: nova vrtnica vsakih ~2,2 cm (v okviru torte, zato deluje tudi vrtenje podstavka)
    _v.set(n.r * Math.cos(n.kot), 0, n.r * Math.sin(n.kot)); if (krema ? _v.distanceTo(k.p) < 0.24 : k.t < 0.13) return; k.t = 0; k.p.copy(_v);
    const i = this.g().okrasi(n.id, krema ? { v: 'krema', kot: n.kot, r: Math.min(0.9, n.r), b: (o.barva ?? 'vanilija') as BarvaKreme } : { v: 'posip', kot: n.kot + (Math.random() - 0.5) * 0.5, r: Math.min(0.85, n.r * (0.7 + Math.random() * 0.5)) });
    if (i.ok) { this.od.zvok(krema ? 'namazi' : 'posip', konica, 0.6); this.od.tresljaj(r.stran, 0.15, 18); } else if (r.sprozilecPritisk || this.t - this.zadnjeSporocilo > 3) this.zavrni(r, i);
  }
  private kotOkoliStojala(p: Vector3): number { this.z.stojalo.koren.getWorldPosition(_w); return -Math.atan2(p.z - _w.z, p.x - _w.x); }
  /** Razveljavi zadnji okras ali zadnjo sestavino v skledi (tipka B ali gumb ob postaji). */
  razveljavi(postaja: string): Izid { const g = this.g(), t = g.na('stojalo.0'); return postaja === 'okras' && t ? g.razveljaviOkras(t.id) : g.odvzemiZadnjo(); }

  private natocaj(r: StanjeRoke, dt: number): void {
    const id = this.natakam[r.stran]; this.z.ozemalnik.stiska = this.natakam.leva !== null || this.natakam.desna !== null; if (id === null) return; const g = this.g();
    if (r.sprozilec) { if (g.natoci(id, dt * 0.55).ok) this.zvokDela('nalij', this.z.ozemalnik.koren.getWorldPosition(_w), r.stran); else this.natakam[r.stran] = null; }
    else { this.natakam[r.stran] = null; const i = g.koncajNatakanje(id); if (!i.ok) this.zavrni(r, i); }
  }

  /* ---------- sporočila ---------- */

  private povej(r: Roka, i: Izid): Izid { if (!i.ok) this.zavrni(this.v[r], i); return i.ok ? i : { ok: false }; }
  private zavrni(r: StanjeRoke, i: Izid): void { if (i.razlog) { this.povejBesedilo(r, i.razlog); this.od.zvok('napaka', r.p, 0.5); } }
  private povejBesedilo(r: StanjeRoke, b: string): void { if (this.t - this.zadnjeSporocilo < 0.6) return; this.zadnjeSporocilo = this.t; this.od.sporocilo(zacetnica(b), r.p); }
}
