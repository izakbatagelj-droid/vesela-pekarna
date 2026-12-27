import { IZDELKI } from '../data/izdelki';
import { besedila } from '../data/besedila';
import { RECEPTI } from '../data/recepti';
import { IMENA_SESTAVIN, jeVelik, korakKosa, type Igra } from './igra';
import { jeKoncan, jePijaca } from './narocila';
import type { Dogodek, Predmet } from './stanje';
import type { IzdelekId, OrodjeId, SestavinaId } from './tipi';

/**
 * Kam naj kaže puščica: `vir:<id>` posoda s sestavino, okrasom ali embalažo, `predmet:<id>`, `mesto:<id>` prosto mesto za to, kar je v roki,
 * `naprava:<ime>` ročaj ali gumb, `zmes` testo v skledi, `kos:<i>` koš, `skleda`, `ozemalnik`.
 */
export interface Kazalec { tarca: string; napis: string }

const B = besedila.vodnik, k = (tarca: string, napis: string): Kazalec => ({ tarca, napis });
const pecicaPekaca = (p: Predmet | undefined): 1 | 2 | 3 | null => (p?.mesto.startsWith('pekac.pecica') ? (Number(p.mesto.at(-1)) as 1 | 2 | 3) : null);

/** Ena sama naslednja stvar: kaj prijeti, kam odložiti ali kaj pritisniti. Upošteva, kar igralec že drži. */
export function vodi(g: Igra): Kazalec | null {
  const t = g.tek; if (!t || t.koncan || t.nacin === 'prosto') return null;
  const drzi = [g.vRoki('desna'), g.vRoki('leva')].filter((p): p is Predmet => !!p);
  const d = dobava(g, drzi); if (d) return d;
  for (const p of drzi) { const x = zRoko(g, p); if (x) return zaloga(g, x); }
  const x = brezRoke(g, drzi); return x && zaloga(g, x);
}

/** Škatle s praga na mizo in v posode; zjutraj pred vsem drugim, čez dan, ko že čakajo in roke niso polne. */
function dobava(g: Igra, drzi: Predmet[]): Kazalec | null {
  const t = g.tek!, s = drzi.find((p) => p.v === 'dostava'), m = g.na('razklad.0'); if (!g.omejeno) return null;
  if (s) return m ? k(`predmet:${m.id}`, m.odprt ? B.odpakiraj : B.odpriSkatlo) : k('mesto:razklad.0', B.skatloNaMizo); if (drzi.length) return null;
  if (m) return k(`predmet:${m.id}`, m.odprt ? B.odpakiraj : B.odpriSkatlo); const p = [2, 1, 0].map((i) => g.na(`prag.${i}`)).find(Boolean); if (p) return k(`predmet:${p.id}`, B.primiSkatlo);
  return !t.jutro ? null : t.kombi ? k('mesto:prag.0', B.pocakajKombi) : k('naprava:dobava', B.naroci);
}
/** Prazna posoda: namesto vanjo kaže k naročilnici ali k vratom. */
function zaloga(g: Igra, x: Kazalec): Kazalec { const s = x.tarca.startsWith('vir:') ? (x.tarca.slice(4) as SestavinaId) : null; if (!s || !(s in IMENA_SESTAVIN) || !g.zmanjkalo(s)) return x; return g.tek!.kombi ? k('mesto:prag.0', B.pocakajKombi) : k('naprava:dobava', B.naroci); }

