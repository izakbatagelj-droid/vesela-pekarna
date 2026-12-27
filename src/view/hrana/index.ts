import { Group, type WebGLRenderer } from 'three';
import type { BarvaKreme, IzdelekId, Okras, OrodjeId, SestavinaId } from '../../core/tipi';
import { RECEPTI } from '../../data/recepti';
import { skatla, vrecka, zlozenKup } from './embalaza';
import { izrisiIkone, type OpisIkone } from './ikone';
import { konica, orodjeModel } from './orodja';
import { PECIVO } from './pecivo';
import { kozarec, PIJACE, salcka, skodelica } from './pijace';
import { PLOSCE_KOSI } from './plosce';
import { sendvic } from './sendvic';
import { okrasRoka, okrasVir, porcija, sestavina, skledaVsebina, vir } from './sestavine';
import type { Graditelj, S } from './skupno';
import { PRIMER_TORTE, torta } from './torta';
import { dodajZnak } from './znak';
import { izPredpomnilnika, mat, type Model } from './zmes';
import { ZVITKI } from './zvitki';

export interface OpisKosa {
  izdelek: IzdelekId;
  /** indeks naslednjega neopravljenega koraka v RECEPTI[izdelek].koraki; === dolžina, ko je izdelek končan */
  korak: number;
  /** opravljene enote v trenutnem koraku, 0..enot, lahko decimalno */
  napredek: number;
  /** 0 surovo, 1 pečeno, 2 zažgano */
  pecenost: number;
  limona?: boolean;
  okrasi?: Okras[];
}
const GRADITELJI: Record<IzdelekId, Graditelj> = { ...PECIVO, ...ZVITKI, ...PLOSCE_KOSI, ...PIJACE, torta, sendvic };

function normaliziraj(o: OpisKosa): S {
  const K = RECEPTI[o.izdelek].koraki, k = Math.max(0, Math.min(K.length, Math.floor(o.korak))), kk = K[k];
  const n = kk && kk.op !== 'peci' ? Math.round(Math.max(0, Math.min(kk.enot, o.napredek)) * 10) / 10 : 0;
  const torte = o.izdelek === 'torta' && k >= 3 && o.okrasi ? o.okrasi : [];
  return { id: o.izdelek, k, n, t: kk ? n / kk.enot : 0, p: Math.round(Math.max(0, Math.min(2, o.pecenost || 0)) * 20) / 20, limona: o.izdelek === 'caj' && !!o.limona, okrasi: torte };
}
const kljuc = (s: S): string => [s.id, s.k, s.n, s.p, s.limona ? 'L' : '', s.okrasi.map((o) => `${o.v[0]}${o.v[1]}${o.b?.[0] ?? ''}${o.kot.toFixed(3)}/${o.r.toFixed(3)}`).join(';')].join('|');

/** Enak ključ pomeni enak videz; napredek je zaokrožen na desetine enote. */
export const kljucKosa = (o: OpisKosa): string => kljuc(normaliziraj(o));
/** Nov Group z geometrijo iz predpomnilnika (ne sproščaj je). y = 0 je podlaga. */
export function kos(o: OpisKosa): Group { const s = normaliziraj(o); return izPredpomnilnika(kljuc(s), false, (m) => GRADITELJI[s.id](m, s)); }

export { PRIMER_TORTE, TORTA_R, TORTA_VRH, polozajOkrasa } from './torta';
export { znakZemljica } from './znak';

type VrstaOkraska = 'jagoda' | 'borovnica' | 'svecka';
type VrstaPosode = 'skodelica' | 'salcka' | 'kozarec';
type VrstaEmbalaze = 'vrecka' | 'skatla';
const stalen = (k: string, f: (m: Model) => void): Group => izPredpomnilnika(k, true, f);

