import { Igra } from '../core/igra';
import { ROKI, rokaIgralca } from '../core/roke';
import type { Dogodek, Izid, Shranjeno } from '../core/stanje';
import type { Roka } from '../core/tipi';
import { besedila } from '../data/besedila';
import { izlociSpremembe, podpis, uporabiSpremembe, type Razlika } from './protokol';
import type { Soba } from './soba';
import { izvediUkaz, jeUkaz, posljiKotUkaz, PRIJEMI_VIROV, type Ukaz } from './ukazi';

interface Odgovor { n: number; razlog?: string }
interface Paket {
  t: 'stanje';
  n: number;
  vse?: Shranjeno;
  delta?: Razlika;
  podpis?: number;
  premor: boolean;
  svet: number;
  kot: number;
  dogodki: Dogodek[];
  odgovori: Odgovor[];
  doUkaza: number;
}
interface Odziv {
  tek(): Igra;
  kot(): number;
  nastavKot(kot: number): void;
  sprememba(prej: Shranjeno | null, zdaj: Shranjeno): void;
  dogodki(d: Dogodek[]): void;
  opozorilo(razlog: string): void;
}

const DA = { ok: true } as const;

export class SkupnaIgra {
  readonly zrcalo = new Igra();
  readonly pogled: Igra;
  private stanje: Shranjeno | null = null;
  private n = 0;
  private zaporedna = 0;
  private zadnjiUkaz = 0;
  private ukazi: Ukaz[] = [];
  /** Osebni ID napovedi se lahko razlikuje od ID-ja, ki ga je dodelil gostitelj. */
  private napovedani = new Map<number, number>();
  private ustvarjeni = new Map<number, number>();
  private odgovori: Odgovor[] = [];
  private dogodki: Dogodek[] = [];
  private cas = -Infinity;
  private zahtevanoOb = -Infinity;
  private cast = 0;
  private samoLokalniNamigi = new Set<string>();
  private vlece = false;
  private zahtevaniKot: number | null = null;
  private gostVSeji = false;

  constructor(readonly soba: Soba, private odziv: Odziv) {
    this.pogled = new Proxy(this.zrcalo, {
      get: (g, k, p) => {
        if (k === 'vRoki') return (r: Roka) => g.vRoki(rokaIgralca(2, r));
        if (k === 'namig') return (n: string) => {
          if (this.samoLokalniNamigi.has(n)) return false;
          this.samoLokalniNamigi.add(n); return true;
        };
        if (jeUkaz(k)) return (...a: unknown[]) => this.odposlji(String(k), a);
        const x: unknown = Reflect.get(g, k, p);
        return typeof x === 'function' ? x.bind(g) : x;
      },
    });
    soba.obPodatkih = (d) => this.prejmi(d);
  }

  obPovezavi(): void {
    this.stanje = null; this.n = 0; this.zadnjiUkaz = 0; this.ukazi.length = 0;
    this.odgovori.length = 0; this.dogodki.length = 0; this.cas = -Infinity;
    this.napovedani.clear(); this.ustvarjeni.clear();
    this.zahtevanoOb = -Infinity;
    if (this.soba.vloga === 'gost') this.zahtevajStanje();
    else this.posodobi(true);
  }

  obPrekinitvi(): void {
    if (this.soba.vloga === 'gostitelj') this.varnoOdloziGosta();
    else {
      this.ukazi.length = 0; this.napovedani.clear();
      if (this.stanje) this.zrcalo.prejmiStanje(this.stanje, this.zrcalo.svet);
      this.zrcalo.premor = true;
    }
  }

  prisoten(v: boolean): void {
    this.soba.poslji({ t: 'prisoten', v });
  }

  private varnoOdloziGosta(): void {
    const g = this.odziv.tek();
    if (g.tek) for (const r of ROKI) g.varnoOdlozi(rokaIgralca(2, r));
    this.gostVSeji = false;
  }

  dodajDogodke(d: Dogodek[]): void {
    if (this.soba.vloga === 'gostitelj' && this.soba.stanje === 'skupaj') this.dogodki.push(...d);
  }

