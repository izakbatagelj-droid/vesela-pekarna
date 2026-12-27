import type { Object3D } from 'three';
import { BoxGeometry, Color, Mesh, MeshBasicMaterial, WebGLRenderer } from 'three';
import { IZDELKI } from '../src/data/izdelki';
import { RECEPTI } from '../src/data/recepti';
import type { IzdelekId } from '../src/core/tipi';
import * as V from '../src/view/vmesnik';

/** Prave ikone (`narediIkone`), sicer vsaj izrisani izdelki; kar manjka, nariše vmesnik kot krog z začetnico. */
const moduli = import.meta.glob('../src/view/hrana/*.ts') as Record<string, () => Promise<Record<string, unknown>>>;
let ikone: Promise<V.Ikone> | undefined;
const naloziIkone = (): Promise<V.Ikone> => (ikone ??= (async () => {
  const m = async (ime: string): Promise<Record<string, unknown>> => (await moduli[`../src/view/hrana/${ime}.ts`]?.().catch(() => ({}))) ?? {};
  const hrana = await m('index'), orodje = await m('ikone'), r = new WebGLRenderer({ antialias: true, alpha: true });
  try {
    const f = (hrana['narediIkone'] ?? orodje['narediIkone']) as ((r: WebGLRenderer) => Promise<V.Ikone>) | undefined;
    if (f) return await f(r);
    const kos = hrana['kos'] as (o: object) => Object3D, izrisi = orodje['izrisiIkone'] as (r: WebGLRenderer, o: Map<string, object>, v: number) => Promise<V.Ikone>, o = new Map<string, object>();
    for (const id of Object.keys(RECEPTI) as IzdelekId[]) try { o.set(id, { model: kos({ izdelek: id, korak: 99, napredek: 0, pecenost: 1 }).clone(), yaw: 0.5 }); } catch { /* model še ni končan */ }
    return await izrisi(r, o, 192);
  } catch (e) { console.log('ikone hrane še niso na voljo', String(e)); return new Map(); } finally { r.dispose(); }
})());
const z = (v: V.VrstaPlosce, f: (p: V.Plosca, i: V.Ikone) => void, hover?: string) => async (): Promise<Object3D> => {
  const i = await naloziIkone(), p = V.ustvariPlosco(v); f(p, i); if (hover) p.oznaci(hover);
  p.koren.userData.posodobi = (dt: number) => p.posodobi(dt); return p.koren;
};
const POGL = ['Majhna pekarna', 'Vaška tržnica', 'Zimski praznik', 'Morska promenada', 'Velika mestna pekarna'];
const kolicina = (n: number, id: IzdelekId): string => `${n} ${IZDELKI[id].imenovalnik[n === 1 ? 0 : n === 2 ? 1 : n < 5 ? 2 : 3]}`;
const IME_S: Record<string, string> = { moka: 'moka', voda: 'voda', mleko: 'mleko', kvas: 'kvas', sol: 'sol', sladkor: 'sladkor', maslo: 'maslo', jajce: 'jajce', orehi: 'orehi', omaka: 'omaka', sir: 'sir', paradiznik: 'paradižnik', bazilika: 'bazilika', marmelada: 'marmelada' };
function recept(id: IzdelekId, trenutni: number, x: Partial<V.ModelKnjige> = {}): V.ModelKnjige {
  const r = RECEPTI[id], k = [...(r.mesanica ? [{ opis: 'Zmešaj sestavine.', ikona: 'mesalnik' }] : []), ...r.koraki.map((q) => ({ opis: q.opis, ikona: V.ikonaKoraka(q) })), { opis: 'Zapakiraj.', ikona: 'vrecka' }];
  const s = [...Object.entries(r.mesanica?.sestavine ?? {}).map(([i, n]) => ({ id: i, kolicina: n, ime: IME_S[i] ?? i })), ...r.koraki.filter((q) => q.sestavina).map((q) => ({ id: q.sestavina!, kolicina: q.enot, ime: IME_S[q.sestavina!] ?? q.sestavina! }))];
  const ime = IZDELKI[id].imenovalnik[0];
  return { id, ime: ime[0]!.toUpperCase() + ime.slice(1), sestavine: s, porcije: kolicina(r.donos, id), cena: IZDELKI[id].cena, koraki: k.map((q, i) => ({ ...q, stanje: i < trenutni ? 'opravljen' : i === trenutni ? 'trenutni' : 'caka' })), pripet: false,
    zaznamki: [{ id: 'kruh', ikona: 'kruh', izbran: true }, { id: 'sladko', ikona: 'krof' }, { id: 'pite', ikona: 'pita' }, { id: 'slano', ikona: 'pica' }, { id: 'torte', ikona: 'torta' }, { id: 'pijace', ikona: 'kakav' }], prejsnji: true, naslednji: true, ...x };
}
const knjiga = (a: V.ModelKnjige, b?: V.ModelKnjige, smer: 1 | -1 = 1) => async (): Promise<Object3D> => {
  const i = await naloziIkone(), k = new V.Knjiga(); k.nastavi(a, i); if (b) k.nastavi(b, i, smer); k.koren.userData.posodobi = (dt: number) => k.posodobi(dt); return k.koren;
};
const oblacek = (f: (o: V.Oblacek, i: V.Ikone) => void, s: V.SmerRepka = 'desno') => async (): Promise<Object3D> => {
  const i = await naloziIkone(), o = new V.Oblacek(s); f(o, i); const m = new Mesh(new BoxGeometry(0.01, 0.01, 0.01), new MeshBasicMaterial({ color: new Color(0xff0000) })); o.koren.add(m); return o.koren;
};
const potrdi: V.Potrditev = { naslov: 'Izbrišem 1. mesto?', besedilo: 'Izgubiš 4 dni, 9 zvezdic in 128 kovancev. Tega ne moreš razveljaviti.', da: 'Izbriši', ne: 'Obdrži', nevarno: true };
const mesta: V.ModelMest = { izbrano: 0, nazaj: true, mesta: [{ dan: 4, poglavje: POGL[0]!, poglavjeSt: 0, zvezdice: 9, kovanci: 128, tezavnost: 'srednja' }, { dan: 27, poglavje: POGL[4]!, poglavjeSt: 4, zvezdice: 71, kovanci: 1420, tezavnost: 'tezka', opozorilo: 'Zapis je poškodovan. Obnovi zadnjo kopijo.' }, null] };
const nast: V.ModelNastavitev = { glasba: 6, ucinki: 10, zvok: true, polozaj: 'stojim', visinaCm: 92, vibracije: true, tezavnost: 'srednja' };
const vsi = (n: number): V.GostNaTabli[] => ([
  { id: 'marica', ime: 'Marica', potrpljenje: 0.9, prvi: true, vrstice: [{ id: 'krof', kolicina: 2, pripravljeno: true }] }, { id: 'vid', ime: 'Vid', barva: '#C98A12', potrpljenje: 0.5, vrstice: [{ id: 'sendvic', kolicina: 1 }, { id: 'sok', kolicina: 2 }] },
  { id: 'ana', ime: 'Ana', potrpljenje: 0.2, vrstice: [{ id: 'caj', kolicina: 1 }, { id: 'kruh', kolicina: 1 }, { id: 'potica', kolicina: 3 }], opomba: 'Čaj brez limone' }, { id: 'pika', ime: 'Pika', barva: '#C9452F', potrpljenje: 0.8, vrstice: [{ id: 'torta', kolicina: 1 }], opomba: 'Roza krema, 5 svečk' },
  { id: 'maja', ime: 'Maja', potrpljenje: null, vrstice: [{ id: 'mafin', kolicina: 4 }, { id: 'piskot', kolicina: 6 }, { id: 'rogljicek', kolicina: 2 }, { id: 'zemlja', kolicina: 3 }] }, { id: 'brin', ime: 'Brin', potrpljenje: 0.65, vrstice: [{ id: 'burek', kolicina: 4 }] }] as V.GostNaTabli[]).slice(0, n);