/** Kovinska skleda Ø 0,2 m, izhodišče na dnu. */
export function skleda(vsebina: Partial<Record<SestavinaId, number>>, zmes: null | { izdelek: IzdelekId; delez: number }, mesanje: number): Group {
  const m = Math.round(Math.max(0, Math.min(1, mesanje)) * 20) / 20, z = zmes ? { izdelek: zmes.izdelek, delez: Math.round(Math.max(0, Math.min(1, zmes.delez)) * 20) / 20 } : null;
  const v = Object.entries(vsebina).filter(([, n]) => n).sort(([a], [b]) => (a < b ? -1 : 1));
  return izPredpomnilnika(`skleda|${v.map(([a, b]) => a + b).join(',')}|${z ? `${z.izdelek}${z.delez}` : ''}|${m}`, false, (o) => skledaVsebina(o, vsebina, z, m));
}
/** Porcija v dlani; izhodišče v središču prijema, posodica zajemalke proti -z. */
export const sestavinaVRoki = (s: SestavinaId): Group => stalen(`roka|${s}`, (m) => sestavina(m, s));
/** Posoda na pultu, izhodišče na dnu. */
export const posodaVira = (s: SestavinaId): Group => stalen(`vir|${s}`, (m) => vir(m, s));
export const porcijaMase = (i: IzdelekId): Group => stalen(`masa|${i}`, (m) => porcija(m, i));
/** Orodje leži na y = 0, os vzdolž -z, prijem v izhodišču. Barva velja za vrečko s kremo. */
export const orodje = (id: OrodjeId, barva: BarvaKreme = 'vanilija'): Group => stalen(`orodje|${id}|${id === 'kremavrecka' ? barva : ''}`, (m) => orodjeModel(m, id, barva));
export const konicaOrodja = (id: OrodjeId): [number, number, number] => konica(id);
/** Izhodišče v prijemu; n izbere barvo svečke. */
export const okrasVRoki = (v: VrstaOkraska, n = 0): Group => stalen(`okras|${v}|${v === 'svecka' ? n % 4 : 0}`, (m) => okrasRoka(m, v, n));
export const virOkrasa = (v: VrstaOkraska): Group => stalen(`virokrasa|${v}`, (m) => okrasVir(m, v));
export const posoda = (v: VrstaPosode): Group => stalen(`posoda|${v}`, (m) => (v === 'kozarec' ? kozarec(m) : v === 'salcka' ? salcka(m.h) : skodelica(m.h)));
export const embalaza = (v: VrstaEmbalaze, odprta: boolean): Group => stalen(`embalaza|${v}|${odprta}`, ({ h }) => (v === 'vrecka' ? vrecka : skatla)(h, odprta));
export const zlozenaEmbalaza = (v: VrstaEmbalaze): Group => stalen(`kup|${v}`, ({ h }) => zlozenKup(h, v));
/** Reliefna ploščica v ravnini xy s središčem v izhodišču, obrnjena proti +z. */
export const znak3D = (r: number): Group => stalen(`znak|${r}`, ({ h }) => dodajZnak(h, mat(), r));

const YAW: Partial<Record<IzdelekId, number>> = { kruh: -0.25, zemlja: 0.45, strudelj: 0.55, potica: 0.5, vafelj: 0.4, sendvic: 0.25, palacinka: 0.2, kakav: -0.25, caj: -0.2 };
const VIS: Partial<Record<IzdelekId, number>> = { pica: 0.8, pita: 0.7, burek: 0.75, presta: 1.05, vafelj: 0.8, piskot: 0.75, torta: 0.4, krof: 0.35 };

/** Sličice modelov s prosojnim ozadjem. Kliči po nastaviIzris(r) in pred sejo XR; dodatni ključ 'caj+limona'. */
export async function narediIkone(r: WebGLRenderer, velikost = 160): Promise<Map<string, HTMLCanvasElement>> {
  const o = new Map<string, OpisIkone>(), dodaj = (k: string, g: Group, x: Omit<OpisIkone, 'model'> = {}): void => { const m = new Group(); m.add(g); o.set(k, { model: m, ...x }); };
  for (const id of Object.keys(RECEPTI) as IzdelekId[]) dodaj(id, kos({ izdelek: id, korak: 99, napredek: 0, pecenost: 1, okrasi: PRIMER_TORTE }), { yaw: YAW[id], visina: VIS[id] });
  dodaj('caj+limona', kos({ izdelek: 'caj', korak: 99, napredek: 0, pecenost: 1, limona: true }), { yaw: YAW.caj });
  for (const s of SESTAVINE) dodaj(s, posodaVira(s));
  for (const v of ['vrecka', 'skatla'] as const) dodaj(v, embalaza(v, false), { yaw: 0.35, visina: 0.3 });
  dodaj('jagoda', okrasVRoki('jagoda')); dodaj('borovnica', okrasVRoki('borovnica')); dodaj('svecka', okrasVRoki('svecka'), { roll: -0.25, visina: 0.2 });
  for (const id of ORODJA) dodaj(id, orodje(id), id === 'modelcek' ? { yaw: 0.6 } : id === 'strgalo' ? { nagib: 0.5, visina: 0.9 } : { yaw: -0.75, visina: 0.85 });
  return izrisiIkone(r, o, velikost);
}
const SESTAVINE: SestavinaId[] = ['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce', 'marmelada', 'cokolada', 'borovnice', 'jabolka', 'orehi', 'sir', 'omaka', 'paradiznik', 'bazilika', 'cesnje', 'solata', 'krema', 'kakavprah', 'smetana', 'pomaranca', 'cajvrecka', 'limona', 'vrocavoda', 'toplomleko'];
const ORODJA: OrodjeId[] = ['valjar', 'noz', 'strgalo', 'modelcek', 'brizga', 'sito', 'soljenka', 'lopatka', 'zlica', 'kremavrecka', 'posipalnik'];
