import { RECEPTI } from '../data/recepti';
import { jeKoncan, jePijaca } from '../core/narocila';
import { jeVelik, korakKosa, velikostNaPekacu, type Igra } from '../core/igra';
import type { Izid, Predmet } from '../core/stanje';
import { ROKI, rokaIgralca, type Igralec as Kdo, type MestoRoke } from '../core/roke';
import type { IzdelekId, Korak, SestavinaId } from '../core/tipi';

/** Sekunde za posamezno opravilo; približek igralca, ki se ne mudi pretirano. */
export interface Tempo { prijem: number; enota: number; teleport: number; premislek: number }
export const OBICAJEN: Tempo = { prijem: 0.9, enota: 0.9, teleport: 1.4, premislek: 0.4 };
export const POCASEN: Tempo = { prijem: 1.3, enota: 1.3, teleport: 2, premislek: 0.8 };

/** Verjetnosti človeških napak. Vse gredo skozi iste ukaze pravil kot pravilna dejanja. */
export interface Nerodnost {
  /** Prime napačno sestavino, izpusti predmet, poskusi korak v napačnem vrstnem redu. */
  sestavina: number; padec: number; vrstniRed: number;
  /** Pri strežbi pozabi kos ali doda napačnega in vseeno pritisne blagajno. */
  strezba: number;
  /** Presliši zvonec: naprave se spomni šele po `zamuda` sekundah. */
  pozabi: number; zamuda: [number, number];
}
export interface Slog { ime: string; tempo: Tempo; napake?: Nerodnost }
/** Prvič v očalih: išče predmete, bere recept, vsake toliko se zmoti. */
export const ZACETNIK: Slog = { ime: 'začetnik', tempo: { prijem: 1.8, enota: 1.7, teleport: 2.6, premislek: 1.4 }, napake: { sestavina: 0.12, padec: 0.05, vrstniRed: 0.06, strezba: 0.2, pozabi: 0.2, zamuda: [15, 60] } };
export const POVPRECEN: Slog = { ime: 'povprečen', tempo: { prijem: 1.3, enota: 1.3, teleport: 2, premislek: 0.8 }, napake: { sestavina: 0.05, padec: 0.02, vrstniRed: 0.03, strezba: 0.1, pozabi: 0.1, zamuda: [10, 40] } };
export const IZKUSEN: Slog = { ime: 'izkušen', tempo: OBICAJEN, napake: { sestavina: 0.02, padec: 0.01, vrstniRed: 0.01, strezba: 0.04, pozabi: 0.04, zamuda: [8, 25] } };

/**
 * Igralec za simulacijo. Vidi le to, kar vidi človek (vrsto, naročila, naprave), in kliče le javne ukaze pravil.
 * Vsak ukaz stane čas; med tem ura, peka in gostje tečejo. Odločitve izhajajo samo iz trenutnega stanja,
 * zato lahko nadaljuje tudi po shranjevanju in ponovnem nalaganju.
 */
export class Igralec {
  private pri = { 1: 'prodaja', 2: 'mesanje' };
  private kdo: Kdo = 1;
  private get desna(): MestoRoke { return rokaIgralca(this.kdo, 'desna'); }
  private get leva(): MestoRoke { return rokaIgralca(this.kdo, 'leva'); }
  dejanj = 0;
  zavrnitve = new Map<string, number>();
  /** Kliče se po vsakem dejanju (npr. za vmesno shranjevanje). */
  poDejanju?: () => void;
  constructor(private g: Igra, private tempo: Tempo = OBICAJEN, private dodatno = 1, private napake?: Nerodnost, private rng = 1, private skupaj = false) {}

  private nakljucno(): number { this.rng = (this.rng + 0x6d2b79f5) | 0; let a = Math.imul(this.rng ^ (this.rng >>> 15), this.rng | 1); a ^= a + Math.imul(a ^ (a >>> 7), a | 61); return ((a ^ (a >>> 14)) >>> 0) / 4294967296; }
  private zmota(v: Exclude<keyof Nerodnost, 'zamuda'>): boolean { return !!this.napake && this.nakljucno() < this.napake[v]; }
  /** Čas sveta, ob katerem igralec opazi, da je naprava končala. */
  private opazi = new Map<string, number>();
  private seNeVe(n: string, stanje: string): boolean {
    if (!this.napake) return false; const t = this.g.tek!.cas;
    if (stanje !== 'peceno') { if (stanje !== 'zazgano') this.opazi.delete(n); return false; }
    let o = this.opazi.get(n); if (o === undefined) { const [a, b] = this.napake.zamuda; o = t + (this.zmota('pozabi') ? a + this.nakljucno() * (b - a) : 1 + this.nakljucno() * 3); this.opazi.set(n, o); }
    return t < o;
  }

  private cas(s: number): void { this.g.posodobi(s * this.dodatno); }
  private pojdi(postaja: string): void { if (this.pri[this.kdo] !== postaja) { this.pri[this.kdo] = postaja; this.cas(this.tempo.teleport); } }
  private ok(i: Izid): boolean {
    this.dejanj++; if (!i.ok) this.zavrnitve.set(i.razlog!, (this.zavrnitve.get(i.razlog!) ?? 0) + 1);
    this.poDejanju?.(); return i.ok;
  }
  private get konec(): boolean { return !this.g.tek || this.g.tek.koncan; }
  private kosi(f: (p: Predmet) => boolean): Predmet[] { return this.g.tek!.predmeti.filter((p) => p.v === 'kos' && f(p)); }

