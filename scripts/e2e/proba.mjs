import { zazeni } from './orodja.mjs';
const S = process.argv[2]; const e = await zazeni();
try { await e.vstopi(); console.log(await e.stanje(), await e.igra('(a)=>a.zmogljivost')); await e.slika(`${S}/p1.png`); await e.klik('mesto.0.nova').catch(async (x) => { console.log(x.message); }); console.log(await e.stanje()); await e.slika(`${S}/p2.png`); } catch (x) { console.log('NAPAKA', x.message); await e.p.screenshot({ path: `${S}/p1.png` }); }
console.log(e.napake.slice(0, 8), e.opozorila.slice(0, 8)); await e.zapri(); process.exit(0);
