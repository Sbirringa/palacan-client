// tests/m6cBustaRifiutata.test.js  [palacan-m6c]
//
// Una busta "rifiutata" (c'e', ma senza una firma valida della chiave principale: di solito un browser appena
// ripristinato che non l'ha ancora firmata) si ricontrolla dopo pochi secondi, non dopo un minuto. Con la chat
// anonima una chiave di stanza senza busta non parte: un minuto di attesa lasciava i messaggi illeggibili.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('M6c - busta rifiutata ricontrollata presto', () => {
  it('collegamenti: durata breve per le buste rifiutate', () => {
    const buste = readFileSync('src/utils/busteSigillate.js', 'utf8');
    expect(buste).toContain('const DURATA_BUSTA_RIFIUTATA = 5 * 1000;');
    expect(buste).toContain('(rifiutate.has(destinatario) ? DURATA_BUSTA_RIFIUTATA : DURATA_SENZA_BUSTA)');
  });
});