  /** Prenese predmet z desno roko. */
  prenesi(p: Predmet, mesto: string, postaja: string): boolean {
    if (this.konec) return false;
    if (!this.g.predmet(p.id)) return false;
    this.pojdi(this.postajaPredmeta(p));
    if (!this.ok(this.g.vzemi(this.desna, p.id))) return false;
    this.cas(this.tempo.prijem);
    if (!this.konec && this.zmota('padec')) { this.ok(this.g.spusti(this.desna)); this.cas(2.4); return false; }
    this.pojdi(postaja); if (this.konec) return false;
    const roka = this.skupaj && postaja === 'prodaja' && jeKoncan(p)
      ? rokaIgralca(this.kdo === 1 ? 2 : 1, 'desna')
      : this.desna;
    if (roka !== this.desna && !this.ok(this.g.vzemi(roka, p.id, this.desna))) {
      this.g.varnoOdlozi(this.desna); return false;
    }
    if (this.ok(this.g.poloti(roka, mesto))) return true;
    this.g.varnoOdlozi(roka); return false;
  }
  /** Več kosov naenkrat: po eden v vsaki roki, kot to naredi človek. Mesta določi `kam` tik pred odlaganjem. */
  private prenesiVse(kosi: Predmet[], kam: (p: Predmet) => string | null, postaja: string): boolean {
    const vrsta = [...kosi];
    while (vrsta.length) {
      const a = vrsta.shift()!; if (this.konec || !this.g.predmet(a.id)) return false; const kje = this.postajaPredmeta(a);
      this.pojdi(kje); if (!this.ok(this.g.vzemi(this.desna, a.id))) return false; this.cas(this.tempo.prijem); if (this.konec) return false;
      const j = vrsta.findIndex((x) => this.g.predmet(x.id) && this.postajaPredmeta(x) === kje), roke: MestoRoke[] = [this.desna];
      if (j >= 0) { if (this.ok(this.g.vzemi(this.leva, vrsta[j]!.id))) { vrsta.splice(j, 1); roke.push(this.leva); this.cas(this.tempo.prijem * 0.5); if (this.konec) return false; } }
      if (this.zmota('padec')) { for (const r of roke) this.g.varnoOdlozi(r === this.desna ? this.leva : this.desna); if (this.g.vRoki(this.desna)) this.ok(this.g.spusti(this.desna)); this.cas(2.4); return false; }
      this.pojdi(postaja);
      for (const r of roke) { if (this.konec) return false; const p = this.g.vRoki(r), m = p && kam(p); if (!m || !this.ok(this.g.poloti(r, m))) { this.g.varnoOdlozi(this.leva); this.g.varnoOdlozi(this.desna); return false; } this.cas(this.tempo.prijem * 0.4); }
    }
    return true;
  }
  private postajaPredmeta(p: Predmet): string {
    const m = /^(pekac|paket):(\d+)/.exec(p.mesto); const kje = m ? this.g.predmet(Number(m[2]))!.mesto : p.mesto;
    return this.postajaMesta(kje);
  }
  private postajaMesta(m: string): string {
    if (m.startsWith('vitrina') || m === 'pekac.vitrina') return 'vitrina';
    if (m.startsWith('pekac.pecica')) return 'pecica';
    if (/^(cvrtnik|ponev|vafelj)|stedilnik/.test(m)) return 'stedilnik';
    if (m.startsWith('stojalo')) return 'okras'; if (m.startsWith('pijace')) return 'pijace';
    if (m.startsWith('deska') || m === 'pekac.testo' || m === 'skleda.testo') return 'testo';
    if (m === 'skleda.mesalnik') return 'mesanje';
    return 'prodaja';
  }
  private pekacNa(mesto: string): Predmet | undefined { return this.g.na(mesto); }
  private prosto(k: Predmet, p: Predmet): string | null {
    for (let i = 0; i < 6; i += velikostNaPekacu(p)) { const m = `pekac:${k.id}/${i}`; if (!this.g.na(m) && this.g.lahkoNa(p, m).ok) return m; }
    return null;
  }
  /** Prazen (ali delno prost) pekač pri testu; po potrebi ga prinese. */
  private pekacPriTestu(): Predmet | null {
    const k = this.pekacNa('pekac.testo');
    if (k && !this.g.vsebina(k).some((p) => p.stanje === 'peceno' && !jeKoncan(p))) return k;
    if (k) { // pečen zvitek čaka na rezanje: odloži ga in vzemi rezervni pekač
      const m = ['pekac.vitrina', 'pekac.stedilnik'].find((x) => !this.g.na(x)); if (!m || !this.g.tek!.predmeti.some((p) => p.v === 'pekac' && p.id !== k.id && !this.g.vsebina(p).length)) return null;
      if (!this.prenesi(k, m, this.postajaMesta(m))) return null;
    }
    const prazen = this.g.tek!.predmeti.find((p) => p.v === 'pekac' && !p.mesto.startsWith('pekac.pecica') && p.mesto !== 'robot' && !this.g.vsebina(p).length)
      ?? this.g.tek!.predmeti.find((p) => p.v === 'pekac' && /^pekac\.pecica/.test(p.mesto) && !this.g.vsebina(p).length);
    if (!prazen) return null;
    const n = /^pekac\.pecica(\d)/.exec(prazen.mesto); if (n) this.g.preklopiPecico(Number(n[1]) as 1, true);
    return this.prenesi(prazen, 'pekac.testo', 'testo') ? prazen : null;
  }

