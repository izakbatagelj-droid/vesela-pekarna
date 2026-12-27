import { Platno, Zaloga } from './sint';
import { UCINKI, type Ucinek } from './ucinki';
import { ZANKE, zgradiZanko, type Zanka } from './zanke';
import { Glasba } from './glasba';
import { govori, type Razpolozenje } from './govor';
import type { SkladbaId } from './skladbe';
import { kosGovora } from '../../core/govor';

export type { Ucinek, Zanka };
type V3 = [number, number, number];

const NAJVEC_GLASOV = 14, NAJVEC_ISTIH = 3, NAJVEC_GOVOROV = 3, NAJVEC_ZANK = 10;
/** Naprej razporejeno; dovolj za zatikanje slike, dovolj malo za odziven premor. */
const POGLED = .3, KORAK_MS = 60;
/* Razmerje po izmerjenih glasnostih: učinki in govor so v ospredju, glasba je ozadje. */
const GLASBA_MOC = .14, UCINKI_MOC = 1.3, ZANKE_MOC = .45, IZHOD_MOC = 1.1, GOVOR_MOC = .3, POSNETEK_MOC = 1.05, VRH = .68;

interface Glas { vrsta: string; prednost: number; konec: number; platno: Platno; vozlisca: AudioNode[]; g: GainNode; vmesnik: boolean }
interface Vrsta { z: Zanka; na?: V3; viri?: AudioScheduledSourceNode[]; g?: GainNode; p?: PannerNode }

/** Ves zvok igre: prostorski učinki, zanke naprav, mrmranje likov in glasba. Pred omogoci() je tih in varen. */
export class Zvok {
  private ctx: AudioContext | null = null;
  private zaloga!: Zaloga;
  private izhod!: GainNode; private vGlasba!: GainNode; private dusilec!: GainNode; private vUcinki!: GainNode; private vIgra!: GainNode;
  private odmevUcinki!: GainNode; private odmevGlasba!: GainNode; private odmevIgra!: GainNode;
  private skladba: Glasba | null = null;
  private glasovi: Glas[] = [];
  private zanke = new Map<string, Vrsta>();
  private zadnjic = new Map<string, number>();
  private casovnik: ReturnType<typeof setInterval> | null = null;
  private spanje: ReturnType<typeof setTimeout> | null = null;
  private jakost = { glasba: .6, ucinki: .8, tiho: false };
  private zelja: { p: SkladbaId | null; z: number } = { p: null, z: .5 };
  private lega: [V3, V3, V3] = [[0, 1.6, 0], [0, 0, -1], [0, 1, 0]];
  private vPremoru = false; private unicen = false; private cakaDo = 0; private brezKonteksta = false;

  constructor(private ustvari: () => AudioContext = () => new AudioContext({ latencyHint: 'interactive' })) {}

  get pripravljen(): boolean { return !!this.ctx && (this.offline || this.ctx.state === 'running'); }
  private get offline(): boolean { return !!this.ctx && 'startRendering' in this.ctx; }

  omogoci(): void {
    if (this.unicen || this.brezKonteksta) return;
    if (!this.ctx) {
      try { this.ctx = this.ustvari(); } catch { this.brezKonteksta = true; return; } // naprava brez zvoka: igra teče naprej
      this.zgradi();
    }
    this.cakaDo = Date.now() + 800;
    if (!this.offline && this.ctx.state !== 'running' && !this.vPremoru) void this.ctx.resume?.()?.catch?.(() => undefined);
  }