  vrti(kot: number, vlece: boolean): void {
    if (this.soba.vloga !== 'gost' || !this.zrcalo.tek || this.zrcalo.premor) return;
    if (vlece) this.zahtevaniKot = kot;
    if (this.vlece && !vlece) this.zahtevaniKot = kot;
    this.vlece = vlece;
    const ob = performance.now();
    if (this.zahtevaniKot !== null && ob - this.cast > 75 &&
        this.soba.poslji({ t: 'stojalo', kot: this.zahtevaniKot % (2 * Math.PI), seme: this.zrcalo.tek.seme })) {
      this.cast = ob; this.zahtevaniKot = null;
    }
  }

  posodobi(takoj = false): void {
    if (this.soba.vloga !== 'gostitelj' || this.soba.stanje !== 'skupaj') return;
    const ob = performance.now();
    if (!takoj && ob - this.cas < 100) return;
    // Ob zastoju ne kloniraj sveta v vsaki sličici. Osnova in dogodki
    // se spremenijo šele po uspešnem pošiljanju.
    this.cas = ob;
    if (this.soba.zasedenKanal) return;
    const g = this.odziv.tek(), s = g.izvozi();
    const stari = this.stanje;
    const vse = !stari || stari.tek?.seme !== s.tek?.seme || (stari.tek === null) !== (s.tek === null);
    const n = this.n + 1;
    const p: Paket = {
      t: 'stanje', n, ...(vse ? { vse: s } : { delta: izlociSpremembe(stari, s) }),
      ...(n % 50 === 0 ? { podpis: podpis(s) } : {}),
      premor: g.premor, svet: g.svet, kot: this.odziv.kot(), dogodki: this.dogodki, odgovori: this.odgovori, doUkaza: this.zadnjiUkaz,
    };
    if (!this.soba.poslji(p)) return;
    this.stanje = s; this.n = n; this.dogodki = []; this.odgovori = [];
  }

  private odposlji(ime: string, a: unknown[]): unknown {
    const b = besedila.dvoje;
    if (ime === 'varnoOdlozi' && this.ukazi.some((u) =>
      ['poloti', 'spusti', 'vKos', 'varnoOdlozi'].includes(u.ime) && u.a[0] === a[0])) return DA;
    const u = posljiKotUkaz(this.zrcalo, ++this.zaporedna, ime, a);
    if (!u || this.ukazi.length >= 100) return { ok: false, razlog: b.dejanjeNiUspelo };
    if (u.drzi !== undefined) u.drziPo = this.napovedani.get(u.drzi);
    if (ime === 'vzemi') u.vzemiPo = this.napovedani.get(u.a[1] as number);
    if (!this.soba.poslji({ t: 'ukaz', u })) return { ok: false, razlog: b.dejanjeNiUspelo };
    this.ukazi.push(u);
    this.napovej(u);
    return ime === 'zloziVVitrino' ? { zlozenih: 1, ostalo: 0 } : DA;
  }

  private napovej(u: Ukaz): void {
    if (!this.zrcalo.tek || u.seme !== this.zrcalo.tek.seme) return;
    if (u.ime === 'vzemi') {
      const [r, id, mesto] = u.a as [Roka, number, string];
      const napovedanId = u.vzemiPo == null ? id : [...this.napovedani].find(([, n]) => n === u.vzemiPo)?.[0];
      if (napovedanId !== undefined) this.zrcalo.vzemi(rokaIgralca(2, r), napovedanId, mesto);
    } else if (PRIJEMI_VIROV.has(u.ime)) {
      const i = izvediUkaz(this.zrcalo, u) as Izid;
      if (i.ok) {
        const p = this.zrcalo.vRoki(rokaIgralca(2, u.a[0] as Roka));
        if (p) this.napovedani.set(p.id, u.n);
      }
    }
    this.zrcalo.preberiDogodke();
  }

