import { Peer, type DataConnection, type PeerOptions } from 'peerjs';
import type { Poza } from './protokol';

export type Vloga = 'gostitelj' | 'gost';
export type StanjeSobe = 'povezujem' | 'cakam' | 'skupaj' | 'odsel' | 'osvezi' | 'zasedena' | 'niSobe' | 'napaka';
const RAZLICICA = `1/${import.meta.env.VITE_RAZLICICA ?? 'razvoj'}`;
const PREDPONA = 'vesela-pekarna-';
const JAVNI_SIGNAL: PeerOptions = { host: '0.peerjs.com', port: 443, path: '/', secure: true };
const casZaVrnitev = 60_000;
const SRCE = 2_000;
const MRTVO = 14_000;
const velikost = (x: string): number => new TextEncoder().encode(x).byteLength;

function signal(): PeerOptions {
  // Lokalni strežnik je dostopen samo v razvojnem preizkusu na loopback.
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return JAVNI_SIGNAL;
  const port = Number(new URLSearchParams(location.search).get('signal'));
  return Number.isInteger(port) && port > 1024 && port < 65536
    ? { host: location.hostname, port, path: '/signal', secure: false, config: { iceServers: [] } }
    : JAVNI_SIGNAL;
}

function novPeer(koda?: string): Peer {
  return koda ? new Peer(PREDPONA + koda, signal()) : new Peer(signal());
}

function novaKoda(): string {
  return String(crypto.getRandomValues(new Uint16Array(1))[0]! % 10000).padStart(4, '0');
}

function odprtPeer(p: Peer): Promise<void> {
  return new Promise((ok, ne) => {
    const koncaj = (): void => { clearTimeout(t); p.off('open', odprt); p.off('error', napaka); };
    const odprt = (): void => { koncaj(); ok(); };
    const napaka = (e: unknown): void => { koncaj(); ne(e); };
    const t = setTimeout(() => napaka(new Error('timeout')), 9000);
    p.once('open', odprt); p.once('error', napaka);
  });
}

function jePoza(x: unknown): x is Poza {
  if (!x || typeof x !== 'object') return false;
  const p = x as Poza;
  const polje = (v: unknown, n: number, meja: number): boolean =>
    Array.isArray(v) && v.length === n && v.every((z) => typeof z === 'number' && Number.isFinite(z) && Math.abs(z) <= meja);
  const del = (v: Poza['glava'] | null): boolean => !!v && polje(v.p, 3, 30) && polje(v.q, 4, 1.01);
  const roka = (r: Poza['leva']): boolean => r === null || (del(r) && Number.isFinite(r?.stisk) && Number.isFinite(r?.kazalec));
  return Number.isSafeInteger(p.n) && del(p.glava) && roka(p.leva) && roka(p.desna);
}

export class Soba {
  static async odpri(): Promise<Soba> {
    for (let poskus = 0; poskus < 8; poskus++) {
      const koda = novaKoda(), peer = novPeer(koda);
      try { await odprtPeer(peer); return new Soba('gostitelj', koda, peer); }
      catch (e) {
        peer.destroy();
        if ((e as { type?: string })?.type !== 'unavailable-id') throw e;
      }
    }
    throw new Error('kod ni na voljo');
  }

  static async pridruzi(koda: string): Promise<Soba> {
    if (!/^\d{4}$/.test(koda)) throw new Error('koda');
    const peer = novPeer();
    try { await odprtPeer(peer); } catch (e) { peer.destroy(); throw e; }
    const s = new Soba('gost', koda, peer);
    s.povezi();
    return s;
  }

  stanje: StanjeSobe;
  obStanju: (s: StanjeSobe) => void = () => {};
  obPodatkih: (podatek: Record<string, unknown>) => void = () => {};
  obPozi: (poza: Poza | null) => void = () => {};
  readonly promet = { poslano: 0, prejeto: 0, poze: 0, ms: 0 };
  private povezava: DataConnection | null = null;
  private tokPoze: RTCDataChannel | null = null;
  private zadnjaPoza = -1;
  private zadnjiOdziv = 0;
  private rok = 0;
  private sprejeta = false;
  private zaprta = false;
  private ura: ReturnType<typeof setInterval>;
  private cakanje: ReturnType<typeof setTimeout> | undefined;
  private ponovniPoskus: ReturnType<typeof setTimeout> | undefined;
  private zeSkupaj = false;

  private constructor(readonly vloga: Vloga, readonly koda: string, private peer: Peer) {
    this.stanje = vloga === 'gostitelj' ? 'cakam' : 'povezujem';
    peer.on('connection', (c) => { if (vloga === 'gostitelj') this.sprejmi(c); else c.close(); });
    peer.on('error', (e) => {
      if (this.zaprta) return;
      if (e.type === 'peer-unavailable' && vloga === 'gost') this.izguba('niSobe');
      else if (!this.sprejeta && this.stanje === 'povezujem') this.izguba('napaka');
    });
    this.ura = setInterval(() => {
      if (this.sprejeta) {
        if (performance.now() - this.zadnjiOdziv > MRTVO) this.izguba('odsel');
        else this.poslji({ t: 'ping', ob: performance.now() });
      }
      if (!peer.destroyed && peer.disconnected) peer.reconnect();
    }, SRCE);
  }

  private nastavi(s: StanjeSobe): void {
    this.stanje = s;
    this.obStanju(s);
  }

