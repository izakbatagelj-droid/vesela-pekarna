import type { BarvaKreme, OrodjeId } from '../../core/tipi';
import { naj, sum } from './skupno';
import { BARVE_KREME, posipZrno } from './torta';
import { gl, mat, me, nakljucje, type FBarva, type Model, type V3, type Zmes } from './zmes';

const TU = 0x3f9a8c, KO = 0xef7565, RU = 0xffcf45, KREM = 0xfbeed6;
const kov: FBarva = (c) => { c.je(0xc9c6c1, 2); };
const les: FBarva = (c, x, y, z) => { c.je(0xcf9254, 0.32).v(0x9a5f2e, gl(0.45, 0.8, sum(x * 5, y * 5, z * 0.7, 60)) * 0.45); };
const barva = (hex: number, lesk = 0.55): FBarva => (c) => { c.je(hex, lesk); };
/** Vrtenina okoli osi orodja: profil [polmer, z] od zadaj (+z) proti konici (-z). */
function os(h: Zmes, y: number, pr: readonly (readonly [number, number])[], nu: number, b: FBarva, o: { gladko?: number; rob?: (a: number, r: number, z: number) => number; sx?: number } = {}): void {
  h.vrt(pr.map(([r, z]) => [r, -z] as const), nu, b, { gladko: o.gladko, rob: o.rob, m: mat([0, y, 0], [-Math.PI / 2, 0, 0], [o.sx ?? 1, 1, 1]) });
}
const rocaj = (h: Zmes, y: number, z0: number, z1: number, r: number, b: FBarva): void => os(h, y, [[0, z1], [r * 0.75, z1 - 0.002], [r * 1.12, z1 - 0.012], [r * 0.95, me(z1, z0, 0.5)], [r * 0.85, z0 + 0.008], [r * 0.7, z0], [0, z0]], 12, b, { gladko: 2 });

const Y: Record<OrodjeId, number> = { valjar: 0.027, noz: 0.0085, strgalo: 0.0105, modelcek: 0, brizga: 0.0185, sito: 0.012, soljenka: 0.027, lopatka: 0.0085, zlica: 0.0065, kremavrecka: 0.034, posipalnik: 0.028 };
const KONICE: Record<OrodjeId, V3> = {
  valjar: [0, 0, 0], noz: [0, Y.noz, -0.17], strgalo: [0, 0.006, -0.098], modelcek: [0, 0, 0], brizga: [0, Y.brizga, -0.128], sito: [0, 0.004, -0.092],
  soljenka: [0, Y.soljenka, -0.062], lopatka: [0, 0.003, -0.175], zlica: [0, 0.004, -0.118], kremavrecka: [0, Y.kremavrecka, -0.128], posipalnik: [0, Y.posipalnik, -0.066],
};
export const konica = (id: OrodjeId): [number, number, number] => [...KONICE[id]] as [number, number, number];

