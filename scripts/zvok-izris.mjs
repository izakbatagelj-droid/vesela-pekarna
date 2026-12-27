#!/usr/bin/env node
// Merjenje zvoka brez poslušanja: node scripts/zvok-izris.mjs [--samo=uspeh,skladba:1] [--wav=/mapa] [--sekund=30] [--json]
// Vsak učinek, zanko, glas in skladbo izriše z OfflineAudioContext skozi isti razred Zvok kot v igri.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const srv = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await srv.listen();
const url = `http://127.0.0.1:${srv.httpServer.address().port}/vesela-pekarna`;
const b = await chromium.launch(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
const p = await b.newPage(); let izjem = 0;
p.on('pageerror', (e) => { izjem++; console.log('[izjema]', e.message); });
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 300)); });
await p.route('**/izris-zvoka.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Izris</title>' }));
await p.goto(`${url}/izris-zvoka.html`);
const seznam = await p.evaluate(async (osnova) => {
  const { Zvok } = await import(`${osnova}/src/view/zvok/index.ts`), { UCINKI } = await import(`${osnova}/src/view/zvok/ucinki.ts`);
  const { ZANKE } = await import(`${osnova}/src/view/zvok/zanke.ts`), { GLASOVI } = await import(`${osnova}/src/view/zvok/govor.ts`), { SKLADBE } = await import(`${osnova}/src/view/zvok/skladbe.ts`);
  const SR = 48000;
  const fft = (re, im) => {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let k = n >> 1; for (; j & k; k >>= 1) j ^= k; j ^= k; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let l = 2; l <= n; l <<= 1) for (let i = 0; i < n; i += l) for (let k = 0; k < l / 2; k++) {
      const a = -2 * Math.PI * k / l, c = Math.cos(a), s = Math.sin(a), u = i + k, v = u + l / 2, x = re[v] * c - im[v] * s, y = re[v] * s + im[v] * c;
      re[v] = re[u] - x; im[v] = im[u] - y; re[u] += x; im[u] += y;
    }
  };
  const utezA = (f) => { const q = f * f, a = 12194 ** 2 * q * q / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2)); return a * a * 1.585; };
  const dB = (x) => x > 0 ? 20 * Math.log10(x) : -Infinity;
  const izmeri = (buf) => {
    const L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length; let vrh = 0, nan = 0;
    for (let i = 0; i < n; i++) { if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) nan++; vrh = Math.max(vrh, Math.abs(L[i]), Math.abs(R[i])); }
    const prag = Math.max(3e-4, vrh * .01); let z = 0, k = n - 1; while (z < n && Math.abs(L[z]) < prag && Math.abs(R[z]) < prag) z++; while (k > z && Math.abs(L[k]) < prag && Math.abs(R[k]) < prag) k--;
    if (z >= n) return { trajanje: 0, vrh: dB(vrh), rms: -Infinity, glasno: -Infinity, tezisce: 0, klik: 0, nan, rep: 0, odtis: [] };
    let e = 0; for (let i = z; i <= k; i++) e += (L[i] ** 2 + R[i] ** 2) / 2;
    // Preskok: sunek druge razlike, ki mu okolica (±6 ms) ni podobna.
    let klik = 0; const d2 = (i) => L[i] - 2 * L[i - 1] + L[i - 2], W = 300; let s = 0; for (let i = 2; i < 2 * W + 2; i++) s += d2(i) ** 2;
    for (let i = W + 2; i < n - W - 1; i++) { const x = Math.abs(d2(i)); if (x > .012) { let blizu = 0; for (let j = -3; j <= 3; j++) blizu += d2(i + j) ** 2; if (x / Math.sqrt(Math.max(1e-12, s - blizu) / (2 * W)) > 14) klik++; } s += d2(i + W) ** 2 - d2(i - W) ** 2; }
    // Spekter: A-uteženo največje trenutno glasno okno, težišče in odtis (24 pasov × 4 časi).
    const N = 4096, skok = Math.max(1024, Math.floor((k - z) / 400)); let glasno = 0, st = 0, sm = 0; const odtis = new Array(96).fill(0);
    for (let o = Math.max(0, z - 1024); o < k; o += skok) {
      const re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = ((L[o + i] ?? 0) + (R[o + i] ?? 0)) / 2 * (.5 - .5 * Math.cos(2 * Math.PI * i / N));
      fft(re, im); let g = 0; const cas = Math.max(0, Math.min(3, Math.floor((o - z + N / 2) / Math.max(1, k - z) * 4)));
      for (let i = 2; i < N / 2; i++) { const f = i * SR / N, m = re[i] ** 2 + im[i] ** 2, a = m * utezA(f); g += a; st += f * m; sm += m; odtis[Math.max(0, Math.min(23, Math.floor(Math.log2(f / 60) * 3))) + 24 * cas] += a; }
      glasno = Math.max(glasno, Math.sqrt(2 * g / (N * N * .375)));
    }
    const no = Math.hypot(...odtis.map(Math.sqrt)) || 1;
    return { trajanje: (k - z) / SR, vrh: dB(vrh), rms: dB(Math.sqrt(e / (k - z + 1))), glasno: dB(glasno), tezisce: st / sm, klik, nan, rep: Math.max(...L.slice(-240).map(Math.abs)), odtis: odtis.map((x) => Math.sqrt(x) / no) };
  };
  const wav = (buf) => { const n = buf.length, d = new DataView(new ArrayBuffer(44 + n * 4)), t = (o, x) => [...x].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); t(36, 'data'); d.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) d.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, buf.getChannelData(c)[i])) * 32767, true); let s = ''; const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  window.izrisi = async (kljuc, sekund, zWav) => {
    let x = 12345; Math.random = () => (x = (x * 16807) % 2147483647) / 2147483647;
    const [vrsta, ime] = kljuc.split(':'), dolz = { ucinek: 4, zanka: 9, govor: 4, skladba: sekund, gneca: 4, premor: 4, kontrola: 2 }[vrsta];
    const ctx = new OfflineAudioContext(2, dolz * SR, SR), zv = new Zvok(() => ctx); let osc = 0;
    const izv = ctx.createOscillator.bind(ctx), casi = []; ctx.createOscillator = () => { osc++; const o = izv(), z = o.start.bind(o), k = o.stop.bind(o), v = [0, 1e9]; o.start = (t = 0) => { v[0] = t; casi.push(v); z(t); }; o.stop = (t = 0) => { v[1] = t; k(t); }; return o; };
    zv.glasnost(1, 1, false); zv.omogoci(); const ob = (t, f) => ctx.suspend(t).then(() => { f(); return ctx.resume(); });
    if (vrsta === 'ucinek') zv.ucinek(ime);
    if (vrsta === 'zanka') { zv.zanka(ime, 'a', true); ob(5, () => zv.zanka(ime, 'a', false)); }
    if (vrsta === 'govor') zv.govor(ime, 7);
    if (vrsta === 'skladba') { zv.glasba(Number(ime) || ime, .7); zv.razporediDo(.4); for (let t = .2; t < sekund; t += .2) ob(t, () => zv.razporediDo(ctx.currentTime + .4)); }
    if (vrsta === 'premor') { zv.glasba(1, .7); for (let i = 0; i < 40; i++) ob(.05 + i * .09, () => { if (i === 12) zv.premor(true); if (i === 26) zv.premor(false); zv.razporediDo(ctx.currentTime + .3); }); }
    if (vrsta === 'kontrola') { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 220; g.gain.setValueAtTime(.2, .3); g.gain.setValueAtTime(0, 1.0012); o.connect(g); g.connect(ctx.destination); o.start(.3); } // namerno odrezan ton
    if (vrsta === 'gneca') { zv.glasba('slavje', 1); zv.razporediDo(4); zv.zanka('mesalnik', 'a', true); zv.zanka('pecica', 'a', true); zv.zanka('cvrtnik', 'a', true); ['uspeh', 'blagajna', 'zvonecVrat', 'dosezek', 'konecDneva', 'padec', 'vrataPecicaZapri', 'opozoriloPeke', 'kovanci', 'gneti', 'cvrtje', 'peceno'].forEach((u) => zv.ucinek(u, { moc: 1.5 })); ['marica', 'vid', 'pika'].forEach((l) => zv.govor(l, 9)); }
    const t0 = performance.now(), buf = await ctx.startRendering(), ms = performance.now() - t0, m = izmeri(buf);
    let hkrati = 0; const d = casi.flatMap(([a, z]) => [[a, 1], [Math.min(z, dolz), -1]]).sort((a, c) => a[0] - c[0] || a[1] - c[1]); let n = 0; for (const [, v] of d) hkrati = Math.max(hkrati, n += v);
    return { kljuc, ...m, osc: hkrati, cpu: ms / dolz / 10, wav: zWav ? wav(buf) : null };
  };
  return [...Object.keys(UCINKI).map((u) => `ucinek:${u}`), ...Object.keys(ZANKE).map((u) => `zanka:${u}`), ...Object.keys(GLASOVI).map((u) => `govor:${u}`), ...Object.keys(SKLADBE).map((u) => `skladba:${u}`), 'gneca:vse', 'premor:1'];
}, '/vesela-pekarna');
const kontrola = await p.evaluate(() => window.izrisi('kontrola:klik', 1, false)); if (!kontrola.klik) { console.log('Merilnik preskokov ne zazna namernega preskoka.'); process.exit(2); }
const samo = typeof arg.samo === 'string' ? arg.samo.split(',') : null, rez = [];
if (typeof arg.wav === 'string') mkdirSync(arg.wav, { recursive: true });
if (!arg.json) console.log('zvok                       traja   vrh dB  RMS dB  dB(A)  težišče  osc  klik  NaN  CPU%  opomba');
for (const k of seznam) {
  if (samo && !samo.some((s) => k === s || k.endsWith(`:${s}`) || k.startsWith(`${s}:`))) continue;
  const m = await p.evaluate(([a, s, w]) => window.izrisi(a, s, w), [k, Number(arg.sekund ?? 30), typeof arg.wav === 'string']);
  if (m.wav) writeFileSync(join(arg.wav, `${k.replace(':', '-')}.wav`), Buffer.from(m.wav, 'base64'));
  const op = []; if (m.vrh > -3) op.push('PREGLASNO'); if (!(m.glasno > -45)) op.push('PRETIHO'); if (m.nan) op.push('NaN'); if (m.klik) op.push('KLIK'); if (!k.startsWith('skladba') && k !== 'gneca:vse' && k !== 'premor:1' && m.rep > 1e-3) op.push('REP');
  if (k.startsWith('skladba') && m.osc > 24) op.push('OSCILATORJI');
  m.opomba = op.join(' '); rez.push(m);
  if (!arg.json) console.log(k.padEnd(26), m.trajanje.toFixed(2).padStart(5), m.vrh.toFixed(1).padStart(7), m.rms.toFixed(1).padStart(7), m.glasno.toFixed(1).padStart(6), m.tezisce.toFixed(0).padStart(7), String(m.osc).padStart(5), String(m.klik).padStart(5), String(m.nan).padStart(4), m.cpu.toFixed(1).padStart(5), ' ', m.opomba);
}
const pod = (a, c) => a.odtis.reduce((s, x, i) => s + x * c.odtis[i], 0), pari = [];
for (const v of ['ucinek', 'zanka', 'govor']) { const r = rez.filter((x) => x.kljuc.startsWith(v)); for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) { const s = pod(r[i], r[j]) * Math.min(1, Math.min(r[i].trajanje, r[j].trajanje) / Math.max(r[i].trajanje, r[j].trajanje) + .25); if (s > (v === 'govor' ? .985 : .9)) pari.push([s, r[j].kljuc, r[i].kljuc]); } }
const kljucni = ['mesalnikStart', 'vrataPecicaOdpri', 'vrataPecicaZapri', 'zvonecVrat', 'blagajna', 'uspeh'].map((u) => rez.find((r) => r.kljuc === `ucinek:${u}`)).filter(Boolean); let naj = 0; for (const a of kljucni) for (const c of kljucni) if (a !== c) naj = Math.max(naj, pod(a, c));
if (arg.json) console.log(JSON.stringify(rez.map(({ odtis, wav, ...r }) => r)));
else { console.log('\nPreveč podobni pari:', pari.length ? '' : 'nobeden'); for (const [s, a, c] of pari.sort((x, y) => y[0] - x[0])) console.log(' ', s.toFixed(3), a, c); console.log('Največja podobnost med ključnimi učinki:', naj.toFixed(3)); }
const napak = rez.filter((r) => r.opomba).length + izjem; if (!arg.json) console.log(`Izrisanih ${rez.length}, z opombo ${napak}.`);
await b.close(); await srv.close(); process.exit(napak ? 1 : 0);
