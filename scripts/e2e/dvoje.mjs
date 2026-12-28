import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { PeerServer } from 'peer';
import { streznik, zazeni, zazeniBrskalnik } from './orodja.mjs';
import { IgralecXR, shranjeno } from './igralec.mjs';

export async function dveSeji({ meritev = false, samoDobava = false } = {}) {
  const signal = await new Promise((ok) => PeerServer({ host: '127.0.0.1', port: 0, path: '/signal' }, ok));
  const splet = await streznik();
  const brskalnik = await zazeniBrskalnik();
  const port = signal.address().port;
  const hshramba = samoDobava ? shranjeno(5, 'lahka', 90, 0, 'dvoje-dobava') : shranjeno(4, 'lahka', 60, 0, 'dvoje');
  const gshramba = shranjeno(11, 'tezka', 193);
  const moznosti = { w: 400, h: 300, splet, brskalnik };
  const zac = performance.now();

  try {
    const h = await zazeni({ ...moznosti, hramba: hshramba, poizvedba: `razvoj&signal=${port}${meritev ? '&obremenitev' : ''}` });
    h.p.on('pageerror', (e) => console.error('Gostitelj', e.message));
    await h.pripravljeno(240000).catch(async (err) => { console.error(h.napake, h.opozorila, await h.p.locator('.vp-kartica').innerText()); throw err; });
    await h.p.setViewportSize({ width: 1280, height: 860 });
    await h.p.locator('.vp-skupaj').click();
    await h.p.locator('.vp-odpri-sobo').click();
    console.log(' ✓ odprta izbira skupne igre');
    await h.p.locator('.vp-povabilo').waitFor({ timeout: 20000 });
    const koda = await h.p.locator('.vp-povabilo output').textContent();
    assert.match(koda, /^\d{4}$/);
    console.log(' ✓ gostitelj dobi štirimestno kodo');
    const novGost = () => zazeni({ ...moznosti, hramba: gshramba, poizvedba: `razvoj&signal=${port}&soba=${koda}` });
    const g = await novGost();
    g.p.on('pageerror', (e) => console.error('Gost', e.message));
    const pridruzi = async (e) => {
      await e.pripravljeno(240000);
      await e.p.setViewportSize({ width: 1280, height: 860 });
      await e.p.locator('.vp-pridruzi-sobo').click();
      await e.p.locator('.vp-vstopi-skupaj').click({ timeout: 45000 });
      await e.p.waitForFunction('!!window.__pekarna.world.session', null, { timeout: 25000 });
      await e.p.setViewportSize({ width: 400, height: 300 });
      await e.lahko(true);
    };
    await g.pripravljeno(240000);
    console.log(' ✓ pripravljena oba prizora');
    await h.p.locator('.vp-vstopi-skupaj').click({ timeout: 60000 });
    await h.p.waitForFunction('!!window.__pekarna.world.session', null, { timeout: 40000 });
    await h.p.setViewportSize({ width: 400, height: 300 });
    await h.lahko(true);
    await pridruzi(g);
    if (!meritev) {
      await h.cakaj(1);
      await h.klik('mesto.0.nadaljuj');
      await h.klik('nadaljuj');
      if (samoDobava) await h.klik('odpri');
    }
    await Promise.all([h, g].map((e) => e.p.waitForFunction((d) => {
      const a = window.__pekarna;
      return a.soigralec?.koren.visible && a.g.tek && a.zaslon === (d ? 'dobava' : null);
    }, e === h && samoDobava, { timeout: 35000 })));
    console.log(`Koda in dve aktivni seji IWER v ${((performance.now() - zac) / 1000).toFixed(1)} s`);
    return { h, g, koda, novGost, pridruzi, gshramba, zapri: async () => { await brskalnik.close(); splet.zapri(); signal.closeAllConnections(); signal.close(); } };
  } catch (e) { await brskalnik.close(); splet.zapri(); signal.closeAllConnections(); signal.close(); throw e; }
}

