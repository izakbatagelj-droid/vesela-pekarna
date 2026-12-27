import { describe, expect, it } from 'vitest';
import { Igra, novProfil, velikostNaPekacu } from '../src/core/igra';
import { jeKoncan, jePijaca } from '../src/core/narocila';
import type { Dogodek, Nacin, Predmet, Shranjeno, Tezavnost } from '../src/core/stanje';
import type { IzdelekId, Opravilo, OrodjeId, Roka, SestavinaId } from '../src/core/tipi';
import { korakKosa } from '../src/core/igra';
import { IZDELEK_IDS, IZDELKI } from '../src/data/izdelki';
import { CENE_VIDEZA, NADGRADNJE, type NadgradnjaId, type VidezId } from '../src/data/nadgradnje';
import { CENE_ZAVOJEV } from '../src/data/dobava';
import { MESTA, ORODJA } from '../src/data/postavitev';
import { Igralec } from '../src/sim/igralec';
import { cakaj, pripravi } from './pomoc';

const MESTA_ID = MESTA.map((m) => m.id);
const SESTAVINE = ['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce', 'marmelada', 'cokolada', 'borovnice', 'jabolka', 'orehi', 'sir', 'omaka', 'solata', 'krema', 'kakavprah', 'smetana', 'pomaranca', 'cajvrecka', 'limona', 'vrocavoda', 'toplomleko'] as SestavinaId[];
const OPRAVILA = ['gneti', 'oblikuj', 'zarezi', 'razvaljaj', 'razdeli', 'izrezi', 'zvij', 'vrv', 'peci', 'obrni', 'narezi', 'okrasi', 'nalij', 'mesaj', 'odstrani'] as Opravilo[];

