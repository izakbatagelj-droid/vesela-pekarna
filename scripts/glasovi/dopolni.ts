import {DNEVI} from '../../src/data/dnevi';import {STRANKE,STRANKA_IDS} from '../../src/data/stranke';import {prosnja} from '../../src/core/slovnica';import {prilagodi} from '../../src/core/narocila';import {imaPosnetek} from '../../src/core/govor';import {ZGODBICE,NEKAJ_MANJKA,NEKAJ_ODVEC} from '../../src/data/pogovori';import {writeFileSync,readFileSync} from 'node:fs';
/** Dopolni seznam za snemanje s celimi naročili (C) in še neposnetimi stavki (E). Uporaba: npx vite-node scripts/glasovi/dopolni.ts <seznam.json> */
const P=process.argv[2]!,sez=JSON.parse(readFileSync(P,'utf8'));
const POS:any={marica:['Zadnjič je bila žemlja odlična!','Zadnjič je bil krof odličen!','Zadnjič je bil rogljiček odličen!'],oskar:['Skorja je ravno prav hrustljava.','Sredica je rahla kot oblak.','Oblika je natančna do konice.','Skorja je malo preveč zapečena.','Sredica je nekoliko suha.','Oblika bi bila lahko lepša.','Ocena: 5 od 5.','Ocena: 4 od 5.','Ocena: 3 od 5.']};
let v=0;for(const k of STRANKA_IDS){const s=STRANKE[k],o=new Set<string>();for(const d of DNEVI)for(const g of d.gostje)if(g.kdo===k)for(const n of [3,5,2])o.add(prosnja(prilagodi(g,3,n),s.slog===2?1:s.slog));
 if(k==='brin'){o.add('Prosim za en burek in dva krofa.');}
 const C=[...o],E=[...[...s.prvic,...s.nestrpno,...s.odhod].filter(x=>!imaPosnetek(k,x)),NEKAJ_MANJKA,NEKAJ_ODVEC,'Lahko dobim to v vrečki, prosim?',...(POS[k]??[]),...ZGODBICE[k].slice(2)];
 sez[k].C=C;sez[k].E=E;sez[k].c=C.join(' ');sez[k].e=E.join(' ');v+=sez[k].c.length+sez[k].e.length;console.log('##',k,sez[k].c.length+sez[k].e.length,'\n'+sez[k].c,'\n'+sez[k].e);}
console.log('skupaj',v);writeFileSync(P,JSON.stringify(sez,null,1));
