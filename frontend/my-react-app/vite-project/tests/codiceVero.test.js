// tests/codiceVero.test.js  [palacan-dic17]
//
// La sezione "Codice vero" della home mostra righe VERE del codice pubblico, con il numero di riga vero: ogni riga
// deve essere identica a quella del file (senza i commenti finali [palacan-...]). Se il file cambia, questo test lo
// segnala e la home si aggiorna. Le spiegazioni ci sono in 5 lingue, una per riga.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k) => k, i18n: { language: 'en' } }) }));

import { CODICE } from '../src/components/HomeExperience.jsx';
import { TESTI } from '../src/components/testiHome';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const PREFISSO = 'frontend/my-react-app/vite-project/';
const pulisci = (r) => r.replace(/\s+\/\/\s*\[palacan[^\n]*$/, '').trim();

describe('codice vero nella home', () => {
  it.each(Object.keys(CODICE))('%s: ogni riga e\' identica al file pubblico', (scheda) => {
    const { file, righe } = CODICE[scheda];
    expect(file.startsWith(PREFISSO), file).toBe(true);
    const sorgente = readFileSync(file.slice(PREFISSO.length), 'utf8').replace(/\r\n/g, '\n').split('\n');
    for (const [numero, codice] of righe) expect(pulisci(sorgente[numero - 1]), `${file}:${numero}`).toBe(codice);
  });

  it.each(LINGUE)('%s: una spiegazione per ogni riga, e le schede tradotte', (l) => {
    const c = TESTI[l].code;
    for (const scheda of Object.keys(CODICE)) {
      expect(c.lines[scheda].length, `${l} ${scheda}`).toBe(CODICE[scheda].righe.length);
      expect(c.tabs[scheda], `${l} ${scheda}`).toBeTruthy();
    }
    expect(c.open, l).toBeTruthy();
  });

  it('niente piu\' codice inventato', () => {
    const tutto = JSON.stringify(CODICE);
    for (const finto of ['messageService.js', 'sendToServer', 'createOutboundSession(identityKey', 'deriveKeyArgon2id']) expect(tutto).not.toContain(finto);
  });
});