  /** Odigra dan do konca. Vrne število sekund. */
  odigraj(najvecSek = 3600): number {
    const od = this.g.tek!.cas;
    while (!this.konec && this.g.tek!.cas - od < najvecSek) this.poteza();
    return (this.g.tek?.cas ?? 0) - od;
  }

  poteza(): void {
    if (this.konec) return;
    if (this.skupaj && ROKI.every((r) => !this.g.vRoki(rokaIgralca(this.kdo, r)))) this.kdo = this.kdo === 1 ? 2 : 1;
    this.cas(this.tempo.premislek); if (this.konec) return;
    if (this.dobava() || this.nevarnost() || this.strezi() || this.nadaljujDelo() || this.pospravi() || this.novaSerija()) return;
    this.cas(0.6);
  }

  /** Naroči, kar manjka, počaka kombi, znosi škatle na mizo in jih odpakira. */
  private dobava(): boolean {
    const g = this.g, t = g.tek!; if (!g.omejeno) return false;
    const m = g.na('razklad.0'); if (m) { this.pojdi('razklad'); this.cas(this.tempo.prijem); if (!this.konec && g.predmet(m.id)) this.ok(g.odpakiraj(m.id)); return true; }
    const s = [2, 1, 0].map((i) => g.na(`prag.${i}`)).find(Boolean);
    if (s) { this.pojdi('prag'); if (!this.ok(g.vzemi(this.desna, s.id))) return false; this.cas(this.tempo.prijem); this.pojdi('razklad'); if (this.konec) return true; if (!this.ok(g.poloti(this.desna, 'razklad.0'))) g.varnoOdlozi(this.desna); return true; }
    if (t.kombi) { if (!t.jutro) return false; this.cas(1); return true; }
    if (!t.jutro && !this.brezZaloge) return false;
    this.brezZaloge = false; const k = g.predlogNarocila(); if (!Object.keys(k).length) { g.odpriPekarno(); return false; }
    this.pojdi('razklad'); this.cas(this.tempo.premislek * 3); return !this.konec && this.ok(g.naroci(k));
  }
  private brezZaloge = false;
  /** Med dnevom je posoda lahko prazna: takrat naroči še enkrat. */
  private vzemiSestavino(s: SestavinaId): boolean { if (this.g.zmanjkalo(s)) this.brezZaloge = true; return this.ok(this.g.vzemiSestavino(this.desna, s)); }

  /** Pečeno iz naprav, zažgano v koš. */
  private nevarnost(): boolean {
    const g = this.g;
    // zažgano na pekaču, ki je že zunaj (npr. po padcu na poti)
    const z = g.tek!.predmeti.find((p) => p.v === 'pekac' && /^pekac\.(testo|stedilnik|vitrina)$/.test(p.mesto) && g.vsebina(p).some((x) => x.stanje === 'zazgano'));
    if (z) { const m = z.mesto; this.pojdi(this.postajaMesta(m)); if (!this.ok(g.vzemi(this.desna, z.id))) return false; this.cas(1.5); if (this.konec) return true; this.ok(g.vKos(this.desna)); if (!this.ok(g.poloti(this.desna, m))) g.varnoOdlozi(this.desna); return true; }
    for (let i = 1 as 1 | 2 | 3; i <= g.stPecic(); i++) {
      const n = `pecica${i}`, k = this.pekacNa(`pekac.${n}`); if (!k) continue;
      const s = g.stanjeNaprave(n).stanje; if (this.seNeVe(n, s) || (s !== 'peceno' && s !== 'zazgano')) continue;
      this.pojdi('pecica'); if (!g.tek!.pecice[i - 1]!.odprta) { this.ok(g.preklopiPecico(i, true)); this.cas(0.8); }
      const m = ['pekac.testo', 'pekac.vitrina', 'pekac.stedilnik'].find((x) => !g.na(x)); if (!m) return true;
      if (this.prenesi(k, m, this.postajaMesta(m)) && s === 'zazgano') { this.ok(g.vzemi(this.desna, k.id)); this.cas(1.5); this.ok(g.vKos(this.desna)); this.ok(g.poloti(this.desna, m)); }
      return true;
    }
    for (const n of ['cvrtnik', 'vafelj', 'ponev']) {
      const s = g.stanjeNaprave(n).stanje; if (this.seNeVe(n, s) || (s !== 'peceno' && s !== 'zazgano')) continue;
      if (n === 'ponev' && s === 'peceno') continue; // palačinko obrne nadaljujDelo
      this.pojdi('stedilnik');
      if (n === 'cvrtnik') { if (g.tek!.cvrtnikZaprt) { this.ok(g.preklopiCvrtnik(false)); this.cas(0.8); } } else if (n === 'vafelj' && g.tek!.vafeljZaprt) { this.ok(g.preklopiVafelj(false)); this.cas(0.8); }
      for (const p of g.vNapravi(n)) {
        if (p.stanje === 'zazgano') { this.ok(g.vzemi(this.desna, p.id)); this.cas(1); this.ok(g.vKos(this.desna)); continue; }
        const k = this.pekacNa('pekac.stedilnik'), m = (k && this.prosto(k, p)) ?? g.prostoMesto(p); if (m) this.prenesi(p, m, m.startsWith('pekac') && k ? 'stedilnik' : this.postajaMesta(m));
      }
      return true;
    }
    return false;
  }

