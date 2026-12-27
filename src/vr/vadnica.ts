import { jeRoka } from '../core/roke';
import type { Igra } from '../core/igra';
import type { Kazalec } from '../core/vodnik';
import { besedila } from '../data/besedila';

export type DejanjeVadnice = 'pomocOdprta' | 'pomocZaprta' | 'knjigaOdprta' | 'knjigaZaprta' | 'premorOdprt' | 'premorZaprt' | 'teleport' | 'obrat';
export interface KorakVadnice { id: string; naslov: string; povedi: [string] | [string, string]; stran: 'leva' | 'desna'; gumb: 'prijem' | 'sprozilec' | 'palica' | 'A' | 'X' | 'Y'; palica?: 'naprej' | 'levodesno' }

export const KORAKI_VADNICE: KorakVadnice[] = [
  { id: 'prijem', naslov: besedila.vadnica.kakoPrimem, povedi: [besedila.vadnica.drziStranskiGumb, besedila.vadnica.primiValjar], stran: 'desna', gumb: 'prijem' },
  { id: 'spust', naslov: besedila.vadnica.kakoOdlozim, povedi: [besedila.vadnica.spustiStranskiGumb, besedila.vadnica.valjarSeVrneNaSvojeMesto], stran: 'desna', gumb: 'prijem' },
  { id: 'teleport', naslov: besedila.vadnica.kakoSePremaknem, povedi: [besedila.vadnica.levoPalicoPotisniNaprej, besedila.vadnica.pokaziNaKrogPredPecicoIn], stran: 'leva', gumb: 'palica', palica: 'naprej' },
  { id: 'sprozilec', naslov: besedila.vadnica.kakoZazenemNapravo, povedi: [besedila.vadnica.dlanPriblizajRumenemuRocaju, besedila.vadnica.sSprozilcemOdpriPecico], stran: 'desna', gumb: 'sprozilec' },
  { id: 'obrat', naslov: besedila.vadnica.kakoSeObrnem, povedi: [besedila.vadnica.desnoPalicoNagniLevoAliDesno], stran: 'desna', gumb: 'palica', palica: 'levodesno' },
  { id: 'pomocOdpri', naslov: besedila.vadnica.kjeJePomoc, povedi: [besedila.vadnica.pritisniA, besedila.vadnica.odpreSePomoc], stran: 'desna', gumb: 'A' },
  { id: 'pomocZapri', naslov: besedila.vadnica.kjeJePomoc, povedi: [besedila.vadnica.seEnkratPritisniA, besedila.vadnica.pomocSeZapre], stran: 'desna', gumb: 'A' },
  { id: 'knjigaOdpri', naslov: besedila.vadnica.kjeSoRecepti, povedi: [besedila.vadnica.pritisniX, besedila.vadnica.odpreSeKnjigaReceptov], stran: 'leva', gumb: 'X' },
  { id: 'knjigaZapri', naslov: besedila.vadnica.kjeSoRecepti, povedi: [besedila.vadnica.seEnkratPritisniX, besedila.vadnica.knjigaSeZapre], stran: 'leva', gumb: 'X' },
  { id: 'premorOdpri', naslov: besedila.vadnica.potrebujesPremor, povedi: [besedila.vadnica.pritisniY, besedila.vadnica.igraSeUstavi], stran: 'leva', gumb: 'Y' },
  { id: 'premorZapri', naslov: besedila.vadnica.potrebujesPremor, povedi: [besedila.vadnica.seEnkratPritisniY, besedila.vadnica.igraSeNadaljuje], stran: 'leva', gumb: 'Y' },
];
const DEJANJE: Record<string, DejanjeVadnice> = { teleport: 'teleport', obrat: 'obrat', pomocOdpri: 'pomocOdprta', pomocZapri: 'pomocZaprta', knjigaOdpri: 'knjigaOdprta', knjigaZapri: 'knjigaZaprta', premorOdpri: 'premorOdprt', premorZapri: 'premorZaprt' };

