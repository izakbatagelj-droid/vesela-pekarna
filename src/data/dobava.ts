import type { SestavinaId } from '../core/tipi';

/** Voda teče iz pipe, toplo mleko pa nastane iz navadnega. */
export const IZ_PIPE: ReadonlySet<SestavinaId> = new Set(['voda', 'vrocavoda']);
export const vZalogi = (s: SestavinaId): SestavinaId => (s === 'toplomleko' ? 'mleko' : s);

/** Porcij v enem zavoju, zavojev v škatli in škatel v kombiju. */
export const ZAVOJ = 10, V_SKATLI = 4, SKATEL = 3;
/** Sekunde od naročila do škatel na pragu. */
export const VOZNJA = 9;
/** Cena zavoja v kovancih. Vrstni red je tudi vrstni red v naročilnici. */
export const CENE_ZAVOJEV: Partial<Record<SestavinaId, number>> = {
  moka: 3, kvas: 1, sol: 1, sladkor: 2, maslo: 3, jajce: 3, mleko: 2, cokolada: 3, marmelada: 3, borovnice: 3, jabolka: 2, cesnje: 3,
  orehi: 4, sir: 4, omaka: 2, paradiznik: 2, bazilika: 1, solata: 1, krema: 3, kakavprah: 3, smetana: 2, cajvrecka: 1, limona: 2, pomaranca: 2,
};
export const NAROCLJIVE = Object.keys(CENE_ZAVOJEV) as SestavinaId[];