  private zavirajCilj(i: IzdelekId): boolean {
    const d = this.g.dan; return !!d && d.glavni.cilj.t === 'vitrina' && d.glavni.cilj.izdelek === i && !this.g.tek!.cilji[0];
  }
  private zaloga(i: IzdelekId): Predmet[] {
    const vrst = (p: Predmet): number => (p.mesto.startsWith('prodaja') ? 0 : p.mesto.startsWith('vitrina') ? 1 : 2);
    return this.kosi((p) => p.ref === i && jeKoncan(p) && !p.mesto.startsWith('paket:') && this.dosegljiv(p) && (p.kakovost ?? 1) >= 0.5).sort((a, b) => vrst(a) - vrst(b));
  }
  private dosegljiv(p: Predmet): boolean { const m = /^pekac:(\d+)/.exec(p.mesto); const k = m && this.g.predmet(Number(m[1])); return !k || (k.mesto !== 'robot' && !k.mesto.startsWith('pekac.pecica')); }

  private strezi(): boolean {
    const g = this.g, gost = g.gostPriPultu(); if (!gost) return false;
    const n = gost.narocilo!, izbrani: Predmet[] = [];
    // gost je povedal, da je nekaj odveč: samo to vzame s pladnja; če se vse ujema, plača
    const raz = g.razlike() ?? [], odvec = raz.find((x) => x.v === 'odvec');
    if (!raz.length) { this.pojdi('prodaja'); this.cas(0.6); if (!this.konec) this.ok(g.placaj()); return true; }
    if (odvec?.v === 'odvec' && raz.every((x) => x.v === 'odvec')) {
      const x = [...Array(8).keys()].map((i) => g.na(`prodaja.${i}`)).find((y) => y?.ref === odvec.izdelek), m = g.prostaPolica();
      if (x) { if (jePijaca(x.ref as IzdelekId) || !m) this.vKos(x); else this.prenesi(x, m, 'vitrina'); return true; }
    }
    for (let j = 0; j < 3; j++) { // nedokončan ali star paket razpakira, sicer izdelkov v njem ne bi štel
      const k = g.na(`paket.${j}`); if (!k || !g.vsebina(k).length) continue;
      if (!k.odprt) this.ok(g.preklopiPaket(k.id));
      for (const x of g.vsebina(k)) { const m = g.prostaPolica(); if (!m) this.vKos(x); else if (!this.prenesi(x, m, 'vitrina')) return true; if (this.konec) return true; }
      return true;
    }
    for (const v of n.vrstice) {
      if (this.zavirajCilj(v.izdelek)) return false;
      let z = this.zaloga(v.izdelek);
      if (v.izdelek === 'caj' && n.limona === false) z = z.filter((p) => !p.limona);
      if (z.length < v.n) return false;
      izbrani.push(...z.slice(0, v.n));
    }
    // s pladnja odstrani, kar ne sodi v to naročilo
    for (let i = 0; i < 8; i++) { const x = g.na(`prodaja.${i}`); if (x && !izbrani.includes(x)) { const m = g.prostaPolica(); if (jePijaca(x.ref as IzdelekId) || !m) { this.ok(g.vzemi(this.desna, x.id)); this.ok(g.vKos(this.desna)); } else this.prenesi(x, m, 'vitrina'); } }
    if (n.vrstice.some((v) => v.izdelek === 'caj') && n.limona) for (const p of izbrani) if (p.ref === 'caj' && !p.limona) { this.pojdi(this.postajaPredmeta(p)); if (this.vzemiSestavino('limona')) { this.cas(this.tempo.prijem); if (!this.ok(g.uporabiSestavino(this.desna, p.id))) g.varnoOdlozi(this.desna); } }
    const jedi = izbrani.filter((p) => !jePijaca(p.ref as IzdelekId)), pijace = izbrani.filter((p) => jePijaca(p.ref as IzdelekId));
    const prostoNaPladnju = (): string | null => { for (let i = 0; i < 8; i++) if (!g.na(`prodaja.${i}`)) return `prodaja.${i}`; return null; };
    const naPladenj = (v: Predmet[]): boolean => this.prenesiVse(v.filter((p) => !p.mesto.startsWith('prodaja.')), prostoNaPladnju, 'prodaja');
    if (n.embalaza !== 'brez') {
      const st = Math.max(1, n.paketov);
      for (let j = 0; j < st; j++) {
        const del = jedi.slice(Math.floor((j * jedi.length) / st), Math.floor(((j + 1) * jedi.length) / st));
        this.pojdi('prodaja'); const m = `paket.${j}`; const star = g.na(m);
        if (star) { if (g.vsebina(star).length) { this.ok(g.vzemi(this.desna, star.id)); this.ok(g.vKos(this.desna)); return true; } }
        if (!g.na(m)) { if (!this.ok(g.vzemiEmbalazo(this.desna, n.embalaza))) return false; this.cas(this.tempo.prijem); if (!this.ok(g.poloti(this.desna, m))) { g.varnoOdlozi(this.desna); return false; } }
        const pk = g.na(m)!;
        if (pk.ref !== n.embalaza) { this.ok(g.vzemi(this.desna, pk.id)); this.ok(g.vKos(this.desna)); return true; }
        if (!this.prenesiVse(del, () => { for (let q = 0; q < 6; q++) if (!g.na(`paket:${pk.id}/${q}`)) return `paket:${pk.id}/${q}`; return null; }, 'prodaja')) return true;
        this.ok(g.preklopiPaket(pk.id)); this.cas(0.8); if (this.konec) return true;
      }
    } else if (!naPladenj(jedi)) return true;
    if (!naPladenj(pijace)) return true;
    this.pojdi('prodaja'); this.cas(0.6); if (this.konec) return true;
    if (this.zmota('strezba')) { // kos preveč ali premalo, nato popravek po gostovem namigu
      const na = [...Array(8).keys()].map((i) => g.na(`prodaja.${i}`)), prosto = na.indexOf(undefined);
      const tuj = prosto >= 0 ? this.kosi((x) => jeKoncan(x) && x.mesto.startsWith('vitrina.'))[0] : undefined, moj = na.find(Boolean);
      if (tuj && (this.nakljucno() < 0.5 || !moj)) { if (this.prenesi(tuj, `prodaja.${prosto}`, 'prodaja')) { this.ok(g.placaj()); this.cas(2); } return true; }
      if (moj && this.ok(g.vzemi(this.leva, moj.id))) { this.ok(g.placaj()); this.cas(2.5); if (this.konec) return true; if (!this.ok(g.poloti(this.leva, `prodaja.${na.indexOf(moj)}`))) { g.varnoOdlozi(this.leva); return true; } this.cas(this.tempo.prijem); if (this.konec) return true; }
    }
    this.ok(g.placaj()); return true;
  }

