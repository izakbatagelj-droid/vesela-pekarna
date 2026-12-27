// Kratek predstavitveni video: node scripts/e2e/demo.mjs <mapa>. Čas igre teče po sličicah, zato je posnetek tekoč tudi s programskim izrisom.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { zazeni } from './orodja.mjs'; import { shranjeno } from './igralec.mjs';
const mapa = process.argv[2] ?? 'demo', FPS = 24, samo = process.argv[3]?.split(','); mkdirSync(mapa, { recursive: true });
process.env.HOJA = '1'; const e = await zazeni({ hramba: shranjeno(30, 'srednja', 340, 1), w: 1280, h: 720 }); await e.vstopi(); await e.klik('mesto.0.nadaljuj'); await e.lahko(false);
const K = JSON.parse(readFileSync(new URL('../../src/data/posnetki.json', import.meta.url)));
await e.p.evaluate(([K]) => {
  let V = null, Q = []; const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), a = window.__pekarna, D = window.__demo = { govor: [], ucinki: [], zdaj: () => V };
  performance.now = () => V ?? pn(); window.requestAnimationFrame = (f) => (V === null ? raf(f) : Q.push(f));
  D.zacni = () => { V = pn(); D.t0 = V; };
  D.korak = (dt) => { V += dt; const q = Q; Q = []; for (const f of q) f(V); };
  const g = {}; a.zvok.izreci = async (lik, kosi) => { D.govor.push({ t: V - D.t0, lik, kosi }); let t = V + 50; g[lik] = kosi.map((k) => { const x = K[lik][k], r = [t, x]; t += x[2] * 1000 + 30; return r; }); return true; };
  const U = { odprto: 0, okroglo: 0 }; a.obvesti = () => undefined; a.gostje.usta = (l) => { const k = g[l]?.find(([t, x]) => V >= t && V < t + x[2] * 1000); if (!g[l] || V > g[l].at(-1)[0] + g[l].at(-1)[1][2] * 1000) return null; U.odprto = U.okroglo = 0; if (k) { const j = Math.min(k[1][3].length - 1, Math.floor((V - k[0]) * 0.03)); U.odprto = parseInt(k[1][3][j], 36) / 35; U.okroglo = parseInt(k[1][4][j], 36) / 35; } return U; };
}, [K]);
const gost = `const dodaj=(a,seznam)=>{const t=a.g.tek;t.prihodi=[];t.seznam=[];seznam.forEach(([kdo,kaj,x],i)=>t.gostje.push({id:7000+i,kdo,stanje:'caka',faza:0,mesto:i,potrpljenje:95-i*4,najvec:100,krog:1,krogov:1,narocilo:{id:900+i,vrstice:kaj.map(([izdelek,n])=>({izdelek,n})),embalaza:x?.e??'brez',paketov:x?.e?1:0,placano:false,napak:0,...(x?.t?{torta:x.t}:{})}}))};const kos=(a,ref,mesto,x={})=>{const g=a.g,R=a.recepti[ref];return g.ustvari({v:'kos',ref,mesto,varno:mesto,korak:R.koraki.length,napredek:0,stanje:'peceno',kakovost:1,...x})};const vit=(a)=>['rogljicek','rogljicek','kruh','presta','potica','strudelj','burek','vafelj','mafin','mafin','piskot','krof','zemlja','sendvic','palacinka','pita','pica','krof','kruh','presta','rogljicek','mafin','piskot','zemlja'].forEach((r,i)=>kos(a,r,'vitrina.'+i));`;
const dan = (n, x, m = 'a.teleport.postavi(0)') => `(a)=>{${gost}a.mini&&a.koncajMini();a.g.profil.dan=30;a.g.zacniDan({nacin:'zgodba',dan:${n},seme:5});vit(a);${x}a.poMenjaviDneva();a.zapri();${m};}`;
const G = { 1: `dodaj(a,[['marica',[['krof',2]]],['vid',[['zemlja',1]]],['ana',[['caj',1]]]]);`, 2: `dodaj(a,[['maja',[['pita',1]]],['nika',[['mafin',2]]],['tim',[['zemlja',1]]]]);kos(a,'pita','prodaja.1');`, 3: `dodaj(a,[['neza',[['kakav',1]]],['vinko',[['potica',2]]],['zala',[['strudelj',1]]]]);kos(a,'kakav','prodaja.1');`, 4: `dodaj(a,[['jaka',[['presta',2],['sok',1]]],['sara',[['sok',1]]],['ela',[['vafelj',2]]]]);`, 5: `dodaj(a,[['brin',[['burek',2]]],['oskar',[['rogljicek',1]]],['pika',[['torta',1]]],['vinko',[['potica',1]]],['marica',[['krof',2]]]]);` };
const reci = (b) => `(a)=>a.g.odda({t:'govor',gost:7000,besedilo:${JSON.stringify(b)},razpolozenje:'vesel'})`;
const torta = `kos(a,'torta','stojalo.0',{okrasi:Array.from({length:9},(_,i)=>({v:'krema',kot:i*.62,r:.82,b:'vanilija'})).concat([0,1,2].map(i=>({v:'jagoda',kot:i*2.1,r:.34})),[0,1,2,3].map(i=>({v:'svecka',kot:i*1.57+.5,r:.55})))});`;
// prizor: ime, sekund, priprava, pogled (od, do) kot [zasuk, nagib], govor [[s, stavek]]
const P = [
  ['okoli', 10, dan(6, G[1], 'a.teleport.postaviNa(0.1,0.75,0)'), [0, -0.06], [-Math.PI * 2, -0.06]],
  ['hoja', 9, dan(6, G[1], 'a.teleport.postaviNa(0.3,0.75,0)'), [-0.7, -0.08], [1.0, -0.08], [], [[0.3, 0.75], [1.6, 0.5], [2.4, -0.4], [2.5, -1.3], [2.35, -1.9]]],
  ['vodnik', 9, `(a)=>{a.g.profil.dan=30;a.g.zacniDan({nacin:'zgodba',dan:1,seme:5});a.poMenjaviDneva();a.zapri();a.teleport.postavi(2);a.g.profil.nastavitve.puscica=true;}`, [0, -0.52], [0, -0.52], [], null, [[2.2, "a.g.vzemiSestavino('desna','moka');a.g.dodajVSkledo('desna')"], [3.6, "a.g.vzemiSestavino('desna','voda');a.g.dodajVSkledo('desna')"], [5, "a.g.vzemiSestavino('desna','kvas');a.g.dodajVSkledo('desna')"], [6.4, "a.g.vzemiSestavino('desna','sol');a.g.dodajVSkledo('desna')"]]],
  ['marica', 13, dan(6, G[1]), [0.06, -0.1], [-0.05, -0.1], [[0.5, 'Prosim za dva krofa.'], [3.6, 'Moj mož mi je v tej vrsti podaril prvi krof. Pol ga je prej pojedel sam.']]],
  ['pecice', 4, `(a)=>{${gost}const t=a.g.tek;t.predmeti.filter(p=>p.v==='pekac'&&p.mesto!=='pekac.testo').slice(0,2).forEach((p,i)=>{const m='pekac.pecica'+(i+2);if(p.mesto!==m&&!a.g.na(m))a.g.premakni(p,m);[0,3].forEach(j=>kos(a,'kruh','pekac:'+p.id+'/'+j,{korak:4,stanje:'surovo',toplota:7,prepeka:0}))});a.teleport.postavi(5)}`, [0.35, -0.5], [-0.3, -0.42]],
  ['stedilnik', 4, `(a)=>{${gost}kos(a,'palacinka','ponev.0',{korak:2,stanje:'peceno'});kos(a,'vafelj','vafelj.0',{korak:1,stanje:'surovo',toplota:3,prepeka:0});[0,1,2,3].forEach(i=>kos(a,'krof','cvrtnik.'+i,{korak:2,stanje:'surovo',toplota:4,prepeka:0}));a.teleport.postavi(6)}`, [0.25, -0.62], [-0.2, -0.62]],
  ['torta', 4.5, `(a)=>{${gost}${torta}a.teleport.postavi(7)}`, [0.15, -0.5], [-0.1, -0.62]],
  ['zima', 9, dan(16, G[3]), [0.1, -0.06], [-0.08, -0.08], [[0.6, 'Naredila sem snežaka in mu dala šal. Potem me je zeblo, pa sva si ga delila.']]],
  ['morje', 9, dan(22, G[4]), [-0.08, -0.06], [0.08, -0.08], [[0.5, 'Galeb mi je ukradel kosilo. Naslednji dan je prinesel ribo. Zdaj sva posadka.']]],
  ['mini', 4, `(a)=>{a.miniId='okrasevanje';a.zacniMini()}`, [0.15, -0.28], [-0.1, -0.3]],
  ['brin', 8, dan(28, G[5]), [0.06, -0.08], [-0.05, -0.08], [[0.5, 'Moja babica pravi, da imam dva želodca. Drugi je samo za burek.']]],
];
await e.igra(dan(6, G[1])); await e.cakaj(1); let n = 0; const rez = [], meje = [];
await e.p.evaluate(() => window.__demo.zacni());
for (const [ime, s, f, od, doo, govor = [], pot = null, dejanja = []] of P) {
  if (samo && !samo.includes(ime)) continue; await e.p.evaluate(() => { window.__xr.quaternion.set(0, 0, 0, 1); for (let i = 0; i < 3; i++) window.__demo.korak(16); }); await e.igra('(a)=>{a.g.profil.nastavitve.puscica=false}'); await e.igra(f);
  const kader = (t) => { const k = t * t * (3 - 2 * t), y = od[0] + (doo[0] - od[0]) * (ime === 'okoli' ? k * 0.5 + t * 0.5 : k), n = od[1] + (doo[1] - od[1]) * k; return [y, n]; };
  // hoja po zglajeni poti; kamera se premika kot pri pravi palici
  const kje = (t) => { if (!pot) return null; const u = Math.min(0.9999, t * t * (3 - 2 * t)) * (pot.length - 1), i = Math.floor(u), k = u - i, q = (j) => pot[Math.max(0, Math.min(pot.length - 1, j))], h = (c) => 0.5 * (2 * q(i)[c] + (q(i + 1)[c] - q(i - 1)[c]) * k + (2 * q(i - 1)[c] - 5 * q(i)[c] + 4 * q(i + 1)[c] - q(i + 2)[c]) * k * k + (3 * q(i)[c] - q(i - 1)[c] - 3 * q(i + 1)[c] + q(i + 2)[c]) * k ** 3); return [h(0), h(1)]; };
  const korak = (y, n, T, slika) => e.p.evaluate(([y, n, T, slika, dt]) => {
    const d = window.__xr, cy = Math.cos(y / 2), sy = Math.sin(y / 2), cn = Math.cos(n / 2), sn = Math.sin(n / 2); d.position.set(0.012 * Math.sin(T * 0.8), 1.6 + 0.006 * Math.sin(T * 1.7), 0); d.quaternion.set(cy * sn, sy * cn, -sy * sn, cy * cn);
    for (const [r, x] of [['left', -0.3], ['right', 0.3]]) { const c = d.controllers[r], z = -0.3 + 0.01 * Math.sin(T * 1.3 + x); c.position.set(x * Math.cos(y) + z * Math.sin(y), 0.25, -x * Math.sin(y) + z * Math.cos(y)); c.quaternion.set(0, sy, 0, cy); }
    window.__demo.korak(dt); if (!slika) return null; const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c.toDataURL('image/jpeg', 0.93);
  }, [y, n, T, slika, 1000 / FPS]);
  for (let i = 0; i < 26; i++) { await korak(...kader(0), 0, false); if (i % 6 === 5) await e.p.waitForTimeout(150); } // prizor se umiri pred rezom
  const t0 = await e.p.evaluate(() => window.__demo.zdaj() - window.__demo.t0), N = Math.round(s * FPS); meje.push([ime, n / FPS, t0]);
  const cak = [...govor], del = [...dejanja]; for (let i = 0; i < N; i++) { const K = kje(i / (N - 1)); if (K) await e.igra('(a,[x,z])=>{a.teleport.postaviNa(x,z,0)}', K); while (del.length && del[0][0] <= i / FPS) await e.igra(`(a)=>{${del.shift()[1]}}`); while (cak.length && cak[0][0] <= i / FPS) await e.igra(reci(cak.shift()[1])); const u = await korak(...kader(i / (N - 1)), i / FPS, true); writeFileSync(`${mapa}/${String(n++).padStart(5, '0')}.jpg`, Buffer.from(u.slice(23), 'base64')); }
  console.log(ime, n);
}
const g = await e.p.evaluate(() => window.__demo.govor); for (const x of g) { const m = meje.filter((y) => y[2] <= x.t + 1).at(-1); if (m) rez.push({ s: m[1] + (x.t - m[2]) / 1000 + 0.05, lik: x.lik, kosi: x.kosi }); }
writeFileSync(`${mapa}/govor.json`, JSON.stringify({ meje, govor: rez, sekund: n / FPS })); console.log('NAPAKE', e.napake.slice(0, 5)); await e.zapri(); process.exit();
