import { describe, expect, it } from 'vitest';
import { DNEVI } from '../src/data/dnevi';
import { DOSEZKI } from '../src/data/dosezki';
import { IZDELKI, IZDELEK_IDS } from '../src/data/izdelki';
import { POGLAVJA, poglavjeDneva } from '../src/data/poglavja';
import { MESTA, ORODJA, VIRI } from '../src/data/postavitev';
import { RECEPTI } from '../src/data/recepti';
import { STRANKE, STRANKA_IDS } from '../src/data/stranke';
import { kolicina, kolicinaT, manjkaOblike, prosnja, seProsim, steto, SVECKE, KOVANCI } from '../src/core/slovnica';

describe('podatki', () => {
  it('ima zahtevana števila vsebin', () => {
    expect(IZDELEK_IDS).toHaveLength(19); expect(STRANKA_IDS).toHaveLength(15); expect(DNEVI).toHaveLength(30); expect(POGLAVJA).toHaveLength(5);
    expect(DOSEZKI.length).toBeGreaterThanOrEqual(25);
    for (const s of ['peka', 'strezba', 'gostje', 'napredek', 'mini']) expect(DOSEZKI.filter((d) => d.skupina === s).length, s).toBeGreaterThanOrEqual(5);
  });
  it('ima enolične ID-je in skladne ključe', () => {
    for (const [k, v] of Object.entries(IZDELKI)) expect(v.id).toBe(k); for (const [k, v] of Object.entries(RECEPTI)) expect(v.id).toBe(k); for (const [k, v] of Object.entries(STRANKE)) expect(v.id).toBe(k);
    expect(new Set(DOSEZKI.map((d) => d.id)).size).toBe(DOSEZKI.length); expect(new Set(MESTA.map((m) => m.id)).size).toBe(MESTA.length);
    expect(DNEVI.map((d) => d.n)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });
  it('ima enolične mešanice in dosegljive sestavine ter orodja', () => {
    const k = IZDELEK_IDS.flatMap((i) => (RECEPTI[i].mesanica ? [JSON.stringify(Object.entries(RECEPTI[i].mesanica!.sestavine).sort())] : []));
    expect(new Set(k).size).toBe(k.length);
    const viri = new Set(VIRI.map((v) => v.sestavina)), orodja = new Set(ORODJA.map((o) => o.orodje));
    for (const i of IZDELEK_IDS) {
      for (const s of Object.keys(RECEPTI[i].mesanica?.sestavine ?? {})) expect(viri.has(s as never), `${i}: ${s}`).toBe(true);
      for (const x of RECEPTI[i].koraki) { if (x.orodje) expect(orodja.has(x.orodje), `${i}: ${x.orodje}`).toBe(true); if (x.sestavina && x.postaja !== 'testo') expect(viri.has(x.sestavina), `${i}: ${x.sestavina}`).toBe(true); expect(x.opis.endsWith('.')).toBe(true); }
      // na dvignjeno polico ob deski gredo največ štirje nadevi
      expect(new Set(RECEPTI[i].koraki.filter((x) => x.postaja === 'testo' && x.sestavina).map((x) => x.sestavina)).size).toBeLessThanOrEqual(4);
    }
  });
  it('odklene recept pred prvim naročilom', () => {
    for (const d of DNEVI) { for (const g of d.gostje) for (const k of g.kaj) expect(IZDELKI[k.izdelek].dan, `dan ${d.n}: ${k.izdelek}`).toBeLessThanOrEqual(d.n); if (d.nov) expect(IZDELKI[d.nov].dan).toBe(d.n); }
    for (const i of IZDELEK_IDS) expect(DNEVI[IZDELKI[i].dan - 1]!.nov, i).toBe(i);
  });
  it('ima pet posebnih dogodkov in smiselna naročila', () => {
    const d = new Set(DNEVI.flatMap((x) => x.gostje.map((g) => g.dogodek)).filter(Boolean));
    for (const x of ['spomin', 'kritik', 'rojstniDan', 'sola', 'brin']) expect(d.has(x as never), x).toBe(true);
    for (const x of DNEVI) for (const g of x.gostje) { expect(g.kaj.reduce((a, k) => a + k.n, 0)).toBeLessThanOrEqual(9); if (g.kaj.some((k) => k.izdelek === 'caj')) expect(g.limona, `dan ${x.n}`).toBeDefined(); }
    expect(DNEVI[29]!.gostje.at(-1)).toMatchObject({ kdo: 'marica', kaj: [{ izdelek: 'krof', n: 2 }] });
    expect(poglavjeDneva(12).id).toBe(2); expect(poglavjeDneva(13).id).toBe(3); expect(poglavjeDneva(30).id).toBe(5);
  });
});

describe('slovnica', () => {
  it('sklanja krofe', () => { expect([1, 2, 3, 4, 5, 101, 102, 11].map((n) => kolicina(n, 'krof'))).toEqual(['1 krof', '2 krofa', '3 krofi', '4 krofi', '5 krofov', '101 krof', '102 krofa', '11 krofov']); });
  it('loči tožilnik in imenovalnik', () => {
    expect(prosnja([{ izdelek: 'krof', n: 3 }], 0)).toBe('Prosim za tri krofe.'); expect(prosnja([{ izdelek: 'zemlja', n: 2 }], 1)).toBe('Dve žemlji, prosim.'); expect(prosnja([{ izdelek: 'caj', n: 1 }], 1)).toBe('En čaj, prosim.');
    expect(kolicinaT(1, 'zemlja')).toBe('eno žemljo'); expect(kolicinaT(3, 'sok')).toBe('tri sokove'); expect(kolicinaT(1, 'torta')).toBe('eno torto');
    expect(prosnja([{ izdelek: 'krof', n: 2 }, { izdelek: 'zemlja', n: 1 }], 0)).toBe('Prosim za dva krofa in eno žemljo.');
  });
  it('usklajuje glagol', () => {
    expect(`${manjkaOblike(2, 'ž', SVECKE)}`).toBe('manjkata dve svečki'); expect(manjkaOblike(1, 'ž', SVECKE)).toBe('manjka ena svečka'); expect(manjkaOblike(3, 'ž', SVECKE)).toBe('manjkajo tri svečke'); expect(manjkaOblike(5, 'ž', SVECKE)).toBe('manjka pet svečk');
    expect(seProsim(1, 'zemlja')).toBe('Še ena žemlja, prosim.'); expect(seProsim(1, 'krof')).toBe('Še en krof, prosim.'); expect(steto(5, KOVANCI)).toBe('5 kovancev');
  });
});
