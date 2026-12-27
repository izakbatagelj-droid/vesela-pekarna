import './stran.css';
import { ikonaSvg } from '../view/vmesnik/ikone';
import { ilustracija } from './ilustracija';
import { besedila } from '../data/besedila';
import type { Soba } from '../skupaj/soba';

export type KodaNapake = 'nepodprto' | 'zavrnjeno' | 'nivarno' | 'zasedeno' | 'splosno';
export type StanjeStrani = { vrsta: 'preverjam' } | { vrsta: 'pripravljeno' } | { vrsta: 'nalagam'; delez: number } | { vrsta: 'vSeji' } | { vrsta: 'napaka'; koda: KodaNapake };
export interface DejanjaStrani { zacni(): void; preveriZnova(): void; predogled?(): void; skupaj?(soba: Soba): void }
export interface Stran { stanje(s: StanjeStrani): void; opozorilo(besedilo: string | null): void; skrij(b: boolean): void }

const NAPAKE: Record<KodaNapake, readonly [naslov: string, opis: string]> = {
  nepodprto: [besedila.stran.ocalNeNajdem, besedila.stran.igraPotrebujeOcalaZaNavideznoResnicnost],
  zavrnjeno: [besedila.stran.vstopNiBilDovoljen, besedila.stran.brskalnikMoraDobitiTvojeDovoljenjeZa],
  nivarno: [besedila.stran.povezavaNiVarna, 'Navidezna resničnost deluje samo na varni povezavi. Naslov strani se mora začeti s https://.'],
  zasedeno: [besedila.stran.ocalaSoZasedena, besedila.stran.naOcalihZeTeceDrugaIgra],
  splosno: [besedila.stran.igraSeNiOdprla, besedila.stran.nekajSeJeZatakniloPreveriAli],
};