const drziNa = (e, id, mesto) => e.p.waitForFunction(([id, mesto]) => window.__pekarna.g.predmet(id)?.mesto === mesto, [id, mesto], { timeout: 20000 });
async function odlozi(i, r, m, id) {
  const c = await i.e.igra('(a,m)=>{const v=a.glava.clone();a.inter.svetMesta(m,v);return v.toArray()}', m);
  await i.nad(r, c[0], c[1] + 0.045, c[2]);
  await i.e.spusti(r);
  await drziNa(i.e, id, m);
}
async function scenarij() {
  const { h, g, gshramba, zapri } = await dveSeji();
  const hi = new IgralecXR(h), gi = new IgralecXR(g);
  try {
    const prejRoka = await g.igra('(a)=>a.soigralec.roki.desna.position.toArray()');
    const glavaGosta = await g.igra('(a)=>a.glava.toArray()');
    await h.poglej(...glavaGosta);
    await h.roka('desna', 0.46, 1.53, 0.48);
    await g.p.waitForFunction(([x, y, z]) => {
      const o = window.__pekarna.soigralec.roki.desna.position;
      return Math.hypot(o.x - x, o.y - y, o.z - z) > 0.15;
    }, prejRoka);
    console.log(' ✓ soigralčeva rokavica sledi mahanju');
    const krofi = (await hi.predmeti()).filter((p) => p.ref === 'krof' && p.mesto.startsWith('vitrina.'));
    assert.ok(krofi.length >= 2);
    const [a, b] = krofi;
    for (const [n, r] of [[a, 'desna'], [b, 'leva']]) {
      await hi.primiTarco(r, `p${n.id}`);
      await h.roka(r, 0.18, 1.28, 0.5);
      await drziNa(g, n.id, `roka.${r}`);
      await g.cakaj(0.35);
      await gi.primiTarco(r, `p${n.id}`);
      await drziNa(h, n.id, `roka2.${r}`);
      await h.spusti(r);
      if (r === 'desna') { await g.poglej(0.18, 1.28, 0.5); await g.slika('dvoje-predaja.png'); }
      await odlozi(gi, r, `prodaja.${r === 'desna' ? 1 : 2}`, n.id);
    }
    await hi.primiTarco('desna', 'v:vrecka');
    const v = await hi.drzi('desna');
    await hi.spustiNa('desna', 'paket.1');
    await hi.sprozi('desna', `p${v.id}`);
    await h.p.waitForFunction(() => window.__pekarna.g.ponudba().kosov?.length === 2 || window.__pekarna.g.tek.predmeti.filter((p) => p.mesto.startsWith('paket:')).length === 2);
    await Promise.all([hi.sprozi('desna', 'blagajna'), gi.sprozi('desna', 'blagajna')]);
    await g.p.waitForFunction('window.__pekarna.g.tek.placana.length===1');
    const denar = await h.igra('(a)=>a.g.profil.kovanci');
    assert.equal(await g.igra('(a)=>a.g.profil.kovanci'), denar);
    console.log(' ✓ oba krofa predata in prodana z enim plačilom');

    await g.pritisni('leva', 'y-button');
    assert.equal((await g.stanje()).zaslon, 'premor');
    const gostovPremor = await h.igra('(a)=>a.g.tek.cas');
    await h.cakaj(0.3);
    assert.ok(await h.igra('(a)=>a.g.tek.cas') > gostovPremor);
    await g.pritisni('leva', 'y-button');
    console.log(' ✓ gostov premor ne ustavi gostiteljeve ure');

    const orodja = await g.igra('(a)=>a.g.tek.predmeti.filter(p=>p.v==="orodje").slice(0,2).map(p=>p.id)');
    await gi.primiTarco('leva', `p${orodja[0]}`);
    await gi.primiTarco('desna', `p${orodja[1]}`);
    await drziNa(h, orodja[0], 'roka2.leva');
    await drziNa(h, orodja[1], 'roka2.desna');
    const stanjeShrambe = (e) => e.p.evaluate((z) => Object.fromEntries(z.map((k) => [k, localStorage.getItem(k)])), Object.keys(gshramba));
    assert.deepEqual(await stanjeShrambe(g), gshramba);
    const predOdklopom = await h.igra('(a)=>a.g.tek.cas');
    await g.igra('(a)=>a.soba.povezava.close()');
    await h.p.waitForFunction('!window.__pekarna.g.na("roka2.leva") && !window.__pekarna.g.na("roka2.desna")');
    await g.p.waitForFunction('window.__pekarna.soba.stanje==="skupaj" && window.__pekarna.g.tek?.placana.length===1 && !window.__pekarna.zaslon');
    assert.equal(await g.igra('(a)=>a.g.profil.kovanci'), denar);
    assert.deepEqual(await stanjeShrambe(g), gshramba);
    assert.ok(await h.igra('(a)=>a.g.tek.cas') > predOdklopom);
    console.log(' ✓ odklop s polnima rokama, ura gostitelja teče, vrnitev z isto kodo in enakim zaslužkom');

    await h.pritisni('leva', 'y-button');
    await g.p.waitForFunction('window.__pekarna.g.premor');
    const premor = await g.igra('(a)=>a.g.tek.cas');
    await h.cakaj(0.5);
    assert.equal(await g.igra('(a)=>a.g.tek.cas'), premor);
    await h.klik('zakljuci');
    await h.klik('potrdi');
    await g.p.waitForFunction('window.__pekarna.zaslon==="povzetek"');
    assert.equal(await h.igra('(a)=>a.g.tek.stat.postrezenih'), 1);
    await g.slika('dvoje-povzetek.png');
    console.log(' ✓ gostitelj ustavi in zaključi dan, oba vidita povzetek');

    await h.klik('meni');
    await h.klik('nastavitve');
    await h.klik('dobava');
    await h.klik('nazaj');
    await h.klik('nadaljuj');
    await h.klik('odpri');
    await razlozi(h, g, hi, gi);
    assert.deepEqual(await stanjeShrambe(g), gshramba);
    assert.deepEqual([...h.napake, ...g.napake], []);
  } catch (e) {
    console.error(await Promise.all([h, g].map((x) => x.stanje().catch(() => null))));
    throw e;
  } finally { await zapri(); }
}