  private opravi(p: Predmet, k: Korak): boolean {
    const g = this.g;
    this.pojdi(k.postaja);
    if (this.zmota('vrstniRed')) { this.cas(this.tempo.enota); if (this.konec) return true; this.ok(g.delaj(p.id, k.op === 'gneti' ? 'zvij' : 'gneti')); this.cas(1); if (this.konec) return true; }
    if (k.sestavina && k.op !== 'stisni') {
      const s = k.sestavina, id = p.id, korak = p.korak;
      if (k.op === 'namazi' || k.op === 'nalij') {
        if (!this.vzemiSestavino(s)) return false; this.cas(this.tempo.prijem);
        for (let i = 0; i < k.enot && g.predmet(id)?.korak === korak; i++) { this.cas(this.tempo.enota); if (this.konec) return true; if (!this.ok(g.uporabiSestavino(this.desna, id))) break; }
        if (g.vRoki(this.desna)) g.varnoOdlozi(this.desna);
      } else {
        const naKos = (): void => { if (!this.vzemiSestavino(s)) return; this.cas(this.tempo.prijem); if (!this.konec && !this.ok(g.uporabiSestavino(this.desna, id))) g.varnoOdlozi(this.desna); };
        naKos();
      }
      return true;
    }
    if (k.op === 'stisni') { if (this.vzemiSestavino('pomaranca')) { this.cas(this.tempo.prijem + 0.5); if (!this.ok(g.uporabiSestavino(this.desna, p.id))) g.varnoOdlozi(this.desna); } return true; }
    if (k.op === 'nalij' && k.postaja === 'pijace') { for (let i = 0; i < 10; i++) { this.cas(0.15); g.natoci(p.id, 0.1); } return this.ok(g.koncajNatakanje(p.id)); }
    this.cas(this.tempo.enota + (k.orodje && (p.napredek ?? 0) === 0 ? this.tempo.prijem * 0.6 : 0)); if (this.konec) return true;
    return this.ok(g.delaj(p.id, k.op, k.orodje ? { orodje: k.orodje } : {}));
  }

