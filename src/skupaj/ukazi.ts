import { IMENA_SESTAVIN, type Igra } from '../core/igra';
import type { Izid } from '../core/stanje';
import { ROKI, rokaIgralca } from '../core/roke';
import type { Roka } from '../core/tipi';
import { NAROCLJIVE } from '../data/dobava';
import { IZDELEK_IDS } from '../data/izdelki';
import { CENE_VIDEZA, NADGRADNJE } from '../data/nadgradnje';
import { besedila } from '../data/besedila';

type Velja = (x: unknown) => boolean;
const n = (min: number, max: number): Velja => (x) => typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const id: Velja = (x) => Number.isSafeInteger(x) && n(1, Number.MAX_SAFE_INTEGER)(x);
const daNe: Velja = (x) => typeof x === 'boolean';
const niz: Velja = (x) => typeof x === 'string' && x.length <= 100;
const izbira = (...v: readonly string[]): Velja => (x) => typeof x === 'string' && v.includes(x);
const roka = izbira(...ROKI);
const vektor: Velja = (x) => Array.isArray(x) && x.length === 3 && x.every(n(-20, 20));
const opravilo = izbira('gneti', 'oblikuj', 'zarezi', 'razvaljaj', 'razdeli', 'izrezi', 'dodaj', 'namazi', 'zvij', 'polz', 'vrv', 'prekrizaj', 'raztegni', 'napolni', 'posuj', 'peci', 'obrni', 'prepogni', 'nalij', 'mesaj', 'odstrani', 'stisni', 'pokrij', 'zavij', 'okrasi', 'narezi');
const orodje = izbira('valjar', 'noz', 'strgalo', 'modelcek', 'brizga', 'sito', 'soljenka', 'lopatka', 'zlica', 'kremavrecka', 'posipalnik');
const barva = izbira('vanilija', 'roza', 'cokolada');
const dejavnik: Velja = (x) => !!x && typeof x === 'object' && !Array.isArray(x) &&
  Object.entries(x).every(([k, v]) => k === 'orodje' ? orodje(v) : k === 'sestavina' && niz(v));
const okras: Velja = (x) => {
  if (!x || typeof x !== 'object') return false;
  const { v, kot, r, b } = x as Record<string, unknown>;
  return izbira('krema', 'posip', 'jagoda', 'borovnica', 'svecka')(v) && n(-7, 7)(kot) && n(0, 1)(r) && (b === undefined || barva(b));
};
const kosarica: Velja = (x) => !!x && typeof x === 'object' && !Array.isArray(x) &&
  Object.entries(x).length <= 30 && Object.entries(x).every(([k, v]) => izbira(...NAROCLJIVE)(k) && Number.isInteger(v) && n(0, 30)(v));
type Pravilo = { obvezno: Velja[]; dodatno?: Velja[]; roka?: number; predmetVRoki?: boolean };

const PRAVILA: Partial<Record<keyof Igra, Pravilo>> = {
  vzemi: { obvezno: [roka, id, niz], roka: 0 },
  poloti: { obvezno: [roka, niz], roka: 0, predmetVRoki: true },
  spusti: { obvezno: [roka], dodatno: [vektor], roka: 0, predmetVRoki: true },
  varnoOdlozi: { obvezno: [roka], roka: 0, predmetVRoki: true },
  vKos: { obvezno: [roka], roka: 0, predmetVRoki: true },
  vzemiSestavino: { obvezno: [roka, niz], roka: 0 },
  vzemiOkras: { obvezno: [roka, izbira('jagoda', 'borovnica', 'svecka')], roka: 0 },
  vzemiPosodo: { obvezno: [roka, izbira('skodelica', 'salcka', 'kozarec')], roka: 0 },
  vzemiEmbalazo: { obvezno: [roka, izbira('vrecka', 'skatla')], roka: 0 },
  vzemiIzSklede: { obvezno: [roka], roka: 0 },
  dodajVSkledo: { obvezno: [roka], roka: 0, predmetVRoki: true },
  uporabiSestavino: { obvezno: [roka, id], dodatno: [n(0, 2)], roka: 0, predmetVRoki: true },
  okrasi: { obvezno: [id, okras], dodatno: [roka], roka: 2, predmetVRoki: true },
  delaj: { obvezno: [id, opravilo], dodatno: [dejavnik, n(0, 4)] },
  natoci: { obvezno: [id, n(0, 2)] },
  koncajNatakanje: { obvezno: [id] },
  razveljaviPijaco: { obvezno: [] },
  razveljaviOkras: { obvezno: [id] },
  odvzemiZadnjo: { obvezno: [] },
  zazeniMesalnik: { obvezno: [] },
  preklopiPecico: { obvezno: [(x) => x === 1 || x === 2 || x === 3, daNe] },
  preklopiCvrtnik: { obvezno: [daNe] },
  preklopiVafelj: { obvezno: [daNe] },
  preklopiPaket: { obvezno: [id] },
  zapakiraj: { obvezno: [id], dodatno: [n(1, 6)] },
  zloziVVitrino: { obvezno: [id] },
  robotOdnesi: { obvezno: [], dodatno: [id] },
  placaj: { obvezno: [] },
  ogovori: { obvezno: [] },
  odpakiraj: { obvezno: [id] },
  naroci: { obvezno: [kosarica] },
  odpriPekarno: { obvezno: [] },
  pripniRecept: { obvezno: [(x) => x === null || izbira(...IZDELEK_IDS)(x)] },
  kupi: { obvezno: [izbira(...Object.keys(NADGRADNJE)), (x) => Number.isInteger(x) && n(0, 5)(x)] },
  izberiVidez: { obvezno: [izbira(...Object.keys(CENE_VIDEZA)), (x) => Number.isInteger(x) && n(0, 3)(x)] },
};

