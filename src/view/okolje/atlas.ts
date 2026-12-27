/** En sam atlas za vse ravne ploskve sobe: ploščice, omet, tapete, deske in znaki. Barvo odtenka dajo oglišča. */
import { MeshStandardMaterial, type Material, type Texture } from 'three';
import { mulberry, platno, snovDodatna, vTeksturo } from '../kit/snovi';
import type { Uv4 } from './pomoc';

const V = 2048, C = 256;
export const CELICE = ['ploscica', 'cvet', 'omet', 'opaz', 'talna', 'porcelan', 'crte', 'vejice', 'teraco', 'rozeta', 'znak', 'moka', 'sladkor', 'maslo', 'sol', 'kakav', 'opeka', 'cikcak', 'modricvet', 'breskev'] as const;
export type Celica = (typeof CELICE)[number];

/** Uv celice (z odmikom od roba zaradi mipmap). `del` izreže podpolje iz n × n. */
export function uvCelice(c: Celica, i = 0, j = 0, n = 1): Uv4 {
  const k = CELICE.indexOf(c), x = 1024 + (k % 4) * C, y = Math.floor(k / 4) * C, o = 6, w = (C - 2 * o) / n;
  const u0 = x + o + i * w, v0 = y + o + (n - 1 - j) * w;
  return [u0 / V, 1 - (v0 + w) / V, (u0 + w) / V, 1 - v0 / V];
}
/** Deska k (0..15), odsek i od n po dolžini. */
export function uvDeske(k: number, i: number, n: number): Uv4 {
  const y = (k % 16) * 128, w = (1024 - 8) / n;
  return [(4 + i * w) / V, 1 - (y + 126) / V, (4 + (i + 1) * w) / V, 1 - (y + 2) / V];
}

/** Prepoznavni znak: nasmejana žemljica v krogu s polmerom r. */
export function narisiZnak(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.save(); g.translate(x, y); g.scale(r / 100, r / 100);
  g.fillStyle = '#fff0d4'; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill();
  g.fillStyle = '#8a4a1c'; g.beginPath(); g.ellipse(0, 0, 90, 84, -0.12, 0, 7); g.fill();
  const p = g.createRadialGradient(-20, -30, 10, 0, 0, 90); p.addColorStop(0, '#ffd987'); p.addColorStop(0.7, '#f7bd57'); p.addColorStop(1, '#e79c37');
  g.fillStyle = p; g.beginPath(); g.ellipse(0, 0, 80, 74, -0.12, 0, 7); g.fill();
  g.strokeStyle = '#a45c22'; g.lineWidth = 9; g.lineCap = 'round';
  for (const [a, b] of [[-34, -36], [0, -44], [34, -44]] as const) { g.beginPath(); g.moveTo(a - 14, b + 18); g.quadraticCurveTo(a - 2, b, a + 15, b - 10); g.stroke(); }
  g.fillStyle = '#3a1d10'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 28, 8, 8.5, 11, 0, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 28 - 2.5, 4, 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(240,100,70,.75)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 48, 26, 12, 9, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#3a1d10'; g.lineWidth = 7; g.beginPath(); g.arc(0, 20, 16, 0.25, Math.PI - 0.25); g.stroke();
  g.restore();
}

/** Pšenični klas (ikona za moko). */
export function narisiKlas(g: CanvasRenderingContext2D, x: number, y: number, s: number, barva = '#d99a2b'): void {
  g.save(); g.translate(x, y); g.rotate(0.45); g.scale(s, s); g.strokeStyle = barva; g.fillStyle = barva; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 80); g.quadraticCurveTo(-6, 30, 0, -40); g.stroke();
  for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { g.save(); g.translate(q * 3, 30 - i * 22); g.rotate(q * 0.65); g.beginPath(); g.ellipse(0, -14, 8, 17, 0, 0, 7); g.fill(); g.restore(); }
  g.beginPath(); g.ellipse(0, -84, 8, 17, 0, 0, 7); g.fill(); g.restore();
}

