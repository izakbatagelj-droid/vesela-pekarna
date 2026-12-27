// Cel dan od menija do rezultata in naslednjega dneva, SAMO z gibi in gumbi obeh krmilnikov: npm run build && node scripts/e2e/dan.mjs [1] [6] ...
// 1. dan se začne s prazno shrambo (nova igra, preskok vadnice). Poznejši dan začne iz shranjenega položaja, ki ga izpiše.
// Stanje igre se le bere: straža spodaj vrže napako, če bi preizkus sam poklical ukaz pravil, menija ali interakcije.
import { zazeni } from './orodja.mjs'; import { IgralecXR, shranjeno } from './igralec.mjs';
const DNEVI = process.argv.slice(2).map(Number).filter(Boolean), izbor = DNEVI.length ? DNEVI : [1, 6];
/** Kar izkušen igralec speče, še preden pride prvi gost. */
const VNAPREJ = { 1: 'zemlja', 6: 'zemlja' }, PIJACE = ['caj', 'kakav', 'sok'], G = 'desna', D = 'leva';
let e, i; const preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); };
const beri = (izraz, arg) => e.igra(`(a,x)=>{const g=a.g;return ${izraz}}`, arg);

/** Med vsakim branjem stanja so ukazi zaklenjeni; hkrati šteje prave vhode krmilnikov. */
async function straza() {
  await e.p.evaluate(() => {
    const a = window.__pekarna, zakleni = (o, dovoljeno) => { const P = Object.getPrototypeOf(o); for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k === 'constructor' || typeof d.value !== 'function') continue; const f = d.value; if (dovoljeno.test(k)) { P[k] = function (...x) { const b = window.__bere; window.__bere = false; try { return f.apply(this, x); } finally { window.__bere = b; } }; continue; } /* bralec sme klicati svoje notranje pomočnike */ P[k] = function (...x) { if (window.__bere) throw new Error(`Preizkus je poklical ukaz ${k}`); return f.apply(this, x); }; } };
    zakleni(a.g, /^(predmet|na|vRoki|vsebina|odklenjeni|stPecic|mestVitrine|imaRobota|mestoObstaja|zaprtaNaprava|lahkoNa|deskaMasa|prostoMesto|mozniRecepti|receptSklede|postajaKosa|vNapravi|stanjeNaprave|greje|ponudba|gostPriPultu|razlike|potrebe|zvezdiceDneva|stanjeNadgradnje|jeKupljen|prostaPolica|naslednjaPoteza|aktivniRecept|napredekRecepta|manjkaVSkledi)$/);
    zakleni(a, /^konica$/); zakleni(a.inter, /^svetMesta$/);
  });
  // sled: vsaka sprememba lege kosa ali vsebine rok, za razlago morebitne napake
  await e.p.evaluate(() => { const S = (window.__sled = []), z = new Map(); setInterval(() => { const g = window.__pekarna.g; if (!g.tek) return; const zdaj = new Map(g.tek.predmeti.filter((p) => p.v !== 'orodje').map((p) => [p.id, `${p.ref}#${p.id} ${p.mesto} k${p.korak ?? '-'}`])); for (const [id, v] of zdaj) if (z.get(id) !== v) S.push(`${g.tek.cas.toFixed(1)} ${v}`); for (const [id, v] of z) if (!zdaj.has(id)) S.push(`${g.tek.cas.toFixed(1)} IZGINIL ${v}`); z.clear(); for (const [k, v] of zdaj) z.set(k, v); if (S.length > 300) S.splice(0, 100); }, 30); });
  e.vhodi = { gumbi: { leva: 0, desna: 0 }, teleporti: 0 }; const gumb = e.gumb.bind(e), pojdi = e.pojdi.bind(e);
  e.gumb = (r, g, v) => { if (v) e.vhodi.gumbi[r]++; return gumb(r, g, v); }; e.pojdi = async (n) => { const prej = await beri('a.teleport.mesto'), ok = await pojdi(n); if (ok && prej !== n) e.vhodi.teleporti++; return ok; };
  e.igra = (f, arg) => e.p.evaluate(`(()=>{window.__bere=true;try{return (${f})(window.__pekarna, ${JSON.stringify(arg ?? null)})}finally{window.__bere=false}})()`);
  let ujet = ''; await e.igra("(a)=>a.g.placaj()").catch((x) => { ujet = x.message; }); if (!/poklical ukaz placaj/.test(ujet)) throw new Error('Straža ukazov ne deluje.');
}
const kosi = () => i.predmeti(), koncan = async () => beri('!g.tek||g.tek.koncan');
const POGLED = { prodaja: [0, 1.2, -1.4], vitrina: [-1.1, 1.1, -0.6], mesanje: [2.45, 1, 2.1], testo: [1.2, 0.95, 2.05], pecica: [-0.05, 1, 2], stedilnik: [-2.6, 0.95, 2.05], pijace: [3.7, 1, 0.3] };
const na = async (p) => { await i.na(p); await e.poglej(...POGLED[p]); };
const recept = (ref) => beri('a.recepti[x]', ref);
/** Umik roke iz dosega naprav. */
const umakni = (r) => i.dlan(r, r === D ? 0.45 : -0.55, 1.35, 1.35);