export const PRIJEMI_VIROV = new Set(['vzemiSestavino', 'vzemiOkras', 'vzemiPosodo', 'vzemiEmbalazo', 'vzemiIzSklede']);

export interface Ukaz {
  n: number;
  ime: string;
  a: unknown[];
  drzi?: number;
  drziPo?: number;
  vzemiPo?: number;
  narocilo?: number;
  paketOdprt?: boolean;
  seme: number;
}

export function posljiKotUkaz(igra: Igra, n: number, ime: string, a: unknown[]): Ukaz | null {
  const d = Object.hasOwn(PRAVILA, ime) ? PRAVILA[ime as keyof Igra] : undefined;
  if (!d || !igra.tek) return null;
  a = [...a];
  if (ime === 'vzemi' && a.length === 2) a.push(igra.predmet(a[1] as number)?.mesto);
  if (ime === 'preklopiPecico' && a[1] === undefined) { const pecica = igra.tek.pecice[Number(a[0]) - 1]; if (!pecica) return null; a[1] = !pecica.odprta; }
  if (ime === 'preklopiCvrtnik' && a[0] === undefined) a[0] = !igra.tek.cvrtnikZaprt;
  if (ime === 'preklopiVafelj' && a[0] === undefined) a[0] = !igra.tek.vafeljZaprt;
  const dRoka = d.roka === undefined ? undefined : a[d.roka] as Roka | undefined;
  const drzi = d.predmetVRoki && dRoka ? igra.vRoki(rokaIgralca(2, dRoka))?.id : undefined;
  const narocilo = ime === 'placaj' ? igra.gostPriPultu()?.narocilo?.id : undefined;
  const paketOdprt = ime === 'preklopiPaket' ? igra.predmet(a[0] as number)?.odprt : undefined;
  return { n, ime, a, drzi, narocilo, paketOdprt, seme: igra.tek.seme };
}

export function jeUkaz(ime: PropertyKey): boolean { return Object.hasOwn(PRAVILA, ime); }

export function izvediUkaz(igra: Igra, u: Ukaz): unknown {
  const neuspeh = (razlog: string): Izid => ({ ok: false, razlog });
  const b = besedila.dvoje;
  if (!igra.tek || igra.tek.koncan || igra.tek.seme !== u.seme) return neuspeh(b.cakajNaZacetek);
  if (igra.premor && u.ime !== 'varnoOdlozi' && u.ime !== 'pripniRecept') return neuspeh(b.gostiteljPremor);
  const d = jeUkaz(u.ime) ? PRAVILA[u.ime as keyof Igra] : undefined;
  if (!d || !Array.isArray(u.a)) return neuspeh(b.dejanjeNiUspelo);
  const dodatno = d.dodatno ?? [];
  if (u.a.length < d.obvezno.length || u.a.length > d.obvezno.length + dodatno.length ||
      !d.obvezno.every((f, i) => f(u.a[i])) ||
      !dodatno.every((f, i) => u.a[i + d.obvezno.length] == null || f(u.a[i + d.obvezno.length]))) return neuspeh(b.dejanjeNiUspelo);
  const a = u.a.map((x, i) => x === null && i >= d.obvezno.length ? undefined : x);
  if (d.roka !== undefined && a[d.roka]) {
    const r = rokaIgralca(2, a[d.roka] as Roka);
    if (d.predmetVRoki && (!u.drzi || igra.vRoki(r)?.id !== u.drzi)) return neuspeh(b.predmetSeJePremaknil);
    a[d.roka] = r;
  }
  if (u.ime === 'placaj' && igra.gostPriPultu()?.narocilo?.id !== u.narocilo) return neuspeh(b.predmetSeJePremaknil);
  if (u.ime === 'preklopiPaket' && igra.predmet(a[0] as number)?.odprt !== u.paketOdprt) return neuspeh(b.predmetSeJePremaknil);
  if (u.ime === 'poloti' && String(a[1]).startsWith('roka')) return neuspeh(b.dejanjeNiUspelo);
  if (u.ime === 'vzemiSestavino' && !Object.hasOwn(IMENA_SESTAVIN, String(a[1]))) return neuspeh(b.dejanjeNiUspelo);
  const f = igra[u.ime as keyof Igra];
  return typeof f === 'function' ? Reflect.apply(f, igra, a) : neuspeh(b.dejanjeNiUspelo);
}