let tex: Texture | undefined;
export function teksturaAtlasa(): Texture {
  if (tex) return tex;
  const [c, g] = platno(V, V), r = mulberry(11);
  g.fillStyle = '#fff'; g.fillRect(0, 0, V, V);
  // deske 1024 × 128
  for (let d = 0; d < 16; d++) {
    const y = d * 128; g.save(); g.beginPath(); g.rect(0, y, 1024, 128); g.clip();
    g.fillStyle = '#f6eee4'; g.fillRect(0, y, 1024, 128);
    for (let i = 0; i < 38; i++) {
      const yy = y + r() * 128, f = r() * 6, am = 1 + r() * 5, k = 0.5 + r() * 1.5;
      g.strokeStyle = `rgba(125,70,30,${0.05 + r() * 0.12})`; g.lineWidth = 0.8 + r() * 2.6; g.beginPath();
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, yy + Math.sin((x / 1024) * 6.28 * k + f) * am); g.stroke();
    }
    if (d % 3 === 0) { const gx = 150 + r() * 700, gy = y + 40 + r() * 48; for (let q = 5; q > 0; q--) { g.strokeStyle = `rgba(110,58,24,${0.1 + (5 - q) * 0.05})`; g.lineWidth = 2; g.beginPath(); g.ellipse(gx, gy, q * 9, q * 3.6, 0, 0, 7); g.stroke(); } }
    const s = g.createLinearGradient(0, y, 0, y + 128); s.addColorStop(0, 'rgba(70,32,10,.75)'); s.addColorStop(0.035, 'rgba(70,32,10,.28)'); s.addColorStop(0.08, 'rgba(255,255,255,.25)'); s.addColorStop(0.16, 'rgba(255,255,255,0)');
    s.addColorStop(0.9, 'rgba(70,32,10,0)'); s.addColorStop(0.97, 'rgba(70,32,10,.22)'); s.addColorStop(1, 'rgba(70,32,10,.7)'); g.fillStyle = s; g.fillRect(0, y, 1024, 128);
    for (const x of [0, 1018]) { g.fillStyle = 'rgba(70,32,10,.55)'; g.fillRect(x, y, 6, 128); }
    for (const x of [22, 1002]) for (const q of [32, 96]) { g.fillStyle = 'rgba(80,40,15,.5)'; g.beginPath(); g.arc(x, y + q, 4, 0, 7); g.fill(); }
    g.restore();
  }
  const cel = (id: Celica, f: () => void): void => {
    const k = CELICE.indexOf(id); g.save(); g.translate(1024 + (k % 4) * C, Math.floor(k / 4) * C); g.beginPath(); g.rect(0, 0, C, C); g.clip(); f(); g.restore();
  };
  const fuga = (barva: string, telo: string, o = 9, rad = 14): void => {
    g.fillStyle = barva; g.fillRect(0, 0, C, C);
    g.fillStyle = 'rgba(90,50,25,.22)'; g.beginPath(); g.roundRect(o + 1, o + 3, C - 2 * o, C - 2 * o, rad); g.fill();
    g.fillStyle = telo; g.beginPath(); g.roundRect(o, o, C - 2 * o, C - 2 * o, rad); g.fill();
    const l = g.createLinearGradient(0, 0, C, C); l.addColorStop(0, 'rgba(255,255,255,.55)'); l.addColorStop(0.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(120,70,40,.10)');
    g.fillStyle = l; g.beginPath(); g.roundRect(o, o, C - 2 * o, C - 2 * o, rad); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(o + 8, C - o - 14); g.lineTo(o + 5, o + 14); g.quadraticCurveTo(o + 5, o + 5, o + 14, o + 5); g.lineTo(C - o - 14, o + 5); g.stroke();
  };
  cel('ploscica', () => fuga('#e2d3be', '#fbf7f0'));
  const list4 = (barva: string, R = 26, sr = '#fff3dc'): void => {
    g.save(); g.translate(128, 128); g.fillStyle = barva;
    for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(0, -8); g.bezierCurveTo(-R, -30, -R * 0.9, -76, 0, -70); g.bezierCurveTo(R * 0.9, -76, R, -30, 0, -8); g.fill(); g.restore(); }
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(Math.PI / 4 + (i * Math.PI) / 2); g.beginPath(); g.ellipse(0, -34, 5, 11, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = sr; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore();
  };
  cel('cvet', () => { fuga('#e2d3be', '#fbf7f0'); list4('#e2674c'); });
  cel('modricvet', () => { fuga('#dfe3e4', '#f9f8f4'); list4('#3f74bd'); });
  cel('breskev', () => { fuga('#e9cdb4', '#fbf2e6'); list4('#f0a03c', 22); });
  cel('omet', () => { g.fillStyle = '#faf6f0'; g.fillRect(0, 0, C, C); for (let i = 0; i < 260; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(150,105,70,.014)'; g.beginPath(); g.ellipse(30 + r() * 196, 30 + r() * 196, 6 + r() * 20, 3 + r() * 9, r() * 3, 0, 7); g.fill(); } });
  cel('opaz', () => {
    g.fillStyle = '#f7efe6'; g.fillRect(0, 0, C, C);
    for (let k = 0; k < 2; k++) {
      const x = k * 128;
      for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(125,72,35,${0.05 + r() * 0.09})`; g.lineWidth = 1 + r() * 2; const q = x + 14 + r() * 100; g.beginPath(); g.moveTo(q, 0); g.bezierCurveTo(q + 4, 90, q - 4, 170, q, 256); g.stroke(); }
      const s = g.createLinearGradient(x, 0, x + 128, 0); s.addColorStop(0, 'rgba(80,40,18,.6)'); s.addColorStop(0.05, 'rgba(80,40,18,.15)'); s.addColorStop(0.1, 'rgba(255,255,255,.4)'); s.addColorStop(0.2, 'rgba(255,255,255,0)'); s.addColorStop(0.9, 'rgba(80,40,18,0)'); s.addColorStop(1, 'rgba(80,40,18,.55)');
      g.fillStyle = s; g.fillRect(x, 0, 128, C);
    }
  });
  cel('talna', () => {
    g.fillStyle = '#d8c8b2'; g.fillRect(0, 0, C, C); g.fillStyle = '#faf6f0'; g.beginPath(); g.roundRect(4, 4, C - 8, C - 8, 6); g.fill();
    for (let i = 0; i < 50; i++) { g.fillStyle = r() > 0.4 ? 'rgba(255,255,255,.3)' : 'rgba(120,80,50,.04)'; g.beginPath(); g.ellipse(20 + r() * 216, 20 + r() * 216, 8 + r() * 26, 4 + r() * 12, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.strokeRect(8, 8, C - 16, C - 16);
  });
  cel('porcelan', () => {
    fuga('#dbe2e8', '#fbfaf5', 5, 6); g.save(); g.translate(128, 128);
    const m = '#2f62ad', s = '#7fa9dc';
    g.strokeStyle = m; g.lineWidth = 5; g.strokeRect(-114, -114, 228, 228);
    for (let i = 0; i < 4; i++) {
      g.save(); g.rotate((i * Math.PI) / 2);
      g.fillStyle = s; g.beginPath(); g.moveTo(-108, -108); g.lineTo(-48, -108); g.quadraticCurveTo(-54, -54, -108, -48); g.fill();
      g.fillStyle = m; g.beginPath(); g.moveTo(0, -12); g.bezierCurveTo(-34, -46, -20, -92, 0, -100); g.bezierCurveTo(20, -92, 34, -46, 0, -12); g.fill();
      g.fillStyle = '#fbfaf5'; g.beginPath(); g.ellipse(0, -62, 6, 18, 0, 0, 7); g.fill();
      g.rotate(Math.PI / 4); g.fillStyle = m; g.beginPath(); g.ellipse(0, -54, 9, 32, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -112, 9, 0, 7); g.fill(); g.restore();
    }
    g.fillStyle = '#f3b63a'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.restore();
  });
  cel('crte', () => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, C, C); g.fillStyle = '#ffd2ab'; g.fillRect(64, 0, 128, C); g.fillStyle = '#f7a876'; g.fillRect(64, 0, 5, C); g.fillRect(187, 0, 5, C); g.fillStyle = '#ffbf90'; g.fillRect(126, 0, 4, C); });
  cel('vejice', () => {
    g.fillStyle = '#d6ecd9'; g.fillRect(0, 0, C, C);
    for (const [x, y, k] of [[70, 74, 0.4], [188, 184, -0.5]] as const) { g.save(); g.translate(x, y); g.rotate(k); g.strokeStyle = '#6cae8d'; g.fillStyle = '#7fbd9a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 44); g.lineTo(0, -30); g.stroke(); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { g.save(); g.translate(0, 26 - i * 24); g.rotate(q * 0.8); g.beginPath(); g.ellipse(0, -15, 7, 15, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#fffdf4'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.257) * 9, -40 + Math.sin(i * 1.257) * 9, 7, 0, 7); g.fill(); } g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(0, -40, 5, 0, 7); g.fill(); g.restore(); }
  });
  cel('teraco', () => { g.fillStyle = '#d6c1ac'; g.fillRect(0, 0, C, C); g.fillStyle = '#fbf4ea'; g.fillRect(4, 4, C - 8, C - 8); for (let i = 0; i < 90; i++) { g.fillStyle = ['#e98f76', '#7fb8a6', '#e8c06a', '#c9b49a', '#fff'][i % 5]!; g.beginPath(); g.ellipse(14 + r() * 228, 14 + r() * 228, 3 + r() * 8, 3 + r() * 5, r() * 3, 0, 7); g.fill(); } });
  cel('rozeta', () => {
    g.fillStyle = '#b98a68'; g.fillRect(0, 0, C, C); g.fillStyle = '#fbeed8'; g.fillRect(4, 4, C - 8, C - 8); g.save(); g.translate(128, 128);
    for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.fillStyle = '#d97a55'; g.beginPath(); g.moveTo(-124, -124); g.lineTo(-50, -124); g.arc(-124, -124, 74, 0, Math.PI / 2); g.fill(); g.fillStyle = '#fbeed8'; g.beginPath(); g.moveTo(-124, -124); g.arc(-124, -124, 42, 0, Math.PI / 2); g.fill(); g.fillStyle = '#3e8a7f'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -44, 0, -92); g.quadraticCurveTo(30, -44, 0, 0); g.fill(); g.rotate(Math.PI / 4); g.fillStyle = '#eab14e'; g.beginPath(); g.ellipse(0, -40, 11, 28, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#d97a55'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.restore();
  });
  cel('opeka', () => { g.fillStyle = '#e4d9ca'; g.fillRect(0, 0, C, C); const o = (x: number, y: number): void => { g.fillStyle = 'rgba(90,60,40,.2)'; g.beginPath(); g.roundRect(x + 5, y + 7, 246, 118, 10); g.fill(); g.fillStyle = '#faf6f1'; g.beginPath(); g.roundRect(x + 5, y + 5, 246, 118, 10); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 14, y + 12); g.lineTo(x + 240, y + 12); g.stroke(); }; o(0, 0); o(-128, 128); o(128, 128); });
  cel('cikcak', () => { g.fillStyle = '#fff4e2'; g.fillRect(0, 0, C, C); g.strokeStyle = '#f6b98c'; g.lineWidth = 22; for (let y = -64; y < 320; y += 64) { g.beginPath(); for (let x = -64; x <= 320; x += 64) g.lineTo(x, y + ((x / 64) & 1 ? 32 : 0)); g.stroke(); } });
  // ikone na belem (barvo podlage da oglišče)
  const ik = (f: () => void) => (): void => { g.fillStyle = '#fff'; g.fillRect(0, 0, C, C); f(); };
  cel('znak', () => { g.fillStyle = '#fff0d4'; g.fillRect(0, 0, C, C); narisiZnak(g, 128, 128, 118); });
  cel('moka', ik(() => narisiKlas(g, 128, 136, 1)));
  g.lineJoin = 'round';
  cel('sladkor', ik(() => { const k = (x: number, y: number): void => { g.lineWidth = 6; g.strokeStyle = '#cf9130'; g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 32, y - 18); g.lineTo(x + 32, y + 16); g.lineTo(x, y + 34); g.lineTo(x - 32, y + 16); g.lineTo(x - 32, y - 18); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 32, y - 18); g.lineTo(x, y); g.lineTo(x + 32, y - 18); g.moveTo(x, y); g.lineTo(x, y + 34); g.stroke(); }; k(128, 78); k(92, 144); k(164, 144); }));
  cel('maslo', ik(() => { g.lineWidth = 6; g.strokeStyle = '#cf9130'; g.fillStyle = '#ffd873'; g.beginPath(); g.moveTo(60, 120); g.lineTo(100, 90); g.lineTo(196, 100); g.lineTo(196, 140); g.lineTo(158, 168); g.lineTo(60, 156); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(60, 120); g.lineTo(158, 132); g.lineTo(196, 100); g.moveTo(158, 132); g.lineTo(158, 168); g.stroke(); g.beginPath(); g.ellipse(128, 176, 92, 18, 0, 0.1, Math.PI - 0.1); g.stroke(); }));
  cel('sol', ik(() => { g.lineWidth = 6; g.strokeStyle = '#cf9130'; g.fillStyle = '#fffdf8'; g.beginPath(); g.moveTo(48, 170); g.quadraticCurveTo(100, 78, 128, 76); g.quadraticCurveTo(156, 78, 208, 170); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#cf9130'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(88 + r() * 80, 120 + r() * 38, 3, 0, 7); g.fill(); } }));
  cel('kakav', ik(() => { g.fillStyle = '#8a4b28'; for (const [x, y, k] of [[100, 120, 0.5], [156, 140, -0.4]] as const) { g.save(); g.translate(x, y); g.rotate(k); g.beginPath(); g.ellipse(0, 0, 28, 44, 0, 0, 7); g.fill(); g.strokeStyle = '#fff0d4'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(14, 0, 0, 40); g.stroke(); g.restore(); } }));
  tex = vTeksturo(c); tex.anisotropy = 8;
  return tex;
}

export const snovAtlasa = (): Material => snovDodatna('atlas', () => new MeshStandardMaterial({ vertexColors: true, map: teksturaAtlasa(), roughness: 0.5, metalness: 0, envMapIntensity: 0.9 }));