const tozilnik = (i: IzdelekId): string => IZDELKI[i].tozilnik[0];
const koncni = (p: Predmet): string => tozilnik(p.ref as IzdelekId);
const pekacOd = (g: Igra, p: Predmet): Predmet | undefined => { const m = /^pekac:(\d+)\//.exec(p.mesto); return m ? g.predmet(Number(m[1])) : undefined; };
const kos = (): Kazalec => k('kos:0', B.vrziVKos);
const odpri = (n: string): Kazalec => k(`naprava:${n}`, n.startsWith('pecica') ? B.odpriPecico : n === 'cvrtnik' ? B.odpriCvrtnik : B.odpriPekacZaVaflje);
const pecice = (g: Igra): (1 | 2 | 3)[] => ([1, 2, 3] as const).slice(0, g.stPecic()) as (1 | 2 | 3)[];

function odlozi(g: Igra, p: Predmet, prednost: string[], napis: string): Kazalec | null { const m = prednost.find((x) => !g.na(x) && g.lahkoNa(p, x).ok); return m ? k(`mesto:${m}`, napis) : null; }
const deske = ['deska.velika', ...[0, 1, 2, 3, 4, 5].map((i) => `deska.${i}`)], pladenj = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `prodaja.${i}`), police = Array.from({ length: 24 }, (_, i) => `vitrina.${i}`);
const pekaci = (g: Igra): string[] => g.tek!.predmeti.filter((x) => x.v === 'pekac' && !x.mesto.startsWith('roka')).sort((a, b) => Number(b.mesto === 'pekac.testo') - Number(a.mesto === 'pekac.testo')).flatMap((x) => [0, 1, 2, 3, 4, 5].map((i) => `pekac:${x.id}/${i}`));
/** Ali gost pri pultu še čaka na ta izdelek? */
function rabiGost(g: Igra, i: IzdelekId): boolean { return (g.razlike() ?? []).some((x) => x.v === 'manjka' && x.izdelek === i) || ((g.razlike() ?? []).some((x) => x.v === 'prazno') && !!g.gostPriPultu()?.narocilo?.vrstice.some((v) => v.izdelek === i)); }

