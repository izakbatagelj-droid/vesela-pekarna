// Zažene vse emulatorske scenarije nad obstoječo gradnjo: npm run build && npm run e2e [-- ime ...]
import { spawnSync } from 'node:child_process';
const vsi = [['marica', 'desna'], ['marica', 'leva'], ['kruh'], ['dan', '1'], ['dan', '6'], ['vadnica'], ['torta'], ['recepti'], ['svet'], ['meniji'], ['mini'], ['govor'], ['hoja'], ['puscica'], ['dobava'], ['odlaganje'], ['dve-roki'], ['dvoje']], izbor = process.argv.slice(2); let slabih = 0;
for (const [ime, ...arg] of vsi) { if (izbor.length && !izbor.includes(ime)) continue; console.log(`\n=== ${ime} ${arg.join(' ')}`); const r = spawnSync('node', [`scripts/e2e/${ime}.mjs`, ...arg], { stdio: 'inherit', timeout: 3_600_000 }); if (r.status !== 0) slabih++; }
console.log(slabih ? `\nNeuspešnih scenarijev: ${slabih}` : '\nVsi scenariji so uspeli.'); process.exit(slabih ? 1 : 0);