function mulberry(a: number): () => number {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const trdi = (b: unknown, s: string): void => { if (!b) throw new Error(s); };

class Opazovalec {
  placana = new Set<number>(); pekacev = 0;
  preveri(g: Igra): void {
    const t = g.tek; trdi(Number.isInteger(g.profil.kovanci) && g.profil.kovanci >= 0, `kovanci ${g.profil.kovanci}`);
    trdi(Object.values(g.profil.zaloga).every((x) => Number.isInteger(x) && x >= 0), 'zaloga');
    if (!t) return;
    const mesta = new Set<string>(), ids = new Set<number>();
    for (const p of t.predmeti) {
      trdi(!ids.has(p.id), `podvojen predmet ${p.id}`); ids.add(p.id); trdi(g.predmet(p.id) === p, `kazalo ${p.id}`);
      if (p.mesto === 'tla') { trdi(Number.isFinite(p.naTleh), 'na tleh brez časa'); continue; }
      trdi(!mesta.has(p.mesto), `dva na ${p.mesto}`); mesta.add(p.mesto); trdi(g.na(p.mesto) === p, `kazalo mesta ${p.mesto}`);
      const m = /^(pekac|paket):(\d+)\/([0-5])$/.exec(p.mesto);
      if (m) { const k = g.predmet(Number(m[2])); trdi(k?.v === m[1], `vsebnik ${p.mesto} ne obstaja`); trdi(g.vsebina(k!).includes(p), 'vsebina'); if (m[1] === 'paket') trdi(jeKoncan(p) && !jePijaca(p.ref as IzdelekId), 'nedovoljeno v paketu'); }
      else trdi(/^roka\.(leva|desna)$|^robot$/.test(p.mesto) || g.mestoObstaja(p.mesto), `neznano mesto ${p.mesto}`);
      if (/^(vitrina|prodaja)\./.test(p.mesto)) trdi(p.v === 'kos' && jeKoncan(p), `nedokončan ${p.ref} na ${p.mesto}`);
      if (p.v === 'dostava') trdi(p.zavoji!.length > 0 && p.zavoji!.length <= 4, 'prazna škatla');
      if (p.v === 'kos') trdi(korakKosa(p) || jeKoncan(p) || p.stanje === 'zazgano', 'kos brez koraka');
      if (p.kakovost !== undefined) trdi(p.kakovost >= 0 && p.kakovost <= 1, `kakovost ${p.kakovost}`);
    }
    for (const k of t.predmeti) if (k.v === 'pekac') {
      const zas = new Set<number>(); for (const x of g.vsebina(k)) { const i = Number(x.mesto.split('/')[1]); for (let j = 0; j < velikostNaPekacu(x); j++) { trdi(!zas.has(i + j) && i + j < 6, 'kosi na pekaču se prekrivajo'); zas.add(i + j); } }
    }
    const st = (v: string): number => t.predmeti.filter((p) => p.v === v).length;
    trdi(st('skleda') === 1, 'skleda'); trdi(st('orodje') === ORODJA.length, 'orodja');
    trdi(st('pekac') >= Math.max(2, this.pekacev), 'pekač je izginil'); trdi(st('pekac') === g.stPecic() + 1 || t.koncan, `pekačev ${st('pekac')} pri ${g.stPecic()} pečicah`); this.pekacev = st('pekac');
    trdi(t.gostje.length <= 6, `oseb ${t.gostje.length}`); trdi(new Set(t.placana).size === t.placana.length, 'dvojno plačilo');
    const vrsta = t.gostje.filter((x) => x.mesto >= 0).map((x) => x.mesto).sort(); trdi(new Set(vrsta).size === vrsta.length, `gosta na istem mestu ${vrsta}`);
    JSON.stringify(t, (_, v: unknown) => { trdi(typeof v !== 'number' || Number.isFinite(v), 'neveljavno število'); return v; });
  }
  dogodki(d: Dogodek[]): void { for (const x of d) if (x.t === 'prodano') { trdi(!this.placana.has(x.narocilo), `naročilo ${x.narocilo} plačano dvakrat`); this.placana.add(x.narocilo); } }
}

/** Iz poljubnega stanja, samo z javnimi ukazi: pospravi in speci žemlje. */
function odSlepeUlice(s: Shranjeno): void {
  const c = structuredClone(s); c.tek!.prihodi = [{ ob: 1e9, indeks: 0 }]; c.tek!.trajanje = 1e9; c.tek!.stat.odslo = -1e6; c.profil.nastavitve.dobava = false; delete c.tek!.jutro; // zalogo brez izhoda preverja dobava.test.ts
  const g = new Igra(); g.uvozi(c);
  const kos = (p: Predmet): void => { const i = g.vzemi('desna', p.id); if (!i.ok) throw new Error(`Ne morem prijeti ${p.ref} na ${p.mesto}: ${i.razlog}`); const k = g.vKos('desna'); if (!k.ok) throw new Error(k.razlog); };
  g.varnoOdlozi('leva'); g.varnoOdlozi('desna');
  for (const i of [1, 2, 3] as const) if (i <= g.stPecic()) g.preklopiPecico(i, true); g.preklopiCvrtnik(false); g.preklopiVafelj(false);
  const pocisti = (): void => { for (const p of [...g.tek!.predmeti]) if (['kos', 'paket', 'sestavina', 'okras'].includes(p.v) && g.predmet(p.id) && !/^(pekac|paket):/.test(p.mesto)) kos(p); };
  pocisti(); cakaj(g, 30); // Drobtinček med tem konča, mešalnik se ustavi
  for (const p of [...g.tek!.predmeti]) if (/^(pekac|paket):/.test(p.mesto)) kos(p);
  pocisti(); cakaj(g, 3);
  trdi(g.tek!.predmeti.every((p) => p.mesto !== 'robot' && p.mesto !== 'tla'), 'nekaj je obtičalo');
  if (g.skleda.zmes || g.skleda.vsebina!.length) { trdi(g.vzemi('desna', g.skleda.id).ok, 'sklede ni mogoče prijeti'); trdi(g.vKos('desna').ok, 'sklede ni mogoče izprazniti'); g.varnoOdlozi('desna'); }
  if (g.skleda.mesto !== 'skleda.mesalnik') { g.vzemi('desna', g.skleda.id); trdi(g.poloti('desna', 'skleda.mesalnik').ok, 'skleda ne gre nazaj'); }
  const v = g.na('pekac.pecica1'); if (v) { g.vzemi('desna', v.id); trdi(g.poloti('desna', g.prostoMesto(v, ['pekac.testo', 'pekac.vitrina', 'pekac.stedilnik', 'pekac.pecica2', 'pekac.pecica3'])!).ok, 'pekač ne gre iz pečice'); }
  trdi(pripravi(g, 'zemlja').length === 4 && g.tek!.predmeti.filter((p) => p.ref === 'zemlja' && jeKoncan(p)).length === 4, 'žemlje niso pečene');
}

function odigraj(seme: number, nacin: Nacin, tezavnost: Tezavnost, ukazov: number): Record<string, number> {
  const r = mulberry(seme), n = (k: number): number => Math.floor(r() * k), izb = <T>(a: readonly T[]): T => a[n(a.length)]!;
  let g = new Igra({ ...novProfil(), dan: 30, tezavnost, kovanci: 300 }); const o = new Opazovalec(), uspelo: Record<string, number> = {};
  const dan = 1 + (seme % 30); trdi(g.zacniDan({ nacin, dan, seme }).ok, 'začetek');
  let potek = '';
  const mesto = (p?: Predmet): string => {
    const x = r(); if (p && x < 0.5) return g.prostoMesto(p) ?? 'vitrina.0'; if (x < 0.75) return izb(MESTA_ID);
    const k = g.tek!.predmeti.filter((q) => q.v === 'pekac' || q.v === 'paket'); if (x < 0.95 && k.length) { const q = izb(k); return `${q.v}:${q.id}/${n(8)}`; }
    return izb(['roka.leva', 'roka.desna', 'roka.tretja', 'tla', 'robot', '', 'orodje.99', 'orodje.-1', 'pekac:99999/0', 'pekac.pecica9', 'vitrina.23', 'deska.velika/1']);
  };
  const id = (f: (p: Predmet) => boolean = () => true): number => { const v = g.tek!.predmeti.filter(f); return v.length && r() < 0.95 ? izb(v).id : n(500) - 1; };
  const kos = (): number => id((p) => p.v === 'kos');
  const ukazi: Record<string, [number, () => unknown]> = {
    vzemi: [8, () => g.vzemi(rk, id())], vzemiKos: [8, () => g.vzemi(rk, kos())], poloti: [18, () => g.poloti(rk, mesto(g.vRoki(rk)))], spusti: [2, () => g.spusti(rk, [r(), 0, r()])], varno: [3, () => { g.varnoOdlozi(rk); }], koš: [0.7, () => g.vKos(rk)],
    sestavina: [10, () => g.vzemiSestavino(rk, potrebna() ?? izb(SESTAVINE))], okras: [1, () => g.vzemiOkras(rk, izb(['jagoda', 'borovnica', 'svecka'] as const))], posoda: [2, () => g.vzemiPosodo(rk, izb(['skodelica', 'salcka', 'kozarec'] as const))], embalaza: [2, () => g.vzemiEmbalazo(rk, izb(['vrecka', 'skatla'] as const))],
    vSkledo: [14, () => g.dodajVSkledo(rk)], odvzemi: [0.5, () => g.odvzemiZadnjo()], mesalnik: [5, () => g.zazeniMesalnik()], izSklede: [8, () => g.vzemiIzSklede(rk)],
    delajPrav: [30, () => { const p = g.predmet(kos()), k = p && korakKosa(p); if (!k) return g.delaj(n(99), 'gneti'); if (k.sestavina) { g.vzemiSestavino(rk, k.sestavina); return g.uporabiSestavino(rk, p.id, r() < 0.1 ? 50 : 1); } return g.delaj(p.id, k.op, k.orodje ? { orodje: k.orodje } : {}, r() * 3); }],
    delajNarobe: [3, () => g.delaj(id(), izb(OPRAVILA), { ...(r() < 0.5 ? { orodje: izb(['noz', 'valjar', 'zlica', 'brizga'] as OrodjeId[]) } : {}) }, izb([1, 0, -1, NaN, 1e9]))],
    uporabi: [3, () => g.uporabiSestavino(rk, id())], natoci: [2, () => g.natoci(kos(), izb([0.3, 1, 5, -1, NaN]))], konecNatakanja: [2, () => g.koncajNatakanje(kos())],
    okrasi: [4, () => g.okrasi(id((p) => p.ref === 'torta'), { v: izb(['krema', 'posip', 'jagoda', 'svecka'] as const), kot: izb([r() * 7, NaN]), r: r() * 2 - 0.5 }, r() < 0.3 ? rk : undefined)], razveljavi: [1, () => g.razveljaviOkras(id((p) => p.ref === 'torta'))],
    pecica: [7, () => g.preklopiPecico(izb([1, 1, 2, 3, 4, 0] as (1 | 2 | 3)[]), izb([true, false, undefined]))], cvrtnik: [3, () => g.preklopiCvrtnik(izb([true, false, undefined]))], vafelj: [3, () => g.preklopiVafelj(izb([true, false, undefined]))],
    paket: [2, () => g.preklopiPaket(id((p) => p.v === 'paket'))], zapakiraj: [1, () => g.zapakiraj(id((p) => p.v === 'paket'), 1 + n(8))], vVitrino: [1, () => { g.zloziVVitrino(id()); }], placaj: [5, () => { const i = g.placaj(); trdi(!g.placaj().ok || g.tek!.placana.length > 1, 'dvojni pritisk'); return i; }],
    robot: [4, () => g.robotOdnesi(r() < 0.5 ? undefined : id())], cas: [12, () => { g.posodobi(izb([0.016, 0.1, 1, 4, 30, NaN, -1])); }],
    naroci: [nacin === 'zgodba' ? 2 : 0, () => g.naroci(r() < 0.6 ? g.predlogNarocila() : { [izb(SESTAVINE.filter((s) => s in CENE_ZAVOJEV))]: 1 + n(14) })], odpakiraj: [nacin === 'zgodba' ? 6 : 0, () => g.odpakiraj(id((p) => p.v === 'dostava'))], vMizo: [nacin === 'zgodba' ? 4 : 0, () => { const p = g.tek!.predmeti.find((x) => x.v === 'dostava'); return p && g.vzemi(rk, p.id).ok && g.poloti(rk, 'razklad.0'); }],
    kupi: [0.6, () => g.kupi(izb(Object.keys(NADGRADNJE) as NadgradnjaId[]))], videz: [0.2, () => g.izberiVidez(izb(Object.keys(CENE_VIDEZA) as VidezId[]), n(5))],
    mini: [0.1, () => { g.zapisiMini('spomin', { tocke: n(9), uspeh: r() < 0.5, zvezdice: n(4), mirna: r() < 0.5 }); }],
    pomoc: [2, () => { g.naslednjaPoteza(); g.razlike(); g.manjkaVSkledi(); for (const x of ['pecica1', 'pecica3', 'cvrtnik', 'ponev', 'skodelica']) g.stanjeNaprave(x); g.napredekRecepta(izb(IZDELEK_IDS)); }],
    pocisti: [nacin === 'prosto' ? 0.3 : 0.03, () => { g.pocisti(); }], premor: [0.5, () => { g.premor = !g.premor; }], shrani: [0.5, shraniInOdpri], zakljuci: [0.02, () => g.zakljuciDan()], ponudi: [3, ponudi],
    smiselno: [30, () => { const ig = new Igralec(g); for (let i = 0; i < 4; i++) ig.poteza(); }],
  };
  /** Sestavina, ki v skledo še sodi, da nastane tudi kaj zares spečenega. */
  function potrebna(): SestavinaId | null { return r() < 0.8 ? g.manjkaVSkledi()?.manjka[0]?.s ?? null : null; }
  /** Dokončani kos nese na pladenj (pot do prodaje je sicer v naključju predolga). */
  function ponudi(): unknown {
    const v = g.gostPriPultu()?.narocilo?.vrstice[0], p = g.tek!.predmeti.find((x) => jeKoncan(x) && x.ref === v?.izdelek && !x.mesto.startsWith('prodaja'));
    if (p && g.vzemi(rk, p.id).ok) for (let i = 0; i < 8; i++) if (!g.na(`prodaja.${i}`)) return g.poloti(rk, `prodaja.${i}`); return { ok: false };
  }
  function shraniInOdpri(): void {
    const s = g.izvozi(), json = JSON.parse(JSON.stringify(s)) as Shranjeno; expect(json).toEqual(s);
    if (!s.tek) return; // prosto pečenje se namenoma ne shrani
    const a = new Igra(), b = new Igra(); a.uvozi(s); b.uvozi(json);
    if (!s.tek.predmeti.some((p) => /^roka\.|^tla$/.test(p.mesto))) expect(a.izvozi().tek).toEqual(s.tek);
    for (let i = 0; i < 5; i++) { a.posodobi(2); b.posodobi(2); } expect(a.izvozi()).toEqual(b.izvozi());
    g = new Igra(); g.uvozi(json);
  }
  const vsota = Object.values(ukazi).reduce((x, [w]) => x + w, 0); let rk: Roka = 'leva';
  for (let i = 0; i < ukazov; i++) {
    if (!g.tek || g.tek.koncan) { if (g.tek && r() < 0.5) g.zapustiDan(); o.placana.clear(); o.pekacev = 0; g.premor = false; trdi(g.zacniDan({ nacin, dan: 1 + n(30), seme: seme + i }).ok, 'nov dan'); }
    rk = r() < 0.5 ? 'leva' : 'desna'; let x = r() * vsota, ime = ''; for (const k in ukazi) { x -= ukazi[k]![0]; if (x <= 0) { ime = k; break; } } if (!ime) ime = 'cas';
    const prej = g.profil.kovanci, nadg = { ...g.profil.nadgradnje }; potek = `seme ${seme} ${nacin}, ukaz ${i} ${ime}`;
    try {
      const izid = ukazi[ime]![1]() as { ok?: boolean } | undefined; if (izid?.ok) uspelo[ime] = (uspelo[ime] ?? 0) + 1;
      o.preveri(g); const d = g.preberiDogodke(); o.dogodki(d); const razlika = g.profil.kovanci - prej;
      if (d.some((q) => q.t === 'prodano')) uspelo.prodaj = (uspelo.prodaj ?? 0) + 1;
      if (ime === 'kupi') { const k = (Object.keys(nadg) as NadgradnjaId[]).find((q) => nadg[q] !== g.profil.nadgradnje[q]); trdi(razlika === (k ? -NADGRADNJE[k].stopnje[nadg[k]]!.cena : 0), 'cena nakupa'); }
      else if (ime === 'videz') trdi(razlika <= 0, 'videz'); else if (ime === 'mini') trdi(razlika >= 0 && razlika <= 9, 'mini');
      else if (d.some((q) => q.t === 'kombi' && q.faza === 'naroceno')) trdi(razlika <= 300, 'cena dobave');
      else if (razlika) trdi(razlika > 0 && d.some((q) => q.t === 'prodano' || q.t === 'konecDneva' || (q.t === 'posebno' && q.id === 'kritik')), `kovanci so se spremenili za ${razlika}`);
      if (i % 200 === 199 && g.tek && !g.tek.koncan && nacin !== 'prosto') odSlepeUlice(g.izvozi());
    } catch (e) { throw new Error(`${potek}: ${(e as Error).message}`, { cause: e }); }
  }
  return uspelo;
}

describe('naključni ukazi', () => {
  for (const nacin of ['zgodba', 'neskoncni', 'brezCasa', 'prosto'] as const) it(`${nacin}: pravila zdržijo poljubno zaporedje`, () => {
    const vsi: Record<string, number> = {};
    for (let s = 1; s <= 9; s++) for (const [k, v] of Object.entries(odigraj(s * 101 + 7, nacin, (['lahka', 'srednja', 'tezka'] as const)[s % 3]!, 1800))) vsi[k] = (vsi[k] ?? 0) + v;
    if (process.env.IZPIS) process.stderr.write(`${nacin} ${JSON.stringify(vsi)}\n`);
    // preizkus ne sme biti prazen: nastati morajo pravi izdelki in prodaje
    for (const k of ['mesalnik', 'delajPrav', 'pecica', 'poloti', ...(nacin === 'prosto' ? [] : ['robot', 'prodaj', 'zapakiraj']), ...(nacin === 'zgodba' ? ['naroci', 'odpakiraj', 'vMizo'] : [])]) expect(vsi[k] ?? 0, k).toBeGreaterThan(0);
  });
  it('naključna naročila gredo na pladenj', () => {
    for (let s = 1; s <= 25; s++) { const g = new Igra({ ...novProfil(), dan: 30, tezavnost: 'tezka' }); g.zacniDan({ nacin: 'neskoncni', seme: s }); const t = g.tek!; for (let v = 0; v < 8; v++) (g as unknown as { novVal(): void }).novVal();
      for (const x of t.seznam) { expect(x.kaj.length).toBeGreaterThan(0); expect(x.kaj.every((k) => k.n > 0 && IZDELKI[k.izdelek])).toBe(true); expect(x.kaj.reduce((a, k) => a + k.n, 0)).toBeLessThanOrEqual(8); } }
  });
});
