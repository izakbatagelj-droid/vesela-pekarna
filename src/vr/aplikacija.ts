import { ReferenceSpaceType, SessionMode, VisibilityState, World, createSystem } from '@iwsdk/core';
import { Color, Group, Quaternion, Vector3, type Object3D } from 'three';
import { Igra, IMENA_SESTAVIN, novProfil } from '../core/igra';
import { jeKoncan, zelje } from '../core/narocila';
import { brskalnikovaHramba, Shramba, type Mesto } from '../core/shramba';
import { GOSTJE, KOVANCI, kolicina, manjkaGlagol, steto, VALOVI, zacetnica } from '../core/slovnica';
import { RAZLICICA, type Dogodek, type Nacin, type Shranjeno, type Tek, type Tezavnost } from '../core/stanje';
import { PRAVILA } from '../core/tezavnost';
import type { IzdelekId } from '../core/tipi';
import { DNEVI } from '../data/dnevi';
import { DOSEZKI } from '../data/dosezki';
import { IZDELKI, IZDELEK_IDS } from '../data/izdelki';
import { CENE_VIDEZA, NADGRADNJE, type NadgradnjaId, type VidezId } from '../data/nadgradnje';
import { POGLAVJA, poglavjeDneva } from '../data/poglavja';
import { CILJI, PLOSCE, SOBA } from '../data/postavitev';
import { RECEPTI } from '../data/recepti';
import { STRANKE, STRANKA_IDS } from '../data/stranke';
import { MINI, oder, ustvariMini, type MiniId, type MiniIgra, type RokaVnos } from '../minigre';
import type { Stran } from '../stran';
import { konicaOrodja, narediIkone } from '../view/hrana';
import { nastaviIzris } from '../view/kit/svetloba';
import { KrmilnikVadnice, naloziLike, portreti, Rokavica } from '../view/liki';
import { IMENA_VIDEZA, type Videz } from '../view/okolje';
import * as U from '../view/vmesnik';
import { Zvok, type Ucinek } from '../view/zvok';
import { Gostje } from './gostje';
import { Interakcija } from './interakcija';
import { NapisRoke } from './napis';
import { Kazalci } from './plosce';
import { Predmeti } from './predmeti';
import { Prizor } from './prizor';
import { Teleport } from './teleport';
import type { Krog } from './hoja';
import { Puscica } from './puscica';
import { snov, uciSe, vodi, zna, type Kazalec } from '../core/vodnik';
import { KORAKI_VADNICE, NAMIGI, Vadnica } from './vadnica';
import { Vnos } from './vnos';
import { cenaKosarice, znaneSestavine, type Kosarica } from '../core/dobava';
import { CENE_ZAVOJEV, SKATEL, V_SKATLI } from '../data/dobava';
import type { SestavinaId } from '../core/tipi';
import { kosGovora, kosiGovora } from '../core/govor';
import { ZGODBICE } from '../data/pogovori';
import type { StrankaId } from '../data/stranke';
import { besedila } from '../data/besedila';
import { SkupnaIgra } from '../skupaj/igra';
import type { Soba, StanjeSobe } from '../skupaj/soba';
import type { DelPoze, Poza } from '../skupaj/protokol';
import { Soigralec } from './soigralec';
import { jeRoka } from '../core/roke';

type Zaslon = 'skupaj' | 'mesta' | 'novaIgra' | 'meni' | 'dnevi' | 'uvod' | 'povzetek' | 'slavje' | 'premor' | 'nastavitve' | 'trgovina' | 'dobava' | 'okraski' | 'dosezki' | 'mini' | 'miniNavodila' | 'miniRezultat' | 'pomoc' | 'knjiga' | 'kako' | 'sumniki' | 'vprasanje';
type VrstaP = 'zaslon' | 'premor' | 'pomoc' | 'kako' | 'sumniki';
const VRSTA_P: Partial<Record<Zaslon, VrstaP>> = { premor: 'premor', pomoc: 'pomoc', kako: 'kako', sumniki: 'sumniki', vprasanje: 'premor' };
const IME_NACINA: Record<Nacin, string> = { zgodba: besedila.aplikacija.zgodba, neskoncni: besedila.aplikacija.neskoncniDan, brezCasa: besedila.aplikacija.brezCasa, prosto: besedila.aplikacija.prostoPecenje };
const IME_PREDPASNIKA = { ime: besedila.aplikacija.predpasnik, razlicice: [besedila.aplikacija.turkizen, besedila.aplikacija.koralen, besedila.aplikacija.rumenSPikami, besedila.aplikacija.crtast] as const };
const BARVE_VIDEZA: Record<VidezId, string[][]> = {
  stene: [['#F9E7CB', '#E98A6E'], ['#CFE6DA', '#F9E7CB'], ['#F7CFC4', '#FFF0D4'], ['#BFD8E8', '#FFF0D4']], tla: [['#C98546', '#CFE3CF'], ['#9A5F35', '#F3D9C0'], ['#D8B98C', '#F2B8A6'], ['#8A6A54', '#BFD2DC']],
  pult: [['#C98546', '#FFF0D4'], ['#8F5A34', '#8FC9B4'], ['#E0B98A', '#F7B7A8'], ['#6E4A34', '#D9A441']], luci: [['#FFF0D4'], ['#F36D54'], ['#338D81'], ['#D9A441']], rastline: [['#6FAA3C'], ['#F2F2EA', '#6FAA3C'], ['#A78BD0', '#6FAA3C'], ['#F39BB0', '#6FAA3C']],
  izvesek: [['#C98546', '#FFD348'], ['#338D81', '#FFF0D4'], ['#F36D54', '#FFF0D4'], ['#D9A441', '#07383A']], predpasnik: [['#338D81'], ['#F36D54'], ['#FFD348'], ['#FFF0D4', '#338D81']],
};
const ROKAVI = [0xf36d54, 0x338d81, 0xffd348, 0xfbe9cf] as const;
const vel = (u: string): string => zacetnica(u);

/** Poveže pravila, prikaz, vnose, menije, zvok in shranjevanje. */
export class Aplikacija {
  g = new Igra(); readonly shramba = new Shramba(brskalnikovaHramba()); mesto: Mesto | null = null;
  private soba: Soba | null = null;
  private skupna: SkupnaIgra | null = null;
  private soigralec: Soigralec | null = null;
  private predSkupno: Igra | null = null;
  private brezSobe = '';
  private pozaOb = -Infinity;
  private pozaN = 0;
  private qPoze = new Quaternion();
  private pPoze = new Vector3();
  private tSoba: U.Plosca | null = null;
  private stanjeSobe = '';
  private get semGost(): boolean { return this.soba?.vloga === 'gost'; }
  readonly vnos: Vnos; readonly prizor: Prizor; readonly predmeti: Predmeti; readonly gostje: Gostje; readonly inter: Interakcija; readonly teleport: Teleport; readonly kazalci: Kazalci; readonly zvok = new Zvok(); readonly vadnica = new Vadnica(() => this.g);
  zaslon: Zaslon | null = null; private sklad: Zaslon[] = [];
  private plosce = new Map<VrstaP, U.Plosca>(); private odprta: U.Plosca | U.Knjiga | null = null;
  private knjiga = new U.Knjiga(); private kartica = new U.KarticaRecepta(); private knjigaRecept: IzdelekId = 'kruh';
  private tNarocila = U.ustvariPlosco('tablaNarocil'); private tStanje = U.ustvariPlosco('stanje'); private tKako = U.ustvariPlosco('kako'); private tVadnica = U.ustvariPlosco('vadnica'); private tObvestilo = U.ustvariPlosco('obvestilo'); private tMeritev = U.ustvariPlosco('zmogljivost'); private tRazveljavi: Record<'mesanje' | 'okras', U.Plosca>;
  private tDobava = new U.Plosca(0.34, 0.13, 1400, { polmer: 0.035, debelina: 0.016 }); private kosarica: Kosarica = {}; private dobSporocilo = '';
  private tTrgovina = new U.Plosca(0.36, 0.24, 1400, { polmer: 0.04, debelina: 0.018 });
  private krmilnika = { leva: new KrmilnikVadnice('leva'), desna: new KrmilnikVadnice('desna') }; readonly rokavice = { leva: new Rokavica('leva'), desna: new Rokavica('desna') };
  private ikone = new Map<string, HTMLCanvasElement>(); private kljuci = new Map<string, string>(); private obvestila: U.ModelObvestila[] = []; private obvestiloDo = 0;
  private glava = new Vector3(0, 1.6, 0); private smer = new Vector3(0, 0, -1); private gor = new Vector3(0, 1, 0);
  private sidro = { leva: new Group(), desna: new Group() }; private sidriSobe = { leva: new Group(), desna: new Group() }; private dvig = { leva: 0, desna: 0 }; private qi = new Quaternion();
  private napisi = { leva: new NapisRoke(), desna: new NapisRoke() }; private zanemarjena = 0; private osvezitevCez = 0; private namigCez = 0; private zv3 = new Vector3();
  private uiKoren = new Group(); private t = 0; private umeriCez = -1; private zadnjeShranjevanje = 0; private opozoriloShrambe: string | null = null; private izbranDan = 1; private izbranNacin: Nacin = 'zgodba';
  private novaIgraNa: Mesto = 1; private novaTezavnost: Tezavnost = 'srednja'; private potrdiBrisanje: Mesto | null = null; private vprasanje: { m: U.Potrditev; da: () => void } | null = null;
  private okrasSkupina: VidezId = 'stene'; private okrasIzbran = 0; private predogled = false; private dosSkupina: U.SkupinaDosezkov = 'peka'; private dosStran = 0; private trgSporocilo = ''; private potrdiZakljucek = false;
  private mini: MiniIgra | null = null; private miniId: MiniId = 'lovljenje'; private miniMirna = false; private miniOder: Group | null = null; private miniKoren = new Group(); private miniRokeV: Record<'leva' | 'desna', RokaVnos>; private miniNovRekord = false;
  /** Stanje dneva, ki počaka med prostim pečenjem, vadnico ali drugim načinom. */
  private odlozen: Tek | null = null; private poVadnici: (() => void) | null = null;
  private brezNapredka = 0; private zadnjaPoteza = ''; private meriIzris: number[] = []; meritev = false; private zadnjiMeritevIzpis = 0; private casRisanja = 0;
  /** Povprečja zadnje sekunde za razvojni prikaz in preizkuse. */
  zmogljivost = { ms: 0, p95: 0, klici: 0, trikotniki: 0 };

  private constructor(readonly world: World, private stran: Stran | null) {
    const { scene, renderer } = world; this.vnos = new Vnos(world); this.uiKoren.name = 'vmesnik';
    this.prizor = new Prizor(renderer, scene);
    const igr = world.player, roka = this.sidro; igr.gripSpaces.left.add(roka.leva); igr.gripSpaces.right.add(roka.desna);
    this.predmeti = new Predmeti(this.prizor.okvirji, { roka: { 'roka.leva': roka.leva, 'roka.desna': roka.desna, 'roka2.leva': this.sidriSobe.leva, 'roka2.desna': this.sidriSobe.desna }, stojalo: this.prizor.stojalo.plosca, robot: this.prizor.robot.pladenj, svet: scene }, () => this.g);
    this.gostje = new Gostje(() => this.ikone, () => this.glava); this.teleport = new Teleport(world, this.vnos, this.prizor.talni);
    const zv = (u: Ucinek, p?: Vector3, moc = 1): void => this.zvok.ucinek(u, { ...(p ? { na: [p.x, p.y, p.z] } : {}), moc });
    this.kazalci = new Kazalci(this.vnos, (x) => !!this.g.tek && !!this.g.vRoki(x), (x) => this.inter.zaseden[x], (u, p) => zv(u, p, 0.7));
    this.inter = new Interakcija(() => this.g, this.vnos, this.prizor, this.predmeti, {
      zvok: zv, sporocilo: (b) => this.obvesti({ vrsta: 'namig', naslov: b }, true), tresljaj: (r, m, ms) => { if (this.g.profil.nastavitve.vibracije) this.vnos.tresljaj(r, m, ms); }, delci: (v, p, m) => this.prizor.delci.sprozi(v, p, m),
    });
    this.gostje.usta = (l, na) => this.zvok.usta(l, na); this.gostje.obVstopu = (l) => { void this.zvok.pripraviGlas(l); };
    this.inter.gost = (v) => this.gostje.glavaPriPultu(this.g, v);
    this.inter.obNapravi = (n) => this.namigNaprave(n);
    for (const r of ['leva', 'desna'] as const) roka[r].add(this.rokavice[r].koren);
    this.tRazveljavi = { mesanje: new U.Plosca(0.2, 0.075, 1500, { polmer: 0.03, debelina: 0.012 }), okras: new U.Plosca(0.2, 0.075, 1500, { polmer: 0.03, debelina: 0.012 }) };
    scene.add(this.gostje.koren, this.inter.koren, this.teleport.koren, this.puscica.koren, this.kazalci.koren, this.uiKoren, this.miniKoren);
    for (const p of [this.tNarocila, this.tStanje, this.tKako, this.tVadnica, this.tObvestilo, this.tMeritev, this.kartica, this.knjiga]) { p.koren.visible = false; this.uiKoren.add(p.koren); }
    this.knjiga.koren.userData.velikost = [this.knjiga.sirina, this.knjiga.visina]; this.tObvestilo.koren.userData.velikost = [this.tObvestilo.sirina, this.tObvestilo.visina];
    for (const k of ['mesanje', 'okras'] as const) { const p = this.tRazveljavi[k]; p.narisi((c, w, h, d) => U.risba.gumb(c, d, { id: 'razveljavi', napis: besedila.aplikacija.razveljavi, ikona: 'levo', x: 10, y: 8, w: w - 20, h: h - 16, vrsta: 'pomozni', vel: 24 })); this.prizor.okvirji.na(k).add(p.koren); p.koren.position.set(k === 'okras' ? 0.0 : -0.2, 0.014, k === 'okras' ? 0.2 : 0.23); p.koren.rotation.x = -1.1; this.kazalci.prijavi(p, () => { const i = this.inter.razveljavi(k); if (!i.ok && i.razlog) this.obvesti({ vrsta: 'namig', naslov: i.razlog }, true); else this.zvok.ucinek('obrni'); }); }
    // tablica ob lutki: trgovina in okraski sta dosegljiva tudi sredi dneva
    this.tTrgovina.narisi((c, w, h, d) => { U.risba.gumb(c, d, { id: 'trgovina', napis: besedila.aplikacija.trgovina, ikona: 'vrecka', x: 16, y: 16, w: w - 32, h: h / 2 - 24, vrsta: 'glavni', vel: 32 }); U.risba.gumb(c, d, { id: 'okraski', napis: besedila.aplikacija.okraski, ikona: 'copic', x: 16, y: h / 2 + 4, w: w - 32, h: h / 2 - 24, vrsta: 'pomozni', vel: 32 }); });
    this.prizor.okvirji.na('trgovina').add(this.tTrgovina.koren); this.tTrgovina.koren.position.set(-0.6, 0.46, 0.4); this.tTrgovina.koren.rotation.y = 0.35; this.kazalci.prijavi(this.tTrgovina, (id) => { if (this.vadnica.aktivna) return; if (id === 'okraski') this.okrasIzbran = this.g.profil.videz[this.okrasSkupina]; this.trgSporocilo = ''; this.odpri(id as 'trgovina'); });
    this.tDobava.narisi((c, w, h, d) => U.risba.gumb(c, d, { id: 'dobava', napis: besedila.dobava.gumb, ikona: 'vrecka', x: 14, y: 14, w: w - 28, h: h - 28, vrsta: 'glavni', vel: 30 }));
    this.prizor.tablicaDobave.add(this.tDobava.koren); this.tDobava.koren.rotation.x = -0.12; this.kazalci.prijavi(this.tDobava, () => this.odpriDobavo());
    for (const k of [this.krmilnika.leva, this.krmilnika.desna]) { k.koren.visible = false; this.uiKoren.add(k.koren); }
    const T = this.prizor.okolje.mestoTable, daj = (p: U.Plosca, l: readonly [number, number, number, number]): void => { p.koren.position.set(l[0], l[1], l[2]); p.koren.rotation.y = l[3]; p.koren.visible = true; };
    daj(this.tStanje, [1.2, 1.5, -0.98, -0.42]); void T.cilj; daj(this.tNarocila, T.narocila); daj(this.tKako, T.navodila); this.tKako.koren.scale.setScalar(0.72); U.tablaKakoIgram(this.tKako, { gumbi: false, hoja: true }, this.ikone);
    this.kazalci.prijavi(this.kartica, () => this.g.pripniRecept(null));
    const rv = (): RokaVnos => ({ p: new Vector3(), q: this.vnos.leva.q.clone(), sprozilec: false, sprozilecPritisk: false, prijem: false, prijemPritisk: false, prijemSpust: false, veljavna: false }); this.miniRokeV = { leva: rv(), desna: rv() };
    for (const r of ['leva', 'desna'] as const) this.uiKoren.add(this.napisi[r].plosca.koren);
    this.teleport.odprto = (i) => (i === 5 ? this.g.stPecic() > 1 : i === 10 ? this.g.mestVitrine() > 12 : true);
    this.teleport.obTeleportu = (i) => { zv('teleport'); this.inter.prekini(); if (this.vadnica.aktivna) this.postaviVadnico(); this.vadniKorak(this.vadnica.javi('teleport', CILJI[i]!.postaja)); }; this.teleport.obPrihodu = () => { this.inter.prekini(); if (this.vadnica.aktivna) this.postaviVadnico(); };
    this.teleport.ovire = () => this.ovire(); this.teleport.obObratu = () => { zv('obrat'); this.vadniKorak(this.vadnica.javi('obrat')); };
    this.poMenjaviDneva(); // takoj uporabi tudi svetlobo in videz prvega poglavja
  }