  private zgradi(): void {
    const c = this.ctx!, z = this.zaloga = new Zaloga(c), g = (v: number, kam?: AudioNode): GainNode => { const n = c.createGain(); n.gain.value = v; if (kam) n.connect(kam); return n; };
    // Izhod: kompresor, izravnava njegovega samodejnega ojačanja in mehka omejitev z zagotovljenim vrhom pod -3 dBFS.
    const omejilnik = c.createWaveShaper(), N = 4097, k = new Float32Array(N), prag = .42;
    for (let i = 0; i < N; i++) { const x = i / (N - 1) * 2 - 1, a = Math.abs(x); k[i] = a <= prag ? x : Math.sign(x) * (prag + (VRH - prag) * Math.tanh((a - prag) / (VRH - prag))); }
    omejilnik.curve = k; omejilnik.connect(c.destination);
    const komp = c.createDynamicsCompressor(); komp.threshold.value = -14; komp.knee.value = 10; komp.ratio.value = 3.5; komp.attack.value = .004; komp.release.value = .2;
    komp.connect(g(IZHOD_MOC, omejilnik));
    this.izhod = g(0, komp);
    const odmev = c.createConvolver(); odmev.buffer = z.odmev(); odmev.connect(g(.9, this.izhod));
    this.vGlasba = g(0, this.izhod); this.dusilec = g(1, this.vGlasba); this.odmevGlasba = g(0, odmev);
    this.vUcinki = g(0, this.izhod); this.vIgra = g(1, this.vUcinki); this.odmevUcinki = g(0, odmev); this.odmevIgra = g(1, this.odmevUcinki);
    this.skladba = new Glasba(z, this.dusilec, this.odmevGlasba);
    this.nastaviGlasnost(0); this.nastaviLego();
    if (this.vPremoru) { this.vIgra.gain.value = 0; this.odmevIgra.gain.value = 0; }
    for (const v of this.zanke.values()) this.zazeni(v);
    if (this.zelja.p !== null) this.skladba.predvajaj(this.zelja.p, this.zelja.z, c.currentTime, this.vPremoru);
    if (!this.offline) this.casovnik = setInterval(() => this.takt(), KORAK_MS);
    this.takt();
  }

  private takt(): void {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime; this.pocisti(t);
    if (!this.vPremoru && (this.offline || c.state === 'running') && !this.tiha) this.skladba?.razporedi(t, t + POGLED);
  }
  private get tiha(): boolean { return this.jakost.tiho || this.jakost.glasba <= 0; }

  /** Samo za izris zunaj realnega časa: razporedi glasbo do danega časa. */
  razporediDo(t: number): void { if (this.ctx) this.skladba?.razporedi(this.ctx.currentTime, t); }

