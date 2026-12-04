// tests/homeOggi.test.js  [palacan-dic15]
//
// La home dice cosa fa l'app oggi: il post-quantum c'e' in tutte le lingue (in alto e nelle chiavi), c'e' la
// sezione su cosa il server non sa, e niente frasi non piu' vere. La stella del marchio non ruba piu' spazio:
// nella home non c'e' piu' la stella sola sopra un titolo, e dove resta e' senza riquadro.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TESTI } from '../src/components/testiHome';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const leggi = (...p) => readFileSync(join('src', ...p), 'utf8');

describe('home aggiornata a cosa fa l\'app oggi', () => {
  it.each(LINGUE)('%s: post-quantum in alto, nelle caratteristiche, nelle chiavi e nei dispositivi', (l) => {
    const t = TESTI[l];
    expect(t.hero.sub, l).toMatch(/quant|cuánt/i);
    expect(t.features.length, l).toBe(3);
    expect(t.features[2].d, l).toContain('ML-KEM-768');
    expect(t.keys.sub, l).toMatch(/quant|cuánt/i);
    expect(t.devices.points.join(' '), l).toContain('ML-DSA-65');
    expect(t.footer.tagline, l).toMatch(/quant|cuánt/i);
  });

  it.each(LINGUE)('%s: sezione su cosa il server non sa, tradotta', (l) => {
    const p = TESTI[l].privacy;
    expect(p.title, l).toBeTruthy();
    expect(p.points.length, l).toBe(4);
    if (l !== 'en') expect(p.title, l).not.toBe(TESTI.en.privacy.title);
  });

  it('niente frasi non piu\' vere', () => {
    const tutto = JSON.stringify(TESTI);
    for (const vecchia of ['admin actions are logged', 'azioni amministrative restano tracciati', 'with reactions and disappearing messages']) {
      expect(tutto).not.toContain(vecchia);
    }
  });

  it('la stella non ruba spazio: nessuna stella sola nella home, e dove resta e\' senza riquadro', () => {
    const home = leggi('components', 'LandingPage.jsx');
    expect(home).not.toContain('<RatchetSymbol');
    expect(home).not.toContain('<PalacanIcon size={76}');
    expect(home).toContain('<Blocco titolo={t.privacy.title}');
    for (const uso of home.match(/<PalacanIcon [^>]*>/g) || []) expect(uso).toContain('sfondo={false}');
    expect(leggi('public', 'PublicLayout.jsx')).toContain('<PalacanIcon size={34} sfondo={false} />');
  });
});
