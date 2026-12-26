/** Mini igre sredi igranja. Navidezni roki igrata z istimi vnosi kot igralec. ?cas=12 sekund igranja, &tez=lahka, &mirna=1 */
import { Group, InstancedMesh, Mesh, type BufferGeometry, type Object3D } from 'three';
import { Gradnik, kapsula, krogla, obroc, preoblikuj } from '../src/view/kit/geo';
import { P } from '../src/view/kit/paleta';
import { naloziPisave } from '../src/view/kit/pisave';
import { oder, ustvariMini, type MiniId } from '../src/minigre';
import { ustvariRobota, type Vsa } from '../tests/pomoc/minigreRoboti';

const q = new URLSearchParams(location.search);
function rokavica(leva: boolean): Group {
  const g = new Gradnik(), s = leva ? 1 : -1;
  g.dodaj(preoblikuj(krogla(0.05, 20, 14), (v) => { v.z *= 1.25; v.y *= 0.72; }), { barva: P.bela }).dodaj(kapsula(0.019, 0.03, 12), { barva: P.bela, na: [s * 0.046, 0.004, -0.012], kot: [-1.1, 0, s * -0.7] })
    .dodaj(obroc(0.036, 0.013, 20, 10), { barva: P.bela, na: [0, 0, 0.06] }).dodaj(kapsula(0.036, 0.04, 16), { barva: P.koralna, na: [0, -0.004, 0.105], kot: [Math.PI / 2, 0, 0] });
  const k = new Group(); const m = g.zgradi('rokavica'); m.position.set(0, 0.012, 0.035); m.rotation.x = 0.35; k.add(m); return k;
}
async function prizor(id: MiniId, cas: number, konec = false): Promise<Object3D> {
  await naloziPisave();
  const k = new Group(), m = ustvariMini(id), leva = rokavica(true), desna = rokavica(false); k.add(oder(), m.koren, leva, desna);
  m.zacni({ mirna: q.get('mirna') === '1', tezavnost: (q.get('tez') ?? 'srednja') as 'srednja', seme: Number(q.get('seme') ?? 5) });
  const b = ustvariRobota((m as unknown as { pravila: Vsa }).pravila, 'dober', 'desna'), dt = 1 / 60;
  if (id === 'okrasevanje') { b.leva.p.set(-0.235, 0.07, 0.07); }
  const T = Number(q.get('cas') ?? cas);
  for (let t = 0; t < T; t += dt) { b.korak(dt); m.posodobi(dt, b.leva, b.desna); m.dogodki.length = 0; }
  if (konec) { m.koncaj(); m.posodobi(0.2, b.leva, b.desna); }
  let mrez = 0, tri = 0; // dejansko izrisano: skrite mreže ne štejejo, primerki štejejo vsak zase
  k.traverseVisible((o) => { if (!(o instanceof Mesh) || o.parent?.parent === leva || o.parent?.parent === desna) return; const g = o.geometry as BufferGeometry, n = Math.min(g.index?.count ?? g.getAttribute('position').count, g.drawRange.count) / 3; if (!n) return; mrez++; tri += n * (o instanceof InstancedMesh ? o.count : 1); });
  console.warn(`izris ${id}: ${mrez} mrež, ${Math.round(tri)} trikotnikov`);
  leva.position.copy(b.leva.p); desna.position.copy(b.desna.p); return k;
}
export const galerija: Record<string, () => Object3D | Promise<Object3D>> = {
  lovljenje: () => prizor('lovljenje', 14.2), okrasevanje: () => prizor('okrasevanje', 9), presta: () => prizor('presta', 30), spomin: () => prizor('spomin', 24.5), pecice: () => prizor('pecice', 17.5),
  konec: () => prizor('lovljenje', 25, true), oder: () => oder(),
};
