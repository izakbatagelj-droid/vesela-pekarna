/** Navidezne roke za preizkus mini iger in galerijo. Igrajo samo skozi RokaVnos, stanja pravil ne spreminjajo. */
import { Quaternion, Vector3 } from 'three';
import { KONICA, TORTA, VRECKI, type Okrasevanje } from '../../src/minigre/pravila/okrasevanje';
import { CAS_PEKE, MESTA_PECIC, RESETKI, type Pecice } from '../../src/minigre/pravila/pecice';
import { DESKA, type Presta } from '../../src/minigre/pravila/presta';
import { MESTA, type Spomin } from '../../src/minigre/pravila/spomin';
import type { Lovljenje } from '../../src/minigre/pravila/lovljenje';
import type { Roka, RokaIme, Tocka } from '../../src/minigre/pravila/skupno';

export type Vsa = Lovljenje | Okrasevanje | Presta | Spomin | Pecice;

export class RobotRoka implements Roka {
  p = new Vector3(); q = new Quaternion();
  sprozilec = false; sprozilecPritisk = false; prijem = false; prijemPritisk = false; prijemSpust = false; veljavna = true;
  zeliPrijem = false; zeliSprozilec = false; hitrost = 0.9;
  constructor(x: number) { this.p.set(x, 0.2, 0.28); }
  /** Premik proti cilju; vrne, ali je tam. */
  k(c: Tocka, dt: number): boolean {
    const dx = c.x - this.p.x, dy = c.y - this.p.y, dz = c.z - this.p.z, d = Math.hypot(dx, dy, dz), s = this.hitrost * dt;
    if (d <= s + 1e-6) { this.p.set(c.x, c.y, c.z); return true; }
    this.p.set(this.p.x + (dx / d) * s, this.p.y + (dy / d) * s, this.p.z + (dz / d) * s); return false;
  }
  osvezi(): void {
    this.prijemPritisk = this.zeliPrijem && !this.prijem; this.prijemSpust = !this.zeliPrijem && this.prijem; this.prijem = this.zeliPrijem;
    this.sprozilecPritisk = this.zeliSprozilec && !this.sprozilec; this.sprozilec = this.zeliSprozilec;
  }
}

export type Nacin = 'dober' | 'slab' | 'miren';
export interface Robot { leva: RobotRoka; desna: RobotRoka; korak(dt: number): void }