  private razresiPrijeme(u: Ukaz): Ukaz {
    const a = Array.isArray(u.a) ? [...u.a] : u.a;
    if (u.ime === 'vzemi' && u.vzemiPo != null && Array.isArray(a)) a[1] = this.ustvarjeni.get(u.vzemiPo);
    return { ...u, a, drzi: u.drziPo == null ? u.drzi : this.ustvarjeni.get(u.drziPo) };
  }

  private zahtevajStanje(): void {
    // Med čakanjem na celoten posnetek lahko prispe še več neuporabnih razlik.
    const ob = performance.now();
    if (ob - this.zahtevanoOb >= 1000 && this.soba.poslji({ t: 'zahtevaj' })) this.zahtevanoOb = ob;
  }

  private prejmi(d: Record<string, unknown>): void {
    if (this.soba.vloga === 'gostitelj') {
      if (d.t === 'zahtevaj') { this.stanje = null; this.posodobi(true); return; }
      if (d.t === 'prisoten') {
        if (d.v === true) this.gostVSeji = true;
        else this.varnoOdloziGosta();
        return;
      }
      const g = this.odziv.tek();
      if (d.t === 'stojalo' && this.gostVSeji && g.tek && !g.premor && d.seme === g.tek.seme &&
          typeof d.kot === 'number' && Number.isFinite(d.kot) && Math.abs(d.kot) <= 7) this.odziv.nastavKot(d.kot);
      if (d.t !== 'ukaz' || !d.u || typeof d.u !== 'object' || !this.gostVSeji) return;
      const u = d.u as Ukaz;
      if (!Number.isSafeInteger(u.n) || u.n <= this.zadnjiUkaz || typeof u.ime !== 'string' || this.odgovori.length >= 120) return;
      this.zadnjiUkaz = u.n;
      try {
        const kandid = this.razresiPrijeme(u);
        const i = izvediUkaz(g, kandid) as Izid | undefined;
        if (i?.ok && PRIJEMI_VIROV.has(u.ime)) {
          const p = g.vRoki(rokaIgralca(2, u.a[0] as Roka));
          if (p) this.ustvarjeni.set(u.n, p.id);
          if (this.ustvarjeni.size > 128) this.ustvarjeni.delete(this.ustvarjeni.keys().next().value!);
        }
        this.odgovori.push({ n: u.n, ...(i?.ok === false && i.razlog ? { razlog: i.razlog } : {}) });
      } catch {
        this.odgovori.push({ n: u.n, razlog: besedila.dvoje.dejanjeNiUspelo });
      }
      return;
    }

    if (d.t !== 'stanje') return;
    const p = d as unknown as Paket;
    if (!p.vse && (!this.stanje || p.n !== this.n + 1 || !p.delta)) { this.zahtevajStanje(); return; }
    const s = p.vse ?? uporabiSpremembe(this.stanje!, p.delta!);
    if (p.podpis !== undefined && podpis(s) !== p.podpis) { this.zahtevajStanje(); return; }
    if (p.vse) this.zahtevanoOb = -Infinity;
    const prej = this.stanje;
    this.stanje = s; this.n = p.n;
    const ack = new Map(p.odgovori.map((o) => [o.n, o]));
    this.ukazi = this.ukazi.filter((u) => {
      const o = ack.get(u.n);
      if (o?.razlog) this.odziv.opozorilo(o.razlog);
      return !o && u.n > p.doUkaza && u.seme === s.tek?.seme;
    });
    const prejPremor = this.zrcalo.premor;
    this.zrcalo.prejmiStanje(s, p.svet);
    this.zrcalo.premor = p.premor;
    if (prej?.tek && s.tek && !s.tek.koncan && p.premor && !prejPremor) this.odziv.opozorilo(besedila.dvoje.gostiteljPremor);
    this.napovedani.clear();
    for (const u of this.ukazi) this.napovej(u);
    this.odziv.sprememba(prej, s);
    if (!this.vlece) this.odziv.nastavKot(p.kot);
    this.odziv.dogodki(p.dogodki);
  }
}