  private povezi(): void {
    if (this.zaprta) return;
    if (!this.zeSkupaj) this.nastavi('povezujem');
    this.sprejmi(this.peer.connect(PREDPONA + this.koda, { reliable: true, serialization: 'binary' }));
  }

  private sprejmi(c: DataConnection): void {
    const zasedena = this.povezava || (this.vloga === 'gostitelj' && this.rok > 0 && Date.now() >= this.rok);
    if (zasedena) {
      c.once('open', () => { c.send({ t: 'zavrni', razlog: 'zasedena' }); setTimeout(() => c.close(), 300); });
      return;
    }
    this.povezava = c;
    this.cakanje = setTimeout(() => { if (this.povezava === c && !this.sprejeta) this.izguba('napaka'); }, 12000);
    c.on('open', () => {
      if (this.povezava !== c) return;
      c.send({ t: 'pozdrav', v: RAZLICICA });
    });
    c.on('data', (x: unknown) => {
      if (this.povezava !== c || !x || typeof x !== 'object') return;
      const d = x as Record<string, unknown>;
      if (d.t === 'zavrni') {
        this.izguba(d.razlog === 'osvezi' ? 'osvezi' : 'zasedena');
        return;
      }
      if (d.t === 'pozdrav') {
        if (d.v !== RAZLICICA) {
          this.nastavi('osvezi');
          c.send({ t: 'zavrni', razlog: 'osvezi' });
          clearTimeout(this.cakanje);
          setTimeout(() => { if (this.povezava === c) this.izguba('osvezi'); }, 400);
          return;
        }
        if (!this.sprejeta) this.potrdi(c);
        return;
      }
      if (!this.sprejeta) return;
      this.promet.prejeto += velikost(JSON.stringify(d));
      this.zadnjiOdziv = performance.now();
      if (d.t === 'ping') this.poslji({ t: 'pong', ob: d.ob });
      else if (d.t === 'pong' && typeof d.ob === 'number') this.promet.ms = performance.now() - d.ob;
      else this.obPodatkih(d);
    });
    const izguba = (): void => { if (this.povezava === c) this.izguba(this.stanje === 'osvezi' ? 'osvezi' : 'odsel'); };
    c.on('close', izguba); c.on('error', izguba);
  }

  private potrdi(c: DataConnection): void {
    clearTimeout(this.cakanje);
    this.sprejeta = true;
    this.zadnjiOdziv = performance.now();
    this.zadnjaPoza = -1;
    this.rok = 0;
    this.zeSkupaj = true;
    const tok = c.peerConnection.createDataChannel('poza', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 });
    this.tokPoze = tok;
    tok.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (this.tokPoze !== tok || typeof data !== 'string' || data.length > 1300) return;
      let p: unknown;
      try { p = JSON.parse(data); } catch { return; }
      if (!jePoza(p) || p.n <= this.zadnjaPoza) return;
      this.zadnjaPoza = p.n;
      this.promet.prejeto += velikost(data);
      this.obPozi(p);
    };
    this.nastavi('skupaj');
  }

  private izguba(razlog: StanjeSobe): void {
    const c = this.povezava;
    this.povezava = null;
    this.sprejeta = false;
    clearTimeout(this.cakanje);
    this.tokPoze?.close(); this.tokPoze = null;
    c?.close();
    this.obPozi(null);
    if (this.zaprta) return;
    if (this.vloga === 'gostitelj' && this.zeSkupaj && !this.rok) this.rok = Date.now() + casZaVrnitev;
    if (this.vloga === 'gost' && this.zeSkupaj && !this.rok) this.rok = Date.now() + casZaVrnitev;
    this.nastavi(razlog);
    if (this.vloga === 'gost' && this.zeSkupaj && Date.now() < this.rok && razlog !== 'osvezi') {
      clearTimeout(this.ponovniPoskus);
      this.ponovniPoskus = setTimeout(() => this.povezi(), 1800);
    }
  }

  get zasedenKanal(): boolean {
    const c = this.povezava;
    return !this.sprejeta || !c?.open || c.dataChannel.bufferedAmount > 131_072;
  }

  poslji(x: object): boolean {
    const c = this.povezava;
    if (!c || this.zasedenKanal) return false;
    this.promet.poslano += velikost(JSON.stringify(x));
    void c.send(x);
    return true;
  }

  poza(p: Poza): void {
    const c = this.tokPoze;
    if (c?.readyState !== 'open' || c.bufferedAmount > 4096) return;
    const s = JSON.stringify(p);
    c.send(s);
    this.promet.poslano += velikost(s);
    this.promet.poze++;
  }

  async statistika(): Promise<{ poslano: number; prejeto: number; poze: number; ms: number }> {
    const rtc = this.povezava?.peerConnection;
    if (!rtc) return { ...this.promet };
    const stats = await rtc.getStats();
    let poslano = 0, prejeto = 0, tokov = 0;
    stats.forEach((s) => {
      if (s.type === 'data-channel') { poslano += Number(s.bytesSent ?? 0); prejeto += Number(s.bytesReceived ?? 0); tokov++; }
    });
    return { ...this.promet, ...(tokov ? { poslano, prejeto } : {}) };
  }

  zapri(): void {
    this.zaprta = true;
    clearInterval(this.ura); clearTimeout(this.ponovniPoskus);
    this.izguba('odsel');
    this.peer.destroy();
  }
}
