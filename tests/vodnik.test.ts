import { describe, expect, it } from 'vitest';
import { snov, uciSe, vodi, zna, type Kazalec } from '../src/core/vodnik';
import { korakKosa, type Igra } from '../src/core/igra';
import { IZDELEK_IDS } from '../src/data/izdelki';
import { DNEVI } from '../src/data/dnevi';
import type { OrodjeId, SestavinaId } from '../src/core/tipi';
import type { StrankaId } from '../src/data/stranke';
import type { Predmet } from '../src/core/stanje';
import { jeKoncan, jePijaca } from '../src/core/narocila';
import { cakaj, nova } from './pomoc';
import { Igra as I, novProfil } from '../src/core/igra';

/** Igralec, ki ne zna ničesar: naredi samo to, kamor kaže puščica. */
export function sledi(g: Igra, x: Kazalec): boolean {
  const R = 'desna' as const, d = g.vRoki(R), [v, ref = ''] = x.tarca.split(/:(.*)/s) as [string, string?], ok = (i: { ok: boolean }): boolean => i.ok, prosta = (): boolean => { const p = g.vRoki(R); if (p?.v === 'orodje') g.varnoOdlozi(R); return !g.vRoki(R); };
  if (/Počakaj/.test(x.napis)) { cakaj(g, 0.5); return true; }
  if (v === 'mesto') return ok(g.poloti(R, ref)); if (v === 'kos') { if (d?.v === 'sestavina') { g.varnoOdlozi(R); return true; } return ok(g.vKos(R)); }
  if (v === 'skleda') return d ? ok(g.dodajVSkledo(R)) : /Pritisni B/.test(x.napis) ? ok(g.odvzemiZadnjo()) : prosta() && ok(g.vzemi(R, g.skleda.id));
  if (v === 'zmes') return prosta() && ok(g.vzemiIzSklede(R));
  if (v === 'ozemalnik') { const s = g.tek!.predmeti.find((p) => p.ref === 'sok' && korakKosa(p)?.op === 'nalij')!; return ok(g.natoci(s.id, 1)) && ok(g.koncajNatakanje(s.id)); }
  if (v === 'naprava') return ref === 'mesalnik' ? ok(g.zazeniMesalnik()) : ref === 'blagajna' ? ok(g.placaj()) : ref.startsWith('pecica') ? ok(g.preklopiPecico(Number(ref.at(-1)) as 1)) : ref === 'cvrtnik' ? ok(g.preklopiCvrtnik()) : ok(g.preklopiVafelj());
  if (v === 'vir') { if (!prosta()) return false; return ref === 'vrecka' || ref === 'skatla' ? ok(g.vzemiEmbalazo(R, ref)) : ref === 'skodelica' || ref === 'salcka' || ref === 'kozarec' ? ok(g.vzemiPosodo(R, ref)) : ref === 'jagoda' || ref === 'borovnica' || ref === 'svecka' ? ok(g.vzemiOkras(R, ref)) : ok(g.vzemiSestavino(R, ref as SestavinaId)); }
  const p = g.predmet(Number(ref))!, k = korakKosa(p);
  if (/^(Vzemi|Zažgano|To je)/.test(x.napis)) return prosta() && ok(g.vzemi(R, p.id));
  if (p.v === 'paket') { if (!p.odprt) return ok(g.preklopiPaket(p.id)); const o = g.ponudba().odprto.filter((q) => !jePijaca(q.ref as 'caj')).length, n = g.gostPriPultu()!.narocilo!.paketov || 1; if (!o) return ok(g.preklopiPaket(p.id)); const prazni = Math.max(1, n - g.ponudba().paketi.filter((q) => q.vsebina.length && q.paket.id !== p.id).length); return ok(g.zapakiraj(p.id, Math.ceil(o / prazni))); }
  if (d?.v === 'sestavina') return ok(g.uporabiSestavino(R, p.id)) && (g.varnoOdlozi(R), true);
  if (d?.v === 'okras') { const n = p.okrasi?.length ?? 0; return ok(g.okrasi(p.id, { v: d.ref as 'jagoda', kot: n * 0.9, r: 0.4 }, R)); }
  if (d?.v === 'orodje' && p.v === 'kos' && (d.ref === 'kremavrecka' || d.ref === 'posipalnik') && p.mesto === 'stojalo.0') { const n = p.okrasi?.length ?? 0; return ok(g.okrasi(p.id, d.ref === 'posipalnik' ? { v: 'posip', kot: n, r: 0.5 } : { v: 'krema', kot: n * 0.8, r: 0.8, b: d.barva! })); }
  if (d?.v === 'orodje' && k?.orodje === d.ref) return ok(g.delaj(p.id, k.op, { orodje: d.ref as OrodjeId }));
  if (d?.v === 'orodje' && p.v === 'kos' && jeKoncan(p) && d.ref === 'noz') return ok(g.delaj(p.id, 'zarezi', { orodje: 'noz' }));
  if (k && !k.orodje && !k.sestavina && !d) return ok(g.delaj(p.id, k.op));
  return prosta() && ok(g.vzemi(R, p.id));
}
function odigraj(g: Igra, konec: () => boolean, najvec = 1200): string[] {
  const sled: string[] = []; let enako = 0, prej = '';
  for (let i = 0; i < najvec && !konec(); i++) { const x = vodi(g), z = x ? `${x.tarca} ${x.napis}` : '-'; sled.push(z); if (x && !/undefined|\[object/.test(x.napis)) { if (!sledi(g, x)) sled.push(`  ! ni šlo (${g.vRoki('desna')?.ref}) naročilo ${JSON.stringify(g.gostPriPultu()?.narocilo?.vrstice)} ${g.tek!.predmeti.filter((q) => q.v === 'kos').map((q) => `${q.ref}${q.korak}@${q.mesto}`).join(' ')}`); cakaj(g, 0.12); } else cakaj(g, 0.5); enako = z === prej ? enako + 1 : 0; prej = z; if (enako > (x ? 130 : 600)) { sled.push(JSON.stringify({ gostje: g.tek!.gostje.map((q) => [q.kdo, q.stanje, q.mesto, q.narocilo?.vrstice]), prihodi: g.tek!.prihodi.length, postr: g.tek!.stat.postrezenih, roka: g.vRoki('desna')?.ref, kosi: g.tek!.predmeti.filter((q) => q.v === 'kos').map((q) => `${q.ref}${q.korak}@${q.mesto}`).join(' ') })); break; } }
  return sled;
}
const pov = (s: string[]): string => s.slice(-14).join('\n');

describe('vodnik s puščico', () => {
  it.each(IZDELEK_IDS)('kdor sledi samo puščici, postreže: %s', (i) => {
    const g = nova({ gostje: [{ kdo: 'marica' as StrankaId, kaj: [{ izdelek: i, n: i === 'torta' ? 1 : 2 }], embalaza: i === 'torta' ? 'skatla' : jePijaca(i) ? 'brez' : 'vrecka', ...(i === 'caj' ? { limona: true } : {}), ...(i === 'torta' ? { torta: { krema: 'roza', jagode: 2, svecke: 2, posip: true } } : {}) }] });
    g.profil.dan = 30; g.tek!.tezavnost = 'lahka'; const s = odigraj(g, () => g.tek!.stat.postrezenih > 0 || g.tek!.koncan); expect(g.tek!.stat.postrezenih, `${i}\n${pov(s)}`).toBe(1); expect(s.filter((x) => x.includes('! ni šlo')), pov(s)).toEqual([]);
  });
  it('puščica pripelje skozi vseh 30 dni zgodbe', () => {
    for (const d of DNEVI) { const p = novProfil(); p.dan = 30; p.tezavnost = 'lahka'; p.nadgradnje.pecica = 0; const g = new I(p); g.zacniDan({ nacin: 'brezCasa', dan: d.n, seme: 11 }); const s = odigraj(g, () => g.tek!.koncan, 9000); expect(g.tek!.koncan, `${d.n}. dan\n${pov(s)}`).toBe(true); expect(g.tek!.stat.odslo).toBe(0); expect(g.tek!.stat.postrezenih, `${d.n}. dan`).toBeGreaterThanOrEqual(d.gostje.length); expect(s.filter((x) => x.includes('! ni šlo')), `${d.n}. dan`).toEqual([]); expect(g.tek!.cilji[0], `${d.n}. dan: glavni cilj`).toBe(true); }
  }, 60_000);
  it('vsako novo stvar uči samo prvič: naslednjič puščice ni', () => {
    const p = novProfil(); p.tezavnost = 'lahka'; const g = new I(p), kazalo = new Map<string, number>(), delez: number[] = [];
    for (const dan of [1, 2, 3, 4, 5, 6]) {
      p.dan = dan; g.zacniDan({ nacin: 'brezCasa', dan, seme: 3 }); let vseh = 0, vidnih = 0, zadnji = '';
      for (let i = 0; i < 9000 && !g.tek!.koncan; i++) { const x = vodi(g); if (x) { const n = snov(g, x), z = `${x.tarca}|${x.napis}`; if (z !== zadnji) { vseh++; if (!zna(g, n)) { vidnih++; kazalo.set(n, (kazalo.get(n) ?? 0) + 1); } } zadnji = z; sledi(g, x); } for (const d of g.preberiDogodke()) uciSe(g, d); cakaj(g, x ? 0.12 : 0.5); }
      delez.push(vidnih / vseh);
    }
    for (const s of ['recept:zemlja', 'recept:kruh', 'recept:piskot', 'recept:krof', 'recept:caj', 'strezba', 'paket']) { expect(kazalo.get(s), s).toBeGreaterThan(0); expect(zna(g, s), s).toBe(true); }
    expect([...kazalo.keys()].filter((x) => x.includes('undefined') || x.includes('null'))).toEqual([]); expect(delez[5], 'šesti dan ni ničesar novega').toBeLessThan(0.02);
    p.namigi = p.namigi.filter((x) => !x.startsWith('zna:')); expect(zna(g, 'strezba')).toBe(false);
  });
  it('v prostem pečenju in brez dneva puščice ni', () => { const g = new I(novProfil()); expect(vodi(g)).toBeNull(); g.zacniDan({ nacin: 'prosto' }); expect(vodi(g)).toBeNull(); });
  it('zažgano vodi v koš, napačna sestavina iz roke stran', () => {
    const g = nova({ gostje: [{ kdo: 'marica' as StrankaId, kaj: [{ izdelek: 'kruh', n: 1 }], embalaza: 'brez' }] }); cakaj(g, 3); g.vzemiSestavino('desna', 'jajce'); expect(vodi(g)!.tarca).toBe('kos:0'); g.varnoOdlozi('desna'); expect(vodi(g)).toEqual({ tarca: 'vir:moka', napis: 'Vzemi moko' });
    g.vzemiSestavino('desna', 'moka'); expect(vodi(g)).toEqual({ tarca: 'skleda', napis: 'Spusti v skledo' }); void ({} as Predmet);
  });
});
