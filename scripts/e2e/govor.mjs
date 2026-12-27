// Posneti govor v aktivni seji: naročilo na glas, usta ob zvoku, zgodbica med čakanjem in ogovor s sprožilcem.
import { zacniDan } from './igralec.mjs';
const { e, i } = await zacniDan(4), preveri = (p, b) => { if (!p) throw new Error(`NI RES: ${b}`); console.log('  ✓', b); };
/** Spremlja govor pri pultu: največje odpiranje ust, glasnost izhoda in delež časa z odprtimi usti. */
const poslusaj = (s) => e.p.evaluate((s) => new Promise((r) => {
  const a = window.__pekarna, z = a.zvok, an = z.ctx.createAnalyser(); an.fftSize = 2048; z.vIgra.connect(an); const b = new Float32Array(2048), o = []; let govor = 0, tih = 0, najG = 0, odGovor = [], odTih = [];
  let od = performance.now(), zacel = false; const f = () => {
    const g = a.g.gostPriPultu(), v = g && a.gostje.vidi.get(g.id); an.getFloatTimeDomainData(b); const rms = Math.sqrt(b.reduce((n, x) => n + x * x, 0) / b.length);
    if (v) { const u = z.usta(v.lik.id), m = v.lik.obraz.morphTargetInfluences, k = v.lik.zdaj; if (u) { if (!zacel) { zacel = true; od = performance.now(); } govor++; odGovor.push(u.odprto); najG = Math.max(najG, rms); o.push(Math.max(...[...k].slice(7, 10))); } else { tih++; odTih.push(rms); } }
    if (performance.now() - od < (zacel ? s : 90) * 1000) setTimeout(f, 30); else { z.vIgra.disconnect(an); r({ govor, tih, najG: +najG.toFixed(3), odprtoNaj: Math.max(0, ...odGovor), zaprtih: odGovor.filter((x) => x < 0.05).length, morfNaj: Math.max(0, ...o), stavek: a.gostje.zadnjiStavek }); }
  }; f();
}), s);
try {
  await e.klik('odpri'); await i.na('prodaja'); await e.poglej(0, 1.35, -1.4); 
  const n = await poslusaj(3); console.log('  naročilo', JSON.stringify(n)); preveri(n.govor > 5 && n.najG > 0.01, 'naročilo se sliši'); preveri(n.odprtoNaj > 0.3 && n.zaprtih > 0 && n.morfNaj > 0.2, 'usta se odpirajo in zapirajo ob zvoku'); preveri(/krof/.test(n.stavek), `v oblačku piše »${n.stavek}«`);
  await i.cakajNa('(a.g.gostPriPultu()?.tisina??0)>4', 60); const z = await poslusaj(4); console.log('  zgodbica', JSON.stringify(z)); preveri(z.govor > 10 && !/Prosim za/.test(z.stavek), `zgodbica: »${z.stavek}«`); 
  await i.cakajNa('(a.g.gostPriPultu()?.tisina??0)>8.5', 60); const prej = await e.igra('(a)=>a.g.gostPriPultu().zgodbic'), p = await e.igra("(a)=>{const g=a.g.gostPriPultu(),k=a.gostje.vidi.get(g.id).lik;return [k.koren.position.x,k.visina*0.85,k.koren.position.z]}");
  await e.roka('desna', 0.25, 1.25, -0.15, [p[0] - 0.25, p[1] - 1.25, p[2] + 0.15], 2); const po = async () => e.igra('(a)=>a.g.gostPriPultu().zgodbic'); await e.gumb('desna', 'trigger', 1); await e.slicic(3); await e.gumb('desna', 'trigger', 0); await e.slicic(3); preveri((await po()) === prej + 1, 'prazna roka s sprožilcem ogovori gosta');
  await e.p.waitForFunction(() => { const a = window.__pekarna, g = a.g.gostPriPultu(), v = g && a.gostje.vidi.get(g.id), u = v && a.zvok.usta(v.lik.id); return u && u.odprto > 0.5; }, null, { timeout: 20000, polling: 15 }); await e.slika('govor-zgodbica.png');
  await e.igra('(a)=>a.zvok.premor(true)'); preveri((await e.igra('(a)=>a.zvok.usta("marica")')) === null, 'v premoru govor utihne'); await e.igra('(a)=>a.zvok.premor(false)');
  console.log('NAPAKE KONZOLE:', e.napake.length, e.napake.slice(0, 5)); console.log(e.napake.length ? 'NEUSPEH' : 'USPEH'); if (e.napake.length) process.exitCode = 1;
} catch (x) { console.log('NEUSPEH', x.message, await e.stanje().catch(() => '')); await e.slika('napaka-govor.png').catch(() => {}); console.log(e.napake.slice(0, 5)); process.exitCode = 1; }
await e.zapri(); process.exit();
