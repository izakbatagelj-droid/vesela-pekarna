/** Dostavni kombi: pripelje po ulici, se ustavi pred vrati in čaka, dokler s praga ne izginejo škatle. */
import { Group, type Mesh } from 'three';
import { Gradnik, krogla, obroc, skatla, valj, zaobljena } from '../kit/geo';
import { mrezaZunaj, type LucZunaj } from './kulisa';

const T = 0x2f9c8c, K = 0xfff0d4, R = 0xf05a45, S = 0xffd348, G = 0x3a3230, STEKLO = 0x9fd8ea, LEP = 0xc99255;
/** Kje se ustavi (x), kako daleč od stene (z) in od kod pripelje. */
export const PARKIRNO = { x: 2.15, z: -6.05 } as const, OD = -17, DO = 19;

function karoserija(): Gradnik {
  const g = new Gradnik();
  // tovorni del je odprt proti pekarni (+z): ogrodje, nato police s škatlami
  g.dodaj(zaobljena(2.0, 1.5, 0.12, 0.05), { barva: K, na: [-0.55, 1.18, -0.58] }).dodaj(zaobljena(2.04, 0.16, 1.28, 0.07), { barva: T, na: [-0.55, 1.95, 0] }).dodaj(zaobljena(2.04, 0.14, 1.26, 0.05), { barva: T, na: [-0.55, 0.45, 0] });
  g.dodaj(zaobljena(0.12, 1.5, 1.24, 0.05), { barva: K, na: [-1.51, 1.18, 0] }).dodaj(zaobljena(0.7, 1.5, 0.1, 0.05), { barva: K, na: [-1.2, 1.18, 0.57] }).dodaj(zaobljena(0.1, 1.5, 1.24, 0.04), { barva: K, na: [0.4, 1.18, 0] });
  g.dodaj(skatla(1.24, 1.44, 0.02), { barva: 0x7a5a3a, na: [-0.22, 1.18, -0.5] }).dodaj(skatla(1.24, 0.03, 0.95), { barva: 0xa8763f, na: [-0.22, 1.2, -0.05] });
  for (const [x, y, w] of [[-0.55, 0.65, 0.42], [-0.08, 0.63, 0.38], [-0.6, 1.35, 0.36], [-0.16, 1.37, 0.42]] as const) g.dodaj(zaobljena(w, 0.27, 0.42, 0.02), { barva: LEP, na: [x, y, 0.1] }).dodaj(skatla(w * 0.2, 0.275, 0.425), { barva: 0xeed6a4, na: [x, y, 0.1] });
  // drsna vrata, odmaknjena nazaj, in znak zemljice
  g.dodaj(zaobljena(0.86, 1.34, 0.06, 0.03), { barva: K, na: [-1.12, 1.18, 0.66] }).dodaj(zaobljena(0.86, 0.2, 0.07, 0.03), { barva: R, na: [-1.12, 0.64, 0.662] });
  g.dodaj(valj(0.3, 0.3, 0.05, 28), { barva: 0x8a4c20, na: [-1.12, 1.3, 0.69], kot: [Math.PI / 2, 0, 0] }).dodaj(krogla(0.26, 24, 14), { barva: 0xf7be58, na: [-1.12, 1.3, 0.71], merilo: [1, 1, 0.22] });
  for (const s of [-1, 1]) g.dodaj(krogla(0.03, 10, 8), { barva: G, na: [-1.12 + s * 0.09, 1.3, 0.765], merilo: [0.8, 1.1, 0.5] }).dodaj(krogla(0.04, 10, 8), { barva: R, na: [-1.12 + s * 0.16, 1.24, 0.755], merilo: [1, 0.8, 0.4] });
  g.dodaj(obroc(0.05, 0.011, 14, 6), { barva: G, na: [-1.12, 1.26, 0.768], merilo: [1, 0.55, 1] });
  // kabina
  g.dodaj(zaobljena(0.95, 0.86, 1.26, 0.16), { barva: T, na: [0.86, 0.82, 0] }).dodaj(zaobljena(0.72, 0.72, 1.18, 0.16), { barva: K, na: [0.72, 1.52, 0] }).dodaj(zaobljena(0.78, 0.14, 1.22, 0.06), { barva: T, na: [0.72, 1.9, 0] });
  g.dodaj(zaobljena(0.44, 0.42, 0.03, 0.03), { barva: STEKLO, na: [0.74, 1.52, 0.59] }).dodaj(zaobljena(0.03, 0.44, 0.96, 0.02), { barva: STEKLO, na: [1.075, 1.54, 0] });
  g.dodaj(zaobljena(0.94, 0.09, 1.29, 0.04), { barva: S, na: [0.87, 0.92, 0] }).dodaj(zaobljena(0.14, 0.16, 1.3, 0.05), { barva: 0xe8dcc4, na: [1.34, 0.46, 0] });
  for (const s of [-1, 1]) g.dodaj(valj(0.1, 0.1, 0.06, 18), { barva: 0xfff6cf, snov: 'sij', na: [1.33, 0.76, s * 0.4], kot: [0, 0, Math.PI / 2] });
  g.dodaj(skatla(0.12, 0.03, 0.03), { barva: G, na: [0.62, 1.06, 0.645] });
  // proga na strehi kot tenda pekarne
  for (let i = 0; i < 9; i++) g.dodaj(zaobljena(0.215, 0.05, 1.34, 0.02), { barva: i & 1 ? K : R, na: [-1.44 + i * 0.222, 2.05, 0] });
  return g;
}
function kolo(): Gradnik {
  const g = new Gradnik(); g.dodaj(valj(0.29, 0.29, 0.2, 24), { barva: 0x3d3734, kot: [Math.PI / 2, 0, 0] }).dodaj(valj(0.16, 0.16, 0.215, 18), { barva: K, kot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.dodaj(krogla(0.026, 8, 6), { barva: T, na: [Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0.11] }); } return g;
}

export class Kombi {
  readonly koren = new Group(); private telo: Mesh; private kolesa: Mesh[] = []; private x = OD; private v = 0; private stanje: 'nikjer' | 'prihaja' | 'stoji' | 'odhaja' = 'nikjer';
  constructor(L: LucZunaj) {
    this.koren.name = 'kombi'; this.telo = mrezaZunaj(karoserija(), L, 'kombi'); this.koren.add(this.telo);
    for (const [x, z] of [[-1.0, 0.56], [0.92, 0.56], [-1.0, -0.56], [0.92, -0.56]] as const) { const k = this.kolesa.length ? (this.kolesa[0]!.clone() as Mesh) : mrezaZunaj(kolo(), L, 'kolo'); k.position.set(x, 0.29, z); this.kolesa.push(k); this.koren.add(k); }
    this.koren.position.set(OD, 0, PARKIRNO.z); this.koren.visible = false;
  }
  /** `prihod`: sekunde do prihoda ali null; `caka`: škatle so še na pragu. */
  posodobi(dt: number, t: number, prihod: number | null, caka: boolean): void {
    const prej = this.x;
    if (prihod !== null || caka) {
      if (this.stanje === 'nikjer' || this.stanje === 'odhaja') { this.x = caka ? PARKIRNO.x : OD; this.stanje = caka ? 'stoji' : 'prihaja'; }
      // zadnjih pet sekund se pripelje in mehko ustavi
      if (this.stanje === 'prihaja') { if (caka) this.stanje = 'stoji'; else { const k = Math.max(0, Math.min(1, 1 - (prihod! - 0.6) / 5)); this.x = OD + (PARKIRNO.x - OD) * (1 - (1 - k) ** 2.4); } }
      if (this.stanje === 'stoji') this.x += (PARKIRNO.x - this.x) * Math.min(1, dt * 6);
      this.v = 0;
    } else if (this.stanje !== 'nikjer') { this.stanje = 'odhaja'; this.v = Math.min(6, this.v + dt * 2.2); this.x += this.v * dt; if (this.x > DO) { this.stanje = 'nikjer'; this.x = OD; } }
    const d = this.x - prej, vozi = Math.min(1, Math.abs(d) / Math.max(dt, 1e-3) / 3); this.koren.visible = this.stanje !== 'nikjer' && !(this.stanje === 'prihaja' && this.x <= OD + 0.01);
    this.koren.position.x = this.x; for (const k of this.kolesa) k.rotation.z -= d / 0.29;
    this.telo.position.y = 0.012 * Math.sin(t * 21) * vozi + 0.004 * Math.sin(t * 34) * (this.stanje === 'stoji' ? 1 : 0); this.telo.rotation.z = this.stanje === 'prihaja' ? -0.018 * vozi : this.stanje === 'odhaja' ? 0.015 : 0;
  }
}

/** Ročni voziček na pragu, na katerem stojijo škatle. */
export function vozicek(L: LucZunaj): Mesh {
  const g = new Gradnik(), LES = 0xc08a50; g.dodaj(zaobljena(0.44, 0.035, 0.34, 0.012), { barva: LES, na: [0, 0.532, 0] }).dodaj(zaobljena(0.4, 0.05, 0.03, 0.01), { barva: T, na: [0, 0.5, 0.15] }).dodaj(zaobljena(0.4, 0.05, 0.03, 0.01), { barva: T, na: [0, 0.5, -0.15] });
  for (const x of [-0.18, 0.18]) for (const z of [-0.13, 0.13]) g.dodaj(valj(0.013, 0.013, 0.44, 8), { barva: T, na: [x, 0.29, z] }).dodaj(valj(0.045, 0.045, 0.03, 16), { barva: 0x3d3734, na: [x, 0.045, z], kot: [Math.PI / 2, 0, 0] });
  const m = mrezaZunaj(g, L, 'vozicek'); m.position.set(2.43, 0, -3.98); return m;
}