  static async ustvari(posoda: HTMLElement, stran: Stran | null, napredek: (d: number) => void): Promise<Aplikacija> {
    const world = await World.create(posoda, {
      xr: { sessionMode: SessionMode.ImmersiveVR, referenceSpace: { type: ReferenceSpaceType.LocalFloor, required: true }, offer: import.meta.env.DEV ? 'once' : 'none', features: { handTracking: false, layers: true } },
      render: { fov: 60, near: 0.05, far: 160, camera: { position: [0, 1.6, 0.1], lookAt: [0, 1.25, -2] } }, input: { canvasPointerEvents: false },
      features: { locomotion: false, grabbing: false, physics: false, spatialUI: false },
    });
    world.renderMode = 'on-demand'; // zunaj seje ne izrisujemo v prazno
    await naloziLike().catch((n) => console.warn('Pripravljeni liki niso dosegljivi, sestavil jih bom sproti.', n)); napredek(0.35); nastaviIzris(world.renderer); world.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); world.renderer.xr.setFoveation?.(0.6); world.scene.background = new Color(0xbfe3f2);
    await new Promise((r) => setTimeout(r)); const a = new Aplikacija(world, stran); napredek(0.75); await new Promise((r) => setTimeout(r));
    a.ikone = await narediIkone(world.renderer, 160); napredek(0.88);
    for (const [id, slika] of await portreti(world.renderer, STRANKA_IDS, 160)) a.ikone.set(id, slika); napredek(1);
    const app = a; class Zanka extends createSystem({}, {}) { override update(dt: number, t: number): void { app.slicica(Math.min(dt, 0.1), t); } } world.registerSystem(Zanka, { priority: 10 });
    a.kljuci.clear(); world.visibilityState.subscribe((v) => a.vidnost(v)); addEventListener('pagehide', () => { const gost = a.semGost; a.odklopiSobo(); if (!gost) a.shrani(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) a.zacasniPremor(); });
    return a;
  }

  /* ===================== seja ===================== */

  priklopiSobo(s: Soba): void {
    this.odklopiSobo();
    this.brezSobe = '';
    this.soba = s;
    this.inter.skupna = true;
    this.inter.igralec = this.semGost ? 2 : 1;
    this.pozaOb = -Infinity;
    this.soigralec = new Soigralec();
    this.world.scene.add(this.soigralec.koren);
    s.obPozi = (p) => this.soigralec?.prejmi(p);
    this.predmeti.nastaviRoke(this.semGost
      ? { 'roka.leva': this.soigralec.roki.leva, 'roka.desna': this.soigralec.roki.desna, 'roka2.leva': this.sidro.leva, 'roka2.desna': this.sidro.desna }
      : { 'roka.leva': this.sidro.leva, 'roka.desna': this.sidro.desna, 'roka2.leva': this.soigralec.roki.leva, 'roka2.desna': this.soigralec.roki.desna });
    this.skupna = new SkupnaIgra(s, {
      tek: () => this.g,
      kot: () => this.prizor.stojalo.kot,
      nastavKot: (k) => { if (this.semGost || !this.inter.vrtiStojalo) this.prizor.stojalo.kot = k; },
      sprememba: (prej, zdaj) => this.prejmiSkupniDan(prej, zdaj),
      dogodki: (d) => { if (this.world.session) for (const x of d) this.dogodek(x); },
      opozorilo: (napis) => {
        if (this.zaslon === 'trgovina') { this.trgSporocilo = napis; this.narisi(); }
        this.obvesti({ vrsta: 'namig', naslov: napis }, true);
      },
    });
    this.tSoba ??= new U.Plosca(0.45, 0.145, 1300, { polmer: 0.03 });
    this.uiKoren.add(this.tSoba.koren);
    this.tSoba.koren.position.set(1.2, 1.76, -0.98);
    this.tSoba.koren.rotation.y = -0.42;
    this.tSoba.koren.visible = true;
    if (this.semGost) {
      this.predSkupno = this.g;
      this.g = this.skupna.pogled;
      this.poMenjaviDneva();
      this.odpri('skupaj');
    } else {
      if (this.mini) this.koncajMini();
      if (this.vadnica.aktivna) this.zakljuciVadnico(false);
      if (this.g.tek && this.g.tek.nacin !== 'zgodba' && !this.meritev) this.zapustiNacin();
      if (this.g.tek?.koncan) this.odpri('povzetek');
      else if (this.g.tek && this.zaslon && !this.mesto) this.zapri();
      else if (this.g.tek && !this.zaslon) this.zapri();
      else this.odpri(this.mesto ? 'meni' : 'mesta');
    }
    s.obStanju = (st) => this.spremembaSobe(st);
    this.spremembaSobe(s.stanje);
  }

  private spremembaSobe(st: StanjeSobe): void {
    const b = besedila.dvoje;
    if (st === 'skupaj') {
      this.skupna?.obPovezavi();
      if (this.semGost && this.world.session) this.skupna?.prisoten(true);
    } else if (st === 'odsel' || st === 'osvezi' || st === 'niSobe' || st === 'napaka') {
      this.skupna?.obPrekinitvi();
      if (this.semGost) this.odpri('skupaj');
      else this.shrani();
    }
    this.stanjeSobe = st === 'odsel' ? (this.semGost ? b.odklopGostitelja : b.odklopGosta) : st === 'osvezi' ? `${b.drugacna} ${b.osvezi}.` : b[st];
    if (this.zaslon === 'skupaj') this.narisi();
  }

  private prejmiSkupniDan(prej: Shranjeno | null, zdaj: Shranjeno): void {
    const t = zdaj.tek, prejTek = prej?.tek;
    if (prejTek?.seme !== t?.seme || !prej) {
      this.poMenjaviDneva();
      if (t && (!prejTek || prejTek.dan !== t.dan)) this.teleport.postavi(2);
    } else if (prej?.profil.nastavitve.visinaPulta !== zdaj.profil.nastavitve.visinaPulta ||
               JSON.stringify(prej?.profil.videz) !== JSON.stringify(zdaj.profil.videz)) this.uporabiProfil();
    if (this.zaslon === 'knjiga' && prejTek?.pripet !== t?.pripet) this.narisiKnjigo(0);
    if ((this.zaslon === 'trgovina' || this.zaslon === 'okraski') &&
        (prej?.profil.kovanci !== zdaj.profil.kovanci ||
         JSON.stringify(prej?.profil.videz) !== JSON.stringify(zdaj.profil.videz) ||
         JSON.stringify(prej?.profil.nadgradnje) !== JSON.stringify(zdaj.profil.nadgradnje))) {
      this.trgSporocilo = '';
      this.narisi();
    }
    const vrsta = !t ? 'skupaj' : t.koncan ? 'povzetek' : null;
    if (vrsta && this.zaslon !== vrsta) this.odpri(vrsta);
    if (!vrsta && (this.zaslon === 'skupaj' || this.zaslon === 'povzetek')) this.zapri();
  }

  odklopiSobo(): void {
    const s = this.soba;
    if (!s) return;
    this.skupna?.obPrekinitvi();
    s.obStanju = () => {};
    s.zapri();
    this.skupna = this.soba = null;
    this.soigralec?.dispose(); this.soigralec = null;
    this.inter.skupna = false; this.inter.igralec = 1;
    this.predmeti.nastaviRoke({ 'roka.leva': this.sidro.leva, 'roka.desna': this.sidro.desna, 'roka2.leva': this.sidriSobe.leva, 'roka2.desna': this.sidriSobe.desna });
    if (this.tSoba) this.tSoba.koren.visible = false;
    if (this.predSkupno) {
      this.g = this.predSkupno;
      this.predSkupno = null;
      this.zapri();
      this.poMenjaviDneva();
    }
  }

  private tablaSobe(): void {
    const s = this.soba, p = this.tSoba;
    if (!s || !p) return;
    const b = besedila.dvoje;
    const opis = this.g.premor && s.stanje === 'skupaj'
      ? this.semGost ? b.gostiteljPremor : b.tvojPremor
      : this.stanjeSobe;
    this.risiCe('soba', s.koda + opis, () => p.narisi((c, w) => {
      U.risba.vrstica(c, b.naslovSobe(s.koda), w / 2, 47, w - 24, { vel: 44, poravnava: 'sredina' });
      U.risba.vrstica(c, opis, w / 2, 104, w - 24, { vel: 22, poravnava: 'sredina' });
    }));
  }

  private posredujPozo(): void {
    const s = this.soba, zdaj = performance.now();
    if (!s || !this.world.session || s.stanje !== 'skupaj' || zdaj - this.pozaOb < 49 ||
        this.world.visibilityState.peek() !== VisibilityState.Visible) return;
    this.pozaOb = zdaj;
    const f = (x: number): number => Math.round(x * 1000) / 1000;
    const del = (o: Object3D): DelPoze => {
      o.getWorldPosition(this.pPoze); o.getWorldQuaternion(this.qPoze);
      const p = this.pPoze, q = this.qPoze;
      return { p: [f(p.x), f(p.y), f(p.z)], q: [f(q.x), f(q.y), f(q.z), f(q.w)] };
    };
    const roka = (r: 'leva' | 'desna'): Poza['leva'] => this.vnos[r].veljavna ? {
      ...del(this.sidro[r]), stisk: f(this.rokavice[r].prijem), kazalec: f(this.rokavice[r].kazalec),
    } : null;
    s.poza({ n: ++this.pozaN, glava: del(this.world.player.head), leva: roka('leva'), desna: roka('desna') });
  }

  /** Kliči sinhrono iz klika. Vrne kodo napake ali null, ko seja teče. */
  vstopi(): Promise<string | null> {
    this.zvok.omogoci(); const xr = navigator.xr; if (!xr) return Promise.resolve('nepodprto');
    return new Promise((konec) => {
      const izvirna = xr.requestSession; let napaka: unknown = null;
      // SDK zavrnitev samo zapiše v konzolo; ovoj jo posreduje strani, da lahko igralcu razloži težavo.
      const ovoj = (m: XRSessionMode, o?: XRSessionInit): Promise<XRSession> => { let p: Promise<XRSession>; try { p = izvirna.call(xr, m, o); } catch (e) { napaka = e; konec(kodaNapake(e)); throw e; } p.then((s) => { s.addEventListener('end', () => this.konecSeje()); void s.updateTargetFrameRate?.(72)?.catch(() => undefined); // igra cilja na 72 Hz
        konec(null); }, (e: unknown) => { napaka = e; konec(kodaNapake(e)); }); return p; };
      try { Object.defineProperty(xr, 'requestSession', { value: ovoj, configurable: true, writable: true }); this.world.launchXR(); } catch (e) { napaka = e; konec(kodaNapake(e)); } finally { delete (xr as unknown as Record<string, unknown>).requestSession; if (xr.requestSession !== izvirna) Object.defineProperty(xr, 'requestSession', { value: izvirna, configurable: true, writable: true }); }
      void napaka;
    });
  }
  private vidnost(v: VisibilityState): void {
    this.world.renderMode = v === VisibilityState.NonImmersive && !document.body.classList.contains('ogled') ? 'on-demand' : 'continuous';
    if (v === VisibilityState.Visible) { this.stran?.stanje({ vrsta: 'vSeji' }); this.stran?.skrij(true); if (this.novaSeja) { this.novaSeja = false; this.umeriCez = 0.6; } // samo ob vstopu; po sistemskem meniju igralca ne premikamo
      this.zvok.premor(false); this.skupna?.prisoten(true); if (this.semGost && !this.g.tek && !this.zaslon) this.odpri('skupaj'); if (!this.zaslon && !this.g.tek) this.odpri(this.mesto ? 'meni' : 'mesta'); }
    else if (v !== VisibilityState.NonImmersive) { this.zacasniPremor(); if (v === VisibilityState.Hidden) this.zvok.premor(true); } // univerzalni meni ali sneta očala; ob snetih sličice ne tečejo, zato zvok ustavimo tukaj
  }
  private novaSeja = true; private nakupOd = 0; private zadnjiNakup = ''; // hiter dvojni pritisk ne sme kupiti dveh stopenj
  private konecSeje(): void { const gost = this.semGost; this.novaSeja = true; this.zacasniPremor(); this.odklopiSobo(); if (!gost) this.shrani(); this.zvok.premor(true); this.stran?.skrij(false); this.stran?.stanje({ vrsta: 'pripravljeno' }); if (this.brezSobe) this.stran?.opozorilo(this.brezSobe); }
  /** Izguba fokusa: vse se ustavi, nadaljevanje je igralčeva odločitev. */
  private zacasniPremor(): void {
    if (this.semGost) { this.skupna?.prisoten(false); return; }
    if (this.soba && this.g.tek && !this.g.tek.koncan && this.zaslon !== 'premor') {
      this.odpri('premor');
      this.skupna?.posodobi(true);
    }
    if (this.mini && !this.zaslon && this.mini.stanje.faza === 'igra') { this.preklopiPremor(); return; } if (this.g.tek && !this.g.tek.koncan && !this.zaslon && !this.mini) this.odpri('premor'); this.shrani(); }

  /* ===================== shranjevanje ===================== */

  izvozi(): Shranjeno { const s = this.g.izvozi(), t = s.tek, zgodba = t && !this.vadnica.aktivna ? t : null; return { razlicica: RAZLICICA, profil: s.profil, tek: zgodba ?? (this.odlozen ? structuredClone(this.odlozen) : null), ...(zgodba && this.odlozen ? { odlozen: structuredClone(this.odlozen) } : {}) }; }
  shrani(glasno = false): void {
    if (!this.mesto || this.semGost) return; const i = this.shramba.pisi(this.mesto, this.izvozi()); this.zadnjeShranjevanje = this.t;
    if (!i.ok) { if (this.opozoriloShrambe !== i.razlog) { this.opozoriloShrambe = i.razlog; this.obvesti({ vrsta: 'napaka', naslov: besedila.aplikacija.igraSeNeShranjuje, besedilo: i.besedilo }); this.stran?.opozorilo(i.besedilo); } }
    else { if (this.opozoriloShrambe) { this.opozoriloShrambe = null; this.stran?.opozorilo(null); } if (glasno) this.obvesti({ vrsta: 'shranjeno', naslov: besedila.aplikacija.shranjeno }); }
  }
  private nalozi(m: Mesto): boolean {
    const b = this.shramba.beri(m); if (b.stanje !== 'ok' && b.stanje !== 'obnovljeno') return false; this.mesto = m; this.g = new Igra(); this.g.uvozi(b.podatki); this.odlozen = b.podatki.odlozen ?? null;
    if (b.stanje === 'obnovljeno') { this.obvesti({ vrsta: 'napaka', naslov: besedila.aplikacija.obnovljenaKopija, besedilo: b.besedilo }); this.shrani(); } this.poMenjaviDneva(); return true;
  }
  private uporabiProfil(): void {
    const n = this.g.profil.nastavitve; this.teleport.hoja = n.hoja; if (this.kakoHoja !== n.hoja) { this.kakoHoja = n.hoja; U.tablaKakoIgram(this.tKako, { gumbi: false, hoja: n.hoja }, this.ikone); } this.prizor.visina(n.visinaPulta); this.zvok.glasnost(n.glasba, n.ucinki, n.tiho); this.prizor.videz(this.g.profil.videz as Videz & { predpasnik: number }); for (const r of ['leva', 'desna'] as const) this.rokavice[r].nastaviRokav(ROKAVI[this.g.profil.videz.predpasnik] ?? ROKAVI[0]);
  }
  private poMenjaviDneva(): void { this.osvezitevCez = 0; this.teleport.namig = -1; this.predmeti.ponastavi(); this.gostje.ponastavi(); this.kljuci.clear(); this.prizor.stojalo.kot = 0; this.prizor.nastaviPoglavje(this.g.tek && this.g.tek.nacin !== 'zgodba' && this.g.tek.nacin !== 'brezCasa' ? poglavjeDneva(this.g.profil.dan).id : poglavjeDneva(this.g.tek?.dan ?? this.g.profil.dan).id); this.uporabiProfil(); this.vidnostSveta(); this.glasba(); this.gostje.zadnjiStavek = ''; }
  private glasba(): void { this.zvok.glasba(this.mini ? 'mini' : this.zaslon === 'slavje' ? 'slavje' : this.g.tek && !this.g.tek.koncan ? poglavjeDneva(this.g.tek.nacin === 'zgodba' ? this.g.tek.dan : this.g.profil.dan).id : 'meni'); }
  readonly puscica = new Puscica(); private kazalec: Kazalec | null = null; private kazalecCez = 0; private ciljP = new Vector3();
  /** Kam kaže puščica: v vadnici predmet vaje, sicer naslednja poteza. */
  private kazi(dt: number, t: number, svet: boolean): void {
    const g = this.g, n = g.profil.nastavitve; if (!svet || !g.tek || !n.puscica || g.tek.koncan) { this.kazalec = null; this.puscica.skrij(); return; }
    this.kazalecCez -= dt; if (this.kazalecCez <= 0) { this.kazalecCez = 0.2; this.kazalec = this.vadnica.aktivna ? this.vadnica.kazalec() : this.pouk(vodi(g)); }
    const k = this.kazalec, je = !!k && this.inter.kjeJe(k.tarca, this.glava, this.ciljP); this.puscica.posodobi(dt, t, je ? this.ciljP : null, k?.napis ?? '', this.glava, this.smer);
  }
  private zastoj = 0; private zadnjiCilj = ''; private pomocDo = 0;
  /** Novo stvar pokaže, znano pa le, če igralec dolgo ne napreduje ali prosi za pomoč (A). */
  private pouk(k: Kazalec | null): Kazalec | null {
    if (!k) { this.zastoj = 0; return null; } const c = `${k.tarca}|${k.napis}`; this.zastoj = c === this.zadnjiCilj && !k.napis.includes(besedila.vodnik.pocakaj) ? this.zastoj + 0.2 : 0; this.zadnjiCilj = c;
    return !zna(this.g, snov(this.g, k)) || this.t < this.pomocDo || this.zastoj > PRAVILA[this.g.tek!.tezavnost].namigPo + 14 ? k : null;
  }
  /** Vrata se odprejo gostom, dostavi in igralcu, ki pride do njih. */
  private odprtaVrata = 0;
  private vrata(dt: number): void {
    const g = this.g, k = g.tek?.kombi, blizu = Math.abs(this.glava.x - 2.7) < 0.8 && this.glava.z < -2.65, cilj = Math.max(this.gostje.vrataOdprta, blizu || g.kombiPredVrati || (k && k.cez < 1.2) ? 1 : 0);
    this.odprtaVrata += (cilj - this.odprtaVrata) * Math.min(1, dt * 7); if (Math.abs(cilj - this.odprtaVrata) < 0.004) this.odprtaVrata = cilj; this.prizor.okolje.vrata(this.odprtaVrata);
  }
  private kakoHoja = true; private krogi: Krog[] = [];
  /** Gostje v pekarni in robot so ovire za hojo. */
  private ovire(): readonly Krog[] {
    let n = 0; const daj = (x: number, z: number, r: number): void => { const k = (this.krogi[n] ??= { x, z, r }); k.x = x; k.z = z; k.r = r; n++; };
    for (const v of this.gostje.vidi.values()) daj(v.lik.koren.position.x, v.lik.koren.position.z, 0.22); const r = this.prizor.robot.koren; if (r.visible) daj(r.position.x, r.position.z, 0.24);
    if (this.soigralec?.koren.visible) { const p = this.soigralec.glava.position; daj(p.x, p.z, 0.18); }
    this.krogi.length = n; return this.krogi;
  }
  private vidnostSveta(): void { const m = !!this.mini; this.prizor.koren.visible = this.gostje.koren.visible = !m; if (this.miniOder) this.miniOder.visible = m; for (const p of [this.tNarocila, this.tStanje, this.tKako]) p.koren.visible = !m; }

  /* ===================== meniji ===================== */

  private plosca(v: VrstaP): U.Plosca { let p = this.plosce.get(v); if (!p) { p = U.ustvariPlosco(v); p.koren.userData.velikost = [p.sirina, p.visina]; this.plosce.set(v, p); this.uiKoren.add(p.koren); p.koren.visible = false; } return p; }
  /** Plošča se zasidra v prostor pred igralcem in mu ne sledi. */
  private zasidraj(o: Object3D, razdalja: number, dy = -0.1, bok = 0): void {
    const yaw = Math.atan2(-this.smer.x, -this.smer.z), s = Math.sin(yaw), c = Math.cos(yaw), p = o as Object3D & { userData: { velikost?: [number, number] } }, [w, h] = p.userData.velikost ?? [0.7, 0.4];
    // ob steni se plošča približa in sorazmerno zmanjša: zorni kot ostane enak, nič ne izgine v zid
    let k = 1; for (const b of [bok - w / 2, bok + w / 2]) { const vx = -s * razdalja + c * b, vz = -c * razdalja - s * b; k = Math.min(k, vx > 0 ? (SOBA.x1 - 0.3 - this.glava.x) / vx : (SOBA.x0 + 0.3 - this.glava.x) / vx, vz > 0 ? (SOBA.z1 - 0.3 - this.glava.z) / vz : 1); } k = Math.max(0.5, k);
    const x = this.glava.x + (-s * razdalja + c * bok) * k, z = this.glava.z + (-c * razdalja - s * bok) * k, pult = this.g.profil.nastavitve.visinaPulta;
    o.position.set(x, Math.max(this.glava.y + dy * k, pult + this.nadPultom(x, z, w * k * 0.5) + h * k * 0.5 + 0.03), z); o.rotation.set(0, yaw, 0); o.scale.setScalar(k);
  }
  /** V mini igri stoji na 0,95 m tabla s stebričkoma, zato je meni pred njo. */
  private razdalja(z: Zaslon): number { return z === 'knjiga' ? 0.68 : z === 'pomoc' || this.mini ? 0.8 : 0.98; }
  /** Koliko nad ploščo segajo naprave pod pasom, kjer bo stala plošča menija. */
  private nadPultom(x: number, z: number, w: number): number {
    if (z > 1.6) return x < 0.35 + w && x > -1.9 - w ? 0.5 : x > 2.1 - w ? 0.42 : 0.1; if (z < -0.2 && z > -1.4 && x < -0.75 + w && x > -2.8 - w) return 0.57; return Math.abs(x) > 3.2 ? 0.2 : 0.05;
  }
  odpri(z: Zaslon, vSklad = false): void {
    if (vSklad && this.zaslon) this.sklad.push(this.zaslon); const isti = this.odprta && this.zaslon && z !== 'knjiga' && this.zaslon !== 'knjiga' && (VRSTA_P[z] ?? 'zaslon') === (VRSTA_P[this.zaslon] ?? 'zaslon');
    const lega = isti ? null : this.odprta; if (this.odprta && !isti) { this.kazalci.odjavi(this.odprta); this.odprta.koren.visible = false; }
    this.zaslon = z; if (!this.semGost) this.g.premor = !this.soba || !['pomoc', 'knjiga', 'dobava'].includes(z); this.inter.skrij(); if (!['pomoc', 'knjiga', 'premor'].includes(z)) for (const r of ['leva', 'desna'] as const) if (this.g.tek) this.g.varnoOdlozi(r);
    const p = z === 'knjiga' ? this.knjiga : this.plosca(VRSTA_P[z] ?? 'zaslon');
    if (!isti) { if (z === 'knjiga') this.zasidraj(p.koren, 0.68, -0.16); else if (lega && lega !== this.knjiga) { p.koren.position.copy(lega.koren.position); p.koren.rotation.copy(lega.koren.rotation); p.koren.scale.copy(lega.koren.scale); } else this.zasidraj(p.koren, this.razdalja(z)); p.koren.visible = true; }
    this.odprta = p; if (this.mini) this.mini.koren.visible = false; this.kazalci.prijavi(p, (id) => this.klik(id), true); this.narisi(); if (z === 'knjiga') this.zvok.ucinek('stran'); this.glasba();
  }
  zapri(): void {
    if (this.odprta) { this.kazalci.odjavi(this.odprta); this.odprta.koren.visible = false; } this.odprta = null; this.zaslon = null; this.sklad = []; this.vprasanje = null; this.potrdiZakljucek = false; if (!this.semGost) this.g.premor = false; this.glasba();
  }
  /** Plošča, ki je dlje časa zunaj pogleda, se še enkrat zasidra pred igralca: iz menija ni mogoče »uiti«. */
  private poisciPlosco(dt: number): void {
    const o = this.odprta?.koren; if (!o || !this.zaslon) { this.zanemarjena = 0; return; } const v = this.zv3.copy(o.position).sub(this.glava).setY(0), d = v.length(), n = Math.hypot(this.smer.x, this.smer.z);
    const zunaj = d > 3 || (n > 0.3 && (v.x * this.smer.x + v.z * this.smer.z) / (d * n || 1) < 0.3); this.zanemarjena = zunaj ? this.zanemarjena + dt : 0; if (this.zanemarjena > 1.5) { this.zanemarjena = 0; this.zasidraj(o, this.razdalja(this.zaslon), this.zaslon === 'knjiga' ? -0.16 : -0.1); }
  }
  /** Mini igra sredi poteka: meni jo samo ustavi, izhod potrdiš. */
  private nazajVMini(): boolean { if (!this.mini || this.mini.stanje.faza !== 'igra') return false; this.zapri(); this.g.premor = true; this.mini.koren.visible = true; return true; }
  private nazaj(): void { if (this.nazajVMini()) return; const z = this.sklad.pop(); if (z) this.odpri(z); else if (this.g.tek && !this.g.tek.koncan) this.zapri(); else this.odpri(this.mesto ? 'meni' : 'mesta'); }
  private vprasaj(m: U.Potrditev, da: () => void): void { this.vprasanje = { m, da }; this.odpri('vprasanje', true); }

  narisi(): void {
    const z = this.zaslon, g = this.g, pf = g.profil, ik = this.ikone; if (!z || !this.odprta) return; const p = this.odprta as U.Plosca, zv = pf.zvezdice.reduce((a, b) => a + b, 0);
    switch (z) {
      case 'skupaj': p.narisi((c, w, h, d) => {
        const b = besedila.dvoje;
        U.risba.vrstica(c, b.naslovSobe(this.soba?.koda ?? ''), w / 2, 95, w - 70, { vel: 56, poravnava: 'sredina' });
        U.risba.vrstica(c, this.soba?.stanje === 'skupaj' ? b.cakajNaZacetek : this.stanjeSobe, w / 2, 206, w - 80, { vel: 28, poravnava: 'sredina' });
        U.risba.vrstica(c, b.vlogaGosta, w / 2, 275, w - 80, { vel: 26, poravnava: 'sredina' });
        U.risba.gumb(c, d, { id: 'nazajVSplet', napis: b.koncajPovezavo, ikona: 'hisa', x: w / 4, y: h - 164, w: w / 2, h: 84, vrsta: 'pomozni' }, ik);
      }); break;
      case 'mesta': U.zaslonMest(p, {
        mesta: ([1, 2, 3] as Mesto[]).map((m) => { const b = this.shramba.beri(m); if (b.stanje === 'prazno' || b.stanje === 'zavrnjeno') return null; const x = b.stanje === 'ok' || b.stanje === 'obnovljeno' ? b.podatki.profil : novProfil(), pg = poglavjeDneva(x.dan); return { dan: x.dan, poglavje: pg.ime, poglavjeSt: pg.id, zvezdice: x.zvezdice.reduce((a, c) => a + c, 0), kovanci: x.kovanci, tezavnost: x.tezavnost, ...(b.stanje !== 'ok' ? { opozorilo: b.besedilo, obnovljivo: b.stanje === 'obnovljeno' } : {}) }; }), ...(this.shramba.beri(1).stanje === 'zavrnjeno' ? { sporocilo: besedila.aplikacija.brskalnikNeDovoliShranjevanjaIgrasLahko } : {}),
        nazaj: !!this.mesto, ...(this.mesto ? { izbrano: this.mesto - 1 } : {}), ...(this.potrdiBrisanje ? { potrditev: { naslov: besedila.aplikacija.izbrisemIgro(this.potrdiBrisanje), besedilo: besedila.aplikacija.danZvezdiceInKovanciNaTem, da: besedila.aplikacija.izbrisi, ne: besedila.aplikacija.obdrzi, nevarno: true } } : {}),
      }, ik); break;
      case 'novaIgra': U.zaslonNoveIgre(p, { mesto: this.novaIgraNa - 1, izbrana: this.novaTezavnost }, ik); break;
      case 'meni': { const pg = poglavjeDneva(pf.dan), t = this.odlozen ?? g.tek, vrh = !!t && !t.koncan; U.zaslonMeni(p, { nadaljujPodnapis: vrh ? besedila.aplikacija.vTeku(t.nacin === 'zgodba' ? besedila.aplikacija.dan(t.dan) : IME_NACINA[t.nacin]) : besedila.aplikacija.dan2(pf.dan, pg.ime), zvezdice: zv, kovanci: pf.kovanci, onemogoceno: this.soba ? { neskoncni: besedila.dvoje.samoSam, brezcasa: besedila.dvoje.samoSam, prosto: besedila.dvoje.samoSam, minigre: besedila.dvoje.samoSam } : {} }, ik); break; }
      case 'dnevi': U.zaslonDni(p, { poglavja: POGLAVJA.map((x) => x.ime), dnevi: pf.zvezdice.map((s, i) => ({ zvezdice: s, odklenjen: i < pf.dan, trenutni: i === pf.dan - 1 })), zvezdice: zv }, ik); break;
      case 'uvod': { const d = DNEVI[this.izbranDan - 1]!, pg = poglavjeDneva(d.n); U.zaslonUvod(p, { dan: d.n, poglavje: pg.ime, poglavjeSt: pg.id, naslov: d.naslov, zgodba: `${d.zgodba} ${(d.n - 1) % 6 === 0 && d.n > 1 ? pg.pravilo : ''}`.trim(), cilj: d.glavni.besedilo, izziva: [d.izziva[0].besedilo, d.izziva[1].besedilo], ...(d.nov ? { novRecept: { id: d.nov, ime: vel(IZDELKI[d.nov].imenovalnik[0]) } } : {}), ...(pf.zvezdice[d.n - 1] ? { najboljse: pf.zvezdice[d.n - 1]! } : {}) }, ik); break; }
      case 'povzetek': this.narisiPovzetek(p); break;
      case 'slavje': U.zaslonSlavje(p, { skupna: !!this.soba, zvezdice: zv, sporocilo: besedila.aplikacija.maricaDvigujeSkodelicoNaNajboljVeselo, poglavja: POGLAVJA.map((x) => ({ ime: x.ime, zvezdice: pf.zvezdice.slice(x.dni[0] - 1, x.dni[1]).reduce((a, b) => a + b, 0), opis: x.opis })), gostje: pf.stevci.postrezenih ?? 0, kovanci: pf.stevci.zasluzeno ?? pf.kovanci }, ik); break;
      case 'premor': U.zaslonPremor(p, { skupna: !!this.soba, gost: this.semGost, podnaslov: this.soba ? (this.semGost ? besedila.dvoje.lokalniPremor : besedila.dvoje.tvojPremor) : this.vadnica.aktivna ? besedila.aplikacija.vadnica : g.tek ? (g.tek.nacin === 'zgodba' ? besedila.aplikacija.dan2(g.tek.dan, DNEVI[g.tek.dan - 1]!.naslov) : IME_NACINA[g.tek.nacin]) : '', ...(g.tek?.nacin === 'prosto' ? { zakljuciNapis: besedila.aplikacija.pospraviPult } : {}), ...(this.vadnica.aktivna ? { brezZakljucka: besedila.aplikacija.najprejKoncajVadnico } : {}), ...(this.potrdiZakljucek ? { potrditev: { naslov: besedila.aplikacija.zakljucimDan, besedilo: besedila.aplikacija.gostjeKiSeCakajoBodoOdsli, da: besedila.aplikacija.zakljuci, ne: besedila.aplikacija.sePecem } } : {}) }, ik); break;
      case 'nastavitve': { const n = pf.nastavitve; U.zaslonNastavitve(p, { glasba: Math.round(n.glasba * 10), ucinki: Math.round(n.ucinki * 10), zvok: !n.tiho, polozaj: n.sede ? 'sedim' : 'stojim', visinaCm: Math.round(n.visinaPulta * 100), vibracije: n.vibracije, tezavnost: pf.tezavnost, hoja: n.hoja, puscica: n.puscica, dobava: n.dobava }, ik); break; }
      case 'trgovina': U.zaslonTrgovina(p, { kovanci: pf.kovanci, sporocilo: this.trgSporocilo, vnosi: (Object.keys(NADGRADNJE) as NadgradnjaId[]).map((id) => { const s = g.stanjeNadgradnje(id); return { id, ime: NADGRADNJE[id].ime, ikona: { pecica: 'pecica', mesalnik: 'mesalnik', vitrina: 'vitrina', robot: 'robot' }[id], stopnja: s.stopnja, najvisja: s.najvec, ucinek: s.ucinek, ...(s.cena !== null ? { cena: s.cena } : {}), ...(s.razlog && s.cena !== null ? { zaklep: s.razlog } : {}) }; }) }, ik); break;
      case 'dobava': this.narisiDobavo(p); break;
      case 'okraski': this.narisiOkraske(p); break;
      case 'dosezki': { const sk = this.dosSkupina === 'minigre' ? 'mini' : this.dosSkupina, s = DOSEZKI.filter((d) => d.skupina === sk); U.zaslonDosezki(p, { skupina: this.dosSkupina, opravljenih: pf.dosezki.length, vseh: DOSEZKI.length, stran: this.dosStran, seznam: s.map((d) => ({ ime: d.ime, opis: d.opis, vrednost: Math.min(d.cilj, pf.stevci[d.stevec] ?? 0), cilj: d.cilj, dosezen: pf.dosezki.includes(d.id) })) }, ik); break; }
      case 'mini': U.zaslonMiniIger(p, { mirnaVaja: this.miniMirna, igre: (Object.keys(MINI) as MiniId[]).map((id) => ({ id, ime: MINI[id].naslov, opis: MINI[id].opis, ikona: IKONA_MINI[id], ...(pf.rekordi.mini[id] ? { rekord: besedila.aplikacija.rekord(pf.rekordi.mini[id]) } : {}) })) }, ik); break;
      case 'miniNavodila': { const m = MINI[this.miniId]; U.zaslonNavodil(p, { ime: m.naslov, ikona: IKONA_MINI[this.miniId], koraki: [...m.navodila.slice(0, 2).map((b) => ({ ikona: IKONA_MINI[this.miniId], besedilo: b })), { ikona: 'dlan', besedilo: m.upravljanje }], cilj: m.navodila[2] ?? m.opis, mirna: this.miniMirna }, ik); break; }
      case 'miniRezultat': { const r = this.mini?.rezultat; if (r) U.zaslonRezultata(p, { ime: MINI[this.miniId].naslov, ikona: IKONA_MINI[this.miniId], naslov: this.miniMirna ? besedila.aplikacija.lepaVaja : r.uspeh ? besedila.aplikacija.odlicno : besedila.aplikacija.skoraj, rezultat: besedila.aplikacija.od(r.tocke, r.najvec), opis: r.povzetek, ocena: r.zvezdice, ...(pf.rekordi.mini[this.miniId] ? { rekord: besedila.aplikacija.rekord(pf.rekordi.mini[this.miniId]) } : {}), novRekord: this.miniNovRekord }, ik); break; }
      case 'pomoc': { if (this.mini) { const m = MINI[this.miniId]; U.zaslonPomoc(p, { naslov: m.naslov, povedi: [m.navodila[0]!, m.navodila[1]!, m.upravljanje], ikona: IKONA_MINI[this.miniId] }, ik); break; } const n = g.tek ? g.naslednjaPoteza() : { besedilo: besedila.aplikacija.izberiNacinIgreVMeniju, postaja: 'prodaja', recept: null }, c = CILJI.find((x) => x.postaja === n.postaja); U.zaslonPomoc(p, { naslov: besedila.aplikacija.kajZdaj, povedi: [n.besedilo, ...(c && this.postaja() !== n.postaja ? [besedila.aplikacija.premakniSeNaMesto(c.ime)] : [])], ikona: n.recept ?? 'dlan' }, ik); break; }
      case 'knjiga': this.narisiKnjigo(0); break;
      case 'kako': U.tablaKakoIgram(p, { gumbi: true, hoja: this.g.profil.nastavitve.hoja }, ik); break; case 'sumniki': U.zaslonSumnikov(p, {}, ik); break;
      case 'vprasanje': p.narisi((c, w, h, d) => U.risba.potrditev(c, d, w, h, this.vprasanje!.m)); break;
    }
  }
  private narisiPovzetek(p: U.Plosca): void {
    const t = this.g.tek!, s = t.stat, pf = this.g.profil;
    if (t.nacin === 'neskoncni') { const r = pf.rekordi.neskoncni, val = Math.max(0, t.val - 1); U.zaslonPovzetek(p, { uspeh: true, naslov: besedila.aplikacija.lepoSiVztrajalVGneci.replace(besedila.aplikacija.siVztrajal, besedila.aplikacija.tiJeSlo), podnaslov: besedila.aplikacija.koncaniValovi(val), zasluzek: s.zasluzek, gostje: s.postrezenih, odhodi: s.odslo, zvezdice: [], rekord: { besedilo: r ? besedila.aplikacija.rekord2(steto(r.val, VALOVI), steto(r.postrezenih, GOSTJE)) : besedila.aplikacija.prviPoskus, nov: !!r && r.val === val && r.postrezenih === s.postrezenih }, naprej: true, naprejNapis: besedila.aplikacija.znova }, this.ikone); return; }
    const d = DNEVI[t.dan - 1]!, z = this.g.zvezdiceDneva(), uspeh = z > 0, sled = IZDELEK_IDS.filter((i) => IZDELKI[i].dan > t.dan).sort((a, b) => IZDELKI[a].dan - IZDELKI[b].dan)[0];
    U.zaslonPovzetek(p, { uspeh, naslov: uspeh ? besedila.aplikacija.danJeUspel(t.dan) : besedila.aplikacija.skorajTiJeUspelo, podnaslov: uspeh ? (t.nacin === 'zgodba' ? besedila.aplikacija.zvezdice90Od30Dni(d.naslov, pf.zvezdice.reduce((a, c) => a + c, 0), t.dan) : d.naslov) : besedila.aplikacija.glavniCiljSeCakaPoskusiZnova, zasluzek: s.zasluzek, gostje: s.postrezenih, ...(s.odslo ? { odhodi: s.odslo } : {}), zvezdice: [d.glavni, ...d.izziva].map((c, i) => ({ opis: c.besedilo, dosezeno: t.cilji[i]! && (i === 0 || t.cilji[0]) })), ...(s.nagrada ? { nagrada: besedila.aplikacija.nagradaZaDan(steto(s.nagrada, KOVANCI)) } : {}), ...(sled && uspeh ? { odklep: { id: sled, besedilo: besedila.aplikacija.prideDan(vel(IZDELKI[sled].imenovalnik[0]), IZDELKI[sled].dan) } } : {}), gost: this.semGost, naprej: uspeh, naprejNapis: t.nacin === 'zgodba' ? (t.dan === 30 ? besedila.aplikacija.naSlavje : besedila.aplikacija.naslednjiDan) : t.dan < Math.min(30, pf.dan) ? besedila.aplikacija.naslednjiDan : besedila.aplikacija.znova }, this.ikone);
  }
  private odpriDobavo(): void {
    if (!this.g.tek || this.vadnica.aktivna) return; if (!this.g.omejeno) { this.obvesti({ vrsta: 'namig', naslov: besedila.dobava.niTreba }, true); return; }
    this.kosarica = this.g.predlogNarocila(); this.dobSporocilo = ''; this.odpri('dobava');
  }
  private narisiDobavo(p: U.Plosca): void {
    const g = this.g, T = besedila.dobava, pr = g.predlogNarocila(), k = this.kosarica, cena = cenaKosarice(k), nujno = (Object.keys(k) as SestavinaId[]).every((s) => k[s]! <= (pr[s] ?? 0)), n = Object.values(k).reduce((a, b) => a + b, 0), manjka = cena > g.profil.kovanci;
    U.zaslonDobava(p, {
      kovanci: g.profil.kovanci, cena: nujno ? Math.min(cena, g.profil.kovanci) : cena, skatel: Math.ceil(n / V_SKATLI), najvecSkatel: SKATEL, jutro: !!g.tek!.jutro, lahko: !manjka || nujno,
      vnosi: znaneSestavine(g.odklenjeni()).map((s) => ({ id: s, ime: vel(IMENA_SESTAVIN[s]), zaloga: g.profil.zaloga[s] ?? 0, kolicina: k[s] ?? 0, cena: CENE_ZAVOJEV[s]!, nujno: !!pr[s] })),
      sporocilo: this.dobSporocilo || (manjka ? (nujno ? T.maricaDoplaca : T.premaloKovancev) : Object.keys(pr).length ? T.predlagano : T.prazno),
    }, this.ikone);
  }
  private klikDobava(id: string): void {
    const g = this.g, k = this.kosarica; this.dobSporocilo = '';
    if (id === 'naroci') { const i = g.naroci(k); if (i.ok) { this.zvok.ucinek('blagajna'); this.zapri(); this.obdelajDogodke(); return; } this.dobSporocilo = i.razlog ?? ''; this.zvok.ucinek('napaka'); }
    else if (id === 'brez') { g.odpriPekarno(); this.zapri(); this.obdelajDogodke(); return; }
    else if (id.startsWith('s.')) { const s = id.slice(2) as SestavinaId, n = Object.values(k).reduce((a, b) => a + b, 0), je = k[s] ?? 0; if (je >= 3 || (n >= V_SKATLI * SKATEL && je)) delete k[s]; else if (n >= V_SKATLI * SKATEL) this.dobSporocilo = besedila.dobava.kombiJePoln; else k[s] = je + 1; }
    this.narisi();
  }
  private narisiOkraske(p: U.Plosca): void {
    const k = this.okrasSkupina, pf = this.g.profil, im = k === 'predpasnik' ? IME_PREDPASNIKA : IMENA_VIDEZA[k], i = this.okrasIzbran, cena = CENE_VIDEZA[k][i]!, kup = this.g.jeKupljen(k, i);
    U.zaslonOkraski(p, { kovanci: pf.kovanci, skupina: k, skupine: (Object.keys(CENE_VIDEZA) as VidezId[]).map((x) => ({ id: x, ime: x === 'predpasnik' ? besedila.aplikacija.predpasnik : IMENA_VIDEZA[x].ime, ikona: IKONA_VIDEZA[x] })), razlicice: im.razlicice.map((ime, j) => ({ id: String(j), ime, barve: BARVE_VIDEZA[k][j]!, cena: CENE_VIDEZA[k][j]!, kupljeno: this.g.jeKupljen(k, j), vRabi: pf.videz[k] === j })), izbrana: String(i), predogled: this.predogled, vRabi: pf.videz[k] === i && !this.predogled, potrdiNapis: pf.videz[k] === i ? 'V rabi' : kup ? besedila.aplikacija.uporabi : besedila.aplikacija.kupiZa(cena), ...(pf.videz[k] === i ? { potrdiRazlog: besedila.aplikacija.toZeImas } : !kup && pf.kovanci < cena ? { potrdiRazlog: besedila.aplikacija.se(vel(manjkaGlagol(cena - pf.kovanci)), steto(cena - pf.kovanci, KOVANCI)) } : {}) }, this.ikone);
  }
  private videzPredogleda(): Videz & { predpasnik: number } { const v = { ...this.g.profil.videz } as Videz & { predpasnik: number }; if (this.predogled) v[this.okrasSkupina] = this.okrasIzbran; return v; }

  private postaja(): string { return CILJI[this.teleport.mesto]!.postaja; }
  private narisiKnjigo(smer: 0 | 1 | -1): void {
    const g = this.g, i = this.knjigaRecept, r = RECEPTI[i], iz = IZDELKI[i], odk = g.odklenjeni(), odp = odk.includes(i), np = g.tek ? g.napredekRecepta(i) : { mesano: false, korak: -1 }, vrh = IZDELEK_IDS.slice().sort((a, b) => IZDELKI[a].dan - IZDELKI[b].dan), k = vrh.indexOf(i);
    const zmesaj = r.mesanica ? [{ opis: besedila.aplikacija.zmesajSestavine, ikona: 'mesalnik', stanje: (np.mesano ? 'opravljen' : 'trenutni') as 'opravljen' }] : [];
    const sest = new Map<string, number>(Object.entries(r.mesanica?.sestavine ?? {})); for (const x of r.koraki) if (x.sestavina) sest.set(x.sestavina, x.op === 'namazi' || x.op === 'nalij' ? 1 : x.enot);
    if (r.izIzdelka) sest.set(r.izIzdelka, 1); const zaz = [...new Set([...g.potrebe().map((x) => x.izdelek), ...vrh.filter((x) => odk.includes(x)).slice(-6).reverse()])].slice(0, 6);
    this.knjiga.nastavi({
      id: i, ime: vel(iz.imenovalnik[0]), ...(odp ? {} : { zaklep: besedila.aplikacija.odkleneSeDan(iz.dan) }), sestavine: [...sest].map(([id, n]) => ({ id, ime: id in IZDELKI ? IZDELKI[id as IzdelekId].imenovalnik[0] : IMENA_SESTAVIN[id as 'moka'], kolicina: n })), porcije: kolicina(r.donos, i), cena: iz.cena,
      koraki: [...zmesaj, ...r.koraki.map((x, j) => ({ opis: x.opis, ikona: U.ikonaKoraka(x), stanje: (np.mesano && j < np.korak ? 'opravljen' : np.mesano && j === np.korak ? 'trenutni' : 'caka') as 'caka' }))],
      pripet: g.tek?.pripet === i, zaznamki: zaz.map((x) => ({ id: x, ikona: x, izbran: x === i })), prejsnji: k > 0, naslednji: k < vrh.length - 1,
    }, this.ikone, smer);
  }

  private klik(id: string): void {
    const z = this.zaslon, g = this.g, n = g.profil.nastavitve; if (!z) return;
    if (id === 'nazajVSplet') { this.brezSobe = this.soba?.stanje === 'skupaj' ? '' : this.stanjeSobe; void this.world.session?.end(); return; }
    if (this.semGost && (z === 'skupaj' || z === 'povzetek')) return;
    if (this.semGost && z === 'premor' && id !== 'nadaljuj' && id !== 'kako') return;
    if (z === 'vprasanje') { const v = this.vprasanje; this.vprasanje = null; if (id === 'potrdi') { if (!this.mini) this.sklad.pop(); v?.da(); } else this.nazaj(); return; }
    if (id === 'nazaj' && !['miniRezultat', 'okraski'].includes(z)) { this.potrdiBrisanje = null; this.nazaj(); return; }
    switch (z) {
      case 'mesta': {
        if (id === 'potrdi' && this.potrdiBrisanje) { this.shramba.izbrisi(this.potrdiBrisanje); if (this.mesto === this.potrdiBrisanje) { this.mesto = null; this.g.zapustiDan(); this.g = new Igra(); this.odlozen = null; this.poMenjaviDneva(); this.g.premor = true; } this.potrdiBrisanje = null; } else if (id === 'preklici') this.potrdiBrisanje = null;
        const m = /^mesto\.(\d)\.(\w+)$/.exec(id); if (m) { const mm = (Number(m[1]) + 1) as Mesto; if (m[2] === 'izbrisi') this.potrdiBrisanje = mm; else if (m[2] === 'nova') { this.novaIgraNa = mm; this.odpri('novaIgra', true); return; } else { this.shrani(); if (this.nalozi(mm)) { this.sklad = []; this.g.premor = true; this.odpri('meni'); return; } this.obvesti({ vrsta: 'napaka', naslov: besedila.aplikacija.teIgreNiMogoceOdpreti }); } }
        this.narisi(); return;
      }
      case 'novaIgra': if (id === 'zacni') { this.shrani(); this.shramba.izbrisi(this.novaIgraNa); this.mesto = this.novaIgraNa; this.odlozen = null; this.g = new Igra({ ...novProfil(), tezavnost: this.novaTezavnost }); this.umeri(); this.poMenjaviDneva(); this.shrani(); this.sklad = []; this.izbranDan = 1; this.izbranNacin = 'zgodba'; if (this.soba) this.odpri('uvod'); else this.zacniVadnico(() => { this.izbranDan = 1; this.izbranNacin = 'zgodba'; this.odpri('uvod'); }); } else { this.novaTezavnost = id.slice(10) as Tezavnost; this.narisi(); } return;
      case 'meni': this.klikMeni(id); return;
      case 'dnevi': this.izbranDan = Number(id.slice(4)); this.izbranNacin = 'zgodba'; this.odpri('uvod', true); return;
      case 'uvod': if (id === 'odpri') this.zacni(this.izbranNacin, this.izbranDan); return;
      case 'povzetek': if (id === 'meni') { this.koncajDan(); this.odpri('meni'); } else if (id === 'ponovi') this.zacni(g.tek!.nacin, g.tek!.dan); else if (g.tek!.nacin === 'neskoncni') this.zacni('neskoncni'); else if (g.tek!.dan === 30 && g.tek!.nacin === 'zgodba') { this.koncajDan(); this.odpri('slavje'); this.zvok.ucinek('uspeh'); } else { this.izbranDan = Math.min(30, g.tek!.dan + 1); this.izbranNacin = g.tek!.nacin; this.koncajDan(); if (this.izbranNacin === 'brezCasa' && this.izbranDan > g.profil.dan) this.izbranDan = g.profil.dan; this.odpri('uvod'); } return;
      case 'slavje': if (id === 'meni') this.odpri('meni'); else if (id === 'dnevi') this.odpri('dnevi'); else this.klikMeni(id); return;
      case 'premor':
        if (id === 'nadaljuj') this.preklopiPremor(); else if (id === 'nastavitve') this.odpri('nastavitve', true); else if (id === 'kako') this.odpri('kako', true); else if (id === 'vadnica') this.zacniVadnico(() => this.odpri('meni'));
        else if (id === 'zakljuci') { if (g.tek?.nacin === 'prosto') { g.pocisti(); this.zapri(); } else { this.potrdiZakljucek = true; this.narisi(); } } else if (id === 'potrdi') { this.potrdiZakljucek = false; g.zakljuciDan(); this.obdelajDogodke(); } else if (id === 'preklici') { this.potrdiZakljucek = false; this.narisi(); }
        else if (id === 'meni') { this.shrani(); if (this.vadnica.aktivna) this.zakljuciVadnico(false); else if (g.tek && g.tek.nacin === 'prosto') this.zapustiNacin(); this.sklad = []; this.odpri('meni'); } return;
      case 'nastavitve': {
        const [a, b] = id.split('.'); const pr = (x: number, d: number): number => Math.max(0, Math.min(1, Math.round((x + d) * 10) / 10));
        if (a === 'glasba') { n.glasba = pr(n.glasba, b === 'vec' ? 0.1 : -0.1); } else if (a === 'ucinki') n.ucinki = pr(n.ucinki, b === 'vec' ? 0.1 : -0.1); else if (a === 'zvok') n.tiho = !n.tiho; else if (a === 'vibracije') n.vibracije = !n.vibracije; else if (a === 'hoja') n.hoja = !n.hoja; else if (a === 'puscica') n.puscica = !n.puscica; else if (a === 'dobava') { n.dobava = !n.dobava; if (!n.dobava && g.tek?.jutro) g.odpriPekarno(); } else if (a === 'polozaj') { n.sede = b === 'sedim'; this.umeri(); }
        else if (a === 'visina') { if (b === 'umeri') this.umeri(); else n.visinaPulta = Math.max(0.55, Math.min(1.15, Math.round((n.visinaPulta + (b === 'vec' ? 0.02 : -0.02)) * 100) / 100)); } else if (a === 'tezavnost') { g.profil.tezavnost = b as Tezavnost; if (g.tek && !g.tek.koncan && g.tek.nacin !== 'prosto') this.obvesti({ vrsta: 'namig', naslov: besedila.aplikacija.novaTezavnostVeljaOdNaslednjegaDne }, true); } else if (a === 'sumniki') { this.odpri('sumniki', true); return; }
        this.uporabiProfil(); this.shrani(); this.narisi(); return;
      }
      case 'trgovina': if (id.startsWith('kupi.')) { if (id === this.zadnjiNakup && this.t < this.nakupOd) return; this.zadnjiNakup = id; this.nakupOd = this.t + 0.6; const x = id.slice(5) as NadgradnjaId, st = g.profil.nadgradnje[x], i = g.kupi(x, st); this.trgSporocilo = i.ok ? (this.semGost ? besedila.dvoje.cakamNaPotrditev : besedila.aplikacija.kupljeno(NADGRADNJE[x].ime)) : i.razlog ?? ''; if (!this.semGost || !i.ok) this.zvok.ucinek(i.ok ? 'blagajna' : 'napaka'); this.obdelajDogodke(); this.narisi(); } return;
      case 'dobava': this.klikDobava(id); return;
      case 'okraski': {
        if (id === 'nazaj') { this.predogled = false; this.prizor.videz(this.videzPredogleda()); this.nazaj(); return; } if (id.startsWith('skupina.')) { this.okrasSkupina = id.slice(8) as VidezId; this.okrasIzbran = g.profil.videz[this.okrasSkupina]; this.predogled = false; } else if (id.startsWith('razlicica.')) { this.okrasIzbran = Number(id.slice(10)); this.predogled = true; } else if (id === 'predogled') this.predogled = !this.predogled; else if (id === 'vrni') { this.predogled = false; this.okrasIzbran = g.profil.videz[this.okrasSkupina]; } else if (id === 'potrdi') { const i = g.izberiVidez(this.okrasSkupina, this.okrasIzbran); if (!this.semGost || !i.ok) this.zvok.ucinek(i.ok ? 'odklep' : 'napaka'); this.predogled = false; this.obdelajDogodke(); this.uporabiProfil(); }
        this.prizor.videz(this.videzPredogleda()); this.narisi(); return;
      }
      case 'dosezki': if (id.startsWith('skupina.')) { this.dosSkupina = id.slice(8) as U.SkupinaDosezkov; this.dosStran = 0; } else this.dosStran = Math.max(0, this.dosStran + (id === 'naslednja' ? 1 : -1)); this.zvok.ucinek('stran'); this.narisi(); return;
      case 'mini': if (id === 'mirna') { this.miniMirna = !this.miniMirna; this.narisi(); } else if (id.startsWith('igraj.')) { this.miniId = id.slice(6) as MiniId; this.odpri('miniNavodila', true); } return;
      case 'miniNavodila': if (id === 'zacni') this.zacniMini(); return;
      case 'miniRezultat': if (id === 'znova') this.zacniMini(); else this.koncajMini(); return;
      case 'pomoc': this.preklopiPomoc(); return; case 'kako': if (id === 'vadnica') this.zacniVadnico(() => this.odpri('meni')); else this.nazaj(); return; case 'sumniki': this.nazaj(); return;
      case 'knjiga': {
        const vrh = IZDELEK_IDS.slice().sort((a, b) => IZDELKI[a].dan - IZDELKI[b].dan), k = vrh.indexOf(this.knjigaRecept);
        if (id === 'zapri') { this.preklopiKnjigo(); return; } if (id === 'pripni') { if (g.tek) g.pripniRecept(g.tek.pripet === this.knjigaRecept ? null : this.knjigaRecept); this.narisiKnjigo(0); return; }
        const nov = id === 'prejsnji' ? vrh[k - 1] : id === 'naslednji' ? vrh[k + 1] : (id.replace('zaznamek.', '') as IzdelekId); if (nov && nov in IZDELKI && nov !== this.knjigaRecept) { const s = vrh.indexOf(nov) > k ? 1 : -1; this.knjigaRecept = nov; this.narisiKnjigo(s); this.zvok.ucinek('stran'); } return;
      }
    }
  }
  private klikMeni(id: string): void {
    if (this.soba && ['neskoncni', 'brezcasa', 'prosto', 'minigre'].includes(id)) return;
    const g = this.g, vTeku = (): boolean => { const t = this.odlozen ?? g.tek; return !!t && !t.koncan; };
    const zacni = (f: () => void): void => { if (vTeku()) this.vprasaj({ naslov: besedila.aplikacija.prekinemZacetiDan, besedilo: besedila.aplikacija.napredekTegaDneBoIzgubljenZvezdice, da: besedila.aplikacija.prekini, ne: besedila.aplikacija.obdrzi }, () => { this.odlozen = null; f(); }); else f(); };
    switch (id) {
      case 'nadaljuj': if (this.odlozen) { const t = this.odlozen; this.odlozen = null; g.uvozi({ razlicica: RAZLICICA, profil: g.profil, tek: t }); this.poMenjaviDneva(); } if (g.tek && !g.tek.koncan) { this.zapri(); } else if (!this.soba && !g.profil.vadnica.koncana && g.profil.dan === 1) this.zacniVadnico(() => { this.izbranDan = 1; this.izbranNacin = 'zgodba'; this.odpri('uvod'); }, true); else { this.izbranDan = g.profil.dan; this.izbranNacin = 'zgodba'; this.odpri('uvod', true); } return;
      case 'zgodba': this.odpri('dnevi', true); return; case 'neskoncni': zacni(() => this.zacni('neskoncni')); return; case 'brezcasa': this.izbranNacin = 'brezCasa'; this.izbranDan = g.profil.dan; this.odpri('uvod', true); return;
      case 'prosto': if (g.tek && !g.tek.koncan && !this.odlozen) this.odlozen = structuredClone(g.tek); this.zacni('prosto', undefined, true); return;
      case 'minigre': this.odpri('mini', true); return; case 'trgovina': this.trgSporocilo = ''; this.odpri('trgovina', true); return; case 'okraski': this.okrasIzbran = g.profil.videz[this.okrasSkupina]; this.odpri('okraski', true); return; case 'dosezki': this.odpri('dosezki', true); return; case 'nastavitve': this.odpri('nastavitve', true); return; case 'kako': this.odpri('kako', true); return; case 'menjaj': this.shrani(); this.odpri('mesta', true); return;
    }
  }

  /* ===================== dan ===================== */

  zacni(nacin: Nacin, dan?: number, ohrani = false): void {
    if (this.soba && (this.semGost || nacin !== 'zgodba')) return;
    const t = this.odlozen ?? this.g.tek; if (!ohrani && t && !t.koncan && this.zaslon === 'uvod') { this.vprasaj({ naslov: besedila.aplikacija.prekinemZacetiDan, besedilo: besedila.aplikacija.napredekTegaDneBoIzgubljenZvezdice, da: besedila.aplikacija.prekini, ne: besedila.aplikacija.obdrzi }, () => { this.odlozen = null; this.g.zapustiDan(); this.zacni(nacin, dan); }); return; }
    if (!ohrani) this.odlozen = null; const i = this.g.zacniDan({ nacin, ...(dan ? { dan } : {}), seme: (Math.random() * 1e9) >>> 0 }); if (!i.ok) { this.obvesti({ vrsta: 'napaka', naslov: i.razlog! }); return; }
    this.poMenjaviDneva(); this.zapri(); this.teleport.postavi(0); this.shrani(); this.zvok.ucinek('zvonecVrat'); if (nacin === 'prosto') this.obvesti({ vrsta: 'namig', naslov: besedila.aplikacija.vsiReceptiSoOdprti, besedilo: besedila.aplikacija.peciInOkrasujPoSvoje }); if (nacin === 'neskoncni') this.obvesti({ vrsta: 'namig', naslov: besedila.aplikacija.vsakValJeVecji, besedilo: besedila.aplikacija.koOdidejoTrijeNepostrezeniGostjeSe });
    const d = this.g.dan; if (d?.nov) this.obvesti({ vrsta: 'recept', naslov: besedila.aplikacija.novRecept(IZDELKI[d.nov].imenovalnik[0]), besedilo: besedila.aplikacija.sTipkoXOdpresKnjigo, ikona: d.nov });
    if (this.g.tek?.jutro === 'naroci') this.odpriDobavo();
  }
  private koncajDan(): void { this.g.zapustiDan(); this.poMenjaviDneva(); this.shrani(); }
  private zapustiNacin(): void { const t = this.odlozen; this.odlozen = null; this.g.zapustiDan(); if (t) this.g.uvozi({ razlicica: RAZLICICA, profil: this.g.profil, tek: t }); this.poMenjaviDneva(); this.g.premor = true; this.shrani(); }
  umeri(): void { const n = this.g.profil.nastavitve; n.visinaPulta = Math.max(0.55, Math.min(1.1, Math.round((this.glava.y - 0.68) * 100) / 100)); this.uporabiProfil(); }

  private preklopiPomoc(): void {
    if (this.zaslon === 'pomoc') { if (this.nazajVMini()) return; this.nazajVIgro(); this.vadniKorak(this.vadnica.javi('pomocZaprta')); if (!this.vadnica.aktivna) { this.pokaziPot(); this.pomocDo = this.t + 12; } return; }
    if (this.zaslon === 'knjiga' && !this.vadnica.aktivna) this.nazajVIgro();
    if (!this.zaslon && (this.g.tek || this.mini)) { this.odpri('pomoc'); this.vadniKorak(this.vadnica.javi('pomocOdprta')); }
  }
  private preklopiKnjigo(): void {
    if (this.zaslon === 'knjiga') { this.nazajVIgro(); this.zvok.ucinek('stran'); this.vadniKorak(this.vadnica.javi('knjigaZaprta')); return; } if (this.mini) return;
    if (this.zaslon === 'pomoc' && !this.vadnica.aktivna) this.nazajVIgro();
    if (!this.zaslon && this.g.tek) { this.knjigaRecept = this.g.aktivniRecept() ?? 'zemlja'; this.odpri('knjiga'); this.vadniKorak(this.vadnica.javi('knjigaOdprta')); }
  }
  private preklopiPremor(): void {
    const z = this.zaslon; if (z === 'premor') { this.nazajVIgro(); this.vadniKorak(this.vadnica.javi('premorZaprt')); return; }
    if (!z && this.mini) { this.vprasaj({ naslov: besedila.aplikacija.zapustimMiniIgro, besedilo: besedila.aplikacija.igraJeUstavljenaRezultatTegaPoskusa, da: besedila.aplikacija.zapusti, ne: besedila.aplikacija.igrajNaprej }, () => this.koncajMini()); return; }
    if (!z) { if (this.g.tek) { this.odpri('premor'); this.shrani(); this.vadniKorak(this.vadnica.javi('premorOdprt')); } return; }
    if (z === 'pomoc') this.preklopiPomoc(); else if (z === 'knjiga') this.preklopiKnjigo(); else if (!['mesta', 'meni', 'povzetek', 'slavje'].includes(z) || this.sklad.length) this.klik('nazaj'); // povsod drugje korak nazaj, tako kot gumb na plošči
  }
  /** Osvetli talni krog postaje, kjer čaka naslednja poteza. */
  private pokaziPot(): void { if (!this.g.tek || this.g.tek.nacin === 'prosto') return; const p = this.g.naslednjaPoteza().postaja; if (p !== this.postaja()) this.teleport.namig = CILJI.findIndex((c) => c.postaja === p); }
  private nazajVIgro(): void { this.zapri(); }

  /* ===================== vadnica in namigi ===================== */

  zacniVadnico(poKoncu: () => void, nadaljuj = false): void {
    if (this.soba) { this.obvesti({ vrsta: 'namig', naslov: besedila.dvoje.samoSam }, true); return; }
    this.poVadnici = poKoncu; if (this.g.tek && !this.g.tek.koncan && !this.odlozen && this.g.tek.nacin !== 'prosto') this.odlozen = structuredClone(this.g.tek);
    this.g.zacniDan({ nacin: 'prosto', dan: this.g.profil.dan }); const od = nadaljuj ? this.g.profil.vadnica.korak : 0; this.vadnica.zacni(od); this.poMenjaviDneva(); this.zapri(); this.teleport.postavi(this.vadnica.korak > KORAKI_VADNICE.findIndex((k) => k.id === 'teleport') ? CILJI.findIndex((c) => c.postaja === 'pecica') : 3); this.narisiVadnico();
  }
  private narisiVadnico(uspeh = false): void {
    const k = this.vadnica.trenutni; this.tVadnica.koren.visible = !!k; for (const r of ['leva', 'desna'] as const) this.krmilnika[r].koren.visible = !!k && k.stran === r; if (!k) { this.kazalci.odjavi(this.tVadnica); this.teleport.namig = -1; return; }
    U.tablaVadnice(this.tVadnica, { naslov: k.naslov, povedi: k.id === 'teleport' && this.g.profil.nastavitve.hoja ? [besedila.vadnica.levoPalicoPotisniInHodi, besedila.vadnica.pojdiDesnoDoPecice] : k.povedi, korak: this.vadnica.korak + 1, korakov: KORAKI_VADNICE.length, uspeh }, this.ikone); this.kazalci.prijavi(this.tVadnica, () => this.zakljuciVadnico(true)); this.postaviVadnico(); this.krmilnika[k.stran].osvetli(k.gumb); this.teleport.namig = k.id === 'teleport' ? CILJI.findIndex((c) => c.postaja === 'pecica') : -1;
  }
  /** Tabla in povečan krmilnik stojita nad postajo, kjer se vadi, in ne zakrivata pulta. */
  private postaviVadnico(): void {
    const c = CILJI[this.teleport.mesto]!, s = Math.sin(c.yaw), k = Math.cos(c.yaw), y = Math.max(this.glava.y - 0.02, this.g.profil.nastavitve.visinaPulta + (c.postaja === 'pecica' ? 0.84 : 0.52)), poz = (o: Object3D, bok: number, r: number, dy = 0): void => { o.position.set(c.x - s * r + k * bok, y + dy, c.z - k * r - s * bok); o.rotation.set(0, c.yaw, 0); };
    poz(this.tVadnica.koren, 0.2, 0.68); for (const r of ['leva', 'desna'] as const) poz(this.krmilnika[r].koren, -0.36, 0.62, -0.04);
  }
  private vadniKorak(ok: boolean): void { if (!ok) return; this.zvok.ucinek('uspeh', { moc: 0.6 }); if (!this.vadnica.aktivna) this.zakljuciVadnico(false); else this.narisiVadnico(true); }
  private zakljuciVadnico(preskok: boolean): void {
    if (preskok || this.vadnica.aktivna) this.vadnica.koncaj(); this.narisiVadnico(); this.zapustiNacin(); const f = this.poVadnici; this.poVadnici = null; this.obvesti({ vrsta: 'namig', naslov: preskok ? besedila.aplikacija.vadnicoLahkoPonovisVPremoru : besedila.aplikacija.odlicnoZdajZnasVse }); f?.();
  }
  private namigNaprave(n: string): void { const x = NAMIGI[n]; if (x && !this.vadnica.aktivna && this.g.namig(`${n}`)) this.obvesti({ vrsta: 'namig', naslov: x.naslov, besedilo: x.besedilo }); }

  obvesti(m: U.ModelObvestila, takoj = false): void { if (takoj) { this.obvestila.unshift(m); this.obvestiloDo = 0; } else if (!this.obvestila.some((x) => x.naslov === m.naslov)) this.obvestila.push(m); if (this.obvestila.length > 6) this.obvestila.length = 6; }
  /** Zadnje prikazano obvestilo (za preizkuse). */
  zadnjeObvestilo = '';
  private osveziObvestila(): void {
    const k = this.tObvestilo.koren; if (this.t < this.obvestiloDo) return; const m = this.obvestila.shift(); k.visible = !!m; if (!m) return; U.trakObvestila(this.tObvestilo, m, this.ikone); this.zadnjeObvestilo = m.naslov; this.obvestiloDo = this.t + (m.besedilo ? 4.2 : 2.6);
    const yaw = Math.atan2(-this.smer.x, -this.smer.z); this.zasidraj(k, 0.86, !this.zaslon && this.postaja() === 'prodaja' ? -0.56 : -0.3); /* ob pultu pod obrazom gosta */ k.rotation.set(-0.16, yaw, 0, 'YXZ'); if (this.zaslon) k.position.y -= this.mini ? 0.4 : 0.24;
  }

  /* ===================== mini igre ===================== */

  private zacniMini(): void {
    this.mini?.dispose(); this.mini = ustvariMini(this.miniId); if (!this.miniOder) { this.miniOder = oder(); this.miniKoren.add(this.miniOder); } const h = this.g.profil.nastavitve.visinaPulta; this.miniKoren.position.set(CILJI[0]!.x, h, CILJI[0]!.z - 0.5); this.miniKoren.add(this.mini.koren); this.miniKoren.updateMatrixWorld(true);
    const s = this.g.tek; this.zapri(); this.g.premor = true; void s; this.teleport.postavi(0); this.vidnostSveta(); this.prizor.svetloba.osveziSence(); this.mini.zacni({ mirna: this.miniMirna, tezavnost: this.g.profil.tezavnost, seme: (Math.random() * 1e9) >>> 0 }); this.glasba(); this.zvok.ucinek('odklep');
  }
  private koncajMini(): void { this.vprasanje = null; this.mini?.dispose(); this.mini?.koren.removeFromParent(); this.mini = null; this.vidnostSveta(); this.prizor.svetloba.osveziSence(); this.sklad = ['meni']; this.odpri('mini'); this.g.premor = true; }
  private posodobiMini(dt: number): void {
    const m = this.mini!; for (const r of this.vnos.roke) { const v = this.miniRokeV[r.stran]; v.p.copy(r.p); this.miniKoren.worldToLocal(v.p); v.q.copy(r.q); v.sprozilec = r.sprozilec && !this.zaslon; v.sprozilecPritisk = r.sprozilecPritisk && !this.zaslon; v.prijem = r.prijem; v.prijemPritisk = r.prijemPritisk; v.prijemSpust = r.prijemSpust; v.veljavna = r.veljavna; }
    if (this.zaslon || (this.world.session && this.world.visibilityState.peek() !== VisibilityState.Visible)) return; m.posodobi(dt, this.miniRokeV.leva, this.miniRokeV.desna);
    for (const d of m.dogodki) { if (d.vrsta === 'zvok') this.zvok.ucinek(d.id as Ucinek); else if (d.vrsta === 'tresljaj' && d.roka && this.g.profil.nastavitve.vibracije) this.vnos.tresljaj(d.roka, d.id === 'mocno' ? 0.6 : 0.25, 35); } m.dogodki.length = 0;
    if (m.stanje.faza === 'konec' && m.rezultat) { const r = m.rezultat, prej = this.g.profil.rekordi.mini[this.miniId] ?? 0; this.miniNovRekord = !this.miniMirna && r.tocke > prej; this.g.zapisiMini(this.miniId, { ...r, mirna: this.miniMirna }); this.obdelajDogodke(); this.zvok.ucinek(r.uspeh ? 'uspeh' : 'konecDneva'); this.odpri('miniRezultat'); }
  }

  /* ===================== dogodki pravil ===================== */

  private kje(id: number): Vector3 | undefined { return this.predmeti.polozaj(id, new Vector3()) ?? undefined; }
  obdelajDogodke(): void { const dogodki = this.g.preberiDogodke(); this.skupna?.dodajDogodke(dogodki); for (const d of dogodki) { uciSe(this.g, d); this.dogodek(d); } }
  private dogodek(d: Dogodek): void {
    const z = this.zvok, P = this.prizor, na = (p?: Vector3): { na?: [number, number, number] } => (p ? { na: [p.x, p.y, p.z] } : {}); const napr = (n: string): Vector3 => { const v = new Vector3(); (n === 'cvrtnik' ? P.cvrtnik : n === 'vafelj' ? P.vafelj : n === 'ponev' ? P.ponev : n === 'skodelica' ? P.ozemalnik : P.pecice[Number(n.slice(6)) - 1]!).koren.getWorldPosition(v); v.y += 0.3; return v; };
    switch (d.t) {
      case 'premik': {
        if (!this.soba) break;
        const oddaljena = this.semGost ? 'roka.' : 'roka2.';
        if ((jeRoka(d.v) && d.v.startsWith(oddaljena)) || (jeRoka(d.iz) && d.iz.startsWith(oddaljena) && !jeRoka(d.v))) {
          const p = this.kje(d.id);
          if (p) z.ucinek(jeRoka(d.v) ? 'prijem' : 'odlozi', na(p));
        }
        break;
      }
      case 'padec': setTimeout(() => z.ucinek('padec', { moc: 0.6 }), 350); break; case 'vrnitev': { const p = this.kje(d.id); if (p) P.delci.sprozi('iskre', p, 0.5); z.ucinek('odlozi', { ...na(p), moc: 0.5 }); break; }
      case 'namig': this.obvesti({ vrsta: 'namig', naslov: d.besedilo }, true); break;
      case 'sestavina': { const p = this.kje(this.g.skleda.id); if (d.s === 'voda' || d.s === 'mleko') z.ucinek('tekocina', na(p)); else z.ucinek('sestavina', na(p)); if (p && d.s === 'moka') P.delci.sprozi('moka', p.setY(p.y + 0.12), 0.8); break; }
      case 'mesanje': z.ucinek(d.start ? 'mesalnikStart' : 'mesalnikKonec'); if (!d.start && this.g.tek?.nacin !== 'prosto') this.obvesti({ vrsta: 'namig', naslov: RECEPTI[d.izdelek!].mesanica!.vrsta === 'testo' ? besedila.aplikacija.testoJePripravljeno : besedila.aplikacija.masaJePripravljena, ikona: d.izdelek! }); break;
      case 'delo': if (d.koncan) { this.predmeti.poskoci(d.id); const x = this.g.predmet(d.id); if (x && (x.ref === 'caj' || x.ref === 'kakav') && (d.op === 'nalij' || d.op === 'mesaj')) { const p = this.kje(d.id); if (p) P.delci.sprozi('para', p.setY(p.y + 0.09), 0.6); } } break; // topel napitek se pokadi
      case 'razdeljeno': d.novi.forEach((i) => this.predmeti.poskoci(i)); break;
      case 'naprava': z.ucinek(d.odprta ? 'vrataPecicaOdpri' : 'vrataPecicaZapri', { ...na(napr(d.naprava)), visina: d.naprava.startsWith('pecica') ? 1 : 1.3 }); if (d.naprava === 'cvrtnik' && !d.odprta && this.g.vNapravi('cvrtnik').length) z.ucinek('cvrtje', na(napr('cvrtnik'))); if (d.odprta) { const x = this.g.stanjeNaprave(d.naprava); if (x.stanje === 'surovo' && x.delez > 0.02) z.ucinek('surovo', na(napr(d.naprava))); } P.osveziSence(); break;
      case 'peceno': { const p = napr(d.naprava); z.ucinek('peceno', na(p)); P.delci.sprozi('para', p, 0.8); break; }
      case 'opozorilo': z.ucinek('opozoriloPeke', na(napr(d.naprava))); break; case 'zazgano': { const p = napr(d.naprava); z.ucinek('zazgano', na(p)); P.delci.sprozi('para', p, 1.4); break; }
      case 'izdelano': { const p = this.kje(d.id); z.ucinek('zvezdica', { ...na(p), moc: 0.5 }); if (p) P.delci.sprozi('iskre', p, 0.7); break; }
      case 'prihod': z.ucinek('zvonecVrat', { na: [2.7, 2, -3.5] }); break;
      case 'priPultu': case 'govor': {
        const v = this.gostje.vidi.get(d.gost); if (!v) break;
        const kdo = v.lik.id, raz = d.t === 'govor' ? d.razpolozenje : 'vesel', kosi = kosiGovora(kdo, d.besedilo, d.t === 'govor' && d.napaka), p = v.lik.koren.position, kje: [number, number, number] = [p.x, v.lik.visina * 0.88, p.z];
        this.gostje.reci(d.gost, d.besedilo, this.t, kosi.reduce((n, k) => n + kosGovora(kdo, k)![2], 0));
        const mrmraj = (): void => { v.lik.govori(Math.min(3.2, d.besedilo.length * 0.06)); z.govor(kdo, Math.min(14, Math.ceil(d.besedilo.length / 5)), kje, raz); };
        if ((ZGODBICE[kdo as StrankaId] as string[] | undefined)?.includes(d.besedilo) && this.postaja() === 'prodaja') this.namigNaprave('gost');
        if (!kosi.length) mrmraj(); else void z.izreci(kdo, kosi, kje).then((ok) => { if (!ok) mrmraj(); });
        break;
      }
      case 'prodano': { P.blagajna.praznuj(); P.blagajna.zneseki(`+${d.zasluzek}`); P.blagajna.predal = 1; setTimeout(() => { P.blagajna.predal = 0; }, 1200); const p = new Vector3(); P.blagajna.koren.getWorldPosition(p); p.y += 0.3; z.ucinek('blagajna', na(p)); setTimeout(() => z.ucinek('kovanci', na(p)), 220); P.delci.sprozi('kovanci', p, 1); const g = this.gostje.vidi.get(d.gost); if (g) P.delci.sprozi('srcki', g.lik.koren.position.clone().setY(g.lik.visina), 0.8); break; }
      case 'paket': z.ucinek('pakiranje', na(this.kje(d.id))); break;
      case 'cilj': z.ucinek('zvezdica'); if (this.g.dan) this.obvesti({ vrsta: 'dosezek', naslov: d.i === 0 ? besedila.aplikacija.glavniCiljDosezen : besedila.aplikacija.izzivOpravljen, besedilo: d.i === 0 ? this.g.dan.glavni.besedilo : this.g.dan.izziva[d.i - 1]!.besedilo }); break;
      case 'dosezek': { const x = DOSEZKI.find((y) => y.id === d.id)!; z.ucinek('dosezek'); this.obvesti({ vrsta: 'dosezek', naslov: x.ime, besedilo: x.opis }); break; }
      case 'posebno': if (d.uspeh) { z.ucinek(d.id === 'rojstniDan' ? 'svecke' : 'uspeh'); P.delci.sprozi('konfeti', new Vector3(0, 1.9, -1.1), 1.2); } break;
      case 'robot': if (d.besedilo) { z.ucinek(d.stanje === 'caka' ? 'robotCaka' : 'robot'); P.robot.govori(1.4); this.obvesti({ vrsta: 'namig', naslov: besedila.aplikacija.drobtincek(d.besedilo), ikona: 'robot' }); } break;
      case 'val': if (this.g.tek?.nacin === 'neskoncni' || d.n > 1) this.obvesti({ vrsta: 'namig', naslov: besedila.aplikacija.valGostov(d.n), besedilo: besedila.aplikacija.pripraviZalogo }); break;
      case 'kombi': if (d.faza === 'naroceno') this.obvesti({ vrsta: 'namig', naslov: besedila.dobava.kombi, ikona: 'vrecka' }, true); else { z.ucinek('hupa', { na: [2.2, 1, -5] }); this.obvesti({ vrsta: 'namig', naslov: besedila.dobava.prisel, besedilo: besedila.dobava.priselOpis, ikona: 'vrecka' }, true); } break;
      case 'odpakirano': {
        const p = this.kje(d.id) ?? P.okvirji.svet('razklad', [0, 0, 0]).clone(); p.y += 0.2; z.ucinek('pakiranje', na(p)); if (!d.s) { P.delci.sprozi('drobtine', p, 0.5); break; }
        const s = d.s, cilj = P.mestoVira(s, new Vector3()); P.zaloga.poleti(s, p, cilj, () => { P.delci.sprozi('iskre', cilj, 0.5); z.ucinek('sestavina', na(cilj)); }); break;
      }
      case 'odprto': z.ucinek('zvonecVrat', { na: [2.7, 2, -3.5] }); this.obvesti({ vrsta: 'namig', naslov: besedila.dobava.odprto, besedilo: besedila.dobava.odprtoOpis }); break;
      case 'nakup': z.ucinek('odklep'); break; case 'shrani': this.shrani(); break;
      case 'konecDneva': z.ucinek('konecDneva'); this.inter.skrij(); if (this.g.tek!.cilji[0]) P.delci.sprozi('konfeti', this.glava.clone().addScaledVector(this.smer, 0.9), 1.5); this.odpri('povzetek'); break;
    }
  }

  /* ===================== table ===================== */

  private risiCe(k: string, v: string, f: () => void): void { if (this.kljuci.get(k) !== v) { this.kljuci.set(k, v); f(); } }
  private osveziTable(dt: number): void {
    if (this.mini) { this.kartica.koren.visible = false; return; } this.osvezitevCez -= dt; const kk = this.kartica.koren; if (this.osvezitevCez > 0) { if (this.zaslon === 'knjiga') kk.visible = false; return; } this.osvezitevCez = 0.2; // petkrat na sekundo je dovolj; sestavljanje besedil na vsako sličico bi polnilo pomnilnik
    const g = this.g, t = g.tek, d = g.dan;
    if (t && this.zaslon !== 'povzetek') {
      const c = d ? g.napredekCilja(d.glavni.cilj) : null, ostalo = t.prihodi.length + t.gostje.filter((x) => x.narocilo && !x.narocilo.placano).length, ur = 8 + Math.floor((t.cas / t.trajanje) * 10), mn = Math.floor((((t.cas / t.trajanje) * 10) % 1) * 6) * 10;
      const m: U.ModelStanja = { naslov: this.vadnica.aktivna ? besedila.aplikacija.vadnica : t.nacin === 'zgodba' ? besedila.aplikacija.dan(t.dan) : t.nacin === 'neskoncni' ? besedila.aplikacija.val(t.val) : IME_NACINA[t.nacin], ...(t.nacin === 'zgodba' ? { ura: `${ur}.${String(mn).padStart(2, '0')}`, delezDneva: Math.round((t.cas / t.trajanje) * 50) / 50 } : {}), gostje: t.jutro ? (t.kombi ? besedila.dobava.kombiPride : besedila.dobava.jutro) : t.nacin === 'prosto' ? besedila.aplikacija.peciPoSvoje : t.nacin === 'neskoncni' ? besedila.aplikacija.postrezeni(t.stat.postrezenih) : ostalo ? besedila.aplikacija.se2(steto(ostalo, GOSTJE)) : t.stat.odslo ? besedila.aplikacija.gostovNiVec : besedila.aplikacija.vsiSoPostrezeni, kovanci: g.profil.kovanci, ...(d && c ? { cilj: { besedilo: d.glavni.besedilo, vrednost: c.je, cilj: c.cilj }, zvezdice: t.cilji.filter(Boolean).length } : {}) };
      this.risiCe('stanje', JSON.stringify(m), () => U.tablaStanja(this.tStanje, m, this.ikone));
      const vsi = t.gostje.filter((x) => x.mesto >= 0 && x.narocilo).sort((a, b) => a.mesto - b.mesto), zal = new Map<string, number>(); for (const p of t.predmeti) if (jeKoncan(p) && (p.kakovost ?? 1) >= 0.35) zal.set(p.ref, (zal.get(p.ref) ?? 0) + 1);
      const gm: U.GostNaTabli[] = vsi.map((x) => ({ id: x.kdo, ime: STRANKE[x.kdo].ime, potrpljenje: g.mirno ? null : Math.round((x.potrpljenje / x.najvec) * 12) / 12, prvi: x.mesto === 0, vrstice: x.narocilo!.vrstice.map((v) => { const z = zal.get(v.izdelek) ?? 0; zal.set(v.izdelek, z - v.n); return { id: v.izdelek, kolicina: v.n, pripravljeno: z >= v.n }; }), ...(zelje(x.narocilo!).length ? { opomba: zelje(x.narocilo!).join(', ') } : {}) }));
      this.risiCe('narocila', JSON.stringify(gm), () => U.tablaNarocil(this.tNarocila, { gostje: gm, prazno: t.nacin === 'prosto' ? besedila.aplikacija.danesPecesBrezNarocil : besedila.aplikacija.gostjeSoNaPotiPripraviZalogo }, this.ikone));
    } else if (!t) { this.risiCe('stanje', 'prazno', () => U.tablaStanja(this.tStanje, { naslov: besedila.aplikacija.doberDan, gostje: besedila.aplikacija.pekarnaCakaNate, kovanci: g.profil.kovanci }, this.ikone)); this.risiCe('narocila', 'prazno', () => U.tablaNarocil(this.tNarocila, { gostje: [], prazno: besedila.aplikacija.pekarnaJeSeZaprta }, this.ikone)); }
    // pripeta kartica: ob delovni površini postaje, kjer je igralec
    const pr = t?.pripet, k = this.kartica.koren; k.visible = !!pr && !this.mini && this.zaslon !== 'knjiga';
    if (pr) {
      const r = RECEPTI[pr], np = g.napredekRecepta(pr), kor = r.koraki[np.korak], vs = g.skleda.vsebina ?? [], sest = !np.mesano && r.mesanica ? Object.entries(r.mesanica.sestavine).map(([id, n]) => ({ id, ime: `${n}× ${IMENA_SESTAVIN[id as 'moka']}`, kolicina: n!, dodano: vs.filter((x) => x === id).length >= n! })) : [], od = r.mesanica ? 1 : 0;
      const m: U.ModelKartice = { id: pr, ime: vel(IZDELKI[pr].imenovalnik[0]), korak: np.mesano ? np.korak + 1 + od : 1, korakov: r.koraki.length + od, trenutni: np.mesano ? { opis: kor?.opis ?? besedila.aplikacija.koncano, ikona: kor ? U.ikonaKoraka(kor) : pr } : { opis: besedila.aplikacija.zmesajSestavine, ikona: 'mesalnik' }, ...(r.koraki[np.korak + 1] ? { naslednji: r.koraki[np.korak + 1]!.opis } : {}), ...(sest.length ? { sestavine: sest } : {}) };
      this.risiCe('kartica', JSON.stringify(m), () => this.kartica.nastavi(m, this.ikone));
      const c = CILJI[this.teleport.mesto]!, s = Math.sin(c.yaw), q = Math.cos(c.yaw), b = 0.44, rr = 0.56, y = g.profil.nastavitve.visinaPulta + 0.4; k.position.set(c.x - s * rr - q * b, y, c.z - q * rr + s * b); k.rotation.set(-0.12, c.yaw + 0.5, 0, 'YXZ');
    }
  }

  /** Vidna dlan s predmetom ostane na pultu, tudi če je prava roka nižje (v očalih pulta ne čutiš). */
  private dvigniDlani(): void {
    const h = this.mini ? this.miniKoren.position.y : this.prizor.okvirji.pulti.position.y;
    for (const r of this.vnos.roke) { const a = this.sidro[r.stran], nad = this.mini ? Math.abs(r.p.x) < 0.75 && r.p.z < -0.12 && r.p.z > -1 : PLOSCE.some((x) => r.p.x > x.x0 && r.p.x < x.x1 && r.p.z > x.z0 && r.p.z < x.z1), g = h + (this.g.tek && this.g.vRoki(r.stran)?.v === 'orodje' ? -0.015 : 0.02) - r.p.y; const c = nad && g > 0 && g < 0.4 ? g : 0; this.dvig[r.stran] += (c - this.dvig[r.stran]) * 0.5; a.position.set(0, this.dvig[r.stran], 0).applyQuaternion(this.qi.copy(r.q).invert()); }
  }
  /* ===================== zanka ===================== */

  private opisLeve = (): ReturnType<Interakcija['opis']> => this.inter.opis('leva'); private opisDesne = (): ReturnType<Interakcija['opis']> => this.inter.opis('desna');
  /** Zaporedna sličica zanke. */
  st = 0;
  slicica(dt: number, t: number): void {
    this.st++;
    const zac = performance.now(), dtS = dt; this.t = t; const o = this.world.player; this.world.camera.updateWorldMatrix(true, false);
    if (this.world.session) { o.head.getWorldPosition(this.glava); this.smer.set(0, 0, -1).transformDirection(o.head.matrixWorld); this.gor.set(0, 1, 0).transformDirection(o.head.matrixWorld); } else { this.world.camera.getWorldPosition(this.glava); this.world.camera.getWorldDirection(this.smer); }
    this.vnos.posodobi(dt);
    if (this.umeriCez > 0) { this.umeriCez -= dt; if (this.umeriCez <= 0) { this.teleport.postavi(this.teleport.mesto); if (!this.mesto && !this.semGost) this.umeri(); if (this.odprta && this.zaslon) this.zasidraj(this.odprta.koren, this.razdalja(this.zaslon)); } }
    if (this.vnos.a) this.preklopiPomoc(); if (this.vnos.x) this.preklopiKnjigo(); if (this.vnos.y) this.preklopiPremor(); if (this.vnos.b && !this.zaslon && this.g.tek) { const i = this.inter.razveljavi(this.postaja()); if (!i.ok && i.razlog) this.obvesti({ vrsta: 'namig', naslov: i.razlog }, true); }
    this.dvigniDlani(); this.kazalci.posodobi(dt); const svet = !this.zaslon && !this.mini;
    for (const r of this.vnos.roke) if (this.kazalci.naPlosci[r.stran] && !this.g.vRoki(r.stran)) r.sprozilecPritisk = false;
    this.soigralec?.posodobi(dt);
    this.teleport.posodobi(svet && !!this.g.tek, !this.mini, t, dt); this.poisciPlosco(dt);
    if (this.mini) this.posodobiMini(dtS); else { this.inter.posodobi(dt, t, svet); if (!this.semGost && (svet || (this.soba && !this.g.premor))) this.g.posodobi(dt); }
    if (this.vadnica.aktivna && this.teleport.hoja && this.vadnica.trenutni?.id === 'teleport') { const c = CILJI[4]!; if (Math.hypot(this.glava.x - c.x, this.glava.z - c.z) < 0.42) this.vadniKorak(this.vadnica.javi('teleport', c.postaja)); }
    if (this.vadnica.aktivna) { this.vadniKorak(this.vadnica.preveri()); const k = this.vadnica.trenutni; if (k) { this.krmilnika[k.stran].posodobi(dt, t); this.krmilnika[k.stran].palica(k.palica === 'levodesno' ? Math.sin(t * 2.4) : 0, k.palica === 'naprej' ? 0.5 + 0.5 * Math.sin(t * 2.4) : 0); } const blizu = this.zaslon === null; this.tVadnica.koren.visible = !!k && blizu; if (k) this.krmilnika[k.stran].koren.visible = blizu; this.tVadnica.posodobi(dt); }
    this.obdelajDogodke(); if (!this.mini) { this.prizor.posodobi(this.g, dt, t, this.glava); this.predmeti.posodobi(dt); this.gostje.posodobi(this.g, this.zaslon && this.zaslon !== 'povzetek' ? 0 : dt, t); this.vrata(dt); }
    this.kazi(dt, t, svet); this.osveziTable(dt); this.osveziObvestila(); this.odprta?.posodobi(dt); this.kartica.posodobi(dt); this.samodejniNamig(dt);
    for (const r of this.vnos.roke) { const rv = this.rokavice[r.stran], p = this.g.tek ? this.g.vRoki(r.stran) : undefined; rv.koren.visible = r.veljavna; const drzi = !!p || (this.mini ? (r.stran === 'leva' ? this.mini.drziLeva : this.mini.drziDesna) : false); rv.prijem = p ? this.predmeti.stisk(p) : drzi ? 0.72 : r.prijem ? 1 : this.inter.cilj[r.stran] ? 0.15 : 0; rv.kazalec = !drzi && this.kazalci.naPlosci[r.stran] ? 1 : 0; rv.posodobi(dt); }
    for (const r of this.vnos.roke) { const c = svet && !this.zaslon && r.veljavna ? this.inter.cilj[r.stran] : null; this.napisi[r.stran].posodobi(dt, c?.kljuc ?? '', r.hitrost.length(), this.g.tek?.tezavnost === 'tezka' ? 0.9 : 0.45, this.glava, r.stran === 'leva' ? this.opisLeve : this.opisDesne); }
    this.posredujPozo(); this.tablaSobe(); this.skupna?.vrti(this.prizor.stojalo.kot, this.inter.vrtiStojalo); this.skupna?.posodobi();
    this.zanke(); this.zvok.poslusalec([this.glava.x, this.glava.y, this.glava.z], [this.smer.x, this.smer.y, this.smer.z], [this.gor.x, this.gor.y, this.gor.z]);
    if (this.t - this.zadnjeShranjevanje > 25 && this.g.tek && !this.g.tek.koncan && !this.zaslon) this.shrani();
    this.casRisanja = performance.now() - zac; this.meri(dt);
  }
  private zankeCez = 0;
  private zanke(): void {
    const g = this.g; this.zankeCez = (this.zankeCez + 1) % 6; if (this.zankeCez) return; const tece = !!g.tek && !g.premor && !this.mini, z = this.zvok, v = this.zv3; const kje = (o: Object3D): [number, number, number] => { o.getWorldPosition(v); return [v.x, v.y, v.z]; };
    const n = (zn: 'mesalnik' | 'pecica' | 'cvrtnik' | 'ponev', id: string, on: boolean, o: Object3D): void => this.risiCe(`zanka:${id}`, String(on), () => z.zanka(zn, id, on, kje(o)));
    n('mesalnik', 'mesalnik', tece && g.tek!.mesalnik.deluje, this.prizor.mesalnik.koren); for (let i = 0; i < 3; i++) n('pecica', `pecica${i + 1}`, tece && g.stanjeNaprave(`pecica${i + 1}`).stanje === 'pece', this.prizor.pecice[i]!.koren);
    n('cvrtnik', 'cvrtnik', tece && g.stanjeNaprave('cvrtnik').stanje === 'pece', this.prizor.cvrtnik.koren); n('ponev', 'ponev', tece && g.stanjeNaprave('ponev').stanje === 'pece', this.prizor.ponev.koren);
  }
  /** Ko igralec dlje časa ne napreduje, dobi eno jasno potezo; pogostost je odvisna od težavnosti. */
  private samodejniNamig(dt: number): void {
    const g = this.g; if (!g.tek || this.zaslon || this.mini || this.vadnica.aktivna || g.tek.nacin === 'prosto' || g.profil.nastavitve.puscica) return; this.namigCez += dt; if (this.namigCez < 0.5) return; dt = this.namigCez; this.namigCez = 0; const p = g.naslednjaPoteza().besedilo; if (p !== this.zadnjaPoteza) { this.zadnjaPoteza = p; this.brezNapredka = 0; return; }
    this.brezNapredka += dt; if (this.brezNapredka > PRAVILA[g.tek.tezavnost].namigPo + 6) { this.brezNapredka = -25; if (g.gostPriPultu() || g.tek.cas < 60) { this.obvesti({ vrsta: 'namig', naslov: p }); this.pokaziPot(); } }
  }
  private meri(dt: number): void {
    this.meriIzris.push(dt * 1000); if (this.meriIzris.length > 240) this.meriIzris.shift(); const i = this.world.renderer.info.render; if (this.t - this.zadnjiMeritevIzpis < 1) return; this.zadnjiMeritevIzpis = this.t; const s = [...this.meriIzris].sort((a, b) => a - b), ms = s[Math.floor(s.length / 2)]!, p95 = s[Math.floor(s.length * 0.95)]!; this.zmogljivost = { ms, p95, klici: i.calls, trikotniki: i.triangles };
    this.tMeritev.koren.visible = this.meritev; if (this.meritev) { U.tablaZmogljivosti(this.tMeritev, { ms: Math.round(ms * 10) / 10, fps: Math.round(1000 / ms), p95: Math.round(p95 * 10) / 10, klici: i.calls, trikotniki: i.triangles, dodatno: besedila.aplikacija.kodaMs(this.casRisanja.toFixed(1)) }); this.zasidraj(this.tMeritev.koren, 1, 0.24, 0.45); }
  }
  /** Ponovljiv obremenitveni prizor: 6 gostov, polna vitrina, tri pečice, robot in okrašena torta. */
  obremenitev(): void {
    const g = this.g; g.profil.nadgradnje = { pecica: 2, mesalnik: 2, vitrina: 2, robot: 1 }; g.profil.dan = 30; g.zacniDan({ nacin: 'brezCasa', dan: 30, seme: 4242 }); const t = g.tek!; let id = 5000; const kos = (ref: IzdelekId, mesto: string, x: object = {}): void => { t.predmeti.push({ id: id++, v: 'kos', ref, mesto, varno: mesto, korak: RECEPTI[ref].koraki.length, napredek: 0, stanje: 'peceno', kakovost: 1, ...x }); };
    const jedi = IZDELEK_IDS.filter((i) => IZDELKI[i].vrsta === 'jed' && i !== 'torta'); for (let i = 0; i < 24; i++) kos(jedi[i % jedi.length]!, `vitrina.${i}`);
    kos('torta', 'stojalo.0', { okrasi: Array.from({ length: 60 }, (_, i) => ({ v: (['krema', 'krema', 'posip', 'jagoda', 'borovnica', 'svecka'] as const)[i % 6]!, kot: i * 0.7, r: 0.25 + ((i * 37) % 60) / 100, b: (['vanilija', 'roza', 'cokolada'] as const)[i % 3]! })) });
    t.predmeti.filter((p) => p.v === 'pekac').slice(0, 3).forEach((p, i) => { p.mesto = `pekac.pecica${i + 1}`; for (let j = 0; j < 6; j++) t.predmeti.push({ id: id++, v: 'kos', ref: 'piskot', mesto: `pekac:${p.id}/${j}`, varno: `pekac:${p.id}/${j}`, korak: 3, napredek: 0, toplota: 0, prepeka: 0, stanje: 'surovo', kakovost: 1 }); });
    t.naslednjiId = 9000; t.prihodi = []; t.seznam = []; (['marica', 'vid', 'oskar', 'brin', 'nika', 'zala'] as const).forEach((kdo, i) => t.gostje.push({ id: id++, kdo, stanje: 'caka', faza: 0, mesto: i, potrpljenje: 100, najvec: 100, krog: 1, krogov: 1, narocilo: { id: 100 + i, vrstice: [{ izdelek: 'krof', n: 2 }], embalaza: 'vrecka', paketov: 1, placano: false, napak: 0 } }));
    g.uvozi({ razlicica: RAZLICICA, profil: g.profil, tek: t }); this.poMenjaviDneva(); this.zapri(); this.teleport.postavi(0);
  }
  konica = konicaOrodja; recepti = RECEPTI;
  get stanje(): object { return { zaslon: this.zaslon, mesto: this.mesto, dan: this.g.tek?.dan, cas: this.g.tek?.cas, vadnica: this.vadnica.aktivna ? this.vadnica.trenutni?.id : null, mini: this.mini?.stanje ?? null, obvestilo: this.zadnjeObvestilo, stavek: this.gostje.zadnjiStavek }; }
}
const IKONA_MINI: Record<MiniId, string> = { lovljenje: 'moka', okrasevanje: 'torta', presta: 'presta', spomin: 'krof', pecice: 'pecica' };
const IKONA_VIDEZA: Record<VidezId, string> = { stene: 'copic', tla: 'copic', pult: 'copic', luci: 'copic', rastline: 'bazilika', izvesek: 'zemljica', predpasnik: 'dlan' };
function kodaNapake(e: unknown): string { const n = e instanceof Error ? e.name : ''; return n === 'NotAllowedError' || n === 'SecurityError' ? 'zavrnjeno' : n === 'NotSupportedError' ? 'nepodprto' : n === 'InvalidStateError' ? 'zasedeno' : 'splosno'; }
