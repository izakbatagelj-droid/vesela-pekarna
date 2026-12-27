import type { Opravilo } from '../core/tipi';

/** Vhod ene roke na sličico, v okviru postaje (y = 0 je vrh delovne plošče). Brez three, da se preizkusi v testih. */
export interface VhodKretnje {
  /** Položaj delovne točke (konica orodja, dlan ali valjar). */
  x: number; y: number; z: number;
  /** Kos: središče in polmer dosega. */
  kx: number; ky: number; kz: number; r: number;
  sprozilec: boolean; dt: number;
  /** Nagib predmeta v roki v radianih (za nalivanje). */
  nagib: number;
}
interface Spomin { x: number; y: number; z: number; ob: boolean; napeto: boolean; mirno: number }

/** Koliko metrov poti po kosu zaleže za eno enoto. */
const POT: Partial<Record<Opravilo, number>> = { gneti: 0.09, oblikuj: 0.3, razvaljaj: 0.26, namazi: 0.2, zvij: 0.16, polz: 0.42, vrv: 0.4, prekrizaj: 0.2, raztegni: 0.18, prepogni: 0.13, pokrij: 0.1, zavij: 0.22, posuj: 0.28, mesaj: 0.3 };
const REZI = new Set<Opravilo>(['zarezi', 'razdeli', 'izrezi', 'narezi']);
/** Navpični doseg nad kosom. */
const NAD: Partial<Record<Opravilo, number>> = { posuj: 0.3, nalij: 0.3, razvaljaj: 0.12, mesaj: 0.16, napolni: 0.1, obrni: 0.22 };

/** Pretvori gibanje v enote dela. Vsaka roka ima svoj primerek, zato lahko obe hkrati delata različne stvari. */
export class Kretnja {
  private s: Spomin = { x: 0, y: 0, z: 0, ob: false, napeto: true, mirno: 0 };
  ponastavi(): void { this.s.ob = false; this.s.napeto = true; }

  posodobi(op: Opravilo, v: VhodKretnje): number {
    const s = this.s, dx = v.x - s.x, dy = v.y - s.y, dz = v.z - s.z;
    const bilo = s.ob; s.x = v.x; s.y = v.y; s.z = v.z;
    const vod = Math.hypot(v.x - v.kx, v.z - v.kz), nad = v.y - v.ky;
    const doseg = v.r + (REZI.has(op) ? 0.035 : 0.05);
    const blizu = vod < doseg && nad < (NAD[op] ?? 0.09) && nad > -0.09;
    s.ob = vod < doseg + 0.1 && Math.abs(nad) < 0.45; // spremljaj že v bližini, da prvi rez ne manjka
    if (!bilo || v.dt <= 0) return 0;
    const pot = Math.hypot(dx, dy, dz);
    if (pot > 0.25) return 0; // preskok sledenja ali teleport

    if (REZI.has(op)) {
      if (nad > 0.035) s.napeto = true;
      if (s.napeto && vod < doseg && nad < 0.03 && dy <= 0) { s.napeto = false; return 1; }
      if (blizu && v.sprozilec && s.napeto) { s.napeto = false; return 1; }
      return 0;
    }
    if (!blizu) return 0;
    switch (op) {
      case 'gneti': return (Math.max(0, -dy) + Math.hypot(dx, dz) * 0.35) / POT.gneti!; // pritisk navzdol šteje največ
      case 'napolni': return v.sprozilec ? v.dt / 0.7 : 0;
      case 'nalij': return v.sprozilec || v.nagib > 0.7 ? v.dt / 0.9 : 0;
      case 'posuj': return pot / POT.posuj! + (v.sprozilec ? v.dt / 0.8 : 0);
      case 'obrni': return dy > 0 && dy / v.dt > 0.35 && nad > -0.03 ? Math.min(1, dy / 0.05) : v.sprozilec ? 1 : 0;
      case 'odstrani': case 'stisni': return v.sprozilec ? 1 : 0;
      case 'zvij': case 'prepogni': return Math.hypot(dz, dx * 0.7) / POT[op]!;
      default: { const p = POT[op]; return p ? Math.hypot(dx, dz) / p + (op === 'zavij' || op === 'pokrij' ? Math.abs(dy) / p : 0) : 0; }
    }
  }
}
