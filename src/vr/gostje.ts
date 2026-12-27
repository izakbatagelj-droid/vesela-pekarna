import { Group, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Vector3, type Object3D } from 'three';
import type { Igra } from '../core/igra';
import { primerjaj, zelje } from '../core/narocila';
import { kolicina, PAKETI, steto, zacetnica } from '../core/slovnica';
import type { Gost } from '../core/stanje';
import type { IzdelekId } from '../core/tipi';
import { VRATA, VRSTA } from '../data/postavitev';
import { STRANKE } from '../data/stranke';
import { embalaza, kos } from '../view/hrana';
import { RECEPTI } from '../data/recepti';
import { snovSence } from '../view/kit/snovi';
import { Lik } from '../view/liki';
import { Oblacek, type Ikone } from '../view/vmesnik';

interface Vid { lik: Lik; pot: Vector3[]; yaw: number; mesto: number; odhaja: boolean; nosi: Object3D | null; govoriDo: number; dosegel: boolean; dalec: boolean }
const _v = new Vector3(), _d = new Vector3(), _m = new Matrix4(), _q = new Quaternion(), Y = new Vector3(0, 1, 0);
/** Gost, ki je dlje od igralca, dobi poenostavljeno mrežo; razmik preprečuje utripanje na meji. */
const DALEC = 2, BLIZU = 1.85;
const PLADENJ = new Vector3(0, 0.95, -0.5);
const ZUNAJ = new Vector3(VRATA.x, 0, VRATA.z - 1.6), PRAG = new Vector3(VRATA.x, 0, VRATA.z + 0.45);

