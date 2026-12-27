/**
 * Razvojna galerija modelov (ni del produkcije).
 * ?m=food  naloži dev/gal-food.ts, ki izvozi `galerija: Record<string, () => Object3D | Promise<Object3D>>`
 * &id=a,b  samo izbrani; &razmik=0.3 razmik mreže v metrih; &stolpcev=5
 * &kam=x,y,z&cilj=x,y,z&fov=35 kamera; &tla=0 brez mize; &t=1.5 čas za animacijo (model.userData.posodobi?.(dt, t))
 */
import { Color, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer, type Object3D } from 'three';
import { JUTRO, nastaviIzris, Osvetlitev } from '../src/view/kit/svetloba';
import { snov } from '../src/view/kit/snovi';
import { Gradnik, uvSkatla } from '../src/view/kit/geo';
import { naloziPisave } from '../src/view/kit/pisave';
import { P } from '../src/view/kit/paleta';

const q = new URLSearchParams(location.search);
const v = (k: string, d: [number, number, number]): [number, number, number] => (q.get(k)?.split(',').map(Number) as never) ?? d;
const moduli = import.meta.glob('./gal-*.ts') as Record<string, () => Promise<{ galerija: Record<string, () => Object3D | Promise<Object3D>> }>>;

async function main(): Promise<void> {
  await naloziPisave();
  const f = moduli[`./gal-${q.get('m')}.ts`];
  if (!f) throw new Error(`Ni modula gal-${q.get('m')}: ${Object.keys(moduli).join()}`);
  const { galerija } = await f();
  const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  nastaviIzris(r); r.setPixelRatio(devicePixelRatio); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
  const s = new Scene(); s.background = new Color(P.vanilija);
  const ids = q.get('id')?.split(',') ?? Object.keys(galerija);
  const st = Number(q.get('stolpcev') ?? Math.ceil(Math.sqrt(ids.length * 1.6))), raz = Number(q.get('razmik') ?? 0.3);
  const vr = Math.ceil(ids.length / st);
  if (q.get('tla') !== '0') {
    const g = new Gradnik(); g.dodaj(uvSkatla(new PlaneGeometry(st * raz + 2, vr * raz + 2).rotateX(-Math.PI / 2), 1), { barva: P.lesSvetel, snov: 'les' });
    s.add(g.zgradi('miza'));
  }
  const nap = document.getElementById('n')!, oz: [HTMLElement, Vector3][] = [], modeli: Object3D[] = [];
  for (const [i, id] of ids.entries()) {
    const f2 = galerija[id]; if (!f2) throw new Error(`Ni modela ${id}: ${Object.keys(galerija).join()}`);
    const o = await f2(); o.position.set(((i % st) - (st - 1) / 2) * raz, 0, (Math.floor(i / st) - (vr - 1) / 2) * raz);
    s.add(o); modeli.push(o);
    const d = document.createElement('div'); d.textContent = q.get('imena') === '0' ? '' : id; nap.append(d);
    oz.push([d, new Vector3(o.position.x, 0, o.position.z + raz * 0.42)]);
  }
  const L = new Osvetlitev(r, s, Math.max(st, vr) * raz); L.uporabi(JUTRO);
  const L2 = Math.max(st * raz, vr * raz * 1.5);
  const kam = new PerspectiveCamera(Number(q.get('fov') ?? 35), innerWidth / innerHeight, 0.01, 100);
  kam.position.set(...v('kam', [0, L2 * 0.95 + 0.15, L2 * 1.25 + 0.2])); kam.lookAt(new Vector3(...v('cilj', [0, 0.05, 0])));
  const T = Number(q.get('t') ?? 0);
  for (let t = 0; t < T; t += 1 / 30) for (const m of modeli) (m.userData.posodobi as undefined | ((dt: number, t: number) => void))?.(1 / 30, t);
  s.updateMatrixWorld(true); kam.updateMatrixWorld();
  for (const [d, p] of oz) { p.project(kam); d.style.left = `${(p.x * 0.5 + 0.5) * innerWidth}px`; d.style.top = `${(-p.y * 0.5 + 0.5) * innerHeight}px`; }
  L.osveziSence(); r.render(s, kam);
  let tri = 0, klicev = 0; s.traverse((o) => { if (o instanceof Mesh) { klicev++; tri += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3; } });
  void snov; Object.assign(window, { PRIPRAVLJENO: { trikotnikov: Math.round(tri), mrez: klicev, modelov: ids.length } });
}
main().catch((e) => { console.error(e); Object.assign(window, { PRIPRAVLJENO: { napaka: String(e) } }); });