/* ---------- peka ---------- */
async function zmesaj(ref) {
  const m = (await recept(ref)).mesanica, s = Object.entries(m.sestavine).flatMap(([k, n]) => Array(n).fill(k)); await na('mesanje'); let r = G;
  for (const x of s) { await i.sestavinaVSkledo(r, x); r = r === G ? D : G; } const v = await beri('g.skleda.vsebina.length'); if (v !== s.length) throw new Error(`V skledi je ${v} od ${s.length} sestavin (${(await e.stanje()).obvestilo})`);
  await i.sprozi(D, 'mesalnik'); await i.cakajNa('a.g.skleda.zmes', 15);
}
/** Prenese kose po dva, po enega v vsaki roki. */
async function prenesi(ids, iz, v, mesta) { for (let j = 0; j < ids.length; j += 2) { const dva = ids.slice(j, j + 2).map((id, q) => [q ? D : G, id, mesta[j + q]]); await na(iz); for (const [r, id] of dva) await i.primiTarco(r, `p${id}`); for (const [r, id] of dva) { const p = await i.drzi(r); if (p?.id !== id) throw new Error(`${r} roka drži ${JSON.stringify(p)} namesto kosa ${id} (${iz})`); } await na(v); for (const [r, , m] of dva) await i.spustiNa(r, m); } }
async function proste(predpona, n) { const m = await beri(`Array.from({length:24},(_,k)=>x+k).filter(m=>g.mestoObstaja(m)&&!g.na(m))`, predpona); if (m.length < n) throw new Error(`Ni prostora: ${predpona} (${m.length}/${n})`); return m.slice(0, n); }
async function pecica(ids, vel) {
  let pk = await beri("g.na('pekac.testo')?.id"); if (!pk || (await beri('g.vsebina(g.predmet(x)).length', pk))) { const q = await beri("g.tek.predmeti.filter(p=>p.v==='pekac'&&!g.vsebina(p).length).map(p=>[p.id,p.mesto])[0]"); if (!q || pk) throw new Error('Ni praznega pekača.'); pk = q[0]; await na(q[1].slice(6)); await i.primiTarco(G, `p${pk}s`); await na('testo'); await i.spustiNa(G, 'pekac.testo'); }
  await na('testo'); for (let j = 0; j < ids.length; j += 2) { const dva = ids.slice(j, j + 2).map((id, q) => [q ? D : G, id, `pekac:${pk}/${(j + q) * vel}`]); for (const [r, id] of dva) await i.primiTarco(r, `p${id}`); for (const [r, , m] of dva) await i.spustiNa(r, m); }
  await i.primiTarco(G, `p${pk}s`); await na('pecica'); if (!(await beri('g.tek.pecice[0].odprta'))) await i.sprozi(D, 'pecica1'); await umakni(D); await i.spustiNa(G, 'pekac.pecica1'); await umakni(G); await i.sprozi(D, 'pecica1'); if (await beri('g.tek.pecice[0].odprta')) throw new Error('Vrata pečice se niso zaprla.'); await umakni(D);
  await i.cakajNa("a.g.stanjeNaprave('pecica1').stanje==='peceno'", 30); await i.sprozi(D, 'pecica1'); await umakni(D); await i.primiTarco(G, `p${pk}s`); return pk;
}
async function cvrtnik(ids) {
  if (await beri('g.tek.cvrtnikZaprt')) { await na('stedilnik'); await i.sprozi(G, 'cvrtnik'); } await prenesi(ids, 'testo', 'stedilnik', ids.map((_, j) => `cvrtnik.${j}`)); await i.sprozi(G, 'cvrtnik'); if (!(await beri('g.tek.cvrtnikZaprt'))) throw new Error('Cvrtnik se ni zaprl.');
  await i.cakajNa("a.g.stanjeNaprave('cvrtnik').stanje==='peceno'", 30); await i.sprozi(G, 'cvrtnik'); await prenesi(ids, 'stedilnik', 'testo', ['deska.0', 'deska.2', 'deska.3', 'deska.5']);
}
async function serija(ref) {
  const r = await recept(ref), od = await beri('g.tek.cas'); await pospraviDesko(true); await zmesaj(ref); let ids = [];
  if (r.mesanica.vrsta === 'masa') { if (ref !== 'palacinka') throw new Error(`Za ${ref} ta igralec nima postopka.`); for (let n = 0; n < r.mesanica.porcij && !(await koncan()); n++) { await na('mesanje'); await i.primiTarco(G, 'zmes'); await na('stedilnik'); await i.spustiNa(G, 'ponev.0'); const id = await beri("g.na('ponev.0').id"); for (let v = 0; v < 8; v++) { const k = r.koraki[await i.korak(id)]; if (!k) break; if (k.op === 'peci') await i.cakajNa(`a.g.predmet(${id}).korak!==${await i.korak(id)}`, 20); else await i.opravi(G, [id], k); } await prenesi([id], 'stedilnik', 'vitrina', await proste('vitrina.', 1)); } return; }
  await i.primiTarco(G, 'zmes'); await na('testo'); await i.spustiNa(G, 'deska.velika'); ids = [await beri("g.na('deska.velika').id")]; let pekac = null;
  for (let v = 0; v < 12; v++) {
    const k = r.koraki[await i.korak(ids[0])]; if (!k) break;
    if (k.op === 'peci') { if (k.naprava === 'pecica') pekac = await pecica(ids, r.velikost === 6 ? 1 : r.velikost); else await cvrtnik(ids); continue; }
    if (pekac) { await na('testo'); await i.spustiNa(G, 'pekac.testo'); pekac = null; await i.primiTarco(G, `p${ids[0]}`); await i.spustiNa(G, 'deska.velika'); }
    const prej = (await kosi()).map((p) => p.id); await na('testo'); await i.opravi(G, ids, k); if (k.kosov) { ids = (await kosi()).filter((p) => p.ref === ref && !prej.includes(p.id)).map((p) => p.id); if (ids.length !== k.kosov) throw new Error(`${k.op}: ${ids.length} kosov namesto ${k.kosov}`); }
  }
  if (pekac) { // pekač h kaplji stekla: sprožilec zloži izdelke v vitrino, nato prazen pekač nazaj k testu
    await na('vitrina'); await i.spustiNa(G, 'pekac.vitrina'); await i.sprozi(G, `p${pekac}s`); await e.cakaj(0.4); const st = (await kosi()).filter((p) => ids.includes(p.id)); if (!st.some((p) => p.mesto.startsWith('vitrina.'))) throw new Error('Sprožilec na pekaču ni zložil izdelkov v vitrino.');
    if (st.every((p) => p.mesto.startsWith('vitrina.'))) { await i.primiTarco(G, `p${pekac}s`); await na('testo'); await i.spustiNa(G, 'pekac.testo'); }
  } else await pospraviDesko();
  console.log(`    ${ref} ×${ids.length}: ${((await beri('g.tek.cas')) - od).toFixed(0)} s igre`);
}
/** Kar je v vitrini prostora, gre tja; ostanek počaka na deski, v koš gre šele, ko desko potrebuje novo testo. */
async function pospraviDesko(izprazni = false) { const k = (await kosi()).filter((p) => p.mesto.startsWith('deska.')); if (!k.length) return; const prostih = await beri('Array.from({length:24},(_,k)=>"vitrina."+k).filter(m=>g.mestoObstaja(m)&&!g.na(m)).length'), a = k.slice(0, prostih); if (a.length) await prenesi(a.map((p) => p.id), 'testo', 'vitrina', await proste('vitrina.', a.length)); if (izprazni) for (const p of k.slice(prostih)) { console.log(`    vitrina je polna: ${p.ref} v koš`); await na('testo'); await i.primiTarco(G, `p${p.id}`); await i.vrzi(G, 0.42, 1.98, 1.1); } }

