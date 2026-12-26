import { IZDELKI } from '../data/izdelki';
import { RECEPTI } from '../data/recepti';
import type { GostSpec } from '../data/dnevi';
import { BOROVNICE, JAGODE, PAKETI, SVECKE, kolicinaB, manjkaGlagol, manjkaOblike, oblika, prosnja, seProsim, stevnik, zacetnica } from './slovnica';
import type { Narocilo, Predmet, Vrstica } from './stanje';
import type { IzdelekId, Okras, ZeljaTorte } from './tipi';

export const jeKoncan = (p: Predmet): boolean => p.v === 'kos' && (p.korak ?? 0) >= RECEPTI[p.ref as IzdelekId].koraki.length && p.stanje !== 'zazgano';
export const jePijaca = (i: IzdelekId): boolean => IZDELKI[i].vrsta === 'pijaca';
export const NAJMANJSA_KAKOVOST = 0.35;
export const ODLICNO = 0.9;

export interface Ponudba {
  /** Izdelki na pladnju zunaj paketov. */
  odprto: Predmet[];
  paketi: { paket: Predmet; vsebina: Predmet[] }[];
}

export type Napaka =
  | { v: 'prazno' }
  | { v: 'manjka'; izdelek: IzdelekId; n: number }
  | { v: 'odvec'; izdelek: IzdelekId; n: number }
  | { v: 'surovo' | 'zazgano' | 'nedokoncano' | 'slabo'; izdelek: IzdelekId; id: number }
  | { v: 'limona'; zeli: boolean }
  | { v: 'svecke' | 'jagode' | 'borovnice'; n: number }
  | { v: 'krema' | 'posip' }
  | { v: 'embalaza'; zeli: 'vrecka' | 'skatla' }
  | { v: 'odprtPaket' }
  | { v: 'paketov'; n: number };

export const prestej = (o: Okras[] | undefined, v: Okras['v']): number => o?.filter((x) => x.v === v).length ?? 0;

function preveriTorto(p: Predmet, z: ZeljaTorte): Napaka[] {
  const n: Napaka[] = [];
  if (z.krema && !p.okrasi?.some((o) => o.v === 'krema' && o.b === z.krema)) n.push({ v: 'krema' });
  if (z.svecke) { const k = prestej(p.okrasi, 'svecka'); if (k !== z.svecke) n.push({ v: 'svecke', n: z.svecke - k }); }
  if (z.jagode) { const k = prestej(p.okrasi, 'jagoda'); if (k < z.jagode) n.push({ v: 'jagode', n: z.jagode - k }); }
  if (z.borovnice) { const k = prestej(p.okrasi, 'borovnica'); if (k < z.borovnice) n.push({ v: 'borovnice', n: z.borovnice - k }); }
  if (z.posip && !prestej(p.okrasi, 'posip')) n.push({ v: 'posip' });
  return n;
}

/** Primerja ponudbo z naročilom. Prazen seznam pomeni, da se vse ujema. */
export function primerjaj(n: Narocilo, p: Ponudba): Napaka[] {
  const vsi = [...p.odprto, ...p.paketi.flatMap((x) => x.vsebina)];
  if (!vsi.length) return [{ v: 'prazno' }];
  const napake: Napaka[] = [];
  const stevilo = new Map<IzdelekId, number>();
  for (const x of vsi) {
    const i = x.ref as IzdelekId;
    if (x.stanje === 'zazgano') napake.push({ v: 'zazgano', izdelek: i, id: x.id });
    else if (!jeKoncan(x)) napake.push({ v: x.stanje === 'peceno' || !RECEPTI[i].koraki.some((k) => k.op === 'peci') ? 'nedokoncano' : 'surovo', izdelek: i, id: x.id });
    else if ((x.kakovost ?? 1) < NAJMANJSA_KAKOVOST) napake.push({ v: 'slabo', izdelek: i, id: x.id });
    else stevilo.set(i, (stevilo.get(i) ?? 0) + 1);
  }
  for (const v of n.vrstice) {
    const k = stevilo.get(v.izdelek) ?? 0;
    if (k < v.n) napake.push({ v: 'manjka', izdelek: v.izdelek, n: v.n - k });
    if (k > v.n) napake.push({ v: 'odvec', izdelek: v.izdelek, n: k - v.n });
    stevilo.delete(v.izdelek);
  }
  for (const [izdelek, k] of stevilo) napake.push({ v: 'odvec', izdelek, n: k });
  if (napake.length) return napake;

  if (n.limona !== undefined) for (const x of vsi) if (x.ref === 'caj' && !!x.limona !== n.limona) { napake.push({ v: 'limona', zeli: n.limona }); break; }
  if (n.torta) for (const x of vsi) if (x.ref === 'torta') napake.push(...preveriTorto(x, n.torta));
  if (n.embalaza !== 'brez') {
    const jedi = p.odprto.filter((x) => !jePijaca(x.ref as IzdelekId));
    const polni = p.paketi.filter((x) => x.vsebina.length);
    if (jedi.length || polni.some((x) => x.paket.ref !== n.embalaza)) napake.push({ v: 'embalaza', zeli: n.embalaza });
    else if (polni.some((x) => x.paket.odprt)) napake.push({ v: 'odprtPaket' });
    else if (polni.length < n.paketov) napake.push({ v: 'paketov', n: n.paketov - polni.length });
  } else if (p.paketi.some((x) => x.vsebina.length && x.paket.odprt)) napake.push({ v: 'odprtPaket' });
  return napake;
}

