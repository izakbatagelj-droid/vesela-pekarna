import {
  AdditiveBlending, CanvasTexture, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
  Material, MeshBasicMaterial, MeshStandardMaterial, RGBAFormat, RepeatWrapping, SRGBColorSpace, Texture,
} from 'three';

/**
 * Malo skupnih materialov = malo izrisnih klicev. Barva pride iz oglišč (vertex colors),
 * zato lahko združimo cel predmet v eno mrežo na material.
 *
 * glina  – mat, mehak videz (testo, tkanina, stene)
 * lesk   – emajl, plastika, glazura, sadje
 * kovina – skleda, konice
 * les    – barva oglišč × tekstura letnic (potrebuje uv v metrih, glej uvSkatla)
 * steklo – prosojno, brez pisanja globine
 * sij    – neosvetljeno (žarnice, zasloni, oči)
 */
export type SnovId = 'glina' | 'lesk' | 'kovina' | 'les' | 'steklo' | 'sij';

const shramba = new Map<string, Material>();

function enkrat<T extends Material>(k: string, f: () => T): T {
  let m = shramba.get(k) as T | undefined;
  if (!m) { m = f(); m.name = k; shramba.set(k, m); }
  return m;
}

export function snov(id: SnovId): Material {
  switch (id) {
    case 'glina': return enkrat(id, () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));
    case 'lesk': return enkrat(id, () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 }));
    case 'kovina': return enkrat(id, () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.72 }));
    case 'les': return enkrat(id, () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, map: teksturaLesa() }));
    case 'steklo': return enkrat(id, () => {
      const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide });
      // čisto na sredini, gostejše pod plitvim kotom in ob odsevih; modri kanal nad 1 doda motnost (glej `motno`)
      m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat motno = max(vColor.b - 1., 0.); diffuseColor.rgb = min(diffuseColor.rgb, vec3(1.));')
        .replace('#include <opaque_fragment>', `float rob = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.);
          diffuseColor.a = clamp(.055 + motno + rob * .3 + min(max(totalSpecular.r, totalSpecular.b), 1.) * (motno > .001 ? .2 : .55), 0., .92);\n#include <opaque_fragment>`); };
      return m;
    });
    case 'sij': return enkrat(id, () => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  }
}

/** Barva za `steklo` z dodatno motnostjo 0..1 (polica, odsev). */
export const motno = (hex: number, m: number) => (_x: number, _y: number, _z: number, _a: number, _b: number, _c: number, ven: Color): void => { ven.set(hex); ven.b = 1 + m; };

/** Rumena obroba najbližjega predmeta: razširjena lupina, izrisana od znotraj. Uporablja jo prikaz prijema. */
export function snovDodatna(k: string, f: () => Material): Material { return enkrat(k, f); }

export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function platno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('Platno ni na voljo.');
  return [c, g];
}

export function vTeksturo(c: HTMLCanvasElement, ponovi = false): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  if (ponovi) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

let les: Texture | undefined;
/** Svetla, skoraj bela tekstura letnic; odtenek da barva oglišč. Letnice tečejo vzdolž u. */
export function teksturaLesa(): Texture {
  if (les) return les;
  const [c, g] = platno(1024, 512);
  const r = mulberry(7);
  g.fillStyle = '#f4ece2'; g.fillRect(0, 0, 1024, 512);
  // desk je 4 po višini, vsaka s svojim odtenkom
  for (let d = 0; d < 4; d++) {
    const y0 = d * 128;
    g.fillStyle = `rgba(${150 + r() * 50},${95 + r() * 30},50,${0.05 + r() * 0.1})`;
    g.fillRect(0, y0, 1024, 128);
    g.save(); g.beginPath(); g.rect(0, y0, 1024, 128); g.clip();
    for (let i = 0; i < 46; i++) {
      const y = y0 + r() * 128, a = 0.05 + r() * 0.13;
      g.strokeStyle = `rgba(120,66,28,${a})`; g.lineWidth = 0.7 + r() * 2;
      const k = 1 + Math.floor(r() * 2), f = r() * 6.28, am = 1 + r() * 4;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin((x / 1024) * 6.2832 * k + f) * am);
      g.stroke();
    }
    g.restore();
  }
  les = vTeksturo(c, true);
  return les;
}

let mehka: Texture | undefined;
/** Mehak krožni preliv (alfa) za stične sence, iskrice in sij. */
export function teksturaMehka(): Texture {
  if (mehka) return mehka;
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5);
    const a = (1 - q) * (1 - q) * (1 + 2 * q);
    d.set([255, 255, 255, Math.round(a * 255)], (y * n + x) * 4);
  }
  mehka = new DataTexture(d, n, n, RGBAFormat);
  mehka.magFilter = mehka.minFilter = LinearFilter;
  mehka.needsUpdate = true;
  return mehka;
}

/** Stična senca pod predmetom (temna, prosojna ploskev). */
export const snovSence = (): MeshBasicMaterial => enkrat('senca', () => new MeshBasicMaterial({
  map: teksturaMehka(), color: new Color(0x4a2a14), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false,
}));

/** Dodajajoč sij (sončne lise, iskre). */
export const snovSija = (hex: number, moc = 0.5): MeshBasicMaterial => enkrat(`sijaj-${hex}-${moc}`, () => new MeshBasicMaterial({
  map: teksturaMehka(), color: new Color(hex), transparent: true, opacity: moc, depthWrite: false, blending: AdditiveBlending,
}));