export function ustvariStran(koren: HTMLElement, dejanja: DejanjaStrani): Stran {
  document.documentElement.lang = 'sl';
  const razvoj = new URLSearchParams(location.search).has('razvoj');
  const el = document.createElement('main'); el.className = 'vp';
  el.innerHTML = `<svg class="vp-slika" viewBox="0 0 1672 941" preserveAspectRatio="xMaxYMid slice" role="img" aria-label="Pekarna na vaškem trgu. Pred vrati robot Drobtinček drži krof.">${ilustracija()}</svg>
<section class="vp-kartica" aria-labelledby="vp-naslov">
  ${ikonaSvg('zemljica', 'class="vp-znak"')}
  <h1 id="vp-naslov">Vesela pekarna</h1>
  <ul class="vp-navodila"><li>Primi s stranskim gumbom.</li><li>Izberi s sprožilcem.</li></ul>
  <button type="button" class="vp-zacni" disabled><span></span>${ikonaSvg('igraj')}</button>
  <button type="button" class="vp-skupaj">${besedila.dvoje.igraj}</button>
  <button type="button" class="vp-demo">${besedila.stran.poglejDemo}</button>
  <div class="vp-napaka" role="alert" hidden><b></b><p></p><div class="vp-gumbi"><button type="button" class="vp-znova">Preveri znova</button></div></div>
  <div class="vp-stanje" role="status" aria-live="polite"></div>
  <div class="vp-trak" role="progressbar" aria-label="Priprava pekarne" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div>
  <div class="vp-opozorilo" role="status" hidden></div>
  <p class="vp-drobno">Igra deluje na očalih Meta Quest&nbsp;3 v&nbsp;brskalniku.</p>
  ${razvoj ? '<p class="vp-crke">č š ž Č Š Ž<br>Že pečeš štrudelj?</p>' : ''}
</section>
<dialog class="vp-film" aria-label="${besedila.stran.demoVideo}"><video controls playsinline preload="none" poster="${import.meta.env.BASE_URL}demo/vesela-pekarna.jpg"></video><button type="button" class="vp-zapri">${besedila.stran.zapriDemo}</button></dialog>`;
  koren.append(el);
  const q = <T extends Element>(s: string): T => el.querySelector<T>(s)!;
  const slika = q<SVGSVGElement>('.vp-slika'), kartica = q<HTMLElement>('.vp-kartica'), zacni = q<HTMLButtonElement>('.vp-zacni'), napis = q<HTMLElement>('.vp-zacni span'), puscica = q<SVGElement>('.vp-zacni svg');
  const skupaj = q<HTMLButtonElement>('.vp-skupaj'), soba = new URLSearchParams(location.search).get('soba') ?? '';
  const prikaziSkupaj = (povabilo = ''): void => {
    skupaj.disabled = true;
    void import('./skupaj').then(({ pripraviSkupaj }) => {
      pripraviSkupaj(el, povabilo, () => !zacni.disabled, (s) => dejanja.skupaj?.(s));
      skupaj.disabled = false;
      if (!povabilo) skupaj.click();
    }).catch(() => { skupaj.disabled = false; opoz.textContent = besedila.dvoje.napaka; opoz.hidden = false; });
  };
  skupaj.hidden = !dejanja.skupaj;
  skupaj.onclick = () => prikaziSkupaj();
  if (dejanja.skupaj && /^\d{4}$/.test(soba)) prikaziSkupaj(soba);
  const napaka = q<HTMLElement>('.vp-napaka'), status = q<HTMLElement>('.vp-stanje'), trak = q<HTMLElement>('.vp-trak'), opoz = q<HTMLElement>('.vp-opozorilo'), znova = q<HTMLButtonElement>('.vp-znova');

  // Klic teče neposredno v obravnavi klika, ker brskalnik sejo XR dovoli samo ob uporabnikovi gesti.
  zacni.addEventListener('click', () => dejanja.zacni());
  znova.addEventListener('click', () => dejanja.preveriZnova());
  // video se začne prenašati šele ob kliku
  const film = q<HTMLDialogElement>('.vp-film'), video = q<HTMLVideoElement>('.vp-film video');
  q('.vp-demo').addEventListener('click', () => { if (!video.src) video.src = `${import.meta.env.BASE_URL}demo/vesela-pekarna.mp4`; film.showModal(); void video.play().catch(() => undefined); });
  q('.vp-zapri').addEventListener('click', () => film.close()); film.addEventListener('close', () => video.pause()); film.addEventListener('click', (d) => { if (d.target === film) film.close(); });
  if (dejanja.predogled) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vp-pogled'; b.textContent = besedila.stran.poglejPekarno; b.addEventListener('click', () => dejanja.predogled!()); q('.vp-gumbi').append(b);
  }
  const pokonci = matchMedia('(max-aspect-ratio: 1/1), (max-width: 820px)'), nizko = matchMedia('(max-height: 520px) and (min-aspect-ratio: 1/1)');
  const izrez = (): void => { const p = pokonci.matches && !nizko.matches; slika.setAttribute('viewBox', p ? '676 180 780 700' : '0 0 1672 941'); slika.setAttribute('preserveAspectRatio', p ? 'xMidYMid slice' : 'xMaxYMid slice'); };
  izrez(); pokonci.addEventListener('change', izrez); nizko.addEventListener('change', izrez);

  const stanje = (s: StanjeStrani): void => {
    const jeNapaka = s.vrsta === 'napaka', imelFokus = zacni === document.activeElement || znova === document.activeElement;
    zacni.disabled = s.vrsta !== 'pripravljeno'; el.dispatchEvent(new Event('pripravljena-pekarna')); puscica.style.display = zacni.disabled ? 'none' : '';
    napis.textContent = s.vrsta === 'preverjam' ? besedila.stran.preverjamOcala : s.vrsta === 'nalagam' ? 'Pripravljam …' : s.vrsta === 'vSeji' ? besedila.stran.igraTece : besedila.stran.zacniIgro;
    status.textContent = s.vrsta === 'nalagam' ? besedila.stran.peciceSeOgrevajo(Math.round(Math.max(0, Math.min(1, s.delez)) * 100)) : s.vrsta === 'vSeji' ? besedila.stran.nadeniSiOcalaPekarnaTeCaka : '';
    if (s.vrsta === 'vSeji' && film.open) film.close();
    trak.hidden = s.vrsta !== 'nalagam';
    if (s.vrsta === 'nalagam') { const d = Math.round(Math.max(0, Math.min(1, s.delez)) * 100); trak.setAttribute('aria-valuenow', String(d)); (trak.firstElementChild as HTMLElement).style.width = `${d}%`; }
    kartica.classList.toggle('stisnjena', jeNapaka); napaka.hidden = !jeNapaka;
    if (jeNapaka) { const [a, b] = NAPAKE[s.koda]; q('.vp-napaka b').textContent = a; q('.vp-napaka p').textContent = b; if (imelFokus) znova.focus(); }
    else if (imelFokus && !zacni.disabled) zacni.focus();
  };
  stanje({ vrsta: 'preverjam' });
  return {
    stanje,
    opozorilo(b) { opoz.hidden = !b; opoz.textContent = b ?? ''; },
    skrij(b) { el.hidden = b; },
  };
}
