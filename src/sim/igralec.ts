import { RECEPTI } from '../data/recepti';
import { jeKoncan, jePijaca } from '../core/narocila';
import { jeVelik, korakKosa, velikostNaPekacu, type Igra } from '../core/igra';
import type { Izid, Predmet } from '../core/stanje';
import type { IzdelekId, Korak, SestavinaId } from '../core/tipi';

/** Sekunde za posamezno opravilo; približek igralca, ki se ne mudi pretirano. */
export interface Tempo { prijem: number; enota: number; teleport: number; premislek: number }
export const OBICAJEN: Tempo = { prijem: 0.9, enota: 0.9, teleport: 1.4, premislek: 0.4 };
export const POCASEN: Tempo = { prijem: 1.3, enota: 1.3, teleport: 2, premislek: 0.8 };

/**
 * Igralec za simulacijo. Vidi le to, kar vidi človek (vrsto, naročila, naprave), in kliče le javne ukaze pravil.
 * Vsak ukaz stane čas; med tem ura, peka in gostje tečejo. Odločitve izhajajo samo iz trenutnega stanja,
 * zato lahko nadaljuje tudi po shranjevanju in ponovnem nalaganju.
 */
export class Igralec {
  private pri = 'prodaja';
  dejanj = 0;
  zavrnitve = new Map<string, number>();
  /** Kliče se po vsakem dejanju (npr. za vmesno shranjevanje). */
  poDejanju?: () => void;
  constructor(private g: Igra, private tempo: Tempo = OBICAJEN, private dodatno = 1) {}

