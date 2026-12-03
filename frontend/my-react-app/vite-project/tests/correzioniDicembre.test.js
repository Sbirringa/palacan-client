// tests/correzioniDicembre.test.js  [palacan-dic1]
//
// Correzioni dopo la prima analisi di CodeQL (GitHub, novembre 2026):
//   - della stanza aperta si salva in localStorage SOLO l'id, non il nome della chat;
//   - gli id dei messaggi di sistema sono casuali con crypto, senza l'ora e senza Math.random;
//   - il log di olmService ha un testo fisso (niente stringa di formato costruita con i dati).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { statoStanzaDaSalvare, getCurrentRoomKey } from '../src/App.jsx';

const leggi = (...p) => readFileSync(join(...p), 'utf8');

describe('stanza aperta salvata', () => {
  it('salva solo l\'id, mai il nome', () => {
    const salvato = statoStanzaDaSalvare({ id: 'abc-123', name: 'Chat segreta', members: ['a', 'b'] });
    expect(JSON.parse(salvato)).toEqual({ id: 'abc-123' });
    expect(salvato).not.toContain('Chat segreta');
  });

  it('il formato salvato si rilegge come prima (il ripristino usa solo id)', () => {
    localStorage.setItem(getCurrentRoomKey('mario'), statoStanzaDaSalvare({ id: 42, name: 'x' }));
    expect(JSON.parse(localStorage.getItem(getCurrentRoomKey('mario'))).id).toBe(42);
    localStorage.clear();
  });

  it('stanza senza id: id null, nessun errore', () => {
    expect(JSON.parse(statoStanzaDaSalvare(null))).toEqual({ id: null });
  });

  it('App.jsx non salva piu\' l\'oggetto intero della stanza', () => {
    const app = leggi('src', 'App.jsx');
    expect(app).not.toContain('JSON.stringify(currentRoom)');
    expect(app.match(/statoStanzaDaSalvare\(currentRoom\)/g)).toHaveLength(2);
  });
});

describe('id dei messaggi di sistema', () => {
  it('niente Math.random per gli id di sistema', () => {
    const app = leggi('src', 'App.jsx');
    expect(app).not.toContain('system-${Date.now()}-${Math.random()}');
    expect(app.match(/system-\$\{nuovoIdProvvisorio\(\)\}/g)).toHaveLength(2);
  });
});

describe('log di olmService', () => {
  it('safeLocalStorageSet usa un testo fisso', () => {
    const olm = leggi('src', 'olmService.js');
    expect(olm).not.toContain('`❌ localStorage set fallita per ${key}:`');
    expect(olm).toContain("console.error('❌ localStorage set fallita per %s:', key, e);");
  });
});

// [palacan-dic3] strumenti del frontend aggiornati (avvisi Dependabot): vite 6.4, vitest 5, react-router 7.18.7.
describe('strumenti del frontend aggiornati', () => {
  const pacchetti = JSON.parse(leggi('package-lock.json')).packages;
  const versione = (nome) => pacchetti[`node_modules/${nome}`]?.version?.split('.').map((x) => parseInt(x, 10));
  const almeno = (v, minimo) => {
    for (let i = 0; i < 3; i += 1) if (v[i] !== minimo[i]) return v[i] > minimo[i];
    return true;
  };

  it.each([
    ['vite', [6, 4, 4]],
    ['vitest', [5, 0, 0]],
    ['react-router', [7, 18, 5]],
    ['react-router-dom', [7, 18, 5]],
  ])('%s abbastanza recente', (nome, minimo) => {
    const v = versione(nome);
    expect(v, nome).toBeDefined();
    expect(almeno(v, minimo), `${nome} ${v}`).toBe(true);
  });

  it('niente tinypool vecchio (usato dal vitest di prima)', () => {
    const v = versione('tinypool');
    expect(v === undefined || almeno(v, [2, 1, 2])).toBe(true);
  });
});