/* ---------- pijače ---------- */
async function pijaca(ref, limona) {
  const r = await recept(ref); await na('pijace'); const [m] = await proste('pijace.', 1); await i.primiTarco(G, `v:${r.posoda}`); await i.spustiNa(G, m); const id = await beri('g.na(x).id', m);
  for (let v = 0; v < 8; v++) { const n = await i.korak(id), k = r.koraki[n]; if (!k) break; if (k.op === 'peci') await i.cakajNa(`a.g.predmet(${id}).korak!==${n}`, 20); else if (k.op === 'odstrani') await i.sprozi(G, `p${id}`); else await i.opravi(G, [id], k); if ((await i.korak(id)) === n) throw new Error(`${ref}: korak ${k.op} se ne zaključi (${(await e.stanje()).obvestilo})`); }
  if (limona) { await i.primiTarco(D, 'v:limona'); const p = await i.polozaj(id); await i.nad(D, p[0], p[1] + 0.14, p[2]); await e.spusti(D); if (!(await beri('g.predmet(x).limona', id))) throw new Error('Limona ni v čaju.'); }
  console.log(`    ${ref}${limona ? ' z limono' : ''}`); return id;
}

/* ---------- strežba ---------- */
const KONCAN = "p.v==='kos'&&p.stanje==='peceno'&&(p.korak??0)>=a.recepti[p.ref].koraki.length";
async function strezi() {
  const gost = await beri("(()=>{const q=g.gostPriPultu(),v=q&&a.gostje.vidi.get(q.id);return q&&v?.dosegel?{id:q.id,kdo:q.kdo,n:q.narocilo}:null})()"); if (!gost) return false; const n = gost.narocilo ?? gost.n, izbrani = [];
  const zaloga = await beri(`g.tek.predmeti.filter(p=>${KONCAN}&&/^(vitrina|deska|prodaja|pijace|pekac)/.test(p.mesto)).map(p=>({id:p.id,ref:p.ref,mesto:p.mesto,limona:!!p.limona}))`);
  for (const v of n.vrstice.filter((v) => !PIJACE.includes(v.izdelek))) { const z = zaloga.filter((p) => p.ref === v.izdelek).slice(0, v.n); if (z.length < v.n) return false; izbrani.push(...z); }
  // pijačo pripravi, ko je hrana že na voljo
  const pij = []; for (const v of n.vrstice.filter((v) => PIJACE.includes(v.izdelek))) { const z = zaloga.filter((p) => p.ref === v.izdelek && (v.izdelek !== 'caj' || p.limona === !!n.limona)).slice(0, v.n); while (z.length < v.n) z.push({ id: await pijaca(v.izdelek, v.izdelek === 'caj' && n.limona), mesto: 'pijace.' }); pij.push(...z); }
  const vsi = [...izbrani, ...pij], odvec = (await kosi()).filter((p) => p.mesto.startsWith('prodaja.') && !vsi.some((x) => x.id === p.id)); if (odvec.length) await prenesi(odvec.map((p) => p.id), 'prodaja', 'vitrina', await proste('vitrina.', odvec.length));
  const vkljuci = vsi.filter((p) => !p.mesto.startsWith('prodaja.')), po = {}; for (const p of vkljuci) { let kje = p.mesto.split('.')[0]; if (kje.startsWith('pekac:')) kje = 'vitrina'; (po[{ deska: 'testo' }[kje] ?? kje] ??= []).push(p.id); }
  for (const [kje, ids] of Object.entries(po)) await prenesi(ids, kje, 'prodaja', await proste('prodaja.', ids.length));
  await na('prodaja'); if (n.embalaza !== 'brez') { if (n.paketov > 1) throw new Error('Več paketov ta igralec ne pripravi.'); const star = await beri("g.na('paket.1')?.id"); if (star) { console.log('    zapuščena vrečka gre v koš'); await i.primiTarco(G, `p${star}`); await i.vrzi(G, 0.68, -0.07, 1.1); if (await beri('!!g.predmet(x)', star)) throw new Error('Zapuščena vrečka ni v košu.'); } await i.primiTarco(G, `v:${n.embalaza}`); await i.spustiNa(G, 'paket.1'); const v = await beri("g.na('paket.1').id"); await i.sprozi(G, `p${v}`); if (await beri('g.predmet(x)?.odprt', v) && (await beri('g.gostPriPultu()?.id===x', gost.id))) throw new Error(`Vrečka se ni zaprla (${(await e.stanje()).obvestilo})`); }
  if (!(await beri('g.gostPriPultu()?.id===x', gost.id))) { console.log(`    ${gost.kdo} je odšel med strežbo`); return true; } if (!slikano) { slikano = true; await e.slika(`dan-${dan}-strezba.png`); }
  const prej = await beri('({p:g.tek.stat.postrezenih,z:g.tek.stat.zasluzek,k:g.profil.kovanci})'); await i.sprozi(D, 'blagajna'); await e.slicic(2); const po2 = await beri('({p:g.tek.stat.postrezenih,z:g.tek.stat.zasluzek,k:g.profil.kovanci})');
  if (po2.p !== prej.p + 1) throw new Error(`Blagajna ni sprejela naročila (${gost.kdo}: ${JSON.stringify(n.vrstice)}): ${await beri('a.gostje.zadnjiStavek')}`);
  console.log(`  ✓ ${gost.kdo}: ${n.vrstice.map((v) => `${v.n}× ${v.izdelek}`).join(' + ')}${n.embalaza !== 'brez' ? ` (${n.embalaza})` : ''}, +${po2.z - prej.z} kovancev, ${(await beri('g.tek.cas')).toFixed(0)}. sekunda`); return true;
}

