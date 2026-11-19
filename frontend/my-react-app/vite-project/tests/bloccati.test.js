// tests/bloccati.test.js
//
// METADATI fase 3.4d (blocco): nelle chat dirette i messaggi del bloccato scritti dopo il blocco non si mostrano.
// [palacan-m3b] Il blocco non ha piu' un orario: conta il numero d'ordine dei messaggi della chat diretta.
import { describe, it, expect, beforeEach } from 'vitest';
import { impostaBloccati, messaggioDaBloccato, eBloccato, ricordaNumeri, _dimenticaNumeri } from '../src/utils/bloccati';

describe('blocco sul dispositivo (metadati 3.4d, per numero d\'ordine)', () => {
  beforeEach(() => {
    _dimenticaNumeri();
    impostaBloccati([{ username: 'bob', dal_seq: 10, al_seq: null, attivo: true }]);
    ricordaNumeri([{ id: 'prima', seq: 9 }, { id: 'dopo', seq: 11 }]);
  });

  it('messaggio del bloccato scritto dopo il blocco: nascosto', () => {
    expect(messaggioDaBloccato('bob', 'dopo', true)).toBe(true);
  });

  it('messaggio del bloccato scritto prima del blocco: resta visibile', () => {
    expect(messaggioDaBloccato('bob', 'prima', true)).toBe(false);
  });

  it('solo nelle chat dirette (nei gruppi il blocco non nasconde, come il server)', () => {
    expect(messaggioDaBloccato('bob', 'dopo', false)).toBe(false);
  });

  it('gli altri contatti non sono toccati', () => {
    expect(messaggioDaBloccato('alice', 'dopo', true)).toBe(false);
    expect(eBloccato('alice')).toBe(false);
    expect(eBloccato('bob')).toBe(true);
  });

  it('numero sconosciuto (messaggio appena arrivato): si nasconde solo se bloccato adesso', () => {
    expect(messaggioDaBloccato('bob', 'dal-vivo', true)).toBe(true);
    expect(messaggioDaBloccato('bob', null, true)).toBe(true);
  });

  it('elenco dei bloccati senza numeri (GET /users/blocked): bloccato da sempre', () => {
    impostaBloccati([{ id: 'u-b', username: 'bob' }]);
    expect(eBloccato('bob')).toBe(true);
    expect(messaggioDaBloccato('bob', 'prima', true)).toBe(true);
  });

  it('sbloccato (non piu\' in elenco): di nuovo visibile', () => {
    impostaBloccati([]);
    expect(messaggioDaBloccato('bob', 'dopo', true)).toBe(false);
  });

  it('i numeri restano quelli della cronologia (ricordaNumeri restituisce l\'elenco com\'e\')', () => {
    const elenco = [{ id: 'x', seq: 3 }, { id: 'y' }, null];
    expect(ricordaNumeri(elenco)).toBe(elenco);
    expect(messaggioDaBloccato('bob', 'y', true)).toBe(true); // senza numero: bloccato adesso
  });
});