async function razlozi(h, g, hi = new IgralecXR(h), gi = new IgralecXR(g)) {
  assert.equal((await h.stanje()).zaslon, 'dobava');
  await h.cakaj(0.65);
  for (let i = 0; i < 3 && (await h.stanje()).zaslon === 'dobava'; i++) {
    await h.klik('naroci');
    await h.cakaj(0.3);
  }
  assert.notEqual((await h.stanje()).zaslon, 'dobava', JSON.stringify(await h.igra('(a)=>({kosarica:a.kosarica,sporocilo:a.dobSporocilo,stanje:a.g.tek?.jutro})')));
  console.log(' ✓ gostitelj naroči skupno dobavo');
  await g.p.waitForFunction('window.__pekarna.g.tek?.predmeti.some(p=>p.mesto.startsWith("prag."))', null, { timeout: 45000 });
  await g.cakaj(1.2);
  const skatla = await g.igra('(a)=>a.g.tek.predmeti.filter(p=>p.mesto.startsWith("prag.")).at(-1).id');
  const cilji = await g.igra('(a)=>a.teleport.cilji.map(c=>c.postaja)');
  await gi.na(cilji.indexOf('prag'));
  await gi.primiTarco('desna', `p${skatla}`);
  await drziNa(h, skatla, 'roka2.desna');
  await gi.na(cilji.indexOf('razklad'));
  await odlozi(gi, 'desna', 'razklad.0', skatla);
  await drziNa(h, skatla, 'razklad.0');
  await hi.na(cilji.indexOf('razklad'));
  await hi.sprozi('leva', `p${skatla}`);
  await g.p.waitForFunction((id) => window.__pekarna.g.predmet(id)?.odprt, skatla);
  await hi.sprozi('leva', `p${skatla}`);
  await g.p.waitForFunction('Object.values(window.__pekarna.g.profil.zaloga).some(n=>n>0)');
  console.log(' ✓ gost odnese dostavljeno škatlo, gostitelj jo odpre in oba vidita zalogo');
}

async function samoDobava() {
  const { h, g, zapri } = await dveSeji({ samoDobava: true });
  try {
    await razlozi(h, g);
    assert.deepEqual([...h.napake, ...g.napake], []);
  } finally { await zapri(); }
}

async function samoTrgovina() {
  const { h, g, gshramba, zapri } = await dveSeji();
  try {
    const gi = new IgralecXR(g);
    const trgovina = await g.igra('(a)=>a.teleport.cilji.findIndex(c=>c.postaja==="trgovina")');
    await gi.na(trgovina);
    await g.klik('trgovina', 'desna', 'tTrgovina');
    assert.equal((await g.stanje()).zaslon, 'trgovina');
    await g.klik('kupi.mesalnik');
    await h.p.waitForFunction('window.__pekarna.g.profil.nadgradnje.mesalnik===1');
    await g.p.waitForFunction('window.__pekarna.g.profil.nadgradnje.mesalnik===1');
    assert.equal(await h.igra('(a)=>a.g.profil.kovanci'), 0);
    assert.deepEqual(await g.p.evaluate((z) => Object.fromEntries(z.map((k) => [k, localStorage.getItem(k)])), Object.keys(gshramba)), gshramba);
    assert.deepEqual([...h.napake, ...g.napake], []);
    console.log(' ✓ soigralec kupi mešalnik z gostiteljevim denarjem, njegov lastni zapis je enak');
  } finally { await zapri(); }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { if (process.argv.includes('--dobava')) await samoDobava(); else if (process.argv.includes('--trgovina')) await samoTrgovina(); else await scenarij(); } catch (e) { console.error(e); process.exitCode = 1; }
  process.exit();
}
