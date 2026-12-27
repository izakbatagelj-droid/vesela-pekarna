import { InputComponent, type World } from '@iwsdk/core';
import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import type { Roka } from '../core/tipi';

/** Semantična dejanja igre; vezana so na oba krmilnika Quest 3. */
const STRAN = { leva: 'left', desna: 'right' } as const;
const D = (r: Roka, x: string): string => `pekarna.${r}.${x}`;

export interface StanjeRoke {
  stran: Roka;
  /** Krmilnik je sleden in v rabi. */
  veljavna: boolean;
  /** Prijem v dlani (svetovni prostor). */
  p: Vector3; q: Quaternion;
  /** Konica kazalca: malo pred dlanjo, za pritiskanje gumbov. */
  konica: Vector3;
  zarekP: Vector3; zarekS: Vector3;
  /** Hitrost dlani v m/s. */
  hitrost: Vector3;
  prijem: boolean; prijemPritisk: boolean; prijemSpust: boolean;
  sprozilec: boolean; sprozilecPritisk: boolean; sprozilecSpust: boolean;
  /** Pritisk je porabil gumb na plošči; do izpusta sprožilec v svetu ne velja. */
  sprozilecPorabljen: boolean;
  palicaX: number; palicaY: number;
}
const nova = (stran: Roka): StanjeRoke => ({
  stran, veljavna: false, p: new Vector3(), q: new Quaternion(), konica: new Vector3(), zarekP: new Vector3(), zarekS: new Vector3(0, 0, -1), hitrost: new Vector3(),
  prijem: false, prijemPritisk: false, prijemSpust: false, sprozilec: false, sprozilecPritisk: false, sprozilecSpust: false, sprozilecPorabljen: false, palicaX: 0, palicaY: 0,
});

export class Vnos {
  readonly leva = nova('leva'); readonly desna = nova('desna');
  readonly roke = [this.leva, this.desna] as const;
  a = false; b = false; x = false; y = false;
  private prej = { leva: new Vector3(), desna: new Vector3() };
  private os = { x: 0, y: 0 }; private lok = new Vector3();
  private m = new Matrix4(); private s = new Vector3();

  constructor(private world: World) {
    const xr = world.input.xr, akcije = world.input.actions;
    // Privzete vezave SDK bi podvojile dejanja ali vključile drsno gibanje.
    akcije.clearBindings();
    for (const r of ['leva', 'desna'] as const) {
      const handedness = STRAN[r];
      akcije.addBindings([
        { source: 'xrGamepad', action: D(r, 'primi'), kind: 'button', handedness, button: InputComponent.Squeeze },
        { source: 'xrGamepad', action: D(r, 'izberi'), kind: 'button', handedness, button: InputComponent.Trigger },
        { source: 'xrGamepad', action: D(r, 'palica'), kind: 'axis2d', handedness, componentId: InputComponent.Thumbstick },
      ]);
      // Modelov krmilnikov z jsDelivr ne nalagamo: rokavice so narejene v kodi.
      for (const a of [xr.visualAdapters.controller[handedness], xr.visualAdapters.hand[handedness]]) (a as unknown as { connectVisual(): void }).connectVisual = () => undefined;
      for (const k of ['ray', 'touch', 'grab'] as const) xr.multiPointers[handedness].toggleSubPointer(k, false);
    }
    akcije.addBindings([
      { source: 'xrGamepad', action: 'pekarna.pomoc', kind: 'button', handedness: 'right', button: InputComponent.A_Button },
      { source: 'xrGamepad', action: 'pekarna.razveljavi', kind: 'button', handedness: 'right', button: InputComponent.B_Button },
      { source: 'xrGamepad', action: 'pekarna.knjiga', kind: 'button', handedness: 'left', button: InputComponent.X_Button },
      { source: 'xrGamepad', action: 'pekarna.premor', kind: 'button', handedness: 'left', button: InputComponent.Y_Button },
    ]);
  }

  posodobi(dt: number): void {
    const xr = this.world.input.xr, ak = this.world.input.actions, igr = this.world.player;
    igr.updateMatrixWorld(true);
    for (const r of this.roke) {
      const h = STRAN[r.stran], vir = xr.getPrimaryInputSource(h);
      r.veljavna = !!vir && !!xr.gamepads[h] && !(xr as unknown as { untrackedPrimary?: Record<string, boolean> }).untrackedPrimary?.[h];
      const pritisnjen = (a: string): boolean => r.veljavna && ak.getButtonPressed(D(r.stran, a));
      const pr = pritisnjen('primi'), sr = pritisnjen('izberi'); if (!sr) r.sprozilecPorabljen = false; const sp = sr && !r.sprozilecPorabljen;
      r.prijemPritisk = pr && !r.prijem; r.prijemSpust = !pr && r.prijem; r.prijem = pr;
      r.sprozilecPritisk = sp && !r.sprozilec; r.sprozilecSpust = !sp && r.sprozilec; r.sprozilec = sp;
      if (r.veljavna) { ak.getAxis2D(D(r.stran, 'palica'), this.os); r.palicaX = this.os.x; r.palicaY = this.os.y; } else r.palicaX = r.palicaY = 0;
      this.razstavi(igr.gripSpaces[h], r.p, r.q);
      this.razstavi(igr.raySpaces[h], r.zarekP, this.qz); r.zarekS.set(0, 0, -1).applyQuaternion(this.qz);
      r.konica.set(0, -0.005, -0.095).applyQuaternion(r.q).add(r.p);
      // hitrost v prostoru igralca, da teleport ne šteje kot gib
      this.lok.copy(igr.gripSpaces[h].position);
      if (dt > 0) r.hitrost.copy(this.lok).sub(this.prej[r.stran]).divideScalar(dt).applyQuaternion(igr.quaternion);
      this.prej[r.stran].copy(this.lok);
    }
    this.a = ak.getButtonDown('pekarna.pomoc'); this.b = ak.getButtonDown('pekarna.razveljavi'); this.x = ak.getButtonDown('pekarna.knjiga'); this.y = ak.getButtonDown('pekarna.premor');
  }
  private qz = new Quaternion();
  private razstavi(o: Object3D, p: Vector3, q: Quaternion): void { this.m.copy(o.matrixWorld); this.m.decompose(p, q, this.s); }

  tresljaj(r: Roka, moc: number, ms: number): void {
    const g = this.world.input.xr.gamepads[STRAN[r]]?.gamepad as (Gamepad & { hapticActuators?: { pulse(a: number, b: number): Promise<boolean> }[] }) | undefined;
    try { void g?.hapticActuators?.[0]?.pulse(moc, ms)?.catch(() => undefined); } catch { /* brez tresljajev */ }
  }
}
