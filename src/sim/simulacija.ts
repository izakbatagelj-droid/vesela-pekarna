import { Igra, novProfil } from '../core/igra';
import { Shramba, type Hramba } from '../core/shramba';
import type { Tezavnost } from '../core/stanje';
import { Igralec, OBICAJEN, type Slog, type Tempo } from './igralec';

export interface DanRezultat { dan: number; zvezdic: number; poskusov: number; cas: number; gostov: number; odslo: number; zasluzek: number; zazganih: number; zavrnitve: string[]; cilji: boolean[] }
export interface SimRezultat { dni: number; zvezdic: number; ponovitev: number; kovanci: number; dosezkov: number; dnevi: DanRezultat[]; napaka: string | null; igra: Igra }

class Pomnilnik implements Hramba { m = new Map<string, string>(); getItem(k: string): string | null { return this.m.get(k) ?? null; } setItem(k: string, v: string): void { this.m.set(k, v); } removeItem(k: string): void { this.m.delete(k); } }

/**
 * Nova igra, dnevi po vrsti, samo dovoljeni ukazi. Neuspešen dan se ponovi z istimi pravili (drugo seme, kot nov poskus v igri).
 * `vmesnoShranjevanje` sredi dneva zapiše igro, jo zapre in odpre v novem primerku.
 * `zvezdice90` po zgodbi ponavlja dneve, dokler nimajo treh zvezdic.
 */
export function simuliraj(o: { tezavnost: Tezavnost; vmesnoShranjevanje?: boolean; zvezdice90?: boolean; nadgradnje?: boolean; tempo?: Tempo; najvecPoskusov?: number; porocilo?: boolean; skupaj?: boolean }): SimRezultat {
  let g = new Igra({ ...novProfil(), tezavnost: o.tezavnost });
  const h = new Shramba(new Pomnilnik()), najvec = o.najvecPoskusov ?? 5, dnevi: DanRezultat[] = [];
  let ponovitev = 0, napaka: string | null = null;

  const odigraj = (dan: number, poskus: number): DanRezultat => {
    const seme = dan * 7919 + 17 + poskus * 104729, z = g.zacniDan({ nacin: 'zgodba', dan, seme }); if (!z.ok) throw new Error(z.razlog);
    let ig = new Igralec(g, o.tempo ?? OBICAJEN, 1, undefined, seme, o.skupaj), korakov = 0; const zav = new Map<string, number>();
    while (!g.tek!.koncan) {
      ig.poteza();
      if (o.vmesnoShranjevanje && ++korakov % 40 === 0 && !g.tek!.koncan) {
        const w = h.pisi(1, g.izvozi()); if (!w.ok) throw new Error(w.besedilo);
        const b = h.beri(1); if (b.stanje !== 'ok') throw new Error('Branje ni uspelo.');
        g = new Igra(); g.uvozi(b.podatki); ig = new Igralec(g, o.tempo ?? OBICAJEN, 1, undefined, seme, o.skupaj);
      }
      if (korakov > 200000 || g.tek!.cas > 4000) throw new Error(`Dan ${dan} se ne konča (seme ${seme}).`);
      g.preberiDogodke();
    }
    for (const [k, n] of ig.zavrnitve) zav.set(k, n);
    const t = g.tek!, s = t.stat;
    const r: DanRezultat = { dan, zvezdic: g.zvezdiceDneva(), poskusov: poskus + 1, cas: t.cas, gostov: s.postrezenih, odslo: s.odslo, zasluzek: s.zasluzek, zazganih: s.zazganih, zavrnitve: [...zav].map(([k, n]) => `${n}× ${k}`), cilji: [...t.cilji] };
    g.zapustiDan(); return r;
  };

  for (let dan = 1; dan <= 30 && !napaka; dan++) {
    let r!: DanRezultat;
    for (let p = 0; p < najvec; p++) { r = odigraj(dan, p); if (r.zvezdic > 0) break; ponovitev++; }
    dnevi.push(r);
    if (!r.zvezdic) napaka = `dan ${dan}, seme ${dan * 7919 + 17}, razlog: glavni cilj ni dosežen (postreženih ${r.gostov}, odšlo ${r.odslo}, čas ${Math.round(r.cas)} s; ${r.zavrnitve.join('; ')})`;
    if (o.nadgradnje) for (const id of ['pecica', 'mesalnik', 'vitrina', 'robot'] as const) g.kupi(id);
  }
  const dni = g.profil.koncano ? 30 : g.profil.dan - 1;
  if (o.zvezdice90 && !napaka) for (let dan = 1; dan <= 30; dan++) for (let p = 1; g.profil.zvezdice[dan - 1]! < 3; p++) {
    if (p > 12) { napaka = `dan ${dan}: po ${p} ponovitvah ni treh zvezdic (${dnevi[dan - 1]!.cilji})`; break; }
    ponovitev++; const r = odigraj(dan, p); if (r.zvezdic > dnevi[dan - 1]!.zvezdic) dnevi[dan - 1] = r;
  }
  return { dni, zvezdic: g.profil.zvezdice.reduce((a, b) => a + b, 0), ponovitev, kovanci: g.profil.kovanci, dosezkov: g.profil.dosezki.length, dnevi, napaka, igra: g };
}

export interface Meritev { dan: number; prvic: number; vDveh: number; cas: number; zvezdic: number; odslo: number; zazganih: number }
/** Vsak dan `poskusov`-krat od začetka, brez nadgradenj in z različnimi semeni. `vDveh` je delež uspešnih parov poskusov. */
export function izmeri(tezavnost: Tezavnost, slog: Slog, poskusov: number, dnevi: number[] = Array.from({ length: 30 }, (_, i) => i + 1)): Meritev[] {
  return dnevi.map((dan) => {
    const v = Array.from({ length: poskusov }, (_, i) => {
      const g = new Igra({ ...novProfil(), dan, tezavnost }), seme = dan * 7919 + 17 + i * 104729; g.zacniDan({ nacin: 'zgodba', dan, seme });
      const ig = new Igralec(g, slog.tempo, 1, slog.napake, seme); for (let k = 0; !g.tek!.koncan; k++) { ig.poteza(); g.preberiDogodke(); if (k > 200000) throw new Error(`Dan ${dan} se ne konča (seme ${seme}).`); }
      const t = g.tek!; return { z: g.zvezdiceDneva(), cas: t.cas, odslo: t.stat.odslo, zazganih: t.stat.zazganih };
    });
    const povp = (f: (x: (typeof v)[number]) => number): number => v.reduce((a, x) => a + f(x), 0) / v.length;
    const parov = Math.floor(v.length / 2); let ok = 0; for (let i = 0; i < parov; i++) if (v[2 * i]!.z || v[2 * i + 1]!.z) ok++;
    return { dan, prvic: povp((x) => (x.z ? 1 : 0)), vDveh: parov ? ok / parov : 0, cas: povp((x) => x.cas), zvezdic: povp((x) => x.z), odslo: povp((x) => x.odslo), zazganih: povp((x) => x.zazganih) };
  });
}
