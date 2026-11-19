// tests/m1OrdineCronologia.test.js  [palacan-m1]
//
// Blocco M, fase M1: il server non conserva piu' l'orario dei messaggi. La cronologia si ordina per numero d'ordine
// del server (seq) e l'ora mostrata e' quella dentro il messaggio cifrato.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { oraMessaggio } from '../src/utils/oraMessaggio';

describe('M1 - cronologia senza orari del server', () => {
  it("la cronologia si ordina per numero d'ordine del server (seq), non per orario", () => {
    const app = readFileSync('src/App.jsx', 'utf8');
    expect(app).toContain("[palacan-m1] ordine della cronologia");
    expect(app).toContain('ordineServer.set(String(m.id), n)');
    expect(app).toContain('if (sa != null && sb != null) return sa - sb;');
  });

  it("senza orario del server vale quello dentro il messaggio cifrato", () => {
    expect(oraMessaggio({ ts: '2026-11-16T09:15:00.000Z' }, null)).toBe('2026-11-16T09:15:00.000Z');
  });

  it("senza nessun orario non se ne inventa uno", () => {
    expect(oraMessaggio({ testo: 'ciao' }, null)).toBe(null);
  });
});