  private cas(s: number): void { this.g.posodobi(s * this.dodatno); }
  private pojdi(postaja: string): void { if (this.pri !== postaja) { this.pri = postaja; this.cas(this.tempo.teleport); } }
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
    if (!this.ok(this.g.vzemi('desna', p.id))) return false;
    this.cas(this.tempo.prijem); this.pojdi(postaja); if (this.konec) return false;
    if (this.ok(this.g.poloti('desna', mesto))) return true;
    this.g.varnoOdlozi('desna'); return false;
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
    this.cas(this.tempo.premislek); if (this.konec) return;
    if (this.nevarnost() || this.strezi() || this.nadaljujDelo() || this.pospravi() || this.novaSerija()) return;
    this.cas(0.6);
  }

  /** Pečeno iz naprav, zažgano v koš. */
  private nevarnost(): boolean {
    const g = this.g;
    for (let i = 1 as 1 | 2 | 3; i <= g.stPecic(); i++) {
      const n = `pecica${i}`, k = this.pekacNa(`pekac.${n}`); if (!k) continue;
      const s = g.stanjeNaprave(n).stanje; if (s !== 'peceno' && s !== 'zazgano') continue;
      this.pojdi('pecica'); if (!g.tek!.pecice[i - 1]!.odprta) { this.ok(g.preklopiPecico(i, true)); this.cas(0.8); }
      const m = ['pekac.testo', 'pekac.vitrina', 'pekac.stedilnik'].find((x) => !g.na(x)); if (!m) return true;
      if (this.prenesi(k, m, this.postajaMesta(m)) && s === 'zazgano') { this.ok(g.vzemi('desna', k.id)); this.cas(1.5); this.ok(g.vKos('desna')); this.ok(g.poloti('desna', m)); }
      return true;
    }
    for (const n of ['cvrtnik', 'vafelj', 'ponev']) {
      const s = g.stanjeNaprave(n).stanje; if (s !== 'peceno' && s !== 'zazgano') continue;
      if (n === 'ponev' && s === 'peceno') continue; // palačinko obrne nadaljujDelo
      this.pojdi('stedilnik');
      if (n === 'cvrtnik') { if (g.tek!.cvrtnikZaprt) { this.ok(g.preklopiCvrtnik(false)); this.cas(0.8); } } else if (n === 'vafelj' && g.tek!.vafeljZaprt) { this.ok(g.preklopiVafelj(false)); this.cas(0.8); }
      for (const p of g.vNapravi(n)) {
        if (p.stanje === 'zazgano') { this.ok(g.vzemi('desna', p.id)); this.cas(1); this.ok(g.vKos('desna')); continue; }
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
    for (const v of n.vrstice) {
      if (this.zavirajCilj(v.izdelek)) return false;
      let z = this.zaloga(v.izdelek);
      if (v.izdelek === 'caj' && n.limona === false) z = z.filter((p) => !p.limona);
      if (z.length < v.n) return false;
      izbrani.push(...z.slice(0, v.n));
    }
    // s pladnja odstrani, kar ne sodi v to naročilo
    for (let i = 0; i < 8; i++) { const x = g.na(`prodaja.${i}`); if (x && !izbrani.includes(x)) { const m = g.prostaPolica(); if (jePijaca(x.ref as IzdelekId) || !m) { this.ok(g.vzemi('desna', x.id)); this.ok(g.vKos('desna')); } else this.prenesi(x, m, 'vitrina'); } }
    for (let j = 0; j < 3; j++) { // odprt paket prejšnjega gosta razpakira
      const k = g.na(`paket.${j}`); if (!k || !g.vsebina(k).length) continue;
      if (!k.odprt) this.ok(g.preklopiPaket(k.id));
      for (const x of g.vsebina(k)) { const m = g.prostaPolica(); if (!m) this.vKos(x); else if (!this.prenesi(x, m, 'vitrina')) return true; if (this.konec) return true; }
      return true;
    }
    if (n.vrstice.some((v) => v.izdelek === 'caj') && n.limona) for (const p of izbrani) if (p.ref === 'caj' && !p.limona) { this.pojdi(this.postajaPredmeta(p)); if (this.ok(g.vzemiSestavino('desna', 'limona'))) { this.cas(this.tempo.prijem); if (!this.ok(g.uporabiSestavino('desna', p.id))) g.varnoOdlozi('desna'); } }
    const jedi = izbrani.filter((p) => !jePijaca(p.ref as IzdelekId)), pijace = izbrani.filter((p) => jePijaca(p.ref as IzdelekId));
    const naPladenj = (p: Predmet): boolean => { if (p.mesto.startsWith('prodaja.')) return true; for (let i = 0; i < 8; i++) if (!g.na(`prodaja.${i}`)) return this.prenesi(p, `prodaja.${i}`, 'prodaja'); return false; };
    if (n.embalaza !== 'brez') {
      const st = Math.max(1, n.paketov);
      for (let j = 0; j < st; j++) {
        const del = jedi.slice(Math.floor((j * jedi.length) / st), Math.floor(((j + 1) * jedi.length) / st));
        this.pojdi('prodaja'); const m = `paket.${j}`; const star = g.na(m);
        if (star) { if (g.vsebina(star).length) { this.ok(g.vzemi('desna', star.id)); this.ok(g.vKos('desna')); return true; } }
        if (!g.na(m)) { if (!this.ok(g.vzemiEmbalazo('desna', n.embalaza))) return false; this.cas(this.tempo.prijem); if (!this.ok(g.poloti('desna', m))) { g.varnoOdlozi('desna'); return false; } }
        const pk = g.na(m)!;
        if (pk.ref !== n.embalaza) { this.ok(g.vzemi('desna', pk.id)); this.ok(g.vKos('desna')); return true; }
        for (const p of del) { let mm: string | null = null; for (let q = 0; q < 6 && !mm; q++) if (!g.na(`paket:${pk.id}/${q}`)) mm = `paket:${pk.id}/${q}`; if (!mm || !this.prenesi(p, mm, 'prodaja')) return true; }
        this.ok(g.preklopiPaket(pk.id)); this.cas(0.8); if (this.konec) return true;
      }
    } else for (const p of jedi) if (!naPladenj(p)) return true;
    for (const p of pijace) if (!naPladenj(p)) return true;
    this.pojdi('prodaja'); this.cas(0.6); if (this.konec) return true;
    this.ok(g.placaj()); return true;
  }

  private opravi(p: Predmet, k: Korak): boolean {
    const g = this.g;
    this.pojdi(k.postaja);
    if (k.sestavina && k.op !== 'stisni') {
      const s = k.sestavina, id = p.id, korak = p.korak;
      if (k.op === 'namazi' || k.op === 'nalij') {
        if (!this.ok(g.vzemiSestavino('desna', s))) return false; this.cas(this.tempo.prijem);
        for (let i = 0; i < k.enot && g.predmet(id)?.korak === korak; i++) { this.cas(this.tempo.enota); if (this.konec) return true; if (!this.ok(g.uporabiSestavino('desna', id))) break; }
        if (g.vRoki('desna')) g.varnoOdlozi('desna');
      } else {
        const naKos = (): void => { if (!this.ok(g.vzemiSestavino('desna', s))) return; this.cas(this.tempo.prijem); if (!this.konec && !this.ok(g.uporabiSestavino('desna', id))) g.varnoOdlozi('desna'); };
        naKos();
      }
      return true;
    }
    if (k.op === 'stisni') { if (this.ok(g.vzemiSestavino('desna', 'pomaranca'))) { this.cas(this.tempo.prijem + 0.5); if (!this.ok(g.uporabiSestavino('desna', p.id))) g.varnoOdlozi('desna'); } return true; }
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
      const k = korakKosa(p)!;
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
    const daj = (v: 'jagoda' | 'borovnica' | 'svecka', n: number): void => { for (let i = 0; i < n && !this.konec; i++) if (this.ok(g.vzemiOkras('desna', v))) { this.cas(this.tempo.prijem); if (!this.ok(g.okrasi(p.id, { v, kot: (i / n) * 6.28, r: 0.35 }, 'desna'))) g.varnoOdlozi('desna'); } };
    daj('jagoda', z.jagode ?? 0); daj('borovnica', z.borovnice ?? 0); daj('svecka', z.svecke ?? 0);
    if (z.posip) this.ok(g.okrasi(p.id, { v: 'posip', kot: 0, r: 0.5 }));
    return true;
  }

  private izSklede(): boolean {
    const g = this.g, s = g.skleda, z = s.zmes; if (!z || g.tek!.mesalnik.deluje) return false;
    const r = RECEPTI[z.izdelek], k = r.koraki[0]!;
    if (r.mesanica!.vrsta === 'testo') {
      for (let i = 0; i < 6; i++) if (g.na(`deska.${i}`)) return false; if (g.na('deska.velika')) return false;
      this.pojdi('mesanje'); if (!this.ok(g.vzemiIzSklede('desna'))) return false; this.cas(this.tempo.prijem); this.pojdi('testo'); if (this.konec) return true;
      const m = jeVelik(g.vRoki('desna')!) ? 'deska.velika' : 'deska.0'; if (!this.ok(g.poloti('desna', m))) g.varnoOdlozi('desna'); return true;
    }
    let cilj: string | null = null;
    if (k.postaja === 'testo') { const t = this.pekacPriTestu(); if (t) { const vz = { v: 'kos', ref: z.izdelek, korak: 0, id: -1, mesto: '', varno: '' } as Predmet; cilj = this.prosto(t, vz); } }
    else if (z.izdelek === 'palacinka') cilj = g.na('ponev.0') ? null : 'ponev.0';
    else if (!g.na('vafelj.0')) { if (g.tek!.vafeljZaprt) { this.pojdi('stedilnik'); this.ok(g.preklopiVafelj(false)); } cilj = 'vafelj.0'; }
    if (!cilj) return false;
    this.pojdi('mesanje'); if (!this.ok(g.vzemiIzSklede('desna'))) return false; this.cas(this.tempo.prijem); this.pojdi(k.postaja); if (this.konec) return true;
    if (!this.ok(g.poloti('desna', cilj))) g.varnoOdlozi('desna'); return true;
  }

  /** Končane izdelke pospravi v vitrino, pijače na pladenj. */
  private pospravi(samoPekac?: number): boolean {
    const g = this.g;
    for (const p of this.kosi((x) => jeKoncan(x) && this.dosegljiv(x) && !jePijaca(x.ref as IzdelekId) && !x.mesto.startsWith('vitrina') && !x.mesto.startsWith('prodaja') && !x.mesto.startsWith('paket') && (samoPekac === undefined || x.mesto.startsWith(`pekac:${samoPekac}/`)))) {
      const m = g.prostaPolica(); if (m) return this.prenesi(p, m, 'vitrina');
      return this.zavrziOdvec();
    }
    const slaba = this.kosi((x) => jePijaca(x.ref as IzdelekId) && jeKoncan(x) && (x.kakovost ?? 1) < 0.5)[0]; // ohlajen ali pregrenak napitek
    if (slaba) return this.vKos(slaba);
    return false;
  }

  private vKos(p: Predmet): boolean { this.pojdi(this.postajaPredmeta(p)); if (!this.ok(this.g.vzemi('desna', p.id))) return false; this.cas(this.tempo.prijem); return this.ok(this.g.vKos('desna')); }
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
        this.pojdi('pijace'); if (!this.ok(g.vzemiPosodo('desna', r.posoda))) continue; this.cas(this.tempo.prijem); if (!this.ok(g.poloti('desna', m))) g.varnoOdlozi('desna'); return true;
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
      if (!this.ok(g.vzemiSestavino('desna', x as SestavinaId))) return false; this.cas(this.tempo.prijem); if (this.konec) return true;
      if (!this.ok(g.dodajVSkledo('desna'))) { g.varnoOdlozi('desna'); return false; }
    }
    this.cas(0.5); return !this.konec && this.ok(g.zazeniMesalnik());
  }
}