const dos = [['Prva peka', 'Speci prvi izdelek.', 1, 1], ['Zlata skorja', 'Speci 50 izdelkov brez zažganega kosa.', 32, 50], ['Mojster štrudlja', 'Zvij 10 jabolčnih štrudljev.', 10, 10], ['Vse po receptu', 'Pripravi vseh 19 izdelkov.', 7, 19], ['Polna pečica', 'V isti pečici speci šest kosov naenkrat.', 0, 1], ['Hitre roke', 'Pripravi 12 prest v enem dnevu.', 3, 12]] as const;

export const galerija: Record<string, () => Object3D | Promise<Object3D>> = {
  meni: z('zaslon', (p, i) => V.zaslonMeni(p, { nadaljujPodnapis: '4. dan • Majhna pekarna', zvezdice: 9, kovanci: 128 }, i), 'prosto'),
  meniNov: z('zaslon', (p, i) => V.zaslonMeni(p, { nadaljujPodnapis: '1. dan • Majhna pekarna', zvezdice: 0, kovanci: 0, onemogoceno: { neskoncni: 'Po 6. dnevu', minigre: 'Odpre se po 2. dnevu.' } }, i), 'nadaljuj'),
  mesta: z('zaslon', (p, i) => V.zaslonMest(p, mesta, i)), brisanje: z('zaslon', (p, i) => V.zaslonMest(p, { ...mesta, potrditev: potrdi }, i), 'potrdi'),
  novaIgra: z('zaslon', (p, i) => V.zaslonNoveIgre(p, { mesto: 2, izbrana: 'srednja' }, i)),
  dnevi: z('zaslon', (p, i) => V.zaslonDni(p, { poglavja: POGL, zvezdice: 25, dnevi: Array.from({ length: 30 }, (_, k) => ({ zvezdice: k < 10 ? [3, 2, 3, 1, 3, 3, 2, 3, 3, 2][k]! : 0, odklenjen: k < 11, trenutni: k === 10 })) }, i), 'dan.4'),
  uvod: z('zaslon', (p, i) => V.zaslonUvod(p, { dan: 4, poglavje: POGL[0]!, poglavjeSt: 0, naslov: 'Dva krofa za Marico', zgodba: 'Gospa Marica že od otroštva obožuje krofe. Danes jo preseneti s svežima, polnima marmelade.', cilj: 'Postrezi Marici dva krofa.', izziva: ['Postrezi pet gostov brez napake.', 'Zasluži vsaj 40 kovancev.'], novRecept: { id: 'krof', ime: 'Krof' }, najboljse: 2 }, i)),
  uvodBrez: z('zaslon', (p, i) => V.zaslonUvod(p, { dan: 30, poglavje: POGL[4]!, poglavjeSt: 4, naslov: 'Slovesno odprtje velike mestne pekarne', zgodba: 'Na praznovanje pridejo vsi tvoji stari znanci. Pripravi vitrino, prižgi luči in postrezi vsakemu njegov najljubši izdelek. Na koncu se vrne Marica in naroči dva krofa, tako kot nekoč.', cilj: 'Postrezi dvanajst gostov in Marici izroči dva krofa.', izziva: ['Noben gost naj ne odide praznih rok, tudi če je vrsta zelo dolga.', 'Zasluži vsaj 180 kovancev.'] }, i)),
  povzetek: z('zaslon', (p, i) => V.zaslonPovzetek(p, { uspeh: true, naslov: '4. dan je uspel!', podnaslov: 'Marica si je oba krofa pospravila v torbico.', zasluzek: 46, gostje: 6, zvezdice: [{ opis: 'Postrezi Marici dva krofa.', dosezeno: true }, { opis: 'Postrezi pet gostov brez napake.', dosezeno: true }, { opis: 'Zasluži vsaj 50 kovancev.', dosezeno: false }], nagrada: 'Nagrada: 20 kovancev in koralni predpasnik', odklep: { id: 'caj', besedilo: 'Jutri odkleneš čaj.' }, naprej: true }, i)),
  neuspeh: z('zaslon', (p, i) => V.zaslonPovzetek(p, { uspeh: false, naslov: 'Skoraj ti je uspelo.', podnaslov: 'Manjkal je še en krof. Zaloge lahko pripraviš vnaprej.', zasluzek: 21, gostje: 3, odhodi: 2, zvezdice: [{ opis: 'Postrezi Marici dva krofa.', dosezeno: false }, { opis: 'Postrezi pet gostov brez napake.', dosezeno: false }, { opis: 'Zasluži vsaj 50 kovancev.', dosezeno: false }], naprej: false }, i)),
  neskoncni: z('zaslon', (p, i) => V.zaslonPovzetek(p, { uspeh: true, naslov: 'Neskončni dan je končan', zasluzek: 312, gostje: 41, zvezdice: [], rekord: { besedilo: 'Prišlo je devet valov gostov.', nov: true }, naprej: true, naprejNapis: 'Še enkrat' }, i)),
  slavje: z('zaslon', (p, i) => V.zaslonSlavje(p, { zvezdice: 78, sporocilo: 'Iz majhne pekarne je zrasla velika mestna pekarna. Marica je spet dobila svoja dva krofa.', gostje: 412, kovanci: 2315, poglavja: POGL.map((ime, k) => ({ ime, zvezdice: [18, 17, 15, 16, 12][k]!, opis: ['Prvi krofi za Marico', 'Šolska skupina', 'Topel kakav', 'Izletniki v valovih', 'Slovesno odprtje'][k]! })) }, i)),
  premor: z('premor', (p, i) => V.zaslonPremor(p, {}, i), 'kako'), premorOkno: z('premor', (p, i) => V.zaslonPremor(p, { potrditev: { naslov: 'Zaključim dan?', besedilo: 'Prejeti kovanci ostanejo. Cilj dneva še ni dosežen.', da: 'Zaključi', ne: 'Nadaljuj' } }, i)),
  nastavitve: z('zaslon', (p, i) => V.zaslonNastavitve(p, nast, i)),
  trgovina: z('zaslon', (p, i) => V.zaslonTrgovina(p, { kovanci: 128, vnosi: [{ id: 'pecica', ime: 'Dodatna pečica', ikona: 'pecica', stopnja: 1, najvisja: 2, ucinek: 'Peči lahko dva pekača hkrati. Vsaka pečica ima svojo uro.', cena: 120 }, { id: 'mesalnik', ime: 'Hitrejši mešalnik', ikona: 'mesalnik', stopnja: 2, najvisja: 2, ucinek: 'Testo je pripravljeno v polovici časa.' }, { id: 'vitrina', ime: 'Večja vitrina', ikona: 'vitrina', stopnja: 0, najvisja: 2, ucinek: 'Doda šest prodajnih mest.', cena: 180, zaklep: 'Manjka ti 52 kovancev' }, { id: 'robot', ime: 'Robot Drobtinček', ikona: 'robot', stopnja: 0, najvisja: 1, ucinek: 'Na ukaz odnese pladenj do proste police.', cena: 200, zaklep: 'Odpre se 8. dan' }] }, i)),
  okraski: z('zaslon', (p, i) => V.zaslonOkraski(p, { kovanci: 128, skupina: 'stene', izbrana: 'c', skupine: [['stene', 'Stene'], ['tla', 'Tla'], ['pult', 'Pult'], ['luci', 'Luči'], ['rastline', 'Rastline'], ['izvesek', 'Izvesek'], ['predpasnik', 'Predpasnik']].map(([id, ime]) => ({ id: id!, ime: ime!, ikona: id! })), razlicice: [{ id: 'a', ime: 'Vaniljeve ploščice', barve: ['#F7DDAE'], cena: 0, kupljeno: true, vRabi: true }, { id: 'b', ime: 'Mint in smetana', barve: ['#BFE3D3', '#FFF6E3'], cena: 40, kupljeno: true, vRabi: false }, { id: 'c', ime: 'Koralne črte', barve: ['#F9B9A6', '#FFF0D4', '#C9503C'], cena: 60, kupljeno: false, vRabi: false }, { id: 'd', ime: 'Mestna medenina', barve: ['#1F6A63', '#2B7D72', '#D9A441'], cena: 120, kupljeno: false, vRabi: false, zaklep: 'Odpre se 25. dan' }], predogled: true, potrdiNapis: 'Kupi za 60' }, i)),
  dosezki: z('zaslon', (p, i) => V.zaslonDosezki(p, { skupina: 'peka', opravljenih: 8, vseh: 26, seznam: dos.map(([ime, opis, vrednost, cilj]) => ({ ime, opis, vrednost, cilj, dosezen: vrednost >= cilj })) }, i)),
  minigre: z('zaslon', (p, i) => V.zaslonMiniIger(p, { mirnaVaja: true, igre: [{ id: 'lov', ime: 'Lovljenje s skledo', opis: 'Ujemi prave sestavine.', ikona: 'skleda', rekord: '24 točk' }, { id: 'okras', ime: 'Hitro okraševanje', opis: 'Čim natančneje posnemi vzorec.', ikona: 'okrasi', rekord: '86 %' }, { id: 'preste', ime: 'Oblikovanje prest', opis: 'Sledi poti testa.', ikona: 'prekrizaj' }, { id: 'spomin', ime: 'Preizkus spomina', opis: 'Zapomni si naročilo in ga sestavi.', ikona: 'oko' }, { id: 'pecice', ime: 'Izziv s pečicami', opis: 'Pravočasno prestavljaj pladnje.', ikona: 'pecica', zaklep: 'Od 6. dne' }] }, i)),
  navodila: z('zaslon', (p, i) => V.zaslonNavodil(p, { ime: 'Lovljenje s skledo', ikona: 'skleda', mirna: false, cilj: 'Ujemi 20 pravih sestavin v 45 sekundah.', koraki: [{ ikona: 'stranski', besedilo: 'Drži stranski gumb in primi skledo.' }, { ikona: 'moka', besedilo: 'Lovi sestavine, ki jih kaže recept.' }, { ikona: 'opozorilo', besedilo: 'Napačnim sestavinam se izogni.' }] }, i)),
  rezultat: z('zaslon', (p, i) => V.zaslonRezultata(p, { ime: 'Lovljenje s skledo', ikona: 'skleda', naslov: 'Odlično!', rezultat: '24 točk', opis: 'V skledi je 24 sestavin. Dve sta ušli.', ocena: 2, novRekord: true }, i)),
  pomoc: z('pomoc', (p, i) => V.zaslonPomoc(p, { naslov: 'Oblikuj krof', povedi: ['Položi dlan na testo.', 'Z njo dvakrat zakroži, da nastane kroglica.', 'Nato krof odloži v cvrtnik.'], ikona: 'oblikuj' }, i)),
  vadnica: z('vadnica', (p, i) => V.tablaVadnice(p, { naslov: 'Kako igram?', povedi: ['Drži stranski gumb.', 'Primi valjar.'], korak: 1, korakov: 9 }, i), 'preskoci'),
  vadnicaUspeh: z('vadnica', (p, i) => V.tablaVadnice(p, { naslov: 'Odlično!', povedi: ['Valjar je v tvoji roki.'], korak: 1, korakov: 9, uspeh: true, preskoci: false }, i)),
  kako: z('kako', (p, i) => V.tablaKakoIgram(p, { gumbi: true }, i)), kakoStalna: z('kako', (p, i) => V.tablaKakoIgram(p, { gumbi: false }, i)),
  narocilo1: oblacek((o, i) => o.nastaviNarocilo({ vrstice: [{ id: 'krof', napis: '2 krofa' }] }, i)),
  narocilo3: oblacek((o, i) => o.nastaviNarocilo({ vrstice: [{ id: 'rogljicek', napis: '3 rogljički', pripravljeno: true }, { id: 'caj', napis: '1 čaj' }, { id: 'palacinka', napis: '2 palačinki' }], zelje: [{ ikona: 'limona', napis: 'Brez limone' }, { ikona: 'svecka', napis: '2 svečki', izpolnjeno: true }], embalaza: { vrsta: 'skatla', napis: 'V škatlo' } }, i), 'levo'),
  govor: oblacek((o) => o.nastaviGovor({ ime: 'Marica', stavek: 'Še en krof, prosim.' })), govorDolg: oblacek((o) => o.nastaviGovor({ ime: 'Oskar', stavek: 'Skorja je hrustljava, sredica pa mehka kot oblak. To si bom zapisal v beležko.' }), 'levo'),
  tabla: z('tablaNarocil', (p, i) => V.tablaNarocil(p, { gostje: vsi(6) }, i)), tablaPrazna: z('tablaNarocil', (p, i) => V.tablaNarocil(p, { gostje: [] }, i)),
  stanje: z('stanje', (p, i) => V.tablaStanja(p, { naslov: '4. dan', ura: '8.40', delezDneva: 0.4, gostje: 'Še 5 gostov', kovanci: 128, zvezdice: 1, cilj: { besedilo: 'Postrezi Marici dva krofa.', vrednost: 1, cilj: 2 } }, i)),
  obvestilo: z('obvestilo', (p, i) => V.trakObvestila(p, { vrsta: 'dosezek', naslov: 'Nov dosežek: Zlata skorja', besedilo: 'Speci 50 izdelkov brez zažganega kosa.' }, i)), shranjeno: z('obvestilo', (p, i) => V.trakObvestila(p, { vrsta: 'shranjeno', naslov: 'Shranjeno' }, i)),
  napaka: z('obvestilo', (p, i) => V.trakObvestila(p, { vrsta: 'napaka', naslov: 'Igra se trenutno ne shranjuje', besedilo: 'Shramba brskalnika je polna. Sprosti prostor in poskusi znova.' }, i)),
  sumniki: z('sumniki', (p, i) => V.zaslonSumnikov(p, {}, i)), zmogljivost: z('zmogljivost', (p) => V.tablaZmogljivosti(p, { ms: 11.4, fps: 72, p95: 13.1, klici: 128, trikotniki: 214_300, dodatno: '6 gostov, 3 pečice, robot' })),
  knjiga: knjiga(recept('kruh', 3)), knjigaPica: knjiga(recept('pica', 5)), knjigaZaklep: knjiga(recept('strudelj', -1, { zaklep: 'Štrudelj odkleneš na začetku 9. dne.' })), knjigaObrat: knjiga(recept('kruh', 3), recept('krof', 2)),
  kartica: async () => { const i = await naloziIkone(), k = new V.KarticaRecepta(); k.nastavi({ id: 'krof', ime: 'Krof', korak: 1, korakov: 6, trenutni: { opis: 'Dodaj sestavine v skledo.', ikona: 'skleda' }, naslednji: 'Testo razdeli na štiri kose.', sestavine: [{ id: 'moka', kolicina: 1, ime: 'moka', dodano: true }, { id: 'jajce', kolicina: 1, ime: 'jajce' }, { id: 'mleko', kolicina: 1, ime: 'mleko' }, { id: 'kvas', kolicina: 1, ime: 'kvas' }] }, i); return k.koren; },
  kartica2: async () => { const i = await naloziIkone(), k = new V.KarticaRecepta(); k.nastavi({ id: 'burek', ime: 'Burek', korak: 5, korakov: 8, trenutni: { opis: 'Zvij testo v dolgo vrv.', ikona: 'vrv' }, naslednji: 'Vrv zavij v polža.' }, i); return k.koren; },
};
