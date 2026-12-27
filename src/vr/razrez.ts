import { Box3, BufferAttribute, Group, Material, Mesh, FrontSide, Vector3, type BufferGeometry, type Camera, type InstancedMesh, type Object3D, type WebGLRenderer } from 'three';
import { SOBA } from '../data/postavitev';

/** Prostor, v katerem je lahko igralčeva glava (cela soba s tlemi in stropom). */
const GLAVA = [SOBA.x0, SOBA.x1].flatMap((x) => [0.05, SOBA.visina].flatMap((y) => [SOBA.z0, SOBA.z1].map((z) => new Vector3(x, y, z))));
/** Pod tem številom trikotnikov delitev ne odtehta dodatnega izrisnega klica. */
const NAJMANJ = 1400;
/** Deli okolja, ki se premikajo. */
const GIBLJIVI = new Set(['kombi', 'kolo', 'vozicek', 'vrata', 'visece', 'zvoncek', 'oblaki', 'mimoidoci', 'ptice', 'voda']);
const LOCNICA = { x: 0, z: 0.55 };
/** Od tod naprej mrežo na strani prodaje deli še na levo in desno. */
const VELIKA = 9000;
const _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _n = new Vector3(), _s = new Vector3();
const znane = new WeakSet<Mesh>();

/** Trikotniki, ki so iz vse sobe obrnjeni stran, se ne morejo nikoli videti. Vrne nov indeks ali null, če ni kaj odstraniti. */
function brezHrbtov(m: Mesh): Uint16Array | Uint32Array | null {
  const g = m.geometry, p = g.getAttribute('position'), ix = g.index!.array, ven: number[] = []; const vet = g.getAttribute('veter');
  for (let i = 0; i < ix.length; i += 3) {
    const i0 = ix[i]!, i1 = ix[i + 1]!, i2 = ix[i + 2]!; _a.fromBufferAttribute(p, i0).applyMatrix4(m.matrixWorld); _b.fromBufferAttribute(p, i1).applyMatrix4(m.matrixWorld).sub(_a); _c.fromBufferAttribute(p, i2).applyMatrix4(m.matrixWorld).sub(_a); _n.crossVectors(_b, _c).normalize();
    // listje, ki ga ziblje veter, lahko kot spremeni; pri ostalih zadošča rob za zaokrožitev
    const giblje = !!vet && (vet.getX(i0) !== 0 || vet.getX(i1) !== 0 || vet.getX(i2) !== 0), rob = giblje ? -0.12 : -0.004; let vidno = false;
    for (let k = 0; !vidno && k < 8; k++) { _s.subVectors(GLAVA[k]!, _a); if (_n.dot(_s) > rob * _s.length()) vidno = true; }
    if (vidno) ven.push(i0, i1, i2);
  }
  return ven.length === ix.length ? null : ix instanceof Uint32Array ? Uint32Array.from(ven) : Uint16Array.from(ven);
}

/** Obseg samo oglišč, ki jih indeks res uporablja (skupni atributi obsegajo celo sobo). */
function omeji(g: BufferGeometry): void {
  const p = g.getAttribute('position'), ix = g.index!.array, b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!); b.makeEmpty(); for (let i = 0; i < ix.length; i++) b.expandByPoint(_a.fromBufferAttribute(p, ix[i]!));
  g.computeBoundingSphere(); const s = g.boundingSphere!; b.getCenter(s.center); let r = 0; for (let i = 0; i < ix.length; i++) r = Math.max(r, s.center.distanceToSquared(_a.fromBufferAttribute(p, ix[i]!))); s.radius = Math.sqrt(r) + 1e-3;
}

/**
 * Velike, čez celo sobo združene mreže razdeli na največ štiri kose (levo/desno × prodaja/kuhinja), da jih izrez pogleda lahko
 * izpusti. Kosi si delijo ista oglišča, spremeni se le indeks. Mreže dobi v isto skupino, zato jih Okolje ob menjavi sprosti samo.
 */
