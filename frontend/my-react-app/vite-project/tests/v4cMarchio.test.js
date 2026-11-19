// tests/v4cMarchio.test.js  [palacan-v4c]
//
// V4c: l'icona della scheda e' quella di Palacan (non quella di Vite) e la voce del menu dice "Codice sorgente":
// il codice e' pubblico ma non "open source" (la licenza non permette di riutilizzarlo).
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
import { TESTI } from '../src/components/testiHome';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const PUBBLICA = 'public';

function dimensioniPng(percorso) {
  const b = readFileSync(percorso);
  expect(b.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('V4c - icona Palacan e voce "Codice sorgente"', () => {
  it('index.html usa le icone Palacan, che esistono, e non piu\' quella di Vite', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).not.toContain('vite.svg');
    for (const [riga, file] of [
      ['<link rel="icon" type="image/svg+xml" href="/favicon.svg" />', 'favicon.svg'],
      ['<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />', 'favicon-32.png'],
      ['<link rel="apple-touch-icon" href="/apple-touch-icon.png" />', 'apple-touch-icon.png'],
    ]) {
      expect(html, riga).toContain(riga);
      expect(existsSync(join(PUBBLICA, file)), file).toBe(true);
    }
    expect(existsSync(join(PUBBLICA, 'vite.svg'))).toBe(false);
    expect(existsSync(join(PUBBLICA, 'palacan-favicon.svg'))).toBe(false);
  });

  it('l\'icona SVG e\' piccola, senza testo, metadati o risorse esterne (si vede uguale ovunque)', () => {
    const svg = readFileSync(join(PUBBLICA, 'favicon.svg'), 'utf8');
    expect(svg.length).toBeLessThan(4096);
    expect(svg).not.toMatch(/<text|<metadata|<image|<script|href=|@import|url\((?!#)/i);
    expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:/);
    expect(svg).toContain('#F3F1EC'); // la luce del marchio
  });

  it('le icone PNG hanno le misure giuste', () => {
    expect(dimensioniPng(join(PUBBLICA, 'favicon-32.png'))).toEqual([32, 32]);
    expect(dimensioniPng(join(PUBBLICA, 'apple-touch-icon.png'))).toEqual([180, 180]);
  });

  it('la voce del menu si chiama "Codice sorgente" in 5 lingue e nessun testo della home dice "open source"', () => {
    const attese = { en: 'Source code', it: 'Codice sorgente', fr: 'Code source', es: 'Código fuente', de: 'Quellcode' };
    for (const l of LINGUE) {
      expect(TESTI[l].nav.openSource, l).toBe(attese[l]);
      expect(TESTI[l].code.eyebrow, l).toBe(attese[l]);
    }
    const sorgente = readFileSync(join('src', 'components', 'testiHome.js'), 'utf8');
    expect(sorgente).not.toMatch(/'open source'/i);
  });
});
