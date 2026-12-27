import { Vector3 } from 'three';
import * as U from '../view/vmesnik';

/** Napis z imenom in kratkim napotkom nad predmetom, ob katerem dlan za trenutek obmiruje. Na platno riše samo ob menjavi besedila. */
export class NapisRoke {
  readonly plosca = new U.Plosca(0.32, 0.084, 1700, { polmer: 0.03, debelina: 0.01 });
  private kljuc = ''; private besedilo = ''; private cas = 0; private merilo = 0;
  constructor() { this.plosca.koren.visible = false; this.plosca.koren.scale.setScalar(0.001); }
  skrij(): void { this.kljuc = ''; this.cas = 0; this.merilo = 0; this.plosca.koren.visible = false; }
  /** @param opis kliče se šele, ko dlan obmiruje */
  posodobi(dt: number, kljuc: string, hitrost: number, zamik: number, glava: Vector3, opis: () => { p: Vector3; dy: number; ime: string; namig: string } | null): void {
    const k = this.plosca.koren;
    if (kljuc !== this.kljuc) { this.kljuc = kljuc; this.cas = 0; }
    if (!kljuc) { this.zmanjsaj(dt); return; }
    if (hitrost < 0.35) this.cas += dt; else if (this.merilo === 0) this.cas = 0;
    if (this.cas < zamik) { this.zmanjsaj(dt); return; }
    if (!k.visible || this.cas > zamik + 0.5 || this.merilo < 0.05) { // ob prvem prikazu, nato dvakrat na sekundo (stanje naprave se lahko spremeni)
      const o = opis(); if (!o) { this.zmanjsaj(dt); return; } if (this.cas > zamik + 0.5) this.cas = zamik;
      const b = `${o.ime}|${o.namig}`; if (b !== this.besedilo) { this.besedilo = b; this.narisi(o.ime, o.namig); }
      k.position.set(o.p.x, o.p.y + o.dy + 0.085, o.p.z); k.visible = true;
      // pri napravah z zaslončkom nad ročajem stoji napis pod ročajem, da stanje peke ostane vidno
      if (/^(pecica|cvrtnik|vafelj)/.test(kljuc)) { const x = glava.x - o.p.x, z = glava.z - o.p.z, r = Math.hypot(x, z) || 1; k.position.set(o.p.x + (x / r) * 0.1, o.p.y - 0.15, o.p.z + (z / r) * 0.1); }
    }
    this.merilo = Math.min(1, this.merilo + dt * 8); k.scale.setScalar(this.merilo);
    const dx = glava.x - k.position.x, dz = glava.z - k.position.z; k.rotation.set(-Math.atan2(glava.y - k.position.y, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
  }
  private zmanjsaj(dt: number): void { if (!this.merilo) return; this.merilo = Math.max(0, this.merilo - dt * 10); if (this.merilo) this.plosca.koren.scale.setScalar(this.merilo); else this.plosca.koren.visible = false; }
  private narisi(ime: string, namig: string): void {
    this.plosca.narisi((c, w, h) => {
      if (namig) { U.risba.vrstica(c, ime, w / 2, h / 2 - 13, w - 34, { vel: 25, poravnava: 'sredina' }); U.risba.vrstica(c, namig, w / 2, h / 2 + 17, w - 30, { vel: 18, min: 13, poravnava: 'sredina' }); }
      else U.risba.vrstica(c, ime, w / 2, h / 2, w - 34, { vel: 28, poravnava: 'sredina' });
    });
  }
}
