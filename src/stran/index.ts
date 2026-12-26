import './stran.css';
import { ikonaSvg } from '../view/vmesnik/ikone';
import { ilustracija } from './ilustracija';

export type KodaNapake = 'nepodprto' | 'zavrnjeno' | 'nivarno' | 'zasedeno' | 'splosno';
export type StanjeStrani = { vrsta: 'preverjam' } | { vrsta: 'pripravljeno' } | { vrsta: 'nalagam'; delez: number } | { vrsta: 'vSeji' } | { vrsta: 'napaka'; koda: KodaNapake };
export interface DejanjaStrani { zacni(): void; preveriZnova(): void; predogled?(): void }
export interface Stran { stanje(s: StanjeStrani): void; opozorilo(besedilo: string | null): void; skrij(b: boolean): void }

const NAPAKE: Record<KodaNapake, readonly [naslov: string, opis: string]> = {
  nepodprto: ['Očal ne najdem', 'Igra potrebuje očala za navidezno resničnost. Odpri to stran v brskalniku na očalih Meta Quest 3.'],
  zavrnjeno: ['Vstop ni bil dovoljen', 'Brskalnik mora dobiti tvoje dovoljenje za navidezno resničnost. Preveri znova in ob vprašanju izberi »Dovoli«.'],
  nivarno: ['Povezava ni varna', 'Navidezna resničnost deluje samo na varni povezavi. Naslov strani se mora začeti s https://.'],
  zasedeno: ['Očala so zasedena', 'Na očalih že teče druga igra. Zapri jo in preveri znova.'],
  splosno: ['Igra se ni odprla', 'Nekaj se je zataknilo. Preveri, ali sta očala in kontrolerja prižgana, nato preveri znova.'],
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
  <div class="vp-napaka" role="alert" hidden><b></b><p></p><div class="vp-gumbi"><button type="button" class="vp-znova">Preveri znova</button></div></div>
  <div class="vp-stanje" role="status" aria-live="polite"></div>
  <div class="vp-trak" role="progressbar" aria-label="Priprava pekarne" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div>
  <div class="vp-opozorilo" role="status" hidden></div>
  <p class="vp-drobno">Igra deluje na očalih Meta Quest&nbsp;3 v&nbsp;brskalniku.</p>
  ${razvoj ? '<p class="vp-crke">č š ž Č Š Ž<br>Že pečeš štrudelj?</p>' : ''}
</section>`;
  koren.append(el);
  const q = <T extends Element>(s: string): T => el.querySelector<T>(s)!;
  const slika = q<SVGSVGElement>('.vp-slika'), kartica = q<HTMLElement>('.vp-kartica'), zacni = q<HTMLButtonElement>('.vp-zacni'), napis = q<HTMLElement>('.vp-zacni span'), puscica = q<SVGElement>('.vp-zacni svg');
  const napaka = q<HTMLElement>('.vp-napaka'), status = q<HTMLElement>('.vp-stanje'), trak = q<HTMLElement>('.vp-trak'), opoz = q<HTMLElement>('.vp-opozorilo'), znova = q<HTMLButtonElement>('.vp-znova');

  // Klic teče neposredno v obravnavi klika, ker brskalnik sejo XR dovoli samo ob uporabnikovi gesti.
  zacni.addEventListener('click', () => dejanja.zacni());
  znova.addEventListener('click', () => dejanja.preveriZnova());
  if (dejanja.predogled) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vp-pogled'; b.textContent = 'Poglej pekarno'; b.addEventListener('click', () => dejanja.predogled!()); q('.vp-gumbi').append(b);
  }
  const pokonci = matchMedia('(max-aspect-ratio: 1/1), (max-width: 820px)'), nizko = matchMedia('(max-height: 520px) and (min-aspect-ratio: 1/1)');
  const izrez = (): void => { const p = pokonci.matches && !nizko.matches; slika.setAttribute('viewBox', p ? '676 180 780 700' : '0 0 1672 941'); slika.setAttribute('preserveAspectRatio', p ? 'xMidYMid slice' : 'xMaxYMid slice'); };
  izrez(); pokonci.addEventListener('change', izrez); nizko.addEventListener('change', izrez);

  const stanje = (s: StanjeStrani): void => {
    const jeNapaka = s.vrsta === 'napaka', imelFokus = zacni === document.activeElement || znova === document.activeElement;
    zacni.disabled = s.vrsta !== 'pripravljeno'; puscica.style.display = zacni.disabled ? 'none' : '';
    napis.textContent = s.vrsta === 'preverjam' ? 'Preverjam očala …' : s.vrsta === 'nalagam' ? 'Pripravljam …' : s.vrsta === 'vSeji' ? 'Igra teče' : 'Začni igro';
    status.textContent = s.vrsta === 'nalagam' ? `Pečice se ogrevajo: ${Math.round(Math.max(0, Math.min(1, s.delez)) * 100)} %` : s.vrsta === 'vSeji' ? 'Nadeni si očala. Pekarna te čaka.' : '';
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
