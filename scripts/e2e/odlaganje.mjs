// Odlaganje kamor koli: skodelica na pult, mizico, okensko polico in klop; naprave in delovna območja ostanejo prosta.
import { zacniDan } from './igralec.mjs';
const { e, i } = await zacniDan(30, { tez: 'lahka' }); let slabo = 0; const preveri = (b, s, x = '') => { console.log(b ? '  ✓' : '  NI RES:', s, b ? '' : x); if (!b) slabo++; }, G = 'desna';
const mesto = (id) => e.igra('(a,id)=>a.g.predmet(id)?.mesto', id), kje = (id) => i.polozaj(id);
try {
  await e.klik('nazaj'); await e.klik('prosto'); await e.cakaj(0.8); console.log('  zemljevid površin:', (await e.igra('(a)=>a.prizor.povrsine.ms')).toFixed(1), 'ms');
  await i.na('pijace'); await i.primiTarco(G, 'v:salcka'); const id = (await i.drzi(G)).id; await e.poglej(3.6, 0.95, 0.2); await e.slika('prijem-skodelica.png');
  const spusti = async (ime, x, y, z, glava) => { if (glava) { await e.igra('(a,[x,z,k])=>a.teleport.postaviNa(x,z,k)', glava); await e.cakaj(0.2); } await i.nad(G, x, y + 0.05, z); await e.poglej(x, y, z); await e.slicic(2); await e.spusti(G); await e.cakaj(0.35); const m = await mesto(id), p = await kje(id); preveri(/^(prosto:|pijace\.)/.test(m ?? '') && Math.hypot(p[0] - x, p[2] - z) < 0.11 && Math.abs(p[1] - y) < 0.03, `${ime}: ostane, kjer jo odložiš`, `${m} ${p}`); await e.slika(`odlozi-${ime}.png`); await i.primiTarco(G, `p${id}`); preveri((await i.drzi(G))?.id === id, `${ime}: spet v roki`); };
  const h = await e.igra('(a)=>a.prizor.okvirji.pulti.position.y');
  const V = (x, z) => e.igra('(a,[x,z])=>a.prizor.povrsine.visina(x,z,.045)', [x, z]);
  await spusti('pult', 3.5, h, 0.3); await spusti('mizica', 3.38, await V(3.38, -1.75), -1.75, [2.85, -1.75, -Math.PI / 2]); await spusti('blagajna', -0.6, h, -0.6, [-0.6, -0.03, 0]); await spusti('okno', -0.85, await V(-0.85, -3.45), -3.45, [-0.85, -2.95, 0]);
  // na delovni deski ostane red: skodelica gre ob njo ali nazaj, ne na testo
  await e.igra('(a)=>a.teleport.postavi(3)'); await e.cakaj(0.2); await i.nad(G, 1.2, h + 0.08, 2.0); await e.spusti(G); await e.cakaj(0.4); const p = await kje(id); preveri(!p || Math.abs(p[0] - 1.2) > 0.3 || Math.abs(p[2] - 2.0) > 0.2, 'na sredino deske se skodelica ne odloži', JSON.stringify([await mesto(id), p]));
  // dve stvari ena ob drugo, ne ena v drugi
  await e.igra('(a)=>a.teleport.postaviNa(-0.6,-0.03,0)'); await e.cakaj(0.2); const ids = []; for (const s of ['jajce', 'maslo']) { await e.igra('(a)=>a.teleport.postavi(2)'); await e.cakaj(0.2); await i.primiTarco(G, `v:${s}`); ids.push((await i.drzi(G)).id); await e.igra('(a)=>a.teleport.postaviNa(-0.6,-0.03,0)'); await e.cakaj(0.2); await i.nad(G, -0.6, h + 0.05, -0.6); await e.spusti(G); await e.cakaj(0.35); }
  const [a, b] = [await kje(ids[0]), await kje(ids[1])]; preveri(a && b && Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.04, 'druga stvar najde prostor ob prvi', JSON.stringify([a, b])); await e.poglej(-0.6, h, -0.6); await e.slika('odlozi-dve.png');
} catch (x) { slabo++; console.log('IZJEMA', x.stack); await e.slika('odlaganje-napaka.png').catch(() => {}); }
console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 3)); if (e.napake.length) slabo++; await e.zapri(); console.log(slabo ? `NEUSPEH (${slabo})` : 'USPEH'); process.exit(slabo ? 1 : 0);
