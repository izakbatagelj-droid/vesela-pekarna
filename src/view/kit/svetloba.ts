import { snov } from './snovi';
import {
  ACESFilmicToneMapping, AgXToneMapping, BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PCFShadowMap, PMREMGenerator, Scene, SphereGeometry, BoxGeometry, WebGLRenderer, type MeshStandardMaterial, type WebGLRenderTarget,
} from 'three';

export interface PodobaSvetlobe {
  sonce: number; mocSonca: number; smer: [number, number, number];
  nebo: number; tla: number; mocNeba: number;
  /** Barvni preliv okolja za odseve. */
  odsevZgoraj: number; odsevSredina: number; odsevSpodaj: number; mocOdseva: number;
  osvetlitev: number;
}

export const JUTRO: PodobaSvetlobe = {
  sonce: 0xfff0dc, mocSonca: 2.0, smer: [-2.6, 5, 1.6],
  nebo: 0xfffdf8, tla: 0xf2e4d0, mocNeba: 1.5,
  odsevZgoraj: 0xffffff, odsevSredina: 0xf6eee2, odsevSpodaj: 0xe0ccb2, mocOdseva: 0.5,
  osvetlitev: 0.92,
};

export function nastaviIzris(r: WebGLRenderer): void {
  r.toneMapping = NeutralToneMapping; // ohrani nasičene, vesele barve referenc
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  r.shadowMap.autoUpdate = false; // sence se izrišejo samo ob spremembi prizora
}
void ACESFilmicToneMapping; void AgXToneMapping;

function okolje(r: WebGLRenderer, p: PodobaSvetlobe): WebGLRenderTarget {
  const s = new Scene();
  const g = new SphereGeometry(10, 24, 16);
  const m = new MeshBasicMaterial({ side: BackSide, vertexColors: true });
  const a = new Color(p.odsevSpodaj), b = new Color(p.odsevSredina), c = new Color(p.odsevZgoraj), t = new Color();
  const pos = g.getAttribute('position'), col = pos.clone();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    if (y < 0) t.copy(b).lerp(a, Math.min(1, -y * 1.6)); else t.copy(b).lerp(c, Math.min(1, y * 1.6));
    col.setXYZ(i, t.r, t.g, t.b);
  }
  g.setAttribute('color', col); s.add(new Mesh(g, m));
  // svetla "okna" za lepe odseve na emajlu in steklu
  const okno = new MeshBasicMaterial({ color: new Color(p.sonce).multiplyScalar(5) });
  for (const x of [-4, 0, 4]) { const o = new Mesh(new BoxGeometry(2.4, 4, 0.1), okno); o.position.set(x, 3, -8); s.add(o); }
  const luc = new Mesh(new BoxGeometry(5, 0.1, 5), new MeshBasicMaterial({ color: new Color(p.nebo).multiplyScalar(2.2) }));
  luc.position.set(0, 8, 2); s.add(luc);
  const pm = new PMREMGenerator(r); const cilj = pm.fromScene(s, 0.03); pm.dispose();
  s.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshBasicMaterial).dispose(); } });
  return cilj;
}

/** Osvetlitev prizora. En usmerjen vir s statično karto senc, polkrogla in odsevi iz kode. */
export class Osvetlitev {
  readonly sonce = new DirectionalLight();
  readonly nebo = new HemisphereLight();
  private zadnja?: WebGLRenderTarget;
  /** `skupne`: kovina in steklo dobita močnejše odseve tega prizora (skrita ikonska osvetlitev jih ne sme prepisati). */
  constructor(private r: WebGLRenderer, private s: Scene, obseg = 4.6, private skupne = true) {
    const c = this.sonce.shadow;
    c.mapSize.set(2048, 2048); c.bias = -0.0004; c.normalBias = 0.006; c.radius = 7; c.intensity = 0.68;
    c.camera.left = -obseg; c.camera.right = obseg; c.camera.top = obseg; c.camera.bottom = -obseg; c.camera.near = 0.5; c.camera.far = 16;
    this.sonce.castShadow = true;
    s.add(this.sonce, this.sonce.target, this.nebo);
  }
  uporabi(p: PodobaSvetlobe, sredisce: [number, number, number] = [0, 0, 0]): void {
    this.sonce.color.set(p.sonce); this.sonce.intensity = p.mocSonca;
    this.sonce.position.set(p.smer[0] + sredisce[0], p.smer[1] + sredisce[1], p.smer[2] + sredisce[2]).multiplyScalar(1.4);
    this.sonce.target.position.set(...sredisce); this.sonce.target.updateMatrixWorld();
    this.nebo.color.set(p.nebo); this.nebo.groundColor.set(p.tla); this.nebo.intensity = p.mocNeba;
    const t = okolje(this.r, p); this.s.environment = t.texture; this.s.environmentIntensity = p.mocOdseva;
    if (this.skupne) for (const [id, k] of [['kovina', 2.1], ['steklo', 2.4]] as const) { const m = snov(id) as MeshStandardMaterial; m.envMap = t.texture; m.envMapIntensity = p.mocOdseva * k; }
    this.zadnja?.dispose(); this.zadnja = t;
    this.r.toneMappingExposure = p.osvetlitev;
    this.osveziSence();
  }
  dispose(): void { this.zadnja?.dispose(); }
  osveziSence(): void { this.r.shadowMap.needsUpdate = true; }
}