/** Kaj z rečjo, ki jo igralec že drži. */
function zRoko(g: Igra, p: Predmet): Kazalec | null {
  const t = g.tek!, kosi = t.predmeti.filter((x) => x.v === 'kos');
  if (p.stanje === 'zazgano') return kos();
  if (p.v === 'sestavina') {
    if (g.manjkaVSkledi()?.manjka.some((x) => x.s === p.ref) && !g.skleda.zmes) return k('skleda', B.spustiVSkledo);
    const c = kosi.filter((x) => korakKosa(x)?.sestavina === p.ref && g.postajaKosa(x) === korakKosa(x)!.postaja).sort((a, b) => (b.napredek ?? 0) - (a.napredek ?? 0))[0]; if (c) return k(`predmet:${c.id}`, korakKosa(c)!.opis);
    if (p.ref === 'limona') { const c = kosi.find((x) => x.ref === 'caj' && jeKoncan(x) && !x.limona); if (c) return k(`predmet:${c.id}`, B.dodajLimono); }
    return kos();
  }
  if (p.v === 'okras') { const c = g.na('stojalo.0'); return c ? k(`predmet:${c.id}`, B.poloziNaTorto) : null; }
  if (p.v === 'skleda') return odlozi(g, p, ['skleda.mesalnik'], B.skledoPodMesalnik);
  if (p.v === 'orodje') {
    const c = kosi.filter((x) => { const q = korakKosa(x); return (q?.orodje === p.ref && g.postajaKosa(x) === q.postaja) || (q?.op === 'okrasi' && p.ref === 'kremavrecka' && x.mesto === 'stojalo.0'); }).sort((a, b) => (b.napredek ?? 0) - (a.napredek ?? 0))[0]; if (c) return k(`predmet:${c.id}`, korakKosa(c)!.opis);
    const T = g.na('stojalo.0'); if (T && popravek(g, T) === p.ref && (p.ref !== 'kremavrecka' || p.barva === g.gostPriPultu()?.narocilo?.torta?.krema)) return k(`predmet:${T.id}`, B.okrasiTorto); return null; // orodje sme ostati v roki
  }
  if (p.v === 'pekac') {
    const v = g.vsebina(p), surovo = v.filter((x) => korakKosa(x)?.op === 'peci');
    if (surovo.length && surovo.length === v.length) { const o = pecice(g).find((i) => t.pecice[i - 1]!.odprta && !g.na(`pekac.pecica${i}`)); if (o) return k(`mesto:pekac.pecica${o}`, B.pekacVPecico); const z = pecice(g).find((i) => !g.na(`pekac.pecica${i}`)); return z ? odpri(`pecica${z}`) : odlozi(g, p, ['pekac.testo'], B.odloziPekac); }
    if (v.some(jeKoncan)) return odlozi(g, p, ['pekac.vitrina', 'pekac.testo'], B.pekacKVitrini);
    return odlozi(g, p, ['pekac.testo', 'pekac.stedilnik'], B.odloziPekac);
  }
  if (p.v === 'paket') return odlozi(g, p, ['paket.1', 'paket.0', 'paket.2'], B.paketObPladenj);
  if (p.v !== 'kos') return null;
  const i = p.ref as IzdelekId, q = korakKosa(p);
  if (!q) { const T = g.gostPriPultu()?.narocilo; if (i === 'torta' && T?.torta && popravekTorte(g, p) && !g.na('stojalo.0')) return odlozi(g, p, ['stojalo.0'], B.tortoNaStojalo); if (rabiGost(g, i) && !(i === 'torta' && popravekTorte(g, p))) return odlozi(g, p, pladenj, B.poloziNaPladenj); if (sendvicCaka(g) && i === 'zemlja') return odlozi(g, p, deske, B.poloziNaDesko); if (jePijaca(i)) return kosi.filter((x) => jeKoncan(x) && x.mesto.startsWith('pijace.')).length < 2 ? odlozi(g, p, ['pijace.0', 'pijace.1', 'pijace.2'], B.postaviPredse) : k('kos:0', B.vrziVKos); return odlozi(g, p, police.slice(0, g.mestVitrine()), B.poloziVVitrino) ?? k('kos:0', B.vitrinaPolna); }
  if (jePijaca(i)) return odlozi(g, p, ['pijace.0', 'pijace.1', 'pijace.2'], B.postaviPredse);
  if (i === 'palacinka') return odlozi(g, p, ['ponev.0'], RECEPTI.palacinka.koraki[0]!.opis);
  if (i === 'vafelj') return t.vafeljZaprt ? odpri('vafelj') : odlozi(g, p, ['vafelj.0'], RECEPTI.vafelj.koraki[0]!.opis);
  if (q.naprava === 'cvrtnik') return t.cvrtnikZaprt ? odpri('cvrtnik') : odlozi(g, p, ['cvrtnik.0', 'cvrtnik.1', 'cvrtnik.2', 'cvrtnik.3'], B.krofVCvrtnik);
  if (q.postaja === 'okras') return odlozi(g, p, ['stojalo.0'], q.opis);
  if (q.op === 'peci' || q.op === 'nalij') return odlozi(g, p, pekaci(g), q.op === 'nalij' ? q.opis : B.poloziNaPekac);
  return odlozi(g, p, deske, B.poloziNaDesko);
}
function sendvicCaka(g: Igra): boolean { return g.aktivniRecept() === 'sendvic' && !g.tek!.predmeti.some((p) => p.ref === 'sendvic' && !jeKoncan(p)); }

