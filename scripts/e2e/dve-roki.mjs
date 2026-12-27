// Dve roki pri sosednjih krofih: druga roka mora vzeti svoj kos, ne tistega iz prve roke (cvrtnik in deska, vsi pari).
import { zacniDan } from './igralec.mjs';
const { e, i } = await zacniDan(6);
try {
 await e.klik('odpri'); 
 let slabih = 0; const pari = [];
 for (const [post, mesta] of [['stedilnik', [0,1,2,3].map(k=>'cvrtnik.'+k)], ['testo', ['deska.0','deska.1','deska.2','deska.3','deska.4','deska.5']]])
  for (let a = 0; a < mesta.length; a++) for (let b = 0; b < mesta.length; b++) if (a !== b) pari.push([post, mesta, a, b]);
 for (const [post, mesta, a, b] of pari) for (const [r1, r2] of [['desna','leva']]) {
  await e.spusti('leva'); await e.spusti('desna'); await e.cakaj(0.2);
  const ids = await e.igra(`(a,m)=>{const t=a.g.tek;t.predmeti=t.predmeti.filter(p=>p.v!=='kos');const ids=m.map(x=>{const id=t.naslednjiId++,p={id,v:'kos',ref:'krof',mesto:x,varno:x,korak:3,napredek:0};t.predmeti.push(p);return id});a.g.obnoviKazalo();return ids}`, mesta);
  await i.na(post); await e.cakaj(0.3);
  await i.primiTarco(r1, 'p'+ids[a]); await i.primiTarco(r2, 'p'+ids[b]);
  const d1 = await i.drzi(r1), d2 = await i.drzi(r2), ok = d1?.id===ids[a] && d2?.id===ids[b]; if (!ok) slabih++;
  console.log(ok?'ok':'KRAJA', post, r1, mesta[a], '->', mesta[b], ok ? '' : JSON.stringify({ zelena: [ids[a], ids[b]], drzi: [d1, d2], kosi: await e.igra("(a)=>a.g.tek.predmeti.filter(p=>p.v==='kos').map(p=>[p.id,p.mesto])"), stanje: await e.stanje() }));
 }
 console.log('slabih', slabih, 'od', pari.length); console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 4)); console.log(slabih || e.napake.length ? 'NEUSPEH' : 'USPEH'); if (slabih || e.napake.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message); process.exitCode = 1; await e.slika('napaka-predaja.png').catch(() => {}); }
await e.zapri(); process.exit();