function razdeli(m: Mesh, ulica = false): void {
  const g = m.geometry, p = g.getAttribute('position'), ix = g.index!.array, deli: number[][] = [[], [], [], []], velika = ix.length / 3 >= VELIKA;
  for (let i = 0; i < ix.length; i += 3) { _a.fromBufferAttribute(p, ix[i]!); _a.add(_b.fromBufferAttribute(p, ix[i + 1]!)).add(_b.fromBufferAttribute(p, ix[i + 2]!)).multiplyScalar(1 / 3).applyMatrix4(m.matrixWorld);
    if (ulica) { deli[_a.z > SOBA.z1 ? 2 : _a.z > SOBA.z0 ? 1 : 0]!.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); continue; } // pred hišo, ob njej, za njo
    // trikotnik, ki sega čez ločnico, ostane pri prodaji, da je škatla kuhinjskega dela res majhna
    let z = 9; for (let k = 0; k < 3; k++) z = Math.min(z, _b.fromBufferAttribute(p, ix[i + k]!).applyMatrix4(m.matrixWorld).z); deli[(velika && _a.x > LOCNICA.x ? 1 : 0) + (z > LOCNICA.z - 0.1 ? 2 : 0)]!.push(ix[i]!, ix[i + 1]!, ix[i + 2]!); }
  // premajhne kose pridruži sosedu na isti strani (prodaja/kuhinja)
  if (!ulica) for (const k of [0, 2]) if (Math.min(deli[k]!.length, deli[k + 1]!.length) < NAJMANJ * 3) { deli[k] = deli[k]!.concat(deli[k + 1]!); deli[k + 1] = []; }
  if (!ulica && Math.min(deli[0]!.length + deli[1]!.length, deli[2]!.length + deli[3]!.length) < 600) return;
  let prvi = true;
  for (const d of deli) {
    if (!d.length) continue; const q = prvi ? g : new (g.constructor as new () => BufferGeometry)(); if (!prvi) for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a);
    q.setIndex(new BufferAttribute(ix instanceof Uint32Array ? Uint32Array.from(d) : Uint16Array.from(d), 1)); omeji(q);
    if (prvi) { prvi = false; continue; }
    const x = new Mesh(q, m.material); x.name = m.name; x.castShadow = m.castShadow; x.receiveShadow = m.receiveShadow; x.renderOrder = m.renderOrder; znane.add(x); m.parent!.add(x);
  }
}

/** Primerke (koše) razstavi na posamezne mreže s skupno geometrijo: eden ali dva v pogledu sta cenejša od vseh hkrati. */
export function razstavi(k: InstancedMesh): Group {
  const g = new Group(); g.name = k.name; for (let i = 0; i < k.count; i++) { const m = new Mesh(k.geometry, k.material); m.name = k.name; m.castShadow = k.castShadow; m.receiveShadow = k.receiveShadow; k.getMatrixAt(i, m.matrix); m.matrix.decompose(m.position, m.quaternion, m.scale); g.add(m); }
  return g;
}

/* ---------- natančnejši izrez pogleda ---------- */
const TAN_V = Math.tan((62 * Math.PI) / 180), TAN_N = Math.tan((58 * Math.PI) / 180), ROB = 0.15;
interface Kos { m: Mesh; b: Box3 }
/**
 * Krogla okoli kosa čez pol sobe skoraj vedno seka pogled. Tu isto preverimo s škatlo in namerno preširokim pogledom
 * (±62° × ±58°, 15 cm roba), ki prenese eno sličico zamude lege glave. Pred izrisom karte senc so vsi kosi vidni.
 */
