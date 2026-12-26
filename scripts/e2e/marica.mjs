// Prvi mejnik: Marica in dva krofa, samo z vhodi krmilnikov. Uporaba: node scripts/e2e/marica.mjs [desna|leva]
import { zacniDan } from './igralec.mjs';
const G = process.argv[2] === 'leva' ? 'leva' : 'desna', D = G === 'desna' ? 'leva' : 'desna'; const { e, i } = await zacniDan(4);
const preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); };
try {
  await e.slika(`marica-uvod.png`); await e.klik('odpri'); preveri((await e.igra('(a)=>a.g.tek.dan')) === 4, 'dan 4 teče');
  await i.na('mesanje'); await e.poglej(2.45, 1.0, 2.1); let r = G; for (const s of ['moka', 'jajce', 'mleko', 'kvas']) { await i.sestavinaVSkledo(r, s); r = r === G ? D : G; } // izmenično z obema rokama
  preveri((await e.igra('(a)=>a.g.skleda.vsebina.length')) === 4, 'štiri sestavine v skledi, dodane z obema rokama'); await e.slika(`marica-mesanje-${G}.png`);
  await i.sprozi(D, 'mesalnik'); preveri(await e.igra('(a)=>a.g.tek.mesalnik.deluje'), 'mešalnik teče'); await i.cakajNa('a.g.skleda.zmes');
  await i.primiTarco(G, 'zmes'); await i.na('testo'); await e.poglej(1.2, 0.95, 2.05); await i.spustiNa(G, 'deska.velika'); const testo = (await i.predmeti()).find((p) => p.mesto === 'deska.velika').id;
  await i.orodje(G, 'strgalo'); await e.slika(`marica-delitev-${G}.png`); await i.rezi(G, testo, 3); await e.spusti(G); let k = (await i.predmeti()).filter((p) => p.ref === 'krof'); preveri(k.length === 4, 'testo razdeljeno na 4');
  for (const x of k) await i.drgni(G, x.id, { rad: 0.05 }); preveri((await i.predmeti()).filter((p) => p.ref === 'krof').every((p) => p.korak === 2), 'štiri kroglice');
  // dva krofa naenkrat, po eden v vsaki roki
  for (const [a, b] of [[0, 1], [2, 3]]) { await i.na('testo'); await i.primiTarco(G, `p${k[a].id}`); await i.primiTarco(D, `p${k[b].id}`); await i.na('stedilnik'); await e.poglej(-2.5, 0.95, 2.05); await i.spustiNa(G, `cvrtnik.${a}`); await i.spustiNa(D, `cvrtnik.${b}`); }
  await i.sprozi(G, 'cvrtnik'); preveri(await e.igra('(a)=>a.g.tek.cvrtnikZaprt'), 'cvrtnik zaprt'); await i.cakajNa("a.g.stanjeNaprave('cvrtnik').stanje==='peceno'"); await e.slika(`marica-cvrtnik-${G}.png`); await i.sprozi(G, 'cvrtnik');
  await i.primiTarco(G, `p${k[0].id}`); await i.primiTarco(D, `p${k[1].id}`); await i.na('testo'); await e.poglej(1.2, 0.95, 2.05); await i.spustiNa(G, 'deska.0'); await i.spustiNa(D, 'deska.2');
  await i.orodje(G, 'brizga'); for (const x of [k[0], k[1]]) await i.drgni(G, x.id, { rad: 0.005, y: 0.06, sprozilec: true }); await e.spusti(G); await i.orodje(G, 'sito'); for (const x of [k[0], k[1]]) await i.drgni(G, x.id, { rad: 0.03, y: 0.14 }); await e.slika(`marica-sladkor-${G}.png`); await e.spusti(G);
  preveri((await i.predmeti()).filter((p) => p.ref === 'krof' && p.korak === 5).length === 2, 'dva krofa z marmelado in sladkorjem');
  await i.primiTarco(G, `p${k[0].id}`); await i.primiTarco(D, `p${k[1].id}`); await i.na('prodaja'); await e.poglej(0, 1.35, -1.4); await i.cakajNa('a.g.gostPriPultu()?.kdo==="marica"', 90); await i.spustiNa(G, 'prodaja.1'); await i.cakajNa("a.gostje.zadnjiStavek==='Še en krof, prosim.'", 20); preveri(true, 'Marica: »Še en krof, prosim.«'); await e.slika(`marica-se-en-${G}.png`);
  const kov = await e.igra('(a)=>a.g.profil.kovanci'); await i.sprozi(G, 'blagajna'); preveri((await e.igra('(a)=>a.g.profil.kovanci')) === kov, 'delno naročilo se ne plača'); await e.cakaj(0.6);
  await i.spustiNa(D, 'prodaja.2'); await i.primiTarco(G, 'v:vrecka'); await i.spustiNa(G, 'paket.1'); const v = (await i.predmeti()).find((p) => p.v === 'paket'); await i.sprozi(G, `p${v.id}`); preveri((await i.predmeti()).filter((p) => p.mesto.startsWith(`paket:${v.id}`)).length === 2, 'oba krofa v vrečki'); await e.slika(`marica-paket-${G}.png`);
  // hkraten in dvojen pritisk z obema rokama
  const t = await i.tarca('blagajna'); await i.dlan(G, t[0], t[1], t[2]); await i.dlan(D, t[0] - 0.02, t[1] + 0.02, t[2]); await e.gumb(G, 'trigger', 1); await e.gumb(D, 'trigger', 1); await e.slicic(2); await e.gumb(G, 'trigger', 0); await e.gumb(D, 'trigger', 0); await e.slicic(1); await e.pritisni(G, 'trigger'); await e.pritisni(D, 'trigger');
  const s = await e.igra('(a)=>({k:a.g.profil.kovanci,p:a.g.tek.placana,st:a.g.tek.stat.postrezenih,c:a.g.tek.cilji[0]})'); preveri(s.p.length === 1 && s.st === 1, `plačilo natanko enkrat (+${s.k - kov} kovancev)`); preveri(s.c, 'glavni cilj 4. dne dosežen'); await e.cakaj(0.5); await e.slika(`marica-placano-${G}.png`);
  // ponovno nalaganje strani tik po plačilu
  await e.p.reload(); await e.vstopi(); await e.klik('mesto.0.nadaljuj'); await e.klik('nadaljuj'); const q = await e.igra('(a)=>({k:a.g.profil.kovanci,p:a.g.tek.placana.length,st:a.g.tek.stat.postrezenih})'); preveri(q.k === s.k && q.p === 1 && q.st === 1, 'po ponovnem nalaganju je plačilo še vedno eno');
  await i.cakajNa('a.g.gostPriPultu()&&a.g.gostPriPultu().kdo!=="marica"', 60); preveri(true, `na vrsti je naslednji gost`); await e.slika(`marica-naslednji-${G}.png`);
  console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 5), 'OPOZORILA:', [...new Set(e.opozorila)].slice(0, 5)); console.log(e.napake.length ? 'NEUSPEH' : 'USPEH');
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => '')); await e.slika(`napaka-${G}.png`).catch(() => {}); console.log(e.napake.slice(0, 5)); process.exitCode = 1; }
await e.zapri(); process.exit();
