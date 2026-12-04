// tests/codiceDocumentiChiSiamo.test.jsx  [palacan-dic11]
//
// Codice sorgente, Documenti e Chi siamo nello stile a scene: si disegnano in 5 lingue con tutti i contenuti, i PDF
// e i collegamenti a GitHub restano, e "Chi siamo" parla del progetto (niente "siamo un team", niente frasi da
// brochure) con testi davvero tradotti.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const lingua = { attuale: 'it' };
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k) => k, i18n: { language: lingua.attuale, resolvedLanguage: lingua.attuale, changeLanguage: vi.fn() } }),
}));

import { TESTI_PAGINE, DOCUMENTI } from '../src/public/testiPagine';
import { TESTI_SCENE } from '../src/public/testiScene';
import OpenSourcePage from '../src/public/OpenSourcePage.jsx';
import DocumentsPage from '../src/public/DocumentsPage.jsx';
import AboutPage from '../src/public/AboutPage.jsx';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const disegna = (Pagina) => render(<MemoryRouter><Pagina /></MemoryRouter>);
const collegamenti = () => screen.getAllByRole('link').map((a) => a.getAttribute('href') || '');

describe('Codice, Documenti e Chi siamo', () => {
  it.each(LINGUE)('Codice in %s: tutte le sezioni, licenza precisa, GitHub', (l) => {
    lingua.attuale = l;
    const o = TESTI_PAGINE[l].openSource;
    disegna(OpenSourcePage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(o.title);
    for (const s of o.sections) expect(screen.getAllByText(s.title).length, s.key).toBeGreaterThan(0);
    for (const voce of TESTI_SCENE[l].code.cannot) expect(screen.getByText(voce)).toBeInTheDocument();
    expect(collegamenti().some((h) => h.endsWith('/docs/VERIFICATION.md'))).toBe(true);
    expect(collegamenti().some((h) => h.endsWith('/SECURITY.md'))).toBe(true);
  });

  it.each(LINGUE)('Documenti in %s: ogni PDF si scarica e ha le sue fonti su GitHub', (l) => {
    lingua.attuale = l;
    disegna(DocumentsPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(TESTI_PAGINE[l].documents.title);
    const link = collegamenti();
    for (const d of DOCUMENTI) {
      expect(link, d.file).toContain(d.file);
      expect(screen.getByText(TESTI_PAGINE[l].documents.items[d.key].title)).toBeInTheDocument();
    }
  });

  it.each(LINGUE)('Chi siamo in %s: quattro principi e invito finale', (l) => {
    lingua.attuale = l;
    const a = TESTI_SCENE[l].about;
    disegna(AboutPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(a.title);
    for (const p of a.principles) expect(screen.getByText(p.text)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: TESTI_SCENE[l].common.start })).toHaveAttribute('href', '/');
  });

  it('Chi siamo parla del progetto: niente "team", niente testo scritto nella pagina', () => {
    const pagina = readFileSync(join('src', 'public', 'AboutPage.jsx'), 'utf8');
    expect(pagina).not.toMatch(/Siamo un team|nuovo standard|FeatureSection/);
    expect(pagina).not.toMatch(/>\s*[A-ZÀ-Ú][a-zà-ú]+ [a-zà-ú]+[^<{]*</);
    for (const l of LINGUE) {
      const tutto = JSON.stringify(TESTI_SCENE[l].about).toLowerCase();
      expect(tutto, l).not.toMatch(/\bteam\b|équipe|equipo/);
      if (l !== 'en') expect(TESTI_SCENE[l].about.intro).not.toBe(TESTI_SCENE.en.about.intro);
    }
  });
});