export class Izrez {
  private kosi: Kos[] = []; private x = new Vector3(); private y = new Vector3(); private z = new Vector3(); private g = new Vector3();
  constructor(private r: WebGLRenderer) {}
  /** Znova popiše stalne mreže; pokliči po vsaki menjavi okolja ali višine pulta. */
  popisi(koreni: Object3D[]): void {
    this.kosi.length = 0;
    for (const k of koreni) { k.updateWorldMatrix(true, true); k.traverse((o) => {
      const m = o as Mesh; if (!m.isMesh || GIBLJIVI.has(m.name) || m.name.startsWith('lise') || !m.layers.isEnabled(0) || !m.frustumCulled || (!m.visible && !m.userData['izrezano'])) return; const g = m.geometry; if (!g.index || g.index.count < 900) return;
      if (!g.boundingBox) g.computeBoundingBox(); m.userData['izrezano'] = false; m.visible = true; this.kosi.push({ m, b: g.boundingBox!.clone().applyMatrix4(m.matrixWorld).expandByScalar(ROB) });
    }); }
  }
  private zunaj(b: Box3, x: number, y: number, z: number, d: number): boolean { return x * (x > 0 ? b.max.x : b.min.x) + y * (y > 0 ? b.max.y : b.min.y) + z * (z > 0 ? b.max.z : b.min.z) < d; }
  posodobi(): void {
    const vse = !this.r.xr.isPresenting || this.r.shadowMap.needsUpdate, X = this.x, Y = this.y, Z = this.z, G = this.g;
    if (!vse) { const e = (this.r.xr.getCamera() as Camera).matrixWorld.elements; X.set(e[0]!, e[1]!, e[2]!).normalize(); Y.set(e[4]!, e[5]!, e[6]!).normalize(); Z.set(-e[8]!, -e[9]!, -e[10]!).normalize(); G.set(e[12]!, e[13]!, e[14]!); }
    for (const k of this.kosi) {
      let v = true;
      if (!vse) { const b = k.b; v = !this.zunaj(b, Z.x, Z.y, Z.z, Z.dot(G));
        for (let s = -1; s < 2; s += 2) if (v) { const a = Z.x * TAN_V + s * X.x, c = Z.y * TAN_V + s * X.y, d = Z.z * TAN_V + s * X.z; v = !this.zunaj(b, a, c, d, a * G.x + c * G.y + d * G.z); }
        // strma ravnina (76°) loči tudi kose tik za hrbtom, kadar je pogled rahlo povešen
        for (let q = 0; q < 2; q++) { const T = q ? 4 : TAN_N; for (let s = -1; s < 2; s += 2) if (v) { const a = Z.x * T + s * Y.x, c = Z.y * T + s * Y.y, d = Z.z * T + s * Y.z; v = !this.zunaj(b, a, c, d, a * G.x + c * G.y + d * G.z); } } }
      k.m.visible = v; k.m.userData['izrezano'] = !v;
    }
  }
}

/** Trajanje zadnje obdelave (za meritve). */
export const meritveRazreza = { ms: 0 };
/** Obdela še neobdelane stalne mreže okolja. Pokliči po gradnji in po vsaki menjavi poglavja ali videza, pred prvim izrisom. */
export function razrezi(okolje: Object3D): void {
  const zac = performance.now(); okolje.updateMatrixWorld(true); const vse: Mesh[] = []; okolje.traverse((o) => { const m = o as Mesh; if (m.isMesh && !znane.has(m) && m.geometry.index && !(m as { isInstancedMesh?: boolean }).isInstancedMesh) vse.push(m); });
  for (const m of vse) {
    znane.add(m); if (m.geometry.index!.count / 3 < 900 || !(m.material instanceof Material) || m.material.side !== FrontSide || m.material.transparent) continue;
    const zunaj = m.parent!.name.startsWith('ulica'), stalna = !GIBLJIVI.has(m.name);
    if (!stalna) continue;
    if (!m.castShadow) { const n = brezHrbtov(m); if (n) { if (!n.length) { m.visible = false; continue; } m.geometry.setIndex(new BufferAttribute(n, 1)); } } // metalci sence potrebujejo tudi hrbte
    if (m.geometry.index!.count / 3 >= NAJMANJ && (!zunaj || m.name === 'ulica')) razdeli(m, zunaj);
  }
  meritveRazreza.ms = performance.now() - zac;
}
