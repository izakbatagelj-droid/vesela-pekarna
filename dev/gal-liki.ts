import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Object3D } from 'three';
import { Drobtincek, KrmilnikVadnice, Lik, LIKI, portret, naloziLike, Rokavica, type GumbKrmilnika, type Izraz, type IzrazRobota } from '../src/view/liki';
import { nastaviIzris } from '../src/view/kit/svetloba';
import { P } from '../src/view/kit/paleta';

const q = new URLSearchParams(location.search);
if (q.has('pec')) { const t = performance.now(); await naloziLike(); console.warn('naloženo iz liki.bin', (performance.now() - t).toFixed(0), 'ms'); }
const zivi = (l: { koren: Object3D; posodobi(dt: number, t: number): void }): Object3D => { const g = new Group(); g.add(l.koren); g.userData.posodobi = (dt: number, t: number) => l.posodobi(dt, t); return g; };
const lik = (id: (typeof LIKI)[number], f?: (l: Lik) => void) => (): Object3D => {
  const t0 = performance.now(), l = new Lik(id); const ms = performance.now() - t0;
  let tr = 0, m = 0; const del: string[] = []; l.koren.traverse((o) => { const g = (o as { geometry?: { index?: { count: number } } }).geometry; if (g) { m++; const n = (g.index?.count ?? 0) / 3; tr += n; del.push(`${o.name.split(':')[1]} ${n}`); } });
  console.warn(id, 'tr', tr, 'mrež', m, 'v', l.visina.toFixed(2), 'ms', ms.toFixed(0), q.has('deli') ? del.join(' ') : ''); if (q.get('yaw')) l.koren.rotation.y = Number(q.get('yaw')); f?.(l); return zivi(l);
};
const IZR: Izraz[] = ['nasmeh', 'vesel', 'zaskrbljen', 'presenecen', 'razmislja', 'jé'];
export const galerija: Record<string, () => Object3D | Promise<Object3D>> = Object.fromEntries(LIKI.map((i) => [i, lik(i)]));
for (const i of LIKI) {
  for (const e of IZR) galerija[`${i}-${e}`] = lik(i, (l) => l.izraz(e));
  galerija[`${i}-hoja`] = lik(i, (l) => { l.hodi = 1; });
  galerija[`${i}-mah`] = lik(i, (l) => l.pozdravi());
  galerija[`${i}-drzi`] = lik(i, (l) => l.primi());
  galerija[`${i}-praznuj`] = lik(i, (l) => l.praznuj());
  galerija[`${i}-govori`] = lik(i, (l) => l.govori(9));
  galerija[`${i}-gleda`] = lik(i, (l) => l.poglej(new Vector3(1.5, 0.6, 1)));
}

const stej = (ime: string, k: Object3D): void => { let tr = 0, m = 0; k.traverse((o) => { const g = (o as Mesh).geometry; if (g) { m++; tr += (g.index?.count ?? 0) / 3; } }); console.warn(ime, 'tr', tr, 'mrež', m); };
const zasuk = (o: Object3D): void => { o.rotation.set(Number(q.get('rx') ?? 0), Number(q.get('yaw') ?? 0), 0, 'YXZ'); };
for (const e of ['vesel', 'caka', 'dela', 'zmeden'] as IzrazRobota[]) galerija[`robot-${e}`] = () => { const r = new Drobtincek(); r.izraz(e); stej('robot', r.koren); zasuk(r.koren); return zivi(r); };
galerija['robot-nosi'] = () => { const r = new Drobtincek(); r.dvignjen = 1; r.vozi = 0.6; r.govori(9); zasuk(r.koren); const p = new Mesh(new PlaneGeometry(0.3, 0.2).rotateX(-1.57), new MeshBasicMaterial({ color: P.koralna })); r.pladenj.add(p); return zivi(r); };
for (const s of ['leva', 'desna'] as const) for (const [ime, p, k] of [['odprta', 0, 0], ['pol', 0.5, 0], ['pest', 1, 0], ['kaze', 0, 1]] as const)
  galerija[`roka-${s}-${ime}`] = () => { const r = new Rokavica(s); r.prijem = p; r.kazalec = k; r.koren.position.y = 0.1; stej('rokavica', r.koren); const g = new Group(); g.add(r.koren); zasuk(g); g.userData.posodobi = (dt: number) => r.posodobi(dt); r.posodobi(0); return g; };
for (const s of ['leva', 'desna'] as const) for (const b of ['brez', 'prijem', 'sprozilec', 'palica', 'A', 'B', 'X', 'Y'])
  galerija[`krm-${s}-${b}`] = () => { const r = new KrmilnikVadnice(s); r.osvetli(b === 'brez' ? null : b as GumbKrmilnika); if (b === 'palica') r.palica(0, 1); r.koren.position.y = 0.17; stej('krmilnik', r.koren); const g = new Group(); g.add(r.koren); zasuk(g); g.userData.posodobi = (dt: number, t: number) => r.posodobi(dt, t); r.posodobi(0, 0); return g; };
for (const i of LIKI) galerija[`portret-${i}`] = async () => { const r = new WebGLRenderer({ antialias: true }); nastaviIzris(r); const c = await portret(r, i, 256); r.dispose(); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const g = new Group(); const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.y = 0.5; g.add(m); return g; };
