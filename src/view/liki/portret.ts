import { Box3, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { platno } from '../kit/snovi';
import { JUTRO, Osvetlitev } from '../kit/svetloba';
import { Lik } from './lik';
import { geometrijeLika, type LikId } from './videz';

/** Sveže sličice uporabljajo isto jutranjo svetlobo in izrisni cilj. */
export async function portreti(r: WebGLRenderer, ids: readonly LikId[], n = 256): Promise<Map<LikId, HTMLCanvasElement>> {
  const s = new Scene(), luc = new Osvetlitev(r, s, 2, false);
  const cilj = r.getRenderTarget(), alfa = r.getClearAlpha(), xr = r.xr.enabled;
  const izp = r.toneMappingExposure, sm = r.shadowMap.needsUpdate;
  const platna = new Map<LikId, HTMLCanvasElement>();
  const k = new PerspectiveCamera(16, 1, 0.1, 20);
  const t = new WebGLRenderTarget(n, n, { samples: 4, colorSpace: SRGBColorSpace }), px = new Uint8Array(n * n * 4);

  r.xr.enabled = false;
  luc.sonce.castShadow = false;
  luc.uporabi(JUTRO);
  luc.sonce.intensity *= 0.86;
  luc.nebo.intensity *= 0.86;
  r.toneMappingExposure = izp;
  try {
    for (const id of ids) {
      const lik = new Lik(id), m = geometrijeLika(id).mere, b = new Box3().copy(geometrijeLika(id).glava.boundingBox!);
      s.add(lik.koren);
      try {
        const vrh = m.vrat + b.max.y, dno = m.vrat - 0.2, h = Math.max(vrh - dno, (b.max.x - b.min.x) * 1.04) * 1.05, y = vrh + 0.025 - h / 2;
        k.position.set(0, y + 0.08, h / 2 / Math.tan((8 * Math.PI) / 180));
        k.lookAt((b.max.x + b.min.x) * 0.2, y, 0);
        r.setRenderTarget(t);
        r.setClearAlpha(0);
        r.clear();
        r.render(s, k);
        await r.readRenderTargetPixelsAsync(t, 0, 0, n, n, px).catch(() => r.readRenderTargetPixels(t, 0, 0, n, n, px));
        const [c, g] = platno(n, n), d = g.createImageData(n, n);
        for (let v = 0; v < n; v++) for (let x = 0; x < n; x++) {
          const a = ((n - 1 - v) * n + x) * 4, o = (v * n + x) * 4, al = px[a + 3]!;
          for (let q = 0; q < 3; q++) d.data[o + q] = al ? Math.min(255, (px[a + q]! * 255) / al) : 0;
          d.data[o + 3] = al;
        }
        g.putImageData(d, 0, 0);
        platna.set(id, c);
      } finally { lik.dispose(); }
    }
  } finally {
    r.setRenderTarget(cilj);
    r.setClearAlpha(alfa);
    r.xr.enabled = xr;
    r.toneMappingExposure = izp;
    r.shadowMap.needsUpdate = sm;
    t.dispose();
    luc.dispose();
  }
  return platna;
}

/** Doprsni portret s prosojnim ozadjem. */
export async function portret(r: WebGLRenderer, id: LikId, velikost = 256): Promise<HTMLCanvasElement> {
  return (await portreti(r, [id], velikost)).get(id)!;
}
