// Obremenitveni prizor in iskanje puščanja virov. Čas izrisa v oblaku (SwiftShader) NI podatek za Quest 3; klici in trikotniki so.
import { zazeni } from './orodja.mjs'; import { shranjeno } from './igralec.mjs';
if (process.argv.includes('--dvoje')) {
  const { dveSeji } = await import('./dvoje.mjs');
  const { h, g, zapri } = await dveSeji({ meritev: true });
  try {
    await h.lahko(false);
    await h.poglej(...await g.igra('(a)=>a.glava.toArray()'));
    await g.poglej(...await h.igra('(a)=>a.glava.toArray()'));
    await h.slicic(4);
    await h.p.waitForFunction('window.__pekarna.soba.promet.ms > 0', null, { timeout: 15000 });
    const m = () => h.igra('(a)=>{const r=a.world.renderer,N=r.xr.getCamera().cameras.length||1;return{klici:r.info.render.calls/N,trikotniki:r.info.render.triangles/N,js:a.casRisanja}}');
    const skupaj = await h.igra('async(a)=>({...await a.soba.statistika(),ob:performance.now()})');
    const oba = await m();
    await h.igra('(a)=>a.soigralec.koren.traverse(o=>o.layers.disableAll())');
    await h.slicic(6);
    const sam = await m();
    await h.igra('(a)=>a.soigralec.koren.traverse(o=>o.layers.enable(0))');
    await h.p.waitForTimeout(5000);
    const po = await h.igra('async(a)=>({...await a.soba.statistika(),ob:performance.now()})');
    const sekund = (po.ob - skupaj.ob) / 1000;
    console.log(JSON.stringify({ sekund, brezLika: sam, sSoigralcem: oba, dodatnihKlicev: oba.klici - sam.klici,
      omrezje: { poslanoBps: Math.round((po.poslano - skupaj.poslano) / sekund), prejetoBps: Math.round((po.prejeto - skupaj.prejeto) / sekund), polozajevNaSekundo: (po.poze - skupaj.poze) / sekund, RTTms: po.ms },
      napake: [...h.napake, ...g.napake] }, null, 2));
    await h.slika('dvoje-zmogljivost.png');
    if (h.napake.length || g.napake.length) process.exitCode = 1;
  } finally { await zapri(); }
  process.exit();
}
const e = await zazeni({ poizvedba: 'razvoj&obremenitev' }); await e.pripravljeno(); await e.klikStran(); await e.p.waitForFunction('!!window.__pekarna.world.session'); await e.cakaj(3);
const m = () => e.igra('(a)=>{const i=a.world.renderer.info;let vid=0;a.world.scene.traverseVisible(o=>{if(o.isMesh)vid++});const o=a.world.renderer.xr.isPresenting?a.world.renderer.xr.getCamera().cameras.length:1;return{klici:i.render.calls,trikotniki:i.render.triangles,naOko:[i.render.calls/o,Math.round(i.render.triangles/o)],geometrij:i.memory.geometries,tekstur:i.memory.textures,programov:i.programs.length,vidnihMrez:vid,gostov:a.g.tek?.gostje.length,js:+a.casRisanja.toFixed(2)}}');
// E2E_RAZCLEMBA=1: kdo riše (izrisni klici in tisoči trikotnikov po skupinah imen)
const razclemba = () => e.p.evaluate(() => new Promise((r) => {
  const a = window.__pekarna, R = a.world.renderer, izv = R.renderBufferDirect, vsi = [], ime = (o) => { const v = []; for (let x = o; x && x.type !== 'Scene'; x = x.parent) if (x.name && v.length < 3) v.unshift(x.name.replace(/:?\d+$/, '')); return v.slice(0, 3).join('>') || o.type; };
  R.renderBufferDirect = function (c, s, g, mat, o, sk) { const pr = R.info.render.triangles; izv.call(R, c, s, g, mat, o, sk); vsi.push([ime(o), R.info.render.triangles - pr]); };
  const st = a.st; let o = 0; const f = () => { if (!o && a.st > st) { vsi.length = 0; o = a.st; } if (o && a.st > o) { R.renderBufferDirect = izv; const m = {}, d = a.st - o; for (const [k, t] of vsi) { const q = (m[k] ??= [0, 0]); q[0]++; q[1] += t; } r(Object.entries(m).sort((x, y) => y[1][0] - x[1][0] || y[1][1] - x[1][1]).map(([k, v]) => `${(v[0] / d).toFixed(0)}/${(v[1] / d / 1000).toFixed(1)} ${k}`)); } else setTimeout(f, 2); }; f();
}));
const smer = async (n, x, y, z) => { await e.poglej(x, y, z); await e.cakaj(1.2); console.log(n, JSON.stringify(await m())); if (process.env.E2E_RAZCLEMBA) console.log((await razclemba()).join('\n')); }; await smer('prodaja', 0, 1.3, -1.5); await e.slika('obremenitev.png'); await smer('kuhinja', -0.6, 1.1, 2.2); await smer('okraševanje', -3.6, 1, 0.6);
const js = await e.p.evaluate(() => new Promise((r) => { const a = window.__pekarna, v = [], t = performance.now(); let st = 0; const f = () => { if (a.st !== st) { st = a.st; v.push(a.casRisanja); } if (v.length >= 60 || performance.now() - t > 40000) { v.sort((x, y) => x - y); r({ slicic: v.length, mediana: v[v.length >> 1], p95: v[Math.floor(v.length * 0.95)] }); } else setTimeout(f, 30); }; f(); })); console.log('koda na sličico (ms, oblačni CPE):', JSON.stringify(js));
console.log('najdaljše združevanje mirujočih / menjava modela / priprava okolja (ms):', JSON.stringify(await e.igra('(a)=>[a.predmeti.najdaljseZlitje,a.predmeti.casModela,a.prizor.casRazreza].map(x=>+x.toFixed(2))')));
// menjava geometrije: kretnja na testu (napredek) in nov okras na že okrašeni torti; vsaka meritev je celotna koda sličice z menjavo
console.log('menjava modela (ms):', JSON.stringify(await e.p.evaluate(async () => {
  const a = window.__pekarna, P = a.predmeti, t = a.g.tek, ven = {}, pocakaj = () => new Promise((r) => { const s = a.st, f = () => (a.st > s + 1 ? r() : setTimeout(f, 4)); f(); });
  const torta = t.predmeti.find((p) => p.ref === 'torta' && p.okrasi?.length); if (torta) { const v = []; for (let i = 0; i < 12; i++) { P.casModela = 0; torta.okrasi.push({ ...torta.okrasi[i], kot: i * 0.52 + 0.11, r: 0.31 + i * 0.03 }); await pocakaj(); v.push(P.casModela); } v.sort((x, y) => x - y); ven.okras = { mediana: +v[6].toFixed(2), najvec: +v[11].toFixed(2) }; }
  for (const ref of ['kruh', 'krof', 'rogljicek', 'burek', 'pica', 'strudelj', 'potica']) { const v = []; const p = { id: 99000 + Math.floor(Math.random() * 900), v: 'kos', ref, mesto: 'deska.velika', varno: 'deska.velika', korak: 0, napredek: 0 }; t.predmeti.push(p); await pocakaj(); for (let i = 1; i < 10; i++) { P.casModela = 0; p.napredek = i * 0.31; await pocakaj(); v.push(P.casModela); } t.predmeti.splice(t.predmeti.indexOf(p), 1); v.sort((x, y) => x - y); ven[ref] = { mediana: +v[4].toFixed(2), najvec: +v[8].toFixed(2) }; }
  return ven;
})));
const krog = async () => { for (const d of [6, 10, 16, 22, 28]) { await e.igra(`(a)=>{a.g.profil.dan=30;a.g.zacniDan({nacin:'zgodba',dan:${d}});a.poMenjaviDneva();a.zapri()}`); await e.cakaj(1); } }; await krog(); const a = await m(); for (let i = 0; i < 4; i++) await krog(); const b = await m(); console.log('po 1 krogu poglavij', JSON.stringify(a)); console.log('po 5 krogih poglavij', JSON.stringify(b)); console.log('NAPAKE', e.napake.length, e.napake.slice(0, 3)); await e.zapri(); process.exit(); void shranjeno;
