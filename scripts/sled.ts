/** Sled enega simuliranega dne: npx vite-node scripts/sled.ts <dan> [težavnost] [do sekunde] */
import { Igra, novProfil } from '../src/core/igra';
import { Igralec } from '../src/sim/igralec';
const [, , d = '1', tez = 'srednja', doSek = '200'] = process.argv;
const g = new Igra({ ...novProfil(), dan: Number(d), tezavnost: tez as 'srednja' });
g.zacniDan({ nacin: 'zgodba', dan: Number(d) }); const ig = new Igralec(g); let prej = '', enakih = 0;
while (!g.tek!.koncan && g.tek!.cas < Number(doSek)) {
  ig.poteza(); const v: string[] = [];
  for (const e of g.preberiDogodke()) if (e.t === 'delo') v.push(`delo ${e.op}${e.koncan ? '!' : ''}`); else if (e.t === 'premik') { const p = g.predmet(e.id); v.push(`${p?.ref}#${e.id} ${e.iz}→${e.v}`); } else if (e.t === 'govor' || e.t === 'priPultu') v.push(`»${e.besedilo}«`); else if (e.t !== 'nov' && e.t !== 'odstranjen') v.push(JSON.stringify(e));
  const s = v.join(' | '); if (s === prej) { if (++enakih > 3) continue; } else enakih = 0; prej = s; if (s) console.log(g.tek!.cas.toFixed(0).padStart(5), s);
}
console.log([...ig.zavrnitve].slice(-6), g.tek!.cilji.join(), 'postrezenih', g.tek!.stat.postrezenih, 'odslo', g.tek!.stat.odslo);
console.log(g.tek!.gostje.map((x) => `${x.kdo} ${x.stanje} ${x.mesto} ${x.narocilo?.vrstice.map((v) => v.izdelek + v.n)} ${x.narocilo?.embalaza}`).join('\n'));
console.log(g.tek!.predmeti.filter((p) => p.v !== 'orodje').map((p) => `${p.ref}#${p.id}@${p.mesto}:${p.korak ?? ''} ${p.stanje ?? ''} ${p.kakovost?.toFixed(2) ?? ''}`).join('; '), g.skleda.vsebina, g.skleda.zmes);