  /** Napreduje s kosi, ki že nastajajo. */
  private nadaljujDelo(): boolean {
    const g = this.g, delo = this.kosi((p) => !jeKoncan(p) && p.stanje !== 'zazgano' && this.dosegljiv(p));
    // najbližji koncu imajo prednost
    delo.sort((a, b) => (RECEPTI[a.ref as IzdelekId].koraki.length - a.korak!) - (RECEPTI[b.ref as IzdelekId].koraki.length - b.korak!));
    for (const p of delo) {
      if (!g.predmet(p.id)) continue;
      const k = korakKosa(p); if (!k) continue; // medtem dokončan
      if (k.op === 'peci') { if (this.vPeko(p, k, delo)) return true; continue; }
      if (k.op === 'okrasi') { if (this.okrasi(p)) return true; continue; }
      const kje = g.postajaKosa(p);
      if (kje !== k.postaja || (k.kosov && p.mesto !== 'deska.velika')) {
        const m = k.postaja === 'okras' ? (g.na('stojalo.0') ? null : 'stojalo.0') : k.postaja === 'testo' ? this.mestoNaDeski(p) : null;
        if (m && g.lahkoNa(p, m).ok && this.prenesi(p, m, k.postaja)) return true; continue;
      }
      if (p.mesto.startsWith('ponev') && k.op === 'obrni') { /* takoj */ }
      if (k.op === 'nalij' && !k.sestavina && k.postaja === 'testo') { const t = this.pekacPriTestu(), m = t && this.prosto(t, p); if (m && this.prenesi(p, m, 'testo')) return true; continue; }
      if (this.opravi(p, k)) return true;
    }
    return this.izSklede();
  }
  private mestoNaDeski(p: Predmet): string | null {
    if (jeVelik(p)) return this.g.lahkoNa(p, 'deska.velika').ok ? 'deska.velika' : null;
    for (let i = 0; i < 6; i++) if (this.g.lahkoNa(p, `deska.${i}`).ok) return `deska.${i}`; return null;
  }

  private vPeko(p: Predmet, k: Korak, delo: Predmet[]): boolean {
    const g = this.g, t = g.tek!;
    if (k.naprava === 'pecica') {
      const vp = /^pekac:(\d+)/.exec(p.mesto);
      if (!vp) { const tr = this.pekacPriTestu(); if (!tr) return false; if (g.vsebina(tr).some(jeKoncan)) return this.pospravi(tr.id); const m = this.prosto(tr, p); if (m) return this.prenesi(p, m, 'testo'); return this.vPecico(tr); }
      const tr = g.predmet(Number(vp[1]))!;
      if (g.vsebina(tr).some(jeKoncan)) return this.pospravi(tr.id); // pečenega ne pošilja nazaj v pečico
      if (g.vsebina(tr).some((x) => x.stanje === 'peceno')) { const nov = this.pekacPriTestu(), m = nov && nov.id !== tr.id ? this.prosto(nov, p) : null; return !!m && this.prenesi(p, m, 'testo'); }
      if (delo.some((x) => x.ref === p.ref && x.id !== p.id && !x.mesto.startsWith('pekac:') && x.korak! <= p.korak!)) return false; // počaka na ostale kose
      if (g.skleda.zmes?.izdelek === p.ref && this.prosto(tr, p)) return false;
      return this.vPecico(tr);
    }
    if (k.naprava === 'cvrtnik') {
      if (!p.mesto.startsWith('cvrtnik.')) {
        const m = [0, 1, 2, 3].map((i) => `cvrtnik.${i}`).find((x) => !g.na(x)); if (!m) return false;
        if (t.cvrtnikZaprt) { if (g.vNapravi('cvrtnik').length) return false; this.pojdi('stedilnik'); this.ok(g.preklopiCvrtnik(false)); }
        return this.prenesi(p, m, 'stedilnik');
      }
      if (!t.cvrtnikZaprt && !delo.some((x) => x.ref === 'krof' && x.korak! <= p.korak! && !x.mesto.startsWith('cvrtnik.')) ) { this.pojdi('stedilnik'); this.cas(0.8); return this.ok(g.preklopiCvrtnik(true)); }
      return false;
    }
    if (k.naprava === 'vafelj' && p.mesto.startsWith('vafelj.') && !t.vafeljZaprt) { this.pojdi('stedilnik'); this.cas(0.7); return this.ok(g.preklopiVafelj(true)); }
    return false;
  }
  private vPecico(tr: Predmet): boolean {
    const g = this.g;
    for (let i = 1 as 1 | 2 | 3; i <= g.stPecic(); i++) if (!g.na(`pekac.pecica${i}`)) {
      this.pojdi('pecica'); if (!g.tek!.pecice[i - 1]!.odprta) { this.ok(g.preklopiPecico(i, true)); this.cas(0.7); }
      if (!this.prenesi(tr, `pekac.pecica${i}`, 'pecica')) return false;
      this.cas(0.7); return this.ok(g.preklopiPecico(i, false));
    }
    // v pečici je prazen pekač: umakni ga
    for (let i = 1 as 1 | 2 | 3; i <= g.stPecic(); i++) { const k = g.na(`pekac.pecica${i}`)!; if (k && !g.vsebina(k).length) { const m = ['pekac.vitrina', 'pekac.stedilnik'].find((x) => !g.na(x)); if (m) { this.ok(g.preklopiPecico(i, true)); return this.prenesi(k, m, this.postajaMesta(m)); } } }
    return false;
  }

