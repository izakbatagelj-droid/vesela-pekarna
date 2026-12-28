// Emulator IWER nad PRODUKCIJSKO gradnjo (dist/) pod /vesela-pekarna/. IWER se vstavi samo v preizkusni brskalnik.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const KOREN = new URL('../../', import.meta.url).pathname, DIST = process.env.E2E_DIST ?? join(KOREN, 'dist'), VRSTE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wasm': 'application/wasm' };

export function streznik() {
  return new Promise((r) => { const s = createServer((q, o) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!p.startsWith('/vesela-pekarna/')) { o.writeHead(404).end(); return; } let f = normalize(join(DIST, p.slice(16) || 'index.html')); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(DIST) || !existsSync(f)) { o.writeHead(404).end(); return; } o.writeHead(200, { 'content-type': VRSTE[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); }).listen(0, '127.0.0.1', () => r({ url: `http://127.0.0.1:${s.address().port}/vesela-pekarna/`, zapri: () => s.close() })); });
}

export function zazeniBrskalnik() {
  const executablePath = process.env.E2E_CHROMIUM ?? ['/opt/pw-browsers/chromium', chromium.executablePath(), '/usr/bin/chromium'].find(existsSync);
  const angle = process.env.E2E_ANGLE ?? 'swiftshader';
  return chromium.launch({ executablePath, args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
}

export async function zazeni({ poizvedba = 'razvoj', w = 400, h = 300, xr = true, hramba = {}, merilo = 1, brskalnik, splet } = {}) {
  const srv = splet ?? await streznik();
  const b = brskalnik ?? await zazeniBrskalnik();
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: merilo }), p = await c.newPage(), napake = [], opozorila = [], zahtevki = [];
  p.on('console', (m) => { const t = m.text(); if (/GPU stall|GL Driver Message|Automatic fallback to software/.test(t)) return; if (m.type() === 'error') napake.push(t); else if (m.type() === 'warning') opozorila.push(t); }); p.on('pageerror', (e) => napake.push(`izjema: ${e.message}\n${(e.stack ?? '').split('\n').slice(1, 4).join('\n')}`));
  p.on('response', (r) => { zahtevki.push(r.url()); if (r.status() >= 400) napake.push(`${r.status()} ${r.url()}`); });
  if (xr) await p.addInitScript({ content: `${readFileSync(join(KOREN, 'node_modules/iwer/build/iwer.min.js'), 'utf8')};(()=>{const d=new IWER.XRDevice(IWER.metaQuest3);d.installRuntime({polyfillLayers:false,forceInstall:true});d.stereoEnabled=false;d.position.set(0,1.6,0);d.controllers.left.position.set(-.25,1.05,-.25);d.controllers.right.position.set(.25,1.05,-.25);window.__xr=d;})();` });
  await p.addInitScript({ content: `if(!sessionStorage.__zac){sessionStorage.__zac=1;for(const [k,v] of Object.entries(${JSON.stringify(hramba)}))localStorage.setItem(k,v);}` });
  await p.goto(srv.url + (poizvedba ? `?${poizvedba}` : ''));
  const e = new Emulator(p); e.napake = napake; e.opozorila = opozorila; e.zahtevki = zahtevki; e.url = srv.url;
  e.zapri = async () => { await c.close(); if (!brskalnik) await b.close(); if (!splet) srv.zapri(); }; return e;
}