/** Vrečka ali škatla ob pladnju: vzemi novo ali s sprožilcem napolni odprto. */
function pakiraj(g: Igra): Kazalec {
  const n = g.gostPriPultu()!.narocilo!, e = n.embalaza, vsi = g.tek!.predmeti.filter((y) => y.v === 'paket' && y.mesto.startsWith('paket.')), P = vsi.filter((y) => y.ref === e), polnih = P.filter((y) => g.vsebina(y).length).length;
  const prazen = P.find((y) => !g.vsebina(y).length), odprt = P.find((y) => y.odprt && g.vsebina(y).length < 6); if (prazen) return k(`predmet:${prazen.id}`, B.zapakirajSSprozilcem); if (polnih < Math.max(1, n.paketov)) return k(`vir:${e}`, B.vzemi(e === 'vrecka' ? 'vrečko' : 'škatlo'));
  return odprt ? k(`predmet:${odprt.id}`, B.zapakirajSSprozilcem) : P[0] ? k(`predmet:${P[0].id}`, B.odpriPaket) : k(`vir:${e}`, B.vzemi(e === 'vrecka' ? 'vrečko' : 'škatlo'));
}
/** Kaj na torti še manjka: vir okrasa ali orodje. */
function popravekTorte(g: Igra, p: Predmet): string | null {
  const z = g.gostPriPultu()?.narocilo?.torta; if (!z) return null; const n = (v: string): number => p.okrasi?.filter((o) => o.v === v).length ?? 0;
  if (z.krema && !p.okrasi?.some((o) => o.v === 'krema' && o.b === z.krema)) return 'kremavrecka'; if (z.jagode && n('jagoda') < z.jagode) return 'jagoda'; if (z.borovnice && n('borovnica') < z.borovnice) return 'borovnica'; if (z.svecke && n('svecka') < z.svecke) return 'svecka'; if (z.posip && !n('posip')) return 'posipalnik'; return null;
}
const popravek = popravekTorte;
const KREMA_IME = { vanilija: B.vzemiVaniljevoKremo, roza: B.vzemiRoznatoKremo, cokolada: B.vzemiCokoladnoKremo } as const;

function vzemiOrodje(g: Igra, ref: OrodjeId, drzi: Predmet[], barva?: string): Kazalec | null {
  if (drzi.some((x) => x.ref === ref && (!barva || x.barva === barva))) return null; const o = g.tek!.predmeti.find((x) => x.v === 'orodje' && x.ref === ref && (!barva || x.barva === barva)); return o ? k(`predmet:${o.id}`, barva ? KREMA_IME[barva as 'roza'] : B.vzemi(B.orodja[ref])) : null;
}