/* ---------- dan ---------- */
let dan = 0, slikano = false;
async function odigraj() {
  slikano = false; const zac = await beri('({k:g.profil.kovanci,z:g.profil.zvezdice[g.tek.dan-1],t:g.tek.seznam.length})'), t0 = Date.now(); if (VNAPREJ[dan]) await serija(VNAPREJ[dan]);
  while (!(await koncan())) {
    if (Date.now() - t0 > 3_300_000) throw new Error('Dan se v 55 minutah ni končal.');
    try {
      if (await strezi()) continue; const p = (await beri('g.potrebe().map(q=>q.izdelek)')).find((x) => !PIJACE.includes(x));
      if (p) await serija(p); else { await na('prodaja'); await e.cakaj(1); }
    } catch (x) { if (!(await koncan())) throw x; console.log('    dan se je iztekel med delom'); } // zadnji gost je odšel, ko je bilo testo še v rokah
  }
  await e.p.waitForFunction("window.__pekarna.zaslon==='povzetek'", null, { timeout: 30000 }); await e.cakaj(1); await e.poglej(...(await beri('(()=>{const p=a.odprta.koren.position;return[p.x,p.y,p.z]})()'))); await e.slika(`dan-${dan}-rezultat.png`);
  const s = await beri('({st:g.tek.stat,c:g.tek.cilji,z:g.profil.zvezdice[g.tek.dan-1],k:g.profil.kovanci,d:g.profil.dan,cas:g.tek.cas,gumbi:a.odprta.gumbi.map(q=>q.id)})');
  console.log(`  rezultat ${dan}. dne: postreženih ${s.st.postrezenih}/${zac.t}, odšlo ${s.st.odslo}, zažganih ${s.st.zazganih}, napak ${s.st.napak}, zaslužek ${s.st.zasluzek}, zvezdice ${s.z}, čas ${s.cas.toFixed(0)} s igre (${((Date.now() - t0) / 60000).toFixed(1)} min)`);
  preveri(s.st.postrezenih + s.st.odslo === zac.t, 'vsak napovedani gost je bil obravnavan natanko enkrat'); preveri(s.c[0] && s.z >= 1, 'glavni cilj dosežen, dan šteje'); preveri(s.st.napak === 0 && s.st.zazganih === 0, 'brez napačnih naročil in zažganih izdelkov'); preveri(s.d === dan + 1, 'odklenjen je naslednji dan');
  preveri(s.k === zac.k + s.st.zasluzek + NAGRADA[dan] + Math.max(0, s.z - 1) * 8, `kovanci se ujemajo: ${zac.k} + ${s.st.zasluzek} zaslužka + nagrade = ${s.k}`);
  const gumb = s.gumbi.find((q) => !['meni', 'ponovi'].includes(q)); await e.klik(gumb); preveri((await e.stanje()).zaslon === 'uvod' && (await beri('a.izbranDan')) === dan + 1, `»Naslednji dan« odpre uvod v ${dan + 1}. dan`); await e.slika(`dan-${dan}-naslednji.png`);
  await e.klik('odpri'); await e.cakaj(1); preveri(await beri(`((a.zaslon===null&&g.tek.cas>0.5)||(a.zaslon==='dobava'&&g.tek.jutro==='naroci'))&&g.tek.dan===x&&!g.tek.koncan&&g.tek.stat.postrezenih===0`, dan + 1), `${dan + 1}. dan teče`); preveri((await kosi()).every((p) => p.v !== 'kos'), 'nov dan začne s praznimi policami'); return s;
}
/** Nagrade iz podatkov dneva (src/data/dnevi.ts); namenoma prepisane, da se napaka v obračunu pokaže. */
const NAGRADA = { 1: 10, 2: 12, 3: 14, 4: 16, 5: 18, 6: 20, 7: 22, 9: 26, 13: 34, 14: 36, 16: 40 };
for (dan of izbor) {
  console.log(`\n--- ${dan}. dan`); if (!NAGRADA[dan]) { console.log(`NEUSPEH: ${dan}. dneva ta scenarij ne pozna.`); process.exitCode = 1; continue; }
  const hramba = dan === 1 ? {} : shranjeno(dan, 'srednja', 50); e = await zazeni({ hramba }); i = new IgralecXR(e);
  try {
    await e.pripravljeno(); await straza(); await e.vstopi();
    if (dan === 1) { await e.klik('mesto.0.nova'); await e.klik('tezavnost.srednja'); await e.klik('zacni'); preveri((await e.stanje()).vadnica === 'prijem', 'nova igra na praznem mestu začne vadnico'); await e.klik('preskoci', G, 'tVadnica'); await e.cakaj(0.3); }
    else { await e.klik('mesto.0.nadaljuj'); const p = await beri('({d:g.profil.dan,t:g.profil.tezavnost,k:g.profil.kovanci,z:g.profil.zvezdice.reduce((q,w)=>q+w,0),n:Object.values(g.profil.nadgradnje).reduce((q,w)=>q+w,0),teče:!!g.tek})'); console.log(`  začetni shranjeni položaj: 1. mesto, ${p.d}. dan, težavnost ${p.t}, kovancev ${p.k}, zvezdic ${p.z}, nadgradenj ${p.n}, dan ${p.teče ? 'že teče' : 'še ni začet'}, vadnica končana`); await e.klik('nadaljuj'); }
    preveri((await e.stanje()).zaslon === 'uvod', `uvod v ${dan}. dan`); await e.klik('odpri'); preveri(await beri('g.tek.nacin==="zgodba"&&g.tek.dan===x&&g.tek.cas<5', dan), `${dan}. dan se začne iz menija`); await i.dobava(); if (dan === 1) preveri(await beri('g.profil.zaloga.moka>0&&!g.tek.jutro'), 'jutranja dobava je odpakirana');
    await odigraj(); console.log(`  vhodi: gumbi leva ${e.vhodi.gumbi.leva}, desna ${e.vhodi.gumbi.desna}, teleportov ${e.vhodi.teleporti}`); preveri(e.vhodi.gumbi.leva > 10 && e.vhodi.gumbi.desna > 30 && e.vhodi.teleporti > 5, 'delali sta obe roki');
    console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 4)); if (e.napake.length) throw new Error('napake v konzoli'); console.log(`USPEH: ${dan}. dan`);
  } catch (x) { console.log(`NEUSPEH: ${dan}. dan:`, x.message, await e.stanje().catch(() => '')); console.log('  sled:', (await e.p.evaluate('window.__sled').catch(() => [])).slice(-45).join('\n        ')); console.log('  roki:', await i.drzi(G).catch(() => ''), await i.drzi(D).catch(() => '')); await e.slika(`napaka-dan-${dan}.png`).catch(() => {}); console.log(e.napake.slice(0, 4)); process.exitCode = 1; }
  await e.zapri();
}
process.exit();