  private okrasi(p: Predmet): boolean {
    const g = this.g; if (p.mesto !== 'stojalo.0') return !g.na('stojalo.0') && this.prenesi(p, 'stojalo.0', 'okras');
    this.pojdi('okras');
    const z = g.tek!.gostje.map((x) => x.narocilo?.torta).find(Boolean) ?? {}, b = z.krema ?? 'vanilija';
    for (let i = 0; i < 8; i++) { this.cas(this.tempo.enota); if (this.konec) return true; this.ok(g.okrasi(p.id, { v: 'krema', kot: (i / 8) * 6.28, r: 0.8, b })); }
    const daj = (v: 'jagoda' | 'borovnica' | 'svecka', n: number): void => { for (let i = 0; i < n && !this.konec; i++) if (this.ok(g.vzemiOkras(this.desna, v))) { this.cas(this.tempo.prijem); if (!this.ok(g.okrasi(p.id, { v, kot: (i / n) * 6.28, r: 0.35 }, this.desna))) g.varnoOdlozi(this.desna); } };
    daj('jagoda', z.jagode ?? 0); daj('borovnica', z.borovnice ?? 0); daj('svecka', z.svecke ?? 0);
    if (z.posip) this.ok(g.okrasi(p.id, { v: 'posip', kot: 0, r: 0.5 }));
    return true;
  }

  private izSklede(): boolean {
    const g = this.g, s = g.skleda, z = s.zmes; if (!z || g.tek!.mesalnik.deluje) return false;
    const r = RECEPTI[z.izdelek], k = r.koraki[0]!;
    if (r.mesanica!.vrsta === 'testo') {
      for (let i = 0; i < 6; i++) if (g.na(`deska.${i}`)) return false; if (g.na('deska.velika')) return false;
      this.pojdi('mesanje'); if (!this.ok(g.vzemiIzSklede(this.desna))) return false; this.cas(this.tempo.prijem); this.pojdi('testo'); if (this.konec) return true;
      const m = jeVelik(g.vRoki(this.desna)!) ? 'deska.velika' : 'deska.0'; if (!this.ok(g.poloti(this.desna, m))) g.varnoOdlozi(this.desna); return true;
    }
    let cilj: string | null = null;
    if (k.postaja === 'testo') { const t = this.pekacPriTestu(); if (t) { const vz = { v: 'kos', ref: z.izdelek, korak: 0, id: -1, mesto: '', varno: '' } as Predmet; cilj = this.prosto(t, vz); } }
    else if (z.izdelek === 'palacinka') cilj = g.na('ponev.0') ? null : 'ponev.0';
    else if (!g.na('vafelj.0')) { if (g.tek!.vafeljZaprt) { this.pojdi('stedilnik'); this.ok(g.preklopiVafelj(false)); } cilj = 'vafelj.0'; }
    if (!cilj) return false;
    this.pojdi('mesanje'); if (!this.ok(g.vzemiIzSklede(this.desna))) return false; this.cas(this.tempo.prijem); this.pojdi(k.postaja); if (this.konec) return true;
    if (!this.ok(g.poloti(this.desna, cilj))) g.varnoOdlozi(this.desna); return true;
  }

  /** Končane izdelke pospravi v vitrino, pijače na pladenj. */
  private pospravi(samoPekac?: number): boolean {
    const g = this.g;
    // pekač s končanimi izdelki nese do vitrine in jih zloži vse naenkrat, nato ga pusti tam
    for (const k of g.tek!.predmeti.filter((x) => x.v === 'pekac' && x.mesto !== 'robot' && x.mesto !== 'tla' && !x.mesto.startsWith('pekac.pecica') && (samoPekac === undefined || x.id === samoPekac))) {
      const v = g.vsebina(k); if (!v.length || !v.every(jeKoncan) || !g.prostaPolica()) continue;
      const cilj = k.mesto === 'pekac.vitrina' || !g.na('pekac.vitrina') ? 'pekac.vitrina' : k.mesto; this.pojdi(this.postajaMesta(k.mesto));
      if (!this.ok(g.vzemi(this.desna, k.id))) continue; this.cas(this.tempo.prijem); this.pojdi('vitrina'); if (this.konec) return true;
      g.zloziVVitrino(k.id); this.cas(this.tempo.prijem); if (this.konec) return true;
      this.pojdi(this.postajaMesta(cilj)); if (this.konec) return true; if (!this.ok(g.poloti(this.desna, cilj))) g.varnoOdlozi(this.desna); return true;
    }
    for (const p of this.kosi((x) => jeKoncan(x) && this.dosegljiv(x) && !jePijaca(x.ref as IzdelekId) && !x.mesto.startsWith('vitrina') && !x.mesto.startsWith('prodaja') && !x.mesto.startsWith('paket') && (samoPekac === undefined || x.mesto.startsWith(`pekac:${samoPekac}/`)))) {
      if (g.prostaPolica()) { // z deske po dva hkrati
        const dva = this.kosi((x) => x.id !== p.id && jeKoncan(x) && !jePijaca(x.ref as IzdelekId) && x.mesto.startsWith('deska.') && p.mesto.startsWith('deska.')).slice(0, 1);
        return this.prenesiVse([p, ...dva], () => g.prostaPolica(), 'vitrina');
      }
      return this.zavrziOdvec();
    }
    const slaba = this.kosi((x) => jePijaca(x.ref as IzdelekId) && jeKoncan(x) && (x.kakovost ?? 1) < 0.5)[0]; // ohlajen ali pregrenak napitek
    if (slaba) return this.vKos(slaba);
    return false;
  }