/** `glavna` je edina delovna roka, da preverimo enakovrednost in igranje z eno roko. */
export function ustvariRobota(g: Vsa, nacin: Nacin = 'dober', glavna: RokaIme = 'desna'): Robot {
  const roke = { leva: new RobotRoka(-0.3), desna: new RobotRoka(0.3) }, r = roke[glavna], vzdrzi = nacin === 'miren';
  let caka = 0, i = 0, t = 0;
  const misli = (dt: number): void => {
    if (vzdrzi) return;
    const slab = nacin === 'slab';
    if (g.id === 'lovljenje') {
      if (!g.drzi[glavna]) { if (r.k({ x: g.skleda.x, y: g.skleda.y + 0.08, z: g.skleda.z }, dt)) r.zeliPrijem = !r.zeliPrijem; return; }
      const p = g.padajoci.filter((q) => q.stanje === 'pada' && q.y > g.skleda.y + 0.08).sort((a, b) => a.y - b.y)[0];
      if (!p) return;
      const prav = g.vrstice.some((v) => v.s === p.s && v.ima < v.treba), lovi = slab ? !prav : prav;
      const x = lovi ? p.x : p.x > 0 ? p.x - 0.32 : p.x + 0.32; // roka drži rob, ne sredine
      r.k({ x: x + r.p.x - g.skleda.x, y: 0.3, z: p.z + r.p.z - g.skleda.z }, dt);
    } else if (g.id === 'okrasevanje') {
      if (g.prehod > 0) { i = 0; r.zeliSprozilec = false; return; }
      if (!g.drzi[glavna]) { if (r.k(VRECKI[glavna], dt)) r.zeliPrijem = !r.zeliPrijem; return; }
      r.hitrost = 0.075;
      if (slab) { // čečkanje
        t += dt; r.hitrost = 0.6; r.zeliSprozilec = true;
        r.k({ x: 0.12 * Math.cos(t * 5) * Math.cos(t), y: TORTA.vrh + 0.01 - KONICA.y, z: 0.12 * Math.sin(t * 5) - KONICA.z }, dt); return;
      }
      const c = g.tarce[i];
      if (!c) { r.zeliSprozilec = false; return; }
      const prej = g.tarce[i - 1], skok = !prej || Math.hypot(prej.x - c.x, prej.z - c.z) > 0.02;
      r.hitrost = skok ? 0.5 : 0.085; if (skok) r.zeliSprozilec = false;
      const co = Math.cos(g.kot), si = Math.sin(g.kot);
      if (r.k({ x: c.x * co + c.z * si, y: TORTA.vrh + 0.012 - KONICA.y, z: -c.x * si + c.z * co - KONICA.z }, dt)) { r.zeliSprozilec = true; if (r.sprozilec) i++; }
    } else if (g.id === 'presta') {
      if (g.prehod > 0) { r.zeliPrijem = false; return; }
      r.hitrost = 0.8;
      if (!g.drzi[glavna]) { if (r.k({ x: DESKA.x + g.konec.x, y: DESKA.y + 0.03, z: DESKA.z + g.konec.z }, dt)) r.zeliPrijem = !r.zeliPrijem; return; }
      r.hitrost = 0.11; t += dt;
      const j = Math.min(g.pot.length - 1, g.sled.length + 1), c = g.pot[j]!, o = slab ? 0.05 : 0.003 * Math.sin(t * 3);
      const a = g.pot[Math.max(0, j - 1)]!, dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1;
      r.k({ x: DESKA.x + c.x - (dz / l) * o, y: DESKA.y + 0.03, z: DESKA.z + c.z + (dx / l) * o }, dt);
    } else if (g.id === 'spomin') {
      if (g.del !== 'sestavi') { r.zeliSprozilec = false; return; }
      caka -= dt; if (caka > 0) return;
      const potrdi = (): void => { if (r.k({ x: g.gumba[1]!.na.x, y: 0.12, z: g.gumba[1]!.na.z }, dt)) r.zeliSprozilec = !r.zeliSprozilec; };
      if (g.drzi[glavna]) {
        const m = MESTA[g.pladenj.indexOf(null)]!;
        if (r.k({ x: m.x, y: 0.08, z: m.z }, dt)) { r.zeliPrijem = false; caka = 0.1; } return;
      }
      if (r.zeliPrijem) { r.zeliPrijem = false; return; }
      r.zeliSprozilec &&= g.del === 'sestavi';
      const n = (x: string): number => g.pladenj.filter((p) => p === x).length;
      const manjka = slab ? (g.pladenj.some(Boolean) ? undefined : { izdelek: g.ponudba.find((p) => !g.narocilo.some((v) => v.izdelek === p))! }) : g.narocilo.find((v) => n(v.izdelek) < v.kolicina);
      if (!manjka) { potrdi(); return; }
      const m = g.polica[g.ponudba.indexOf(manjka.izdelek)]!;
      if (r.k({ x: m.x, y: m.y + 0.03, z: m.z }, dt)) r.zeliPrijem = true;
    } else {
      caka -= dt; if (caka > 0) return;
      const ustje = (k: number): Tocka => ({ x: MESTA_PECIC[k]!.x, y: MESTA_PECIC[k]!.y + 0.03, z: MESTA_PECIC[k]!.z + (k < 4 ? 0.05 : 0) });
      const v = g.pladnji.find((p) => p.roka === glavna);
      if (v) {
        const kam = g.stanje(v) === 'surovo' ? [0, 1, 2, 3].filter((k) => !g.vPecici(k)).sort((a, b) => Math.abs(MESTA_PECIC[a]!.x - r.p.x) - Math.abs(MESTA_PECIC[b]!.x - r.p.x))[0] : -1;
        if (kam === undefined) return;
        const m = RESETKI[r.p.x < 0 ? 0 : 1]!;
        if (r.k(kam < 0 ? { x: m.x, y: m.y + 0.03, z: m.z } : ustje(kam), dt)) { r.zeliPrijem = false; caka = 0.12; }
        return;
      }
      if (r.zeliPrijem) { r.zeliPrijem = false; return; }
      const goden = g.pladnji.filter((p) => p.mesto >= 0 && p.mesto < 4 && (slab ? g.stanje(p) === 'zazgano' : g.stanje(p) !== 'surovo')).sort((a, b) => b.peka - CAS_PEKE[b.vrsta] - a.peka + CAS_PEKE[a.vrsta])[0];
      const surov = [0, 1, 2, 3].some((k) => !g.vPecici(k)) ? g.pladnji.find((p) => p.mesto >= 4) : undefined;
      const c = goden ?? surov;
      if (c && r.k(ustje(c.mesto), dt)) r.zeliPrijem = true;
    }
  };
  return { ...roke, korak(dt) { misli(dt); roke.leva.osvezi(); roke.desna.osvezi(); } };
}
