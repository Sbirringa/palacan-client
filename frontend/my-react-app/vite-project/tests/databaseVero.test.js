// tests/databaseVero.test.js  [palacan-dic16]
//
// La demo "Scrivi un messaggio" della home mostra il database com'e' davvero per le chat private
// (docs/ARCHITECTURE.md 3.1 e 3.3): un codice casuale della chat e il messaggio cifrato; mittente e orario non
// conservati. Le colonne hanno nomi comprensibili, non i nomi interni del database.
// Il messaggio passa dallo stesso padding dell'app (256 byte), e i testi ci sono in 5 lingue.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TESTI } from '../src/components/testiHome';
import { aggiungiPadding } from '../src/utils/paddingMessaggi';

const LINGUE = ['en', 'it', 'fr', 'es', 'de'];
const COLONNE = ['chat', 'sender', 'time', 'message'];
const home = readFileSync(join('src', 'components', 'LandingPage.jsx'), 'utf8');

describe('demo del database vero', () => {
  it('colonne comprensibili, e chi scrive e quando non ci sono', () => {
    expect(home).toContain("const COLONNE = ['chat', 'sender', 'time', 'message'];");
    expect(home).toContain("const VUOTE = new Set(['sender', 'time']);");
    // nessun nome interno del database in vista
    for (const interno of ['room_id', 'cipher_body', 'sent_at', 'SELECT * FROM']) expect(home).not.toContain(interno);
    // niente piu' interruttore che mostrava mittente e orario cifrati: il server non li ha proprio
    expect(home).not.toContain('VITE_METADATI_NASCOSTI');
    expect(home).not.toContain('TUTTO_CIFRATO');
  });

  it('il messaggio passa dallo stesso padding dell\'app: corto o lungo, 256 byte', () => {
    expect(home).toContain("import { aggiungiPadding } from '../utils/paddingMessaggi';");
    const misura = (t) => new TextEncoder().encode(aggiungiPadding(JSON.stringify({ body: t }))).length;
    expect(misura('ok')).toBe(256);
    expect(misura('Ci vediamo alle 20 al solito posto, porta il libro')).toBe(256);
  });

  it.each(LINGUE)('%s: passi, colonne e frasi della demo', (l) => {
    const v = TESTI[l].vault;
    expect(v.steps.length, l).toBe(4);
    expect(Object.keys(v.cols).sort(), l).toEqual([...COLONNE].sort());
    expect(v.rows(4), l).toContain('4');
    expect(v.sameSize(284), l).toContain('284');
    for (const k of ['dbName', 'savedDetail', 'notStored', 'open', 'close', 'openedNote', 'caption', 'foot']) expect(v[k], `${l}.${k}`).toBeTruthy();
    if (l !== 'en') expect(v.caption, l).not.toBe(TESTI.en.vault.caption);
    expect(v.foot, l).toMatch(/Megolm/);
  });
});