/** Naslednja stvar, ko roki nimata pravega opravka. */
function brezRoke(g: Igra, drzi: Predmet[]): Kazalec | null {
  const t = g.tek!, polna = drzi.length === 2;
  // peka ima prednost, ker se mudi
  for (const n of ['pecica1', 'pecica2', 'pecica3', 'cvrtnik', 'vafelj', 'ponev'] as const) {
    const s = g.stanjeNaprave(n).stanje, v = g.vNapravi(n); if (s !== 'peceno' && s !== 'zazgano') continue;
    if (g.greje(n) && n !== 'ponev') return odpri(n);
    if (n.startsWith('pecica')) { const p = g.na(`pekac.${n}`); if (p) { const z = v.find((x) => x.stanje === 'zazgano'); return z ? k(`predmet:${z.id}`, B.vzemiZazgano) : k(`predmet:${p.id}`, B.vzemiPekacIzPecice); } continue; }
    const p = v.find((x) => x.stanje === 'zazgano') ?? v.find((x) => korakKosa(x)?.op !== 'peci'); if (!p) continue; if (p.stanje === 'zazgano') return k(`predmet:${p.id}`, B.vzemiZazgano);
    if (n === 'ponev' && !jeKoncan(p)) return delo(g, p, drzi); return k(`predmet:${p.id}`, B.vzemi(koncni(p)));
  }
  const zg = t.predmeti.find((p) => p.stanje === 'zazgano' && !p.mesto.startsWith('roka')); if (zg) return k(`predmet:${zg.id}`, B.vzemiZazgano);
  const gost = g.gostPriPultu();
  if (gost) {
    const r = g.razlike()!; if (!r.length) return k('naprava:blagajna', B.pritisniZaPlacilo);
    const odprto = g.ponudba().odprto, x = r[0]!, vrsta = gost.narocilo!.vrstice;
    if (x.v === 'odvec' || x.v === 'surovo' || x.v === 'nedokoncano' || x.v === 'slabo' || x.v === 'zazgano') { const p = odprto.find((y) => y.ref === x.izdelek) ?? t.predmeti.find((y) => y.ref === x.izdelek && y.mesto.startsWith('paket:')); if (p) return k(`predmet:${p.id}`, B.vzemiSPladnja); }
    if (x.v === 'embalaza' || x.v === 'paketov') return pakiraj(g);
    if (x.v === 'odprtPaket') { const P = t.predmeti.find((y) => y.v === 'paket' && y.odprt && g.vsebina(y).length); if (P) return k(`predmet:${P.id}`, B.zapriPaket); }
    if (x.v === 'limona') { const c = odprto.find((y) => y.ref === 'caj'); return x.zeli ? k('vir:limona', B.vzemi('limono')) : c ? k(`predmet:${c.id}`, B.cajBrezLimone) : null; }
    if (['krema', 'svecke', 'jagode', 'borovnice', 'posip'].includes(x.v)) { const T = [...odprto, ...t.predmeti].find((y) => y.ref === 'torta' && jeKoncan(y)); if (T && T.mesto !== 'stojalo.0') return k(`predmet:${T.id}`, B.vzemi('torto')); if (T) return okras(g, T, drzi); }
    // večje naročilo ne gre v celoti na pladenj: vmes zapakiraj
    if (gost.narocilo!.embalaza !== 'brez' && pladenj.every((m) => g.na(m))) return pakiraj(g);
    // končan izdelek, ki ga gost čaka
    for (const v of vrsta) if (rabiGost(g, v.izdelek)) {
      const p = t.predmeti.filter((y) => y.ref === v.izdelek && jeKoncan(y) && (y.kakovost ?? 1) >= 0.35 && !/^(prodaja|paket|roka)/.test(y.mesto)).sort((a, b) => Number(/^(pekac:|stojalo)/.test(b.mesto)) - Number(/^(pekac:|stojalo)/.test(a.mesto)))[0];
      if (p) { const n = pecicaPekaca(pekacOd(g, p)); if (n && !t.pecice[n - 1]!.odprta) return odpri(`pecica${n}`); if (p.ref === 'torta' && p.mesto === 'stojalo.0' && popravekTorte(g, p)) return okras(g, p, drzi); return k(`predmet:${p.id}`, B.vzemi(koncni(p))); }
    }
  }
  if (polna) return null;
  let i = g.aktivniRecept(); if (!i) return null;
  if (gost && !t.pripet && !g.skleda.zmes && !g.potrebe().length) i = gost.narocilo!.vrstice.find((x) => rabiGost(g, x.izdelek))?.izdelek ?? i;
  if (!gost && !t.pripet && !g.skleda.zmes && !g.potrebe().length) i = cilj(g) ?? i;
  const v = t.predmeti.filter((p) => p.v === 'kos');
  // začeto delo na deski ali pekaču ima prednost pred novim receptom, sicer bi mu zmanjkalo prostora
  const zaceto = v.find((p) => p.ref !== i && !jeKoncan(p) && p.stanje !== 'zazgano' && /^(deska|pekac:|cvrtnik|ponev|vafelj|stojalo|pijace)/.test(p.mesto) && !vGretju(g, p) && !(p.ref === 'caj' && korakKosa(p)?.op === 'peci')); if (zaceto) i = zaceto.ref as IzdelekId;
  // zaloge je dovolj in nihče ne čaka: puščica počiva, dokler ne pride gost
  if (!gost && !zaceto && !v.some((p) => p.ref === i && !jeKoncan(p) && p.stanje !== 'zazgano') && !g.skleda.zmes && !g.skleda.vsebina?.length && !g.potrebe().length && ((!t.pripet && !g.dan?.nov) || v.filter((p) => p.ref === i && jeKoncan(p)).length >= Math.min(4, RECEPTI[i].donos)) && !cilj(g)) return null;
  const iz = RECEPTI[i].izIzdelka;
  if (iz && !v.some((p) => p.ref === i && !jeKoncan(p))) { const o = v.find((p) => p.ref === iz && jeKoncan(p) && !/^(prodaja|paket|roka)/.test(p.mesto)); if (!o) i = iz; else if (o.mesto.startsWith('deska.')) return delo(g, o, drzi, RECEPTI[i].koraki[0]!); else return k(`predmet:${o.id}`, B.vzemi(koncni(o))); }
  const kosi = v.filter((p) => p.ref === i && !jeKoncan(p) && p.stanje !== 'zazgano' && !p.mesto.startsWith('roka')), rc = RECEPTI[i];
  const dela = kosi.filter((p) => korakKosa(p)!.op !== 'peci'), peci = kosi.filter((p) => korakKosa(p)!.op === 'peci');
  if (g.skleda.zmes && (rc.koraki[0]!.op === 'nalij' || !kosi.length)) { if (g.skleda.zmes.izdelek === i || !kosi.length) { const m = kamZmes(g); if (m) return m; } }
  if (dela.length) return delo(g, dela.sort((a, b) => (b.korak ?? 0) - (a.korak ?? 0) || (b.napredek ?? 0) - (a.napredek ?? 0))[0]!, drzi);
  if (peci.length) return peka(g, peci);
  if (rc.posoda) { const p = ['pijace.0', 'pijace.1', 'pijace.2'].map((m) => g.na(m)); if (p.every(Boolean)) { const x = p.find((q) => jeKoncan(q!)); if (x) return k(`predmet:${x.id}`, B.vzemi(koncni(x))); } }
  if (rc.posoda) return k(`vir:${rc.posoda}`, B.vzemi(B.posode[rc.posoda]));
  if (!rc.mesanica) return null;
  if (t.mesalnik.deluje) return k('naprava:mesalnik', B.pocakajMesalnik);
  const m = g.manjkaVSkledi(); if (m?.manjka.length) { const s = m.manjka[0]!; return k(`vir:${s.s}`, B.vzemi(IMENA_SESTAVIN_T[s.s] ?? IMENA_SESTAVIN[s.s])); }
  if (!m && g.receptSklede() === null) { const s = Object.keys(rc.mesanica.sestavine)[0] as SestavinaId; if (!g.skleda.vsebina?.length) return k(`vir:${s}`, B.vzemi(IMENA_SESTAVIN_T[s] ?? IMENA_SESTAVIN[s])); return k('skleda', B.skledaNapacna); }
  if (g.skleda.mesto !== 'skleda.mesalnik') return k('skleda', B.vzemi('skledo'));
  return k('naprava:mesalnik', B.zazeniMesalnik);
}
/** Cilj dneva še zahteva peko, čeprav gosta trenutno ni. */
function cilj(g: Igra): IzdelekId | null { const c = g.dan?.glavni.cilj; return c && (c.t === 'speci' || c.t === 'vitrina') && !g.napredekCilja(c).ok ? c.izdelek : null; }
/** Kos je v zaprti napravi, ki pravkar greje. */
function vGretju(g: Igra, p: Predmet): boolean { const i = pecicaPekaca(pekacOd(g, p)), n = i ? `pecica${i}` : /^(cvrtnik|vafelj)/.exec(p.mesto)?.[0]; return !!n && g.greje(n); }
/** Pekač je poln že pečenih izdelkov: enega pospravi. */
function sprosti(g: Igra): Kazalec | null { const p = g.tek!.predmeti.find((x) => x.v === 'kos' && jeKoncan(x) && /^(pekac:|deska)/.test(x.mesto) && !vGretju(g, x)); return p ? k(`predmet:${p.id}`, B.vzemi(koncni(p))) : null; }
/** Testo iz sklede: maso potrebuje naprava ali pekač, zato je včasih prej treba kaj odpreti. */
function kamZmes(g: Igra): Kazalec | null {
  const i = g.skleda.zmes!.izdelek, t = g.tek!, T = i === 'torta' ? g.na('stojalo.0') : undefined; if (T && jeKoncan(T)) return k(`predmet:${T.id}`, B.vzemi('torto')); if (i === 'vafelj') { if (g.na('vafelj.0')) return null; if (t.vafeljZaprt) return odpri('vafelj'); } if (i === 'palacinka' && g.na('ponev.0')) return null;
  const testo = RECEPTI[i].mesanica!.vrsta === 'testo'; if (testo ? deske.some((m) => g.na(m)) : !['vafelj', 'palacinka'].includes(i) && !t.predmeti.some((x) => x.v === 'pekac' && !x.mesto.startsWith('roka') && !(pecicaPekaca(x) && g.greje(`pecica${pecicaPekaca(x)}`)) && g.vsebina(x).every((y) => y.ref === i && !jeKoncan(y)) && g.vsebina(x).length * RECEPTI[i].velikost < 6)) { const x = sprosti(g); if (x) return x; }
  return k('zmes', RECEPTI[i].mesanica!.vrsta === 'testo' ? B.vzemiTesto : B.vzemiMaso);
}
function okras(g: Igra, T: Predmet, drzi: Predmet[]): Kazalec | null {
  const x = popravekTorte(g, T) ?? 'kremavrecka'; if (x === 'jagoda' || x === 'borovnica' || x === 'svecka') return k(`vir:${x}`, B.vzemi(B.okrasi[x])); const b = x === 'kremavrecka' ? (g.gostPriPultu()?.narocilo?.torta?.krema ?? 'vanilija') : undefined; return vzemiOrodje(g, x as OrodjeId, drzi, b) ?? k(`predmet:${T.id}`, B.okrasiTorto);
}
/** Opravilo na kosu: najprej na pravo mesto, nato orodje ali sestavina, nato kretnja. */
function delo(g: Igra, p: Predmet, drzi: Predmet[], q = korakKosa(p)!): Kazalec | null {
  const naMestu = q.postaja === 'testo' ? p.mesto.startsWith('deska.') || (!q.kosov && g.postajaKosa(p) === 'testo') : g.postajaKosa(p) === q.postaja;
  if (!naMestu || (q.kosov && p.mesto !== 'deska.velika' && jeVelik(p)) || (q.op === 'nalij' && !q.sestavina && q.postaja === 'testo')) { const P = pekacOd(g, p), n = pecicaPekaca(P); if (n && !g.tek!.pecice[n - 1]!.odprta) return odpri(`pecica${n}`); return k(`predmet:${p.id}`, B.vzemi(koncni(p))); }
  if (q.op === 'okrasi') return okras(g, p, drzi);
  if (p.ref === 'sok' && q.op === 'nalij') return k('ozemalnik', q.opis);
  if (q.orodje) { const o = vzemiOrodje(g, q.orodje, drzi); if (o) return o; }
  if (q.sestavina) return k(`vir:${q.sestavina}`, B.vzemi(IMENA_SESTAVIN_T[q.sestavina] ?? IMENA_SESTAVIN[q.sestavina]));
  return k(`predmet:${p.id}`, q.opis);
}
/** Kosi, pripravljeni za peko: na pekač, v pečico, zapri, počakaj. */
function peka(g: Igra, peci: Predmet[]): Kazalec | null {
  const t = g.tek!, n = korakKosa(peci[0]!)!.naprava!;
  if (n === 'skodelica' || n === 'ponev') return k(`predmet:${peci[0]!.id}`, n === 'ponev' ? B.pocakajPeko : B.pocakajCaj);
  if (n === 'cvrtnik' || n === 'vafelj') { const zunaj = peci.find((p) => !p.mesto.startsWith(`${n}.`)); if (zunaj && !g.vNapravi(n).some((p) => (p.toplota ?? 0) > 0)) return k(`predmet:${zunaj.id}`, B.vzemi(koncni(zunaj))); return g.greje(n) ? k(`naprava:${n}`, B.pocakajPeko) : k(`naprava:${n}`, n === 'cvrtnik' ? B.zapriCvrtnik : B.zapriPekacZaVaflje); }
  const zunaj = peci.find((p) => !p.mesto.startsWith('pekac:')); if (zunaj && g.prostoMesto(zunaj, pekaci(g))?.startsWith('pekac:')) return k(`predmet:${zunaj.id}`, B.vzemi(koncni(zunaj)));
  if (zunaj) { const x = sprosti(g); if (x) return x; }
  const P = pekacOd(g, peci.find((p) => p.mesto.startsWith('pekac:')) ?? peci[0]!); if (!P) return null; const i = pecicaPekaca(P), gotov = i ? undefined : g.vsebina(P).find(jeKoncan); if (gotov) return k(`predmet:${gotov.id}`, B.vzemi(koncni(gotov)));
  if (i) return t.pecice[i - 1]!.odprta ? k(`naprava:pecica${i}`, B.zapriPecico) : k(`naprava:pecica${i}`, B.pocakajPeko);
  const prosta = pecice(g).filter((q) => !g.na(`pekac.pecica${q}`)); if (prosta.length && !prosta.some((q) => t.pecice[q - 1]!.odprta)) return odpri(`pecica${prosta[0]}`);
  return prosta.length ? k(`predmet:${P.id}`, B.vzemi('pekač')) : null;
}
/** Tožilnik imen, kjer se razlikuje od imenovalnika na seznamih. */
const IMENA_SESTAVIN_T: Partial<Record<SestavinaId, string>> = B.sestavineT;

