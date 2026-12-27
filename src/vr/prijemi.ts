import { Box3, Matrix4, type Mesh, type Object3D, type Quaternion, Vector3 } from 'three';
import type { Predmet } from '../core/stanje';
import type { Roka } from '../core/tipi';

/*
 * Kako roka drži posamezno stvar. Prostor prijema: −z vzdolž prstov, +y proti palcu; dlan desne gleda proti −x (leva je zrcalna).
 *   rob     prsti primejo za bližnji rob        rocaj  ročaj skodelice ali vrča je v pesti
 *   drzalo  držalo zajemalke ali orodja v pesti  visi   stvar visi s prstov (nitka, pecelj)
 *   objem   dlan objame posodico od strani
 */
type Kako = 'rob' | 'rocaj' | 'drzalo' | 'visi' | 'objem';
export interface Prijem {
  kako: Kako;
  /** Skrčenost prstov 0..1. */ stisk: number;
  /** Zasuk stvari okoli navpičnice (desna roka). */ yaw?: number;
  /** Popravek [noter proti dlani, gor, naprej] v metrih. */ d?: readonly [number, number, number];
  merilo?: number;
}
const p = (kako: Kako, stisk: number, x: Partial<Prijem> = {}): Prijem => ({ kako, stisk, ...x });
const ZAJEMALKA = p('drzalo', 0.92, { merilo: 1.15 }), VRC = p('rocaj', 0.88, { merilo: 1.15, d: [0, 0.028, -0.004] });

const PRIJEMI: Record<string, Prijem> = {
  // sestavine
  ...Object.fromEntries(['moka', 'sol', 'marmelada', 'omaka', 'krema', 'kakavprah', 'smetana'].map((s) => [`sestavina:${s}`, ZAJEMALKA])),
  ...Object.fromEntries(['voda', 'mleko', 'vrocavoda', 'toplomleko'].map((s) => [`sestavina:${s}`, VRC])),
  'sestavina:kvas': p('rob', 0.62, { merilo: 1.3 }), 'sestavina:sladkor': p('rob', 0.55, { merilo: 1.35 }), 'sestavina:maslo': p('rob', 0.55, { merilo: 1.25 }), 'sestavina:jajce': p('rob', 0.5, { merilo: 1.2, d: [0, 0.006, -0.012] }),
  'sestavina:cokolada': p('rob', 0.6, { merilo: 1.4 }), 'sestavina:borovnice': p('rob', 0.6, { merilo: 1.5 }), 'sestavina:jabolka': p('rob', 0.55, { merilo: 1.4 }), 'sestavina:orehi': p('rob', 0.55, { merilo: 1.35 }), 'sestavina:sir': p('rob', 0.55, { merilo: 1.4 }),
  'sestavina:paradiznik': p('rob', 0.65, { merilo: 1.35, d: [0, 0.008, 0] }), 'sestavina:bazilika': p('visi', 0.7, { merilo: 1.4, d: [0, 0.045, 0.005] }), 'sestavina:cesnje': p('visi', 0.72, { merilo: 1.5, d: [0.034, 0.03, -0.006] }), 'sestavina:solata': p('rob', 0.6, { merilo: 1.2 }),
  'sestavina:pomaranca': p('rob', 0.42, { merilo: 1.15 }), 'sestavina:limona': p('rob', 0.65, { merilo: 1.35, d: [0, 0.006, 0] }), 'sestavina:cajvrecka': p('visi', 0.75, { merilo: 1.6, d: [0.044, 0.04, -0.004] }),
  // okrasi za torto
  'okras:jagoda': p('rob', 0.62, { merilo: 1.35, d: [0, 0.008, 0] }), 'okras:borovnica': p('rob', 0.7, { merilo: 1.6, d: [0, 0.012, -0.004] }), 'okras:svecka': p('rob', 0.72, { merilo: 1.3, d: [0, 0.028, -0.01] }),
  // pijače
  'kos:kakav': p('rocaj', 0.86), 'kos:caj': p('rocaj', 0.86), 'kos:sok': p('objem', 0.42),
  // pecivo
  'kos:kruh': p('rob', 0.3, { d: [0, 0, -0.03] }), 'kos:zemlja': p('rob', 0.4), 'kos:rogljicek': p('rob', 0.45), 'kos:krof': p('rob', 0.4), 'kos:piskot': p('rob', 0.62), 'kos:mafin': p('rob', 0.42, { d: [0, 0.012, 0] }), 'kos:strudelj': p('rob', 0.35), 'kos:potica': p('rob', 0.35),
  'kos:burek': p('rob', 0.42), 'kos:pica': p('rob', 0.5), 'kos:pita': p('rob', 0.38), 'kos:palacinka': p('rob', 0.55), 'kos:torta': p('rob', 0.25, { d: [0, 0.03, -0.02] }), 'kos:vafelj': p('rob', 0.52), 'kos:presta': p('rob', 0.55), 'kos:sendvic': p('rob', 0.35),
  // orodja: središče ostane blizu dlani, ker z njimi delajo kretnje
  'orodje:noz': p('drzalo', 0.95), 'orodje:lopatka': p('drzalo', 0.95), 'orodje:zlica': p('drzalo', 0.95), 'orodje:sito': p('drzalo', 0.95), 'orodje:strgalo': p('rob', 0.7, { d: [0, 0, 0.03] }), 'orodje:modelcek': p('rob', 0.6), 'orodje:valjar': p('rocaj', 0.95, { yaw: Math.PI / 2 }),
  'orodje:brizga': p('drzalo', 0.6, { d: [0.012, 0, -0.03] }), 'orodje:kremavrecka': p('drzalo', 0.6, { d: [0.014, 0, -0.03] }), 'orodje:soljenka': p('objem', 0.5), 'orodje:posipalnik': p('objem', 0.45),
  // večje stvari
  'paket:vrecka': p('rob', 0.7, { d: [0, 0.02, 0] }), 'paket:skatla': p('rob', 0.45), 'skleda:skleda': p('rob', 0.6, { d: [0, 0.0, 0.012] }), 'pekac:pekac': p('rob', 0.7), 'dostava:zaboj': p('rob', 0.35, { d: [0, 0, 0.012] }),
};
const PRIVZET = p('rob', 0.45), TESTO = p('rob', 0.35), MASA = p('drzalo', 0.92);
export const prijemZa = (x: Predmet, zajemalka: boolean, testo: boolean): Prijem => (zajemalka ? MASA : testo ? TESTO : PRIJEMI[`${x.v}:${x.ref}`] ?? PRIVZET);
/** Ključi preglednice (za test popolnosti). */
export const IMAJO_PRIJEM = (k: string): boolean => k in PRIJEMI;

