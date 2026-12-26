import { execFileSync } from 'node:child_process';
import { zazeni } from './orodja.mjs';
export const shranjeno = (...a) => JSON.parse(execFileSync('npx', ['vite-node', 'scripts/e2e/shranjeno.ts', ...a.map(String)], { encoding: 'utf8' }));

const POSTAJA = { prodaja: 0, vitrina: 1, mesanje: 2, testo: 3, pecica: 4, stedilnik: 6, okras: 7, pijace: 8 };
/** Igralec, ki igra SAMO z gibi in gumbi krmilnikov. Iz igre bere položaje, kot jih človek vidi. */
export class IgralecXR {
  constructor(e, tiho = false) { this.e = e; this.tiho = tiho; }
  log(...a) { if (!this.tiho) console.log(...a); }
  async na(p) { const i = POSTAJA[p] ?? p; for (let k = 0; k < 4; k++) if (await this.e.pojdi(i)) return; throw new Error(`Teleport na ${p} ni uspel.`); }
  naprej() { return this.e.igra('(a)=>{const v=a.glava.clone().set(0,0,-1).applyQuaternion(a.world.player.quaternion);return[v.x,v.y,v.z]}'); }
  /** Dlan tako, da je prijemna točka (4,5 cm pred dlanjo) na cilju. */
  async dlan(r, x, y, z, k = 2) { const f = await this.naprej(); const n = [f[0], -0.35, f[2]], L = Math.hypot(...n); await this.e.roka(r, x - (n[0] / L) * 0.05, y - (n[1] / L) * 0.05, z - (n[2] / L) * 0.05, n, k); }
  tarca(kljuc) { return this.e.igra(`(a,k)=>{const t=a.inter.tarce.find(x=>x.kljuc===k||x.kljuc.startsWith(k));return t?[t.p.x,t.p.y,t.p.z]:null}`, kljuc); }
  drzi(r) { return this.e.igra(`(a,r)=>{const p=a.g.vRoki(r);return p?{id:p.id,ref:p.ref,v:p.v}:null}`, r); }
  predmeti() { return this.e.igra('(a)=>a.g.tek.predmeti.filter(p=>p.v!=="orodje").map(p=>({id:p.id,v:p.v,ref:p.ref,mesto:p.mesto,korak:p.korak,stanje:p.stanje}))'); }
  async primiTarco(r, k) { for (let i = 0; i < 4; i++) { const t = await this.tarca(k); if (!t) throw new Error(`Ni tarče ${k}`); await this.dlan(r, t[0], t[1] + 0.005, t[2]); await this.e.primi(r); if (await this.drzi(r)) return; await this.e.spusti(r); } throw new Error(`Prijem ${k} ni uspel (cilj ${await this.e.igra('(a,r)=>a.inter.cilj[r]?.kljuc', r)}).`); }
  async sprozi(r, k) { const t = await this.tarca(k); if (!t) throw new Error(`Ni naprave ${k}`); await this.dlan(r, t[0], t[1] + 0.005, t[2]); await this.e.pritisni(r, 'trigger'); }
  /** Prenese držani predmet nad točko (upošteva dejanski odmik predmeta v dlani). */
  async nad(r, x, y, z, k = 3) { for (let i = 0; i < 3; i++) { const d = await this.e.igra(`(a,[r,x,y,z])=>{const p=a.g.vRoki(r);const q=a.vnos[r].p,v=p?a.predmeti.vidi.get(p.id).koren.getWorldPosition(q.clone()):q;return[q.x+x-v.x,q.y+y-v.y,q.z+z-v.z]}`, [r, x, y, z]); const f = await this.naprej(); await this.e.roka(r, ...d, [f[0], -0.35, f[2]], i ? 1 : k); await this.e.cakaj(0.12); } }
  async spustiNa(r, mesto) { const c = await this.e.igra(`(a,m)=>{const v=a.glava.clone();a.inter.svetMesta(m,v);return[v.x,v.y,v.z]}`, mesto); await this.nad(r, c[0], c[1] + 0.05, c[2]); const p = await this.drzi(r); await this.e.spusti(r); const q = (await this.predmeti()).find((x) => x.id === p.id); if (!q || q.mesto !== mesto) throw new Error(`Odlaganje na ${mesto}: ${q?.mesto} (${(await this.e.stanje()).obvestilo})`); }
  async sestavinaVSkledo(r, s) { await this.primiTarco(r, `v:${s}`); const c = await this.e.igra('(a)=>{const v=a.predmeti.polozaj(a.g.skleda.id,a.glava.clone());return[v.x,v.y,v.z]}'); await this.nad(r, c[0], c[1] + 0.22, c[2]); await this.e.spusti(r); }
  async vrzi(r, x, z, y = 1.15) { await this.nad(r, x, y, z); await this.e.spusti(r); }
  polozaj(id) { return this.e.igra('(a,i)=>{const v=a.predmeti.polozaj(i,a.glava.clone());return v&&[v.x,v.y,v.z]}', id); }
  korak(id) { return this.e.igra('(a,i)=>a.g.predmet(i)?.korak??-1', id); }
  async orodje(r, ref, barva) { const k = await this.e.igra(`(a,[ref,b])=>'p'+a.g.tek.predmeti.find(p=>p.v==='orodje'&&p.ref===ref&&(!b||p.barva===b)).id`, [ref, barva]); await this.primiTarco(r, k); await this.e.cakaj(0.3); }
  /** Točka konice orodja oziroma dlani glede na roko. */
  async konica(r, x, y, z, k = 1) { const d = await this.e.igra(`(a,[r,x,y,z])=>{const q=a.vnos[r].p,p=a.g.vRoki(r);let v;if(p?.v==='orodje'&&p.ref!=='valjar'){v=q.clone().set(...a.konica(p.ref));a.predmeti.vidi.get(p.id).koren.localToWorld(v)}else if(p){v=a.predmeti.vidi.get(p.id).koren.getWorldPosition(q.clone())}else v=q.clone().set(0,-.03,-.06).applyQuaternion(a.vnos[r].q).add(q);return[q.x+x-v.x,q.y+y-v.y,q.z+z-v.z]}`, [r, x, y, z]); const f = await this.naprej(); await this.e.roka(r, ...d, [f[0], -0.35, f[2]], k); }
  async rezi(r, id, n) { const k0 = await this.korak(id); for (let i = 0; i < n + 3; i++) { const p = await this.polozaj(id); if (!p || (await this.korak(id)) !== k0) return; await this.konica(r, p[0], p[1] + 0.13, p[2]); await this.konica(r, p[0], p[1] + 0.012, p[2], 3); } }
  /** Kroženje ali drgnjenje po kosu, dokler se korak ne konča. */
  async drgni(r, id, { rad = 0.05, y = 0.04, najvec = 60, sprozilec = false } = {}) { const k0 = await this.korak(id); if (sprozilec) await this.e.gumb(r, 'trigger', 1); for (let i = 0; i < najvec; i++) { const p = await this.polozaj(id); if (!p || (await this.korak(id)) !== k0) break; const f = i * 1.5; await this.konica(r, p[0] + Math.cos(f) * rad, p[1] + y + (i % 2) * 0.012, p[2] + Math.sin(f) * rad); } if (sprozilec) await this.e.gumb(r, 'trigger', 0); if ((await this.korak(id)) === k0) throw new Error(`Delo na ${id} ne napreduje (korak ${k0}).`); }
  async cakajNa(izraz, s = 60) { for (let i = 0; i < s * 4; i++) { if (await this.e.igra(`(a)=>!!(${izraz})`)) return; await this.e.cakaj(0.25); } throw new Error(`Ni dočakano: ${izraz}`); }
}
export async function zacniDan(dan, o = {}) { const e = await zazeni({ hramba: shranjeno(dan, o.tez ?? 'srednja', o.kovanci ?? 50, o.nadgradnje ? 1 : 0), ...o.zazeni }); await e.vstopi(); await e.klik('mesto.0.nadaljuj'); await e.klik('nadaljuj'); const i = new IgralecXR(e, o.tiho); return { e, i }; }
