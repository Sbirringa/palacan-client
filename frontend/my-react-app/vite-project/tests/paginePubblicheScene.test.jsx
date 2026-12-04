// tests/paginePubblicheScene.test.jsx  [palacan-dic9]
//
// Pagine pubbliche rifatte a scene (Ecosistema e FAQ): 5 lingue con le stesse voci, testi davvero tradotti, niente
// frasi vecchie che non sono piu' vere, e le pagine si disegnano senza errori.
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

import { TESTI_SCENE } from '../src/public/testiScene';
import EcosistemaPage from '../src/public/EcosistemaPage.jsx';
import FaqPage from '../src/public/FaqPage.jsx';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];

function forma(v) {
  if (Array.isArray(v)) return v.map(forma);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, forma(v[k])]));
  return typeof v;
}
function testi(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => testi(x, out));
  return out;
}
const disegna = (Pagina) => render(<MemoryRouter><Pagina /></MemoryRouter>);

describe('testi delle pagine a scene', () => {
  it('ogni lingua ha le stesse voci dell\'inglese, nessuna vuota', () => {
    for (const l of LINGUE) {
      expect(forma(TESTI_SCENE[l]), l).toEqual(forma(TESTI_SCENE.en));
      for (const s of testi(TESTI_SCENE[l])) expect(s.trim().length, l).toBeGreaterThan(0);
    }
  });

  it('le lingue sono davvero tradotte', () => {
    for (const l of LINGUE.filter((x) => x !== 'en')) {
      expect(TESTI_SCENE[l].ecosystem.title).not.toBe(TESTI_SCENE.en.ecosystem.title);
      expect(TESTI_SCENE[l].faq.groups[0].items[0].a).not.toBe(TESTI_SCENE.en.faq.groups[0].items[0].a);
    }
  });

  it('niente frasi vecchie che oggi non sono vere', () => {
    const tutto = testi(TESTI_SCENE).join('\n').toLowerCase();
    for (const vecchia of ['account free', 'resta salvata', 'almeno 4 caratteri', 'quando, e su chi', 'siamo un team']) {
      expect(tutto).not.toContain(vecchia);
    }
    const sorgenti = ['EcosistemaPage.jsx', 'FaqPage.jsx'].map((f) => readFileSync(join('src', 'public', f), 'utf8')).join('\n');
    expect(sorgenti).not.toMatch(/Free\b|password tutta sua|FAQ_ITEMS/);
  });

  it('la FAQ dice chiaramente cosa vede l\'amministratore (chi scrive, non cosa)', () => {
    for (const l of LINGUE) {
      const aziende = TESTI_SCENE[l].faq.groups[2].items[0].a;
      expect(aziende.length, l).toBeGreaterThan(40);
    }
    expect(TESTI_SCENE.it.faq.groups[2].items[0].a).toMatch(/chi ha inviato ogni messaggio/);
  });
});

describe('le pagine si disegnano', () => {
  it('Ecosistema in italiano: titolo, scene e invito finale', () => {
    lingua.attuale = 'it';
    disegna(EcosistemaPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Parla con chi vuoi.');
    expect(screen.getByText('maya.nord')).toBeInTheDocument();
    expect(screen.getByText(/Uguale sui due telefoni/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Inizia gratis' }).length).toBeGreaterThan(0);
  });

  it('FAQ in inglese: tutte le domande, la prima aperta', () => {
    lingua.attuale = 'en';
    const { container } = disegna(FaqPage);
    const domande = TESTI_SCENE.en.faq.groups.flatMap((g) => g.items);
    expect(container.querySelectorAll('details')).toHaveLength(domande.length);
    expect(container.querySelector('details').open).toBe(true);
    expect(screen.getByText(domande[0].q)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'technical documents' })).toHaveAttribute('href', '/documenti');
  });

  it('lingua sconosciuta: si usa l\'inglese', () => {
    lingua.attuale = 'ja';
    disegna(EcosistemaPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Talk to anyone.');
  });
});
