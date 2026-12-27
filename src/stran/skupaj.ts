import { besedila } from '../data/besedila';
import type { Soba, StanjeSobe } from '../skupaj/soba';

export function pripraviSkupaj(koren: HTMLElement, povabilo: string, pripravljeno: () => boolean, vstop: (s: Soba) => void): void {
  const b = besedila.dvoje;
  const dialog = document.createElement('dialog');
  dialog.className = 'vp-skupaj-okno';
  dialog.setAttribute('aria-labelledby', 'vp-skupaj-naslov');
  dialog.innerHTML = `
    <h2 id="vp-skupaj-naslov">${b.igraj}</h2>
    <p>${b.varnost}</p>
    <div class="vp-skupaj-izbira"><button type="button" class="vp-odpri-sobo">${b.odpri}</button><button type="button" class="vp-izberi-sobo">${b.pridruzi}</button></div>
    <div class="vp-vnos-kode" hidden>
      <output class="vp-koda" aria-label="${b.koda}" aria-live="polite"></output>
      <div class="vp-tipke">
        ${Array.from({ length: 10 }, (_, i) => (i + 1) % 10).map((i) => `<button type="button" data-stevilka="${i}">${i}</button>`).join('')}
        <button type="button" class="vp-brisi-kodo" aria-label="${b.brisi}">⌫</button>
      </div>
      <button type="button" class="vp-pridruzi-sobo">${b.pridruzi}</button>
    </div>
    <div class="vp-povabilo" hidden><output class="vp-koda" aria-label="${b.koda}"></output><button type="button" class="vp-deli-sobo">${b.deli}</button></div>
    <p class="vp-skupaj-sporocilo" role="status" aria-live="polite"></p>
    <button type="button" class="vp-vstopi-skupaj" hidden>${b.vstopi}</button>
    <button type="button" class="vp-skupaj-nazaj">${b.nazaj}</button>`;
  koren.append(dialog);
  const q = <T extends HTMLElement = HTMLElement>(x: string): T => dialog.querySelector<T>(x)!;
  const izbira = q('.vp-skupaj-izbira'), vnos = q('.vp-vnos-kode'), deli = q('.vp-povabilo'), opis = q('.vp-skupaj-sporocilo');
  const vstopi = q<HTMLButtonElement>('.vp-vstopi-skupaj'), pridruzi = q<HTMLButtonElement>('.vp-pridruzi-sobo');
  const kodaVnosa = q('.vp-vnos-kode output'), kodaSobe = q('.vp-povabilo output');
  let s: Soba | null = null, koda = '', poskus = 0, vIgro = false;
  const vpis = (k: string): void => { koda = k; kodaVnosa.textContent = k.padEnd(4, '–'); pridruzi.disabled = k.length !== 4; };
  const napisi = (st: StanjeSobe): void => {
    opis.textContent = st === 'osvezi' ? `${b.drugacna} ${b.osvezi}.` : b[st];
    vstopi.hidden = !(s?.vloga === 'gostitelj' && ['cakam', 'skupaj', 'odsel'].includes(st) || st === 'skupaj');
    pridruzi.disabled = st === 'povezujem' || koda.length !== 4;
    if (st === 'osvezi') {
      vstopi.hidden = false; vstopi.textContent = b.osvezi; vstopi.disabled = false;
    } else {
      vstopi.textContent = b.vstopi;
      vstopi.disabled = !pripravljeno();
    }
  };
  koren.addEventListener('pripravljena-pekarna', () => { if (s && dialog.open) napisi(s.stanje); });
  const prikaziVnos = (): void => { izbira.hidden = true; vnos.hidden = false; opis.textContent = ''; vpis(koda); };
  q('.vp-izberi-sobo').onclick = prikaziVnos;
  q('.vp-tipke').onclick = ({ target }) => {
    const n = (target as HTMLElement | null)?.dataset.stevilka;
    if (n !== undefined && koda.length < 4) vpis(koda + n);
  };
  q('.vp-brisi-kodo').onclick = () => vpis(koda.slice(0, -1));
  const zacni = async (gostitelj: boolean): Promise<void> => {
    const n = ++poskus;
    s?.zapri(); s = null; izbira.hidden = true; vstopi.hidden = true; napisi('povezujem');
    try {
      const { Soba } = await import('../skupaj/soba');
      const nova = gostitelj ? await Soba.odpri() : await Soba.pridruzi(koda);
      if (n !== poskus || !dialog.open) { nova.zapri(); return; }
      s = nova; s.obStanju = napisi;
      deli.hidden = !gostitelj;
      kodaSobe.textContent = nova.koda;
      napisi(nova.stanje);
    } catch {
      if (n !== poskus) return;
      napisi('napaka');
      if (gostitelj) izbira.hidden = false;
    }
  };
  q('.vp-odpri-sobo').onclick = () => void zacni(true);
  pridruzi.onclick = () => void zacni(false);
  q('.vp-deli-sobo').onclick = () => {
    if (!s) return;
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('soba', s.koda);
    if (['localhost', '127.0.0.1'].includes(location.hostname)) {
      const signal = new URLSearchParams(location.search).get('signal');
      if (signal) url.searchParams.set('signal', signal);
    }
    void navigator.clipboard.writeText(url.href).then(() => { opis.textContent = b.kopirano; }, () => { kodaSobe.textContent = s?.koda ?? ''; });
  };
  vstopi.onclick = () => {
    if (!s) return;
    if (s.stanje === 'osvezi') { location.reload(); return; }
    vIgro = true;
    dialog.close();
    vstop(s);
    s = null;
  };
  q('.vp-skupaj-nazaj').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (vIgro) { vIgro = false; return; }
    poskus++; s?.zapri(); s = null;
  });
  const odpri = (): void => {
    if (dialog.open) return;
    opis.textContent = ''; deli.hidden = true; vstopi.hidden = true; vnos.hidden = true; izbira.hidden = false;
    vpis(povabilo);
    dialog.showModal();
    if (povabilo) prikaziVnos();
  };
  koren.querySelector<HTMLButtonElement>('.vp-skupaj')!.onclick = odpri;
  if (povabilo) odpri();
}
