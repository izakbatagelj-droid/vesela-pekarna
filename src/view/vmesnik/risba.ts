import { BESEDILNA, NASLOVNA } from '../kit/pisave';
import { imaIkono, narisiIkono } from './ikone';

/**
 * Pomočniki za risanje na plošče. Enota »pika« je 1 mm na plošči, zato so velikosti pisave enake
 * na vseh ploščah: velika črka meri približno 0,62 velikosti (pisava 20 → črka 12,4 mm).
 */
export type Platno = CanvasRenderingContext2D;
export type Ikone = Map<string, HTMLCanvasElement>;

export interface Gumb {
  id: string; x: number; y: number; w: number; h: number; onemogocen?: boolean;
  /** Polmer kota za poudarek (privzeto 18). */
  r?: number;
  /** Barva obrobe ob poudarku. */
  poudarek?: number;
}
export type DodajGumb = (g: Gumb) => void;

export const BARVE = {
  besedilo: '#07383A', drugotno: '#3F6260', vanilija: '#FFF0D4', kartica: '#FFFAEF', rob: '#E8D2AA', turkizna: '#338D81', turkiznaTemna: '#1F6A63',
  koralna: '#F36D54', koralnaTemna: '#C9452F', rumena: '#FFD348', rumenaTemna: '#D99A12', siva: '#D9D3C6', sivaTemna: '#B5AE9F', sivoBesedilo: '#5C6663',
  bledoRumena: '#FFE9A3', bledoTurkizna: '#DDEFE6', bledoKoralna: '#FDDDD0', zelena: '#2F7F33',
} as const;

/** Vrstni red velikosti pisave v pikah (mm). */
export const VEL = { naslov: 46, podnaslov: 30, besedilo: 24, drobno: 20 } as const;

/** Caprasimo nima črk č in ž (ima le š), zato se takšno besedilo v celoti izpiše z Baloo 2. */
const zaNaslovno = (s: string, on?: boolean): boolean => !!on && !/[čćđžČĆĐŽ]/.test(s);
export const nastaviPisavo = (c: Platno, vel: number, naslovna = false): void => {
  c.font = naslovna ? `400 ${vel}px "${NASLOVNA}", "${BESEDILNA}"` : `800 ${vel}px "${BESEDILNA}", sans-serif`;
};

