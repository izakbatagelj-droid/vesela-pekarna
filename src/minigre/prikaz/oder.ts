import { BufferAttribute, BufferGeometry, CircleGeometry, Color, Group, Mesh, Shape, ShapeGeometry, ExtrudeGeometry } from 'three';
import { cev, Gradnik, krogla, preoblikuj, skatla, sum3, uvSkatla, valj, vrtenina, zaobljena, type V3 } from '../../view/kit/geo';
import { P } from '../../view/kit/paleta';

const SR = 0.35, R = 2.35, TLA = -0.92, STROP = 1.72; // središče prostora je ob igralcu
const naKrogu = (kot: number, r: number, y: number): V3 => [Math.sin(kot) * r, y, SR - Math.cos(kot) * r];
const _a = new Color(), _b = new Color();

/** Ukrivljena stena od kota f0 do f1 (0 = pred igralcem), obrnjena navznoter. */
function stena(f0: number, f1: number, y0: number, y1: number, r: number, nu: number, nv: number, val?: (f: number, v: number) => number): BufferGeometry {
  const p: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const f = f0 + ((f1 - f0) * i) / nu, v = j / nv, q = naKrogu(f, r + (val?.(f, v) ?? 0), y0 + (y1 - y0) * v); p.push(...q);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/** List: dvostranska, rahlo skledasta kapljica s korenom v izhodišču, raste proti +z. */
function listek(): BufferGeometry {
  const p: number[] = [], ix: number[] = [], N = 5;
  for (let j = 0; j <= N; j++) { const u = j / N, w = 0.62 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.8), y = 0.35 * u - 0.55 * u * u; p.push(-w, y + w * 0.28, u * 1.7, 0, y, u * 1.7, w, y + w * 0.28, u * 1.7); }
  const n = p.length / 3; p.push(...p.map((v, i) => (i % 3 === 1 ? v - 0.03 : v)));
  for (let j = 0; j < N; j++) for (const k of [0, 1]) { const a = j * 3 + k, b = a + 1, c = a + 3, d = c + 1; ix.push(a, c, b, b, c, d, n + a, n + b, n + c, n + b, n + d, n + c); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function rastlina(g: Gradnik, na: V3, m = 1): void {
  const r = new Gradnik();
  r.dodaj(vrtenina([[0, 0], [0.042, 0], [0.057, 0.078], [0.06, 0.092], [0.05, 0.092], [0.046, 0.08], [0, 0.08]], 18), { barva: P.vanilija, snov: 'lesk', dno: 0.15 });
  r.dodaj(krogla(0.017, 12, 6), { barva: P.rumena, snov: 'lesk', na: [0, 0.045, 0.051], merilo: [1, 1, 0.3], kot: [-0.18, 0, 0] });
  for (let i = 0; i < 20; i++) {
    const f = i * 2.4, k = i / 19, q = 0.012 + 0.022 * (1 - k); const o = new Gradnik();
    o.dodaj(listek(), { barva: i % 3 === 0 ? 0x8cc152 : i % 3 === 1 ? P.zelena : 0x5a9a3c, kot: [-0.95 - k * 0.35, 0, 0], merilo: 0.034 * (1.1 - k * 0.3) }); r.vkljuci(o, [Math.sin(f) * q, 0.092 + k * 0.066, Math.cos(f) * q], [0, f, 0]);
  }
  g.vkljuci(r, na, [0, 0, 0], m);
}
function posoda(g: Gradnik, na: V3, barva: number, m = 1): void {
  const r = new Gradnik();
  r.dodaj(vrtenina([[0, 0], [0.052, 0], [0.06, 0.01], [0.062, 0.05], [0.056, 0.098]], 20), { barva: P.vanilija, snov: 'lesk', dno: 0.14 })
    .dodaj(vrtenina([[0.056, 0.096], [0.063, 0.096], [0.065, 0.107], [0.056, 0.118], [0.02, 0.125], [0, 0.125]], 20), { barva, snov: 'lesk' }).dodaj(krogla(0.015, 10, 7), { barva, snov: 'lesk', na: [0, 0.135, 0] })
    .dodaj(krogla(0.021, 14, 6), { barva: P.rumena, snov: 'lesk', na: [0, 0.05, 0.061], merilo: [1, 1, 0.22] });
  g.vkljuci(r, na, [0, 0, 0], m);
}

function lok(w: number, h: number): Shape {
  const s = new Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return s;
}
function okno(g: Gradnik, f: number): void {
  const o = new Gradnik(), W = 0.98, H = 1.36, okvir = lok(W + 0.16, H + 0.16); okvir.holes.push(premaknjen(lok(W, H), 0.08));
  o.dodaj(new ExtrudeGeometry(okvir, { depth: 0.05, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 1, curveSegments: 12 }), { barva: P.turkizna, snov: 'lesk' })
    .dodaj(zaobljena(0.045, H, 0.045, 0.012, 1), { barva: P.turkizna, snov: 'lesk', na: [0, 0.08 + H / 2, 0.02] }).dodaj(zaobljena(W, 0.045, 0.045, 0.012, 1), { barva: P.turkizna, snov: 'lesk', na: [0, 0.62, 0.02] })
    .dodaj(uvSkatla(zaobljena(W + 0.3, 0.05, 0.2, 0.018, 2)), { barva: P.les, snov: 'les', na: [0, -0.01, 0.06] });
  // pogled: nebo, hribi, hiše (neosvetljeno, z barvnim prelivom)
  const nebo = new ShapeGeometry(premaknjen(lok(W, H), 0.08), 24);
  o.dodaj(nebo, { barva: 0xa9dcf7, snov: 'sij', na: [0, 0, -0.03] });
  const hrib = (y: number, a: number, k: number, faza: number, barva: number, z: number): void => {
    const s = new Shape(); s.moveTo(-W / 2, 0.08); for (let i = 0; i <= 24; i++) { const x = -W / 2 + (W * i) / 24; s.lineTo(x, y + a * Math.sin(x * k + faza)); } s.lineTo(W / 2, 0.08);
    o.dodaj(new ShapeGeometry(s), { barva, snov: 'sij', na: [0, 0, z] });
  };
  hrib(0.72, 0.07, 7, f * 9, 0x8fb9d6, -0.026); hrib(0.56, 0.05, 6, f * 5 + 1, 0x86b97a, -0.022); hrib(0.4, 0.035, 5, f * 3, 0xa3cf63, -0.018);
  for (const [x, y, s, st] of [[-0.3, 0.42, 1, 0xe0674a], [-0.12, 0.39, 0.8, 0xd95f43], [0.27, 0.44, 0.95, 0xe0674a]] as const) {
    o.dodaj(skatla(0.13 * s, 0.09 * s, 0.004), { barva: 0xfff3dc, snov: 'sij', na: [x, y, -0.014] });
    const t = new Shape(); t.moveTo(-0.085 * s, 0); t.lineTo(0.085 * s, 0); t.lineTo(0, 0.075 * s); o.dodaj(new ShapeGeometry(t), { barva: st, snov: 'sij', na: [x, y + 0.043 * s, -0.011] });
  }
  for (const [x, y] of [[0.2, 1.05], [-0.26, 1.16]] as const) for (const [dx, dy, r] of [[-0.05, 0, 0.034], [0, 0.017, 0.046], [0.055, 0, 0.032]] as const) o.dodaj(krogla(r, 12, 5), { barva: 0xffffff, snov: 'sij', na: [x + dx, y + dy, -0.02], merilo: [1.15, 0.8, 0.05] });
  for (const [x, y, r] of [[0.4, 0.4, 0.1], [-0.44, 0.38, 0.09], [0.08, 0.3, 0.06]] as const) o.dodaj(krogla(r, 16, 7), { barva: (_x, yy, _z, _nx, _ny, _nz, c) => { c.set(0x5f9f3a).lerp(_a.set(0x9fd052), yy / r * 0.5 + 0.5); }, snov: 'sij', na: [x, y, -0.008], merilo: [1, 1.1, 0.03] });
  rastlina(o, [-0.3, 0.015, 0.09], 1.25); posoda(o, [0.3, 0.015, 0.09], P.koralna, 1.1);
  const [x, y, z] = naKrogu(f, R - 0.105, 0.02); g.vkljuci(o, [x, y, z], [0, -f, 0]);
}
function premaknjen(s: Shape, dy: number): Shape { const t = s.getPoints(12); for (const p of t) p.y += dy; return new Shape(t); }

/** Praznični igralni kotiček: miza, ukrivljena stena z oknoma, zavese, platnena streha, zastavice in lučke. */
export function oder(): Group {
  const g = new Gradnik(), miza = new Gradnik();
  /* miza */
  const plosca = zaobljena(1.34, 0.05, 0.8, 0.024, 4);
  miza.dodaj(uvSkatla(plosca, 1.1), { barva: 0xd9a066, snov: 'les', na: [0, -0.025, -0.08] });
  miza.dodaj(zaobljena(1.24, 0.09, 0.7, 0.03, 2), { barva: P.turkizna, snov: 'lesk', na: [0, -0.09, -0.08] });
  for (const x of [-0.54, 0.54]) for (const z of [-0.36, 0.2]) miza.dodaj(vrtenina([[0, TLA], [0.03, TLA], [0.036, TLA + 0.05], [0.026, TLA + 0.1], [0.036, -0.35], [0.045, -0.12], [0, -0.12]], 12), { barva: P.turkizna, snov: 'lesk', na: [x, 0, z] });
  // prtiček z valovitim robom na sprednji strani
  for (let i = 0; i < 15; i++) miza.dodaj(valj(0.042, 0.042, 0.007, 16), { barva: i % 2 ? P.koralna : P.vanilija, na: [(i - 7) * 0.084, -0.052, 0.317], kot: [Math.PI / 2, 0, 0], merilo: [1, 1, 1.25] });
  // nosilca table
  for (const x of [-0.27, 0.27]) miza.dodaj(uvSkatla(zaobljena(0.034, 0.4, 0.024, 0.01, 2), 1, 'y'), { barva: P.les, snov: 'les', na: [x, 0.19, -0.466] }).dodaj(valj(0.036, 0.04, 0.016, 20), { barva: P.medenina, snov: 'lesk', na: [x, 0.007, -0.455] });
  rastlina(miza, [-0.585, 0, -0.35], 1.05); posoda(miza, [0.59, 0, -0.36], P.koralna, 0.92); posoda(miza, [0.475, 0, -0.395], P.rumena, 0.66);

  /* tla in preproga */
  const tla = valj(R + 0.2, R + 0.2, 0.02, 48); uvSkatla(tla, 0.55); g.dodaj(tla, { barva: 0xc98f58, snov: 'les', na: [0, TLA - 0.01, SR] });
  for (const [r, y, b] of [[1.3, 0.006, P.koralna], [1.2, 0.01, P.vanilija], [1.0, 0.013, P.turkiznaSvetla], [0.92, 0.016, P.vanilija]] as const) g.dodaj(valj(r, r + 0.01, 0.012, 48), { barva: b, na: [0, TLA + y, SR - 0.1] });

  /* stena: ploščice spodaj, vanilija z rahlim vzorcem zgoraj */
  const FZ = 1.75, stolpcev = 56;
  g.dodaj(stena(-FZ, FZ, 0.02, STROP, R, 48, 6), { barva: (x, y, z, _a1, _b1, _c1, c) => { c.set(0xfff3dc).lerp(_a.set(0xf9dcb0), Math.max(0, 0.4 - y * 0.35) + sum3(x * 4, y * 4, z * 4) * 0.1); } });
  { // karirane ploščice: vsaka svoja barva, brez teksture
    const p: number[] = [], b: number[] = [], ix: number[] = [], vr = 5;
    for (let j = 0; j < vr; j++) for (let i = 0; i < stolpcev; i++) {
      const f0 = -FZ + (2 * FZ * (i + 0.035)) / stolpcev, f1 = -FZ + (2 * FZ * (i + 0.965)) / stolpcev, y0 = TLA + (0.9 * (j + 0.03)) / vr, y1 = TLA + (0.9 * (j + 0.97)) / vr, n = p.length / 3;
      p.push(...naKrogu(f0, R - 0.006, y0), ...naKrogu(f1, R - 0.006, y0), ...naKrogu(f1, R - 0.006, y1), ...naKrogu(f0, R - 0.006, y1)); ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
      _b.set((i + j) % 2 ? 0xfdf0d8 : 0x8fc9b4); for (let q = 0; q < 4; q++) b.push(_b.r, _b.g, _b.b);
    }
    const t = new BufferGeometry(); t.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); t.setIndex(ix); t.computeVertexNormals();
    let i = 0; g.dodaj(t, { barva: (_x, _y, _z, _a1, _b1, _c1, c) => { c.setRGB(b[i]!, b[i + 1]!, b[i + 2]!); i += 3; }, snov: 'lesk' });
    g.dodaj(stena(-FZ, FZ, TLA, 0.02, R, 48, 1), { barva: 0xe9d3ad });
  }
  g.dodaj(uvSkatla(preoblikuj(stena(-FZ, FZ, 0, 0.055, R - 0.03, 48, 1), () => {}), 1), { barva: P.les, snov: 'les' });
  okno(g, -0.72); okno(g, 0.72);
  /* polici s posodami med oknoma in zaveso */
  for (const s of [-1, 1]) {
    const o = new Gradnik();
    for (const y of [0.42, 0.86]) o.dodaj(uvSkatla(zaobljena(0.62, 0.035, 0.17, 0.014, 1), 1), { barva: P.les, snov: 'les', na: [0, y, 0.06] });
    posoda(o, [-0.2, 0.438, 0.07], P.turkizna, 1.15); posoda(o, [0.01, 0.438, 0.07], P.koralna, 1); rastlina(o, [0.2, 0.438, 0.07], 1);
    rastlina(o, [-0.17, 0.878, 0.07], 1.1); posoda(o, [0.05, 0.878, 0.07], P.rumena, 1.1); posoda(o, [0.22, 0.878, 0.07], P.turkizna, 0.8);
    const f = s * 1.33, [x, , z] = naKrogu(f, R - 0.09, 0); g.vkljuci(o, [x, 0, z], [0, -f, 0]);
  }
  /* zavesa zapira prostor za igralcem */
  g.dodaj(stena(FZ - 0.08, 2 * Math.PI - FZ + 0.08, TLA + 0.01, STROP, R - 0.1, 190, 2, (f, v) => 0.05 * Math.cos(f * 46) * (1.15 - v * 0.4)), {
    barva: (x, _y, z, _a1, _b1, _c1, c) => { const f = Math.atan2(x, SR - z), k = 0.5 + 0.5 * Math.cos(f * 46); c.set(Math.floor(((f + 9) * 46) / (Math.PI * 4)) % 2 ? P.koralna : 0xfff0d4); c.multiplyScalar(1 - 0.24 * k); },
  });
  /* platnena streha */
  const STR = 56, streha = vrtenina([[R + 0.12, STROP - 0.03], [R * 0.72, STROP + 0.3], [R * 0.36, STROP + 0.62], [0.02, STROP + 0.95]], STR * 2).toNonIndexed();
  { const ps = streha.getAttribute('position'); for (let i = 0; i < ps.count; i += 3) { const x = ps.getX(i + 1), y = ps.getY(i + 1), z = ps.getZ(i + 1); ps.setXYZ(i + 1, ps.getX(i + 2), ps.getY(i + 2), ps.getZ(i + 2)); ps.setXYZ(i + 2, x, y, z); } streha.computeVertexNormals(); }
  { let k = 0; const ps = streha.getAttribute('position'); g.dodaj(streha, { na: [0, 0, SR], barva: (_x, _y, _z, _a1, _b1, _c1, c) => {
    const t = Math.floor(k++ / 3) * 3, mx = (ps.getX(t) + ps.getX(t + 1) + ps.getX(t + 2)) / 3, mz = (ps.getZ(t) + ps.getZ(t + 1) + ps.getZ(t + 2)) / 3;
    c.set(Math.floor(((Math.atan2(mx, mz) + Math.PI) / (2 * Math.PI)) * 28) % 2 ? 0xf5775f : 0xfff1d8);
  } }); }
  // resice ob robu strehe
  for (let i = 0; i < 56; i++) { const f = ((i + 0.5) / 56) * Math.PI * 2, [x, y, z] = naKrogu(f, R - 0.2, STROP - 0.02); g.dodaj(new CircleGeometry(0.127, 12), { barva: i % 2 ? 0xf5775f : 0xfff1d8, na: [x, y, z], kot: [0, -f, 0] }); }
  /* zastavice in lučke na vrvici */
  const vrvica = (f0: number, f1: number, y: number, poves: number, r: number, n: number, lucke: boolean): void => {
    const t = (u: number): V3 => naKrogu(f0 + (f1 - f0) * u, r, y - poves * 4 * u * (1 - u));
    g.dodaj(cev(Array.from({ length: 13 }, (_, i) => t(i / 12)), 0.006, 14, 4), { barva: P.lesTemen });
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, [x, yy, z] = t(u), f = f0 + (f1 - f0) * u;
      if (lucke) g.dodaj(krogla(0.026, 8, 6), { barva: 0xffe08a, snov: 'sij', na: [x, yy - 0.035, z], merilo: [1, 1.25, 1] }).dodaj(valj(0.012, 0.014, 0.022, 6), { barva: P.turkiznaTemna, na: [x, yy - 0.006, z] });
      else {
        const s = new Shape(); s.moveTo(-0.075, 0); s.lineTo(0.075, 0); s.lineTo(0, -0.15);
        g.dodaj(new ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }), { barva: [P.koralna, P.rumena, P.turkizna, 0xfff6e4][i % 4]!, na: [x, yy, z], kot: [0, -f, 0] });
      }
    }
  };
  vrvica(-0.62, 0.0, 1.5, 0.17, 1.85, 7, false); vrvica(0.0, 0.62, 1.5, 0.17, 1.85, 7, false); vrvica(-1.35, -0.62, 1.5, 0.17, 1.85, 8, false); vrvica(0.62, 1.35, 1.5, 0.17, 1.85, 8, false);
  vrvica(-1.4, 0, 1.68, 0.12, 2.0, 11, true); vrvica(0, 1.4, 1.68, 0.12, 2.0, 11, true);
  const koren = new Group(); koren.name = 'oder';
  const m = miza.zgradi('oder:miza'), s = g.zgradi('oder:prostor');
  s.traverse((o) => { if (o instanceof Mesh) { o.castShadow = false; } });
  koren.add(m, s);
  return koren;
}