const _b = new Box3();
/** Meje modela v njegovem prostoru, neodvisno od tega, kje v prizoru je. */
export function mejeModela(o: Object3D, ven = new Box3()): Box3 {
  ven.makeEmpty(); const pojdi = (x: Object3D, m: Matrix4): void => { const g = (x as Mesh).geometry; if ((x as Mesh).isMesh && g) { if (!g.boundingBox) g.computeBoundingBox(); ven.union(_b.copy(g.boundingBox!).applyMatrix4(m)); } for (const c of x.children) { c.updateMatrix(); pojdi(c, m.clone().multiply(c.matrix)); } };
  pojdi(o, new Matrix4()); return ven;
}

const Y = new Vector3(0, 1, 0), PRSTI = -0.082, PEST = -0.036;
/** Lega stvari v dlani in njeno merilo; `q` je zasuk okoli navpičnice glede na smer roke. */
export function legaVRoki(k: Prijem, b: Box3, r: Roka, pos: Vector3, q: Quaternion): number {
  const s = k.merilo ?? 1, n = r === 'desna' ? -1 : 1, sx = (b.max.x - b.min.x) * s, sz = (b.max.z - b.min.z) * s, y0 = b.min.y * s, y1 = b.max.y * s, sredina = -(y0 + y1) / 2; let yaw = k.yaw ?? 0;
  switch (k.kako) {
    case 'rob': pos.set(0.012 * n - ((b.max.x + b.min.x) / 2) * s, sredina, PRSTI + Math.min(0.03, sz * 0.22) - b.max.z * s); if (y1 - y0 > 0.12) pos.y = -y1 + 0.05; break; // visoke stvari primemo za zgornji rob
    case 'rocaj': { // ročaj modelov kaže proti +x; obrnemo ga k dlani
      if (!k.yaw) { yaw = -Math.PI / 2; pos.set(0.004 * n, sredina, PEST - b.max.x * s); } else pos.set(n * (sz / 2 - 0.03), sredina, PEST + 0.012); break; // valjar leži počez, dlan je na ročaju
    }
    case 'drzalo': pos.set(0.008 * n, sredina * 0.4, 0.012 - b.max.z * s); break;
    case 'visi': pos.set(0.01 * n, 0.012 - y1, PRSTI - 0.004); break;
    case 'objem': pos.set(n * (Math.min(sx, sz) / 2 + 0.013), sredina, PEST - 0.016); break;
  }
  if (k.d) { pos.x += k.d[0] * n; pos.y += k.d[1]; pos.z += k.d[2]; }
  q.setFromAxisAngle(Y, yaw); return s;
}
