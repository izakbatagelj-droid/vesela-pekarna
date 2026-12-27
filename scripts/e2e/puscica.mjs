// Puščica za naslednji korak: v vadnici, pri prvi žemlji in ob cilju zunaj pogleda. Slike za pregled lege in berljivosti.
process.env.HOJA = '1'; const { zacniDan } = await import('./igralec.mjs'); const { e, i } = await zacniDan(1), preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); };
const kje = () => e.igra('(a)=>({k:a.kazalec,v:a.puscica.prikazana,z:a.puscica.zunajPogleda})');
try {
  await e.klik('odpri'); await e.cakaj(0.6); let k = await kje(); preveri(k.v && k.k.tarca === 'vir:moka', `prvi korak: »${k.k.napis}«`); preveri(k.z, 'moka je za hrbtom: puščica pred očmi pokaže smer'); await e.slika('puscica-smer.png');
  const slike = { 'vir:moka': 'moka', skleda: 'skleda', 'naprava:mesalnik': 'mesalnik', zmes: 'testo' }, r = 'desna'; await i.na('mesanje'); await e.poglej(2.45, 1.0, 2.1);
  for (let n = 0; n < 40; n++) {
    await e.cakaj(0.35); k = await kje(); if (!k.k) continue; const [v, ref] = k.k.tarca.split(':'); if (slike[k.k.tarca]) { await e.slika(`puscica-${slike[k.k.tarca]}.png`); delete slike[k.k.tarca]; }
    if (k.k.tarca === 'zmes') break; if (/Počakaj/.test(k.k.napis)) continue; console.log('   ', k.k.napis);
    if (v === 'vir') await i.sestavinaVSkledo(r, ref); else if (v === 'naprava') await i.sprozi(r, ref); else throw new Error(`nepričakovano ${k.k.tarca}`);
  }
  preveri(k.k.tarca === 'zmes', 'samo po puščici: sestavine, mešalnik, testo'); await i.primiTarco(r, 'zmes'); await e.cakaj(0.4); k = await kje(); preveri(k.k.tarca === 'mesto:deska.velika', `v roki je testo: »${k.k.napis}«`); await i.na('testo'); await e.poglej(1.2, 0.95, 2.05); await e.slika('puscica-deska.png');
  await i.spustiNa(r, 'deska.velika'); await e.cakaj(0.5); k = await kje(); preveri(/strgalo/.test(k.k.napis), `»${k.k.napis}«`); await e.slika('puscica-strgalo.png');
  const c = await e.igra('(a)=>{const g=a.g,v=[];for(const p of g.tek.predmeti)v.push([`predmet:${p.id}`,1]);for(const x of a.prizor.viri)v.push([`vir:${x.id}`,1]);for(const n of ["mesalnik","cvrtnik","vafelj","blagajna","pecica1"])v.push([`naprava:${n}`,1]);v.push(["skleda",1],["kos:0",1],["ozemalnik",1],["mesto:prodaja.3",1],["mesto:vitrina.5",1],["mesto:pekac.pecica1",1],["mesto:stojalo.0",1]);const q=a.glava.clone();return v.filter(([k])=>!a.inter.kjeJe(k,a.glava,q)||!Number.isFinite(q.x)).map(([k])=>k)}'); preveri(!c.length, `vsaka tarča ima mesto v prostoru ${c}`);
  await e.igra("(a)=>a.g.profil.namigi.push('zna:recept:zemlja')"); await e.cakaj(0.6); preveri(!(await kje()).v, 'znano stvar pusti pri miru: puščice ni');
  await e.pritisni('desna', 'a-button'); await e.cakaj(0.3); await e.pritisni('desna', 'a-button'); await e.cakaj(0.6); preveri((await kje()).v, 'po pomoči z A se za nekaj sekund vrne'); await e.cakaj(12.5); preveri(!(await kje()).v, 'nato spet izgine');
  console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 5)); console.log(e.napake.length ? 'NEUSPEH' : 'USPEH'); if (e.napake.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => ''), await kje().catch(() => '')); await e.slika('napaka-puscica.png').catch(() => {}); console.log(e.napake.slice(0, 5)); process.exitCode = 1; }
await e.zapri(); process.exit();