/* ---------- učenje: vsako novo stvar pokaži samo prvič ---------- */

/** Kaj igralec ob tem koraku spoznava: `recept:<izdelek>`, `strezba`, `paket`, `kos` ali `okras`. */
export function snov(g: Igra, x: Kazalec): string {
  const [v, ref = ''] = x.tarca.split(':') as [string, string?], p = v === 'predmet' ? g.predmet(Number(ref)) : undefined, roka = g.vRoki('desna') ?? g.vRoki('leva');
  if (x.tarca === 'naprava:dobava' || ref === 'razklad.0' || ref === 'prag.0' || p?.v === 'dostava') return 'dobava'; if (v === 'kos' || p?.stanje === 'zazgano') return 'kos'; if (x.tarca === 'naprava:blagajna' || ref.startsWith('prodaja.')) return 'strezba';
  if (p?.v === 'paket' || ref.startsWith('paket.') || ref === 'vrecka' || ref === 'skatla') return 'paket'; if (p?.v === 'kos' && jeKoncan(p)) return p.ref === 'torta' && p.mesto === 'stojalo.0' ? 'okras' : 'strezba';
  if (ref.startsWith('vitrina.') || (roka?.v === 'kos' && jeKoncan(roka))) return 'strezba'; if (ref === 'jagoda' || ref === 'borovnica' || ref === 'svecka') return 'okras';
  const delo = p?.v === 'kos' ? p : roka?.v === 'kos' ? roka : undefined, pekac = p?.v === 'pekac' ? p : roka?.v === 'pekac' ? roka : /^pecica\d/.test(ref) ? g.na(`pekac.${ref}`) : undefined;
  return `recept:${delo?.ref ?? (pekac ? g.vsebina(pekac)[0]?.ref : undefined) ?? g.skleda.zmes?.izdelek ?? g.receptSklede() ?? g.aktivniRecept()}`;
}
export const zna = (g: Igra, s: string): boolean => g.profil.namigi.includes(`zna:${s}`);
function nauci(g: Igra, s: string, krat = 1): void { for (let i = krat; i >= 1; i--) if (i === 1 ? g.namig(`zna:${s}`) : g.namig(`zna:${s}#${i}`)) return; }
/** Dogodek igre lahko pomeni, da je igralec stvar že opravil sam; od takrat puščice zanjo ni več. */
export function uciSe(g: Igra, d: Dogodek): void {
  if (!g.tek || g.tek.nacin === 'prosto') return;
  if (d.t === 'izdelano') { if (!g.tek.predmeti.some((p) => p.ref === d.izdelek && p.v === 'kos' && !jeKoncan(p) && p.stanje !== 'zazgano')) { nauci(g, `recept:${d.izdelek}`); if (d.izdelek === 'torta') nauci(g, 'okras'); } }
  else if (d.t === 'prodano') { nauci(g, 'strezba', 2); if (g.tek.gostje.find((x) => x.id === d.gost)?.narocilo?.embalaza !== 'brez') nauci(g, 'paket'); }
  else if (d.t === 'odstranjen' && d.razlog === 'kos') nauci(g, 'kos');
  else if (d.t === 'odpakirano' && d.prazna) nauci(g, 'dobava', 2);
}