/** Potek vadnice. Napreduje samo ob pravilnem dejanju; napačen gumb ne naredi ničesar. */
export class Vadnica {
  korak = 0; aktivna = false;
  constructor(private g: () => Igra) {}
  get trenutni(): KorakVadnice | null { return this.aktivna ? KORAKI_VADNICE[this.korak] ?? null : null; }
  /** Prekinjena vadnica se nadaljuje na začetku zadnjega dvojnega koraka (prijem in spust, odpri in zapri). */
  zacni(korak = 0): void { const id = KORAKI_VADNICE[korak]?.id ?? ''; this.korak = !id ? 0 : id === 'spust' || id.endsWith('Zapri') ? korak - 1 : korak; this.aktivna = true; }
  /** Puščica med vajo. */
  kazalec(): Kazalec | null {
    const v = besedila.vadnica, k = this.trenutni?.id, valjar = this.g().tek?.predmeti.find((p) => p.ref === 'valjar');
    if (k === 'prijem' && valjar) return { tarca: `predmet:${valjar.id}`, napis: v.primiValjarKratko }; if (k === 'teleport') return { tarca: 'naprava:pecica1', napis: v.pojdiSem }; if (k === 'sprozilec') return { tarca: 'naprava:pecica1', napis: v.odpriSSprozilcem }; return null;
  }
  koncaj(): void { this.aktivna = false; const v = this.g().profil.vadnica; v.koncana = true; v.korak = this.korak; }
  private naprej(): boolean { this.korak++; this.g().profil.vadnica.korak = this.korak; if (this.korak >= KORAKI_VADNICE.length) this.koncaj(); return true; }
  /** Dejanja, ki jih javi vmesnik. Vrne true, če je korak opravljen. */
  javi(d: DejanjeVadnice, cilj?: string): boolean {
    const k = this.trenutni; if (!k || DEJANJE[k.id] !== d) return false; if (d === 'teleport' && cilj !== 'pecica') return false; return this.naprej();
  }
  /** Koraka s prijemom in napravo preveri kar stanje igre. */
  preveri(): boolean {
    const k = this.trenutni, g = this.g(); if (!k || !g.tek) return false; const valjar = g.tek.predmeti.find((p) => p.ref === 'valjar');
    if (k.id === 'prijem' && valjar && jeRoka(valjar.mesto)) return this.naprej();
    if (k.id === 'spust' && valjar && !jeRoka(valjar.mesto) && valjar.mesto !== 'tla') return this.naprej();
    if (k.id === 'sprozilec' && g.tek.pecice[0]!.odprta) return this.naprej();
    return false;
  }
}

export const NAMIGI: Record<string, { naslov: string; besedilo: string }> = {
  mesalnik: { naslov: besedila.vadnica.mesalnik, besedilo: besedila.vadnica.vSkledoDajSestavineIzRecepta },
  pecica: { naslov: besedila.vadnica.pecica, besedilo: besedila.vadnica.vstaviPekacInZapriVrataVzemi },
  cvrtnik: { naslov: besedila.vadnica.cvrtnik, besedilo: besedila.vadnica.vstaviDoStiriKrofeInZapri },
  vafelj: { naslov: besedila.vadnica.pekacZaVaflje, besedilo: besedila.vadnica.vlijMasoZapriPekacInGa },
  ponev: { naslov: besedila.vadnica.ponev, besedilo: besedila.vadnica.pocakajNaPecenoLopatkoPodstaviPod },
  ozemalnik: { naslov: besedila.vadnica.ozemalnik, besedilo: besedila.vadnica.drziSprozilecDaSeKozarecPolni },
  blagajna: { naslov: besedila.vadnica.blagajna, besedilo: besedila.vadnica.koJeNarociloNaPladnjuPritisni },
  robot: { naslov: besedila.vadnica.drobtincek, besedilo: besedila.vadnica.sSprozilcemGaProsiNajPekac },
  gost: { naslov: besedila.vadnica.pogovor, besedilo: besedila.vadnica.pokaziNaGostaInPritisniSprozilec },
  stojalo: { naslov: besedila.vadnica.vrtljivoStojalo, besedilo: besedila.vadnica.primiRobInGaZavrtiKremo },
};
