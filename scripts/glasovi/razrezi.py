"""Razreže posnetke govora na kose, izravna glasnost, izračuna gibanje ust in zapiše public/glas/*.bin + src/data/posnetki.json.
Uporaba: python3 scripts/glasovi/razrezi.py <mapa s seznam.json in surovo/>   (potrebuje ffmpeg z libopus in rubberband ter numpy)
Vsak <gost>-a.mp3 (stavki), <gost>-b.mp3 (kosi naročil) in <gost>-f.mp3 (cela naročila, dodatni stavki) ima zraven .json s časi besed."""
import json, os, re, subprocess, sys
import numpy as np

vir, SR, FPS = sys.argv[1], 44100, 30
koren = os.path.join(os.path.dirname(__file__), '..', '..')
# višina glasu: otroci so višji, starejši malo nižji; ista osnova pri dveh gostih zveni različno
VISINA = dict(pika=1.13, nika=1.16, tim=1.26, marica=0.97, neza=1.05, sara=0.98, brin=0.95)
AB = '0123456789abcdefghijklmnopqrstuvwxyz'
OD = dict(a=.95, e=.7, i=.42, o=.66, u=.36, m=0, b=0, p=0, v=.12, f=.1)
OK = dict(o=.7, u=1, v=.15)
norm = lambda s: ' '.join(re.sub(r'[^\w\s-]', ' ', s.lower()).replace('-', ' ').split())
def ff(*a, vhod=None): return subprocess.run(['ffmpeg', '-v', 'error', *a], input=vhod, stdout=subprocess.PIPE, check=True).stdout

seznam, kazalo, skupaj = json.load(open(f'{vir}/seznam.json')), {}, 0
for gost, x in seznam.items():
    kosi, bin_ = {}, b''
    for del_, atomi in (('a', x['A']), ('b', x['B']), ('f', x.get('F', []))):
        pot = f'{vir}/surovo/{gost}-{del_}'
        if not os.path.exists(pot + '.mp3'): print('manjka', gost, del_); continue
        z = np.frombuffer(ff('-i', pot + '.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'), np.float32)
        besede = [b for b in json.load(open(pot + '.json'))['words'] if norm(b['text'])]
        okno = SR // 200; e = np.sqrt(np.convolve(z ** 2, np.ones(okno) / okno, 'same')); prag = np.percentile(e, 95) * 0.03
        stevila = [len([w for w in a.split() if norm(w)]) for a in atomi]
        assert sum(stevila) == len(besede), (gost, del_, sum(stevila), len(besede))
        meje, i = [], 0
        for n in stevila: meje.append((besede[i]['start'], besede[i + n - 1]['end'], besede[i:i + n])); i += n
        # rez je na najtišjem mestu med koncem prejšnjega in začetkom naslednjega kosa
        rezi = [0]
        for a, b in zip(meje, meje[1:]):
            l, r = int((a[1] - .1) * SR), int((b[0] + .06) * SR); r = max(r, l + okno); gl = np.convolve(e[l:r], np.ones(okno * 8) / (okno * 8), 'same'); rezi.append(l + int(np.argmin(gl)))
        rezi.append(len(z))
        glasno = np.sqrt(np.mean(z[e > prag * 4] ** 2)); ojacanje = .13 / glasno
        for a, (zac, kon, bes), l, r in zip(atomi, meje, rezi, rezi[1:]):
            g = np.nonzero(e[l:r] > prag)[0]
            assert len(g), (gost, a)
            l2, r2 = max(l, l + g[0] - int(.03 * SR)), min(r, l + g[-1] + int(.07 * SR)); k = np.tanh(z[l2:r2] * ojacanje * 1.05).copy()
            f = min(int(.012 * SR), len(k) // 4); k[:f] *= np.linspace(0, 1, f); k[-f:] *= np.linspace(1, 0, f)
            # usta: oblika iz črk po času besede, odprtost iz glasnosti
            N = int(np.ceil(len(k) / SR * FPS)); o_, u_ = '', ''
            for j in range(N):
                t = l2 / SR + (j + .5) / FPS; s = k[int(j * SR / FPS):int((j + 1) * SR / FPS)]; moc = min(1, float(np.sqrt(np.mean(s ** 2))) / .15) ** .6 if len(s) else 0
                w = next((b for b in bes if b['start'] - .03 <= t <= b['end'] + .03), None); od, ok = .5, 0
                if w:
                    c = norm(w['text']) or 'm'; te = np.cumsum([2.2 if q in 'aeiou' else 1 for q in c]); q = c[int(np.searchsorted(te, min(.999, max(0, (t - w['start']) / max(.05, w['end'] - w['start']))) * te[-1], 'right'))]; od, ok = OD.get(q, .28), OK.get(q, 0)
                o_ += AB[round(35 * min(1, od * moc * 1.1))]; u_ += AB[round(35 * min(1, ok * moc))]
            v = VISINA.get(gost, 1); fl = ['-af', f'rubberband=pitch={v}'] if v != 1 else []
            ogg = ff('-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *fl, '-c:a', 'libopus', '-b:a', '40k', '-ar', '48000', '-map_metadata', '-1', '-f', 'ogg', '-', vhod=k.astype(np.float32).tobytes())
            kosi[norm(a)] = [len(bin_), len(ogg), round(len(k) / SR, 2), o_, u_]; bin_ += ogg; skupaj += len(k) / SR
    if kosi: open(f'{koren}/public/glas/{gost}.bin', 'wb').write(bin_); kazalo[gost] = kosi
json.dump(kazalo, open(f'{koren}/src/data/posnetki.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('gostov', len(kazalo), 'kosov', sum(map(len, kazalo.values())), 'sekund', round(skupaj))
