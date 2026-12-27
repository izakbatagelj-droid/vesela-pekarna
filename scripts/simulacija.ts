/** Simulacija 30 dni za vse težavnosti. Zaženi: npm run simulacija [-- lahka] */
import { simuliraj } from '../src/sim/simulacija';
import type { Tezavnost } from '../src/core/stanje';

const izbor = (process.argv.slice(2).filter((x) => ['lahka', 'srednja', 'tezka'].includes(x)) as Tezavnost[]);
const skupaj = process.argv.includes('--dvoje');
let slabo = false;
for (const tez of izbor.length ? izbor : (['lahka', 'srednja', 'tezka'] as Tezavnost[])) {
  const r = simuliraj({ tezavnost: tez, zvezdice90: true, porocilo: true, skupaj });
  console.log(`\n== ${tez}: ${r.dni}/30 dni, ${r.zvezdic}/90 zvezdic, ponovitev ${r.ponovitev}, kovancev ${r.kovanci}, dosežkov ${r.dosezkov}`);
  console.log(' dan  zvezd. poskus. čas(s) gostov odšlo zasluž. zažgano');
  for (const d of r.dnevi) console.log(`${String(d.dan).padStart(4)}  ${String(d.zvezdic).padStart(6)} ${String(d.poskusov).padStart(7)} ${String(Math.round(d.cas)).padStart(6)} ${String(d.gostov).padStart(6)} ${String(d.odslo).padStart(5)} ${String(d.zasluzek).padStart(7)} ${String(d.zazganih).padStart(7)}`);
  if (r.napaka) { slabo = true; console.log('NEUSPEH:', r.napaka); }
}
process.exit(slabo ? 1 : 0);
