import {
  Box3, DoubleSide, HalfFloatType, Mesh, NoBlending, NoToneMapping, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedByteType, Vector3, Vector4,
  WebGLRenderTarget, type Object3D, type WebGLRenderer,
} from 'three';
import { JUTRO, Osvetlitev } from '../kit/svetloba';

export interface OpisIkone { model: Object3D; /** zasuk modela okoli y */ yaw?: number; /** višinski kot kamere */ visina?: number; /** nagib okoli x (orodja obrne pokonci) */ nagib?: number; roll?: number }

/**
 * Vse modele postavi v en skrit prizor in jih v enem prehodu izriše v mrežo sličic na skupni tarči.
 * Kliči pred začetkom seje XR. Stanje izrisovalnika se povrne.
 */
export async function izrisiIkone(r: WebGLRenderer, opisi: Map<string, OpisIkone>, vel: number): Promise<Map<string, HTMLCanvasElement>> {
  const n = opisi.size, st = Math.ceil(Math.sqrt(n)), vr = Math.ceil(n / st), RAZ = 0.5, s = new Scene(), L = new Osvetlitev(r, s, 0.55 * Math.max(st, vr) * RAZ + 0.3, false);
  const izp = r.toneMappingExposure, tm = r.toneMapping, cilj0 = r.getRenderTarget(), vp = r.getViewport(new Vector4()), sc = r.getScissor(new Vector4()), scT = r.getScissorTest(), cb = r.getClearAlpha(), xr = r.xr.enabled, ac = r.autoClear;
  L.uporabi(JUTRO); L.sonce.shadow.normalBias = 0.002;
  const W = st * vel, H = vr * vel, A = new WebGLRenderTarget(W, H, { type: HalfFloatType, samples: 4 }), B = new WebGLRenderTarget(W, H, { type: UnsignedByteType, depthBuffer: false });
  const kam = new PerspectiveCamera(18, 1, 0.02, 12), box = new Box3(), c = new Vector3(), q = new Vector3(), K = [...opisi.keys()];
  K.forEach((k, i) => {
    const o = opisi.get(k)!, m = o.model; m.rotation.set(o.nagib ?? 0, o.yaw ?? 0, o.roll ?? 0, 'XYZ'); m.position.set(((i % st) - (st - 1) / 2) * RAZ, 0, (Math.floor(i / st) - (vr - 1) / 2) * RAZ); s.add(m);
  });
  s.updateMatrixWorld(true);
  r.xr.enabled = false; r.toneMapping = NoToneMapping; r.autoClear = false; r.setClearAlpha(0); r.setRenderTarget(A); A.scissorTest = false; A.viewport.set(0, 0, W, H); r.clear(); r.shadowMap.needsUpdate = true;
  const tocke: Vector3[] = [];
  K.forEach((k, i) => {
    const o = opisi.get(k)!; box.setFromObject(o.model); box.getCenter(c); tocke.length = 0;
    o.model.traverse((x) => { if (x instanceof Mesh) { const p = x.geometry.getAttribute('position'); for (let j = 0; j < p.count; j++) tocke.push(new Vector3().fromBufferAttribute(p, j).applyMatrix4(x.matrixWorld)); } });
    const e = o.visina ?? 0.46, smer = new Vector3(0, Math.sin(e), Math.cos(e)); let d = 1; kam.near = 0.01; kam.far = 12; kam.updateProjectionMatrix(); kam.position.copy(c).addScaledVector(smer, d); kam.lookAt(c); kam.updateMatrixWorld();
    // natančno uokvirjanje v dveh korakih: središči in prilagodi razdaljo
    for (let it = 0; it < 3; it++) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const t of tocke) { q.copy(t).project(kam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      const pol = Math.tan((kam.fov * Math.PI) / 360) * d; q.set(((x0 + x1) / 2) * pol, ((y0 + y1) / 2) * pol, 0).applyQuaternion(kam.quaternion); c.add(q);
      d *= Math.max(x1 - x0, y1 - y0) / 2 / 0.92; kam.position.copy(c).addScaledVector(smer, d); kam.updateMatrixWorld();
    }
    const rad = box.getSize(q).length() * 0.62; kam.near = Math.max(0.01, d - rad); kam.far = d + rad; kam.updateProjectionMatrix();
    A.viewport.set((i % st) * vel, Math.floor(i / st) * vel, vel, vel); A.scissor.copy(A.viewport); A.scissorTest = true; r.setRenderTarget(A); r.render(s, kam);
  });
  const mat = new ShaderMaterial({
    uniforms: { t: { value: A.texture } }, blending: NoBlending, depthTest: false, side: DoubleSide, toneMapped: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
    // Khronosov nevtralni preslikovalnik, enak kot v igri, nato sRGB
    fragmentShader: `uniform sampler2D t; varying vec2 u;
      vec3 nev(vec3 c){ float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c; float d = 0.24; float n = 1.0 - d * d / (p + d - 0.76); c *= n / p; return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0)); }
      void main(){ vec4 c = texture2D(t, u); vec3 k = nev(c.a > 0.0 ? c.rgb / c.a : vec3(0.0)); k = mix(k * 12.92, 1.055 * pow(max(k, 0.0), vec3(0.41666)) - 0.055, step(0.0031308, k)); gl_FragColor = vec4(clamp(k, 0.0, 1.0), c.a); }`,
  });
  const ps = new Scene(), pl = new Mesh(new PlaneGeometry(1, 1), mat); pl.frustumCulled = false; ps.add(pl); r.setRenderTarget(B); r.clear(); r.render(ps, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(B, 0, 0, W, H, px);
  r.setRenderTarget(cilj0); r.setViewport(vp); r.setScissor(sc); r.setScissorTest(scT); r.setClearAlpha(cb); r.toneMapping = tm; r.toneMappingExposure = izp; r.xr.enabled = xr; r.autoClear = ac; r.shadowMap.needsUpdate = true;
  const ven = new Map<string, HTMLCanvasElement>();
  K.forEach((k, i) => {
    const x0 = (i % st) * vel, y0 = Math.floor(i / st) * vel, pl2 = document.createElement('canvas'); pl2.width = pl2.height = vel; const g = pl2.getContext('2d')!, d = g.createImageData(vel, vel);
    for (let y = 0; y < vel; y++) d.data.set(px.subarray(((y0 + vel - 1 - y) * W + x0) * 4, ((y0 + vel - 1 - y) * W + x0 + vel) * 4), y * vel * 4);
    g.putImageData(d, 0, 0); ven.set(k, pl2);
  });
  A.dispose(); B.dispose(); mat.dispose(); pl.geometry.dispose(); s.environment?.dispose(); L.sonce.shadow.map?.dispose(); L.sonce.dispose(); s.clear();
  return ven;
}
