// Vsaka kretnja vsakega recepta z gibi krmilnika. Testo in peka sta tu pripravljena z razvojnim ukazom, delo z rokami ne.
import { zacniDan } from './igralec.mjs';
const { e, i } = await zacniDan(30, { tez: 'lahka' }); const G = 'desna'; let slabih = 0; const izbor = process.argv.slice(2); await e.klik('nazaj'); await e.klik('prosto');
const opis = (id) => e.igra('(a,i)=>{const p=a.g.predmet(i);if(!p)return null;const k=a.recepti[p.ref].koraki[p.korak];return{ref:p.ref,korak:p.korak,mesto:p.mesto,op:k?.op,orodje:k?.orodje,sestavina:k?.sestavina,enot:k?.enot,kosov:k?.kosov}}', id);
const ustvari = (ref, mesto, korak = 0, x = {}) => e.igra('(a,[ref,mesto,korak,x])=>a.g.ustvari({v:"kos",ref,mesto,varno:mesto,korak,napredek:0,toplota:0,prepeka:0,stanje:"surovo",kakovost:1,...x}).id', [ref, mesto, korak, x]);
const Y = { razvaljaj: 0.03, namazi: 0.05, zvij: 0.03, polz: 0.03, vrv: 0.03, prekrizaj: 0.03, raztegni: 0.03, posuj: 0.13, prepogni: 0.03, pokrij: 0.04, zavij: 0.04, oblikuj: 0.03, gneti: 0.02 };
const korak = async (id, k) => {
  if (k.orodje) { await i.orodje(G, k.orodje); if (['noz', 'strgalo', 'modelcek'].includes(k.orodje)) await i.rezi(G, id, k.enot); else if (k.op === 'obrni') { for (let q = 0; q < 6 && (await i.korak(id)) === k.korak; q++) { const p = await i.polozaj(id); await i.konica(G, p[0], p[1] + 0.01, p[2]); await i.konica(G, p[0], p[1] + 0.14, p[2], 1); } } else await i.drgni(G, id, { rad: 0.06, y: Y[k.op] ?? 0.04 }); await e.spusti(G); }
  else if (k.sestavina) { if (k.op === 'dodaj') for (let n = 0; n < k.enot; n++) { await i.primiTarco(G, `v:${k.sestavina}`); const p = await i.polozaj(id); await i.nad(G, p[0], p[1] + 0.14, p[2]); await e.spusti(G); await e.slicic(2); } else { await i.primiTarco(G, `v:${k.sestavina}`); await i.drgni(G, id, { rad: 0.05, y: Y[k.op] }); if (await i.drzi(G)) await e.spusti(G); } }
  else await i.drgni(G, id, { rad: 0.05, y: Y[k.op] ?? 0.03 });
};
const izvedi = async (ref, mesto, od = 0) => {
  if (izbor.length && !izbor.includes(ref)) return; const op = [];
  try {
    let id = await ustvari(ref, mesto, od); await e.cakaj(0.3);
    for (let v = 0; v < 14; v++) { const k = await opis(id); if (!k?.op) break;
      if (k.op === 'peci') { await e.igra('(a,i)=>{const p=a.g.predmet(i);p.korak++;p.napredek=0;p.stanje="peceno"}', id); continue; }
      if (k.op === 'nalij') { await e.igra('(a,i)=>{const p=a.g.predmet(i);p.korak++}', id); continue; }
      const prej = (await i.predmeti()).filter((p) => p.ref === ref).map((p) => p.id); await korak(id, k); const zdaj = (await i.predmeti()).filter((p) => p.ref === ref); op.push(k.op);
      if (k.kosov) { const novi = zdaj.filter((p) => !prej.includes(p.id)); if (novi.length !== k.kosov) throw new Error(`${k.op}: ${novi.length} kosov namesto ${k.kosov}`); id = novi[0].id; await e.igra('(a,ids)=>ids.forEach(i=>a.g.odstrani(a.g.predmet(i),"kos"))', novi.slice(1).map((p) => p.id)); } else if ((await i.korak(id)) === k.korak) throw new Error(`${k.op} se ne zaključi`); }
    const k = await opis(id); if (k.op) throw new Error('recept ni končan'); console.log(`  ✓ ${ref}: ${op.join(' → ')}`);
  } catch (x) { slabih++; console.log(`  ✗ ${ref}: ${op.join(' → ')} | ${x.message} | ${(await e.stanje()).obvestilo}`); await e.slika(`napaka-recept-${ref}.png`); await e.spusti(G); }
  await e.igra('(a)=>a.g.pocisti()'); await e.slicic(2);
};
await i.na('testo'); await e.poglej(1.2, 0.95, 2.05); for (const [r, m] of [['rogljicek', 'deska.velika'], ['piskot', 'deska.velika'], ['strudelj', 'deska.velika'], ['potica', 'deska.velika'], ['burek', 'deska.velika'], ['pica', 'deska.velika'], ['pita', 'deska.velika'], ['presta', 'deska.velika']]) await izvedi(r, m);
if (!izbor.length || izbor.includes('sendvic')) { const z = await ustvari('zemlja', 'deska.4', 3, { stanje: 'peceno' }); await i.orodje(G, 'noz'); await i.rezi(G, z, 1); await e.spusti(G); const s = await opis(z); if (s.ref === 'sendvic' && s.korak === 1) { await e.igra('(a,i)=>a.g.odstrani(a.g.predmet(i),"kos")', z); console.log('  ✓ žemlja + nož = sendvič'); await izvedi('sendvic', 'deska.4', 1); } else { slabih++; console.log('  ✗ žemlja se ne prereže', s); } }
await i.na('stedilnik'); await e.poglej(-2.7, 0.95, 2.05); await izvedi('palacinka', 'ponev.0', 1);
console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 3)); console.log(slabih || e.napake.length ? 'NEUSPEH' : 'USPEH'); await e.zapri(); process.exit(slabih ? 1 : 0);
