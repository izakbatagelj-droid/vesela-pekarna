import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, WebGLRenderer, type Object3D } from 'three';
import { nastaviIzris } from '../src/view/kit/svetloba';
import { platno, vTeksturo } from '../src/view/kit/snovi';
import { RECEPTI } from '../src/data/recepti';
import * as H from '../src/view/hrana';
import type { IzdelekId, Okras, OrodjeId, SestavinaId } from '../src/core/tipi';

/** Ključ 'krof:2.5' = korak 2, polovica enot koraka; 'krof:2@1.5' = z dano pečenostjo. */
function izdelek(kljuc: string): Object3D {
  const [a, p] = kljuc.split('@'), [id, k] = a!.split(':') as [IzdelekId, string | undefined], K = RECEPTI[id].koraki;
  const korak = k === undefined ? K.length : Math.floor(Number(k)), n = k === undefined ? 0 : (Number(k) % 1) * (K[korak]?.enot ?? 1);
  const pek = K.findIndex((x) => x.op === 'peci');
  return H.kos({ izdelek: id, korak, napredek: n, pecenost: p !== undefined ? Number(p) : pek >= 0 && korak > pek ? 1 : 0, okrasi: H.PRIMER_TORTE, limona: id === 'caj' });
}
const SESTAVINE: SestavinaId[] = ['moka', 'voda', 'mleko', 'kvas', 'sol', 'sladkor', 'maslo', 'jajce', 'marmelada', 'cokolada', 'borovnice', 'jabolka', 'orehi', 'sir', 'omaka', 'paradiznik', 'bazilika', 'cesnje', 'solata', 'krema', 'kakavprah', 'smetana', 'pomaranca', 'cajvrecka', 'limona', 'vrocavoda', 'toplomleko'];
const ORODJA: OrodjeId[] = ['valjar', 'noz', 'strgalo', 'modelcek', 'brizga', 'sito', 'soljenka', 'lopatka', 'zlica', 'kremavrecka', 'posipalnik'];
const fiksni: Record<string, () => Object3D | Promise<Object3D>> = {};
for (const id of Object.keys(RECEPTI)) fiksni[id] = () => izdelek(id);
for (const s of SESTAVINE) { fiksni[`vir-${s}`] = () => H.posodaVira(s); fiksni[`roka-${s}`] = () => { const g = new Group(), m = H.sestavinaVRoki(s); m.position.y = 0.05; g.add(m); return g; }; }
for (const id of ORODJA) fiksni[`o-${id}`] = () => H.orodje(id);
for (const b of ['roza', 'cokolada'] as const) fiksni[`o-kremavrecka-${b}`] = () => H.orodje('kremavrecka', b);
for (const v of ['jagoda', 'borovnica', 'svecka'] as const) { fiksni[`v-${v}`] = () => H.virOkrasa(v); fiksni[`r-${v}`] = () => { const g = new Group(), m = H.okrasVRoki(v, 1); m.position.y = 0.03; g.add(m); return g; }; }
for (const v of ['skodelica', 'salcka', 'kozarec'] as const) fiksni[`p-${v}`] = () => H.posoda(v);
for (const v of ['vrecka', 'skatla'] as const) { fiksni[`e-${v}`] = () => H.embalaza(v, false); fiksni[`e-${v}-odprta`] = () => H.embalaza(v, true); fiksni[`e-${v}-kup`] = () => H.zlozenaEmbalaza(v); }
fiksni['porcija'] = () => { const g = new Group(), m = H.porcijaMase('mafin'); m.position.y = 0.05; g.add(m); return g; };
const TE = { moka: 2, voda: 1, kvas: 1, sol: 1 }, MA = { moka: 1, jajce: 2, sladkor: 1, maslo: 1 };
fiksni['s-prazna'] = () => H.skleda({}, null, 0); fiksni['s-testo0'] = () => H.skleda(TE, null, 0); fiksni['s-testo.4'] = () => H.skleda(TE, { izdelek: 'kruh', delez: 1 }, 0.4); fiksni['s-testo1'] = () => H.skleda({}, { izdelek: 'kruh', delez: 1 }, 1);
fiksni['s-masa0'] = () => H.skleda(MA, null, 0); fiksni['s-masa.4'] = () => H.skleda(MA, { izdelek: 'mafin', delez: 1 }, 0.4); fiksni['s-masa1'] = () => H.skleda({}, { izdelek: 'mafin', delez: 1 }, 1); fiksni['s-masa1/4'] = () => H.skleda({}, { izdelek: 'mafin', delez: 0.25 }, 1);
fiksni['znak3d'] = () => { const g = new Group(), m = H.znak3D(0.08); m.position.y = 0.09; g.add(m); return g; };
const slika = (c: HTMLCanvasElement, w: number, h: number): Object3D => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: vTeksturo(c), transparent: true, toneMapped: false })); m.position.y = h / 2; const g = new Group(); g.add(m); return g; };
fiksni['znak2d'] = () => { const [c, g] = platno(256, 256); H.znakZemljica(g, 128, 128, 120); return slika(c, 0.18, 0.18); };
fiksni['torta60'] = () => { const O: Okras[] = []; for (let i = 0; i < 60; i++) O.push({ v: (['krema', 'krema', 'posip', 'jagoda', 'krema', 'borovnica'] as const)[i % 6]!, kot: i * 2.4, r: Math.sqrt((i + 0.5) / 60), b: (['vanilija', 'roza', 'cokolada'] as const)[i % 3]! }); return H.kos({ izdelek: 'torta', korak: 4, napredek: 0, pecenost: 1, okrasi: O }); };
fiksni['ikone'] = async () => {
  const r = new WebGLRenderer({ antialias: true }); nastaviIzris(r); const t = performance.now(), m = await H.narediIkone(r); console.warn(`ikone ${m.size} v ${Math.round(performance.now() - t)} ms`);
  const st = 11, vr = Math.ceil(m.size / st), [c, g] = platno(st * 160, vr * 160); let i = 0; for (const k of m.values()) { g.drawImage(k, (i % st) * 160, Math.floor(i / st) * 160); i++; } r.dispose(); return slika(c, st * 0.1, vr * 0.1);
};
/** Najdaljši in povprečni čas gradnje ene geometrije na napravi. */
fiksni['cas'] = () => {
  const v: [string, number, number][] = [];
  for (const [id, r] of Object.entries(RECEPTI)) for (let k = 0; k <= r.koraki.length; k++) for (const f of [0.37, 0.83]) for (const p of r.koraki[k]?.op === 'peci' ? [0.33, 1.42] : [r.koraki.findIndex((x) => x.op === 'peci') < k ? 1 : 0]) { const o = { izdelek: id as IzdelekId, korak: k, napredek: f * (r.koraki[k]?.enot ?? 1), pecenost: p, okrasi: H.PRIMER_TORTE }; const t = performance.now(), g = H.kos(o); let tri = 0; g.traverse((m) => { if (m instanceof Mesh) tri += m.geometry.index!.count / 3; }); v.push([`${id}:${k}+${f}@${p}`, performance.now() - t, tri]); }
  const c = [...v].sort((a, b) => b[1] - a[1]).slice(0, 8), t = [...v].sort((a, b) => b[2] - a[2]).slice(0, 12); console.warn('POVPREČJE', (v.reduce((a, b) => a + b[1], 0) / v.length).toFixed(2), 'ČAS', c.map((x) => `${x[0]} ${x[1].toFixed(1)}`).join(', ')); console.warn('TRIKOTNIKI', t.map((x) => `${x[0]} ${x[2]}`).join(', ')); console.warn('KONČNI', v.filter((x) => Number(x[0].split(':')[1]!.split('+')[0]) === RECEPTI[x[0].split(':')[0] as IzdelekId].koraki.length && x[0].includes('0.37')).map((x) => `${x[0].split(':')[0]} ${x[2]}`).join(', ')); return new Group();
};
export const galerija = new Proxy(fiksni, { get: (t, k: string) => t[k] ?? (RECEPTI[k.split(/[:@]/)[0] as IzdelekId] ? () => izdelek(k) : undefined) as never }) as Record<string, () => Object3D>;
