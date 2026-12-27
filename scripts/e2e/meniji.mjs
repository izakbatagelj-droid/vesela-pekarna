// Pritisne VSAK gumb vsakega zaslona z žarkom, preveri učinek in pot nazaj v igro samo z gumbi na ploščah. Na koncu še tipke Y, A, X in table v prostoru.
// Začetno stanje posameznega zaslona pripravi razvojni ukaz (povzetek, slavje ...), vsi pritiski pa so pravi.
import { zacniDan } from './igralec.mjs';
const { e } = await zacniDan(12, { kovanci: 700 }); const slabo = [], ok = (p, b) => { if (!p) { slabo.push(b); console.log('  ✗', b); } }; const samo = process.argv[2];
const DAN = "a.g.zacniDan({nacin:'zgodba',dan:12,seme:7});", pov = (z, x = '') => `${DAN}const t=a.g.tek;t.koncan=true;t.stat.postrezenih=4;t.cilji=[${z},true,false];${x}a.sklad=[];a.odpri('povzetek')`;
const sklad = (z, iz = 'meni', x = '') => `${iz === 'meni' ? '' : DAN}${x}a.sklad=[];a.odpri('${iz}');a.odpri('${z}',true)`;
const ZASLONI = {
  mesta: `${DAN}a.sklad=[];a.odpri('meni');a.odpri('mesta',true)`, 'mesta: brisanje': `${DAN}a.sklad=[];a.odpri('meni');a.potrdiBrisanje=1;a.odpri('mesta',true)`, 'mesta: prvi zagon': "a.mesto=null;a.g.zapustiDan();a.sklad=[];a.odpri('mesta')", novaIgra: "a.sklad=[];a.odpri('mesta');a.novaIgraNa=2;a.odpri('novaIgra',true)",
  'meni: brez dneva': "a.g.zapustiDan();a.sklad=[];a.odpri('meni')", 'meni: dan teče': `${DAN}a.sklad=[];a.odpri('meni')`, dnevi: sklad('dnevi'), uvod: sklad('uvod', 'meni', "a.g.zapustiDan();a.izbranDan=3;a.izbranNacin='zgodba';"),
  'povzetek: uspeh': pov(true, 'a.g.profil.dan=13;'), 'povzetek: neuspeh': pov(false), 'povzetek: neskončni': "a.g.zacniDan({nacin:'neskoncni',seme:7});a.g.tek.koncan=true;a.sklad=[];a.odpri('povzetek')", slavje: "a.g.zapustiDan();a.sklad=[];a.odpri('slavje')",
  dobava: "a.g.profil.nastavitve.dobava=true;a.g.profil.zaloga={};a.g.zacniDan({nacin:'zgodba',dan:12,seme:7});a.sklad=[];a.odpriDobavo()", 'dobava: sredi dneva': "a.g.profil.nastavitve.dobava=true;a.g.profil.dan=30;a.g.profil.zaloga={};a.g.zacniDan({nacin:'zgodba',dan:30,seme:7});a.g.odpriPekarno();a.sklad=[];a.odpriDobavo()",
  premor: `${DAN}a.sklad=[];a.odpri('premor')`, 'premor: zaključek': `${DAN}a.sklad=[];a.potrdiZakljucek=true;a.odpri('premor')`, 'premor: prosto': "a.g.zacniDan({nacin:'prosto'});a.sklad=[];a.odpri('premor')", 'premor: vadnica': "a.zacniVadnico(()=>a.odpri('meni'));a.odpri('premor')",
  nastavitve: sklad('nastavitve', 'premor', 'a.g.profil.nastavitve.visinaPulta=.8;a.g.profil.nastavitve.glasba=.5;a.g.profil.nastavitve.ucinki=.5;'), trgovina: sklad('trgovina'), okraski: sklad('okraski'), 'okraski: izbrana druga': sklad('okraski', 'meni', 'a.okrasIzbran=2;a.predogled=true;'), dosezki: sklad('dosezki'), mini: sklad('mini'), miniNavodila: "a.sklad=['meni'];a.odpri('mini');a.miniId='presta';a.odpri('miniNavodila',true)",
  miniRezultat: "a.miniId='presta';a.zacniMini();a.mini.koncaj();a.posodobiMini(.01)", 'vprasanje: mini igra': "a.miniId='presta';a.zacniMini();a.preklopiPremor()", pomoc: `${DAN}a.sklad=[];a.odpri('pomoc')`, knjiga: `${DAN}a.knjigaRecept='krof';a.sklad=[];a.odpri('knjiga')`, kako: sklad('kako', 'premor'), sumniki: `${DAN}a.sklad=['premor'];a.odpri('nastavitve');a.odpri('sumniki',true)`, 'vprasanje: prekinitev': `${DAN}a.sklad=[];a.odpri('meni');a.klikMeni('neskoncni')`,
};
await e.p.evaluate(() => { window.__hramba = JSON.stringify(Object.fromEntries(Object.entries(localStorage))); });
/** Isto izhodišče pred vsakim pritiskom: prvotni zapis igre, zaprti meniji, brez mini igre. */
const pripravi = (koda) => e.igra(`(a)=>{a.mesto=null;localStorage.clear();for(const[k,v]of Object.entries(JSON.parse(window.__hramba)))localStorage.setItem(k,v);if(a.vadnica.aktivna){a.poVadnici=null;a.zakljuciVadnico(true)}if(a.mini){a.mini.dispose();a.mini.koren.removeFromParent();a.mini=null;a.vidnostSveta()}a.zapri();a.odlozen=null;a.potrdiBrisanje=null;a.predogled=false;a.okrasSkupina='stene';a.okrasIzbran=0;a.dosSkupina='peka';a.dosStran=0;a.miniMirna=false;a.trgSporocilo='';a.g.zapustiDan();a.nalozi(1);${koda}}`);
const podpis = () => e.igra("(a)=>JSON.stringify([a.kosarica,a.dobSporocilo,a.g.tek?.kombi,a.g.tek?.jutro,a.zaslon,a.sklad,a.mesto,a.g.profil.nastavitve,a.g.profil.videz,a.g.profil.kovanci,a.g.profil.nadgradnje,a.g.profil.tezavnost,a.g.tek?.nacin,a.g.tek?.dan,a.g.tek?.koncan,a.g.tek?.pripet,a.g.premor,a.mini?.id,a.mini?.stanje.faza,a.vadnica.aktivna,a.knjigaRecept,a.dosSkupina,a.dosStran,a.okrasSkupina,a.okrasIzbran,a.predogled,a.miniMirna,a.miniId,a.potrdiBrisanje,a.potrdiZakljucek,a.trgSporocilo,a.novaTezavnost,a.izbranDan,a.odprta?.gumbi.map(g=>g.id+(g.onemogocen?'-':''))])");
/** Že izbrana možnost pravilno ne spremeni ničesar. */
const ZE_IZBRANO = /^(skupina\.(stene|peka)|razlicica\.0|tezavnost\.srednja|polozaj\.stojim|visina\.umeri|zaznamek\.krof)$/;
const NAZAJ = [/^nadaljuj$/, /^brez$/, /^odpri$/, /^preklici$/, /^zapri$/, /^nazaj$/, /^mesto\.\d\.nadaljuj$/, /^zacni$/, /^preskoci/, /^mesto\.\d\.nova$/, /^meni$/, /^ponovi$/];
const vIgri = () => e.igra('(a)=>!a.zaslon&&!!(a.g.tek||a.mini)'); const poti = new Set(); let pritiskov = 0;
/** Iz trenutnega zaslona pride v igro samo z gumbi na ploščah. */
async function vrnitev(od) {
  const pot = []; for (let k = 0; k < 7; k++) {
    if (await vIgri()) { console.log(`    pot v igro od »${od}«: ${pot.join(' → ') || 'takoj'}`); return; } const s = await e.igra('(a)=>({z:a.zaslon,g:a.odprta?.gumbi.filter(g=>!g.onemogocen).map(g=>g.id)??[]})');
    const kand = NAZAJ.flatMap((r) => s.g.filter((g) => r.test(g))).filter((g) => !pot.includes(`${s.z}:${g}`)); if (!kand.length) break; pot.push(`${s.z}:${kand[0]}`); await e.klik(kand[0]);
  } ok(await vIgri(), `slepa ulica od »${od}«: ${pot.join(' → ')}`);
}
/** Gumbi ne rabijo prostora: brez njega je programski izris nekajkrat hitrejši. */
const brezSveta = (b) => e.igra('(a,b)=>{a.__v??=a.vidnostSveta;a.vidnostSveta=b?()=>{a.__v();a.prizor.koren.visible=a.gostje.koren.visible=false}:a.__v;a.vidnostSveta()}', b);
try {
  await brezSveta(true); await e.p.setViewportSize({ width: 200, height: 150 });
  for (const [ime, koda] of Object.entries(ZASLONI)) {
    if (samo && samo !== 'tipke' && !ime.startsWith(samo)) continue; if (samo === 'tipke') break;
    await pripravi(koda); await e.slicic(2); const g = await e.igra('(a)=>a.odprta?.gumbi.map(g=>({id:g.id,x:!!g.onemogocen}))'); if (!g?.length) { ok(false, `${ime}: zaslon nima gumbov`); continue; } console.log(`${ime}: ${g.length} gumbov`);
    // enaki gumbi seznama (dnevi, recepti) delajo po istem pravilu: prvi, srednji in zadnji odklenjeni ter en zaklenjen
    const dni = g.filter((x) => x.id.startsWith('dan.')), od = dni.filter((x) => !x.x), izbor = new Set([od[0], od[od.length >> 1], od.at(-1), dni.find((x) => x.x)]);
    for (const { id, x } of g.filter((q) => !q.id.startsWith('dan.') || izbor.has(q))) {
      await pripravi(koda); await e.slicic(2); if (!(await e.igra('(a,id)=>a.odprta.gumbi.some(g=>g.id===id)', id))) { ok(false, `${ime}: gumb ${id} je izginil`); continue; }
      const p = await podpis(); await e.klik(id); pritiskov++; const q = await podpis();
      if (x) ok(p === q, `${ime}/${id}: onemogočen gumb je nekaj naredil`); else ok(p !== q || ZE_IZBRANO.test(id) || (ime.endsWith('druga') && id === 'razlicica.2'), `${ime}/${id}: gumb nima učinka`);
      const kam = await e.igra("(a)=>`${a.zaslon??(a.mini?'mini igra':a.vadnica.aktivna?'vadnica':'igra')}|${a.sklad.join('>')}|${!!a.g.tek}|${!!a.mesto}`"); if (!poti.has(kam)) { poti.add(kam); await vrnitev(`${ime}/${id} (${kam})`); }
    }
  }
  if (!samo || samo === 'tipke') {
    await brezSveta(false);
    console.log('tipke'); const zas = async () => (await e.stanje()).zaslon, Y = () => e.pritisni('leva', 'y-button');
    for (const [ime, koda] of Object.entries(ZASLONI)) { if (/^(mesta: prvi|meni|povzetek|slavje|premor: vad)/.test(ime)) continue; await pripravi(koda); await e.slicic(2); const p = await podpis(); await Y(); ok(p !== (await podpis()), `Y na zaslonu »${ime}« ne stori ničesar`); }
    await pripravi(ZASLONI['okraski: izbrana druga']); await Y(); ok(!(await e.igra('(a)=>a.predogled')), 'Y iz okraskov prekliče predogled');
    await pripravi(ZASLONI.pomoc); await e.pritisni('leva', 'x-button'); ok((await zas()) === 'knjiga', 'X iz pomoči odpre knjigo'); await e.pritisni('desna', 'a-button'); ok((await zas()) === 'pomoc', 'A iz knjige odpre pomoč'); await e.pritisni('desna', 'a-button'); ok(await vIgri(), 'A zapre pomoč');
    // teleport z odprto knjigo ne sme premakniti igralca; po obratu se izgubljena plošča vrne pred oči
    await pripravi(ZASLONI.knjiga); const m0 = await e.igra('(a)=>a.teleport.mesto'); await e.palica('leva', 0, -1); await e.palica('leva', 0, 0); ok((await e.igra('(a)=>a.teleport.mesto')) === m0, 'z odprto knjigo ni teleporta'); for (let k = 0; k < 5; k++) { await e.palica('desna', 1, 0); await e.palica('desna', 0, 0); } await e.cakaj(2.2);
    ok(await e.igra('(a)=>{const v=a.odprta.koren.position.clone().sub(a.glava).setY(0).normalize();return v.x*a.smer.x+v.z*a.smer.z>.6}'), 'plošča se po obratu vrne pred igralca'); for (let k = 0; k < 5; k++) { await e.palica('desna', -1, 0); await e.palica('desna', 0, 0); }
    // table v prostoru: tablica ob lutki, kartica recepta, preskok vadnice
    const tabla = (polje, id) => e.klik(id, 'desna', polje);
    await pripravi(`${DAN}a.teleport.postavi(9)`); for (const id of ['trgovina', 'okraski']) { await tabla('tTrgovina', id); ok((await zas()) === id, `tablica odpre ${id}`); await e.klik('nazaj'); ok(await vIgri(), `iz ${id} nazaj v dan`); }
    await pripravi("a.zacniVadnico(()=>a.odpri('meni'))"); await e.slicic(3); await tabla('tVadnica', await e.igra('(a)=>a.tVadnica.gumbi[0].id')); ok((await zas()) === 'meni', 'vadnico je mogoče preskočiti');
    // meniji ob stenah in napravah: pogled na ploščo mora biti prost (posnetki za pregled)
    for (const [i, ime] of [[4, 'pecica'], [2, 'mesanje'], [1, 'vitrina'], [7, 'okras']]) { await pripravi(`${DAN}a.teleport.postavi(${i})`); await e.glava(0, 1.6, 0); await e.p.evaluate(() => window.__xr.quaternion.set(0, 0, 0, 1)); await e.slicic(3); await e.igra(`(a)=>a.teleport.postavi(${i})`); await e.slicic(2); await Y(); await e.slika(`premor-${ime}.png`); await e.klik('nadaljuj'); ok(await vIgri(), `premor ob postaji ${ime}`); }
  }
  console.log(`Pritisnjenih gumbov: ${pritiskov}, preverjenih poti nazaj: ${poti.size}, napak: ${slabo.length}`); console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 4)); console.log(e.napake.length || slabo.length ? 'NEUSPEH' : 'USPEH'); if (e.napake.length || slabo.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => '')); await e.slika('napaka-meniji.png').catch(() => {}); console.log(slabo, e.napake.slice(0, 4)); process.exitCode = 1; }
await e.zapri(); process.exit();
