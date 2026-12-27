// Jutranja dobava: naročilnica, kombi, škatle s praga na mizo, odpakiranje, prvi gost. Vse s krmilnikoma in hojo.
import { execFileSync } from 'node:child_process';
import { zazeni } from './orodja.mjs';
const dan = process.argv[2] ?? '8', hramba = JSON.parse(execFileSync('npx', ['vite-node', 'scripts/e2e/shranjeno.ts', dan, 'srednja', '60'], { env: { ...process.env, HOJA: '1', DOBAVA: '1' }, encoding: 'utf8' }));
const e = await zazeni({ hramba }); let slabo = 0; const preveri = (b, s, x = '') => { console.log(b ? '  ✓' : '  NI RES:', s, x); if (!b) slabo++; };
const st = () => e.igra(`(a)=>{const t=a.g.tek;return{z:a.zaslon,j:t?.jutro??null,k:t?.kombi?.cez??null,cas:t?.cas,s:t?a.g.dostavljene().map(p=>[p.id,p.mesto,!!p.odprt,p.zavoji.length]):[],zal:{...a.g.profil.zaloga},kov:a.g.profil.kovanci,g:t?.gostje.length}}`);
const kje = (id) => e.igra('(a,id)=>{const v=a.predmeti.vidi.get(id).koren,p=a.glava.clone();v.getWorldPosition(p);return[p.x,p.y,p.z]}', id);
try {
  await e.vstopi(); await e.igra("(a)=>{a.klik('mesto.0.nadaljuj');}"); await e.cakaj(0.4); if ((await st()).z !== 'meni') await e.igra("(a)=>{if(a.zaslon==='mesta'){a.nalozi(1);a.sklad=[];a.odpri('meni')}}");
  await e.cakaj(0.3); await e.klik('nadaljuj'); await e.cakaj(0.4); await e.klik('odpri'); await e.cakaj(0.6); let s = await st(); preveri(s.z === 'dobava' && s.j === 'naroci', 'dan se začne z naročilnico', JSON.stringify(s)); await e.slika('dobava-1-narocilnica.png');
  const prej = s.kov; await e.klik('naroci'); await e.cakaj(0.2); s = await st(); preveri(s.z === null && s.k > 0 && s.j === 'dostava' && s.kov < prej, 'naročilo plačano, kombi je na poti', `${prej} → ${s.kov}`);
  const C = await e.igra("(a)=>a.teleport.cilji.map(c=>c.postaja)"), prag = C.indexOf('prag'), miza = C.indexOf('razklad'), testo = C.indexOf('testo');
  await e.poglej(0.6, 1.4, -4); await e.cakaj(Math.max(0, s.k - 3.1)); await e.slika('dobava-2-prihaja.png'); await e.cakaj(4.5); s = await st(); preveri(s.s.length > 0 && s.cas === 0, `na pragu so škatle: ${s.s.length}, ura še stoji`);
  let n = 0; while (s.s.length && n++ < 6) {
    if (!s.s.some((x) => x[1] === 'razklad.0')) {
      const [id] = s.s.slice().sort((a, b) => (a[1] < b[1] ? 1 : -1))[0]; preveri(await e.hodi(prag), 'hoja do vrat'); let p = await kje(id); if (n === 1) { await e.poglej(2.5, 0.9, -4.6); await e.slika('dobava-3-prag.png'); }
      await e.roka('desna', p[0], p[1] + 0.17, p[2] + 0.1); await e.primi('desna'); s = await st(); preveri(s.s.find((x) => x[0] === id)?.[1] === 'roka.desna', 'škatla je v roki', JSON.stringify(s.s)); if (n === 1) await e.slika('dobava-4-vroki.png');
      preveri(await e.hodi(miza), 'hoja do mize s škatlo v roki'); await e.poglej(3.66, 0.95, -0.8); if (n === 1) await e.slika('dobava-5-miza.png'); const m = await e.igra("(a)=>{const v=a.prizor.okvirji.svet('razklad',[0,0,0]);return[v.x,v.y,v.z]}"); await e.roka('desna', m[0] - 0.13, m[1] + 0.2, m[2], [1, -0.1, 0], 4); await e.spusti('desna'); await e.cakaj(0.3); s = await st(); preveri(s.s.some((x) => x[0] === id && x[1] === 'razklad.0'), 'škatla stoji na mizi', JSON.stringify(s.s));
    }
    const m = await e.igra("(a)=>{const v=a.prizor.okvirji.svet('razklad',[0,0.15,0]);return[v.x,v.y,v.z]}"); await e.roka('leva', m[0] - 0.06, m[1] + 0.05, m[2] + 0.03, [1, -0.6, 0]);
    for (let i = 0; i < 6 && (await st()).s.some((x) => x[1] === 'razklad.0'); i++) { await e.pritisni('leva', 'trigger'); await e.cakaj(0.35); if (n === 1 && i < 2) await e.slika(`dobava-6-odpakiram${i}.png`); } s = await st();
  }
  preveri(!s.s.length, 'vse škatle so prazne'); await e.cakaj(1); s = await st(); preveri(s.j === null && s.cas > 0, 'pekarna je odprta, ura teče', JSON.stringify(s.zal));
  await e.hodi(testo); await e.cakaj(1); preveri(await e.igra('(a)=>!a.prizor.okolje.ul.kombi.koren.visible||a.prizor.okolje.ul.kombi.x>3'), 'kombi je odpeljal'); preveri(e.napake.length === 0, 'brez napak v konzoli', JSON.stringify(e.napake));
  // sredi dneva zmanjka moke: pove, ne vzame in dovoli novo naročilo
  await e.hodi(C.indexOf('mesanje')); await e.igra("(a)=>{a.g.profil.zaloga.moka=0}"); await e.cakaj(0.4); const v = await e.igra("(a)=>{const x=a.prizor.viri.find(v=>v.id==='moka'),p=a.glava.clone();x.koren.getWorldPosition(p);return[p.x,p.y,p.z]}"); await e.poglej(v[0], v[1], v[2]); await e.roka('desna', v[0], v[1] + 0.07, v[2] - 0.05); await e.cakaj(0.2); await e.slika('dobava-7-prazno.png'); await e.primi('desna'); preveri(await e.igra("(a)=>!a.g.vRoki('desna')"), 'iz prazne posode ne vzame ničesar'); await e.spusti('desna');
  await e.hodi(miza); await e.klik('dobava', 'desna', 'tDobava'); await e.cakaj(0.3); preveri((await st()).z === 'dobava', 'tablica ob mizi odpre naročilnico'); await e.klik('naroci'); preveri((await st()).k > 0, 'sredi dneva pride nova dostava');
} catch (x) { slabo++; console.log('IZJEMA', x.stack); }
console.log('NAPAKE KONZOLE:', e.napake.length, e.napake); await e.zapri(); console.log(slabo ? `NEUSPEH (${slabo})` : 'USPEH'); process.exit(slabo ? 1 : 0);