  glasnost(glasba: number, ucinki: number, tiho: boolean): void {
    const o = (x: number): number => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
    this.jakost = { glasba: o(glasba), ucinki: o(ucinki), tiho }; if (this.ctx) this.nastaviGlasnost(.06);
  }
  private nastaviGlasnost(tau: number): void {
    const t = this.ctx!.currentTime, { glasba, ucinki, tiho } = this.jakost;
    const n = (p: AudioParam, v: number): void => { if (tau) { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); } else p.value = v; };
    n(this.izhod.gain, tiho ? 0 : 1); n(this.vGlasba.gain, glasba ** 2 * GLASBA_MOC); n(this.odmevGlasba.gain, glasba ** 2 * GLASBA_MOC);
    n(this.vUcinki.gain, ucinki ** 2 * UCINKI_MOC); n(this.odmevUcinki.gain, ucinki ** 2 * UCINKI_MOC);
  }

  /** Ali je zvok ta trenutek smiselno sprožiti (nikoli ga ne kopiči v ustavljenem kontekstu)? */
  private sme(vmesnik: boolean): boolean {
    if (!this.ctx || this.jakost.tiho || this.jakost.ucinki <= 0 || (this.vPremoru && !vmesnik)) return false;
    return this.pripravljen || (this.vPremoru && vmesnik) || Date.now() < this.cakaDo;
  }

  ucinek(u: Ucinek, o: { na?: V3; moc?: number; visina?: number } = {}): void {
    const x = UCINKI[u]; if (!x || !this.sme(!!x.vmesnik)) return;
    const c = this.ctx!, t = c.currentTime;
    if (t - (this.zadnjic.get(u) ?? -1) < (x.prednost === 1 ? .06 : .035)) return;
    if (this.vPremoru) this.prebudi();
    const visina = 2 ** (((x.odklon ?? .3) * (Math.random() * 2 - 1)) / 12) * (o.visina ?? 1);
    const g = this.glas(u, x.prednost, x.moc * Math.min(1.5, Math.max(0, o.moc ?? 1)), visina, o.na, x.hrtf, x.odmev ?? 0, NAJVEC_ISTIH, !!x.vmesnik);
    if (!g) return;
    this.zadnjic.set(u, t); x.igraj(g.platno); g.konec = g.platno.konec;
    if (x.dusi && !this.vPremoru) { const p = this.dusilec.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.35, t, .06); p.setTargetAtTime(1, t + x.dusi, .4); }
  }

  /** Vrsta, prostorska lega in omejitev hkratnih glasov; vrne null, če so vsa mesta zasedena s pomembnejšimi. */
  private glas(vrsta: string, prednost: number, moc: number, visina: number, na: V3 | undefined, hrtf: boolean | undefined, odmev: number, najvec: number, vmesnik: boolean): Glas | null {
    const c = this.ctx!, t = c.currentTime + .004;
    this.pocisti(t);
    const isti = this.glasovi.filter((x) => x.vrsta === vrsta);
    if (isti.length >= najvec) this.prekini(isti[0], t);
    if (this.glasovi.length >= NAJVEC_GLASOV) {
      let z = this.glasovi[0]; for (const x of this.glasovi) if (x.prednost < z.prednost) z = x;
      if (z.prednost > prednost) return null;
      this.prekini(z, t);
    }
    const g = c.createGain(), vozlisca: AudioNode[] = [g]; g.gain.value = moc;
    let konec: AudioNode = g;
    if (na) { const p = this.panner(na, !!hrtf); g.connect(p); konec = p; vozlisca.push(p); }
    konec.connect(vmesnik ? this.vUcinki : this.vIgra);
    if (odmev > 0) { const r = c.createGain(); r.gain.value = odmev; konec.connect(r); r.connect(vmesnik ? this.odmevUcinki : this.odmevIgra); vozlisca.push(r); }
    const x: Glas = { vrsta, prednost, konec: t, platno: new Platno(this.zaloga, t, g, visina), vozlisca, g, vmesnik };
    this.glasovi.push(x); return x;
  }
  private prekini(x: Glas, t: number): void {
    x.g.gain.setTargetAtTime(0, t, .008); x.platno.ustavi(t + .05);
    this.glasovi.splice(this.glasovi.indexOf(x), 1);
    if (!this.offline) setTimeout(() => { for (const v of x.vozlisca) v.disconnect(); }, 200);
  }
  private pocisti(t: number): void {
    if (this.offline) { this.glasovi = this.glasovi.filter((x) => x.konec > t); return; }
    for (let i = this.glasovi.length - 1; i >= 0; i--) { const x = this.glasovi[i]; if (x.konec + .1 < t) { for (const v of x.vozlisca) v.disconnect(); this.glasovi.splice(i, 1); } }
  }
  /** Število trenutno zasedenih glasov (učinki in govor). */
  get dejavnih(): number { return this.glasovi.length; }

  private panner(na: V3, hrtf: boolean): PannerNode {
    const p = this.ctx!.createPanner(); p.panningModel = hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 1.2; p.rolloffFactor = .6; p.maxDistance = 30;
    p.positionX.value = na[0]; p.positionY.value = na[1]; p.positionZ.value = na[2]; return p;
  }

  zanka(z: Zanka, id: string, vklopljena: boolean, na?: V3): void {
    const kljuc = `${z}:${id}`, v = this.zanke.get(kljuc);
    if (!vklopljena) { if (v) { this.zanke.delete(kljuc); this.ustaviZanko(v); } return; }
    if (v) { if (na) { v.na = na; if (v.p) { v.p.positionX.value = na[0]; v.p.positionY.value = na[1]; v.p.positionZ.value = na[2]; } } return; }
    if (this.zanke.size >= NAJVEC_ZANK) return;
    const n: Vrsta = { z, na }; this.zanke.set(kljuc, n); if (this.ctx) this.zazeni(n);
  }
  private zazeni(v: Vrsta): void {
    const c = this.ctx!, o = ZANKE[v.z], t = c.currentTime, g = v.g = c.createGain();
    // Zanka obstoječe naprave v premoru čaka na utišanem vodilu.
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.moc * ZANKE_MOC, t + o.vstop);
    if (v.na) { v.p = this.panner(v.na, false); g.connect(v.p); v.p.connect(this.vIgra); } else g.connect(this.vIgra);
    v.viri = zgradiZanko(this.zaloga, v.z, g, t);
  }
  private ustaviZanko(v: Vrsta): void {
    if (!this.ctx || !v.g) return;
    const t = this.ctx.currentTime, d = ZANKE[v.z].izstop, p = v.g.gain;
    if ('cancelAndHoldAtTime' in p) p.cancelAndHoldAtTime(t); else { const x = (p as AudioParam).value; (p as AudioParam).cancelScheduledValues(t); (p as AudioParam).setValueAtTime(x, t); }
    p.setTargetAtTime(0, t, d / 5);
    for (const s of v.viri!) s.stop(t + d * 1.4);
    v.viri![0].onended = () => { v.g!.disconnect(); v.p?.disconnect(); };
  }

  poslusalec(p: V3, naprej: V3, gor: V3): void {
    // Prepiši vrednosti, ker klicatelj polja navadno ponovno uporabi vsako sličico.
    for (let i = 0; i < 3; i++) { this.lega[0][i] = p[i]; this.lega[1][i] = naprej[i]; this.lega[2][i] = gor[i]; }
    if (this.ctx) this.nastaviLego();
  }
  private nastaviLego(): void {
    const l = this.ctx!.listener, [p, n, g] = this.lega; if (!l) return;
    if (l.positionX) {
      l.positionX.value = p[0]; l.positionY.value = p[1]; l.positionZ.value = p[2]; l.forwardX.value = n[0]; l.forwardY.value = n[1]; l.forwardZ.value = n[2]; l.upX.value = g[0]; l.upY.value = g[1]; l.upZ.value = g[2];
    } else { l.setPosition?.(...p); l.setOrientation?.(...n, ...g); }
  }

  glasba(p: SkladbaId | null, zivahnost = .5): void {
    this.zelja = { p, z: Math.min(1, Math.max(0, zivahnost)) };
    if (this.ctx) this.skladba!.predvajaj(p, this.zelja.z, this.ctx.currentTime, this.vPremoru);
  }

  govor(lik: string, zlogov: number, na?: V3, razpolozenje: Razpolozenje = 'vesel'): void {
    if (!(zlogov > 0) || !this.sme(false)) return;
    const vrsta = `govor:${lik}`, vseh = this.glasovi.filter((x) => x.vrsta.startsWith('govor:') && x.vrsta !== vrsta);
    if (vseh.length >= NAJVEC_GOVOROV) this.prekini(vseh[0], this.ctx!.currentTime);
    const g = this.glas(vrsta, 3, GOVOR_MOC, 1, na, true, .08, 1, false); if (!g) return;
    govori(g.platno, lik, zlogov, razpolozenje); g.konec = g.platno.konec;
  }

  /* ---------- posneti govor ---------- */
  private datoteke = new Map<string, Promise<ArrayBuffer | null>>();
  private izreka = new Map<string, { kosi: { od: number; do: number; o: string; u: string }[]; glas: Glas | null; st: number }>();
  private stIzreka = 0;
  /** Datoteko z glasom prenese vnaprej, ko gost vstopi. */
  pripraviGlas(lik: string): Promise<ArrayBuffer | null> {
    let d = this.datoteke.get(lik);
    if (!d) { d = fetch(`${import.meta.env.BASE_URL}glas/${lik}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); this.datoteke.set(lik, d); void d.then((x) => { if (!x) this.datoteke.delete(lik); }); }
    return d;
  }
  /** Zaporedoma izgovori posnete kose. Vrne false, če posnetka ni mogoče predvajati in naj lik mrmra. */
  async izreci(lik: string, kljuci: string[], na: V3): Promise<boolean> {
    if (!kljuci.length || !this.sme(false)) return false; // brez zvoka lik vsaj premika usta
    const st = ++this.stIzreka, prej = this.izreka.get(lik); if (prej?.glas && this.glasovi.includes(prej.glas)) this.prekini(prej.glas, this.ctx!.currentTime); this.izreka.set(lik, { kosi: [], glas: null, st });
    const d = await this.pripraviGlas(lik), kosi = kljuci.map((k) => kosGovora(lik, k)); if (!d || !this.ctx || kosi.some((k) => !k)) return false;
    let zvoki: AudioBuffer[]; try { zvoki = await Promise.all(kosi.map((k) => this.ctx!.decodeAudioData(d.slice(k![0], k![0] + k![1])))); } catch { return false; }
    // medtem je lik začel drug stavek ali se je igra ustavila
    if (!this.ctx || this.izreka.get(lik)?.st !== st || !this.sme(false)) return true;
    const g = this.glas(`govor:${lik}`, 4, POSNETEK_MOC, 1, na, true, .05, 1, false); if (!g) return true;
    // drug gost še govori (hvala odhajajočega in pozdrav naslednjega): počakaj na konec
    let t = this.ctx.currentTime + .05; for (const x of this.glasovi) if (x !== g && x.vrsta.startsWith('govor:')) t = Math.max(t, x.konec + .15);
    const izrek = this.izreka.get(lik)!; izrek.glas = g;
    zvoki.forEach((z, i) => {
      const v = this.ctx!.createBufferSource(); v.buffer = z; v.connect(g.g); g.platno.vir(v, t, t + z.duration); izrek.kosi.push({ od: t, do: t + z.duration, o: kosi[i]![3], u: kosi[i]![4] });
      t += z.duration + (kljuci[i] === 'in' || kljuci[i] === 'še' || kljuci[i] === 'prosim za' ? -.05 : .03);
    });
    g.konec = t; const p = this.dusilec.gain, c = this.ctx.currentTime; p.cancelScheduledValues(c); p.setTargetAtTime(.3, c, .1); p.setTargetAtTime(1, t, .4); // glasba se umakne govoru
    return true;
  }
  /** Odprtost in zaokroženost ust natanko ob slišanem zvoku; null, ko lik ne govori posnetka. */
  usta(lik: string, na?: { x: number; z: number }): { odprto: number; okroglo: number } | null {
    const i = this.izreka.get(lik); if (!i?.glas || !this.ctx) return null; if (!this.glasovi.includes(i.glas)) { i.glas = null; return null; }
    if (na) { const p = i.glas.vozlisca[1] as PannerNode; p.positionX.value = na.x; p.positionZ.value = na.z; } // glas hodi z gostom
    const t = this.ctx.currentTime - (this.ctx.outputLatency || 0), k = i.kosi.find((x) => t >= x.od && t < x.do), U = this.ustnice; U.odprto = U.okroglo = 0;
    if (k) { const j = Math.min(k.o.length - 1, Math.floor((t - k.od) * 30)); U.odprto = parseInt(k.o[j]!, 36) / 35; U.okroglo = parseInt(k.u[j]!, 36) / 35; }
    return U;
  }
  private ustnice = { odprto: 0, okroglo: 0 };

  premor(b: boolean): void {
    if (b === this.vPremoru || this.unicen) return;
    this.vPremoru = b; const c = this.ctx; if (!c) return;
    const t = c.currentTime;
    for (const g of [this.vIgra.gain, this.odmevIgra.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(b ? 0 : 1, t, b ? .02 : .08); }
    this.skladba!.premor(b, t);
    if (b) { for (const x of [...this.glasovi]) if (!x.vmesnik) this.prekini(x, t + .1); this.zaspi(); } else this.prebudi();
  }
  /** Po izzvenu v premoru kontekst zaspi in ne troši baterije. */
  private zaspi(): void {
    if (this.offline) return; if (this.spanje) clearTimeout(this.spanje);
    this.spanje = setTimeout(() => { this.spanje = null; if (this.vPremoru && this.ctx?.state === 'running') void this.ctx.suspend().catch(() => undefined); }, 900);
  }
  private prebudi(): void {
    if (this.offline) return; if (this.spanje) { clearTimeout(this.spanje); this.spanje = null; }
    if (this.ctx!.state !== 'running') void this.ctx!.resume().catch(() => undefined);
    if (this.vPremoru) this.zaspi();
  }

  unici(): void {
    if (this.unicen) return; this.unicen = true;
    if (this.casovnik) clearInterval(this.casovnik); if (this.spanje) clearTimeout(this.spanje); this.casovnik = this.spanje = null;
    this.skladba?.unici(); this.skladba = null;
    for (const v of this.zanke.values()) for (const s of v.viri ?? []) try { s.stop(); } catch { /* že ustavljen */ }
    for (const x of this.glasovi) x.platno.ustavi(0);
    this.zanke.clear(); this.glasovi = [];
    const c = this.ctx; this.ctx = null; if (c && !('startRendering' in c) && c.state !== 'closed') void c.close().catch(() => undefined);
  }
}
