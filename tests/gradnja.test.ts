import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const beri = (f: string): string => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
describe('nastavitve gradnje in objave', () => {
  it('uporablja podpot GitHub Pages in zaklenjene odvisnosti', () => { expect(beri('vite.config.ts')).toContain("base: '/vesela-pekarna/'"); expect(existsSync(new URL('../package-lock.json', import.meta.url))).toBe(true); expect(beri('package.json')).not.toMatch(/analytics|sentry|metavr/); });
  it('objavi samo ob potisku na main in po uspešni gradnji', () => {
    const o = beri('.github/workflows/objava.yml'), p = beri('.github/workflows/preverjanje.yml'); for (const x of ['npm ci', 'npm run typecheck', 'npm test', 'npm run build']) { expect(o).toContain(x); expect(p).toContain(x); }
    expect(o).toMatch(/needs: gradnja/); expect(o).not.toContain('pull_request'); expect(p).not.toMatch(/deploy-pages|pages: write/); expect(o.indexOf('pages: write')).toBeGreaterThan(o.indexOf('objava:'));
  });
  it('referenc in emulatorja ni med javnimi datotekami; v kodi ni tujih izvorov', () => {
    expect(readdirSync(new URL('../public', import.meta.url))).toEqual(['demo', 'glas', 'licence', 'scenes']);
    for (const f of readdirSync(new URL('../src', import.meta.url), { recursive: true }) as string[]) if (/\.(ts|css)$/.test(f)) { const s = beri(`src/${f}`); expect(s, f).not.toMatch(/from ['"]iwer|fetch\(['"]https?:|url\(['"]?https?:/); }
  });
});
