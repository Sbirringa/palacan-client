// tests/sicurezzaTecnologiaScene.test.jsx  [palacan-dic10]
//
// Sicurezza e Tecnologia rifatte a scene: si disegnano in ogni lingua con tutte le sezioni e i collegamenti a GitHub,
// le etichette dei disegni esistono in 5 lingue, e le frasi non piu' vere sono sparite (il server non arrotonda
// l'ora: non conserva nessun orario; sa chi e' in quale chat solo negli spazi aziendali).
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';

const lingua = { attuale: 'it' };
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k) => k, i18n: { language: lingua.attuale, resolvedLanguage: lingua.attuale, changeLanguage: vi.fn() } }),
}));

import { TESTI_PAGINE } from '../src/public/testiPagine';
import { TESTI_SCENE } from '../src/public/testiScene';
import SecurityPage from '../src/public/SecurityPage.jsx';
import TechnologyPage from '../src/public/TechnologyPage.jsx';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const disegna = (Pagina) => render(<MemoryRouter><Pagina /></MemoryRouter>);
function testi(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => testi(x, out));
  return out;
}

describe('Sicurezza e Tecnologia a scene', () => {
  it.each(LINGUE)('Sicurezza in %s: titolo, tutte le sezioni, azienda e collegamenti a GitHub', (l) => {
    lingua.attuale = l;
    const s = TESTI_PAGINE[l].security;
    disegna(SecurityPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(s.title);
    for (const sezione of s.sections) expect(screen.getAllByText(sezione.title).length, sezione.key).toBeGreaterThan(0);
    expect(screen.getByText(s.company.title)).toBeInTheDocument();
    for (const voce of s.company.cannot) expect(screen.getByText(voce)).toBeInTheDocument();
    // [palacan-dic18] il dominio si controlla leggendo l'indirizzo, non cercando "github.com" nel testo (CodeQL #14)
    const suGitHub = (h) => { try { return new URL(h).hostname === 'github.com'; } catch { return false; } };
    const github = screen.getAllByRole('link').map((a) => a.getAttribute('href')).filter((h) => h && suGitHub(h));
    expect(github.some((h) => h.endsWith('/SECURITY.md'))).toBe(true);
    expect(github.some((h) => h.endsWith('/formale/README.md'))).toBe(true);
    expect(screen.getByText(TESTI_SCENE[l].visual.principal)).toBeInTheDocument();
  });

  it.each(LINGUE)('Tecnologia in %s: titolo, tutte le sezioni, cosa vede il server', (l) => {
    lingua.attuale = l;
    const g = TESTI_PAGINE[l].technology;
    disegna(TechnologyPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(g.title);
    for (const sezione of g.sections) expect(screen.getAllByText(sezione.title).length, sezione.key).toBeGreaterThan(0);
    for (const voce of g.sections.find((x) => x.key === 'server').items) expect(screen.getByText(voce)).toBeInTheDocument();
    for (const voce of g.sections.find((x) => x.key === 'stack').items) expect(screen.getByText(voce)).toBeInTheDocument();
  });

  it('le etichette dei disegni ci sono in tutte le lingue, tradotte', () => {
    for (const l of LINGUE) {
      expect(Object.keys(TESTI_SCENE[l].visual).sort(), l).toEqual(Object.keys(TESTI_SCENE.en.visual).sort());
      if (l !== 'en') expect(TESTI_SCENE[l].visual.unknown, l).not.toBe(TESTI_SCENE.en.visual.unknown);
    }
  });

  it('niente frasi non piu\' vere su orari e chat', () => {
    const tutto = LINGUE.flatMap((l) => testi(TESTI_PAGINE[l])).join('\n');
    for (const vecchia of ['rounded to the hour', "arrotonda l'ora", "arrondit l'heure", 'redondea la hora', 'rundet die Uhrzeit']) {
      expect(tutto).not.toContain(vecchia);
    }
    expect(TESTI_PAGINE.it.technology.sections.find((x) => x.key === 'server').items).toContain('negli spazi aziendali, di quali chat fai parte;');
    expect(TESTI_PAGINE.en.security.sections.find((x) => x.key === 'limits').items[0]).toMatch(/in a company workspace/);
  });
});
