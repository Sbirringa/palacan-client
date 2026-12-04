// tests/privacyTermini.test.jsx  [palacan-dic12]
//
// Privacy e Termini in 5 lingue, con le stesse voci; le pagine si disegnano con tutte le sezioni; i testi dicono le
// cose vere di oggi (niente email/telefono, niente IP e orari salvati, notifiche push spente, dati nell'UE, eta'
// minima 16); finche' manca l'email del titolare la Privacy lo dice, invece di inventare un contatto.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';

const lingua = { attuale: 'it' };
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k) => k, i18n: { language: lingua.attuale, resolvedLanguage: lingua.attuale, changeLanguage: vi.fn() } }),
}));

import { TESTI_LEGALI, TITOLARE, ETA_MINIMA, DATA_TESTI_LEGALI } from '../src/public/testiLegali';
import PrivacyPage from '../src/public/PrivacyPage.jsx';
import TermsPage from '../src/public/TermsPage.jsx';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const disegna = (Pagina) => render(<MemoryRouter><Pagina /></MemoryRouter>);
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

describe('Privacy e Termini', () => {
  it('ogni lingua ha le stesse voci, nessuna vuota, e sono tradotte', () => {
    for (const l of LINGUE) {
      expect(forma(TESTI_LEGALI[l]), l).toEqual(forma(TESTI_LEGALI.en));
      for (const s of testi(TESTI_LEGALI[l])) expect(s.trim().length, l).toBeGreaterThan(0);
      if (l !== 'en') expect(TESTI_LEGALI[l].privacy.summary[0]).not.toBe(TESTI_LEGALI.en.privacy.summary[0]);
    }
  });

  it.each(LINGUE)('Privacy in %s: titolo, data, tutte le sezioni', (l) => {
    lingua.attuale = l;
    const t = TESTI_LEGALI[l];
    disegna(PrivacyPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.privacy.title);
    expect(screen.getByText(new RegExp(`^${t.updated}:`))).toBeInTheDocument();
    for (const s of t.privacy.sections) expect(screen.getByRole('heading', { level: 2, name: s.title })).toBeInTheDocument();
    if (!TITOLARE.email) expect(screen.getByText(t.contactPending)).toBeInTheDocument();
  });

  it.each(LINGUE)('Termini in %s: titolo e tutte le sezioni', (l) => {
    lingua.attuale = l;
    const t = TESTI_LEGALI[l];
    disegna(TermsPage);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.terms.title);
    for (const s of t.terms.sections) expect(screen.getByRole('heading', { level: 2, name: s.title })).toBeInTheDocument();
  });

  it('dicono le cose vere di oggi', () => {
    expect(ETA_MINIMA).toBe(16);
    expect(DATA_TESTI_LEGALI).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const it_ = testi(TESTI_LEGALI.it).join('\n');
    expect(it_).toMatch(/almeno 16 anni/);
    expect(it_).toMatch(/notifiche push sono disattivate/);
    expect(it_).toMatch(/Parigi.*Francoforte/);
    expect(it_).toMatch(/Garante per la protezione dei dati personali/);
    expect(it_).toMatch(/non usa cookie/);
    expect(it_).toMatch(/Data Privacy Framework/);
    expect(it_).toMatch(/decisioni automatizzate/);
    for (const l of LINGUE) expect(testi(TESTI_LEGALI[l]).join(' '), l).toMatch(/16/);
    expect(testi(TESTI_LEGALI).join('\n')).not.toMatch(/arrotond|rounded to the hour|cookie di profilazione/i);
  });

  it('il contatto del titolare: o un indirizzo vero o la frase "in arrivo", mai un segnaposto', () => {
    expect(TITOLARE.nome).toBe('Palacan');
    expect(TITOLARE.email === '' || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(TITOLARE.email)).toBe(true);
    expect(testi(TESTI_LEGALI).join('\n')).not.toMatch(/\[(EMAIL|NOME|TITOLARE)/);
  });
});