export function zaobljen(c: Platno, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

/** Kratke predloge in števila drži skupaj z naslednjo besedo. */
export const vezi = (s: string): string => s.replace(/(^|[\s(»])([vszkhoaiVSZKHOAI]|\d+[.×]?) (?=\S)/g, '$1$2\u00a0');

export interface SlogBesedila {
  vel?: number; min?: number; barva?: string; naslovna?: boolean;
  poravnava?: 'levo' | 'sredina' | 'desno';
}

const okrajsaj = (c: Platno, s: string, w: number): string => {
  if (c.measureText(s).width <= w) return s;
  let q = s; while (q.length > 1 && c.measureText(q + '…').width > w) q = q.slice(0, -1);
  return q.trimEnd() + '…';
};

/** Ena vrstica; `y` je sredina velikih črk. Po potrebi se zmanjša do `min`, nato okrajša. Vrne širino. */
export function vrstica(c: Platno, s: string, x: number, y: number, sirina: number, o: SlogBesedila = {}): number {
  let vel = o.vel ?? VEL.besedilo; const min = Math.min(vel, o.min ?? VEL.drobno - 2), nasl = zaNaslovno(s, o.naslovna);
  nastaviPisavo(c, vel, nasl);
  const w = c.measureText(s).width;
  if (w > sirina) { vel = Math.max(min, Math.floor((vel * sirina / w) * 2) / 2); nastaviPisavo(c, vel, nasl); }
  const t = okrajsaj(c, s, sirina);
  c.fillStyle = o.barva ?? BARVE.besedilo; c.textBaseline = 'alphabetic';
  c.textAlign = o.poravnava === 'sredina' ? 'center' : o.poravnava === 'desno' ? 'right' : 'left';
  c.fillText(t, x, y + vel * (nasl ? 0.35 : 0.31));
  return c.measureText(t).width;
}

function prelomi(c: Platno, s: string, w: number): string[] {
  const ven: string[] = [];
  for (const del of vezi(s).split('\n')) {
    let v = '';
    for (const b of del.split(' ')) {
      const n = v ? `${v} ${b}` : b;
      if (v && c.measureText(n).width > w) { ven.push(v); v = b; } else v = n;
    }
    ven.push(v);
  }
  return ven;
}

/** Besedilo s prelomom v polju. Zmanjša se, dokler ne gre v polje; nikoli ne uide iz njega. Vrne porabljeno višino. */
export function odstavek(c: Platno, s: string, x: number, y: number, w: number, h: number,
  o: SlogBesedila & { navpicno?: 'zgoraj' | 'sredina'; razmik?: number } = {}): number {
  let vel = o.vel ?? VEL.besedilo; const min = Math.min(vel, o.min ?? VEL.drobno - 2), k = o.razmik ?? 1.16;
  let vr: string[];
  for (;;) {
    nastaviPisavo(c, vel, zaNaslovno(s, o.naslovna)); vr = prelomi(c, s, w);
    const siroko = vr.some((v) => c.measureText(v).width > w);
    if ((!siroko && vr.length * vel * k <= h + vel * 0.2) || vel <= min) break;
    vel = Math.max(min, vel - 1);
  }
  const najvec = Math.max(1, Math.floor((h + vel * 0.2) / (vel * k)));
  if (vr.length > najvec) { vr = vr.slice(0, najvec); vr[najvec - 1] += '…'; }
  c.fillStyle = o.barva ?? BARVE.besedilo; c.textBaseline = 'alphabetic';
  c.textAlign = o.poravnava === 'sredina' ? 'center' : o.poravnava === 'desno' ? 'right' : 'left';
  const X = o.poravnava === 'sredina' ? x + w / 2 : o.poravnava === 'desno' ? x + w : x;
  const vis = vr.length * vel * k, y0 = o.navpicno === 'sredina' ? y + (h - vis) / 2 : y;
  vr.forEach((v, i) => c.fillText(okrajsaj(c, v, w), X, y0 + vel * k * (i + 0.5) + vel * 0.31));
  return vis;
}

/** Predmet, sestavina ali znak vmesnika; če risbe ni, nevtralen krog z začetnico. */
export function slika(c: Platno, ikone: Ikone, id: string, x: number, y: number, vel: number, ime = id): void {
  const p = ikone.get(id);
  if (p) {
    const m = Math.max(p.width, p.height), w = (p.width / m) * vel, h = (p.height / m) * vel;
    c.imageSmoothingQuality = 'high'; c.drawImage(p, x - w / 2, y - h / 2, w, h); return;
  }
  if (imaIkono(id)) { narisiIkono(c, id, x, y, vel); return; }
  c.beginPath(); c.arc(x, y, vel * 0.44, 0, 7); c.fillStyle = BARVE.bledoRumena; c.fill();
  c.lineWidth = Math.max(2, vel * 0.05); c.strokeStyle = BARVE.rumenaTemna; c.stroke();
  vrstica(c, (ime[0] ?? '?').toLocaleUpperCase('sl'), x, y, vel, { vel: vel * 0.5, min: 8, poravnava: 'sredina' });
}

export function kartica(c: Platno, x: number, y: number, w: number, h: number, o: { barva?: string; rob?: string | null; r?: number; debelina?: number } = {}): void {
  zaobljen(c, x, y, w, h, o.r ?? 20); c.fillStyle = o.barva ?? BARVE.kartica; c.fill();
  if (o.rob !== null) { c.lineWidth = o.debelina ?? 2.5; c.strokeStyle = o.rob ?? BARVE.rob; c.stroke(); }
}

export type VrstaGumba = 'glavni' | 'pomozni' | 'nevaren' | 'miren';
const VIDEZ: Record<VrstaGumba | 'siv', { zg: string; sp: string; rob: string; b: string; poudarek: number }> = {
  glavni: { zg: '#FFE27A', sp: '#FFC92E', rob: '#D9950F', b: BARVE.besedilo, poudarek: 0x1f6a63 },
  pomozni: { zg: '#3F9C8F', sp: '#2B7D72', rob: '#175650', b: '#FFFFFF', poudarek: 0xffb400 },
  nevaren: { zg: '#E9694F', sp: '#D0492F', rob: '#96301C', b: '#FFFFFF', poudarek: 0xffb400 },
  miren: { zg: '#FFFDF6', sp: '#FFF3DA', rob: '#DDBF8C', b: BARVE.besedilo, poudarek: 0x338d81 },
  siv: { zg: '#E4DED2', sp: '#D9D3C6', rob: '#B5AE9F', b: BARVE.sivoBesedilo, poudarek: 0xb5ae9f },
};

export interface OpisGumba {
  id: string; x: number; y: number; w: number; h: number; napis?: string; vrsta?: VrstaGumba;
  /** ID ikone (vektorske ali iz zemljevida). */
  ikona?: string; ikonaDesno?: boolean;
  podnapis?: string; onemogocen?: boolean; vel?: number; r?: number;
  /** Trenutno izbrana možnost (rumena obroba in kljukica). */
  izbran?: boolean;
}

/** Tipka z debelejšim spodnjim robom. Vsebina se sama prilagodi širini. */
export function gumb(c: Platno, dodaj: DodajGumb, g: OpisGumba, ikone: Ikone = new Map()): void {
  const v = VIDEZ[g.onemogocen ? 'siv' : g.vrsta ?? 'pomozni'], { x, y, w, h } = g, r = Math.min(g.r ?? 22, h / 2), rob = Math.max(5, Math.min(9, h * 0.1));
  c.save();
  c.shadowColor = 'rgba(90,50,10,.22)'; c.shadowBlur = 10; c.shadowOffsetY = 6;
  zaobljen(c, x, y, w, h, r); c.fillStyle = v.rob; c.fill(); c.restore();
  const hh = h - rob, pr = c.createLinearGradient(0, y, 0, y + hh); pr.addColorStop(0, v.zg); pr.addColorStop(0.55, v.sp); pr.addColorStop(1, v.sp);
  zaobljen(c, x, y, w, hh, r); c.fillStyle = pr; c.fill();
  zaobljen(c, x + 3.5, y + 3, w - 7, hh - 6, r - 3); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.stroke();
  if (g.izbran) { zaobljen(c, x + 1.5, y + 1.5, w - 3, h - 3, r); c.strokeStyle = BARVE.turkiznaTemna; c.lineWidth = 6; c.stroke(); }
  const vel = g.vel ?? Math.min(34, Math.max(22, h * 0.36)), cy = y + hh / 2;
  if (!g.napis) { if (g.ikona) enaIkona(c, ikone, g.ikona, x + w / 2, cy, Math.min(w, hh) * 0.62, v.b); }
  else {
    const iv = g.ikona ? Math.min(hh * 0.62, vel * 1.7) : 0, raz = g.ikona ? 12 : 0, rob2 = Math.min(22, w * 0.08);
    const prostor = w - 2 * rob2 - iv - raz;
    nastaviPisavo(c, vel); let tw = Math.min(prostor, c.measureText(g.napis).width);
    if (g.podnapis) { nastaviPisavo(c, VEL.drobno); tw = Math.max(tw, Math.min(prostor, c.measureText(g.podnapis).width)); }
    const x0 = x + (w - tw - iv - raz) / 2, tx = g.ikonaDesno ? x0 : x0 + iv + raz;
    if (g.ikona) enaIkona(c, ikone, g.ikona, g.ikonaDesno ? x0 + tw + raz + iv / 2 : x0 + iv / 2, cy, iv, v.b);
    if (g.podnapis) {
      vrstica(c, g.napis, tx, cy - VEL.drobno * 0.58, prostor + 1, { vel, barva: v.b });
      vrstica(c, g.podnapis, tx, cy + vel * 0.62, prostor + 1, { vel: VEL.drobno, barva: v.b });
    } else vrstica(c, g.napis, tx, cy, prostor + 1, { vel, barva: v.b });
  }
  dodaj({ id: g.id, x, y, w, h, r, poudarek: v.poudarek, ...(g.onemogocen ? { onemogocen: true } : {}) });
}
function enaIkona(c: Platno, ikone: Ikone, id: string, x: number, y: number, vel: number, barva: string): void {
  if (!ikone.has(id) && imaIkono(id)) narisiIkono(c, id, x, y, vel, barva); else slika(c, ikone, id, x, y, vel);
}

/** Okrogla tipka z enobarvnim znakom. (x, y) je središče. */
export function okrogla(c: Platno, dodaj: DodajGumb, id: string, x: number, y: number, premer: number, ikona: string, vrsta: VrstaGumba = 'pomozni', onemogocen = false): void {
  gumb(c, dodaj, { id, x: x - premer / 2, y: y - premer / 2, w: premer, h: premer, ikona, vrsta, r: premer / 2, onemogocen });
}

/** Naslov zaslona s tipko nazaj (levo) in/ali zapri (desno). `x..w` je notranje polje plošče. */
export function glava(c: Platno, dodaj: DodajGumb, w: number, naslov: string, o: { nazaj?: boolean; zapri?: boolean; kovanci?: number; ikona?: string; rob?: number } = {}): void {
  const m = o.rob ?? 46, y = m + 32; let L = m, D = w - m;
  if (o.nazaj) { okrogla(c, dodaj, 'nazaj', m + 32, y, 64, 'levo'); L += 82; }
  if (o.zapri) { okrogla(c, dodaj, 'zapri', w - m - 32, y, 64, 'kriz', 'nevaren'); D -= 82; }
  if (o.kovanci !== undefined) { const kw = kovanci(c, o.kovanci, D, y, 30, true); D -= kw + 16; }
  const s = Math.min(w / 2 - L, D - w / 2), sredina = s > 150;
  const X = sredina ? w / 2 : (L + D) / 2, W = sredina ? 2 * s : D - L, iv = o.ikona ? 56 : 0;
  nastaviPisavo(c, VEL.naslov); const tw = Math.min(W - iv, c.measureText(naslov).width);
  if (o.ikona) narisiIkono(c, o.ikona, X - tw / 2 - 8, y, 50, BARVE.turkizna);
  vrstica(c, naslov, X + iv / 2, y, W - iv, { vel: VEL.naslov, poravnava: 'sredina' });
}

/** Kovanec in znesek. Pri `desno` je x desni rob. Vrne širino. */
export function kovanci(c: Platno, n: number | string, x: number, y: number, vel: number, desno = false): number {
  nastaviPisavo(c, vel); const s = typeof n === 'number' ? n.toLocaleString('sl-SI') : n, w = c.measureText(s).width, iv = vel * 1.25, sk = iv + vel * 0.3 + w, x0 = desno ? x - sk : x;
  narisiIkono(c, 'kovanec', x0 + iv / 2, y, iv); vrstica(c, s, x0 + iv + vel * 0.3, y, w + 2, { vel });
  return sk;
}

/** Zvezdice v vrsti s središčem v (x, y). */
export function zvezdice(c: Platno, n: number, od: number, x: number, y: number, vel: number, razmik = vel * 1.08): void {
  for (let i = 0; i < od; i++) narisiIkono(c, i < n ? 'zvezda' : 'zvezdaPrazna', x + (i - (od - 1) / 2) * razmik, y, vel);
}

export function trak(c: Platno, x: number, y: number, w: number, h: number, delez: number, barva: string = BARVE.turkizna): void {
  const d = Math.max(0, Math.min(1, delez));
  zaobljen(c, x, y, w, h, h / 2); c.fillStyle = '#EBDCBD'; c.fill();
  if (d > 0) { zaobljen(c, x, y, Math.max(h, w * d), h, h / 2); c.fillStyle = barva; c.fill(); zaobljen(c, x + h * 0.3, y + h * 0.18, Math.max(h * 0.4, w * d - h * 0.6), h * 0.24, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); }
  zaobljen(c, x, y, w, h, h / 2); c.strokeStyle = BARVE.besedilo; c.globalAlpha = 0.55; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
}

/** Ikona levo, besedilo desno, navpično poravnano na sredino polja. */
export function vrsticaZIkono(c: Platno, ikone: Ikone, ikona: string, s: string, x: number, y: number, w: number, h: number, o: SlogBesedila & { ikonaVel?: number } = {}): void {
  const iv = o.ikonaVel ?? Math.min(h, 54);
  slika(c, ikone, ikona, x + iv / 2, y + h / 2, iv);
  odstavek(c, s, x + iv + 14, y, w - iv - 14, h, { ...o, navpicno: 'sredina' });
}

/** Koralni lističi ob naslovu, kot v knjigi. (x, y) je točka, iz katere žarijo; privzeto v levo. */
export function listici(c: Platno, x: number, y: number, vel: number, zrcalno = false): void {
  c.save(); c.translate(x, y); c.scale((zrcalno ? -vel : vel) * 1.5, vel * 1.5); c.fillStyle = BARVE.koralna;
  for (const f of [-2.2, -3.14, -4.08]) {
    c.save(); c.rotate(f); c.beginPath(); c.moveTo(0.02, 0); c.bezierCurveTo(0.2, -0.24, 0.62, -0.22, 0.62, 0); c.bezierCurveTo(0.62, 0.22, 0.2, 0.24, 0.02, 0); c.fill(); c.restore();
  }
  c.restore();
}

/** Znacka: majhen zaobljen napis. Vrne širino. */
export function znacka(c: Platno, s: string, x: number, y: number, o: { barva?: string; besedilo?: string; vel?: number; sredina?: boolean; najvec?: number } = {}): number {
  const vel = o.vel ?? VEL.drobno; nastaviPisavo(c, vel); const w = Math.min(o.najvec ?? 1e4, c.measureText(s).width + vel * 1.4), h = vel * 1.65, x0 = o.sredina ? x - w / 2 : x;
  zaobljen(c, x0, y - h / 2, w, h, h / 2); c.fillStyle = o.barva ?? BARVE.turkiznaTemna; c.fill();
  vrstica(c, s, x0 + w / 2, y, w - vel, { vel, poravnava: 'sredina', barva: o.besedilo ?? '#FFFFFF' });
  return w;
}

/** Listanje: ‹ 1/3 ›. ID-ja 'prejsnja' in 'naslednja'. */
export function listanje(c: Platno, dodaj: DodajGumb, x: number, y: number, stran: number, strani: number): void {
  if (strani < 2) return;
  okrogla(c, dodaj, 'prejsnja', x - 86, y, 60, 'levo', 'pomozni', stran <= 0);
  okrogla(c, dodaj, 'naslednja', x + 86, y, 60, 'desno', 'pomozni', stran >= strani - 1);
  vrstica(c, `${stran + 1} / ${strani}`, x, y, 100, { vel: 26, poravnava: 'sredina' });
}

export interface Potrditev { naslov: string; besedilo: string; da: string; ne: string; nevarno?: boolean }
/** Okno čez zaslon. ID-ja 'potrdi' in 'preklici'. Spodnji gumbi takrat ne smejo biti prijavljeni. */
export function potrditev(c: Platno, dodaj: DodajGumb, w: number, h: number, m: Potrditev): void {
  c.fillStyle = 'rgba(7,56,58,.55)'; c.fillRect(0, 0, w, h);
  const W = Math.min(640, w - 120), H = 340, x = (w - W) / 2, y = (h - H) / 2;
  kartica(c, x, y, W, H, { barva: BARVE.vanilija, rob: BARVE.turkizna, debelina: 10, r: 36 });
  vrstica(c, m.naslov, w / 2, y + 62, W - 80, { vel: 38, poravnava: 'sredina' });
  odstavek(c, m.besedilo, x + 44, y + 100, W - 88, 104, { vel: 26, poravnava: 'sredina', navpicno: 'sredina' });
  const b = (W - 88 - 24) / 2;
  gumb(c, dodaj, { id: 'preklici', x: x + 44, y: y + H - 118, w: b, h: 80, napis: m.ne, vrsta: 'pomozni' });
  gumb(c, dodaj, { id: 'potrdi', x: x + 44 + b + 24, y: y + H - 118, w: b, h: 80, napis: m.da, vrsta: m.nevarno ? 'nevaren' : 'glavni' });
}
export const brezGumbov: DodajGumb = () => {};
