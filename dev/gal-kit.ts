import type { Object3D } from 'three';
import { Gradnik, krogla, preoblikuj, sum3, vrtenina, zaobljena, zapeciAO } from '../src/view/kit/geo';
import { P } from '../src/view/kit/paleta';

export const galerija: Record<string, () => Object3D> = {
  skleda: () => { const g = new Gradnik(); g.dodaj(vrtenina([[0, 0], [0.05, 0], [0.09, 0.05], [0.1, 0.1], [0.094, 0.1], [0.082, 0.05], [0, 0.012]]), { barva: P.kovina, snov: 'kovina' }); return g.zgradi(); },
  hlebec: () => { const g = new Gradnik(); g.dodaj(preoblikuj(krogla(0.09, 40, 28), (v) => { v.y = v.y * 0.65 + 0.05; v.z *= 0.75; }), { barva: (x, y, z, _a, ny, _c, c) => { c.set(P.skorja).lerp({ r: 1, g: 0.9, b: 0.75 } as never, ny > 0.4 && sum3(x * 260, y * 260, z * 260) > 0.6 ? 0.6 : 0); } }); return g.zgradi(); },
  skatla: () => { const g = new Gradnik(); g.dodaj(zaobljena(0.16, 0.1, 0.1, 0.02), { barva: P.turkizna, snov: 'lesk', na: [0, 0.05, 0] }).dodaj(zaobljena(0.08, 0.03, 0.05, 0.012), { barva: P.rumena, snov: 'lesk', na: [0, 0.11, 0] }); const m = g.zgradi(); m.children.forEach((c) => zapeciAO((c as never as { geometry: never }).geometry)); return m; },
};
