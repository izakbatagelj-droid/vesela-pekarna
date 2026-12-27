// Prosta hoja z levo palico: vsaka postaja, prostor za goste, trki s pultom, steno in gostom, preklop na teleport v nastavitvah.
import { execFileSync } from 'node:child_process'; process.env.HOJA = '1'; void execFileSync;
const { zacniDan } = await import('./igralec.mjs'); const { e, i } = await zacniDan(4), preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); };
const glava = () => e.igra('(a)=>{const v=a.world.player.head.getWorldPosition(a.glava.clone());return[v.x,v.z]}');
const drzi = async (x, y, s) => { await e.palica('leva', x, y); await e.cakaj(s); await e.palica('leva', 0, 0); await e.cakaj(0.3); return glava(); };
try {
  await e.klik('odpri'); preveri(await e.igra('(a)=>a.teleport.hoja&&a.prizor.talni.every(t=>!t.visible)'), 'krogov na tleh ni');
  let p = await drzi(0, -1, 1.5); preveri(p[1] > -0.07 && p[1] < 0.02, `naprej v pult: ostane pred njim (z ${p[1].toFixed(2)})`);
  for (const n of [4, 2, 7, 8, 1, 6, 9, 0]) preveri(await i.e.hodi(n), `peš do postaje ${await e.igra('(a,n)=>a.teleport.cilji[n].ime', n)}`);
  // okoli pulta med goste in v steno
  await e.p.evaluate(() => window.__xr.quaternion.set(0, 0, 0, 1)); await drzi(0, 1, 0.5); await drzi(1, 0, 1.6); p = await drzi(0, -1, 1.6); preveri(p[0] > 1.5 && p[1] < -0.9, `skozi prehod med goste (${p.map((v) => v.toFixed(2))})`); await e.slika('hoja-gostje.png');
  p = await drzi(0, -1, 3); preveri(p[1] > -3.6 && p[1] < -3.3, `skozi vrata samo do praga (${p.map((v) => v.toFixed(2))})`);
  await drzi(0, 1, 0.6); await drzi(-1, 0, 1); p = await drzi(0, -1, 2); preveri(p[0] < 2 && p[1] > -3.21 && p[1] < -3, `stena ustavi (${p.map((v) => v.toFixed(2))})`); p = await drzi(-1, 0, 5); preveri(p[0] > -3.35, 'klop ustavi');
  const najm = await e.igra('(a)=>{const v=a.world.player.head.getWorldPosition(a.glava.clone());return Math.min(9,...[...a.gostje.vidi.values()].map(q=>Math.hypot(q.lik.koren.position.x-v.x,q.lik.koren.position.z-v.z)))}'); preveri(najm > 0.38, `gostje ostanejo ob strani (${najm.toFixed(2)} m)`);
  const m0 = await glava(); await e.pritisni('leva', 'y-button'); await e.cakaj(0.4); await drzi(0, -1, 0.8); const m1 = await glava(); preveri(Math.hypot(m0[0] - m1[0], m0[1] - m1[1]) < 0.02, 'v premoru se ne premika');
  await e.klik('nastavitve'); await e.cakaj(0.3); await e.slika('hoja-nastavitve.png'); await e.klik('hoja'); preveri(!(await e.igra('(a)=>a.teleport.hoja')), 'nastavitev preklopi na skok'); await e.klik('nazaj'); await e.klik('nadaljuj'); await e.cakaj(0.3); preveri(await e.igra('(a)=>a.prizor.talni.some(t=>t.visible)'), 'pri skoku so krogi spet vidni');
  console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 5)); console.log(e.napake.length ? 'NEUSPEH' : 'USPEH'); if (e.napake.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => ''), await glava().catch(() => '')); await e.slika('napaka-hoja.png').catch(() => {}); console.log(e.napake.slice(0, 5)); process.exitCode = 1; }
await e.zapri(); process.exit();
