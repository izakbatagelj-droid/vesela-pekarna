import { naloziPisave } from './view/kit/pisave';
import { ustvariStran, type KodaNapake } from './stran';
import type { Soba } from './skupaj/soba';
import type { Aplikacija } from './vr/aplikacija';

const q = new URLSearchParams(location.search);
let app: Aplikacija | null = null, nalaganje: Promise<Aplikacija> | null = null, podprto = false;
const prostor = document.getElementById('prostor') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'prostor' }));
const stranKoren = document.getElementById('stran') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'stran' }));

const stran = ustvariStran(stranKoren, { zacni, preveriZnova: () => void preveri(), predogled: () => void ogled(), skupaj: zacniSkupaj });

function pripravi(): Promise<Aplikacija> {
  nalaganje ??= (async () => {
    stran.stanje({ vrsta: 'nalagam', delez: 0.05 }); await naloziPisave();
    const m = await import('./vr/aplikacija'); stran.stanje({ vrsta: 'nalagam', delez: 0.2 });
    app = await m.Aplikacija.ustvari(prostor, stran, (d) => stran.stanje({ vrsta: 'nalagam', delez: 0.2 + d * 0.8 }));
    if (q.has('meritev') || q.has('obremenitev')) app.meritev = true; if (q.has('obremenitev')) app.obremenitev();
    if (q.has('razvoj')) Object.assign(window, { __pekarna: app });
    return app;
  })();
  return nalaganje;
}

/** Vnaprej preveri podporo in pripravi pekarno, da se ob kliku seja zahteva takoj. */
async function preveri(): Promise<void> {
  stran.stanje({ vrsta: 'preverjam' });
  if (!window.isSecureContext) { stran.stanje({ vrsta: 'napaka', koda: 'nivarno' }); return; }
  podprto = await (navigator.xr?.isSessionSupported('immersive-vr') ?? Promise.resolve(false)).catch(() => false);
  if (!podprto && !q.has('razvoj')) { stran.stanje({ vrsta: 'napaka', koda: 'nepodprto' }); return; }
  try { await pripravi(); stran.stanje(podprto ? { vrsta: 'pripravljeno' } : { vrsta: 'napaka', koda: 'nepodprto' }); } catch (e) { console.error(e); nalaganje = null; stran.stanje({ vrsta: 'napaka', koda: 'splosno' }); }
}
function zacni(): void {
  if (!app) { void preveri(); return; }
  void app.vstopi().then((koda) => { if (koda) stran.stanje({ vrsta: 'napaka', koda: koda as KodaNapake }); });
}
function zacniSkupaj(s: Soba): void {
  if (!app || !podprto) { s.zapri(); return; }
  app.priklopiSobo(s);
  void app.vstopi().then((koda) => {
    if (koda) { app?.odklopiSobo(); stran.stanje({ vrsta: 'napaka', koda: koda as KodaNapake }); }
  });
}
/** Brez očal lahko obiskovalec pogleda pekarno v oknu brskalnika. */
async function ogled(): Promise<void> {
  let a: Aplikacija; try { a = await pripravi(); } catch (e) { console.error(e); nalaganje = null; stran.stanje({ vrsta: 'napaka', koda: 'splosno' }); return; }
  a.world.renderMode = 'continuous'; stran.skrij(true); document.body.classList.add('ogled');
  const nazaj = document.createElement('button'); nazaj.type = 'button'; nazaj.textContent = 'Nazaj'; nazaj.className = 'ogled-nazaj';
  nazaj.addEventListener('click', () => { nazaj.remove(); document.body.classList.remove('ogled'); a.world.renderMode = 'on-demand'; stran.skrij(false); stran.stanje(podprto ? { vrsta: 'pripravljeno' } : { vrsta: 'napaka', koda: 'nepodprto' }); });
  document.body.append(nazaj); nazaj.focus();
}
void preveri();
