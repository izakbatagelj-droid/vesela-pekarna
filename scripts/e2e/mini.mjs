// Odigra okraševanje, presto, spomin in pečice do rezultata. Strategija je ista kot v testih pravil,
// poteze pa gredo skozi navidezna krmilnika (lega, stranski gumb, sprožilec), kot pri igralcu.
import { createRequire } from 'node:module';
import { zacniDan } from './igralec.mjs';
const { buildSync } = createRequire(import.meta.url)('esbuild');
const robot = buildSync({ entryPoints: ['tests/pomoc/minigreRoboti.ts'], bundle: true, write: false, format: 'iife', globalName: '__roboti', platform: 'browser' }).outputFiles[0].text;
const { e } = await zacniDan(12, { tez: 'lahka' }); const preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); }; const zas = async () => (await e.stanje()).zaslon;
const IGRE = process.argv[2] ? [process.argv[2]] : ['okrasevanje', 'presta', 'spomin', 'pecice'];
const igraj = (korakov) => e.p.evaluate(async (najvec) => {
  const a = window.__pekarna, V = a.glava.constructor, o = a.world.player, Q = o.quaternion.constructor, m = a.mini.pravila; window.__robot ??= window.__roboti.ustvariRobota(m); const R = window.__robot;
  const vodi = (stran, r) => { // dlan natanko tja, kjer jo hoče robot; prostor prijema je od krmilnika odmaknjen in zasukan
    const c = window.__xr.controllers[stran], g = o.gripSpaces[stran], cq = new Q(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w), inv = cq.clone().invert(), rel = inv.clone().multiply(g.quaternion), od = new V().copy(g.position).sub(new V(c.position.x, c.position.y, c.position.z)).applyQuaternion(inv);
    if (od.length() > 0.2) od.set(0, 0, 0); const cilj = a.miniKoren.localToWorld(new V(r.p.x, r.p.y, r.p.z)); o.worldToLocal(cilj); const q = o.quaternion.clone().invert().multiply(rel.invert()); od.applyQuaternion(q); c.quaternion.set(q.x, q.y, q.z, q.w); c.position.set(cilj.x - od.x, cilj.y - od.y, cilj.z - od.z);
    c.updateButtonValue('squeeze', r.prijem ? 1 : 0); c.updateButtonValue('trigger', r.sprozilec ? 1 : 0);
  };
  let t = a.t; for (let i = 0; i < najvec; i++) { const f = a.st; await new Promise((k) => { const w = () => (a.st - f >= 1 ? k() : setTimeout(w, 4)); w(); }); if (a.zaslon) break; const dt = a.t - t; t = a.t; if (dt <= 0) continue; R.korak(Math.min(0.1, dt)); vodi('right', R.desna); vodi('left', R.leva); }
  return { zaslon: a.zaslon, tocke: m.tocke, cas: Math.round(m.cas), krog: m.krog };
}, korakov);
try {
  await e.p.addScriptTag({ content: `${robot};window.__roboti=__roboti` }); await e.klik('odpri'); await e.pritisni('leva', 'y-button'); await e.klik('meni'); const prej = await e.igra('(a)=>JSON.stringify(a.g.tek.predmeti.length)+a.g.tek.dan');
  for (const id of IGRE) {
    await e.klik('minigre'); await e.klik(`igraj.${id}`); preveri((await zas()) === 'miniNavodila', `${id}: navodila`); await e.klik('zacni'); preveri(await e.igra(`(a)=>a.mini?.id==='${id}'&&!a.zaslon`), `${id}: igra teče`);
    await e.igra('()=>{window.__robot=null}'); let s = await igraj(60);
    if (id === IGRE[0]) { // pomoč in premor sredi mini igre: ura stoji, igra se nadaljuje, kjer je bila
      await e.pritisni('desna', 'a-button'); preveri((await zas()) === 'pomoc', 'A sredi mini igre pokaže njena navodila'); const c0 = await e.igra('(a)=>a.mini.stanje.cas'); await e.cakaj(1); preveri((await e.igra('(a)=>a.mini.stanje.cas')) === c0, 'ura mini igre med pomočjo stoji'); await e.pritisni('desna', 'a-button'); preveri(await e.igra('(a)=>!a.zaslon&&a.mini.koren.visible&&a.g.premor'), 'po pomoči se mini igra nadaljuje, dan pa še stoji');
      await e.pritisni('leva', 'y-button'); preveri((await zas()) === 'vprasanje', 'Y vpraša pred izhodom'); await e.gumb('desna', 'trigger', 0); await e.slicic(2); await e.klik('preklici'); preveri(await e.igra('(a)=>!a.zaslon&&!!a.mini&&a.mini.koren.visible'), 'nadaljevanje mini igre');
    }
    await e.slika(`mini-${id}.png`); for (let k = 0; k < 60 && !s.zaslon; k++) s = await igraj(200);
    preveri((await zas()) === 'miniRezultat', `${id}: rezultat`); const r = await e.igra('(a)=>a.mini.rezultat'); await e.slika(`mini-${id}-rezultat.png`); preveri(r.tocke > 0, `${id}: ${r.tocke} od ${r.najvec} točk, ${r.zvezdice} zvezdic`); await e.gumb('desna', 'squeeze', 0); await e.gumb('leva', 'squeeze', 0); await e.gumb('desna', 'trigger', 0); await e.slicic(2);
    await e.klik('nazaj'); preveri((await zas()) === 'mini', `${id}: vrnitev na izbor`); await e.klik('nazaj');
  }
  await e.klik('nadaljuj'); preveri((await zas()) === null && (await e.igra('(a)=>JSON.stringify(a.g.tek.predmeti.length)+a.g.tek.dan')) === prej, 'začeti dan je po mini igrah nespremenjen');
  console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 4)); console.log(e.napake.length ? 'NEUSPEH' : 'USPEH'); if (e.napake.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => '')); await e.slika('napaka-mini.png').catch(() => {}); console.log(e.napake.slice(0, 4)); process.exitCode = 1; }
await e.zapri(); process.exit();