/** Prijazen stavek gosta o prvi napaki; pove eno stvar naenkrat. */
export function stavekNapake(x: Napaka, n: Narocilo, spol: 'm' | 'ž'): string {
  const narocil = spol === 'ž' ? 'naročila' : 'naročil';
  switch (x.v) {
    case 'prazno': return `${prosnja(n.vrstice, 0)}`;
    case 'manjka': return seProsim(x.n, x.izdelek);
    case 'odvec': return n.vrstice.some((v) => v.izdelek === x.izdelek)
      ? `${zacetnica(kolicinaB(x.n, x.izdelek))} ${oblika(x.n, ['je', 'sta', 'so', 'je'])} odveč.`
      : `${zacetnica(kolicinaB(x.n, x.izdelek))}? Tega nisem ${narocil}.`;
    case 'surovo': return `${zacetnica(IZDELKI[x.izdelek].imenovalnik[0])} mora še v peko.`;
    case 'zazgano': return `Ojoj, ${IZDELKI[x.izdelek].imenovalnik[0]} ${IZDELKI[x.izdelek].spol === 'ž' ? 'je zažgana' : 'je zažgan'}. Lahko dobim ${IZDELKI[x.izdelek].spol === 'ž' ? 'novo' : 'novega'}?`;
    case 'nedokoncano': return `${zacetnica(IZDELKI[x.izdelek].imenovalnik[0])} še ni ${IZDELKI[x.izdelek].spol === 'ž' ? 'končana' : 'končan'}.`;
    case 'slabo': return IZDELKI[x.izdelek].vrsta === 'pijaca' ? 'Napitek ni več svež. Lahko dobim novega?' : 'Ta kos ni najlepši. Lahko dobim drugega?';
    case 'limona': return x.zeli ? `Čaj sem ${narocil} z limono.` : `Čaj sem ${narocil} brez limone.`;
    case 'svecke': return x.n > 0 ? `Na torti ${manjkaOblike(x.n, 'ž', SVECKE)}.` : `Na torti ${oblika(-x.n, ['je', 'sta', 'so', 'je'])} ${stevnik(-x.n, 'ž')} ${oblika(-x.n, SVECKE)} preveč.`;
    case 'jagode': return `Na torti ${manjkaOblike(x.n, 'ž', JAGODE)}.`;
    case 'borovnice': return `Na torti ${manjkaOblike(x.n, 'ž', BOROVNICE)}.`;
    case 'krema': return `Na torti bi rad${spol === 'ž' ? 'a' : ''} ${{ vanilija: 'vaniljevo', roza: 'rožnato', cokolada: 'čokoladno' }[n.torta?.krema ?? 'vanilija']} kremo.`;
    case 'posip': return 'Na torti manjka pisan posip.';
    case 'embalaza': return x.zeli === 'vrecka' ? 'Lahko dobim to v vrečki, prosim?' : 'Lahko dobim to v škatli, prosim?';
    case 'odprtPaket': return 'Paket je še odprt. Ga zapreš, prosim?';
    case 'paketov': return `${zacetnica(manjkaGlagol(x.n))} še ${stevnik(x.n, 'm')} ${oblika(x.n, PAKETI)}, prosim.`;
  }
}

/** Besedilo želja pod naročilom. */
export function zelje(n: Narocilo): string[] {
  const z: string[] = [];
  if (n.limona !== undefined) z.push(n.limona ? 'čaj z limono' : 'čaj brez limone');
  if (n.torta) {
    const t = n.torta;
    if (t.krema) z.push({ vanilija: 'vaniljeva krema', roza: 'rožnata krema', cokolada: 'čokoladna krema' }[t.krema]);
    if (t.jagode) z.push(`vsaj ${t.jagode} ${oblika(t.jagode, JAGODE)}`);
    if (t.borovnice) z.push(`vsaj ${t.borovnice} ${oblika(t.borovnice, BOROVNICE)}`);
    if (t.svecke) z.push(`${t.svecke} ${oblika(t.svecke, SVECKE)}`);
    if (t.posip) z.push('pisan posip');
  }
  if (n.paketov > 1) z.push(`v ${{ 2: 'dveh', 3: 'treh' }[n.paketov] ?? n.paketov} paketih`);
  else if (n.embalaza === 'vrecka') z.push('v vrečki');
  else if (n.embalaza === 'skatla') z.push('v škatli');
  return z;
}

/** Skrajša navadno naročilo po težavnosti. Posebnih dogodkov in glavnih gostov ne spreminja. */
export function prilagodi(s: GostSpec, najvecVrst: number, najvecKosov: number): Vrstica[] {
  if (s.dogodek || s.paketov || s.torta) return s.kaj.map((k) => ({ ...k }));
  return s.kaj.slice(0, najvecVrst).map((k) => ({ izdelek: k.izdelek, n: Math.min(k.n, najvecKosov) }));
}
