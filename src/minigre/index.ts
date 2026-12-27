import type { Group, Quaternion, Vector3 } from 'three';
import { Lovljenje } from './pravila/lovljenje';
import { Okrasevanje } from './pravila/okrasevanje';
import { Pecice } from './pravila/pecice';
import { Presta } from './pravila/presta';
import type { MiniDogodek, MiniId, MiniRezultat, MiniZacetek, Pravila } from './pravila/skupno';
import { Spomin } from './pravila/spomin';
import { PrikazLovljenja } from './prikaz/lovljenje';
import { PrikazOkrasevanja } from './prikaz/okrasevanje';
import type { Prikaz } from './prikaz/osnova';
import { PrikazPecic } from './prikaz/pecice';
import { PrikazPreste } from './prikaz/presta';
import { PrikazSpomina } from './prikaz/spomin';
import { besedila } from '../data/besedila';

export type { MiniDogodek, MiniId, MiniRezultat } from './pravila/skupno';
export { oder } from './prikaz/oder';

/** p in q sta v lokalnem okviru mini igre (izhodišče na vrhu mize). */
export interface RokaVnos {
  p: Vector3; q: Quaternion;
  sprozilec: boolean; /** samo ta sličica */ sprozilecPritisk: boolean;
  prijem: boolean; prijemPritisk: boolean; prijemSpust: boolean;
  veljavna: boolean;
}

export interface MiniIgra {
  readonly id: MiniId;
  /** Izhodišče na vrhu mize; igralec stoji pri z = +0.5 in gleda proti -z, +x je desno. */
  readonly koren: Group;
  /** Mirna vaja nima ure in ne odšteva točk. Kličeš jo lahko tudi za ponovitev. */
  zacni(o: MiniZacetek): void;
  posodobi(dt: number, leva: RokaVnos, desna: RokaVnos): void;
  readonly stanje: { faza: 'pripravljena' | 'igra' | 'konec'; cas: number; tocke: number; sporocilo: string };
  readonly rezultat: MiniRezultat | null;
  koncaj(): void;
  /** Vodja jih prebere in izprazni vsako sličico. Iskrice, moko in dim nariše že igra sama. */
  dogodki: MiniDogodek[];
  drziLeva: boolean; drziDesna: boolean;
  dispose(): void;
}

export const MINI: Record<MiniId, { naslov: string; opis: string; navodila: string[]; upravljanje: string }> = {
  lovljenje: {
    naslov: besedila.minigre.lovljenjeSSkledo, opis: besedila.minigre.prestreziPraveSestavineZaRecept,
    navodila: [besedila.minigre.primiSkledoInJoPremikajPod, besedila.minigre.ujemiSamoTisteKiSoNa, besedila.minigre.napacnePustiMimoNizPravihPrinese],
    upravljanje: besedila.minigre.drziStranskiGumbZaPrijemSklede,
  },
  okrasevanje: {
    naslov: besedila.minigre.hitroOkrasevanje, opis: besedila.minigre.sKremoCimNatancnejePosnemiVzorec,
    navodila: [besedila.minigre.primiVreckoInKonicoPriblizajTorti, besedila.minigre.drziSprozilecInSlediPikam, besedila.minigre.zDrugoRokoLahkoZavrtisStojalo],
    upravljanje: besedila.minigre.stranskiGumbDrziVreckoAliStojalo,
  },
  presta: {
    naslov: besedila.minigre.oblikovanjePrest, opis: besedila.minigre.vleciTestoPoPotiDoLepe,
    navodila: [besedila.minigre.primiRumeniKonecTesta, besedila.minigre.pocasiVleciPoSvetleciPoti, besedila.minigre.blizjeKotSiPotiLepsaBo],
    upravljanje: besedila.minigre.drziStranskiGumbInPremikajRoko,
  },
  spomin: {
    naslov: besedila.minigre.preizkusSpomina, opis: besedila.minigre.zapomniSiNarociloInGaSestavi,
    navodila: [besedila.minigre.dobroSiOglejNarociloSajHitro, besedila.minigre.sPoliceZloziPraveIzdelkeNa, besedila.minigre.pritisniRumeniGumbPotrdi],
    upravljanje: besedila.minigre.stranskiGumbPrimeInOdloziIzdelek,
  },
  pecice: {
    naslov: besedila.minigre.izzivSPecicami, opis: besedila.minigre.stiriPeciceVsakaSSvojimCasom,
    navodila: [besedila.minigre.pladnjeZMizePrestaviVPecice, besedila.minigre.koPisePecenoPladenjOdnesiNa, besedila.minigre.pohitiPredenSePekaZazge],
    upravljanje: besedila.minigre.drziStranskiGumbZaPladenjVrata,
  },
};

class Mini<T extends Pravila> implements MiniIgra {
  dogodki: MiniDogodek[] = [];
  constructor(readonly pravila: T, private prikaz: Prikaz<T>) {}
  get id(): MiniId { return this.pravila.id; }
  get koren(): Group { return this.prikaz.koren; }
  get stanje(): MiniIgra['stanje'] { return this.pravila; }
  get rezultat(): MiniRezultat | null { return this.pravila.rezultat; }
  get drziLeva(): boolean { return this.pravila.drzi.leva; }
  get drziDesna(): boolean { return this.pravila.drzi.desna; }
  zacni(o: MiniZacetek): void { this.dogodki.length = 0; this.pravila.zacni(o); this.prikaz.zacetek(); }
  posodobi(dt: number, leva: RokaVnos, desna: RokaVnos): void {
    this.pravila.posodobi(dt, leva, desna); this.prenesi();
    this.prikaz.posodobi(Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0, leva, desna);
  }
  koncaj(): void { this.pravila.koncaj(); this.prenesi(); }
  dispose(): void { this.prikaz.dispose(); this.dogodki.length = 0; }
  private prenesi(): void {
    for (const d of this.pravila.dogodki) { this.prikaz.dogodek(d); if (this.dogodki.length < 64) this.dogodki.push(d); }
    this.pravila.dogodki.length = 0;
  }
}

export function ustvariMini(id: MiniId): MiniIgra {
  switch (id) {
    case 'lovljenje': { const p = new Lovljenje(); return new Mini(p, new PrikazLovljenja(p)); }
    case 'okrasevanje': { const p = new Okrasevanje(); return new Mini(p, new PrikazOkrasevanja(p)); }
    case 'presta': { const p = new Presta(); return new Mini(p, new PrikazPreste(p)); }
    case 'spomin': { const p = new Spomin(); return new Mini(p, new PrikazSpomina(p)); }
    case 'pecice': { const p = new Pecice(); return new Mini(p, new PrikazPecic(p)); }
  }
}
