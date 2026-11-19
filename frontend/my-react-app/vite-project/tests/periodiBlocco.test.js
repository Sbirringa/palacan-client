// tests/periodiBlocco.test.js
//
// CORREZIONE: i messaggi scritti durante un periodo di blocco non si mostrano, nemmeno dopo lo sblocco.
// [palacan-m3b] periodo = numeri d'ordine della chat diretta: scritto durante se dal_seq < seq <= al_seq.
import { describe, it, expect, beforeEach } from 'vitest';
import { impostaBloccati, messaggioDaBloccato, eBloccato, ricordaNumeri, _dimenticaNumeri } from '../src/utils/bloccati';

describe('periodi di blocco', () => {
  beforeEach(() => {
    _dimenticaNumeri();
    impostaBloccati([{ username: 'bob', dal_seq: 10, al_seq: 20, attivo: false }]);
    ricordaNumeri([10, 11, 20, 21, 25, 31].map((n) => ({ id: `m${n}`, seq: n })));
  });

  it('scritto durante il blocco: nascosto anche dopo lo sblocco', () => {
    expect(messaggioDaBloccato('bob', 'm11', true)).toBe(true);
    expect(messaggioDaBloccato('bob', 'm20', true)).toBe(true);
  });

  it('scritto prima o dopo il blocco: visibile', () => {
    expect(messaggioDaBloccato('bob', 'm10', true)).toBe(false);
    expect(messaggioDaBloccato('bob', 'm21', true)).toBe(false);
  });

  it('sbloccato: non risulta bloccato adesso', () => {
    expect(eBloccato('bob')).toBe(false);
  });

  it('piu\' periodi dello stesso contatto', () => {
    impostaBloccati([
      { username: 'bob', dal_seq: 10, al_seq: 20, attivo: false },
      { username: 'bob', dal_seq: 30, al_seq: null, attivo: true },
    ]);
    expect(messaggioDaBloccato('bob', 'm25', true)).toBe(false);
    expect(messaggioDaBloccato('bob', 'm31', true)).toBe(true);
    expect(eBloccato('bob')).toBe(true);
  });

  it('numero sconosciuto: nascosto solo se bloccato adesso', () => {
    expect(messaggioDaBloccato('bob', 'nuovo', true)).toBe(false);
    impostaBloccati([{ username: 'bob', dal_seq: 10, al_seq: null, attivo: true }]);
    expect(messaggioDaBloccato('bob', 'nuovo', true)).toBe(true);
  });

  it('nessun orario nei periodi: blocked_at / unblocked_at non servono piu\'', () => {
    impostaBloccati([{ username: 'bob', blocked_at: null, unblocked_at: null, dal_seq: 0, al_seq: 5, attivo: false }]);
    expect(messaggioDaBloccato('bob', 'm10', true)).toBe(false);
    expect(eBloccato('bob')).toBe(false);
  });
});
