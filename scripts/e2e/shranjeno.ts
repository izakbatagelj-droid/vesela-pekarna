/** Izpiše veljaven zapis igre za preizkus: vite-node scripts/e2e/shranjeno.ts <dan> [težavnost] [kovanci] */
import { Igra, novProfil } from '../../src/core/igra';
import { cakaj, mora, pripravi } from '../../tests/pomoc';
import { Shramba } from '../../src/core/shramba';
const [, , dan = '4', tez = 'srednja', kov = '50', nad = '0', prizor = ''] = process.argv; const m = new Map<string, string>();
const p = novProfil(); p.dan = Number(dan); p.tezavnost = tez as 'srednja'; p.kovanci = Number(kov); p.zvezdice = p.zvezdice.map((_, i) => (i < Number(dan) - 1 ? 3 : 0)); p.vadnica.koncana = true; p.nastavitve.hoja = process.env.HOJA === '1'; p.nastavitve.dobava = process.env.DOBAVA === '1' || prizor === 'dvoje-dobava'; // starejši scenariji preverjajo teleport, HOJA=1 prosto hojo
 p.namigi = ['mesalnik', 'pecica', 'cvrtnik', 'vafelj', 'blagajna'];
if (Number(dan) > 1) p.spomin.marica = { obiskov: 1, zadnji: 'zemlja', zadovoljen: true }; if (nad === '1') p.nadgradnje = { pecica: 2, mesalnik: 2, vitrina: 2, robot: 1 };
const g = new Igra(p);
if (prizor === 'dvoje') {
  mora(g.zacniDan({ nacin: 'zgodba', dan: Number(dan) }));
  const krofi = pripravi(g, 'krof');
  for (const [i, k] of krofi.entries()) {
    mora(g.vzemi('desna', k.id));
    mora(g.poloti('desna', `vitrina.${i}`));
  }
  // Prva gostja je Marica. Drugi gostje počakajo, da preizkus konča odklop in premor.
  for (const [i, prihod] of g.tek!.prihodi.entries()) if (i > 0) prihod.ob = Math.max(prihod.ob, 240);
  cakaj(g, Math.max(0, 35 - g.tek!.cas));
}
new Shramba({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }).pisi(1, g.izvozi()); console.log(JSON.stringify(Object.fromEntries(m)));