const MODELI: Record<OrodjeId, (m: Model, b: BarvaKreme) => void> = {
  valjar: ({ h }) => {
    const y = Y.valjar; os(h, y, [[0, 0.112], [0.0235, 0.112], [0.0265, 0.108], [0.027, 0.09], [0.027, -0.09], [0.0265, -0.108], [0.0235, -0.112], [0, -0.112]], 26, les);
    for (const s of [0, Math.PI]) h.vrt([[0.012, 0.111], [0.009, 0.114], [0.0085, 0.125], [0.013, 0.145], [0.0145, 0.16], [0.0095, 0.17], [0, 0.172]], 14, (c, x, yy, z, a, b, cc, u, v) => { les(c, x, yy, z, a, b, cc, u, v); c.senca(0.1); }, { gladko: 2, m: mat([0, y, 0], [-Math.PI / 2 + s, 0, 0]) });
  },
  noz: ({ h }) => {
    const y = Y.noz; rocaj(h, y, -0.046, 0.055, 0.0095, barva(TU));
    h.vrt([[0.0098, 0.0], [0.0105, 0.002], [0.0105, 0.006], [0.0098, 0.008]], 12, barva(RU), { m: mat([0, y, -0.044], [-Math.PI / 2, 0, 0]) });
    // rezilo leži v navpični ravnini, ostrina spodaj
    h.ploskev(12, 10, (u, v, p) => { const a = u * Math.PI * 2, t = v, z = me(-0.05, -0.17, t), vis = 0.0125 * Math.pow(naj(0, 1 - Math.pow(t, 5)), 0.6) * (v === 1 ? 0 : 1), c = Math.cos(a), s = Math.sin(a); p.set(Math.sign(s) * Math.pow(Math.abs(s), 1.3) * 0.0014 * (v === 1 ? 0 : 1), y + me(0.001, 0.0, t) + c * vis * 0.62 + vis * 0.12, z); }, kov, { zu: true, obrni: true });
  },
  strgalo: ({ h }) => {
    h.cev((v, p) => p.set(me(-0.057, 0.057, v), Y.strgalo, 0), 8, (v) => 0.0105 * (1 + 0.06 * Math.sin(v * Math.PI)), 14, les, { kapa: 0.05 });
    h.krogla(0.054, 0.0013, 0.046, 16, 6, kov, { e: 10, m: mat([0, 0.0085, -0.052], [-0.05, 0, 0]) });
  },
  modelcek: ({ h }) => {
    h.vrt([[0.0452, 0.0002], [0.0452, 0.0235], [0.0475, 0.0245], [0.0475, 0.0265], [0.0438, 0.0265], [0.0442, 0.0235], [0.0444, 0.0002], [0.0452, 0.0002]], 36, kov);
    h.cev((v, p) => { const a = v * Math.PI; p.set(Math.cos(a) * 0.044, 0.025 + Math.sin(a) * 0.026, 0); }, 14, 0.0048, 9, barva(KO), { navzgor: [0, 0, 1], sirina: 1.5 });
  },
  brizga: (m) => {
    const { h } = m, y = Y.brizga, M = mat([0, y, 0], [-Math.PI / 2, 0, 0]);
    m.s.vrt([[0.0172, -0.028], [0.0172, 0.066]], 22, 0xc3dbe0, { m: M });
    h.vrt([[0, -0.012], [0.0158, -0.012], [0.0158, 0.065], [0, 0.066]], 20, (c, x, yy, z) => { c.je(0xb5142e, 0.8).v(0x7b0b1e, sum(x, yy, z, 90) * 0.5); c.prah = -0.2; }, { m: M });
    h.vrt([[0.017, 0.064], [0.0185, 0.066], [0.0185, 0.071], [0.012, 0.079], [0.0058, 0.086], [0.0042, 0.128], [0.0028, 0.128], [0, 0.124]], 18, kov, { m: M });
    h.vrt([[0, -0.034], [0.021, -0.034], [0.0225, -0.031], [0.0225, -0.027], [0.021, -0.024], [0, -0.024]], 20, barva(TU), { m: M }); h.vrt([[0.0145, -0.018], [0.0162, -0.016], [0.0162, -0.012]], 18, barva(KREM), { m: M });
    h.vrt([[0.0045, -0.066], [0.0045, -0.012]], 10, barva(KREM), { m: M }); h.vrt([[0, -0.075], [0.014, -0.0745], [0.0165, -0.071], [0.0155, -0.067], [0, -0.066]], 18, barva(KO), { m: M });
  },
  sito: ({ h }) => {
    rocaj(h, Y.sito, -0.036, 0.06, 0.0095, barva(TU)); const M = mat([0, 0, -0.092]), r = 0.052;
    h.vrt([[r - 0.003, 0.014], [r, 0.0145], [r + 0.0012, 0.0195], [r, 0.0245], [r - 0.0032, 0.0245], [r - 0.0032, 0.014]], 32, barva(TU), { m: M });
    h.vrt([[0, 0.0], [r * 0.45, 0.002], [r * 0.78, 0.0075], [r - 0.003, 0.0155]], 32, (c, x, _y, z) => { const g = (Math.floor(x * 260) + Math.floor(z * 260)) & 1; c.je(0xd9d6d0, 2).senca(g * 0.3); }, { m: M, dvojna: true });
    h.hleb({ rx: r * 0.82, rz: r * 0.82, H: 0.026, y: 0.0065, ep: 1.8, nu: 26, nv: 12, m: M, def: (p) => { if (p.y > 0.013) p.y *= 1 + (sum(p.x, 0, p.z, 50) - 0.5) * 0.35; } }, (c, x, y, z) => c.je(0xfffdf8, 0).senca(sum(x, y, z, 200) * 0.06));
  },
  soljenka: (m) => {
    const { h } = m, M = mat([0, Y.soljenka, 0], [-Math.PI / 2, 0, 0]);
    m.s.vrt([[0, -0.0445], [0.0235, -0.0445], [0.0262, -0.041], [0.025, 0.0], [0.0205, 0.028]], 24, 0xb4d6de, { m: M }); h.vrt([[0, -0.0455], [0.0235, -0.0455], [0.025, -0.0435], [0, -0.0425]], 22, (c) => c.je(0xcfe4ea, 0.95), { m: M });
    h.vrt([[0, -0.042], [0.0228, -0.0415], [0.0243, -0.037], [0.0232, 0.0], [0.0208, 0.0235], [0, 0.025]], 22, (c, x, y, z) => c.je(0xffffff, 0).senca(sum(x, y, z, 260) * 0.1), { m: M });
    h.vrt([[0.0205, 0.025], [0.0245, 0.027], [0.0255, 0.036], [0.0235, 0.049], [0.0145, 0.0595], [0, 0.062]], 24, barva(KO, 0.6), { gladko: 2, m: M });
    for (let i = 0; i < 7; i++) { const a = i * 1.047, R = i ? 0.0115 : 0; h.krogla(0.002, 0.0009, 0.002, 6, 3, 0x7c2d22, { m: mat([Math.sin(a) * R, i ? 0.0604 : 0.0621, Math.cos(a) * R]).premultiply(M) }); }
  },
  lopatka: ({ h }) => {
    rocaj(h, Y.lopatka, -0.028, 0.075, 0.0095, barva(KO)); h.cev((v, p) => p.set(0, me(Y.lopatka, 0.0032, gl(0.3, 1, v)), me(-0.026, -0.098, v)), 10, 0.0032, 8, kov, { sirina: 1.5 });
    h.ploskev(16, 8, (u, v, p) => { const a = u * Math.PI * 2, z = me(-0.092, -0.175, v), w = me(0.0215, 0.0345, gl(0, 0.75, v)) * (v === 0 || v === 1 ? 0.96 : 1), k = v === 0 || v === 1 ? 0 : 1; p.set(Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.35) * w, 0.0022 + Math.cos(a) * 0.0011 * (k || 0.1), z); }, (c, x, _y, z, _a, ny) => { c.je(0xc9c6c1, 2); const r = z < -0.112 && z > -0.162 && Math.abs((((x + 0.0065) / 0.013) % 1 + 1) % 1 - 0.5) < 0.2 && Math.abs(x) < 0.024; if (r && Math.abs(ny) > 0.5) c.senca(0.3); }, { zu: true });
  },
  zlica: ({ h }) => {
    h.cev((v, p) => p.set(0, Y.zlica + Math.sin(v * Math.PI) * 0.002 - v * 0.002, me(0.062, -0.082, v)), 12, (v) => me(0.0052, 0.0026, gl(0, 0.75, v)), 9, kov, { kapa: 0.05, sirina: 1.35 });
    h.vrt([[0, 0], [0.5, 0.0012], [0.86, 0.0045], [1, 0.0078], [0.95, 0.0082], [0.8, 0.0056], [0.45, 0.0026], [0, 0.0016]].map(([r, y]) => [r! * 0.0165, y!] as const), 22, kov, { m: mat([0, 0, -0.098], [0, 0, 0], [1, 1, 1.32]) });
  },
  kremavrecka: ({ h }, b) => {
    const y = Y.kremavrecka, M = mat([0, y, 0], [-Math.PI / 2, 0, 0]), hex = BARVE_KREME[b], cunja = b === 'vanilija' ? 0xfbe6bd : b === 'roza' ? 0xf8b3c1 : 0x9a6243;
    h.vrt([[0.0165, 0.078], [0.0158, 0.084], [0.0078, 0.122], [0.0072, 0.1265], [0.0052, 0.1265], [0, 0.121]], 20, kov, { m: M, rob: (a, r, yy) => (yy > 0.12 ? 1 + 0.16 * Math.cos(a * 5) : 1) });
    h.vrt([[0, 0.1225], [0.0046, 0.1235], [0.0028, 0.128], [0, 0.1305]], 10, barva(hex, 0.4), { m: M });
    h.vrt([[0.0125, -0.043], [0.027, -0.026], [0.0338, 0.002], [0.0315, 0.03], [0.0225, 0.067], [0.0186, 0.079], [0.0155, 0.0815]], 26, (c, _x, _y, _z, _a, _b, _c, u, v) => { c.je(cunja, 0.12).senca(0.1 * (0.5 - 0.5 * Math.cos(u * Math.PI * 14)) * gl(0.5, 0, v)); }, { gladko: 3, m: M, rob: (a, _r, yy) => 1 + 0.07 * Math.cos(a * 7) * gl(-0.005, -0.043, yy) });
    h.vrt([[0.012, -0.0515], [0.0152, -0.0495], [0.0158, -0.046], [0.0152, -0.0425], [0.012, -0.0405]], 20, barva(TU, 0.6), { m: M });
    h.vrt([[0, -0.066], [0.018, -0.074], [0.0275, -0.0785], [0.0265, -0.0745], [0.0185, -0.062], [0.012, -0.05]], 28, (c, _x, _y, _z, _a, _b, _c, u) => { c.je(cunja, 0.12).senca(0.14 * (0.5 - 0.5 * Math.cos(u * Math.PI * 14))); }, { gladko: 2, m: M, rob: (a, r) => 1 + 0.17 * Math.cos(a * 7) * gl(0.012, 0.024, r) });
  },
  posipalnik: (m) => {
    const { h } = m, M = mat([0, Y.posipalnik, 0], [-Math.PI / 2, 0, 0]);
    m.s.vrt([[0.0262, -0.046], [0.0268, 0.034]], 24, 0xc3dbe0, { m: M }); h.vrt([[0, -0.0505], [0.0255, -0.0505], [0.0278, -0.048], [0.0278, -0.041], [0.0258, -0.04], [0, -0.04]], 24, barva(TU, 0.6), { m: M });
    h.vrt([[0, -0.0395], [0.0238, -0.0395], [0.0238, 0.014], [0, 0.016]], 20, barva(0xf7c6cf, 0.3), { m: M });
    const r = nakljucje(2); for (let i = 0; i < 74; i++) { const a = r() * 6.283, z = me(-0.034, 0.014, r()), K = mat([Math.sin(a) * 0.0238, z, Math.cos(a) * 0.0238], [0, a, 0]).premultiply(M); posipZrno(h, [0, 0, 0], [0, 0, 0], i, 0.0014, 0.0068, mat([0, 0, 0], [Math.PI / 2 * 0, 0, r() * 3]).premultiply(K)); }
    h.vrt([[0.0262, 0.031], [0.0282, 0.033], [0.0285, 0.046], [0.0255, 0.056], [0.0165, 0.0635], [0, 0.066]], 24, barva(RU, 0.6), { gladko: 2, m: M });
    for (let i = 0; i < 6; i++) { const a = i * 1.257, R = i ? 0.013 : 0; h.krogla(0.0028, 0.001, 0.0028, 7, 3, 0x8c5a10, { m: mat([Math.sin(a) * R, i ? 0.0645 : 0.0661, Math.cos(a) * R]).premultiply(M) }); }
  },
};
export const orodjeModel = (m: Model, id: OrodjeId, b: BarvaKreme): void => MODELI[id](m, b);