  private vKos(p: Predmet): boolean { this.pojdi(this.postajaPredmeta(p)); if (!this.ok(this.g.vzemi(this.desna, p.id))) return false; this.cas(this.tempo.prijem); return this.ok(this.g.vKos(this.desna)); }
  /** Polna vitrina: odnese kos, ki ga v vrsti nihče ne potrebuje in ga je največ. */
  private zavrziOdvec(): boolean {
    const g = this.g, st = new Map<string, number>(), zeli = new Map<string, number>();
    const vsi = this.kosi((x) => jeKoncan(x) && this.dosegljiv(x) && !x.mesto.startsWith('prodaja') && !x.mesto.startsWith('paket') && !jePijaca(x.ref as IzdelekId));
    for (const x of vsi) st.set(x.ref, (st.get(x.ref) ?? 0) + 1);
    for (const o of g.tek!.gostje) for (const v of o.narocilo?.vrstice ?? []) zeli.set(v.izdelek, (zeli.get(v.izdelek) ?? 0) + v.n);
    const p = vsi.sort((a, b) => (st.get(b.ref)! - (zeli.get(b.ref) ?? 0)) - (st.get(a.ref)! - (zeli.get(a.ref) ?? 0)))[0];
    return !!p && this.vKos(p);
  }

  private novaSerija(): boolean {
    const g = this.g, t = g.tek!; if (t.mesalnik.deluje) return false;
    if (this.kosi((p) => p.stanje === 'peceno' && korakKosa(p)?.op === 'narezi').length) return false; // najprej razreži pečeno
    let zeli = g.potrebe().map((x) => x.izdelek);
    const c = g.dan?.glavni.cilj;
    if (c && (c.t === 'vitrina' || c.t === 'speci') && !t.cilji[0]) zeli.unshift(c.izdelek);
    if (!zeli.length && (t.prihodi.length || t.nacin === 'neskoncni')) { const i = g.dan?.nov ?? g.dan?.izdelekDneva; if (i && i !== 'torta' && !jePijaca(i) && !RECEPTI[i].izIzdelka && this.zaloga(i).length < 2 && !this.kosi((p) => p.ref === i && !jeKoncan(p)).length) zeli = [i]; }
    zeli = [...new Set(zeli)].filter((i) => !this.kosi((p) => p.ref === i && !jeKoncan(p) && p.stanje !== 'zazgano').length || jePijaca(i));
    for (const i of zeli) {
      const r = RECEPTI[i];
      if (r.posoda) {
        const m = [0, 1, 2].map((j) => `pijace.${j}`).find((x) => !g.na(x));
        if (!m) { // pripravljene pijače prestavi na pladenj
          const p = this.kosi((x) => x.mesto.startsWith('pijace.') && jeKoncan(x))[0], pr = [...Array(8).keys()].map((j) => `prodaja.${j}`).find((x) => !g.na(x)); if (p && pr) return this.prenesi(p, pr, 'prodaja'); continue;
        }
        this.pojdi('pijace'); if (!this.ok(g.vzemiPosodo(this.desna, r.posoda))) continue; this.cas(this.tempo.prijem); if (!this.ok(g.poloti(this.desna, m))) g.varnoOdlozi(this.desna); return true;
      }
      if (r.izIzdelka) {
        const b = this.zaloga(r.izIzdelka)[0]; if (b) { const m = b.mesto.startsWith('deska.') ? b.mesto : this.mestoNaDeski(b); if (!m) continue; if (m === b.mesto || this.prenesi(b, m, 'testo')) { this.pojdi('testo'); this.cas(this.tempo.enota); return this.ok(g.delaj(b.id, 'zarezi', { orodje: 'noz' })); } continue; }
        if (!zeli.includes(r.izIzdelka) && !this.kosi((p) => p.ref === r.izIzdelka && !jeKoncan(p)).length) return this.zmesaj(r.izIzdelka); continue;
      }
      if (this.zmesaj(i)) return true;
    }
    return false;
  }
  private zmesaj(i: IzdelekId): boolean {
    const g = this.g, s = g.skleda, m = RECEPTI[i].mesanica; if (!m || s.zmes) return false;
    this.pojdi('mesanje'); if (s.mesto !== 'skleda.mesalnik') this.prenesi(s, 'skleda.mesalnik', 'mesanje');
    if (s.vsebina!.length && !g.mozniRecepti(s.vsebina!).includes(i)) while (s.vsebina!.length) this.ok(g.odvzemiZadnjo());
    for (const [x, n] of Object.entries(m.sestavine)) for (let j = s.vsebina!.filter((y) => y === x).length; j < n!; j++) {
      if (this.zmota('sestavina') && this.vzemiSestavino((['sol', 'sladkor', 'mleko', 'maslo', 'voda'] as const)[Math.floor(this.nakljucno() * 5)]!)) {
        this.cas(this.tempo.prijem); if (this.konec) return true;
        if (this.ok(g.dodajVSkledo(this.desna))) { this.cas(1.5); if (this.konec) return true; this.ok(g.odvzemiZadnjo()); } else g.varnoOdlozi(this.desna);
        this.cas(1); if (this.konec) return true;
      }
      if (!this.vzemiSestavino(x as SestavinaId)) return false; this.cas(this.tempo.prijem); if (this.konec) return true;
      if (!this.ok(g.dodajVSkledo(this.desna))) { g.varnoOdlozi(this.desna); return false; }
    }
    this.cas(0.5); return !this.konec && this.ok(g.zazeniMesalnik());
  }
}