/** Gostje: hoja skozi vrata, vrsta brez prekrivanja, mimika, oblačka z naročilom in govorom. */
export class Gostje {
  readonly koren = new Group();
  readonly vidi = new Map<number, Vid>();
  readonly narocilo = new Oblacek('desno'); readonly govor = new Oblacek('levo');
  private kljuc = ''; private govorec = -1; private govorDo = 0; private cas = 0;
  vrataOdprta = 0;
  /** Zadnji izrečeni stavek (za preizkuse in razvojni prikaz). */
  zadnjiStavek = '';
  private bazen = new Map<string, Lik>();
  /** Stične sence vseh gostov v enem klicu. */
  private sence = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), snovSence(), 16);
  private doOsvezitve = 0; private pladenjPoln = false; private oblacekGosta = -1;

  constructor(private ikone: () => Ikone, private glava: () => Vector3) { this.koren.name = 'gostje'; this.sence.name = 'sence gostov'; this.sence.frustumCulled = false; this.sence.renderOrder = 1; this.sence.count = 0; this.sence.visible = false; this.koren.add(this.sence, this.narocilo.koren, this.govor.koren); this.narocilo.koren.visible = this.govor.koren.visible = false; }

  ponastavi(): void { for (const [id, v] of this.vidi) this.odstrani(id, v); this.sence.visible = false; this.kljuc = ''; this.govorDo = 0; this.narocilo.koren.visible = this.govor.koren.visible = false; }
  private odstrani(id: number, v: Vid): void { v.lik.koren.removeFromParent(); v.nosi?.removeFromParent(); this.bazen.set(v.lik.id, v.lik); this.vidi.delete(id); }

  /** Vir gibanja ust; nastavi ga aplikacija, ker pozna zvok. */
  usta: (lik: string, na: Vector3) => { odprto: number; okroglo: number } | null = () => null;
  obVstopu: (lik: string) => void = () => undefined;
  /** Glava gosta pri pultu, če je že prišel. */
  glavaPriPultu(g: Igra, v: Vector3): Vector3 | null { const x = g.gostPriPultu(), k = x && this.vidi.get(x.id); return k?.dosegel ? v.copy(k.lik.koren.position).setY(k.lik.visina * 0.85) : null; }

  reci(gost: number, besedilo: string, t = this.cas, trajanje = 0): void {
    const v = this.vidi.get(gost); if (!v) return; const s = STRANKE[v.lik.id]; this.zadnjiStavek = besedilo;
    this.govor.nastaviGovor({ ime: s.ime, stavek: besedilo }); this.govorec = gost; this.govorDo = t + Math.max(2.4 + besedilo.length * 0.055, trajanje + 1.2); if (!trajanje) v.lik.govori(Math.min(3.2, besedilo.length * 0.06));
  }

  /** Ob škatlah na pragu gredo gostje po drugi strani vrat. */
  private mimo = 0;
  private pot(v: Vid, k: number): void {
    const c = VRSTA[k]!; v.mesto = k; v.yaw = c.yaw; const p = v.lik.koren.position; v.pot.length = 0;
    if (p.z < VRATA.z + 0.3) { v.pot.push(PRAG.clone().setX(PRAG.x + this.mimo)); if (k >= 3) v.pot.push(new Vector3(1.4, 0, -3.15)); }
    v.pot.push(new Vector3(c.x, 0, c.z)); v.dosegel = false;
  }
  private odhod(v: Vid): void {
    v.odhaja = true; const p = v.lik.koren.position; v.pot.length = 0;
    if (p.x < 1.4) { if (p.z > -1.8) v.pot.push(new Vector3(1.3, 0, -1.25), new Vector3(2.15, 0, -1.7)); else v.pot.push(new Vector3(Math.min(p.x, 0.4), 0, -3.15), new Vector3(1.6, 0, -3.15)); }
    v.pot.push(new Vector3(VRATA.x - 0.1 + this.mimo * 1.3, 0, VRATA.z + 0.5), ZUNAJ.clone().setX(ZUNAJ.x + this.mimo));
  }

  posodobi(g: Igra, dt: number, t: number): void {
    this.cas = t; this.mimo = g.kombiPredVrati ? 0.26 : 0; const tek = g.tek; if (!tek) { if (this.vidi.size) this.ponastavi(); return; }
    this.doOsvezitve -= dt; const osvezi = this.doOsvezitve <= 0; if (osvezi) { this.doOsvezitve = 0.1; this.pladenjPoln = tek.predmeti.some((p) => p.mesto.startsWith('prodaja.')); }
    for (const x of tek.gostje) {
      let v = this.vidi.get(x.id);
      if (!v) {
        const lik = this.bazen.get(x.kdo) ?? new Lik(x.kdo); this.bazen.delete(x.kdo);
        const k = tek.gostje.indexOf(x); lik.koren.position.copy(ZUNAJ).add(_v.set(this.mimo || (k % 2) * 0.5 - 0.25, 0, -k * 0.35)); lik.koren.rotation.y = 0; lik.spusti(); lik.senca.visible = false; this.koren.add(lik.koren);
        v = { lik, pot: [], yaw: 0, mesto: -2, odhaja: false, nosi: null, govoriDo: 0, dosegel: false, dalec: false }; lik.dalec = false; this.vidi.set(x.id, v); this.obVstopu(x.kdo);
        if (x.stanje === 'caka') { const c = VRSTA[Math.max(0, x.mesto)]!; lik.koren.position.set(c.x, 0, c.z); v.mesto = x.mesto; v.yaw = c.yaw; v.dosegel = true; } // obnova sredi dneva
      }
      if (x.stanje === 'odhaja') { if (!v.odhaja) { this.odhod(v); this.primiPaket(v, x); } } else if (x.mesto >= 0 && x.mesto !== v.mesto) this.pot(v, x.mesto);
      this.mimika(v, x, g);
    }
    this.vrataOdprta = 0; let n = 0; const gl = this.glava();
    for (const [id, v] of this.vidi) {
      const x = tek.gostje.find((y) => y.id === id); if (!x && !v.odhaja) this.odhod(v);
      this.hodi(v, dt); v.lik.usta = this.usta(v.lik.id, v.lik.koren.position); v.lik.posodobi(dt, t);
      const p = v.lik.koren.position; if (Math.abs(p.z - VRATA.z) < 0.95 && Math.abs(p.x - VRATA.x) < 0.8) this.vrataOdprta = 1;
      const r = Math.hypot(p.x - gl.x, p.z - gl.z), d = v.dalec ? r > BLIZU : r > DALEC; if (d !== v.dalec) { v.dalec = d; v.lik.dalec = d; }
      if (n < 16) this.sence.setMatrixAt(n++, _m.compose(_v.set(p.x, p.y + 0.004, p.z), _q.setFromAxisAngle(Y, v.lik.koren.rotation.y), v.lik.senca.scale));
      if (v.odhaja && !v.pot.length) { this.odstrani(id, v); n--; }
    }
    this.sence.count = n; this.sence.visible = n > 0; this.sence.instanceMatrix.needsUpdate = true;
    this.oblacka(g, t, dt, osvezi);
  }

  private primiPaket(v: Vid, x: Gost): void {
    if (!x.nosi) return;
    const i = x.nosi.izdelek; v.nosi = x.nosi.embalaza !== 'brez' ? embalaza(x.nosi.embalaza, false) : kos({ izdelek: i, korak: RECEPTI[i].koraki.length, napredek: 0, pecenost: 1, ...(i === 'torta' ? { okrasi: [] } : {}) });
    if (x.nosi.embalaza !== 'brez') v.nosi.position.y = -0.1; v.lik.dlan.add(v.nosi); v.lik.primi(); if (x.zadovoljen) v.lik.praznuj();
  }
  private mimika(v: Vid, x: Gost, g: Igra): void {
    const d = x.najvec > 1 ? x.potrpljenje / x.najvec : 1;
    if (x.stanje === 'odhaja') v.lik.izraz(x.zadovoljen ? 'vesel' : 'zaskrbljen');
    else if (x.stanje === 'poskusa') v.lik.izraz('jé');
    else if (g.mirno) v.lik.izraz('nasmeh'); else v.lik.izraz(d > 0.45 ? 'nasmeh' : d > 0.22 ? 'razmislja' : 'zaskrbljen');
    if (v.odhaja) v.lik.poglej(null);
    else if (x.mesto === 0 && this.cas % 5 < 1.6 && this.pladenjPoln) v.lik.poglej(PLADENJ); // vmes pogleda, kaj je na pladnju
    else v.lik.poglej(this.glava());
  }
  private hodi(v: Vid, dt: number): void {
    const c = v.pot[0], k = v.lik.koren; let yaw = v.yaw;
    if (c) {
      _d.copy(c).sub(k.position); _d.y = 0; const r = _d.length(), h = (v.odhaja ? 1.7 : 1.9) * dt;
      // počaka, če je pred njim drug gost, da se nihče ne prekriva
      let zavora = 1; for (const o of this.vidi.values()) if (o !== v) { _v.copy(o.lik.koren.position).sub(k.position); const q = _v.length(); if (q < 0.55 && q > 1e-3 && _v.dot(_d) / (q * r + 1e-6) > 0.55 && (o.pot.length === 0 || o.lik.koren.id < k.id)) zavora = v.odhaja || v.pot.length > 1 ? 0.35 : 0.6; }
      if (r <= h) { k.position.copy(c); v.pot.shift(); if (!v.pot.length && !v.odhaja) { v.dosegel = true; if (v.mesto === 0) v.lik.pozdravi(); } } else k.position.addScaledVector(_d, (h * zavora) / r);
      yaw = Math.atan2(_d.x, _d.z); v.lik.hodi += (zavora - v.lik.hodi) * Math.min(1, dt * 8);
    } else v.lik.hodi += (0 - v.lik.hodi) * Math.min(1, dt * 8);
    let dy = yaw - k.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); k.rotation.y += dy * Math.min(1, dt * 7);
  }

  private oblacka(g: Igra, t: number, dt: number, osvezi: boolean): void {
    const x = g.gostPriPultu(), v = x && this.vidi.get(x.id);
    if (x && v?.dosegel) {
      if (osvezi || x.id !== this.oblacekGosta) { this.oblacekGosta = x.id; this.vsebinaOblacka(g, x); }
      this.postavi(this.narocilo, v, -1); this.narocilo.koren.visible = true;
    } else { this.narocilo.koren.visible = false; this.oblacekGosta = -1; if (!x) this.kljuc = ''; }
    const s = this.vidi.get(this.govorec); this.govor.koren.visible = !!s && t < this.govorDo; if (this.govor.koren.visible) this.postavi(this.govor, s!, 1);
    this.narocilo.posodobi(dt); this.govor.posodobi(dt);
  }
  /** Oblaček naročila prerišemo le ob spremembi; primerjava s ponudbo teče desetkrat na sekundo. */
  private vsebinaOblacka(g: Igra, x: Gost): void {
    const n = x.narocilo!, pon = g.ponudba(), vsi = [...pon.odprto, ...pon.paketi.flatMap((q) => q.vsebina)], raz = primerjaj(n, pon);
    const manjka = (i: IzdelekId): boolean => vsi.filter((p) => p.ref === i && p.stanje === 'peceno').length < n.vrstice.find((r) => r.izdelek === i)!.n;
    const k = `${n.id}|${n.vrstice.map((r) => manjka(r.izdelek))}|${raz.map((r) => r.v)}|${vsi.length}|${this.ikone().size}`;
    if (k !== this.kljuc) {
      this.kljuc = k; const imaEmb = n.embalaza !== 'brez' && !raz.some((r) => ['embalaza', 'odprtPaket', 'paketov', 'prazno', 'manjka'].includes(r.v)), brezManjka = !raz.some((r) => r.v === 'manjka' || r.v === 'prazno');
      this.narocilo.nastaviNarocilo({
        vrstice: n.vrstice.map((r) => ({ id: r.izdelek, napis: kolicina(r.n, r.izdelek), pripravljeno: vsi.length > 0 && !manjka(r.izdelek) })),
        zelje: this.zelje(x, brezManjka && !raz.some((r) => ['limona', 'svecke', 'jagode', 'borovnice', 'krema', 'posip'].includes(r.v))),
        ...(n.embalaza !== 'brez' ? { embalaza: { vrsta: n.embalaza, napis: n.paketov > 1 ? steto(n.paketov, PAKETI) : n.embalaza === 'vrecka' ? (imaEmb ? 'V vrečki ✓' : 'V vrečki') : imaEmb ? 'V škatli ✓' : 'V škatli' } } : {}),
      }, this.ikone());
    }
  }
  private zelje(x: Gost, ok: boolean): { ikona: string; napis: string; izpolnjeno: boolean }[] {
    return zelje({ ...x.narocilo!, embalaza: 'brez', paketov: 0 }).map((z) => ({ napis: zacetnica(z), izpolnjeno: ok, ikona: z.includes('limon') ? 'limona' : z.includes('svečk') ? 'svecka' : z.includes('jagod') ? 'jagoda' : z.includes('borovnic') ? 'borovnica' : 'krema' }));
  }
  /** Oblaček ob glavi, obrnjen proti igralcu; obraz gosta ostane viden. */
  private postavi(o: Oblacek, v: Vid, stran: 1 | -1): void {
    const p = v.lik.koren.position, gl = this.glava(), dx = gl.x - p.x, dz = gl.z - p.z, r = Math.hypot(dx, dz) || 1;
    o.koren.position.set(p.x + (dz / r) * stran * 0.27 + (dx / r) * 0.12, v.lik.visina + 0.02, p.z - (dx / r) * stran * 0.27 + (dz / r) * 0.12); o.koren.rotation.y = Math.atan2(dx, dz);
  }
}
