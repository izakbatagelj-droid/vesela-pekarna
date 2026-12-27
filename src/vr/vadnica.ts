import type { Igra } from '../core/igra';

export type DejanjeVadnice = 'pomocOdprta' | 'pomocZaprta' | 'knjigaOdprta' | 'knjigaZaprta' | 'premorOdprt' | 'premorZaprt' | 'teleport' | 'obrat';
export interface KorakVadnice { id: string; naslov: string; povedi: [string] | [string, string]; stran: 'leva' | 'desna'; gumb: 'prijem' | 'sprozilec' | 'palica' | 'A' | 'X' | 'Y'; palica?: 'naprej' | 'levodesno' }

export const KORAKI_VADNICE: KorakVadnice[] = [
  { id: 'prijem', naslov: 'Kako primem?', povedi: ['Drži stranski gumb.', 'Primi valjar.'], stran: 'desna', gumb: 'prijem' },
  { id: 'spust', naslov: 'Kako odložim?', povedi: ['Spusti stranski gumb.', 'Valjar se vrne na svoje mesto.'], stran: 'desna', gumb: 'prijem' },
  { id: 'teleport', naslov: 'Kako se premaknem?', povedi: ['Levo palico potisni naprej.', 'Pokaži na krog pred pečico in spusti palico.'], stran: 'leva', gumb: 'palica', palica: 'naprej' },
  { id: 'sprozilec', naslov: 'Kako zaženem napravo?', povedi: ['Dlan približaj rumenemu ročaju.', 'S sprožilcem odpri pečico.'], stran: 'desna', gumb: 'sprozilec' },
  { id: 'obrat', naslov: 'Kako se obrnem?', povedi: ['Desno palico nagni levo ali desno.'], stran: 'desna', gumb: 'palica', palica: 'levodesno' },
  { id: 'pomocOdpri', naslov: 'Kje je pomoč?', povedi: ['Pritisni A.', 'Odpre se pomoč.'], stran: 'desna', gumb: 'A' },
  { id: 'pomocZapri', naslov: 'Kje je pomoč?', povedi: ['Še enkrat pritisni A.', 'Pomoč se zapre.'], stran: 'desna', gumb: 'A' },
  { id: 'knjigaOdpri', naslov: 'Kje so recepti?', povedi: ['Pritisni X.', 'Odpre se knjiga receptov.'], stran: 'leva', gumb: 'X' },
  { id: 'knjigaZapri', naslov: 'Kje so recepti?', povedi: ['Še enkrat pritisni X.', 'Knjiga se zapre.'], stran: 'leva', gumb: 'X' },
  { id: 'premorOdpri', naslov: 'Potrebuješ premor?', povedi: ['Pritisni Y.', 'Igra se ustavi.'], stran: 'leva', gumb: 'Y' },
  { id: 'premorZapri', naslov: 'Potrebuješ premor?', povedi: ['Še enkrat pritisni Y.', 'Igra se nadaljuje.'], stran: 'leva', gumb: 'Y' },
];
const DEJANJE: Record<string, DejanjeVadnice> = { teleport: 'teleport', obrat: 'obrat', pomocOdpri: 'pomocOdprta', pomocZapri: 'pomocZaprta', knjigaOdpri: 'knjigaOdprta', knjigaZapri: 'knjigaZaprta', premorOdpri: 'premorOdprt', premorZapri: 'premorZaprt' };

/** Potek vadnice. Napreduje samo ob pravilnem dejanju; napačen gumb ne naredi ničesar. */
export class Vadnica {
  korak = 0; aktivna = false;
  constructor(private g: () => Igra) {}
  get trenutni(): KorakVadnice | null { return this.aktivna ? KORAKI_VADNICE[this.korak] ?? null : null; }
  /** Prekinjena vadnica se nadaljuje na začetku zadnjega dvojnega koraka (prijem in spust, odpri in zapri). */
  zacni(korak = 0): void { const id = KORAKI_VADNICE[korak]?.id ?? ''; this.korak = !id ? 0 : id === 'spust' || id.endsWith('Zapri') ? korak - 1 : korak; this.aktivna = true; }
  koncaj(): void { this.aktivna = false; const v = this.g().profil.vadnica; v.koncana = true; v.korak = this.korak; }
  private naprej(): boolean { this.korak++; this.g().profil.vadnica.korak = this.korak; if (this.korak >= KORAKI_VADNICE.length) this.koncaj(); return true; }
  /** Dejanja, ki jih javi vmesnik. Vrne true, če je korak opravljen. */
  javi(d: DejanjeVadnice, cilj?: string): boolean {
    const k = this.trenutni; if (!k || DEJANJE[k.id] !== d) return false; if (d === 'teleport' && cilj !== 'pecica') return false; return this.naprej();
  }
  /** Koraka s prijemom in napravo preveri kar stanje igre. */
  preveri(): boolean {
    const k = this.trenutni, g = this.g(); if (!k || !g.tek) return false; const valjar = g.tek.predmeti.find((p) => p.ref === 'valjar');
    if (k.id === 'prijem' && valjar?.mesto.startsWith('roka.')) return this.naprej();
    if (k.id === 'spust' && valjar && !valjar.mesto.startsWith('roka.') && valjar.mesto !== 'tla') return this.naprej();
    if (k.id === 'sprozilec' && g.tek.pecice[0]!.odprta) return this.naprej();
    return false;
  }
}

export const NAMIGI: Record<string, { naslov: string; besedilo: string }> = {
  mesalnik: { naslov: 'Mešalnik', besedilo: 'V skledo daj sestavine iz recepta. Nato potegni rumeno ročico.' },
  pecica: { naslov: 'Pečica', besedilo: 'Vstavi pekač in zapri vrata. Vzemi ga, ko se prižge »Pečeno«.' },
  cvrtnik: { naslov: 'Cvrtnik', besedilo: 'Vstavi do štiri krofe in zapri pokrov.' },
  vafelj: { naslov: 'Pekač za vaflje', besedilo: 'Vlij maso, zapri pekač in ga pravočasno odpri.' },
  ponev: { naslov: 'Ponev', besedilo: 'Počakaj na »Pečeno«. Lopatko podstavi pod palačinko in jo hitro dvigni.' },
  ozemalnik: { naslov: 'Ožemalnik', besedilo: 'Drži sprožilec, da se kozarec polni. Spusti ga pri oznaki.' },
  blagajna: { naslov: 'Blagajna', besedilo: 'Ko je naročilo na pladnju, pritisni rumeni gumb.' },
  robot: { naslov: 'Drobtinček', besedilo: 'S sprožilcem ga prosi, naj pekač odnese v vitrino.' },
  stojalo: { naslov: 'Vrtljivo stojalo', besedilo: 'Primi rob in ga zavrti. Kremo nanašaš s sprožilcem.' },
};
