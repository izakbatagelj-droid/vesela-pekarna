import {DNEVI} from '../../src/data/dnevi';import {STRANKE,STRANKA_IDS} from '../../src/data/stranke';import {kolicinaT,kolicinaB} from '../../src/core/slovnica';import {ZGODBICE,NI_PRAV} from '../../src/data/pogovori';import {prilagodi} from '../../src/core/narocila';import {writeFileSync} from 'node:fs';
const POS:any={marica:['Take krofe je pekla moja mama.','Dva krofa, kot nekoč. Ponosna sem nate!'],pika:['Vse štiri svečke bom upihnila naenkrat! Fuuu!'],maja:['Učenci, kako se reče? Hvalaaa!'],brin:['Mmm! Še malo bi.','Skoraj sem sit. Skoraj!','Zdaj sem pa sit. Prvič letos!'],oskar:['Hm. Naj poskusim …']};
const out:any={};let vse=0;
for(const k of STRANKA_IDS){const s=STRANKE[k],fr=new Set<string>(),f=s.slog===0?kolicinaT:kolicinaB;fr.add(f(1,'zemlja'));fr.add(f(2,'zemlja'));
 for(const d of DNEVI)for(const g of d.gostje)if(g.kdo===k)for(const n of [2,3,5])for(const x of prilagodi(g,3,n))fr.add(f(x.n,x.izdelek));
 if(k==='brin'){fr.add('tri žemlje');fr.add('en burek');fr.add('dva krofa');}
 const A=[s.prvic[0],...s.znova,...s.hvala,s.nestrpno[0],s.odhod[0],...(POS[k]??[]),NI_PRAV,...ZGODBICE[k]];
 const B=[...(s.slog===0?['Prosim za','prosim']:['prosim']),'še','in',...fr];
 const a=A.join(' '),b=B.map(x=>x[0].toUpperCase()+x.slice(1)+'.').join(' ');out[k]={A,B,a,b};vse+=a.length+b.length;console.log(k,a.length,b.length,fr.size);}
console.log('skupaj',vse);writeFileSync(process.argv[2]!,JSON.stringify(out,null,1));