/** Vhodi gredo samo prek navideznih očal in krmilnikov; __pekarna se uporablja za branje položajev in stanja. */
export class Emulator {
  constructor(p) { this.p = p; }
  async pripravljeno(rok = 120000) { await this.p.waitForFunction('window.__pekarna', null, { timeout: rok }).catch((e) => {
    throw new Error(`Pekarna se ni pripravila. ${this.napake?.join(' | ') ?? ''}`, { cause: e });
  }); }
  async vstopi() { await this.pripravljeno(); await this.klikStran(); await this.p.waitForFunction('!!window.__pekarna.world.session', null, { timeout: 30000 }); await this.lahko(true); await this.cakaj(1.2); }
  /** Programski izris je počasen: med igranjem robota skrije prostor in ulico (ne vplivata na pravila ali tarče), za posnetek ju pokaže. */
  lahko(b) { return this.igra('(a,b)=>{a.prizor.okolje.koren.visible=!b;a.gostje.koren.visible=!b||a.__gostje!==false}', b); }
  /** Čaka po uri igre (sličice), ne po stenski uri. */
  cakaj(s) { return this.p.evaluate((s) => new Promise((r) => { const a = window.__pekarna, o = a.t; const f = () => (a.t - o >= s ? r() : setTimeout(f, 15)); f(); }), s); }
  slicic(n = 2) { return this.p.evaluate((n) => new Promise((r) => { const w = window.__pekarna, o = w.st; const f = () => (w.st - o >= n ? r() : setTimeout(f, 8)); f(); }), n); }
  igra(f, arg) { return this.p.evaluate(`(${f})(window.__pekarna, ${JSON.stringify(arg ?? null)})`); }
  glava(x, y, z) { return this.p.evaluate(([x, y, z]) => window.__xr.position.set(x, y, z), [x, y, z]); }
  /** Pogled v točko sveta (obrne navidezno glavo). */
  async poglej(x, y, z) { await this.p.evaluate(([x, y, z]) => { const a = window.__pekarna, o = a.world.player, v = o.position.clone().set(x, y, z); o.worldToLocal(v); const h = window.__xr.position, dx = v.x - h.x, dy = v.y - h.y, dz = v.z - h.z, yaw = Math.atan2(-dx, -dz), pit = Math.atan2(dy, Math.hypot(dx, dz)); const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pit / 2), sp = Math.sin(pit / 2); window.__xr.quaternion.set(cy * sp, sy * cp, -sy * sp, cy * cp); }, [x, y, z]); await this.slicic(2); }
  /** Dlan (točka prijema) na svetovno točko; naprej = smer prstov (svetovna). */
  async roka(r, x, y, z, naprej = null, korakov = 1) {
    await this.p.evaluate(async ([r, x, y, z, n, k]) => {
      const a = window.__pekarna, o = a.world.player, c = window.__xr.controllers[r === 'leva' ? 'left' : 'right'], v = o.position.clone().set(x, y, z); o.worldToLocal(v);
      const smer = o.position.clone(); if (n) smer.set(...n); else { smer.set(0, -0.35, -1).applyQuaternion(o.quaternion); } smer.applyQuaternion(o.quaternion.clone().invert()).normalize(); const yaw = Math.atan2(-smer.x, -smer.z), pit = Math.asin(smer.y); const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pit / 2), sp = Math.sin(pit / 2); 
      // prostor prijema je pri Quest 3 odmaknjen od lege krmilnika; roka naj bo tam, kjer jo vidi igra
      const Q = o.quaternion.clone(), stara = Q.clone().set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w), od0 = a.world.player.gripSpaces[r === 'leva' ? 'left' : 'right'].position.clone(); od0.x -= c.position.x; od0.y -= c.position.y; od0.z -= c.position.z; od0.applyQuaternion(stara.invert());
      c.quaternion.set(cy * sp, sy * cp, -sy * sp, cy * cp); od0.applyQuaternion(Q.set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w)); if (od0.length() < 0.2) v.sub(od0);
      const od = { x: c.position.x, y: c.position.y, z: c.position.z }; for (let i = 1; i <= k; i++) { const t = i / k; c.position.set(od.x + (v.x - od.x) * t, od.y + (v.y - od.y) * t, od.z + (v.z - od.z) * t); const f = a.st; await new Promise((q) => { const g = () => (a.st > f ? q() : setTimeout(g, 5)); g(); }); }
    }, [r, x, y, z, naprej, korakov]); await this.slicic(1);
  }
  gumb(r, g, v) { return this.p.evaluate(([r, g, v]) => window.__xr.controllers[r === 'leva' ? 'left' : 'right'].updateButtonValue(g, v), [r, g, v]); }
  async pritisni(r, g) { await this.gumb(r, g, 1); await this.slicic(2); await this.gumb(r, g, 0); await this.slicic(2); }
  async palica(r, x, y) { await this.p.evaluate(([r, x, y]) => window.__xr.controllers[r === 'leva' ? 'left' : 'right'].updateAxes('thumbstick', x, y), [r, x, y]); await this.slicic(2); }
  async primi(r) { await this.gumb(r, 'squeeze', 1); await this.slicic(3); } async spusti(r) { await this.gumb(r, 'squeeze', 0); await this.slicic(3); }
  /** Teleport z levo palico: roka pomeri v talni krog, palica naprej in nazaj v sredino. */
  /** Hoja z levo palico po sredini kuhinje do cilja, nato obrat z desno palico proti postaji. */
  async hodi(i) {
    const kje = () => this.igra('(a,i)=>{const c=a.teleport.cilji[i],h=a.world.player.head,v=h.getWorldPosition(a.glava.clone()),q=a.glava.clone().set(0,0,-1).transformDirection(h.matrixWorld),o=a.glava.clone().set(0,0,-1).applyQuaternion(a.world.player.quaternion);return{c:[c.x,c.z,c.yaw],p:[v.x,v.z],s:Math.atan2(-q.x,-q.z),o:Math.atan2(-o.x,-o.z),m:a.teleport.mesto}}', i);
    let k = await kje(); const pot = Math.abs(k.p[0] - k.c[0]) < 0.25 && Math.abs(k.p[1] - k.c[1]) < 0.4 ? [] : [[k.p[0], 0.75], [k.c[0], 0.75]]; pot.push([k.c[0], k.c[1]]); this.sled = this.sled ?? [];
    for (const [x, z] of pot) for (let n = 0; n < 150; n++) { k = await kje(); this.sled.push(k.p); const dx = x - k.p[0], dz = z - k.p[1], d = Math.hypot(dx, dz); if (d < 0.05) break; const v = Math.min(1, 0.24 + d * 1.1), kot = Math.atan2(-dx, -dz) - k.s; await this.palica('leva', -Math.sin(kot) * v, -Math.cos(kot) * v); }
    await this.palica('leva', 0, 0); await this.cakaj(0.25);
    for (let n = 0; n < 8; n++) { k = await kje(); const r = Math.atan2(Math.sin(k.c[2] - k.o), Math.cos(k.c[2] - k.o)); if (Math.abs(r) < Math.PI / 12 + 0.02) break; await this.palica('desna', r > 0 ? -1 : 1, 0); await this.palica('desna', 0, 0); }
    return (await kje()).m === i;
  }
  async pojdi(i) {
    if (await this.igra('(a)=>a.teleport.hoja')) return this.hodi(i);
    const c = await this.igra('(a,i)=>{const C=a.teleport.cilji.map(c=>[c.x,c.z]);const g=a.glava;return {c:C[i],g:[g.x,g.y,g.z],m:a.teleport.mesto,v:a.teleport.hitrost??4.6}}', i); if (c.m === i) return true;
    const dx = c.c[0] - c.g[0], dz = c.c[1] - c.g[2], d = Math.hypot(dx, dz) || 1, px = c.g[0] + (dx / d) * 0.25, pz = c.g[2] + (dz / d) * 0.25, y = 1.15, D = Math.max(0.05, d - 0.25), v = c.v;
    // kot meta za domet D z višine y
    let naj = -1.5, m = 9; for (let k = -1.55; k < 0.6; k += 0.01) { const vy = v * Math.sin(k), vx = v * Math.cos(k), t = (vy + Math.sqrt(vy * vy + 2 * 9.8 * y)) / 9.8, e = Math.abs(vx * t - D); if (e < m) { m = e; naj = k; } }
    await this.roka('leva', px, y, pz, [(dx / d) * Math.cos(naj), Math.sin(naj), (dz / d) * Math.cos(naj)]); await this.palica('leva', 0, -1); await this.slicic(2); await this.palica('leva', 0, 0); await this.slicic(3); return (await this.igra('(a)=>a.teleport.mesto')) === i;
  }
  /** Klik na gumb plošče z žarkom desnega (ali levega) krmilnika. */
  async klikStran() { await this.p.setViewportSize({ width: 1280, height: 860 }); await this.p.locator('.vp-zacni').click(); await this.p.setViewportSize({ width: 400, height: 300 }); }
  async klik(id, r = 'desna', polje = 'odprta') {
    const t = await this.igra(`(a,id)=>{const p=a.${polje};if(!p)return null;const g=p.gumbi.find(x=>x.id===id);if(!g)return{ni:p.gumbi.map(x=>x.id)};const v=a.glava.clone().set(((g.x+g.w/2)/1000/p.sirina-.5)*p.sirina,(.5-(g.y+g.h/2)/1000/p.visina)*p.visina,0.01);p.koren.localToWorld(v);const G=a.glava;return{v:[v.x,v.y,v.z],g:[G.x,G.y,G.z]}}`, id);
    if (!t?.v) throw new Error(`Ni gumba ${id}: ${JSON.stringify(t)}`); const [x, y, z] = t.v, s = r === 'desna' ? 0.2 : -0.2, o = [t.g[0] + (x - t.g[0]) * 0.25 + s * 0.5, t.g[1] - 0.35, t.g[2] + (z - t.g[2]) * 0.25];
    // žarek in dlan nista poravnana: dvakrat popravi smer po dejanskem žarku
    let n = [x - o[0], y - o[1], z - o[2]]; await this.roka(r, ...o, n); for (let i = 0; i < 3; i++) { const e = await this.igra(`(a,q)=>{const r=a.vnos[q[0]];return[r.zarekP.x,r.zarekP.y,r.zarekP.z,r.zarekS.x,r.zarekS.y,r.zarekS.z]}`, [r]); const zel = [x - e[0], y - e[1], z - e[2]], L = Math.hypot(...zel), N = Math.hypot(...n); n = n.map((q, j) => q / N + (zel[j] / L - e[3 + j])); await this.roka(r, ...o, n); }
    await this.cakaj(0.25); await this.pritisni(r, 'trigger'); await this.cakaj(0.1);
  }
  stanje() { return this.igra('(a)=>({...a.stanje})'); }
  async slika(ime) { mkdirSync(join(process.env.E2E_SLIKE ?? join(KOREN, 'artifacts')), { recursive: true }); await this.lahko(false); await this.p.setViewportSize({ width: 1280, height: 860 }); await this.slicic(3); await this.p.screenshot({ path: ime.startsWith('/') ? ime : join(process.env.E2E_SLIKE ?? join(KOREN, 'artifacts'), ime) }); await this.p.setViewportSize({ width: 400, height: 300 }); await this.lahko(true); await this.slicic(1); }
}
