import { zacniDan } from './igralec.mjs';
const { e } = await zacniDan(4); await e.klik('odpri');
const m = async (o) => { const r = await e.p.evaluate(() => new Promise((r) => { const a = window.__pekarna, s0 = a.st, t0 = performance.now(), j = []; const f = () => { j.push(a.casRisanja); if (performance.now() - t0 > 6000) r({ fps: ((a.st - s0) / 6).toFixed(1), js: (j.reduce((x, y) => x + y, 0) / j.length).toFixed(1), klici: a.zmogljivost.klici, tri: a.zmogljivost.trikotniki }); else setTimeout(f, 50); }; f(); })); console.log(o, JSON.stringify(r)); };
await m('400x300'); await e.p.setViewportSize({ width: 960, height: 720 }); await m('960x720'); await e.p.setViewportSize({ width: 160, height: 120 }); await m('160x120');
await e.igra('(a)=>{a.prizor.koren.visible=false}'); await m('brez pekarne'); await e.zapri(); process.exit();
